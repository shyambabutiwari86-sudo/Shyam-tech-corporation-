import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  Bell,
  Search,
  Plus,
  Building2,
  LogOut,
  UserCheck,
  ChevronDown,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Product } from '../../types';

interface NavbarProps {
  onOpenNewInvoice: () => void;
  onOpenAuthModal: () => void;
  lowStockProducts: Product[];
  onSelectLowStock: (product: Product) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenNewInvoice,
  onOpenAuthModal,
  lowStockProducts,
  onSelectLowStock,
  mobileMenuOpen,
  setMobileMenuOpen,
}) => {
  const { tenant, user, logout, isAiDrawerOpen, setIsAiDrawerOpen, demoLogin, setActiveView } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header
      id="app-navbar"
      className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md transition-all sm:px-6"
    >
      {/* Left: Mobile Menu Toggle & Business Branding */}
      <div className="flex items-center gap-3">
        <button
          id="mobile-menu-toggle-btn"
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 font-bold text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {tenant?.name || 'Shyam Business AI'}
              </h1>
              <span className="hidden rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 sm:inline-block border border-emerald-200">
                GST Ready
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              {tenant?.city}, {tenant?.state} &bull; GSTIN: {tenant?.gstin || 'Unregistered'}
            </p>
          </div>
        </div>
      </div>

      {/* Right: Actions, AI Copilot Button, Notifications, User Menu */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Quick Action: New Invoice */}
        <button
          id="navbar-new-invoice-btn"
          type="button"
          onClick={onOpenNewInvoice}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Create Invoice</span>
          <span className="sm:hidden">Invoice</span>
        </button>

        {/* AI Business Assistant Button with Pulsing Dot */}
        <button
          id="navbar-ai-assistant-toggle-btn"
          type="button"
          onClick={() => setIsAiDrawerOpen(!isAiDrawerOpen)}
          className={`relative flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold shadow-sm transition-all sm:text-sm ${
            isAiDrawerOpen
              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-200'
              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-600'
          }`}
        >
          <Sparkles className="h-4 w-4 text-indigo-600 animate-pulse" />
          <span className="hidden md:inline">AI Assistant</span>
          <span className="flex h-2 w-2 rounded-full bg-indigo-600"></span>
        </button>

        {/* Low Stock Alerts Notification */}
        <div className="relative">
          <button
            id="navbar-notifications-btn"
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            aria-label="Stock notifications"
          >
            <Bell className="h-4 w-4" />
            {lowStockProducts.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white">
                {lowStockProducts.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              id="notifications-dropdown"
              className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl ring-1 ring-black/5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-sm">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span>Stock Alerts</span>
                </div>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {lowStockProducts.length} items
                </span>
              </div>

              <div className="mt-2 max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                {lowStockProducts.length === 0 ? (
                  <p className="py-4 text-center text-slate-500">All products are healthy in stock!</p>
                ) : (
                  lowStockProducts.map((prod) => (
                    <div
                      key={prod.id}
                      onClick={() => {
                        onSelectLowStock(prod);
                        setShowNotifications(false);
                      }}
                      className="flex cursor-pointer items-center justify-between py-2.5 hover:bg-slate-50 px-1 rounded transition-colors"
                    >
                      <div className="pr-2">
                        <p className="font-medium text-slate-900 line-clamp-1">{prod.name}</p>
                        <p className="text-[11px] text-slate-500">SKU: {prod.sku}</p>
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <span className="inline-block font-bold text-rose-600">
                          {prod.stockQuantity} {prod.unit}
                        </span>
                        <p className="text-[10px] text-slate-400">Min: {prod.lowStockThreshold}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-2 border-t border-slate-100 pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('inventory');
                    setShowNotifications(false);
                  }}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                >
                  View Inventory &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Account / Tenant Profile Dropdown */}
        <div className="relative">
          <button
            id="navbar-user-menu-btn"
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-800">
              {user?.name.charAt(0) || 'U'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="font-semibold text-slate-900 line-clamp-1 leading-tight">{user?.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{user?.role}</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div
              id="user-menu-dropdown"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            >
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="font-semibold text-slate-900 text-sm">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
                <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  Role: {user?.role.toUpperCase()}
                </span>
              </div>

              <div className="py-1 text-xs">
                <div className="px-3 py-1 font-semibold text-slate-400 text-[10px] uppercase">
                  Switch Business Demo
                </div>
                <button
                  type="button"
                  onClick={() => {
                    demoLogin('shyam_electronics');
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left hover:bg-slate-100"
                >
                  <span className="font-medium text-slate-700">Shyam Electronics (Admin)</span>
                  {tenant?.id === 'tenant_shyam_001' && user?.role === 'admin' && (
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    demoLogin('manager');
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left hover:bg-slate-100"
                >
                  <span className="font-medium text-slate-700">Amit Verma (Manager)</span>
                  {user?.role === 'manager' && <UserCheck className="h-3.5 w-3.5 text-emerald-600" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    demoLogin('tiwari_kirana');
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left hover:bg-slate-100"
                >
                  <span className="font-medium text-slate-700">Tiwari Kirana Stores</span>
                  {tenant?.id === 'tenant_tiwari_002' && (
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                </button>
              </div>

              <div className="border-t border-slate-100 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('settings');
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                >
                  <Building2 className="h-4 w-4 text-slate-500" />
                  <span>Business Profile Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuthModal();
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                >
                  <UserCheck className="h-4 w-4 text-slate-500" />
                  <span>Switch / Register Tenant</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-rose-600 hover:bg-rose-50 font-semibold"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
