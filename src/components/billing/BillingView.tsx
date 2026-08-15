import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Invoice, Customer, Product } from '../../types';
import { InvoicePrintView } from './InvoicePrintView';
import {
  ReceiptText,
  Plus,
  Search,
  Filter,
  Eye,
  CreditCard,
  Printer,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  UserPlus,
  RefreshCw,
  X,
} from 'lucide-react';

interface BillingViewProps {
  initialCreateOpen?: boolean;
  onResetInitialCreate?: () => void;
}

interface NewLineItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  purchasePrice: number;
  discountPercent: number;
  taxRate: number;
  stockAvailable: number;
}

export const BillingView: React.FC<BillingViewProps> = ({
  initialCreateOpen = false,
  onResetInitialCreate,
}) => {
  const { tenant } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(initialCreateOpen);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [isQuickCustomerOpen, setIsQuickCustomerOpen] = useState(false);

  // Record Payment form state
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMode, setPayMode] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'CARD'>('UPI');
  const [payRefNo, setPayRefNo] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  // New Invoice Form state
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split('T')[0];
  });
  const [lineItems, setLineItems] = useState<NewLineItem[]>([
    {
      id: 'item_1',
      productId: '',
      productName: '',
      sku: '',
      hsnCode: '',
      quantity: 1,
      unit: 'Pcs',
      unitPrice: 0,
      purchasePrice: 0,
      discountPercent: 0,
      taxRate: 18,
      stockAvailable: 0,
    },
  ]);
  const [initialPaymentAmount, setInitialPaymentAmount] = useState<number>(0);
  const [initialPaymentMode, setInitialPaymentMode] = useState<
    'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'CARD'
  >('CASH');
  const [initialPaymentRef, setInitialPaymentRef] = useState('');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Quick customer state
  const [qCustName, setQCustName] = useState('');
  const [qCustPhone, setQCustPhone] = useState('');
  const [qCustGstin, setQCustGstin] = useState('');
  const [qCustState, setQCustState] = useState(tenant?.state || 'Uttar Pradesh');
  const [qCustType, setQCustType] = useState<'B2B' | 'B2C'>('B2C');

  const loadData = async () => {
    setLoading(true);
    try {
      const [invList, custList, prodList] = await Promise.all([
        api.getInvoices(),
        api.getCustomers(),
        api.getProducts(),
      ]);
      setInvoices(invList);
      setCustomers(custList);
      setProducts(prodList);
    } catch (err) {
      console.error('Failed to load billing data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tenant?.id]);

  useEffect(() => {
    if (initialCreateOpen) {
      setIsCreateModalOpen(true);
      if (onResetInitialCreate) onResetInitialCreate();
    }
  }, [initialCreateOpen]);

  // Handle selected customer details
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const isInterState = Boolean(
    selectedCustomer &&
      tenant &&
      selectedCustomer.state &&
      tenant.state &&
      selectedCustomer.state.trim().toLowerCase() !== tenant.state.trim().toLowerCase()
  );

  // Line item change helper
  const handleItemProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        hsnCode: prod.hsnCode,
        unit: prod.unit,
        unitPrice: prod.sellingPrice,
        purchasePrice: prod.purchasePrice,
        taxRate: prod.taxRate,
        stockAvailable: prod.stockQuantity,
      };
      return copy;
    });
  };

  const handleItemChange = (index: number, field: keyof NewLineItem, value: any) => {
    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        [field]: value,
      };
      return copy;
    });
  };

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `item_${Date.now()}`,
        productId: '',
        productName: '',
        sku: '',
        hsnCode: '',
        quantity: 1,
        unit: 'Pcs',
        unitPrice: 0,
        purchasePrice: 0,
        discountPercent: 0,
        taxRate: 18,
        stockAvailable: 0,
      },
    ]);
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Compute live calculations
  const calculatedItems = lineItems.map((item) => {
    const gross = (item.quantity || 0) * (item.unitPrice || 0);
    const disc = gross * ((item.discountPercent || 0) / 100);
    const taxable = Math.max(0, gross - disc);
    const taxRate = item.taxRate || 0;
    const totalTax = taxable * (taxRate / 100);
    const total = taxable + totalTax;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    if (isInterState) {
      igst = totalTax;
    } else {
      cgst = totalTax / 2;
      sgst = totalTax / 2;
    }

    return {
      ...item,
      gross,
      disc,
      taxable,
      cgst,
      sgst,
      igst,
      totalTax,
      total,
    };
  });

  const subtotal = calculatedItems.reduce((s, i) => s + i.gross, 0);
  const totalDiscount = calculatedItems.reduce((s, i) => s + i.disc, 0);
  const taxableSubtotal = calculatedItems.reduce((s, i) => s + i.taxable, 0);
  const cgstTotal = calculatedItems.reduce((s, i) => s + i.cgst, 0);
  const sgstTotal = calculatedItems.reduce((s, i) => s + i.sgst, 0);
  const igstTotal = calculatedItems.reduce((s, i) => s + i.igst, 0);
  const totalTax = calculatedItems.reduce((s, i) => s + i.totalTax, 0);
  const unroundedGrandTotal = taxableSubtotal + totalTax;
  const grandTotal = Math.round(unroundedGrandTotal);
  const roundOff = Math.round((grandTotal - unroundedGrandTotal) * 100) / 100;

  // Save new invoice
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedCustomerId) {
      setFormError('Please select or create a customer.');
      return;
    }

    const validItems = lineItems.filter((i) => i.productName.trim() && i.quantity > 0);
    if (validItems.length === 0) {
      setFormError('Please add at least one valid product line item.');
      return;
    }

    setCreateSubmitting(true);
    try {
      const payload = {
        customerId: selectedCustomerId,
        date: invoiceDate,
        dueDate: dueDate,
        items: lineItems.map((item) => ({
          productId: item.productId || 'custom_prod',
          productName: item.productName,
          sku: item.sku || 'N/A',
          hsnCode: item.hsnCode || '8504',
          quantity: Number(item.quantity),
          unit: item.unit || 'Pcs',
          unitPrice: Number(item.unitPrice),
          purchasePrice: Number(item.purchasePrice || 0),
          discountPercent: Number(item.discountPercent || 0),
          taxRate: Number(item.taxRate || 0),
        })),
        notes: invoiceNotes,
        initialPayment:
          initialPaymentAmount > 0
            ? {
                amount: Number(initialPaymentAmount),
                paymentMode: initialPaymentMode,
                referenceNo: initialPaymentRef,
                notes: 'Initial payment recorded during invoice generation',
              }
            : undefined,
      };

      const newInv = await api.createInvoice(payload);
      setIsCreateModalOpen(false);
      await loadData();
      setSelectedInvoiceForPrint(newInv);
    } catch (err: any) {
      setFormError(err.message || 'Failed to create invoice');
    } finally {
      setCreateSubmitting(false);
    }
  };

  // Quick Customer Creation
  const handleCreateQuickCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qCustName.trim() || !qCustPhone.trim()) return;

    try {
      const newCust = await api.createCustomer({
        name: qCustName,
        phone: qCustPhone,
        gstin: qCustGstin,
        state: qCustState,
        customerType: qCustType,
        address: `${qCustState}, India`,
        city: tenant?.city || 'Local',
        creditLimit: 50000,
        openingBalance: 0,
        currentBalance: 0,
      });

      setCustomers((prev) => [newCust, ...prev]);
      setSelectedCustomerId(newCust.id);
      setIsQuickCustomerOpen(false);
      setQCustName('');
      setQCustPhone('');
      setQCustGstin('');
    } catch (err: any) {
      alert('Failed to add customer: ' + err.message);
    }
  };

  // Record Payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceForPayment) return;
    if (payAmount <= 0) {
      alert('Please enter an amount greater than 0');
      return;
    }

    setPaymentSubmitting(true);
    try {
      await api.recordPayment(selectedInvoiceForPayment.id, {
        amount: Number(payAmount),
        paymentMode: payMode,
        referenceNo: payRefNo,
        notes: payNotes,
      });

      setSelectedInvoiceForPayment(null);
      setPayAmount(0);
      setPayRefNo('');
      setPayNotes('');
      await loadData();
    } catch (err: any) {
      alert('Failed to record payment: ' + err.message);
    } finally {
      setPaymentSubmitting(false);
    }
  };

  // Filtered invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.customerPhone.includes(searchQuery);

    const matchesStatus = statusFilter === 'ALL' || inv.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div id="billing-view" className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Billing & GST Invoices</h2>
          <p className="text-xs text-slate-500">
            Generate compliant Indian GST Tax Invoices and manage collections
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            id="create-invoice-btn"
            onClick={() => {
              setLineItems([
                {
                  id: 'item_1',
                  productId: '',
                  productName: '',
                  sku: '',
                  hsnCode: '',
                  quantity: 1,
                  unit: 'Pcs',
                  unitPrice: 0,
                  purchasePrice: 0,
                  discountPercent: 0,
                  taxRate: 18,
                  stockAvailable: 0,
                },
              ]);
              setInitialPaymentAmount(0);
              setIsCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>+ Create GST Invoice</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice number, customer name, phone..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs focus:border-emerald-500 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {['ALL', 'PAID', 'PENDING', 'PARTIAL'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1 transition-all ${
                  statusFilter === status ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 font-bold text-slate-600 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Customer Details</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Taxable</th>
                <th className="py-3 px-4 text-right">GST Total</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <ReceiptText className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No invoices found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery ? 'Try changing your search filters' : 'Create your first invoice to get started'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{inv.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {inv.customerPhone} {inv.customerGstin ? `• ${inv.customerGstin}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                      <p>{inv.date}</p>
                      <p className="text-[10px] text-slate-400">Due: {inv.dueDate}</p>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700 font-medium">
                      ₹{inv.taxableSubtotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700">
                      ₹{inv.totalTax.toLocaleString('en-IN')}
                      <span className="block text-[10px] text-slate-400">
                        {inv.isInterState ? 'IGST' : 'CGST+SGST'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-black text-slate-900 text-sm">
                      ₹{inv.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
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
                    <td className="py-3 px-4 text-right font-bold">
                      {inv.balanceAmount > 0 ? (
                        <span className="text-rose-600">₹{inv.balanceAmount.toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-emerald-600">₹0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceForPrint(inv)}
                          title="View / Print Tax Invoice"
                          className="flex h-7 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print</span>
                        </button>

                        {inv.balanceAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInvoiceForPayment(inv);
                              setPayAmount(inv.balanceAmount);
                            }}
                            title="Record Payment"
                            className="flex h-7 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>Collect</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE NEW INVOICE MODAL */}
      {isCreateModalOpen && (
        <div
          id="create-invoice-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div className="relative w-full max-w-5xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl transition-all my-8 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create New GST Tax Invoice</h3>
                  <p className="text-xs text-slate-500">
                    Seller: <span className="font-semibold text-slate-700">{tenant?.name}</span> ({tenant?.state})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            {/* Modal Scrollable Body */}
            <form onSubmit={handleCreateInvoice} className="flex-1 overflow-y-auto pt-4 space-y-6 pr-1">
              {/* Customer & Invoice Dates Row */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-3">
                {/* Customer Selector */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Select Customer *</label>
                    <button
                      type="button"
                      onClick={() => setIsQuickCustomerOpen(true)}
                      className="text-[11px] font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                    >
                      <UserPlus className="h-3 w-3" />
                      <span>+ New</span>
                    </button>
                  </div>
                  <select
                    required
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium"
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.companyName ? `(${c.companyName})` : ''} - {c.phone}
                      </option>
                    ))}
                  </select>

                  {selectedCustomer && (
                    <div className="mt-2 text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                      <p className="font-semibold text-slate-900">{selectedCustomer.name}</p>
                      <p>State: {selectedCustomer.state} {isInterState ? '(Inter-State IGST)' : '(Intra-State CGST+SGST)'}</p>
                      <p>GSTIN: {selectedCustomer.gstin || 'Consumer (B2C)'}</p>
                      <p className="text-amber-700 font-medium">Khata Balance: ₹{selectedCustomer.currentBalance.toLocaleString('en-IN')}</p>
                    </div>
                  )}
                </div>

                {/* Invoice Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Date *</label>
                  <input
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Line Items Builder */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Product Line Items ({lineItems.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddLineItem}
                    className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                      <tr>
                        <th className="py-2.5 px-3 w-48">Select Item / Name</th>
                        <th className="py-2.5 px-2 w-20">HSN</th>
                        <th className="py-2.5 px-2 w-20">Qty</th>
                        <th className="py-2.5 px-2 w-20">Unit</th>
                        <th className="py-2.5 px-2 w-24">Price (₹)</th>
                        <th className="py-2.5 px-2 w-16">Disc %</th>
                        <th className="py-2.5 px-2 w-20">GST %</th>
                        <th className="py-2.5 px-2 text-right">Taxable</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                        <th className="py-2.5 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {lineItems.map((item, idx) => {
                        const calculated = calculatedItems[idx];
                        return (
                          <tr key={item.id}>
                            {/* Product Selector / Name input */}
                            <td className="py-2 px-3">
                              <select
                                value={item.productId}
                                onChange={(e) => handleItemProductSelect(idx, e.target.value)}
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-2 text-xs mb-1 focus:border-emerald-500 focus:outline-hidden"
                              >
                                <option value="">-- Catalog Product --</option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} (Stock: {p.stockQuantity} {p.unit}) - ₹{p.sellingPrice}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                required
                                value={item.productName}
                                onChange={(e) => handleItemChange(idx, 'productName', e.target.value)}
                                placeholder="Custom Item Name"
                                className="w-full rounded-lg border border-slate-200 py-1 px-2 text-[11px]"
                              />
                            </td>

                            {/* HSN */}
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.hsnCode}
                                onChange={(e) => handleItemChange(idx, 'hsnCode', e.target.value)}
                                placeholder="HSN"
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-2 text-xs font-mono"
                              />
                            </td>

                            {/* Quantity */}
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="0.01"
                                step="any"
                                required
                                value={item.quantity}
                                onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value) || 0)}
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-2 text-xs font-bold text-center"
                              />
                              {item.stockAvailable > 0 && (
                                <span className="block text-[10px] text-slate-400 text-center">
                                  Max: {item.stockAvailable}
                                </span>
                              )}
                            </td>

                            {/* Unit */}
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.unit}
                                onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-2 text-xs text-center"
                              />
                            </td>

                            {/* Unit Price */}
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                required
                                value={item.unitPrice}
                                onChange={(e) => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-2 text-xs text-right font-medium"
                              />
                            </td>

                            {/* Discount % */}
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                value={item.discountPercent}
                                onChange={(e) =>
                                  handleItemChange(idx, 'discountPercent', parseFloat(e.target.value) || 0)
                                }
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-1 text-xs text-center"
                              />
                            </td>

                            {/* Tax Rate % */}
                            <td className="py-2 px-2">
                              <select
                                value={item.taxRate}
                                onChange={(e) => handleItemChange(idx, 'taxRate', parseFloat(e.target.value))}
                                className="w-full rounded-lg border border-slate-300 py-1.5 px-1 text-xs font-semibold"
                              >
                                <option value={0}>0%</option>
                                <option value={5}>5%</option>
                                <option value={12}>12%</option>
                                <option value={18}>18%</option>
                                <option value={28}>28%</option>
                              </select>
                            </td>

                            {/* Calculated Taxable */}
                            <td className="py-2 px-2 text-right font-medium text-slate-700">
                              ₹{calculated?.taxable.toLocaleString('en-IN')}
                            </td>

                            {/* Calculated Total */}
                            <td className="py-2 px-3 text-right font-bold text-slate-900">
                              ₹{calculated?.total.toLocaleString('en-IN')}
                            </td>

                            {/* Delete line */}
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveLineItem(idx)}
                                className="text-slate-400 hover:text-rose-600 p-1"
                                disabled={lineItems.length === 1}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Invoice Calculations & Payment Summary Grid */}
              <div className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                {/* Left: Notes & Initial Payment Collection */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Notes / Remarks</label>
                    <textarea
                      rows={2}
                      value={invoiceNotes}
                      onChange={(e) => setInvoiceNotes(e.target.value)}
                      placeholder="Special delivery notes, purchase order reference..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                    <p className="text-xs font-bold text-emerald-950">Record Initial Payment Now (Optional)</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-emerald-800 mb-0.5">Amount Paid (₹)</label>
                        <input
                          type="number"
                          min="0"
                          max={grandTotal}
                          step="any"
                          value={initialPaymentAmount}
                          onChange={(e) => setInitialPaymentAmount(parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full rounded-lg border border-emerald-300 bg-white py-1.5 px-2 text-xs font-bold text-emerald-900 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-emerald-800 mb-0.5">Payment Mode</label>
                        <select
                          value={initialPaymentMode}
                          onChange={(e) => setInitialPaymentMode(e.target.value as any)}
                          className="w-full rounded-lg border border-emerald-300 bg-white py-1.5 px-2 text-xs font-semibold text-emerald-900 focus:outline-hidden"
                        >
                          <option value="CASH">CASH</option>
                          <option value="UPI">UPI / QR</option>
                          <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                          <option value="CHEQUE">Cheque</option>
                          <option value="CARD">Debit / Credit Card</option>
                        </select>
                      </div>
                    </div>
                    {initialPaymentAmount > 0 && initialPaymentMode !== 'CASH' && (
                      <div>
                        <input
                          type="text"
                          value={initialPaymentRef}
                          onChange={(e) => setInitialPaymentRef(e.target.value)}
                          placeholder="UTR / Transaction Reference No."
                          className="w-full rounded-lg border border-emerald-300 bg-white py-1 px-2 text-[11px]"
                        />
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInitialPaymentAmount(grandTotal)}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        [Mark Fully Paid ₹{grandTotal}]
                      </button>
                      <button
                        type="button"
                        onClick={() => setInitialPaymentAmount(0)}
                        className="text-[11px] font-semibold text-slate-500 hover:underline"
                      >
                        [Clear / Full Credit Sale]
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Calculations breakdown */}
                <div className="space-y-2 rounded-xl bg-white p-4 border border-slate-200 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {totalDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount:</span>
                      <span>-₹{totalDiscount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-700 font-semibold border-t border-slate-100 pt-1">
                    <span>Taxable Subtotal:</span>
                    <span>₹{taxableSubtotal.toLocaleString('en-IN')}</span>
                  </div>

                  {isInterState ? (
                    <div className="flex justify-between text-slate-600">
                      <span>Integrated GST (IGST):</span>
                      <span>₹{igstTotal.toLocaleString('en-IN')}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Central GST (CGST):</span>
                        <span>₹{cgstTotal.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>State GST (SGST):</span>
                        <span>₹{sgstTotal.toLocaleString('en-IN')}</span>
                      </div>
                    </>
                  )}

                  {roundOff !== 0 && (
                    <div className="flex justify-between text-slate-400 text-[11px]">
                      <span>Round Off:</span>
                      <span>{roundOff > 0 ? `+₹${roundOff}` : `-₹${Math.abs(roundOff)}`}</span>
                    </div>
                  )}

                  <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-black text-slate-900">
                    <span>Grand Total:</span>
                    <span>₹{grandTotal.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="font-semibold text-slate-600">Remaining Balance:</span>
                    <span className="font-bold text-rose-600">
                      ₹{Math.max(0, grandTotal - initialPaymentAmount).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
                >
                  {createSubmitting ? 'Generating Invoice...' : 'Generate & Print GST Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK CUSTOMER MODAL */}
      {isQuickCustomerOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h4 className="font-bold text-slate-900 text-sm">Quick Add Customer</h4>
              <button
                type="button"
                onClick={() => setIsQuickCustomerOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateQuickCustomer} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  value={qCustName}
                  onChange={(e) => setQCustName(e.target.value)}
                  placeholder="e.g. Ramesh General Store"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={qCustPhone}
                  onChange={(e) => setQCustPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={qCustType}
                    onChange={(e) => setQCustType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-2 text-xs"
                  >
                    <option value="B2C">B2C (Retail)</option>
                    <option value="B2B">B2B (Business)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={qCustState}
                    onChange={(e) => setQCustState(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={qCustGstin}
                  onChange={(e) => setQCustGstin(e.target.value.toUpperCase())}
                  placeholder="09ABCDE1234F1Z5"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs uppercase font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickCustomerOpen(false)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {selectedInvoiceForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Record Payment Collection</h4>
                <p className="text-xs text-slate-500">Invoice #{selectedInvoiceForPayment.invoiceNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoiceForPayment(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200">
              <div className="flex justify-between text-slate-700">
                <span>Customer:</span>
                <span className="font-bold">{selectedInvoiceForPayment.customerName}</span>
              </div>
              <div className="flex justify-between text-slate-700 mt-1">
                <span>Total Invoice:</span>
                <span>₹{selectedInvoiceForPayment.grandTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-bold mt-1">
                <span>Pending Balance:</span>
                <span>₹{selectedInvoiceForPayment.balanceAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={selectedInvoiceForPayment.balanceAmount}
                  step="any"
                  value={payAmount}
                  onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-sm font-bold text-emerald-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-semibold"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="CASH">CASH</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS/IMPS)</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CARD">Card</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference / UTR No.</label>
                <input
                  type="text"
                  value={payRefNo}
                  onChange={(e) => setPayRefNo(e.target.value)}
                  placeholder="e.g. UPI Ref 320987654321"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Notes</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Received via GPay from Rajesh"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoiceForPayment(null)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paymentSubmitting}
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {paymentSubmitting ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE GST INVOICE PREVIEW MODAL */}
      {selectedInvoiceForPrint && tenant && (
        <InvoicePrintView
          invoice={selectedInvoiceForPrint}
          tenant={tenant}
          onClose={() => setSelectedInvoiceForPrint(null)}
        />
      )}
    </div>
  );
};
