import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth, AppView } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { BillingView } from './components/billing/BillingView';
import { CrmView } from './components/crm/CrmView';
import { InventoryView } from './components/inventory/InventoryView';
import { ReportsView } from './components/reports/ReportsView';
import { AiAssistantView } from './components/ai/AiAssistantView';
import { AiAssistantDrawer } from './components/ai/AiAssistantDrawer';
import { SettingsView } from './components/settings/SettingsView';
import { AuthModal } from './components/auth/AuthModal';
import { InvoicePrintView } from './components/billing/InvoicePrintView';
import { Invoice, Product } from './types';
import { api } from './services/api';

const AppContent: React.FC = () => {
  const { tenant, activeView, setActiveView, isAuthenticated, isLoading } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  // Modals across views
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<Invoice | null>(null);
  const [initialCreateInvoiceOpen, setInitialCreateInvoiceOpen] = useState(false);
  const [initialRestockProduct, setInitialRestockProduct] = useState<Product | null>(null);

  const fetchLowStockAlerts = async () => {
    try {
      const prods = await api.getProducts({ lowStock: true });
      setLowStockProducts(prods);
    } catch (e) {
      console.warn('Failed to fetch low stock:', e);
    }
  };

  useEffect(() => {
    if (tenant?.id) {
      fetchLowStockAlerts();
    }
  }, [tenant?.id, activeView]);

  const handleOpenNewInvoice = () => {
    setActiveView('billing');
    setInitialCreateInvoiceOpen(true);
  };

  const handleSelectLowStock = (product: Product) => {
    setActiveView('inventory');
    setInitialRestockProduct(product);
  };

  if (isLoading && !tenant) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <h2 className="text-lg font-bold">Shyam Business AI</h2>
          <p className="text-xs text-slate-400">Initializing multi-tenant database session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        onOpenNewInvoice={handleOpenNewInvoice}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        lowStockProducts={lowStockProducts}
        onSelectLowStock={handleSelectLowStock}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {/* View Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {activeView === 'dashboard' && (
            <DashboardView
              onOpenNewInvoice={handleOpenNewInvoice}
              onViewInvoice={(inv) => setSelectedInvoiceForPrint(inv)}
              onOpenProductRestock={handleSelectLowStock}
            />
          )}

          {activeView === 'billing' && (
            <BillingView
              initialCreateOpen={initialCreateInvoiceOpen}
              onResetInitialCreate={() => setInitialCreateInvoiceOpen(false)}
            />
          )}

          {activeView === 'crm' && (
            <CrmView onViewInvoice={(inv) => setSelectedInvoiceForPrint(inv)} />
          )}

          {activeView === 'inventory' && (
            <InventoryView
              initialRestockProduct={initialRestockProduct}
              onResetInitialRestock={() => setInitialRestockProduct(null)}
            />
          )}

          {activeView === 'reports' && <ReportsView />}

          {activeView === 'ai-assistant' && <AiAssistantView />}

          {activeView === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Global AI Assistant Sliding Drawer */}
      <AiAssistantDrawer />

      {/* Auth & Switch Tenant Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Invoice Printable Preview Modal */}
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

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
