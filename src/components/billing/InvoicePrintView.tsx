import React from 'react';
import { Invoice, Tenant } from '../../types';
import { Printer, Download, X, CheckCircle2, Clock } from 'lucide-react';

interface InvoicePrintViewProps {
  invoice: Invoice;
  tenant: Tenant;
  onClose: () => void;
}

// Convert numbers into Indian Rupee words (e.g. 46699 -> Forty Six Thousand Six Hundred Ninety Nine)
function numberToWordsINR(num: number): string {
  if (num === 0) return 'Zero';
  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n: number): string => {
    let str = '';
    if (n > 99) {
      str += a[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n > 19) {
      str += b[Math.floor(n / 10)] + ' ' + a[n % 10];
    } else if (n > 0) {
      str += a[n];
    }
    return str.trim();
  };

  let n = Math.floor(num);
  let crore = Math.floor(n / 10000000);
  n %= 10000000;
  let lakh = Math.floor(n / 100000);
  n %= 100000;
  let thousand = Math.floor(n / 1000);
  n %= 1000;
  let remaining = n;

  let result = '';
  if (crore > 0) result += inWords(crore) + ' Crore ';
  if (lakh > 0) result += inWords(lakh) + ' Lakh ';
  if (thousand > 0) result += inWords(thousand) + ' Thousand ';
  if (remaining > 0) result += inWords(remaining);

  return (result.trim() || 'Zero') + ' Rupees Only';
}

export const InvoicePrintView: React.FC<InvoicePrintViewProps> = ({ invoice, tenant, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  const isB2B = Boolean(invoice.customerGstin && invoice.customerGstin.trim().length > 0);

  return (
    <div
      id="invoice-print-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl transition-all my-6 print:m-0 print:p-4 print:shadow-none print:max-w-none print:w-full print:rounded-none">
        {/* Action Header (Hidden in Print) */}
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Tax Invoice Preview: <span className="font-mono text-emerald-700">{invoice.invoiceNumber}</span>
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                invoice.paymentStatus === 'PAID'
                  ? 'bg-emerald-100 text-emerald-800'
                  : invoice.paymentStatus === 'PARTIAL'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {invoice.paymentStatus}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition-all"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE GST TAX INVOICE PAPER */}
        <div id="printable-gst-invoice" className="border border-slate-300 p-6 text-slate-900 print:border-none print:p-0">
          {/* Header Title */}
          <div className="border-b border-slate-300 pb-4 text-center">
            <h1 className="text-xl font-black uppercase tracking-wider text-slate-900">
              {isB2B ? 'TAX INVOICE' : 'RETAIL TAX INVOICE'}
            </h1>
            <p className="text-[11px] text-slate-500 uppercase tracking-widest mt-0.5">
              (Issued under Section 31 of Central Goods and Services Tax Act, 2017)
            </p>
          </div>

          {/* Supplier & Invoice Details Grid */}
          <div className="grid grid-cols-2 gap-4 border-b border-slate-300 py-4 text-xs">
            {/* Supplier / Seller Info */}
            <div className="pr-4 border-r border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sold By (Seller)</p>
              <h2 className="text-sm font-black text-slate-900 mt-1">{tenant.name}</h2>
              <p className="text-slate-700 mt-0.5">{tenant.address}</p>
              <p className="text-slate-700">
                {tenant.city}, {tenant.state} {tenant.pincode ? '- ' + tenant.pincode : ''}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                GSTIN: <span className="font-mono">{tenant.gstin || 'Unregistered'}</span>
              </p>
              <p className="text-slate-600">
                Phone: {tenant.phone} &bull; Email: {tenant.email}
              </p>
            </div>

            {/* Invoice & Dispatch Meta */}
            <div className="pl-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Invoice No:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Date:</span>
                <span className="font-medium text-slate-800">{invoice.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Due Date:</span>
                <span className="font-medium text-slate-800">{invoice.dueDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Place of Supply:</span>
                <span className="font-semibold text-slate-800">
                  {invoice.customerState} {invoice.isInterState ? '(Inter-State IGST)' : '(Intra-State CGST+SGST)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status:</span>
                <span className="font-bold text-slate-900">{invoice.paymentStatus}</span>
              </div>
            </div>
          </div>

          {/* Customer / Billed To Section */}
          <div className="border-b border-slate-300 py-3 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Billed To (Buyer)</p>
            <div className="grid grid-cols-2 gap-4 mt-1">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{invoice.customerName}</h3>
                <p className="text-slate-700">{invoice.customerAddress}</p>
                <p className="text-slate-600">Phone: {invoice.customerPhone}</p>
              </div>
              <div>
                <p className="text-slate-800">
                  <span className="font-semibold text-slate-500">Buyer GSTIN: </span>
                  <span className="font-mono font-bold">{invoice.customerGstin || 'Consumer (B2C)'}</span>
                </p>
                <p className="text-slate-800">
                  <span className="font-semibold text-slate-500">State: </span>
                  {invoice.customerState}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="py-3">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-300 bg-slate-50 font-bold text-slate-700">
                  <th className="py-2 px-1 text-center w-8">#</th>
                  <th className="py-2 px-2">Item Description</th>
                  <th className="py-2 px-1 text-center">HSN</th>
                  <th className="py-2 px-1 text-center">Qty</th>
                  <th className="py-2 px-2 text-right">Rate</th>
                  <th className="py-2 px-1 text-right">Disc</th>
                  <th className="py-2 px-2 text-right">Taxable</th>
                  {invoice.isInterState ? (
                    <th className="py-2 px-2 text-right">IGST</th>
                  ) : (
                    <>
                      <th className="py-2 px-1 text-right">CGST</th>
                      <th className="py-2 px-1 text-right">SGST</th>
                    </>
                  )}
                  <th className="py-2 px-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item, idx) => (
                  <tr key={item.id} className="text-slate-800">
                    <td className="py-2 px-1 text-center font-mono">{idx + 1}</td>
                    <td className="py-2 px-2 font-medium">
                      <p className="text-slate-900">{item.productName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</p>
                    </td>
                    <td className="py-2 px-1 text-center font-mono text-[11px] text-slate-600">
                      {item.hsnCode || '-'}
                    </td>
                    <td className="py-2 px-1 text-center whitespace-nowrap">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2 px-2 text-right">₹{item.unitPrice.toLocaleString('en-IN')}</td>
                    <td className="py-2 px-1 text-right text-slate-500">
                      {item.discountAmount > 0 ? `₹${item.discountAmount}` : '-'}
                    </td>
                    <td className="py-2 px-2 text-right font-medium">
                      ₹{item.taxableAmount.toLocaleString('en-IN')}
                    </td>
                    {invoice.isInterState ? (
                      <td className="py-2 px-2 text-right text-[11px]">
                        ₹{item.igstAmount.toLocaleString('en-IN')}
                        <span className="block text-[9px] text-slate-400">({item.taxRate}%)</span>
                      </td>
                    ) : (
                      <>
                        <td className="py-2 px-1 text-right text-[11px]">
                          ₹{item.cgstAmount.toLocaleString('en-IN')}
                          <span className="block text-[9px] text-slate-400">({item.taxRate / 2}%)</span>
                        </td>
                        <td className="py-2 px-1 text-right text-[11px]">
                          ₹{item.sgstAmount.toLocaleString('en-IN')}
                          <span className="block text-[9px] text-slate-400">({item.taxRate / 2}%)</span>
                        </td>
                      </>
                    )}
                    <td className="py-2 px-2 text-right font-bold text-slate-900">
                      ₹{item.totalAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Tax Breakup Section */}
          <div className="border-t border-slate-300 pt-3 text-xs">
            <div className="grid grid-cols-2 gap-4">
              {/* Left: Amount in Words & Bank Details */}
              <div className="space-y-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Amount in Words:</p>
                  <p className="font-semibold text-slate-900 italic mt-0.5">
                    {numberToWordsINR(invoice.grandTotal)}
                  </p>
                </div>

                {/* Bank / UPI Payment Info */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] space-y-1">
                  <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                    Bank / UPI Details for Payment
                  </p>
                  <p><span className="text-slate-500">Bank Name:</span> <span className="font-semibold">{tenant.bankName || 'State Bank of India'}</span></p>
                  <p><span className="text-slate-500">Account No:</span> <span className="font-mono font-semibold">{tenant.bankAccountNo || '30987654321'}</span></p>
                  <p><span className="text-slate-500">IFSC Code:</span> <span className="font-mono font-semibold">{tenant.bankIfsc || 'SBIN0001234'}</span></p>
                  <p><span className="text-slate-500">UPI ID:</span> <span className="font-mono font-bold text-indigo-700">{tenant.upiId || 'shyam.tiwari@upi'}</span></p>
                </div>

                {invoice.notes && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Notes:</p>
                    <p className="text-slate-600">{invoice.notes}</p>
                  </div>
                )}
              </div>

              {/* Right: Calculations Summary */}
              <div className="space-y-1.5 pl-4 border-l border-slate-200">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Subtotal:</span>
                  <span>₹{invoice.subtotal.toLocaleString('en-IN')}</span>
                </div>
                {invoice.totalDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Total Discount:</span>
                    <span>-₹{invoice.totalDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-700 font-medium">
                  <span>Taxable Subtotal:</span>
                  <span>₹{invoice.taxableSubtotal.toLocaleString('en-IN')}</span>
                </div>

                {invoice.isInterState ? (
                  <div className="flex justify-between text-slate-600">
                    <span>Integrated GST (IGST):</span>
                    <span>₹{invoice.igstTotal.toLocaleString('en-IN')}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>Central GST (CGST):</span>
                      <span>₹{invoice.cgstTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>State GST (SGST):</span>
                      <span>₹{invoice.sgstTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                )}

                {invoice.roundOff !== 0 && (
                  <div className="flex justify-between text-slate-500 text-[11px]">
                    <span>Round Off:</span>
                    <span>{invoice.roundOff > 0 ? `+₹${invoice.roundOff}` : `-₹${Math.abs(invoice.roundOff)}`}</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-black text-slate-900">
                  <span>Grand Total (INR):</span>
                  <span>₹{invoice.grandTotal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between text-slate-700 text-xs pt-1">
                  <span>Paid Amount:</span>
                  <span className="font-semibold text-emerald-700">₹{invoice.paidAmount.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between text-slate-700 text-xs">
                  <span>Balance Due:</span>
                  <span className="font-bold text-rose-700">₹{invoice.balanceAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Terms and Signatory Footer */}
          <div className="mt-6 border-t border-slate-300 pt-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-[11px] text-slate-600">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1">
                  Terms & Conditions:
                </p>
                <div className="whitespace-pre-line leading-relaxed">
                  {invoice.terms || tenant.terms || '1. Goods once sold will not be taken back.\n2. Interest @18% p.a. will be charged if bill is not paid within due date.'}
                </div>
              </div>

              <div className="text-right flex flex-col justify-end items-end">
                <p className="font-bold text-slate-900 text-xs">For {tenant.name}</p>
                <div className="h-12"></div>
                <p className="border-t border-slate-400 pt-1 text-[10px] text-slate-500 uppercase tracking-wider w-44 text-center">
                  Authorized Signatory
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
