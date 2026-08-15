import { Router, Response } from 'express';
import { db, Invoice, InvoiceItem, Payment } from '../db.ts';
import { authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Get list of invoices
router.get('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const search = (req.query.search as string || '').toLowerCase();
    const status = req.query.status as string;
    const customerId = req.query.customerId as string;

    let invoices = db.getInvoices(tenantId);

    if (search) {
      invoices = invoices.filter(
        (i) =>
          i.invoiceNumber.toLowerCase().includes(search) ||
          i.customerName.toLowerCase().includes(search) ||
          i.customerPhone.includes(search)
      );
    }

    if (status && ['PAID', 'PENDING', 'PARTIAL'].includes(status.toUpperCase())) {
      invoices = invoices.filter((i) => i.paymentStatus === status.toUpperCase());
    }

    if (customerId) {
      invoices = invoices.filter((i) => i.customerId === customerId);
    }

    return res.json(invoices);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch invoices: ' + err.message });
  }
});

// Get next invoice sequence number
router.get('/next-number', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenant = req.tenant!;
    const nextNo = tenant.invoicePrefix + tenant.nextInvoiceNumber;
    return res.json({ nextInvoiceNumber: nextNo, sequence: tenant.nextInvoiceNumber });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to compute invoice sequence: ' + err.message });
  }
});

// Get single invoice
router.get('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const invoice = db.getInvoiceById(tenantId, id);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const payments = db.getPayments(tenantId, id);
    const tenant = req.tenant!;

    return res.json({ invoice, payments, tenant });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch invoice: ' + err.message });
  }
});

// Create Invoice
router.post('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const tenant = req.tenant!;
    const {
      customerId,
      date,
      dueDate,
      items,
      initialPaidAmount,
      paymentMode,
      paymentReference,
      notes,
      terms,
    } = req.body;

    if (!customerId) {
      return res.status(400).json({ error: 'Customer is required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one invoice item is required' });
    }

    const customer = db.getCustomerById(tenantId, customerId);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Determine Interstate vs Intrastate
    const businessState = (tenant.state || '').trim().toLowerCase();
    const customerState = (customer.state || tenant.state || '').trim().toLowerCase();
    const isInterState = Boolean(businessState && customerState && businessState !== customerState);

    // Process line items & taxes
    let subtotal = 0;
    let totalDiscount = 0;
    let taxableSubtotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    const processedItems: InvoiceItem[] = [];

    for (const rawItem of items) {
      const product = db.getProductById(tenantId, rawItem.productId);
      if (!product) {
        return res.status(400).json({ error: `Product not found for item: ${rawItem.productName || rawItem.productId}` });
      }

      const quantity = Math.max(1, Number(rawItem.quantity) || 1);
      const unitPrice = Number(rawItem.unitPrice !== undefined ? rawItem.unitPrice : product.sellingPrice);
      const discountPercent = Math.max(0, Math.min(100, Number(rawItem.discountPercent) || 0));
      const taxRate = Number(rawItem.taxRate !== undefined ? rawItem.taxRate : product.taxRate);

      const lineGross = unitPrice * quantity;
      const lineDiscount = (lineGross * discountPercent) / 100;
      const lineTaxable = lineGross - lineDiscount;

      let lineCgst = 0;
      let lineSgst = 0;
      let lineIgst = 0;

      if (isInterState) {
        lineIgst = (lineTaxable * taxRate) / 100;
      } else {
        lineCgst = (lineTaxable * (taxRate / 2)) / 100;
        lineSgst = (lineTaxable * (taxRate / 2)) / 100;
      }

      const lineTax = isInterState ? lineIgst : lineCgst + lineSgst;
      const lineTotal = lineTaxable + lineTax;

      subtotal += lineGross;
      totalDiscount += lineDiscount;
      taxableSubtotal += lineTaxable;
      cgstTotal += lineCgst;
      sgstTotal += lineSgst;
      igstTotal += lineIgst;

      processedItems.push({
        id: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        hsnCode: product.hsnCode,
        quantity,
        unit: product.unit,
        unitPrice,
        purchasePrice: product.purchasePrice,
        discountPercent,
        discountAmount: Math.round(lineDiscount * 100) / 100,
        taxableAmount: Math.round(lineTaxable * 100) / 100,
        taxRate,
        cgstAmount: Math.round(lineCgst * 100) / 100,
        sgstAmount: Math.round(lineSgst * 100) / 100,
        igstAmount: Math.round(lineIgst * 100) / 100,
        totalTax: Math.round(lineTax * 100) / 100,
        totalAmount: Math.round(lineTotal * 100) / 100,
      });
    }

    const totalTax = isInterState ? igstTotal : cgstTotal + sgstTotal;
    const exactGrandTotal = taxableSubtotal + totalTax;
    const roundedGrandTotal = Math.round(exactGrandTotal);
    const roundOff = Math.round((roundedGrandTotal - exactGrandTotal) * 100) / 100;

    const paid = Math.min(roundedGrandTotal, Math.max(0, Number(initialPaidAmount) || 0));
    const balance = roundedGrandTotal - paid;

    let paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL' = 'PENDING';
    if (balance === 0) {
      paymentStatus = 'PAID';
    } else if (paid > 0) {
      paymentStatus = 'PARTIAL';
    }

    const invoiceNumber = tenant.invoicePrefix + tenant.nextInvoiceNumber;
    const invoiceId = 'inv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    const newInvoice: Invoice = {
      id: invoiceId,
      tenantId,
      invoiceNumber,
      date: date || new Date().toISOString().split('T')[0],
      dueDate: dueDate || date || new Date().toISOString().split('T')[0],
      customerId: customer.id,
      customerName: customer.companyName ? `${customer.name} (${customer.companyName})` : customer.name,
      customerPhone: customer.phone,
      customerAddress: `${customer.address}, ${customer.city}, ${customer.state}${customer.pincode ? ' - ' + customer.pincode : ''}`,
      customerGstin: customer.gstin,
      customerState: customer.state,
      isInterState,
      items: processedItems,
      subtotal: Math.round(subtotal * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      taxableSubtotal: Math.round(taxableSubtotal * 100) / 100,
      cgstTotal: Math.round(cgstTotal * 100) / 100,
      sgstTotal: Math.round(sgstTotal * 100) / 100,
      igstTotal: Math.round(igstTotal * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      roundOff,
      grandTotal: roundedGrandTotal,
      paidAmount: paid,
      balanceAmount: balance,
      paymentStatus,
      notes: notes || '',
      terms: terms || tenant.terms || '',
      createdBy: req.user!.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const savedInvoice = db.createInvoice(newInvoice, req.user!.id);

    // If initial payment was made, record payment entry
    if (paid > 0) {
      const payment: Payment = {
        id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        invoiceId: savedInvoice.id,
        tenantId,
        customerId: customer.id,
        amount: paid,
        paymentMode: (paymentMode || 'UPI') as any,
        referenceNo: paymentReference || 'Initial payment on creation',
        date: new Date().toISOString(),
        notes: 'Payment recorded during invoice creation',
      };
      db.recordPayment(payment);
    }

    return res.status(201).json(savedInvoice);
  } catch (err: any) {
    console.error('Invoice creation error:', err);
    return res.status(500).json({ error: 'Failed to create invoice: ' + err.message });
  }
});

// Record Payment on existing invoice
router.post('/:id/payments', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;
    const { amount, paymentMode, referenceNo, notes, date } = req.body;

    const invoice = db.getInvoiceById(tenantId, id);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const payAmount = Number(amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      return res.status(400).json({ error: 'Valid payment amount is required' });
    }

    if (payAmount > invoice.balanceAmount) {
      return res.status(400).json({
        error: `Payment amount ₹${payAmount} exceeds remaining balance ₹${invoice.balanceAmount}`,
      });
    }

    const payment: Payment = {
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      invoiceId: id,
      tenantId,
      customerId: invoice.customerId,
      amount: payAmount,
      paymentMode: paymentMode || 'UPI',
      referenceNo: referenceNo || '',
      date: date || new Date().toISOString(),
      notes: notes || 'Invoice payment collection',
    };

    const result = db.recordPayment(payment);
    return res.status(201).json(result);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to record payment: ' + err.message });
  }
});

export default router;
