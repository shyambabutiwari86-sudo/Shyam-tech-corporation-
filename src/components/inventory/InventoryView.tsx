import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Product, StockTransaction } from '../../types';
import {
  PackageSearch,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  ArrowUpDown,
  History,
  Edit2,
  Trash2,
  CheckCircle2,
  TrendingUp,
  Boxes,
  X,
  RefreshCw,
} from 'lucide-react';

interface InventoryViewProps {
  initialRestockProduct?: Product | null;
  onResetInitialRestock?: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  initialRestockProduct = null,
  onResetInitialRestock,
}) => {
  const { tenant } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'catalog' | 'ledger'>('catalog');

  // Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);

  // Product Form state
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCategory, setPCategory] = useState('Electronics');
  const [pHsn, setPHsn] = useState('8504');
  const [pUnit, setPUnit] = useState('Pcs');
  const [pPurchasePrice, setPPurchasePrice] = useState<number>(0);
  const [pSellingPrice, setPSellingPrice] = useState<number>(0);
  const [pTaxRate, setPTaxRate] = useState<number>(18);
  const [pStockQuantity, setPStockQuantity] = useState<number>(10);
  const [pLowStockThreshold, setPLowStockThreshold] = useState<number>(5);
  const [pDescription, setPDescription] = useState('');
  const [productSubmitting, setProductSubmitting] = useState(false);

  // Adjust Stock Form state
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustType, setAdjustType] = useState<string>('IN');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const [prodList, txList] = await Promise.all([
        api.getProducts(),
        api.getStockTransactions(),
      ]);
      setProducts(prodList);
      setTransactions(txList);
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [tenant?.id]);

  useEffect(() => {
    if (initialRestockProduct) {
      setAdjustingProduct(initialRestockProduct);
      setAdjustType('IN');
      setAdjustQty(20);
      setAdjustNotes('Quick stock refill from dashboard alert');
      setIsAdjustModalOpen(true);
      if (onResetInitialRestock) onResetInitialRestock();
    }
  }, [initialRestockProduct]);

  // Categories list
  const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);

  const openAddModal = () => {
    setEditingProduct(null);
    setPName('');
    setPSku(`SKU-${Date.now().toString().slice(-4)}`);
    setPCategory(categories[0] || 'General');
    setPHsn('8504');
    setPUnit('Pcs');
    setPPurchasePrice(0);
    setPSellingPrice(0);
    setPTaxRate(18);
    setPStockQuantity(10);
    setPLowStockThreshold(5);
    setPDescription('');
    setIsProductModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPSku(p.sku);
    setPCategory(p.category);
    setPHsn(p.hsnCode);
    setPUnit(p.unit);
    setPPurchasePrice(p.purchasePrice);
    setPSellingPrice(p.sellingPrice);
    setPTaxRate(p.taxRate);
    setPStockQuantity(p.stockQuantity);
    setPLowStockThreshold(p.lowStockThreshold);
    setPDescription(p.description || '');
    setIsProductModalOpen(true);
  };

  const openAdjustModal = (p: Product) => {
    setAdjustingProduct(p);
    setAdjustType('IN');
    setAdjustQty(10);
    setAdjustNotes('Stock purchase inflow');
    setIsAdjustModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductSubmitting(true);
    try {
      const payload = {
        name: pName,
        sku: pSku,
        category: pCategory,
        hsnCode: pHsn,
        unit: pUnit,
        purchasePrice: Number(pPurchasePrice),
        sellingPrice: Number(pSellingPrice),
        taxRate: Number(pTaxRate),
        stockQuantity: Number(pStockQuantity),
        lowStockThreshold: Number(pLowStockThreshold),
        description: pDescription,
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
      } else {
        await api.createProduct(payload);
      }

      setIsProductModalOpen(false);
      await loadInventory();
    } catch (err: any) {
      alert('Error saving product: ' + err.message);
    } finally {
      setProductSubmitting(false);
    }
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;

    setAdjustSubmitting(true);
    try {
      let qty = Math.abs(Number(adjustQty));
      if (adjustType === 'OUT' || adjustType === 'DAMAGE' || adjustType === 'ADJUSTMENT_SUBTRACT') {
        qty = -qty;
      }

      await api.adjustStock(adjustingProduct.id, {
        quantityChange: qty,
        type: adjustType,
        notes: adjustNotes,
      });

      setIsAdjustModalOpen(false);
      await loadInventory();
    } catch (err: any) {
      alert('Failed to adjust stock: ' + err.message);
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Delete product "${name}" from catalog?`)) return;
    try {
      await api.deleteProduct(id);
      await loadInventory();
    } catch (err: any) {
      alert('Failed to delete product: ' + err.message);
    }
  };

  // Filtered products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.hsnCode.includes(searchQuery);

    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesLowStock = !showLowStockOnly || p.stockQuantity <= p.lowStockThreshold;

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  const lowStockTotal = products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length;
  const totalCostValuation = products.reduce((s, p) => s + p.purchasePrice * p.stockQuantity, 0);
  const totalRetailValuation = products.reduce((s, p) => s + p.sellingPrice * p.stockQuantity, 0);

  return (
    <div id="inventory-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Inventory & Stock Catalog</h2>
          <p className="text-xs text-slate-500">
            Real-time stock valuation, low-stock threshold monitoring & adjustment logs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
            <span className="text-slate-500">Inventory Cost Value:</span>
            <span className="font-bold text-slate-900">₹{totalCostValuation.toLocaleString('en-IN')}</span>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>+ Add Product</span>
          </button>
        </div>
      </div>

      {/* Filter and Tabs Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, SKU, HSN..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs focus:border-emerald-500 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs focus:outline-hidden font-medium"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all border ${
              showLowStockOnly
                ? 'border-rose-300 bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            <span>Low Stock ({lowStockTotal})</span>
          </button>

          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`rounded-lg px-3 py-1 transition-all ${
                activeTab === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`rounded-lg px-3 py-1 transition-all ${
                activeTab === 'ledger' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Stock Audit Logs
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Product Catalog Table */}
      {activeTab === 'catalog' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-bold text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Item & SKU</th>
                  <th className="py-3 px-3">Category / HSN</th>
                  <th className="py-3 px-3 text-right">Buying Price</th>
                  <th className="py-3 px-3 text-right">Selling Price</th>
                  <th className="py-3 px-3 text-center">Tax %</th>
                  <th className="py-3 px-3 text-right">Gross Margin</th>
                  <th className="py-3 px-4 text-center">Current Stock</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      <Boxes className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">No products match your criteria</p>
                      <p className="text-[11px] text-slate-400 mt-1">Add items or clear your category/search filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const isLow = p.stockQuantity <= p.lowStockThreshold;
                    const margin = p.sellingPrice - p.purchasePrice;
                    const marginPct = p.sellingPrice > 0 ? Math.round((margin / p.sellingPrice) * 100) : 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">SKU: {p.sku}</p>
                        </td>

                        <td className="py-3 px-3">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {p.category}
                          </span>
                          <p className="font-mono text-[10px] text-slate-400 mt-0.5">HSN: {p.hsnCode}</p>
                        </td>

                        <td className="py-3 px-3 text-right font-medium text-slate-600">
                          ₹{p.purchasePrice.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-3 text-right font-bold text-slate-900 text-sm">
                          ₹{p.sellingPrice.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className="font-semibold text-slate-700">{p.taxRate}%</span>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <span className="font-bold text-emerald-600">₹{margin.toLocaleString('en-IN')}</span>
                          <span className="block text-[10px] text-slate-400">({marginPct}%)</span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                              isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isLow && <AlertTriangle className="h-3 w-3 text-rose-600" />}
                            <span>
                              {p.stockQuantity} {p.unit}
                            </span>
                          </div>
                          <span className="block text-[10px] text-slate-400 mt-0.5">Min: {p.lowStockThreshold}</span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAdjustModal(p)}
                              title="Adjust Stock (+/-)"
                              className="flex h-7 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                            >
                              <ArrowUpDown className="h-3.5 w-3.5" />
                              <span>Adjust</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              title="Edit Product"
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              title="Delete Product"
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
      )}

      {/* Tab 2: Stock Audit Movement Logs */}
      {activeTab === 'ledger' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <h3 className="font-bold text-slate-900 text-sm">Stock Inflow & Outflow Movement Log</h3>
            <p className="text-xs text-slate-500">
              Audit trail of all billing deductions, vendor restocks, and manual adjustments
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-4">Date & Time</th>
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-3">Movement Type</th>
                  <th className="py-2.5 px-3 text-right">Qty Change</th>
                  <th className="py-2.5 px-3 text-right">Previous</th>
                  <th className="py-2.5 px-3 text-right">New Stock</th>
                  <th className="py-2.5 px-4">Notes / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No stock movement transactions logged yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {tx.createdAt.replace('T', ' ').slice(0, 16)}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">
                        {tx.productName}
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">SKU: {tx.sku}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                            tx.type === 'IN' || tx.type === 'ADJUSTMENT_ADD'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        {tx.quantity > 0 ? (
                          <span className="text-emerald-600">+{tx.quantity}</span>
                        ) : (
                          <span className="text-rose-600">{tx.quantity}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500">{tx.previousStock}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">{tx.newStock}</td>
                      <td className="py-2.5 px-4 text-slate-600 text-[11px]">{tx.notes || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {editingProduct ? 'Edit Product in Catalog' : 'Add New Product to Inventory'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Title / Name *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Havells 2.5 Sq mm Copper Wire (90m)"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">SKU / Item Code *</label>
                  <input
                    type="text"
                    required
                    value={pSku}
                    onChange={(e) => setPSku(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    placeholder="e.g. Cables, Groceries"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">HSN/SAC Code</label>
                  <input
                    type="text"
                    value={pHsn}
                    onChange={(e) => setPHsn(e.target.value)}
                    placeholder="8504"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    placeholder="Pcs, Kg, Box"
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GST Tax Rate</label>
                  <select
                    value={pTaxRate}
                    onChange={(e) => setPTaxRate(parseFloat(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-2 text-xs font-semibold"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18%</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Purchase / Cost Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={pPurchasePrice}
                    onChange={(e) => setPPurchasePrice(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Selling / Retail Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={pSellingPrice}
                    onChange={(e) => setPSellingPrice(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-bold text-emerald-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Stock Quantity *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={pStockQuantity}
                    onChange={(e) => setPStockQuantity(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-bold text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Low Stock Threshold</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={pLowStockThreshold}
                    onChange={(e) => setPLowStockThreshold(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Description / Notes</label>
                <textarea
                  rows={2}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  placeholder="Warranty info, specifications..."
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={productSubmitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {productSubmitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL */}
      {isAdjustModalOpen && adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Adjust Product Stock</h4>
                <p className="text-xs text-slate-500 font-semibold">{adjustingProduct.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAdjustModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200 flex justify-between">
              <span>Current Stock on Hand:</span>
              <span className="font-black text-slate-900">
                {adjustingProduct.stockQuantity} {adjustingProduct.unit}
              </span>
            </div>

            <form onSubmit={handleSaveAdjustment} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Adjustment Action</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-semibold"
                >
                  <option value="IN">+ Add Stock (Purchase Inflow / Goods In)</option>
                  <option value="OUT">- Reduce Stock (Wholesale Dispatch)</option>
                  <option value="DAMAGE">- Remove Damaged / Expired Goods</option>
                  <option value="ADJUSTMENT_ADD">+ Audit Correction (Found excess count)</option>
                  <option value="ADJUSTMENT_SUBTRACT">- Audit Correction (Stock discrepancy)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantity ({adjustingProduct.unit}) *
                </label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-sm font-bold text-center"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Supplier Invoice Ref</label>
                <input
                  type="text"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder="e.g. Havells Wholesale Invoice #HW-8891"
                  className="w-full rounded-xl border border-slate-300 py-1.5 px-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {adjustSubmitting ? 'Updating...' : 'Save Stock Change'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
