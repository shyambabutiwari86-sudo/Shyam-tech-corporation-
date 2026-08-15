import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Customer, Invoice, Payment, Reminder } from '../../types';
import {
  Users,
  UserPlus,
  Search,
  Phone,
  Building2,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Copy,
  ExternalLink,
  Plus,
  X,
  FileText,
  Calendar,
  IndianRupee,
  RefreshCw,
  Edit2,
  Trash2,
} from 'lucide-react';

interface CrmViewProps {
  onViewInvoice: (invoice: Invoice) => void;
}

export const CrmView: React.FC<CrmViewProps> = ({ onViewInvoice }) => {
  const { tenant } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'B2B' | 'B2C' | 'DUE'>('ALL');

  // Customer 360 Drawer
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerDetails, setCustomerDetails] = useState<{
    customer: Customer;
    invoices: Invoice[];
    payments: Payment[];
    reminders: Reminder[];
  } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);

  // Customer Add/Edit Modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [cName, setCName] = useState('');
  const [cCompany, setCCompany] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cGstin, setCGstin] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cCity, setCCity] = useState('Lucknow');
  const [cState, setCState] = useState('Uttar Pradesh');
  const [cType, setCType] = useState<'B2B' | 'B2C'>('B2C');
  const [cCreditLimit, setCCreditLimit] = useState<number>(50000);
  const [cOpeningBalance, setCOpeningBalance] = useState<number>(0);
  const [cNotes, setCNotes] = useState('');
  const [custModalSubmitting, setCustModalSubmitting] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // New Reminder Modal state
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('Payment Follow-up');
  const [remDate, setRemDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [remAmount, setRemAmount] = useState<number>(0);
  const [remNotes, setRemNotes] = useState('');

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const [custList, remList] = await Promise.all([api.getCustomers(), api.getReminders()]);
      setCustomers(custList);
      setReminders(remList);
    } catch (err) {
      console.error('Failed to load CRM data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [tenant?.id]);

  // Load detailed profile
  const handleSelectCustomer = async (id: string) => {
    setSelectedCustomerId(id);
    setDetailsLoading(true);
    try {
      const data = await api.getCustomerById(id);
      setCustomerDetails(data);
    } catch (err) {
      console.error('Failed to load customer profile:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setCName('');
    setCCompany('');
    setCPhone('');
    setCEmail('');
    setCGstin('');
    setCAddress('');
    setCCity(tenant?.city || 'Lucknow');
    setCState(tenant?.state || 'Uttar Pradesh');
    setCType('B2C');
    setCCreditLimit(50000);
    setCOpeningBalance(0);
    setCNotes('');
    setIsCustomerModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setCName(c.name);
    setCCompany(c.companyName || '');
    setCPhone(c.phone);
    setCEmail(c.email || '');
    setCGstin(c.gstin || '');
    setCAddress(c.address);
    setCCity(c.city);
    setCState(c.state);
    setCType(c.customerType);
    setCCreditLimit(c.creditLimit);
    setCOpeningBalance(c.openingBalance);
    setCNotes(c.notes || '');
    setIsCustomerModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustModalSubmitting(true);
    try {
      const payload = {
        name: cName,
        companyName: cCompany,
        phone: cPhone,
        email: cEmail,
        gstin: cGstin.toUpperCase(),
        address: cAddress,
        city: cCity,
        state: cState,
        customerType: cType,
        creditLimit: Number(cCreditLimit),
        openingBalance: Number(cOpeningBalance),
        notes: cNotes,
      };

      if (editingCustomer) {
        await api.updateCustomer(editingCustomer.id, payload);
      } else {
        await api.createCustomer(payload);
      }

      setIsCustomerModalOpen(false);
      await loadCustomers();
      if (selectedCustomerId) {
        handleSelectCustomer(selectedCustomerId);
      }
    } catch (err: any) {
      alert('Error saving customer: ' + err.message);
    } finally {
      setCustModalSubmitting(false);
    }
  };

  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete customer "${name}"?`)) return;
    try {
      await api.deleteCustomer(id);
      if (selectedCustomerId === id) {
        setSelectedCustomerId(null);
        setCustomerDetails(null);
      }
      await loadCustomers();
    } catch (err: any) {
      alert('Failed to delete customer: ' + err.message);
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerDetails) return;

    try {
      await api.createReminder({
        customerId: customerDetails.customer.id,
        customerName: customerDetails.customer.name,
        customerPhone: customerDetails.customer.phone,
        title: remTitle,
        dueDate: remDate,
        amount: Number(remAmount),
        notes: remNotes,
      });

      setIsReminderModalOpen(false);
      setRemNotes('');
      handleSelectCustomer(customerDetails.customer.id);
      loadCustomers();
    } catch (err: any) {
      alert('Failed to save reminder: ' + err.message);
    }
  };

  const handleWhatsAppShare = (cust: Customer) => {
    const text = `Namaste ${cust.name}, this is a gentle reminder from ${tenant?.name}. You have an outstanding Khata balance of ₹${cust.currentBalance.toLocaleString('en-IN')}. Kindly clear the pending dues at your earliest convenience. UPI ID: ${tenant?.upiId || 'shyam.tiwari@upi'}. Thank you!`;
    const cleanPhone = cust.phone.replace(/[^0-9]/g, '');
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = `https://api.whatsapp.com/send?phone=${fullPhone}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCopyReminder = (cust: Customer) => {
    const text = `Namaste ${cust.name}, this is a gentle reminder from ${tenant?.name}. You have an outstanding balance of ₹${cust.currentBalance.toLocaleString('en-IN')}. UPI ID: ${tenant?.upiId || 'shyam.tiwari@upi'}.`;
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  // Filtered List
  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.companyName && c.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      c.phone.includes(searchQuery) ||
      (c.gstin && c.gstin.toLowerCase().includes(searchQuery.toLowerCase()));

    if (typeFilter === 'B2B') return matchesSearch && c.customerType === 'B2B';
    if (typeFilter === 'B2C') return matchesSearch && c.customerType === 'B2C';
    if (typeFilter === 'DUE') return matchesSearch && c.currentBalance > 0;
    return matchesSearch;
  });

  const totalOutstanding = customers.reduce((sum, c) => sum + c.currentBalance, 0);

  return (
    <div id="crm-view" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Customer Relationship & Khata</h2>
          <p className="text-xs text-slate-500">
            Manage customer directories, credit limits, payment reminders & ledgers
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-xs">
            <span className="text-amber-800 font-medium">Total Receivables: </span>
            <span className="font-bold text-amber-900">₹{totalOutstanding.toLocaleString('en-IN')}</span>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Add Customer</span>
          </button>
        </div>
      </div>

      {/* Search & Filter bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, company, phone or GSTIN..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs focus:border-emerald-500 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {[
            { id: 'ALL', label: 'All Customers' },
            { id: 'DUE', label: 'Pending Dues (Udhar)' },
            { id: 'B2B', label: 'B2B Businesses' },
            { id: 'B2C', label: 'B2C Retail' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id as any)}
              className={`rounded-lg px-3 py-1 transition-all ${
                typeFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Customer Table + Customer 360 Profile Drawer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Customer Cards / Table (2 Cols on lg) */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-bold text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Type / GSTIN</th>
                  <th className="py-3 px-3 text-right">Khata Balance</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      <Users className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">No customers found</p>
                      <p className="text-[11px] text-slate-400 mt-1">Add a new customer to start recording sales.</p>
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((cust) => {
                    const isSelected = selectedCustomerId === cust.id;
                    return (
                      <tr
                        key={cust.id}
                        onClick={() => handleSelectCustomer(cust.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 text-sm">{cust.name}</p>
                          {cust.companyName && (
                            <p className="text-[11px] font-medium text-slate-600">{cust.companyName}</p>
                          )}
                          <p className="text-[10px] text-slate-400">{cust.city}, {cust.state}</p>
                        </td>

                        <td className="py-3 px-3">
                          <p className="font-mono text-slate-800">{cust.phone}</p>
                          {cust.email && <p className="text-[10px] text-slate-400">{cust.email}</p>}
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                              cust.customerType === 'B2B'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {cust.customerType}
                          </span>
                          {cust.gstin && (
                            <p className="font-mono text-[10px] text-slate-500 mt-0.5">{cust.gstin}</p>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right">
                          {cust.currentBalance > 0 ? (
                            <div>
                              <span className="font-black text-rose-600 text-sm">
                                ₹{cust.currentBalance.toLocaleString('en-IN')}
                              </span>
                              <span className="block text-[10px] text-rose-500 font-semibold">Payment Due</span>
                            </div>
                          ) : (
                            <span className="font-bold text-emerald-600 text-xs">Clear (₹0)</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            {cust.currentBalance > 0 && (
                              <button
                                type="button"
                                onClick={() => handleWhatsAppShare(cust)}
                                title="Send WhatsApp Payment Reminder"
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditModal(cust)}
                              title="Edit Customer"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(cust.id, cust.name)}
                              title="Delete Customer"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer 360 Profile Panel (1 Col on lg) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
          {!customerDetails ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
              <Users className="h-10 w-10 text-slate-200 mb-2" />
              <p className="font-semibold text-slate-600 text-sm">Customer 360 View</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Select any customer from the directory to view complete purchase history, Khata ledger, and reminders.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Customer Header */}
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{customerDetails.customer.name}</h3>
                    {customerDetails.customer.companyName && (
                      <p className="text-xs text-slate-600 font-medium">{customerDetails.customer.companyName}</p>
                    )}
                    <p className="text-xs text-slate-500 mt-0.5">{customerDetails.customer.phone}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      customerDetails.customer.currentBalance > 0
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {customerDetails.customer.currentBalance > 0 ? 'Dues Pending' : 'All Settled'}
                  </span>
                </div>
              </div>

              {/* Outstanding & Metrics Card */}
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Khata Pending Balance:</span>
                  <span className="font-black text-rose-600 text-sm">
                    ₹{customerDetails.customer.currentBalance.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Credit Limit:</span>
                  <span className="font-semibold text-slate-800">
                    ₹{customerDetails.customer.creditLimit.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lifetime Purchased:</span>
                  <span className="font-bold text-slate-900">
                    ₹{(customerDetails.customer.totalPurchased || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* WhatsApp Payment Reminder Quick Bar */}
              {customerDetails.customer.currentBalance > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                      <span>WhatsApp Payment Reminder</span>
                    </span>
                    {copySuccess && <span className="text-[10px] text-emerald-700 font-bold">Copied!</span>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleWhatsAppShare(customerDetails.customer)}
                      className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 flex items-center justify-center gap-1 shadow-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyReminder(customerDetails.customer)}
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                      title="Copy reminder text"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Invoices History */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Invoice History ({customerDetails.invoices.length})
                  </h4>
                </div>

                <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl text-xs">
                  {customerDetails.invoices.length === 0 ? (
                    <p className="py-4 text-center text-slate-400 text-[11px]">No invoices yet</p>
                  ) : (
                    customerDetails.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        onClick={() => onViewInvoice(inv)}
                        className="flex cursor-pointer items-center justify-between p-2 hover:bg-slate-50 transition-colors"
                      >
                        <div>
                          <p className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</p>
                          <p className="text-[10px] text-slate-400">{inv.date}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900">₹{inv.grandTotal.toLocaleString('en-IN')}</p>
                          <span
                            className={`inline-block text-[10px] font-semibold ${
                              inv.paymentStatus === 'PAID'
                                ? 'text-emerald-600'
                                : inv.paymentStatus === 'PARTIAL'
                                ? 'text-amber-600'
                                : 'text-rose-600'
                            }`}
                          >
                            {inv.paymentStatus}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Follow-up Reminders */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Payment Follow-ups ({customerDetails.reminders.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setRemAmount(customerDetails.customer.currentBalance);
                      setIsReminderModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-emerald-600 hover:underline"
                  >
                    + Add Reminder
                  </button>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {customerDetails.reminders.length === 0 ? (
                    <p className="py-2 text-center text-slate-400 text-[11px]">No active follow-ups set</p>
                  ) : (
                    customerDetails.reminders.map((rem) => (
                      <div
                        key={rem.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 p-2 text-xs flex items-center justify-between"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{rem.title}</p>
                          <p className="text-[10px] text-slate-500">Due: {rem.dueDate}</p>
                        </div>
                        {rem.amount && (
                          <span className="font-bold text-rose-600 text-xs">
                            ₹{rem.amount.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ADD / EDIT CUSTOMER MODAL */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {editingCustomer ? 'Edit Customer Details' : 'Add New Business / Retail Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer / Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Company / Trade Name</label>
                  <input
                    type="text"
                    value={cCompany}
                    onChange={(e) => setCCompany(e.target.value)}
                    placeholder="e.g. Kumar Electricals"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="rajesh@company.com"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Customer Category</label>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-semibold"
                  >
                    <option value="B2C">B2C (Retail Consumer)</option>
                    <option value="B2B">B2B (Registered Business)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={cGstin}
                    onChange={(e) => setCGstin(e.target.value.toUpperCase())}
                    placeholder="09ABCDE1234F1Z5"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs uppercase font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Billing Address</label>
                <input
                  type="text"
                  value={cAddress}
                  onChange={(e) => setCAddress(e.target.value)}
                  placeholder="Street, Landmark, Market area"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State (For GST)</label>
                  <input
                    type="text"
                    value={cState}
                    onChange={(e) => setCState(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Credit Limit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={cCreditLimit}
                    onChange={(e) => setCCreditLimit(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Opening Khata Balance (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={cOpeningBalance}
                    onChange={(e) => setCOpeningBalance(parseFloat(e.target.value) || 0)}
                    disabled={Boolean(editingCustomer)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Internal Notes</label>
                <input
                  type="text"
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder="Payment habits, special discounts..."
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={custModalSubmitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {custModalSubmitting ? 'Saving...' : editingCustomer ? 'Update Customer' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD REMINDER MODAL */}
      {isReminderModalOpen && customerDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h4 className="font-bold text-slate-900 text-sm">Add Payment Reminder</h4>
              <button
                type="button"
                onClick={() => setIsReminderModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReminder} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reminder Title</label>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount to Collect (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={remAmount}
                  onChange={(e) => setRemAmount(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-bold text-rose-700"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Notes</label>
                <input
                  type="text"
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="e.g. Promised cheque on 20th"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReminderModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
