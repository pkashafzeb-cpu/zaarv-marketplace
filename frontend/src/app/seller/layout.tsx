"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import Link from "next/link";
import { 
  Store, 
  Package, 
  ShoppingCart, 
  Wallet,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  Plus,
  ShieldCheck,
  Truck,
  AlertTriangle
} from "lucide-react";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setSidebarOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated || user?.role !== "SELLER") {
      router.push(`/login?redirect=${encodeURIComponent(pathname || "/seller")}`);
    }
  }, [mounted, isAuthenticated, user, router, pathname]);

  useEffect(() => {
    if (isSidebarOpen && typeof window !== "undefined" && window.innerWidth < 1024) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isSidebarOpen]);

  if (!mounted || !isAuthenticated || user?.role !== "SELLER") return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const navItems = [
    { name: "Store Overview", href: "/seller", icon: Store },
    { name: "Products", href: "/seller/products", icon: Package },
    { name: "Orders", href: "/seller/orders", icon: ShoppingCart },
    { name: "Ledger & Payouts", href: "/seller/ledger", icon: Wallet },
    { name: "Shipping & Returns", href: "/seller/profiles", icon: Truck },
    { name: "Disputes", href: "/seller/disputes", icon: AlertTriangle },
    { name: "KYC Verification", href: "/seller/kyc", icon: ShieldCheck },
  ];

  return (
    <div className="flex h-screen bg-white font-sans text-gray-900 overflow-hidden relative">
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-[90] lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-[100] w-64 bg-green-900 transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col`}
      >
        <div className="flex items-center justify-between h-14 px-5 border-b border-green-800">
          <Link href="/seller" className="flex items-center gap-2">
            <Store className="h-5 w-5 text-white" />
            <span className="text-lg font-bold text-white tracking-tight">
              Seller Portal
            </span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-green-300 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <div className="px-3 py-6 flex-1 overflow-y-auto min-h-0">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => {
                    if (typeof window !== "undefined" && window.innerWidth < 1024) {
                      setSidebarOpen(false);
                    }
                  }}
                  className={`flex items-center px-3 py-2.5 rounded-sm text-sm transition-colors ${
                    isActive 
                      ? "bg-green-800 text-white font-semibold" 
                      : "text-green-200 hover:bg-green-800/60 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 mr-3 ${isActive ? 'text-white' : 'text-green-400'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6">
            <Link 
              href="/seller/products/new"
              className="w-full flex items-center justify-center py-2 px-4 bg-white text-green-900 rounded-sm transition-colors text-sm font-semibold hover:bg-green-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Link>
          </div>
        </div>

        <div className="p-4 border-t border-green-800">
          <div className="flex items-center px-2 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-green-700 flex items-center justify-center font-bold text-white text-sm mr-3 shrink-0">
              {user.firstName[0]}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-green-300 truncate">Store Owner</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center px-2 py-2 text-sm text-green-300 hover:text-white hover:bg-green-800 rounded-sm transition-colors"
          >
            <LogOut className="h-4 w-4 mr-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              type="button"
              aria-label="Open seller navigation"
              aria-expanded={isSidebarOpen}
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-gray-500 hover:text-gray-700 rounded-sm focus:outline-none focus:ring-2 focus:ring-green-800"
            >
              <Menu className="h-6 w-6" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = headerSearch.trim();
                if (q) {
                  router.push(`/seller/orders?search=${encodeURIComponent(q)}`);
                }
              }}
              className="hidden md:flex relative"
            >
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                aria-label="Search orders or products"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                className="block w-64 pl-10 pr-3 py-2 border border-gray-200 rounded-sm text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-green-800 focus:border-green-800 transition-all"
                placeholder="Search orders, products..."
              />
            </form>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium text-gray-500 hidden sm:block px-3 border-r border-gray-200">
              Balance: <span className="text-gray-900 font-bold">$0.00</span>
            </div>
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-sm hover:bg-gray-100"
              >
                <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-green-600 ring-2 ring-white"></span>
                <Bell className="h-5 w-5" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg border border-gray-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Notifications</span>
                    <span className="text-[10px] text-green-700 font-medium">All caught up</span>
                  </div>
                  <div className="py-6 px-4 text-center">
                    <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-medium text-gray-700">No new notifications</p>
                    <p className="text-[11px] text-gray-400 mt-1">You will receive updates here for new orders, customer messages, and KYC status.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
