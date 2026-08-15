export interface Tenant {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  currency: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  bankName?: string;
  bankAccountNo?: string;
  bankIfsc?: string;
  upiId?: string;
  terms?: string;
  createdAt: string;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'cashier';
  phone?: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email?: string;
  companyName?: string;
  gstin?: string;
  address: string;
  city: string;
  state: string;
  pincode?: string;
  customerType: 'B2B' | 'B2C';
  creditLimit: number;
  openingBalance: number;
  currentBalance: number;
  totalPurchased?: number;
  totalPaid?: number;
  invoiceCount?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  category: string;
  hsnCode: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  taxRate: number;
  stockQuantity: number;
  lowStockThreshold: number;
  description?: string;
  marginAmount?: number;
  marginPercent?: number;
  isLowStock?: boolean;
  isOutOfStock?: boolean;
  totalCostValue?: number;
  totalSalesValue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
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
  discountAmount: number;
  taxableAmount: number;
  taxRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  totalAmount: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  tenantId: string;
  customerId: string;
  amount: number;
  paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'CARD';
  referenceNo?: string;
  date: string;
  notes?: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerGstin?: string;
  customerState: string;
  isInterState: boolean;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount: number;
  taxableSubtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL';
  notes?: string;
  terms?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockTransaction {
  id: string;
  tenantId: string;
  productId: string;
  productName: string;
  sku: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT_ADD' | 'ADJUSTMENT_SUBTRACT' | 'DAMAGE';
  quantity: number;
  previousStock: number;
  newStock: number;
  referenceId?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface Reminder {
  id: string;
  tenantId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  title: string;
  amount?: number;
  dueDate: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  createdAt: string;
}

export interface DashboardSummary {
  todaySales: number;
  todayOrders: number;
  monthSales: number;
  monthOrders: number;
  totalReceivables: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  totalSalesAllTime: number;
  totalProfit: number;
  inventoryValuationCost: number;
  inventoryValuationRetail: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  salesChartDaily: Array<{ date: string; day: string; sales: number; collections: number }>;
  salesChartMonthly: Array<{ month: string; sales: number; tax: number }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    lowStockThreshold: number;
    unit: string;
    category: string;
  }>;
  topSellingProducts: Array<{
    name: string;
    sku: string;
    quantity: number;
    revenue: number;
    profit: number;
  }>;
  recentInvoices: Invoice[];
}

export interface AIInsight {
  id: string;
  title: string;
  description: string;
  type: 'warning' | 'alert' | 'success' | 'info';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
