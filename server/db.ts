import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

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
  passwordHash: string;
  role: 'admin' | 'manager' | 'cashier';
  phone?: string;
  createdAt: string;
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
  currentBalance: number; // positive means they owe us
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
  unit: string; // Pcs, Kg, Box, Mtr, Ltr, Set
  purchasePrice: number;
  sellingPrice: number;
  taxRate: number; // GST % e.g. 18, 12, 5, 0, 28
  stockQuantity: number;
  lowStockThreshold: number;
  description?: string;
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
  referenceId?: string; // e.g. invoice id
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

export interface DatabaseSchema {
  tenants: Tenant[];
  users: User[];
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  payments: Payment[];
  stockTransactions: StockTransaction[];
  reminders: Reminder[];
}

const DB_FILE = path.join(process.cwd(), 'data', 'database.json');

// In-memory relational store with disk synchronization
class DatabaseService {
  private data: DatabaseSchema = {
    tenants: [],
    users: [],
    customers: [],
    products: [],
    invoices: [],
    payments: [],
    stockTransactions: [],
    reminders: [],
  };

  constructor() {
    this.init();
  }

  private init() {
    try {
      const dataDir = path.dirname(DB_FILE);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } else {
        this.seedInitialData();
        this.persist();
      }
    } catch (e) {
      console.error('Error initializing database:', e);
      this.seedInitialData();
    }
  }

  public persist() {
    try {
      const dataDir = path.dirname(DB_FILE);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to persist database to disk:', e);
    }
  }

  private seedInitialData() {
    const salt = bcrypt.genSaltSync(10);
    const adminPasswordHash = bcrypt.hashSync('shyam123', salt);
    const demoPasswordHash = bcrypt.hashSync('demo123', salt);

    const defaultTenantId = 'tenant_shyam_001';
    const secondTenantId = 'tenant_tiwari_002';

    // Tenant 1: Shyam Electronics & Spares
    const tenant1: Tenant = {
      id: defaultTenantId,
      name: 'Shyam Electronics & Spares',
      ownerName: 'Shyam Babu Tiwari',
      phone: '+91 98765 43210',
      email: 'shyambabutiwari86@gmail.com',
      address: 'Shop No. 14, Main Market, Hazratganj',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
      gstin: '09AABCT1234F1Z8',
      currency: '₹',
      invoicePrefix: 'SBA-2026-',
      nextInvoiceNumber: 108,
      bankName: 'State Bank of India',
      bankAccountNo: '30987654321',
      bankIfsc: 'SBIN0001234',
      upiId: 'shyam.tiwari@okhdfcbank',
      terms: '1. Goods once sold will not be taken back.\n2. 18% interest will be charged on overdue payments after 15 days.\n3. Subject to Lucknow Jurisdiction only.',
      createdAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString(),
    };

    // Tenant 2: Tiwari Kirana & General Stores
    const tenant2: Tenant = {
      id: secondTenantId,
      name: 'Tiwari Kirana & General Stores',
      ownerName: 'Ramesh Tiwari',
      phone: '+91 98390 11223',
      email: 'ramesh.kirana@gmail.com',
      address: 'Plot 45, Gole Market, Mahanagar',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226006',
      gstin: '09BBPTR5678M1Z2',
      currency: '₹',
      invoicePrefix: 'TK-2026-',
      nextInvoiceNumber: 104,
      bankName: 'HDFC Bank',
      bankAccountNo: '50100234567890',
      bankIfsc: 'HDFC0000456',
      upiId: 'ramesh.tiwari@upi',
      terms: '1. Thank you for your business.\n2. Please check items at delivery time.',
      createdAt: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
    };

    // Users
    const users: User[] = [
      {
        id: 'user_shyam_01',
        tenantId: defaultTenantId,
        name: 'Shyam Babu Tiwari',
        email: 'shyambabutiwari86@gmail.com',
        passwordHash: adminPasswordHash,
        role: 'admin',
        phone: '+91 98765 43210',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'user_shyam_mgr',
        tenantId: defaultTenantId,
        name: 'Amit Verma (Manager)',
        email: 'manager@shyamelectronics.in',
        passwordHash: demoPasswordHash,
        role: 'manager',
        phone: '+91 98111 22334',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'user_tiwari_02',
        tenantId: secondTenantId,
        name: 'Ramesh Tiwari',
        email: 'ramesh.kirana@gmail.com',
        passwordHash: demoPasswordHash,
        role: 'admin',
        phone: '+91 98390 11223',
        createdAt: new Date().toISOString(),
      },
    ];

    // Customers for Shyam Electronics
    const customers: Customer[] = [
      {
        id: 'cust_01',
        tenantId: defaultTenantId,
        name: 'Rajesh Sharma',
        phone: '+91 94150 99881',
        email: 'sharma.rajesh@gmail.com',
        companyName: 'Sharma Electrical Works',
        gstin: '09AAECR1020K1ZM',
        address: '22/4 Civil Lines',
        city: 'Kanpur',
        state: 'Uttar Pradesh',
        pincode: '208001',
        customerType: 'B2B',
        creditLimit: 150000,
        openingBalance: 0,
        currentBalance: 34500,
        notes: 'Regular wholesale buyer for copper wiring and MCB switches. High trust.',
        createdAt: new Date(Date.now() - 45 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'cust_02',
        tenantId: defaultTenantId,
        name: 'Pooja Srivastava',
        phone: '+91 98200 44556',
        email: 'pooja.sri@yahoo.co.in',
        companyName: '',
        address: 'B-12, Aliganj Sector Q',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        pincode: '226024',
        customerType: 'B2C',
        creditLimit: 50000,
        openingBalance: 0,
        currentBalance: 0,
        notes: 'Purchased 43-inch Smart TV and home audio system.',
        createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'cust_03',
        tenantId: defaultTenantId,
        name: 'Vikas Gupta',
        phone: '+91 98380 77665',
        email: 'vikas.gupta.contractor@gmail.com',
        companyName: 'Gupta Builders & Interiors',
        gstin: '09ABCPG9080J1ZQ',
        address: '77 Gomti Nagar Extension',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        pincode: '226010',
        customerType: 'B2B',
        creditLimit: 200000,
        openingBalance: 0,
        currentBalance: 52000,
        notes: 'Has pending invoice payment for commercial LED lighting.',
        createdAt: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'cust_04',
        tenantId: defaultTenantId,
        name: 'Anil Kumar Mishra',
        phone: '+91 91234 56789',
        email: 'mishra.hardware@outlook.com',
        companyName: 'Mishra Hardware & Sanitary',
        gstin: '10AAECM4455L1Z1',
        address: 'Station Road, Fraser Road',
        city: 'Patna',
        state: 'Bihar', // Interstate
        pincode: '800001',
        customerType: 'B2B',
        creditLimit: 100000,
        openingBalance: 0,
        currentBalance: 18500,
        notes: 'Interstate buyer (IGST applicable).',
        createdAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'cust_05',
        tenantId: defaultTenantId,
        name: 'Sneha Patel',
        phone: '+91 99887 66554',
        email: 'sneha.patel99@gmail.com',
        companyName: '',
        address: '104, Royal Apartments, Indira Nagar',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        pincode: '226016',
        customerType: 'B2C',
        creditLimit: 20000,
        openingBalance: 0,
        currentBalance: 0,
        notes: 'Walk-in customer, purchased Inverter Battery setup.',
        createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    // Products for Shyam Electronics
    const products: Product[] = [
      {
        id: 'prod_01',
        tenantId: defaultTenantId,
        name: 'Havells 4 sq mm Copper Wire Coil (90m)',
        sku: 'WIR-HAV-4MM',
        category: 'Wiring & Cables',
        hsnCode: '8544',
        unit: 'Coil',
        purchasePrice: 2850,
        sellingPrice: 3450,
        taxRate: 18,
        stockQuantity: 42,
        lowStockThreshold: 15,
        description: 'Flame retardant FR grade pure copper multi-strand wire for heavy home load.',
        createdAt: new Date(Date.now() - 50 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_02',
        tenantId: defaultTenantId,
        name: 'Luminous 1100VA Pure Sinewave Inverter',
        sku: 'INV-LUM-1100',
        category: 'Inverters & Batteries',
        hsnCode: '8504',
        unit: 'Pcs',
        purchasePrice: 5200,
        sellingPrice: 6600,
        taxRate: 18,
        stockQuantity: 8,
        lowStockThreshold: 10, // LOW STOCK
        description: 'Heavy duty eco-watt sinewave home UPS with fast battery charging.',
        createdAt: new Date(Date.now() - 48 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_03',
        tenantId: defaultTenantId,
        name: 'Exide 150Ah Tubular Inverter Battery',
        sku: 'BAT-EXI-150AH',
        category: 'Inverters & Batteries',
        hsnCode: '8507',
        unit: 'Pcs',
        purchasePrice: 11400,
        sellingPrice: 14200,
        taxRate: 28,
        stockQuantity: 5,
        lowStockThreshold: 8, // LOW STOCK
        description: '36 Months warranty tall tubular battery for backup.',
        createdAt: new Date(Date.now() - 45 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_04',
        tenantId: defaultTenantId,
        name: 'Philips 12W LED Concealed Downlight (Pack of 4)',
        sku: 'LED-PHI-12W-P4',
        category: 'Lighting',
        hsnCode: '9405',
        unit: 'Pack',
        purchasePrice: 650,
        sellingPrice: 920,
        taxRate: 12,
        stockQuantity: 65,
        lowStockThreshold: 20,
        description: 'Cool daylight 6500K energy saving ceiling fixture.',
        createdAt: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_05',
        tenantId: defaultTenantId,
        name: 'Schneider 32A Double Pole MCB Switch',
        sku: 'MCB-SCH-32A-DP',
        category: 'Switchgear',
        hsnCode: '8536',
        unit: 'Pcs',
        purchasePrice: 380,
        sellingPrice: 560,
        taxRate: 18,
        stockQuantity: 3,
        lowStockThreshold: 12, // CRITICAL LOW STOCK
        description: 'C-curve circuit breaker with short circuit and overload trip.',
        createdAt: new Date(Date.now() - 35 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_06',
        tenantId: defaultTenantId,
        name: 'V-Guard 4kVA Digital Voltage Stabilizer',
        sku: 'STB-VGD-4KVA',
        category: 'Stabilizers',
        hsnCode: '8504',
        unit: 'Pcs',
        purchasePrice: 2200,
        sellingPrice: 2950,
        taxRate: 18,
        stockQuantity: 18,
        lowStockThreshold: 6,
        description: 'Specialized 1.5 Ton AC stabilizer with high voltage cutoff.',
        createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_07',
        tenantId: defaultTenantId,
        name: 'Sony Bravia 43-inch 4K Google Smart LED TV',
        sku: 'TV-SON-43-4K',
        category: 'Home Appliances',
        hsnCode: '8528',
        unit: 'Pcs',
        purchasePrice: 34000,
        sellingPrice: 42500,
        taxRate: 18,
        stockQuantity: 6,
        lowStockThreshold: 4,
        description: 'Dolby Audio, HDR10, Triluminos Pro display.',
        createdAt: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod_08',
        tenantId: defaultTenantId,
        name: 'Anchor Roma 6A Modular Switch (White - Box of 20)',
        sku: 'SW-ANC-ROMA-6A',
        category: 'Switchgear',
        hsnCode: '8536',
        unit: 'Box',
        purchasePrice: 480,
        sellingPrice: 680,
        taxRate: 18,
        stockQuantity: 28,
        lowStockThreshold: 10,
        description: 'Smooth rocker 1-way premium modular switches.',
        createdAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    // Invoices
    const invoices: Invoice[] = [
      {
        id: 'inv_01',
        tenantId: defaultTenantId,
        invoiceNumber: 'SBA-2026-101',
        date: new Date(Date.now() - 22 * 24 * 3600 * 1000).toISOString().split('T')[0],
        dueDate: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
        customerId: 'cust_01',
        customerName: 'Rajesh Sharma (Sharma Electrical Works)',
        customerPhone: '+91 94150 99881',
        customerAddress: '22/4 Civil Lines, Kanpur, Uttar Pradesh - 208001',
        customerGstin: '09AAECR1020K1ZM',
        customerState: 'Uttar Pradesh',
        isInterState: false,
        items: [
          {
            id: 'item_01',
            productId: 'prod_01',
            productName: 'Havells 4 sq mm Copper Wire Coil (90m)',
            sku: 'WIR-HAV-4MM',
            hsnCode: '8544',
            quantity: 10,
            unit: 'Coil',
            unitPrice: 3450,
            purchasePrice: 2850,
            discountPercent: 5,
            discountAmount: 1725,
            taxableAmount: 32775,
            taxRate: 18,
            cgstAmount: 2949.75,
            sgstAmount: 2949.75,
            igstAmount: 0,
            totalTax: 5899.5,
            totalAmount: 38674.5,
          },
          {
            id: 'item_02',
            productId: 'prod_08',
            productName: 'Anchor Roma 6A Modular Switch (White - Box of 20)',
            sku: 'SW-ANC-ROMA-6A',
            hsnCode: '8536',
            quantity: 10,
            unit: 'Box',
            unitPrice: 680,
            purchasePrice: 480,
            discountPercent: 0,
            discountAmount: 0,
            taxableAmount: 6800,
            taxRate: 18,
            cgstAmount: 612,
            sgstAmount: 612,
            igstAmount: 0,
            totalTax: 1224,
            totalAmount: 8024,
          },
        ],
        subtotal: 41300,
        totalDiscount: 1725,
        taxableSubtotal: 39575,
        cgstTotal: 3561.75,
        sgstTotal: 3561.75,
        igstTotal: 0,
        totalTax: 7123.5,
        roundOff: 0.5,
        grandTotal: 46699,
        paidAmount: 12199,
        balanceAmount: 34500,
        paymentStatus: 'PARTIAL',
        notes: 'Delivered to Kanpur site by tempo transport. Remaining balance due.',
        terms: 'Goods once sold will not be taken back.',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 22 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'inv_02',
        tenantId: defaultTenantId,
        invoiceNumber: 'SBA-2026-102',
        date: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString().split('T')[0],
        dueDate: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString().split('T')[0],
        customerId: 'cust_02',
        customerName: 'Pooja Srivastava',
        customerPhone: '+91 98200 44556',
        customerAddress: 'B-12, Aliganj Sector Q, Lucknow, Uttar Pradesh - 226024',
        customerState: 'Uttar Pradesh',
        isInterState: false,
        items: [
          {
            id: 'item_03',
            productId: 'prod_07',
            productName: 'Sony Bravia 43-inch 4K Google Smart LED TV',
            sku: 'TV-SON-43-4K',
            hsnCode: '8528',
            quantity: 1,
            unit: 'Pcs',
            unitPrice: 42500,
            purchasePrice: 34000,
            discountPercent: 2,
            discountAmount: 850,
            taxableAmount: 41650,
            taxRate: 18,
            cgstAmount: 3748.5,
            sgstAmount: 3748.5,
            igstAmount: 0,
            totalTax: 7497,
            totalAmount: 49147,
          },
          {
            id: 'item_04',
            productId: 'prod_06',
            productName: 'V-Guard 4kVA Digital Voltage Stabilizer',
            sku: 'STB-VGD-4KVA',
            hsnCode: '8504',
            quantity: 1,
            unit: 'Pcs',
            unitPrice: 2950,
            purchasePrice: 2200,
            discountPercent: 0,
            discountAmount: 0,
            taxableAmount: 2950,
            taxRate: 18,
            cgstAmount: 265.5,
            sgstAmount: 265.5,
            igstAmount: 0,
            totalTax: 531,
            totalAmount: 3481,
          },
        ],
        subtotal: 45450,
        totalDiscount: 850,
        taxableSubtotal: 44600,
        cgstTotal: 4014,
        sgstTotal: 4014,
        igstTotal: 0,
        totalTax: 8028,
        roundOff: 0,
        grandTotal: 52628,
        paidAmount: 52628,
        balanceAmount: 0,
        paymentStatus: 'PAID',
        notes: 'Paid fully via UPI at store checkout. Installed by technician.',
        terms: 'Official brand warranty card stamped.',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'inv_03',
        tenantId: defaultTenantId,
        invoiceNumber: 'SBA-2026-103',
        date: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
        customerId: 'cust_03',
        customerName: 'Vikas Gupta (Gupta Builders & Interiors)',
        customerPhone: '+91 98380 77665',
        customerAddress: '77 Gomti Nagar Extension, Lucknow, Uttar Pradesh - 226010',
        customerGstin: '09ABCPG9080J1ZQ',
        customerState: 'Uttar Pradesh',
        isInterState: false,
        items: [
          {
            id: 'item_05',
            productId: 'prod_04',
            productName: 'Philips 12W LED Concealed Downlight (Pack of 4)',
            sku: 'LED-PHI-12W-P4',
            hsnCode: '9405',
            quantity: 30,
            unit: 'Pack',
            unitPrice: 920,
            purchasePrice: 650,
            discountPercent: 10,
            discountAmount: 2760,
            taxableAmount: 24840,
            taxRate: 12,
            cgstAmount: 1490.4,
            sgstAmount: 1490.4,
            igstAmount: 0,
            totalTax: 2980.8,
            totalAmount: 27820.8,
          },
          {
            id: 'item_06',
            productId: 'prod_01',
            productName: 'Havells 4 sq mm Copper Wire Coil (90m)',
            sku: 'WIR-HAV-4MM',
            hsnCode: '8544',
            quantity: 6,
            unit: 'Coil',
            unitPrice: 3450,
            purchasePrice: 2850,
            discountPercent: 5,
            discountAmount: 1035,
            taxableAmount: 19665,
            taxRate: 18,
            cgstAmount: 1769.85,
            sgstAmount: 1769.85,
            igstAmount: 0,
            totalTax: 3539.7,
            totalAmount: 23204.7,
          },
          {
            id: 'item_07',
            productId: 'prod_05',
            productName: 'Schneider 32A Double Pole MCB Switch',
            sku: 'MCB-SCH-32A-DP',
            hsnCode: '8536',
            quantity: 15,
            unit: 'Pcs',
            unitPrice: 560,
            purchasePrice: 380,
            discountPercent: 5,
            discountAmount: 420,
            taxableAmount: 7980,
            taxRate: 18,
            cgstAmount: 718.2,
            sgstAmount: 718.2,
            igstAmount: 0,
            totalTax: 1436.4,
            totalAmount: 9416.4,
          },
        ],
        subtotal: 56700,
        totalDiscount: 4215,
        taxableSubtotal: 52485,
        cgstTotal: 3978.45,
        sgstTotal: 3978.45,
        igstTotal: 0,
        totalTax: 7956.9,
        roundOff: -0.9,
        grandTotal: 60441,
        paidAmount: 8441,
        balanceAmount: 52000,
        paymentStatus: 'PARTIAL',
        notes: 'Commercial residential tower project phase 1 delivery.',
        terms: '30 days payment cycle as agreed.',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'inv_04',
        tenantId: defaultTenantId,
        invoiceNumber: 'SBA-2026-104',
        date: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
        customerId: 'cust_04',
        customerName: 'Anil Kumar Mishra (Mishra Hardware & Sanitary)',
        customerPhone: '+91 91234 56789',
        customerAddress: 'Station Road, Fraser Road, Patna, Bihar - 800001',
        customerGstin: '10AAECM4455L1Z1',
        customerState: 'Bihar',
        isInterState: true,
        items: [
          {
            id: 'item_08',
            productId: 'prod_02',
            productName: 'Luminous 1100VA Pure Sinewave Inverter',
            sku: 'INV-LUM-1100',
            hsnCode: '8504',
            quantity: 2,
            unit: 'Pcs',
            unitPrice: 6600,
            purchasePrice: 5200,
            discountPercent: 5,
            discountAmount: 660,
            taxableAmount: 12540,
            taxRate: 18,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: 2257.2,
            totalTax: 2257.2,
            totalAmount: 14797.2,
          },
        ],
        subtotal: 13200,
        totalDiscount: 660,
        taxableSubtotal: 12540,
        cgstTotal: 0,
        sgstTotal: 0,
        igstTotal: 2257.2,
        totalTax: 2257.2,
        roundOff: 0.8,
        grandTotal: 14800,
        paidAmount: 0,
        balanceAmount: 14800,
        paymentStatus: 'PENDING',
        notes: 'Dispatched via V-Trans transport to Patna hub.',
        terms: 'Goods once sold will not be returned.',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'inv_05',
        tenantId: defaultTenantId,
        invoiceNumber: 'SBA-2026-105',
        date: new Date().toISOString().split('T')[0],
        dueDate: new Date().toISOString().split('T')[0],
        customerId: 'cust_05',
        customerName: 'Sneha Patel',
        customerPhone: '+91 99887 66554',
        customerAddress: '104, Royal Apartments, Indira Nagar, Lucknow, Uttar Pradesh - 226016',
        customerState: 'Uttar Pradesh',
        isInterState: false,
        items: [
          {
            id: 'item_09',
            productId: 'prod_02',
            productName: 'Luminous 1100VA Pure Sinewave Inverter',
            sku: 'INV-LUM-1100',
            hsnCode: '8504',
            quantity: 1,
            unit: 'Pcs',
            unitPrice: 6600,
            purchasePrice: 5200,
            discountPercent: 0,
            discountAmount: 0,
            taxableAmount: 6600,
            taxRate: 18,
            cgstAmount: 594,
            sgstAmount: 594,
            igstAmount: 0,
            totalTax: 1188,
            totalAmount: 7788,
          },
          {
            id: 'item_10',
            productId: 'prod_03',
            productName: 'Exide 150Ah Tubular Inverter Battery',
            sku: 'BAT-EXI-150AH',
            hsnCode: '8507',
            quantity: 1,
            unit: 'Pcs',
            unitPrice: 14200,
            purchasePrice: 11400,
            discountPercent: 3,
            discountAmount: 426,
            taxableAmount: 13774,
            taxRate: 28,
            cgstAmount: 1928.36,
            sgstAmount: 1928.36,
            igstAmount: 0,
            totalTax: 3856.72,
            totalAmount: 17630.72,
          },
        ],
        subtotal: 20800,
        totalDiscount: 426,
        taxableSubtotal: 20374,
        cgstTotal: 2522.36,
        sgstTotal: 2522.36,
        igstTotal: 0,
        totalTax: 5044.72,
        roundOff: 0.28,
        grandTotal: 25419,
        paidAmount: 25419,
        balanceAmount: 0,
        paymentStatus: 'PAID',
        notes: 'Counter sale with full digital payment.',
        terms: 'Includes 1 year free doorstep checkup service.',
        createdBy: 'user_shyam_01',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    // Payments
    const payments: Payment[] = [
      {
        id: 'pay_01',
        invoiceId: 'inv_01',
        tenantId: defaultTenantId,
        customerId: 'cust_01',
        amount: 12199,
        paymentMode: 'BANK_TRANSFER',
        referenceNo: 'NEFT-SBI998822',
        date: new Date(Date.now() - 21 * 24 * 3600 * 1000).toISOString(),
        notes: 'Advance booking token',
      },
      {
        id: 'pay_02',
        invoiceId: 'inv_02',
        tenantId: defaultTenantId,
        customerId: 'cust_02',
        amount: 52628,
        paymentMode: 'UPI',
        referenceNo: 'UPI/38910023441',
        date: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
        notes: 'Google Pay scanner payment at counter',
      },
      {
        id: 'pay_03',
        invoiceId: 'inv_03',
        tenantId: defaultTenantId,
        customerId: 'cust_03',
        amount: 8441,
        paymentMode: 'CHEQUE',
        referenceNo: 'CHQ-889012-AXIS',
        date: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
        notes: 'Part clearance on delivery acknowledgment',
      },
      {
        id: 'pay_04',
        invoiceId: 'inv_05',
        tenantId: defaultTenantId,
        customerId: 'cust_05',
        amount: 25419,
        paymentMode: 'UPI',
        referenceNo: 'UPI/4400119922',
        date: new Date().toISOString(),
        notes: 'Instant PhonePe counter QR payment',
      },
    ];

    // Stock Transactions
    const stockTransactions: StockTransaction[] = [
      {
        id: 'st_01',
        tenantId: defaultTenantId,
        productId: 'prod_05',
        productName: 'Schneider 32A Double Pole MCB Switch',
        sku: 'MCB-SCH-32A-DP',
        type: 'OUT',
        quantity: 15,
        previousStock: 18,
        newStock: 3,
        referenceId: 'inv_03',
        notes: 'Billed to Gupta Builders',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'st_02',
        tenantId: defaultTenantId,
        productId: 'prod_02',
        productName: 'Luminous 1100VA Pure Sinewave Inverter',
        sku: 'INV-LUM-1100',
        type: 'OUT',
        quantity: 1,
        previousStock: 9,
        newStock: 8,
        referenceId: 'inv_05',
        notes: 'Counter sale to Sneha Patel',
        createdBy: 'user_shyam_01',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'st_03',
        tenantId: defaultTenantId,
        productId: 'prod_01',
        productName: 'Havells 4 sq mm Copper Wire Coil (90m)',
        sku: 'WIR-HAV-4MM',
        type: 'IN',
        quantity: 30,
        previousStock: 12,
        newStock: 42,
        referenceId: 'PO-2026-08',
        notes: 'Received fresh distributor dispatch from Havells Varanasi depot',
        createdBy: 'user_shyam_01',
        createdAt: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString(),
      },
    ];

    // Reminders
    const reminders: Reminder[] = [
      {
        id: 'rem_01',
        tenantId: defaultTenantId,
        customerId: 'cust_03',
        customerName: 'Vikas Gupta (Gupta Builders)',
        customerPhone: '+91 98380 77665',
        title: 'Collect pending ₹52,000 balance for commercial lighting',
        amount: 52000,
        dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'PENDING',
        notes: 'Call accounts manager before 12 PM.',
        createdAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'rem_02',
        tenantId: defaultTenantId,
        customerId: 'cust_01',
        customerName: 'Rajesh Sharma',
        customerPhone: '+91 94150 99881',
        title: 'Follow up on remaining ₹34,500 for wiring order',
        amount: 34500,
        dueDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'PENDING',
        notes: 'Customer promised RTGS transfer by Thursday.',
        createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      },
    ];

    this.data = {
      tenants: [tenant1, tenant2],
      users,
      customers,
      products,
      invoices,
      payments,
      stockTransactions,
      reminders,
    };
  }

  // Tenant Operations
  public getTenants(): Tenant[] {
    return this.data.tenants;
  }

  public getTenantById(id: string): Tenant | undefined {
    return this.data.tenants.find((t) => t.id === id);
  }

  public createTenant(tenant: Tenant): Tenant {
    this.data.tenants.push(tenant);
    this.persist();
    return tenant;
  }

  public updateTenant(id: string, updates: Partial<Tenant>): Tenant | undefined {
    const idx = this.data.tenants.findIndex((t) => t.id === id);
    if (idx === -1) return undefined;
    this.data.tenants[idx] = { ...this.data.tenants[idx], ...updates };
    this.persist();
    return this.data.tenants[idx];
  }

  // User Operations
  public getUsers(tenantId: string): User[] {
    return this.data.users.filter((u) => u.tenantId === tenantId);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public createUser(user: User): User {
    this.data.users.push(user);
    this.persist();
    return user;
  }

  // Customer Operations
  public getCustomers(tenantId: string): Customer[] {
    return this.data.customers.filter((c) => c.tenantId === tenantId);
  }

  public getCustomerById(tenantId: string, id: string): Customer | undefined {
    return this.data.customers.find((c) => c.tenantId === tenantId && c.id === id);
  }

  public createCustomer(customer: Customer): Customer {
    this.data.customers.push(customer);
    this.persist();
    return customer;
  }

  public updateCustomer(tenantId: string, id: string, updates: Partial<Customer>): Customer | undefined {
    const idx = this.data.customers.findIndex((c) => c.tenantId === tenantId && c.id === id);
    if (idx === -1) return undefined;
    this.data.customers[idx] = {
      ...this.data.customers[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.data.customers[idx];
  }

  public deleteCustomer(tenantId: string, id: string): boolean {
    const initialLength = this.data.customers.length;
    this.data.customers = this.data.customers.filter((c) => !(c.tenantId === tenantId && c.id === id));
    const deleted = this.data.customers.length < initialLength;
    if (deleted) this.persist();
    return deleted;
  }

  // Product Operations
  public getProducts(tenantId: string): Product[] {
    return this.data.products.filter((p) => p.tenantId === tenantId);
  }

  public getProductById(tenantId: string, id: string): Product | undefined {
    return this.data.products.find((p) => p.tenantId === tenantId && p.id === id);
  }

  public createProduct(product: Product): Product {
    this.data.products.push(product);
    this.persist();
    return product;
  }

  public updateProduct(tenantId: string, id: string, updates: Partial<Product>): Product | undefined {
    const idx = this.data.products.findIndex((p) => p.tenantId === tenantId && p.id === id);
    if (idx === -1) return undefined;
    this.data.products[idx] = {
      ...this.data.products[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.data.products[idx];
  }

  public deleteProduct(tenantId: string, id: string): boolean {
    const initialLength = this.data.products.length;
    this.data.products = this.data.products.filter((p) => !(p.tenantId === tenantId && p.id === id));
    const deleted = this.data.products.length < initialLength;
    if (deleted) this.persist();
    return deleted;
  }

  // Stock Adjustment & Log
  public adjustStock(
    tenantId: string,
    productId: string,
    quantityChange: number,
    type: StockTransaction['type'],
    notes: string,
    userId: string,
    referenceId?: string
  ): { product?: Product; transaction?: StockTransaction } {
    const prod = this.getProductById(tenantId, productId);
    if (!prod) return {};

    const prev = prod.stockQuantity;
    const next = Math.max(0, prev + quantityChange);
    prod.stockQuantity = next;
    prod.updatedAt = new Date().toISOString();

    const transaction: StockTransaction = {
      id: 'st_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tenantId,
      productId,
      productName: prod.name,
      sku: prod.sku,
      type,
      quantity: Math.abs(quantityChange),
      previousStock: prev,
      newStock: next,
      referenceId,
      notes,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    };

    this.data.stockTransactions.push(transaction);
    this.persist();
    return { product: prod, transaction };
  }

  public getStockTransactions(tenantId: string, productId?: string): StockTransaction[] {
    return this.data.stockTransactions
      .filter((st) => st.tenantId === tenantId && (!productId || st.productId === productId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Invoice Operations
  public getInvoices(tenantId: string): Invoice[] {
    return this.data.invoices
      .filter((i) => i.tenantId === tenantId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getInvoiceById(tenantId: string, id: string): Invoice | undefined {
    return this.data.invoices.find((i) => i.tenantId === tenantId && i.id === id);
  }

  public createInvoice(invoice: Invoice, userId: string): Invoice {
    this.data.invoices.push(invoice);

    // Update customer pending balance
    const cust = this.getCustomerById(invoice.tenantId, invoice.customerId);
    if (cust) {
      cust.currentBalance += invoice.balanceAmount;
      cust.updatedAt = new Date().toISOString();
    }

    // Deduct stock for each line item
    for (const item of invoice.items) {
      this.adjustStock(
        invoice.tenantId,
        item.productId,
        -item.quantity,
        'OUT',
        `Invoice #${invoice.invoiceNumber} to ${invoice.customerName}`,
        userId,
        invoice.id
      );
    }

    // Increment tenant next invoice number
    const tenant = this.getTenantById(invoice.tenantId);
    if (tenant) {
      tenant.nextInvoiceNumber += 1;
    }

    this.persist();
    return invoice;
  }

  public recordPayment(payment: Payment): { invoice?: Invoice; payment: Payment } {
    this.data.payments.push(payment);

    const invoice = this.getInvoiceById(payment.tenantId, payment.invoiceId);
    if (invoice) {
      invoice.paidAmount += payment.amount;
      invoice.balanceAmount = Math.max(0, invoice.grandTotal - invoice.paidAmount);
      if (invoice.balanceAmount <= 0) {
        invoice.paymentStatus = 'PAID';
      } else if (invoice.paidAmount > 0) {
        invoice.paymentStatus = 'PARTIAL';
      } else {
        invoice.paymentStatus = 'PENDING';
      }
      invoice.updatedAt = new Date().toISOString();
    }

    // Decrease customer balance
    const cust = this.getCustomerById(payment.tenantId, payment.customerId);
    if (cust) {
      cust.currentBalance = Math.max(0, cust.currentBalance - payment.amount);
      cust.updatedAt = new Date().toISOString();
    }

    this.persist();
    return { invoice, payment };
  }

  public getPayments(tenantId: string, invoiceId?: string): Payment[] {
    return this.data.payments
      .filter((p) => p.tenantId === tenantId && (!invoiceId || p.invoiceId === invoiceId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // Reminders Operations
  public getReminders(tenantId: string): Reminder[] {
    return this.data.reminders
      .filter((r) => r.tenantId === tenantId)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  public createReminder(reminder: Reminder): Reminder {
    this.data.reminders.push(reminder);
    this.persist();
    return reminder;
  }

  public updateReminder(tenantId: string, id: string, updates: Partial<Reminder>): Reminder | undefined {
    const idx = this.data.reminders.findIndex((r) => r.tenantId === tenantId && r.id === id);
    if (idx === -1) return undefined;
    this.data.reminders[idx] = { ...this.data.reminders[idx], ...updates };
    this.persist();
    return this.data.reminders[idx];
  }

  public deleteReminder(tenantId: string, id: string): boolean {
    const initialLength = this.data.reminders.length;
    this.data.reminders = this.data.reminders.filter((r) => !(r.tenantId === tenantId && r.id === id));
    const deleted = this.data.reminders.length < initialLength;
    if (deleted) this.persist();
    return deleted;
  }
}

export const db = new DatabaseService();
