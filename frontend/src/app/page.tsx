"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Search, 
  ShoppingCart, 
  User, 
  ArrowRight, 
  Star, 
  ShoppingBag,
  ShieldCheck,
  Truck,
  Sparkles,
  Tag,
  Clock,
  CheckCircle,
  Gem,
  Shirt,
  Laptop,
  Palette,
  Dumbbell,
  HeartPulse,
  Wrench,
  Car
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";

const CATEGORY_ICONS: Record<string, any> = {
  "Clothing & Apparel": Shirt,
  "Handicrafts": Gem,
  "Electronics": Laptop,
  "Motors": Car,
  "Fashion": Sparkles,
  "Collectibles and Art": Palette,
  "Sports": Dumbbell,
  "Health & Beauty": HeartPulse,
  "Industrial equipment": Wrench,
};

export default function StorefrontPage() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get('/catalog/products?limit=20');
        if (res.data.success) {
          setProducts(res.data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch products", err);
      } finally {
        setLoading(false);
      }
    };

    const fetchCategories = async () => {
      try {
        const res = await api.get('/categories');
        if (res.data.success) {
          setCategories(res.data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch categories", err);
      }
    };

    const fetchCartCount = async () => {
      if (!isAuthenticated || user?.role !== 'CUSTOMER') return;
      try {
        const res = await api.get('/cart');
        if (res.data.success) {
          const items = res.data.data.items || [];
          const count = items.reduce((acc: number, item: any) => acc + item.quantity, 0);
          setCartCount(count);
        }
      } catch (err) {}
    };

    fetchProducts();
    fetchCategories();
    fetchCartCount();
  }, [isAuthenticated, user?.role]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/search');
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-900 w-full overflow-x-hidden">
      {/* Top Utility Nav */}
      <div className="border-b border-gray-200 text-xs bg-gray-50/70">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-between items-center py-1 sm:h-8 sm:py-0 gap-2">
          <div className="flex items-center space-x-3 sm:space-x-4 text-[11px] sm:text-xs">
            {isAuthenticated ? (
              <span className="truncate max-w-[150px] sm:max-w-none">
                Hi, <b>{user?.firstName}</b>!
              </span>
            ) : (
              <span>
                Hi! <Link href="/login" className="text-green-800 font-semibold hover:underline">Sign in</Link> or <Link href="/register" className="text-green-800 font-semibold hover:underline">register</Link>
              </span>
            )}
            <a href="#featured-deals" className="hover:underline hidden sm:inline text-gray-600">Daily Deals</a>
            <Link href="/info?tab=guarantee" className="hover:underline hidden md:inline text-gray-600">Money Back Guarantee</Link>
            <Link href="/info?tab=contact" className="hover:underline hidden lg:inline text-gray-600">Help & Support</Link>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4 text-[11px] sm:text-xs">
            <Link href="/seller" className="hover:underline font-semibold text-green-900 hidden xs:inline">Sell on ZAARVE</Link>
            <Link href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'} className="hover:underline text-gray-700">
              My Account
            </Link>
            <Link href="/cart" className="flex items-center hover:underline relative text-gray-700">
              <ShoppingCart className="h-4 w-4 mr-1" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-green-800 text-white text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50 py-2.5 sm:py-3 md:py-4 shadow-2xs">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-2.5 sm:gap-3 md:gap-6">
          {/* Logo & Mobile Nav */}
          <div className="w-full md:w-auto flex items-center justify-between">
            <Link href="/" className="text-2xl md:text-3xl font-black tracking-tighter text-green-800 shrink-0">
              ZAARVE.
            </Link>
            
            <div className="flex items-center gap-3 md:hidden">
              <Link href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'} className="p-1.5 text-gray-700 hover:text-green-800">
                <User className="h-5 w-5" />
              </Link>
              <Link href="/cart" className="p-1.5 flex items-center text-gray-700 hover:text-green-800 relative">
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                  <span className="absolute 0 -top-0.5 -right-0.5 bg-green-800 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 w-full max-w-4xl flex items-center">
            <form onSubmit={handleSearch} className="flex w-full border-2 border-green-800 rounded-sm overflow-hidden shadow-xs">
              <div className="hidden sm:flex bg-white px-3 items-center">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-2 sm:py-2.5 px-3 text-sm md:text-base focus:outline-none"
                placeholder="Search products, brands, artisans, or categories..."
              />
              <button type="submit" className="bg-green-800 text-white px-4 sm:px-6 md:px-8 font-bold hover:bg-green-900 transition-colors text-xs sm:text-sm md:text-base flex items-center gap-1.5 shrink-0">
                <Search className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Category Nav Bar */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex space-x-6 py-2.5 text-xs font-semibold text-gray-700 overflow-x-auto whitespace-nowrap no-scrollbar">
          <Link href="/" className="hover:text-green-800 font-bold text-green-800">All</Link>
          {categories.length > 0 ? (
            categories.map((cat) => (
              <Link 
                key={cat.id} 
                href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`}
                className="hover:text-green-800 hover:underline transition-colors"
              >
                {cat.name}
              </Link>
            ))
          ) : (
            <>
              <Link href="/search?category=Clothing%20%26%20Apparel" className="hover:text-green-800">Clothing & Apparel</Link>
              <Link href="/search?category=Handicrafts" className="hover:text-green-800">Handicrafts</Link>
              <Link href="/search?category=Electronics" className="hover:text-green-800">Electronics</Link>
              <Link href="/search?category=Fashion" className="hover:text-green-800">Fashion</Link>
              <Link href="/search?category=Motors" className="hover:text-green-800">Motors</Link>
              <Link href="/search?category=Collectibles%20and%20Art" className="hover:text-green-800">Collectibles and Art</Link>
              <Link href="/search?category=Sports" className="hover:text-green-800">Sports</Link>
              <Link href="/search?category=Health%20%26%20Beauty" className="hover:text-green-800">Health & Beauty</Link>
              <Link href="/search?category=Industrial%20equipment" className="hover:text-green-800">Industrial equipment</Link>
            </>
          )}
        </div>
      </div>

      {/* Hero Banner */}
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6 w-full">
        <div className="bg-gradient-to-r from-green-950 via-green-900 to-green-800 text-white rounded-lg md:rounded-sm p-6 sm:p-10 md:p-12 flex flex-col md:flex-row items-center justify-between relative overflow-hidden shadow-sm">
          <div className="max-w-xl relative z-10 text-center md:text-left">
            <span className="inline-block bg-green-500/20 text-green-200 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 border border-green-500/30">
              Cross-Border Multi-Vendor Marketplace
            </span>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold mb-3 tracking-tight leading-tight">
              Direct from Independent Makers to Your Door
            </h1>
            <p className="text-sm sm:text-base md:text-lg mb-6 text-green-100 max-w-lg leading-relaxed">
              Explore authentic handcrafted textiles, electronics, leathercraft, and curated merchandise with automated escrow protection and global tracked delivery.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <a 
                href="#featured-deals" 
                className="bg-white text-green-900 px-6 py-3 text-sm font-bold rounded-full hover:bg-gray-100 transition-colors shadow-sm inline-flex items-center gap-1.5"
              >
                Explore Today&apos;s Deals <ArrowRight className="w-4 h-4" />
              </a>
              <Link 
                href="/search"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3 text-sm font-semibold rounded-full transition-colors"
              >
                Browse All Items
              </Link>
            </div>
          </div>

          <div className="hidden md:block relative z-10 pr-6">
            <div className="w-44 h-44 lg:w-56 lg:h-56 rounded-full bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xs">
              <ShoppingBag className="w-24 h-24 text-green-300 opacity-60" />
            </div>
          </div>
          <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-green-700/20 rounded-full blur-3xl pointer-events-none"></div>
        </div>
      </div>

      {/* Trust & Guarantees Strip */}
      <div className="border-y border-gray-100 bg-gray-50/70 py-4 my-2">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <div className="w-9 h-9 rounded-full bg-green-100 text-green-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Escrow Protected</p>
              <p className="text-[11px] text-gray-500">Funds released on delivery</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Global Tracked Transit</p>
              <p className="text-[11px] text-gray-500">Live milestones to US & worldwide</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Verified Merchants</p>
              <p className="text-[11px] text-gray-500">Strict KYC identity review</p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">14-Day Return Window</p>
              <p className="text-[11px] text-gray-500">Automated dispute arbitration</p>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Category Exploration Grid */}
      <section className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-gray-900">Explore by Category</h2>
            <p className="text-xs text-gray-500">Find items curated by direct merchant specialty</p>
          </div>
          <Link href="/search" className="text-xs font-bold text-green-800 hover:underline flex items-center gap-1">
            See all categories &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {categories.slice(0, 6).map((cat) => {
            const IconComponent = CATEGORY_ICONS[cat.name] || Tag;
            return (
              <Link
                key={cat.id}
                href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`}
                className="group p-4 bg-white border border-gray-200 rounded-sm hover:border-green-800 hover:shadow-xs transition-all flex flex-col items-center text-center"
              >
                <div className="w-12 h-12 rounded-full bg-green-50 text-green-800 flex items-center justify-center mb-2.5 group-hover:bg-green-800 group-hover:text-white transition-colors">
                  <IconComponent className="w-6 h-6" />
                </div>
                <h3 className="text-xs font-bold text-gray-900 group-hover:text-green-800 line-clamp-1">
                  {cat.name}
                </h3>
                <span className="text-[10px] text-gray-400 mt-0.5">Explore &rarr;</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products & Deals */}
      <main id="featured-deals" className="flex-1 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full scroll-mt-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-[11px] font-bold text-green-800 uppercase tracking-wider">Live Catalog</span>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Today&apos;s Featured Marketplace Items</h2>
          </div>
          <Link href="/search?sortBy=newest" className="text-xs font-bold text-green-800 hover:underline">
            View full catalog &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="animate-pulse flex flex-col gap-2 bg-white p-3 border border-gray-100 rounded-sm">
                <div className="bg-gray-200 aspect-square w-full rounded-sm"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mt-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6">
            {products.map((product) => {
              const imageSrc = product.images?.[0]
                ? (product.images[0].startsWith('http') 
                    ? product.images[0] 
                    : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`)
                : null;

              return (
                <Link 
                  href={`/product/${product.id}`} 
                  key={product.id} 
                  className="group flex flex-col bg-white border border-gray-100 rounded-sm overflow-hidden hover:border-gray-300 hover:shadow-xs transition-all p-3"
                >
                  <div className="relative aspect-square bg-gray-50 border border-gray-100 mb-3 rounded-sm flex items-center justify-center overflow-hidden p-2">
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={product.title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60";
                        }}
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <ShoppingBag className="w-12 h-12 text-gray-300" />
                    )}

                    {product.stock <= 5 && product.stock > 0 && (
                      <span className="absolute top-2 left-2 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                        Only {product.stock} left
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col flex-1">
                    {product.category?.name && (
                      <span className="text-[10px] uppercase font-semibold text-gray-400 mb-0.5 truncate">
                        {product.category.name}
                      </span>
                    )}
                    <h3 className="text-gray-900 font-semibold text-xs sm:text-sm leading-snug mb-1.5 group-hover:text-green-800 transition-colors line-clamp-2">
                      {product.title}
                    </h3>
                    
                    <div className="text-base font-extrabold text-gray-900 mb-1">
                      ${(product.priceCents / 100).toFixed(2)}
                    </div>
                    
                    <div className="text-[11px] text-green-700 font-medium mb-1">
                      Free Tracked Shipping
                    </div>

                    <div className="flex items-center gap-1 mt-auto text-[11px] text-gray-500 font-medium">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{product.seller?.store?.name || "Verified Merchant"}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-white border border-gray-200 rounded-sm">
            <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900">No products currently active</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Our sellers are uploading verified new inventory. Check back shortly or browse by department.
            </p>
          </div>
        )}
      </main>

      {/* Comprehensive Footer with Dedicated Policy Links */}
      <footer className="bg-gray-50 border-t border-gray-200 mt-auto py-12 text-xs">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            {/* Column 1: Buy */}
            <div>
              <h4 className="text-gray-900 font-bold text-xs uppercase tracking-wider mb-3">Buy on ZAARVE</h4>
              <ul className="space-y-2 text-gray-600">
                <li><Link href="/register" className="hover:text-green-800 hover:underline">Customer Registration</Link></li>
                <li><Link href="/info?tab=guarantee" className="hover:text-green-800 hover:underline font-medium text-green-900">ZAARVE Money Back Guarantee</Link></li>
                <li><Link href="/info?tab=overview" className="hover:text-green-800 hover:underline">Bidding & buying help</Link></li>
                <li><Link href="/search" className="hover:text-green-800 hover:underline">Browse All Categories</Link></li>
              </ul>
            </div>

            {/* Column 2: Sell */}
            <div>
              <h4 className="text-gray-900 font-bold text-xs uppercase tracking-wider mb-3">Sell on ZAARVE</h4>
              <ul className="space-y-2 text-gray-600">
                <li><Link href="/seller" className="hover:text-green-800 hover:underline">Seller Dashboard</Link></li>
                <li><Link href="/seller/kyc" className="hover:text-green-800 hover:underline">Merchant KYC Verification</Link></li>
                <li><Link href="/info?tab=selling" className="hover:text-green-800 hover:underline">Seller Policies & Fee Schedule</Link></li>
                <li><Link href="/seller/ledger" className="hover:text-green-800 hover:underline">Payouts & Escrow Ledger</Link></li>
              </ul>
            </div>

            {/* Column 3: Shipping & Resolution */}
            <div>
              <h4 className="text-gray-900 font-bold text-xs uppercase tracking-wider mb-3">Shipping & Trust</h4>
              <ul className="space-y-2 text-gray-600">
                <li><Link href="/info?tab=shipping" className="hover:text-green-800 hover:underline">Pakistan-to-US Shipping Times</Link></li>
                <li><Link href="/info?tab=resolution" className="hover:text-green-800 hover:underline">Resolution & Dispute Center</Link></li>
                <li><Link href="/info?tab=privacy" className="hover:text-green-800 hover:underline">Security & Privacy Safeguards</Link></li>
                <li><Link href="/info?tab=terms" className="hover:text-green-800 hover:underline">User Agreement & Platform Terms</Link></li>
              </ul>
            </div>

            {/* Column 4: Help & Contact */}
            <div>
              <h4 className="text-gray-900 font-bold text-xs uppercase tracking-wider mb-3">Customer Support</h4>
              <ul className="space-y-2 text-gray-600">
                <li><Link href="/info?tab=contact" className="hover:text-green-800 hover:underline font-semibold text-green-800">Contact Operations Desk</Link></li>
                <li><Link href="/info?tab=overview" className="hover:text-green-800 hover:underline">Frequently Asked Questions</Link></li>
                <li><span className="text-gray-400">Response time: &lt; 12 hours</span></li>
              </ul>
            </div>
          </div>

          {/* Legal / Bottom Strip */}
          <div className="pt-6 border-t border-gray-200 text-gray-500 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              &copy; {new Date().getFullYear()} ZAARVE Marketplace Inc. English Edition. All rights reserved.
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
              <Link href="/info?tab=terms" className="hover:underline">User Agreement</Link>
              <Link href="/info?tab=privacy" className="hover:underline">Privacy Policy</Link>
              <Link href="/info?tab=guarantee" className="hover:underline">Money Back Guarantee</Link>
              <Link href="/info?tab=terms" className="hover:underline">Payments Terms of Use</Link>
              <Link href="/info?tab=privacy" className="hover:underline">Data Protection</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
