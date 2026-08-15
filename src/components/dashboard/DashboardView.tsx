import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { DashboardData, Invoice, Product, AIInsight } from '../../types';
import {
  TrendingUp,
  Receipt,
  AlertCircle,
  Package,
  Users,
  Sparkles,
  ArrowUpRight,
  Clock,
  IndianRupee,
  RefreshCw,
  Plus,
  FileText,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';

interface DashboardViewProps {
  onOpenNewInvoice: () => void;
  onViewInvoice: (invoice: Invoice) => void;
  onOpenProductRestock: (product: Product) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenNewInvoice,
  onViewInvoice,
  onOpenProductRestock,
}) => {
  const { tenant, setActiveView, setIsAiDrawerOpen } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [chartTab, setChartTab] = useState<'daily' | 'monthly'>('daily');

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [dashData, aiInsights] = await Promise.all([
        api.getDashboardData(),
        api.getAiInsights().catch(() => []),
      ]);
      setData(dashData);
      setInsights(aiInsights);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [tenant?.id]);

  if (loading && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-sm font-medium text-slate-500">Loading Business Dashboard...</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {
    todaySales: 0,
    todayOrders: 0,
    monthSales: 0,
    monthOrders: 0,
    totalReceivables: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStockCount: 0,
    totalSalesAllTime: 0,
    totalProfit: 0,
    inventoryValuationCost: 0,
    inventoryValuationRetail: 0,
  };

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
              Live Business Hub
            </span>
            <span className="text-xs text-slate-400 font-mono">GSTIN: {tenant?.gstin || 'N/A'}</span>
          </div>
          <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            {tenant?.name}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Welcome back, <span className="font-semibold text-white">{tenant?.ownerName}</span>. Here is your daily performance summary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDashboard}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAiDrawerOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 active:scale-95 transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>Ask Business AI</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewInvoice}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-500 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>+ Create Invoice</span>
          </button>
        </div>
      </div>

      {/* AI Real-Time Insights Widget */}
      {insights.length > 0 && (
        <div
          id="ai-insights-banner"
          className="relative overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-white p-4 shadow-xs"
        >
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-bold text-indigo-950 text-sm">
                Shyam AI Intelligence & Recommendations
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsAiDrawerOpen(true)}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline"
            >
              Open AI Chat &rarr;
            </button>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                onClick={() => setIsAiDrawerOpen(true)}
                className="cursor-pointer rounded-xl border border-indigo-100/80 bg-white/80 p-3 hover:border-indigo-300 hover:shadow-xs transition-all"
              >
                <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-900">
                  {ins.type === 'alert' && <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />}
                  {ins.type === 'warning' && <AlertCircle className="h-3.5 w-3.5 text-amber-500" />}
                  {ins.type === 'success' && <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />}
                  <span>{ins.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {ins.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Today's Sales */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Today's Sales</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">
            ₹{summary.todaySales.toLocaleString('en-IN')}
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{summary.todayOrders} invoice(s) today</span>
            <span className="font-semibold text-emerald-600">Active</span>
          </div>
        </div>

        {/* Monthly Sales */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">This Month Sales</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">
            ₹{summary.monthSales.toLocaleString('en-IN')}
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{summary.monthOrders} orders in current month</span>
            <button
              type="button"
              onClick={() => setActiveView('reports')}
              className="font-semibold text-indigo-600 hover:underline"
            >
              Report
            </button>
          </div>
        </div>

        {/* Pending Payments (Khata) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Pending Receivables</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-amber-600">
            ₹{summary.totalReceivables.toLocaleString('en-IN')}
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>Customer Udhar / Khata</span>
            <button
              type="button"
              onClick={() => setActiveView('crm')}
              className="font-semibold text-amber-700 hover:underline"
            >
              Collect
            </button>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Low Stock Alert</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-600">
            {summary.lowStockCount} <span className="text-sm font-semibold text-slate-600">items</span>
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{summary.totalProducts} Total in catalog</span>
            <button
              type="button"
              onClick={() => setActiveView('inventory')}
              className="font-semibold text-rose-600 hover:underline"
            >
              Reorder
            </button>
          </div>
        </div>
      </div>

      {/* Main Charts & Analytics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Sales Performance Chart (2 cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Sales Revenue Trend</h3>
              <p className="text-xs text-slate-500">Daily collections vs billing trend</p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setChartTab('daily')}
                className={`rounded-lg px-3 py-1 transition-all ${
                  chartTab === 'daily' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                7-Day Daily
              </button>
              <button
                type="button"
                onClick={() => setChartTab('monthly')}
                className={`rounded-lg px-3 py-1 transition-all ${
                  chartTab === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                6-Month Trend
              </button>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'daily' ? (
                <BarChart data={data?.salesChartDaily || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                  />
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      color: '#fff',
                      borderRadius: '12px',
                      border: 'none',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="sales" name="Billed Sales" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="collections" name="Collected" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={data?.salesChartMonthly || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                  />
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      color: '#fff',
                      borderRadius: '12px',
                      border: 'none',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="sales" name="Monthly Sales" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="tax" name="GST Collected" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Selling Products Ranking (1 col) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Top Selling Products</h3>
                <p className="text-xs text-slate-500">Highest revenue contributors</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('inventory')}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                Catalog &rarr;
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {(data?.topSellingProducts || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No product sales yet</p>
              ) : (
                data?.topSellingProducts.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-700">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900 line-clamp-1">{p.name}</p>
                        <p className="text-[11px] text-slate-500">{p.quantity} units sold</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-900">
                        ₹{p.revenue.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] font-medium text-emerald-600">
                        +₹{Math.round(p.profit).toLocaleString('en-IN')} profit
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs border border-slate-100">
            <div className="flex justify-between text-slate-600">
              <span>Total Inventory Value (Cost):</span>
              <span className="font-bold text-slate-900">
                ₹{summary.inventoryValuationCost.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 mt-1">
              <span>Retail Value:</span>
              <span className="font-bold text-emerald-700">
                ₹{summary.inventoryValuationRetail.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Invoices & Low Stock Items */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Invoices Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Recent Invoices</h3>
              <p className="text-xs text-slate-500">Latest GST tax invoices generated</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('billing')}
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              All Invoices &rarr;
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-slate-500 font-semibold">
                <tr>
                  <th className="pb-2">Invoice #</th>
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2 text-right">Amount</th>
                  <th className="pb-2 text-center">Status</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentInvoices || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No invoices recorded yet. Click "+ Create Invoice" to start.
                    </td>
                  </tr>
                ) : (
                  data?.recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 font-mono font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-2.5 font-medium text-slate-800 line-clamp-1 max-w-[140px]">
                        {inv.customerName}
                      </td>
                      <td className="py-2.5 text-slate-500 whitespace-nowrap">{inv.date}</td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        ₹{inv.grandTotal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 text-center">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onViewInvoice(inv)}
                          className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          View/Print
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Refill Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <div>
                <h3 className="font-bold text-slate-900 text-base">Low Stock Attention</h3>
                <p className="text-xs text-slate-500">Products near or below safety threshold</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('inventory')}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Inventory Management &rarr;
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {(data?.lowStockProducts || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <CheckCircle className="mx-auto h-6 w-6 text-emerald-500 mb-1" />
                <span>All items are comfortably above stock thresholds!</span>
              </div>
            ) : (
              data?.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-bold text-slate-900 text-xs">{p.name}</p>
                    <p className="text-[11px] text-slate-500">
                      SKU: {p.sku} &bull; Category: {p.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-black text-rose-600 text-xs">
                        {p.stockQuantity} {p.unit}
                      </span>
                      <p className="text-[10px] text-slate-400">Threshold: {p.lowStockThreshold}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProductRestock(p as any)}
                      className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      + Refill
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
