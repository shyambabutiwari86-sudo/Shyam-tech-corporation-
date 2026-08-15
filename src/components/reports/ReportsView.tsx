import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  BarChart3,
  Download,
  Calendar,
  FileSpreadsheet,
  IndianRupee,
  TrendingUp,
  Receipt,
  Users,
  Boxes,
  PieChart as PieIcon,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export const ReportsView: React.FC = () => {
  const { tenant } = useAuth();
  const [activeTab, setActiveTab] = useState<'sales' | 'products' | 'customers' | 'gst'>('sales');
  const [loading, setLoading] = useState<boolean>(true);

  // Data states
  const [salesReport, setSalesReport] = useState<{ metrics: any; invoices: any[] } | null>(null);
  const [productReport, setProductReport] = useState<any[]>([]);
  const [customerReport, setCustomerReport] = useState<any[]>([]);
  const [gstReport, setGstReport] = useState<{ summary: any; rateWiseBreakup: Record<string, any> } | null>(
    null
  );

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReports = async () => {
    setLoading(true);
    try {
      const [sales, prods, custs, gst] = await Promise.all([
        api.getSalesReport({ startDate, endDate }),
        api.getProductReport(),
        api.getCustomerReport(),
        api.getGstReport(),
      ]);
      setSalesReport(sales);
      setProductReport(prods);
      setCustomerReport(custs);
      setGstReport(gst);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [tenant?.id]);

  // Export CSV Helper
  const exportToCSV = (filename: string, rows: any[]) => {
    if (!rows || rows.length === 0) return;
    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      '\n' +
      rows
        .map((row) =>
          keys
            .map((k) => {
              let cell = row[k] === null || row[k] === undefined ? '' : row[k];
              cell = typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
              cell = cell.replace(/"/g, '""');
              if (cell.search(/("|,|\n)/g) >= 0) {
                cell = `"${cell}"`;
              }
              return cell;
            })
            .join(separator)
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];

  return (
    <div id="reports-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Financial Reports & GST Analytics</h2>
          <p className="text-xs text-slate-500">
            Exportable sales ledger, product profitability margins, and GSTR-1 tax filings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadReports}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'sales') exportToCSV('sales_invoices_report', salesReport?.invoices || []);
              if (activeTab === 'products') exportToCSV('products_profit_report', productReport);
              if (activeTab === 'customers') exportToCSV('customer_receivables_report', customerReport);
              if (activeTab === 'gst') exportToCSV('gstr1_summary_report', [gstReport?.summary]);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV (Excel / Tally)</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold sm:w-max">
        {[
          { id: 'sales', label: 'Sales & Invoices' },
          { id: 'products', label: 'Product Margins & Profit' },
          { id: 'customers', label: 'Customer Receivables (Khata)' },
          { id: 'gst', label: 'GSTR-1 Tax Summary' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`rounded-lg px-4 py-2 transition-all ${
              activeTab === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SALES & INVOICES */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">Total Invoiced</span>
              <p className="mt-1 text-2xl font-black text-slate-900">
                ₹{salesReport?.metrics.totalSales.toLocaleString('en-IN') || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">{salesReport?.metrics.totalInvoices || 0} invoices</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">GST Tax Collected</span>
              <p className="mt-1 text-2xl font-black text-indigo-600">
                ₹{salesReport?.metrics.totalTax.toLocaleString('en-IN') || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Output tax liability</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">Collected Cash/UPI</span>
              <p className="mt-1 text-2xl font-black text-emerald-600">
                ₹{salesReport?.metrics.totalCollected.toLocaleString('en-IN') || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Realized revenue</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">Pending Receivables</span>
              <p className="mt-1 text-2xl font-black text-rose-600">
                ₹{salesReport?.metrics.totalPending.toLocaleString('en-IN') || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Customer credit outstanding</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Detailed Sales Invoices Register</h3>
              <span className="text-xs text-slate-500 font-medium">
                {salesReport?.invoices.length || 0} records
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4">Invoice #</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-3 text-right">Taxable</th>
                    <th className="py-2.5 px-3 text-right">Total Tax</th>
                    <th className="py-2.5 px-3 text-right">Grand Total</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesReport?.invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-4 text-slate-600">{inv.date}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">{inv.customerName}</td>
                      <td className="py-2.5 px-3 text-right">₹{inv.taxableSubtotal.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3 text-right">₹{inv.totalTax.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        ₹{inv.grandTotal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                            inv.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : inv.paymentStatus === 'PARTIAL'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {inv.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT PROFITABILITY */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Product Profitability & Margins</h3>
                <p className="text-xs text-slate-500">Revenue, cost of goods sold (COGS), and gross profit</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-3">SKU / Category</th>
                    <th className="py-3 px-3 text-center">Units Sold</th>
                    <th className="py-3 px-3 text-right">Revenue</th>
                    <th className="py-3 px-3 text-right">COGS (Cost)</th>
                    <th className="py-3 px-3 text-right">Net Profit</th>
                    <th className="py-3 px-4 text-center">Stock on Hand</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productReport.map((p) => {
                    const profitMargin = p.revenue > 0 ? Math.round((p.profit / p.revenue) * 100) : 0;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                        <td className="py-3 px-3 text-slate-500">
                          <span className="font-mono text-[10px]">{p.sku}</span> &bull; {p.category}
                        </td>
                        <td className="py-3 px-3 text-center font-bold">{p.unitsSold}</td>
                        <td className="py-3 px-3 text-right font-semibold text-slate-900">
                          ₹{p.revenue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-500">
                          ₹{p.cost.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className="font-black text-emerald-600">₹{p.profit.toLocaleString('en-IN')}</span>
                          <span className="block text-[10px] text-slate-400">({profitMargin}%)</span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800">{p.currentStock}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMER RECEIVABLES */}
      {activeTab === 'customers' && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Customer Receivables & Khata Aging</h3>
                <p className="text-xs text-slate-500">Total billings, payments, and outstanding balances</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-3">Phone / GSTIN</th>
                    <th className="py-3 px-3 text-center">Invoices</th>
                    <th className="py-3 px-3 text-right">Total Billed</th>
                    <th className="py-3 px-3 text-right">Total Paid</th>
                    <th className="py-3 px-4 text-right">Outstanding Khata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerReport.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{c.name}</p>
                        {c.companyName && <p className="text-[10px] text-slate-500">{c.companyName}</p>}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        <p>{c.phone}</p>
                        {c.gstin && <p className="font-mono text-[10px] text-slate-400">{c.gstin}</p>}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold">{c.invoiceCount}</td>
                      <td className="py-3 px-3 text-right font-medium">₹{c.totalSales.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-3 text-right text-emerald-600 font-medium">
                        ₹{c.totalPaid.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.pendingBalance > 0 ? (
                          <span className="font-black text-rose-600 text-sm">
                            ₹{c.pendingBalance.toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-600">Settled (₹0)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GSTR-1 TAX SUMMARY */}
      {activeTab === 'gst' && gstReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">Total Taxable Value</span>
              <p className="mt-1 text-2xl font-black text-slate-900">
                ₹{gstReport.summary.totalTaxableValue.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">CGST (Central Tax)</span>
              <p className="mt-1 text-2xl font-black text-indigo-600">
                ₹{gstReport.summary.totalCgst.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">SGST (State Tax)</span>
              <p className="mt-1 text-2xl font-black text-indigo-600">
                ₹{gstReport.summary.totalSgst.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-500">IGST (Integrated Tax)</span>
              <p className="mt-1 text-2xl font-black text-indigo-600">
                ₹{gstReport.summary.totalIgst.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Rate wise breakup table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="font-bold text-slate-900 text-sm">GSTR-1 Rate-Wise Tax Breakup</h3>
              <p className="text-xs text-slate-500">Summary categorized by GST slabs (0%, 5%, 12%, 18%, 28%)</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 text-[11px]">
                  <tr>
                    <th className="py-3 px-4">GST Rate Slabs</th>
                    <th className="py-3 px-4 text-right">Taxable Amount (₹)</th>
                    <th className="py-3 px-4 text-right">CGST (₹)</th>
                    <th className="py-3 px-4 text-right">SGST (₹)</th>
                    <th className="py-3 px-4 text-right">IGST (₹)</th>
                    <th className="py-3 px-4 text-right">Total Invoice Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(gstReport.rateWiseBreakup).map(([rate, data]: any) => (
                    <tr key={rate} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{rate}% GST Slab</td>
                      <td className="py-3 px-4 text-right font-medium">₹{data.taxable.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right">₹{data.cgst.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right">₹{data.sgst.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right">₹{data.igst.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        ₹{data.total.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
