import React from 'react';
import { useAuth, AppView } from '../../context/AuthContext';
import {
  LayoutDashboard,
  ReceiptText,
  Users,
  PackageSearch,
  BarChart3,
  Sparkles,
  Settings,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileMenuOpen, setMobileMenuOpen }) => {
  const { activeView, setActiveView, tenant, user } = useAuth();

  const navigationItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeColor?: string;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', label: 'Billing & Invoices', icon: ReceiptText },
    { id: 'crm', label: 'CRM & Customers', icon: Users },
    { id: 'inventory', label: 'Inventory & Stock', icon: PackageSearch },
    { id: 'reports', label: 'Reports & GST', icon: BarChart3 },
    {
      id: 'ai-assistant',
      label: 'AI Business Advisor',
      icon: Sparkles,
      badge: 'Gemini 3.7',
      badgeColor: 'bg-indigo-100 text-indigo-700',
    },
    { id: 'settings', label: 'Business Profile', icon: Settings },
  ];

  const handleSelect = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-16 bottom-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* Tenant Quick Info */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Active Workspace
            </p>
            <p className="font-bold text-slate-900 text-sm line-clamp-1 mt-0.5">
              {tenant?.name}
            </p>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
              <span>{tenant?.city}</span>
              <span className="font-mono text-[11px] font-semibold text-emerald-700">
                {tenant?.invoicePrefix}
              </span>
            </div>
          </div>

          {/* Nav List */}
          <nav className="space-y-1">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Main Navigation
            </p>
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive ? 'bg-indigo-900 text-indigo-200' : item.badgeColor
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info & security badge */}
        <div className="space-y-3 border-t border-slate-200 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50/60 p-2.5 text-emerald-900 border border-emerald-100">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <div className="text-[11px] leading-tight">
              <span className="font-semibold block">PostgreSQL Multi-Tenant</span>
              <span className="text-emerald-700">Encrypted Role Isolation</span>
            </div>
          </div>
          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span>User: {user?.role.toUpperCase()}</span>
            <span>v2.4.0</span>
          </div>
        </div>
      </aside>
    </>
  );
};
