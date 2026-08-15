import { Router, Response } from 'express';
import { db, Customer, Reminder } from '../db.ts';
import { authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Get all customers for authenticated tenant
router.get('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const search = (req.query.search as string || '').toLowerCase();
    const type = req.query.type as string;

    let customers = db.getCustomers(tenantId);

    if (search) {
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.phone.includes(search) ||
          (c.companyName && c.companyName.toLowerCase().includes(search)) ||
          (c.gstin && c.gstin.toLowerCase().includes(search))
      );
    }

    if (type && (type === 'B2B' || type === 'B2C')) {
      customers = customers.filter((c) => c.customerType === type);
    }

    // Attach total purchased metrics dynamically
    const invoices = db.getInvoices(tenantId);
    const enriched = customers.map((c) => {
      const customerInvoices = invoices.filter((i) => i.customerId === c.id);
      const totalPurchased = customerInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
      const totalPaid = customerInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
      const invoiceCount = customerInvoices.length;
      return {
        ...c,
        totalPurchased,
        totalPaid,
        invoiceCount,
      };
    });

    return res.json(enriched);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch customers: ' + err.message });
  }
});

// Get single customer details with full ledger
router.get('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const customer = db.getCustomerById(tenantId, id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const invoices = db.getInvoices(tenantId).filter((i) => i.customerId === id);
    const payments = db.getPayments(tenantId).filter((p) => p.customerId === id);
    const reminders = db.getReminders(tenantId).filter((r) => r.customerId === id);

    const totalPurchased = invoices.reduce((sum, i) => sum + i.grandTotal, 0);
    const totalPaid = invoices.reduce((sum, i) => sum + i.paidAmount, 0);

    return res.json({
      customer: {
        ...customer,
        totalPurchased,
        totalPaid,
        invoiceCount: invoices.length,
      },
      invoices,
      payments,
      reminders,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch customer: ' + err.message });
  }
});

// Create Customer
router.post('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const {
      name,
      phone,
      email,
      companyName,
      gstin,
      address,
      city,
      state,
      pincode,
      customerType,
      creditLimit,
      openingBalance,
      notes,
    } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Customer name and phone number are required' });
    }

    const newCustomer: Customer = {
      id: 'cust_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tenantId,
      name,
      phone,
      email: email || '',
      companyName: companyName || '',
      gstin: gstin ? gstin.toUpperCase().trim() : '',
      address: address || '',
      city: city || req.tenant!.city,
      state: state || req.tenant!.state,
      pincode: pincode || '',
      customerType: customerType === 'B2B' ? 'B2B' : 'B2C',
      creditLimit: Number(creditLimit) || 50000,
      openingBalance: Number(openingBalance) || 0,
      currentBalance: Number(openingBalance) || 0,
      notes: notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const saved = db.createCustomer(newCustomer);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create customer: ' + err.message });
  }
});

// Update Customer
router.put('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const existing = db.getCustomerById(tenantId, id);
    if (!existing) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const updates: Partial<Customer> = {};
    const fields = [
      'name',
      'phone',
      'email',
      'companyName',
      'gstin',
      'address',
      'city',
      'state',
      'pincode',
      'customerType',
      'creditLimit',
      'notes',
    ];

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        (updates as any)[f] = req.body[f];
      }
    });

    if (updates.creditLimit !== undefined) {
      updates.creditLimit = Number(updates.creditLimit) || 0;
    }

    const updated = db.updateCustomer(tenantId, id, updates);
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update customer: ' + err.message });
  }
});

// Delete Customer
router.delete('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const invoices = db.getInvoices(tenantId).filter((i) => i.customerId === id);
    if (invoices.length > 0) {
      return res.status(400).json({
        error: `Cannot delete customer with ${invoices.length} existing invoices. Deleting would corrupt audit records.`,
      });
    }

    const success = db.deleteCustomer(tenantId, id);
    if (!success) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    return res.json({ message: 'Customer removed successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete customer: ' + err.message });
  }
});

// CRM Reminders
router.get('/data/reminders', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const reminders = db.getReminders(tenantId);
    return res.json(reminders);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch reminders: ' + err.message });
  }
});

router.post('/data/reminders', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { customerId, title, amount, dueDate, notes } = req.body;

    if (!title || !dueDate) {
      return res.status(400).json({ error: 'Title and due date are required for reminder' });
    }

    let customerName = 'General';
    let customerPhone = '';
    if (customerId) {
      const cust = db.getCustomerById(tenantId, customerId);
      if (cust) {
        customerName = cust.name;
        customerPhone = cust.phone;
      }
    }

    const reminder: Reminder = {
      id: 'rem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tenantId,
      customerId: customerId || '',
      customerName,
      customerPhone,
      title,
      amount: amount ? Number(amount) : undefined,
      dueDate,
      status: 'PENDING',
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };

    const saved = db.createReminder(reminder);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create reminder: ' + err.message });
  }
});

router.put('/data/reminders/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;
    const { status, notes, dueDate } = req.body;

    const updated = db.updateReminder(tenantId, id, {
      ...(status && { status }),
      ...(notes && { notes }),
      ...(dueDate && { dueDate }),
    });

    if (!updated) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update reminder: ' + err.message });
  }
});

router.delete('/data/reminders/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;
    const deleted = db.deleteReminder(tenantId, id);
    if (!deleted) {
      return res.status(404).json({ error: 'Reminder not found' });
    }
    return res.json({ message: 'Reminder removed successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete reminder: ' + err.message });
  }
});

export default router;
