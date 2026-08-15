import { Router, Response } from 'express';
import { db } from '../db.ts';
import { authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Dashboard summary metrics & charts
router.get('/dashboard', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const invoices = db.getInvoices(tenantId);
    const products = db.getProducts(tenantId);
    const customers = db.getCustomers(tenantId);
    const payments = db.getPayments(tenantId);

    // Sales calculations
    let todaySales = 0;
    let todayOrders = 0;
    let monthSales = 0;
    let monthOrders = 0;
    let totalReceivables = 0;
    let totalSalesAllTime = 0;
    let totalCostAllTime = 0;

    invoices.forEach((inv) => {
      totalSalesAllTime += inv.grandTotal;
      totalReceivables += inv.balanceAmount;

      const invDate = new Date(inv.date);
      if (inv.date === todayStr) {
        todaySales += inv.grandTotal;
        todayOrders += 1;
      }

      if (invDate.getMonth() === currentMonth && invDate.getFullYear() === currentYear) {
        monthSales += inv.grandTotal;
        monthOrders += 1;
      }

      // Compute item cost
      inv.items.forEach((item) => {
        totalCostAllTime += (item.purchasePrice || 0) * item.quantity;
      });
    });

    const totalProfit = totalSalesAllTime - totalCostAllTime;

    // Low stock items
    const lowStockProducts = products
      .filter((p) => p.stockQuantity <= p.lowStockThreshold)
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        stockQuantity: p.stockQuantity,
        lowStockThreshold: p.lowStockThreshold,
        unit: p.unit,
        category: p.category,
      }));

    // Top selling products
    const productSalesMap: {
      [id: string]: { name: string; sku: string; quantity: number; revenue: number; profit: number };
    } = {};

    invoices.forEach((inv) => {
      inv.items.forEach((item) => {
        if (!productSalesMap[item.productId]) {
          productSalesMap[item.productId] = {
            name: item.productName,
            sku: item.sku,
            quantity: 0,
            revenue: 0,
            profit: 0,
          };
        }
        productSalesMap[item.productId].quantity += item.quantity;
        productSalesMap[item.productId].revenue += item.totalAmount;
        productSalesMap[item.productId].profit +=
          item.taxableAmount - (item.purchasePrice || 0) * item.quantity;
      });
    });

    const topSellingProducts = Object.values(productSalesMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Recent invoices
    const recentInvoices = invoices.slice(0, 6);

    // Sales chart data (last 7 days)
    const salesChartDaily: Array<{ date: string; day: string; sales: number; collections: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });

      const dayInvoices = invoices.filter((inv) => inv.date === dateKey);
      const daySales = dayInvoices.reduce((s, inv) => s + inv.grandTotal, 0);

      const dayPayments = payments.filter((p) => p.date.startsWith(dateKey));
      const dayCollections = dayPayments.reduce((s, p) => s + p.amount, 0);

      salesChartDaily.push({
        date: dateKey,
        day: dayLabel,
        sales: daySales,
        collections: dayCollections,
      });
    }

    // Monthly chart data (last 6 months)
    const salesChartMonthly: Array<{ month: string; sales: number; tax: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mIdx = d.getMonth();
      const yIdx = d.getFullYear();
      const mLabel = d.toLocaleDateString('en-US', { month: 'short' });

      const mInvoices = invoices.filter((inv) => {
        const idate = new Date(inv.date);
        return idate.getMonth() === mIdx && idate.getFullYear() === yIdx;
      });

      const mSales = mInvoices.reduce((s, inv) => s + inv.grandTotal, 0);
      const mTax = mInvoices.reduce((s, inv) => s + inv.totalTax, 0);

      salesChartMonthly.push({
        month: mLabel,
        sales: mSales,
        tax: mTax,
      });
    }

    // AI generated dynamic advice prompt payload
    const inventoryValuationCost = products.reduce((sum, p) => sum + p.purchasePrice * p.stockQuantity, 0);
    const inventoryValuationRetail = products.reduce((sum, p) => sum + p.sellingPrice * p.stockQuantity, 0);

    return res.json({
      summary: {
        todaySales,
        todayOrders,
        monthSales,
        monthOrders,
        totalReceivables,
        totalCustomers: customers.length,
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
        totalSalesAllTime,
        totalProfit,
        inventoryValuationCost,
        inventoryValuationRetail,
      },
      salesChartDaily,
      salesChartMonthly,
      lowStockProducts,
      topSellingProducts,
      recentInvoices,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate dashboard report: ' + err.message });
  }
});

// Comprehensive Sales Report
router.get('/sales', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { startDate, endDate } = req.query;

    let invoices = db.getInvoices(tenantId);
    if (startDate) {
      invoices = invoices.filter((i) => i.date >= (startDate as string));
    }
    if (endDate) {
      invoices = invoices.filter((i) => i.date <= (endDate as string));
    }

    const totalInvoices = invoices.length;
    const totalSales = invoices.reduce((s, i) => s + i.grandTotal, 0);
    const totalTax = invoices.reduce((s, i) => s + i.totalTax, 0);
    const totalDiscount = invoices.reduce((s, i) => s + i.totalDiscount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalPending = invoices.reduce((s, i) => s + i.balanceAmount, 0);

    return res.json({
      metrics: {
        totalInvoices,
        totalSales,
        totalTax,
        totalDiscount,
        totalCollected,
        totalPending,
      },
      invoices,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate sales report: ' + err.message });
  }
});

// Product Sales & Profitability Report
router.get('/products', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const invoices = db.getInvoices(tenantId);
    const products = db.getProducts(tenantId);

    const productStats: {
      [id: string]: {
        id: string;
        name: string;
        sku: string;
        category: string;
        unitsSold: number;
        revenue: number;
        cost: number;
        profit: number;
        currentStock: number;
      };
    } = {};

    products.forEach((p) => {
      productStats[p.id] = {
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        unitsSold: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
        currentStock: p.stockQuantity,
      };
    });

    invoices.forEach((inv) => {
      inv.items.forEach((item) => {
        if (!productStats[item.productId]) {
          productStats[item.productId] = {
            id: item.productId,
            name: item.productName,
            sku: item.sku,
            category: 'Uncategorized',
            unitsSold: 0,
            revenue: 0,
            cost: 0,
            profit: 0,
            currentStock: 0,
          };
        }
        productStats[item.productId].unitsSold += item.quantity;
        productStats[item.productId].revenue += item.totalAmount;
        const lineCost = (item.purchasePrice || 0) * item.quantity;
        productStats[item.productId].cost += lineCost;
        productStats[item.productId].profit += item.taxableAmount - lineCost;
      });
    });

    const report = Object.values(productStats).sort((a, b) => b.revenue - a.revenue);
    return res.json(report);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch product report: ' + err.message });
  }
});

// Customer Receivables & Sales Report
router.get('/customers', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const customers = db.getCustomers(tenantId);
    const invoices = db.getInvoices(tenantId);

    const report = customers.map((c) => {
      const cInvoices = invoices.filter((i) => i.customerId === c.id);
      const totalSales = cInvoices.reduce((s, i) => s + i.grandTotal, 0);
      const totalPaid = cInvoices.reduce((s, i) => s + i.paidAmount, 0);
      const pendingBalance = c.currentBalance;
      const lastInvoiceDate = cInvoices.length > 0 ? cInvoices[0].date : null;

      return {
        id: c.id,
        name: c.name,
        companyName: c.companyName,
        phone: c.phone,
        gstin: c.gstin,
        customerType: c.customerType,
        totalSales,
        totalPaid,
        pendingBalance,
        creditLimit: c.creditLimit,
        invoiceCount: cInvoices.length,
        lastInvoiceDate,
      };
    });

    return res.json(report.sort((a, b) => b.pendingBalance - a.pendingBalance));
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch customer report: ' + err.message });
  }
});

// GST Tax Report (GSTR-1 format summary)
router.get('/gst', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const invoices = db.getInvoices(tenantId);

    let totalB2BValue = 0;
    let totalB2BTax = 0;
    let totalB2CValue = 0;
    let totalB2CTax = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalTaxableValue = 0;

    const rateWiseBreakup: {
      [rate: number]: { taxable: number; cgst: number; sgst: number; igst: number; total: number };
    } = {
      0: { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
      5: { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
      12: { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
      18: { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
      28: { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
    };

    invoices.forEach((inv) => {
      const isB2B = Boolean(inv.customerGstin && inv.customerGstin.trim().length > 0);
      if (isB2B) {
        totalB2BValue += inv.taxableSubtotal;
        totalB2BTax += inv.totalTax;
      } else {
        totalB2CValue += inv.taxableSubtotal;
        totalB2CTax += inv.totalTax;
      }

      totalTaxableValue += inv.taxableSubtotal;
      totalCgst += inv.cgstTotal;
      totalSgst += inv.sgstTotal;
      totalIgst += inv.igstTotal;

      inv.items.forEach((item) => {
        const rate = item.taxRate || 0;
        if (!rateWiseBreakup[rate]) {
          rateWiseBreakup[rate] = { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 };
        }
        rateWiseBreakup[rate].taxable += item.taxableAmount;
        rateWiseBreakup[rate].cgst += item.cgstAmount;
        rateWiseBreakup[rate].sgst += item.sgstAmount;
        rateWiseBreakup[rate].igst += item.igstAmount;
        rateWiseBreakup[rate].total += item.totalAmount;
      });
    });

    return res.json({
      summary: {
        totalTaxableValue: Math.round(totalTaxableValue * 100) / 100,
        totalCgst: Math.round(totalCgst * 100) / 100,
        totalSgst: Math.round(totalSgst * 100) / 100,
        totalIgst: Math.round(totalIgst * 100) / 100,
        totalTax: Math.round((totalCgst + totalSgst + totalIgst) * 100) / 100,
        totalB2BValue: Math.round(totalB2BValue * 100) / 100,
        totalB2BTax: Math.round(totalB2BTax * 100) / 100,
        totalB2CValue: Math.round(totalB2CValue * 100) / 100,
        totalB2CTax: Math.round(totalB2CTax * 100) / 100,
      },
      rateWiseBreakup,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate GST report: ' + err.message });
  }
});

export default router;
