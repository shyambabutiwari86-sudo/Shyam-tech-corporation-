import { Router, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { db } from '../db.ts';
import { authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Lazy initialize Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Build contextual business snapshot
function buildTenantContext(tenantId: string) {
  const tenant = db.getTenantById(tenantId);
  const invoices = db.getInvoices(tenantId);
  const products = db.getProducts(tenantId);
  const customers = db.getCustomers(tenantId);
  const payments = db.getPayments(tenantId);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let todaySales = 0;
  let monthSales = 0;
  let totalSales = 0;
  let totalReceivables = 0;

  invoices.forEach((inv) => {
    totalSales += inv.grandTotal;
    totalReceivables += inv.balanceAmount;
    if (inv.date === todayStr) {
      todaySales += inv.grandTotal;
    }
    const invDate = new Date(inv.date);
    if (invDate.getMonth() === currentMonth && invDate.getFullYear() === currentYear) {
      monthSales += inv.grandTotal;
    }
  });

  const lowStock = products
    .filter((p) => p.stockQuantity <= p.lowStockThreshold)
    .map((p) => `${p.name} (SKU: ${p.sku}) - Current Stock: ${p.stockQuantity} ${p.unit}, Threshold: ${p.lowStockThreshold}`);

  const pendingCustomers = customers
    .filter((c) => c.currentBalance > 0)
    .map((c) => `${c.name} (${c.companyName || 'Retail'}) - Pending: ₹${c.currentBalance.toLocaleString('en-IN')}, Phone: ${c.phone}`);

  // Product sales aggregate
  const prodSales: { [id: string]: { name: string; qty: number; revenue: number } } = {};
  invoices.forEach((inv) => {
    inv.items.forEach((item) => {
      if (!prodSales[item.productId]) {
        prodSales[item.productId] = { name: item.productName, qty: 0, revenue: 0 };
      }
      prodSales[item.productId].qty += item.quantity;
      prodSales[item.productId].revenue += item.totalAmount;
    });
  });

  const topProducts = Object.values(prodSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((p, idx) => `${idx + 1}. ${p.name} - Sold: ${p.qty} units, Revenue: ₹${p.revenue.toLocaleString('en-IN')}`);

  const recentInvoicesList = invoices.slice(0, 5).map((inv) =>
    `#${inv.invoiceNumber} on ${inv.date} to ${inv.customerName} - Total: ₹${inv.grandTotal}, Status: ${inv.paymentStatus}, Balance: ₹${inv.balanceAmount}`
  );

  return {
    businessName: tenant?.name || 'My Business',
    ownerName: tenant?.ownerName || 'Owner',
    city: tenant?.city || 'India',
    gstin: tenant?.gstin || 'N/A',
    todaySales: `₹${todaySales.toLocaleString('en-IN')}`,
    monthSales: `₹${monthSales.toLocaleString('en-IN')}`,
    totalSales: `₹${totalSales.toLocaleString('en-IN')}`,
    totalReceivables: `₹${totalReceivables.toLocaleString('en-IN')}`,
    totalProductsCount: products.length,
    lowStockCount: lowStock.length,
    lowStockList: lowStock.length > 0 ? lowStock.join('\n') : 'No products are currently low in stock.',
    pendingCustomersCount: pendingCustomers.length,
    pendingCustomersList: pendingCustomers.length > 0 ? pendingCustomers.join('\n') : 'No outstanding customer balances.',
    topProductsList: topProducts.length > 0 ? topProducts.join('\n') : 'No sales recorded yet.',
    recentInvoices: recentInvoicesList.join('\n'),
  };
}

// Interactive AI Business Assistant Chat Endpoint
router.post('/chat', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { message, conversationHistory } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const context = buildTenantContext(tenantId);
    const systemPrompt = `You are "Shyam Business AI", an expert AI Business Advisor and Executive Assistant for "${context.businessName}" (owned by ${context.ownerName} in ${context.city}, India).

You have direct access to the live, real-time business management database. Here is the verified real-time snapshot of the business:

=== LIVE BUSINESS SNAPSHOT ===
Business Name: ${context.businessName}
GSTIN: ${context.gstin}
Owner: ${context.ownerName}
Currency: INR (₹)
Today's Sales: ${context.todaySales}
This Month's Sales: ${context.monthSales}
All-Time Sales: ${context.totalSales}
Total Pending Receivables (Khata / Udhar): ${context.totalReceivables}
Total Products in Catalog: ${context.totalProductsCount}
Low Stock Alert Count: ${context.lowStockCount}

[LOW STOCK PRODUCTS]
${context.lowStockList}

[CUSTOMERS WITH OUTSTANDING BALANCES / PENDING PAYMENTS]
${context.pendingCustomersList}

[TOP SELLING PRODUCTS BY REVENUE]
${context.topProductsList}

[RECENT INVOICES]
${context.recentInvoices}
==============================

YOUR INSTRUCTIONS:
1. Provide accurate, direct, actionable, and helpful business answers strictly grounded in the database data above.
2. You can communicate in English, Hinglish, or Hindi fluently depending on how the user asks (e.g. if asked in Hindi or Hinglish like "Aaj kitna bika?", respond warmly in Hinglish/Hindi with clear numbers).
3. If asked about sales, give exact numbers from the snapshot.
4. If asked about low stock or pending payments, list the specific items/customers with actionable recommendations (e.g. suggesting sending WhatsApp payment reminders or creating reorder purchase requests).
5. Format your answers cleanly with Markdown bullet points, bold numbers, and rupee signs (₹).
6. Keep answers concise, executive-level, and respectful.`;

    const ai = getGeminiClient();

    if (!ai) {
      // Fallback generator when API key is not configured
      let reply = `**Live Business Snapshot for ${context.businessName}**\n\n`;
      const q = message.toLowerCase();

      if (q.includes('sale') || q.includes('aaj') || q.includes('month') || q.includes('kamai')) {
        reply += `📊 **Sales Metrics:**\n- **Today's Sales:** ${context.todaySales}\n- **This Month's Sales:** ${context.monthSales}\n- **All-Time Sales:** ${context.totalSales}\n\n`;
      } else if (q.includes('stock') || q.includes('khatam') || q.includes('inventory') || q.includes('item')) {
        reply += `⚠️ **Stock Status:**\n${context.lowStockList}\n\n💡 *Tip: We recommend creating purchase orders for items below safety threshold.*`;
      } else if (q.includes('customer') || q.includes('pending') || q.includes('payment') || q.includes('udhar') || q.includes('khata') || q.includes('baki')) {
        reply += `💰 **Outstanding Receivables (${context.totalReceivables}):**\n${context.pendingCustomersList}\n\n📲 *You can send instant WhatsApp reminders from the CRM module.*`;
      } else if (q.includes('top') || q.includes('best') || q.includes('most') || q.includes('selling')) {
        reply += `🏆 **Top Selling Products:**\n${context.topProductsList}\n\n`;
      } else {
        reply += `Here is your current business summary:\n- **Today's Revenue:** ${context.todaySales}\n- **Month's Revenue:** ${context.monthSales}\n- **Pending Payments to Collect:** ${context.totalReceivables}\n- **Low Stock Alerts:** ${context.lowStockCount} items\n\nAsk me anything about your invoices, customers, stock alerts, or financial health!`;
      }

      return res.json({
        reply,
        model: 'local-analytics-engine',
        contextUsed: true,
      });
    }

    // Call Gemini 3.7 Flash
    const contents: any[] = [];
    if (Array.isArray(conversationHistory)) {
      for (const msg of conversationHistory.slice(-6)) {
        contents.push({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }],
        });
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    let reply = '';
    let modelUsed = 'gemini-2.5-flash';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.3,
        },
      });
      reply = response.text || 'I analyzed your business data. Please let me know how else I can assist you.';
    } catch (genErr: any) {
      console.warn('Primary Gemini call failed, trying backup model or local reasoning:', genErr?.message);
      try {
        const backupResponse = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          contents: contents,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.3,
          },
        });
        reply = backupResponse.text || 'I analyzed your business data.';
        modelUsed = 'gemini-2.5-pro';
      } catch (backupErr) {
        // Resilient fallback to ground truth deterministic analytics engine
        modelUsed = 'local-analytics-grounding';
        const q = message.toLowerCase();
        reply = `**Business Intelligence Report for ${context.businessName}**\n\n`;
        if (q.includes('sale') || q.includes('aaj') || q.includes('month') || q.includes('kamai') || q.includes('revenue')) {
          reply += `📊 **Sales Snapshot:**\n- **Today's Sales:** ${context.todaySales}\n- **This Month's Sales:** ${context.monthSales}\n- **All-Time Sales:** ${context.totalSales}\n\n`;
        } else if (q.includes('stock') || q.includes('khatam') || q.includes('inventory') || q.includes('item') || q.includes('low')) {
          reply += `⚠️ **Stock Alert Status (${context.lowStockCount} items below safety limit):**\n${context.lowStockList}\n\n💡 *Actionable Advice: Reorder immediately from your regular distributor to prevent stockouts during peak business hours.*`;
        } else if (q.includes('customer') || q.includes('pending') || q.includes('payment') || q.includes('udhar') || q.includes('khata') || q.includes('baki') || q.includes('due')) {
          reply += `💰 **Outstanding Receivables (${context.totalReceivables}):**\n${context.pendingCustomersList}\n\n📲 *Recommendation: Send instant WhatsApp payment reminders with invoice details directly from the CRM tab.*`;
        } else if (q.includes('top') || q.includes('best') || q.includes('most') || q.includes('selling')) {
          reply += `🏆 **Top 5 Revenue Generating Products:**\n${context.topProductsList}\n\n`;
        } else {
          reply += `Here is your current operational snapshot:\n- **Today's Revenue:** ${context.todaySales}\n- **Month's Revenue:** ${context.monthSales}\n- **Pending Payments to Collect:** ${context.totalReceivables}\n- **Low Stock Alerts:** ${context.lowStockCount} items\n\nRecent Invoices:\n${context.recentInvoices}\n\nFeel free to ask specific questions about inventory reorders, overdue customers, or GST tax calculations!`;
        }
      }
    }

    return res.json({
      reply,
      model: modelUsed,
      contextUsed: true,
    });
  } catch (err: any) {
    console.error('AI Assistant error:', err);
    return res.status(500).json({ error: 'AI Assistant error: ' + err.message });
  }
});

// Quick AI Insights Banner for Dashboard
router.get('/insights', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const context = buildTenantContext(tenantId);

    const fallbackInsights = [
      {
        id: 'ins_1',
        title: 'Cash Flow Action',
        description: `You have ${context.totalReceivables} pending across ${context.pendingCustomersCount} customers. Send WhatsApp reminders to accelerate collections.`,
        type: 'warning',
      },
      {
        id: 'ins_2',
        title: 'Inventory Alert',
        description: `${context.lowStockCount} items have reached low stock thresholds. Reorder now to avoid stockouts.`,
        type: 'alert',
      },
      {
        id: 'ins_3',
        title: 'Revenue Momentum',
        description: `This month's sales are at ${context.monthSales}. Wire coils and Inverters represent your highest margin category.`,
        type: 'success',
      },
    ];

    const ai = getGeminiClient();
    if (!ai) {
      return res.json(fallbackInsights);
    }

    try {
      const prompt = `Based on this Indian retail business data:
Business: ${context.businessName}
Today: ${context.todaySales}
Month: ${context.monthSales}
Pending Receivables: ${context.totalReceivables} (${context.pendingCustomersCount} customers)
Low Stock: ${context.lowStockCount} items (${context.lowStockList})
Top items: ${context.topProductsList}

Generate 3 concise, highly actionable business insight bullet points formatted strictly as JSON array of objects with keys: "id" (string), "title" (short title), "description" (1-2 sentences), "type" ("warning" | "alert" | "success" | "info"). Return pure JSON only.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const parsed = JSON.parse(response.text || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) {
        return res.json(parsed);
      }
      return res.json(fallbackInsights);
    } catch (aiErr) {
      return res.json(fallbackInsights);
    }
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate insights: ' + err.message });
  }
});

export default router;
