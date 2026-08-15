import {
  Customer,
  Product,
  Invoice,
  Payment,
  StockTransaction,
  Reminder,
  DashboardData,
  Tenant,
  User,
  AIInsight,
} from '../types';

const TOKEN_KEY = 'sba_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User; tenant: Tenant }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (formData: any) =>
    request<{ token: string; user: User; tenant: Tenant }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(formData),
    }),

  demoLogin: (demoKey: string) =>
    request<{ token: string; user: User; tenant: Tenant }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ demoKey }),
    }),

  getMe: () => request<{ user: User; tenant: Tenant }>('/api/auth/me'),

  updateTenant: (updates: Partial<Tenant>) =>
    request<{ message: string; tenant: Tenant }>('/api/auth/tenant', {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string; demoHint?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // Customers (CRM)
  getCustomers: (params?: { search?: string; type?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.type) query.append('type', params.type);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<Customer[]>(`/api/customers${queryString}`);
  },

  getCustomerById: (id: string) =>
    request<{
      customer: Customer;
      invoices: Invoice[];
      payments: Payment[];
      reminders: Reminder[];
    }>(`/api/customers/${id}`),

  createCustomer: (customer: Partial<Customer>) =>
    request<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    }),

  updateCustomer: (id: string, updates: Partial<Customer>) =>
    request<Customer>(`/api/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  deleteCustomer: (id: string) =>
    request<{ message: string }>(`/api/customers/${id}`, {
      method: 'DELETE',
    }),

  // Reminders
  getReminders: () => request<Reminder[]>('/api/customers/data/reminders'),

  createReminder: (reminder: Partial<Reminder>) =>
    request<Reminder>('/api/customers/data/reminders', {
      method: 'POST',
      body: JSON.stringify(reminder),
    }),

  updateReminder: (id: string, updates: Partial<Reminder>) =>
    request<Reminder>(`/api/customers/data/reminders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  deleteReminder: (id: string) =>
    request<{ message: string }>(`/api/customers/data/reminders/${id}`, {
      method: 'DELETE',
    }),

  // Products (Inventory)
  getProducts: (params?: { search?: string; category?: string; lowStock?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category) query.append('category', params.category);
    if (params?.lowStock) query.append('lowStock', 'true');
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<Product[]>(`/api/products${queryString}`);
  },

  getProductById: (id: string) =>
    request<{ product: Product; transactions: StockTransaction[] }>(`/api/products/${id}`),

  createProduct: (product: Partial<Product>) =>
    request<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  updateProduct: (id: string, updates: Partial<Product>) =>
    request<Product>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  deleteProduct: (id: string) =>
    request<{ message: string }>(`/api/products/${id}`, {
      method: 'DELETE',
    }),

  adjustStock: (id: string, payload: { quantityChange: number; type: string; notes: string }) =>
    request<{ message: string; product: Product; transaction: StockTransaction }>(
      `/api/products/${id}/adjust-stock`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getStockTransactions: () => request<StockTransaction[]>('/api/products/data/transactions'),

  // Invoices (Billing)
  getInvoices: (params?: { search?: string; status?: string; customerId?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.customerId) query.append('customerId', params.customerId);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<Invoice[]>(`/api/invoices${queryString}`);
  },

  getNextInvoiceNumber: () =>
    request<{ nextInvoiceNumber: string; sequence: number }>('/api/invoices/next-number'),

  getInvoiceById: (id: string) =>
    request<{ invoice: Invoice; payments: Payment[]; tenant: Tenant }>(`/api/invoices/${id}`),

  createInvoice: (payload: any) =>
    request<Invoice>('/api/invoices', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordPayment: (invoiceId: string, payload: any) =>
    request<{ invoice: Invoice; payment: Payment }>(`/api/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Reports
  getDashboardData: () => request<DashboardData>('/api/reports/dashboard'),

  getSalesReport: (params?: { startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<{ metrics: any; invoices: Invoice[] }>(`/api/reports/sales${queryString}`);
  },

  getProductReport: () => request<any[]>('/api/reports/products'),

  getCustomerReport: () => request<any[]>('/api/reports/customers'),

  getGstReport: () => request<{ summary: any; rateWiseBreakup: Record<string, any> }>('/api/reports/gst'),

  // AI Assistant
  askAi: (message: string, conversationHistory?: any[]) =>
    request<{ reply: string; model: string; contextUsed: boolean }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversationHistory }),
    }),

  getAiInsights: () => request<AIInsight[]>('/api/ai/insights'),
};
