import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Building2,
  Save,
  CheckCircle2,
  Lock,
  User,
  Phone,
  Mail,
  MapPin,
  Landmark,
  QrCode,
  FileText,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { tenant, user, updateTenantProfile } = useAuth();

  const [name, setName] = useState(tenant?.name || '');
  const [ownerName, setOwnerName] = useState(tenant?.ownerName || '');
  const [phone, setPhone] = useState(tenant?.phone || '');
  const [email, setEmail] = useState(tenant?.email || '');
  const [address, setAddress] = useState(tenant?.address || '');
  const [city, setCity] = useState(tenant?.city || '');
  const [state, setState] = useState(tenant?.state || '');
  const [pincode, setPincode] = useState(tenant?.pincode || '');
  const [gstin, setGstin] = useState(tenant?.gstin || '');

  // Invoice & Bank details
  const [invoicePrefix, setInvoicePrefix] = useState(tenant?.invoicePrefix || 'INV-');
  const [bankName, setBankName] = useState(tenant?.bankName || '');
  const [bankAccountNo, setBankAccountNo] = useState(tenant?.bankAccountNo || '');
  const [bankIfsc, setBankIfsc] = useState(tenant?.bankIfsc || '');
  const [upiId, setUpiId] = useState(tenant?.upiId || '');
  const [terms, setTerms] = useState(tenant?.terms || '');

  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (tenant) {
      setName(tenant.name);
      setOwnerName(tenant.ownerName);
      setPhone(tenant.phone);
      setEmail(tenant.email);
      setAddress(tenant.address);
      setCity(tenant.city);
      setState(tenant.state);
      setPincode(tenant.pincode);
      setGstin(tenant.gstin);
      setInvoicePrefix(tenant.invoicePrefix);
      setBankName(tenant.bankName || '');
      setBankAccountNo(tenant.bankAccountNo || '');
      setBankIfsc(tenant.bankIfsc || '');
      setUpiId(tenant.upiId || '');
      setTerms(tenant.terms || '');
    }
  }, [tenant]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage('');
    try {
      await updateTenantProfile({
        name,
        ownerName,
        phone,
        email,
        address,
        city,
        state,
        pincode,
        gstin: gstin.toUpperCase(),
        invoicePrefix,
        bankName,
        bankAccountNo,
        bankIfsc: bankIfsc.toUpperCase(),
        upiId,
        terms,
      });
      setSuccessMessage('Business details and invoice preferences updated successfully!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err: any) {
      alert('Failed to update business profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="settings-view" className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Business Profile & Invoice Settings</h2>
          <p className="text-xs text-slate-500">
            Configure your enterprise details, GST tax identification, and payment bank account
          </p>
        </div>
      </div>

      {successMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Business Identity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-sm">Business Identity & GST Details</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Registered Business Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Shyam Electronics"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Proprietor / Owner Name *</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Shyam Tiwari"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Business Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="shyambabutiwari86@gmail.com"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Street Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Shop 12, Hazratganj Main Market"
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lucknow"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">State (Place of Supply)</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Uttar Pradesh"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="226001"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (GST Identification Number)</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="09ABCDE1234F1Z5"
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs uppercase font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Section 2: Bank & UPI Payment Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Landmark className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Bank Account & UPI for Invoice Printing</h3>
              <p className="text-[11px] text-slate-500">Printed directly on customer bills for instant payment</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. State Bank of India"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Number</label>
              <input
                type="text"
                value={bankAccountNo}
                onChange={(e) => setBankAccountNo(e.target.value)}
                placeholder="e.g. 30987654321"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">IFSC Code</label>
              <input
                type="text"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                placeholder="SBIN0001234"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">UPI ID / VPA</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="shyam.tiwari@upi"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-mono font-bold text-indigo-700"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Invoice Terms & Prefix */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="h-5 w-5 text-amber-600" />
            <h3 className="font-bold text-slate-900 text-sm">Invoice Configuration</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                placeholder="e.g. SE-"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-mono font-bold"
              />
              <p className="text-[10px] text-slate-400 mt-1">Generated: {invoicePrefix}1001, {invoicePrefix}1002...</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Standard Terms & Conditions</label>
            <textarea
              rows={3}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="1. Goods once sold will not be taken back..."
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:outline-hidden"
            />
          </div>
        </div>

        {/* Section 4: Current Session & Security */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Multi-Tenant Enterprise Security Snapshot</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-600 pt-1">
            <p><strong>Tenant ID:</strong> <span className="font-mono">{tenant?.id}</span></p>
            <p><strong>Logged User:</strong> {user?.name} ({user?.email})</p>
            <p><strong>Role Level:</strong> <span className="uppercase font-bold text-indigo-700">{user?.role}</span></p>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving Changes...' : 'Save Business Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
