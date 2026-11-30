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
  CheckCircle2,
  BadgeCheck,
  PackageCheck,
  Lock,
  RotateCcw,
  Award,
  Gem,
  Shirt,
  Laptop,
  Palette,
  Dumbbell,
  HeartPulse,
  Wrench,
  Car,
  Menu,
  X,
  Heart,
  Store,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Package,
  LogOut,
  ArrowUpRight,
  Check,
  Layers,
  HelpCircle,
  BookOpen,
  MapPin,
  Calendar,
  Compass,
  AlertCircle
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";

const CATEGORY_EDITORIAL_DATA: Record<string, { image: string; tagline: string }> = {
  "Clothing & Apparel": {
    image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=700&auto=format&fit=crop&q=80",
    tagline: "Artisanal Wear"
  },
  "Handicrafts": {
    image: "https://images.unsplash.com/photo-1590736969955-71cc94801759?w=700&auto=format&fit=crop&q=80",
    tagline: "Handmade Crafts"
  },
  "Electronics": {
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80",
    tagline: "Audio & Devices"
  },
  "Motors": {
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=700&auto=format&fit=crop&q=80",
    tagline: "Auto & Parts"
  },
  "Fashion": {
    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=700&auto=format&fit=crop&q=80",
    tagline: "Designer Style"
  },
  "Collectibles and Art": {
    image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=700&auto=format&fit=crop&q=80",
    tagline: "Art & Antiquities"
  },
  "Sports": {
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=700&auto=format&fit=crop&q=80",
    tagline: "Active & Fitness"
  },
  "Health & Beauty": {
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=700&auto=format&fit=crop&q=80",
    tagline: "Skincare & Care"
  },
  "Industrial equipment": {
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=700&auto=format&fit=crop&q=80",
    tagline: "Tools & Equipment"
  },
};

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

const HOW_IT_WORKS_STEPS = [
  {
    step: "STEP 01",
    title: "Browse & Select",
    subtitle: "Direct Independent Makers",
    icon: BadgeCheck,
    desc: "Discover authentic goods directly from verified independent artisans, workshops, and manufacturers worldwide.",
    details: ["Verified seller KYC profiles", "Real product specifications & variant options", "Transparent pricing with no hidden markups"]
  },
  {
    step: "STEP 02",
    title: "Escrow Checkout",
    subtitle: "Automated Payment Protection",
    icon: ShieldCheck,
    desc: "Your payment is held safely in escrow and is never released to the merchant until you receive and verify your order.",
    details: ["Encrypted checkout processing", "Multi-seller order separation", "Funds released only upon confirmed delivery"]
  },
  {
    step: "STEP 03",
    title: "Tracked Delivery",
    subtitle: "Milestones & 14-Day Guarantee",
    icon: PackageCheck,
    desc: "Track every step of the transit to your doorstep. Inspect your item with a full 14-day dispute resolution window.",
    details: ["Live courier milestone tracking", "14-day automated dispute arbitration", "Guaranteed refund if item does not match"]
  }
];

const MARKETPLACE_FAQS = [
  {
    q: "How does ZAARVE escrow protection keep my purchase safe?",
    a: "Every transaction on ZAARVE is backed by automated escrow protection. When you place an order, your payment is securely held in trust. The merchant only receives payout after you receive your delivery and confirm the items match the listing description."
  },
  {
    q: "How do I track my order delivery?",
    a: "Once a seller dispatches your parcel, they attach courier tracking details. You can view live tracking milestones in real time directly from your 'My Orders' dashboard."
  },
  {
    q: "How are sellers verified on the marketplace?",
    a: "Before a seller can publish products or receive payouts, they must complete strict Know-Your-Customer (KYC) verification, submitting official government identity and business documentation reviewed by marketplace administrators."
  },
  {
    q: "What is the return and dispute resolution policy?",
    a: "ZAARVE provides a 14-day formal dispute window from the date of confirmed delivery. If an item arrives damaged, missing components, or deviates materially from the approved listing, our resolution desk halts payout and secures your refund."
  },
  {
    q: "How can I open a store and sell on ZAARVE?",
    a: "Anyone with authentic products can click 'Sell on ZAARVE' to register as a seller, complete quick identity verification, and begin listing products across our global marketplace departments."
  }
];

export default function StorefrontPage() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const [cartCount, setCartCount] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileDrawerOpen]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get('/catalog/products?limit=50');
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

    const fetchUserWishlist = async () => {
      if (!isAuthenticated) return;
      try {
        const res = await api.get('/wishlist');
        if (res.data.success && Array.isArray(res.data.data)) {
          const ids = new Set<string>(res.data.data.map((item: any) => item.productId));
          setWishlist(ids);
        }
      } catch (err: any) {
        if (err.response?.status === 401) {
          logout();
        }
      }
    };

    fetchProducts();
    fetchCategories();
    fetchCartCount();
    fetchUserWishlist();
  }, [isAuthenticated, user?.role]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/search');
    }
  };

  const toggleWishlist = async (productId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`/login?redirect=/`);
      return;
    }

    const isCurrentlyWishlisted = wishlist.has(productId);

    // Optimistic UI update
    setWishlist(prev => {
      const next = new Set(prev);
      if (isCurrentlyWishlisted) next.delete(productId);
      else next.add(productId);
      return next;
    });

    try {
      if (isCurrentlyWishlisted) {
        await api.delete(`/wishlist/${productId}`);
      } else {
        await api.post('/wishlist/add', { productId });
      }
    } catch (err: any) {
      // Revert optimistic update on error
      setWishlist(prev => {
        const next = new Set(prev);
        if (isCurrentlyWishlisted) next.add(productId);
        else next.delete(productId);
        return next;
      });

      if (err.response?.status === 401) {
        logout();
        router.push('/login?redirect=/&expired=1');
      }
    }
  };

  const getProductImage = (product: any) => {
    const imageBase = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com';
    if (product.images && product.images.length > 0 && product.images[0]) {
      const img = product.images[0];
      if (img.startsWith('http://') || img.startsWith('https://')) return img;
      return `${imageBase}${img.startsWith('/') ? '' : '/'}${img}`;
    }
    return null;
  };

  // Group real products by category for dynamic departmental shelves
  const productsByCategory = categories.map(cat => ({
    category: cat,
    items: products.filter(p => p.categoryId === cat.id || p.category?.id === cat.id)
  })).filter(group => group.items.length > 0);

  // Extract distinct verified stores from active products
  const activeStores = Array.from(
    new Map(
      products
        .filter(p => p.seller?.store?.name)
        .map(p => [p.seller.store.name, {
          name: p.seller.store.name,
          logoUrl: p.seller.store.logoUrl,
          sellerId: p.seller.id,
          itemCount: products.filter(item => item.sellerId === p.sellerId).length
        }])
    ).values()
  );

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-900 w-full overflow-x-hidden">
      {/* Mobile Navigation Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div 
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[90] md:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Mobile Navigation Slide-over Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-[100] w-[85%] max-w-sm bg-white shadow-2xl transition-transform duration-300 ease-in-out md:hidden flex flex-col ${
          mobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Mobile Navigation"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-[#0e2d1d] text-white">
          <Link 
            href="/" 
            onClick={() => setMobileDrawerOpen(false)}
            className="text-2xl font-black tracking-tight text-white flex items-center gap-1.5"
          >
            <span>ZAARVE.</span>
          </Link>
          <button 
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="p-1.5 text-gray-300 hover:text-white rounded-sm hover:bg-white/10 transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* User Auth Card */}
          <div className="bg-[#f4f7f2] border border-[#d6e2d1] rounded-lg p-3.5">
            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#133825] text-white font-bold flex items-center justify-center shrink-0">
                    {user?.firstName?.[0] || "U"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold bg-[#dce8d6] text-[#133825] rounded-full uppercase">
                      {user?.role || "CUSTOMER"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#d6e2d1] text-xs font-semibold">
                  <Link
                    href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'}
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white rounded border border-[#c5d8bf] text-[#133825] hover:bg-[#eef3eb]"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>My Account</span>
                  </Link>
                  <Link
                    href="/profile/orders"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white rounded border border-[#c5d8bf] text-[#133825] hover:bg-[#eef3eb]"
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>My Orders</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-xs font-medium text-gray-700 mb-2.5">
                  Sign in for personalized shopping and order tracking
                </p>
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex-1 text-center py-2 px-3 bg-[#133825] text-white rounded font-bold text-xs hover:bg-[#0e2d1d] transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex-1 text-center py-2 px-3 bg-white text-[#133825] border border-[#133825] rounded font-bold text-xs hover:bg-gray-50 transition-colors"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Sell on ZAARVE Highlight */}
          <Link
            href="/seller"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex items-center justify-between p-3.5 bg-gradient-to-r from-[#0e2d1d] to-[#1a4a32] text-white rounded-lg shadow-xs hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center gap-2.5">
              <Store className="h-5 w-5 text-lime-400" />
              <div>
                <p className="text-xs font-bold">Sell on ZAARVE</p>
                <p className="text-[11px] text-gray-300">Open your store & reach buyers</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-lime-400" />
          </Link>

          {/* Quick Actions */}
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1">Quick Links</p>
            <Link
              href="/cart"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center justify-between py-2 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ShoppingCart className="h-4 w-4 text-[#133825]" />
                <span>My Cart</span>
              </div>
              {cartCount > 0 && (
                <span className="bg-[#133825] text-white text-xs px-2 py-0.5 rounded-full font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5 py-2 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <Heart className="h-4 w-4 text-[#133825]" />
              <span>Saved Wishlist</span>
            </Link>
            <Link
              href="/info?tab=guarantee"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5 py-2 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <ShieldCheck className="h-4 w-4 text-[#133825]" />
              <span>Money Back Guarantee</span>
            </Link>
            <Link
              href="/info?tab=shipping"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5 py-2 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <Truck className="h-4 w-4 text-[#133825]" />
              <span>Shipping & Delivery</span>
            </Link>
            <Link
              href="/info?tab=contact"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5 py-2 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[#133825]" />
              <span>Help & Support</span>
            </Link>
          </div>

          {/* Real Categories Section */}
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1">Shop by Department</p>
            <div className="space-y-0.5">
              <Link
                href="/search"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center justify-between py-2 px-2.5 text-xs font-bold text-[#133825] hover:bg-green-50 rounded-sm transition-colors"
              >
                <span>All Departments</span>
                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
              </Link>
              {categories.map((cat) => {
                const IconComponent = CATEGORY_ICONS[cat.name] || Tag;
                const count = products.filter(p => p.categoryId === cat.id || p.category?.id === cat.id).length;
                return (
                  <Link
                    key={cat.id}
                    href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`}
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center justify-between py-2 px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <IconComponent className="h-3.5 w-3.5 text-[#133825] shrink-0" />
                      <span className="truncate">{cat.name}</span>
                    </div>
                    {count > 0 && <span className="text-[10px] text-gray-400">{count} items</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        {isAuthenticated && (
          <div className="p-4 border-t border-gray-100 bg-gray-50">
            <button
              type="button"
              onClick={() => {
                logout();
                setMobileDrawerOpen(false);
                router.push('/login');
              }}
              className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-bold text-red-600 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </aside>

      {/* Top Utility Nav */}
      <div className="border-b border-gray-200 text-xs bg-[#fbfbfa]">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-between items-center py-1 sm:h-8 sm:py-0 gap-2">
          <div className="flex items-center space-x-3 sm:space-x-4 text-[11px] sm:text-xs text-gray-600">
            {isAuthenticated ? (
              <span className="truncate max-w-[150px] sm:max-w-none text-gray-900">
                Hi, <b>{user?.firstName}</b>!
              </span>
            ) : (
              <span>
                Hi! <Link href="/login" className="text-[#133825] font-semibold hover:underline">Sign in</Link> or <Link href="/register" className="text-[#133825] font-semibold hover:underline">register</Link>
              </span>
            )}
            <a href="#marketplace-catalog" className="hover:underline hidden sm:inline">Featured Catalog</a>
            <a href="#how-it-works" className="hover:underline hidden md:inline">How It Works</a>
            <a href="#buyer-faqs" className="hover:underline hidden md:inline">Buyer FAQs</a>
            <Link href="/info?tab=contact" className="hover:underline hidden lg:inline">Help & Support</Link>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4 text-[11px] sm:text-xs">
            <Link href="/seller" className="hover:underline font-semibold text-[#133825] hidden xs:inline">Sell on ZAARVE</Link>
            <Link href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'} className="hover:underline text-gray-700">
              My Account
            </Link>
            <Link href="/wishlist" className="hover:underline text-gray-700 flex items-center">
              <Heart className="h-3.5 w-3.5 mr-1" />
              <span className="hidden sm:inline">Wishlist</span>
              {wishlist.size > 0 && <span className="ml-1 text-[10px] font-bold text-[#133825]">({wishlist.size})</span>}
            </Link>
            <Link href="/cart" className="flex items-center hover:underline relative text-gray-700">
              <ShoppingCart className="h-4 w-4 mr-1" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#133825] text-white text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-30 py-3 sm:py-3.5 shadow-2xs">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-2.5 sm:gap-3 md:gap-6">
          {/* Logo & Mobile Nav */}
          <div className="w-full md:w-auto flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="md:hidden p-1.5 -ml-1 text-gray-700 hover:text-[#133825] hover:bg-gray-100 rounded-sm focus:outline-none transition-colors"
                aria-label="Open navigation menu"
              >
                <Menu className="h-6 w-6" />
              </button>
              <Link href="/" className="text-2xl md:text-3xl font-black tracking-tighter text-[#133825] shrink-0">
                ZAARVE.
              </Link>
            </div>
            
            <div className="flex items-center gap-3 md:hidden">
              <Link href="/wishlist" className="p-1.5 text-gray-700 hover:text-[#133825]">
                <Heart className="h-5 w-5" />
              </Link>
              <Link href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'} className="p-1.5 text-gray-700 hover:text-[#133825]">
                <User className="h-5 w-5" />
              </Link>
              <Link href="/cart" className="p-1.5 flex items-center text-gray-700 hover:text-[#133825] relative">
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                  <span className="absolute 0 -top-0.5 -right-0.5 bg-[#133825] text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 w-full max-w-4xl flex items-center">
            <form onSubmit={handleSearch} className="flex w-full border-2 border-[#133825] rounded-full overflow-hidden shadow-xs bg-white">
              <div className="hidden sm:flex bg-white pl-4 items-center">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-2.5 px-3.5 text-sm md:text-base focus:outline-none bg-transparent"
                placeholder="Search products, brands, artisans, or categories across all stores..."
              />
              <button type="submit" className="bg-[#133825] text-white px-5 sm:px-8 font-bold hover:bg-[#0e2d1d] transition-colors text-xs sm:text-sm md:text-base flex items-center gap-1.5 shrink-0 rounded-r-full">
                <Search className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Dynamic Category Navigation Bar */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex space-x-6 py-2.5 text-xs font-semibold text-gray-700 overflow-x-auto whitespace-nowrap no-scrollbar">
          <Link href="/search" className="hover:text-[#133825] font-bold text-[#133825]">All Departments</Link>
          {categories.map((cat) => (
            <Link 
              key={cat.id} 
              href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`}
              className="hover:text-[#133825] hover:underline transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* ── 1. Dynamic Marketplace Hero Banner ── */}
      <section className="relative w-full bg-[#0a1e13] text-white overflow-hidden" aria-label="Marketplace Banner">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a1e13] via-[#0e2d1d] to-[#143b27]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(132,204,22,0.18),transparent_55%)]"></div>
          <div 
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle, #84cc16 1px, transparent 1px)",
              backgroundSize: "28px 28px"
            }}
          ></div>
        </div>

        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-8">
            {/* Left: Text */}
            <div className="flex-1 max-w-2xl">
              <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-lime-400 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse"></span>
                ZAARVE · INDEPENDENT MULTI-VENDOR MARKETPLACE
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight uppercase leading-[0.98] mb-5">
                <span>DISCOVER INDEPENDENT MAKERS.</span><br />
                <span className="text-lime-400">DIRECT TO YOUR DOOR.</span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-gray-200 mb-8 leading-relaxed font-light max-w-xl">
                Shop authentic goods from verified merchants with multi-seller order splitting, automated escrow protection, and global tracked shipping.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#marketplace-catalog"
                  className="bg-lime-400 hover:bg-lime-300 text-[#0a1e13] px-8 py-3.5 text-sm font-extrabold rounded-full transition-all shadow-lg hover:shadow-lime-400/20 inline-flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Browse Catalog
                </a>
                <Link
                  href="/seller"
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-8 py-3.5 text-sm font-bold rounded-full transition-colors backdrop-blur-xs inline-flex items-center gap-1.5"
                >
                  Sell on ZAARVE <ArrowUpRight className="w-4 h-4 text-lime-400" />
                </Link>
              </div>
            </div>

            {/* Right: Floating Natural-Merged Pakistani Handicraft Image */}
            <div className="hidden lg:flex flex-1 items-center justify-center relative min-h-[460px]">
              {/* Soft ambient green glow */}
              <div className="absolute w-96 h-96 rounded-full bg-lime-400/15 blur-3xl pointer-events-none"></div>

              {/* Floating Wrapper with Up/Down Animation */}
              <div className="animate-float relative w-full max-w-xl flex items-center justify-center">
                {/* Seamlessly blended image container — feathered edges with no hard borders */}
                <div 
                  className="relative w-full h-[380px] xl:h-[440px] overflow-hidden flex items-center justify-center"
                  style={{
                    maskImage: "radial-gradient(ellipse at center, rgba(0,0,0,1) 40%, rgba(0,0,0,0.6) 65%, rgba(0,0,0,0) 88%)",
                    WebkitMaskImage: "radial-gradient(ellipse at center, rgba(0,0,0,1) 40%, rgba(0,0,0,0.6) 65%, rgba(0,0,0,0) 88%)",
                  }}
                >
                  <img
                    src="/handicrafts-hero.jpg"
                    alt="Authentic Pakistani Handcrafted Pottery and Artisan Goods"
                    className="w-full h-full object-cover scale-105"
                  />
                  {/* Subtle edge blend overlay to match background colors */}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0a1e13]/60 via-transparent to-[#143b27]/60 pointer-events-none"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a1e13] via-transparent to-[#0a1e13]/50 pointer-events-none"></div>
                </div>

                {/* Badges placed naturally over the scene */}
                <div className="absolute top-6 left-6 z-10 bg-black/60 backdrop-blur-md border border-lime-400/40 text-lime-400 text-xs font-bold px-3.5 py-1.5 rounded-full flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse"></span>
                  Handcrafted in Pakistan
                </div>

                <div className="absolute -bottom-2 right-8 z-10 bg-lime-400 text-[#0a1e13] text-xs font-black px-4 py-2 rounded-full shadow-xl shadow-lime-400/20 animate-float-slow">
                  🏺 Authentic Artisan Crafts
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Real Marketplace Live Stats Strip */}
        <div className="relative z-10 border-t border-white/10 bg-black/40 backdrop-blur-md py-4">
          <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-medium text-gray-300">
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-lime-400 shrink-0" />
              <span>{products.length}+ Live Verified Listings</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-lime-400 shrink-0" />
              <span>{categories.length} Active Departments</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>100% Escrow Protection</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>Tracked Delivery Worldwide</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Verified Buyer & Seller Protection Ribbon ── */}
      <section className="bg-white border-b border-gray-200 py-6" aria-label="Buyer Protection Guarantees">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#fbfbfa] border border-gray-100 hover:border-gray-300 transition-colors shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1">
                  100% Escrow Safe
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100 shrink-0" />
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">Payment held until delivery inspected</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#fbfbfa] border border-gray-100 hover:border-gray-300 transition-colors shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
                <BadgeCheck className="w-5 h-5 text-blue-600 fill-blue-100" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1">
                  KYC Verified Sellers
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">Government ID & merchant registration vetted</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#fbfbfa] border border-gray-100 hover:border-gray-300 transition-colors shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-100">
                <PackageCheck className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1">
                  Tracked Milestones
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">Real-time courier checkpoints to doorstep</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#fbfbfa] border border-gray-100 hover:border-gray-300 transition-colors shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
                <RotateCcw className="w-5 h-5 text-amber-600" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1">
                  14-Day Guarantee
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">Hassle-free dispute arbitration & refunds</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Real Categories Showcase (From Database) ── */}
      <section className="py-14 sm:py-20 bg-[#f9f7f1] border-b border-gray-200" aria-labelledby="departments-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-10 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-1.5">
                SHOP BY DEPARTMENT
              </p>
              <h2 id="departments-title" className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Explore categories.<br />
                <em className="font-serif italic font-normal text-[#133825]">Curated by maker specialty.</em>
              </h2>
            </div>
            <div className="md:text-right">
              <Link 
                href="/search" 
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133825] hover:underline"
              >
                All departments <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Dynamic Category Showcase Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
            {categories.map((cat) => {
              const editorial = CATEGORY_EDITORIAL_DATA[cat.name] || {
                image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80",
                tagline: "Verified Goods"
              };

              const count = products.filter(p => p.categoryId === cat.id || p.category?.id === cat.id).length;
              const coverImage = editorial.image;

              return (
                <Link
                  key={cat.id}
                  href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl bg-gray-900 border border-gray-200/90 shadow-xs hover:shadow-2xl hover:border-[#133825] transition-all duration-500 ease-out"
                >
                  {/* Visual Stage */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-950">
                    <img
                      src={coverImage}
                      alt={cat.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80";
                      }}
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110 filter brightness-[0.88] group-hover:brightness-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/5 transition-opacity group-hover:opacity-95" />

                    {/* Active inventory pill: ONLY when items exist */}
                    {count > 0 && (
                      <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white border border-white/20 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                    )}

                    {/* Bottom Content Overlay */}
                    <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-4 flex flex-col justify-end text-white">
                      <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-lime-400 mb-0.5 drop-shadow-xs">
                        {editorial.tagline}
                      </p>
                      <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight leading-snug line-clamp-1 group-hover:text-lime-300 transition-colors drop-shadow-sm">
                        {cat.name}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-gray-200 group-hover:text-white transition-colors">
                        <span>Explore Collection</span>
                        <ArrowRight className="w-3.5 h-3.5 text-lime-400 transition-transform duration-300 group-hover:translate-x-1" />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3. Real Live Products Catalog (From Database) ── */}
      <main id="marketplace-catalog" className="py-14 sm:py-20 bg-[#f4f7f2] border-b border-gray-200 scroll-mt-14" aria-labelledby="featured-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-10 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-1.5">
                LIVE MARKETPLACE CATALOG
              </p>
              <h2 id="featured-title" className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Featured products.<br />
                <em className="font-serif italic font-normal text-[#133825]">Fresh from verified sellers.</em>
              </h2>
            </div>
            <div className="md:text-right">
              <Link 
                href="/search?sortBy=newest" 
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133825] hover:underline"
              >
                View full catalog ({products.length} items) <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Product Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="animate-pulse bg-white p-4 rounded-xl border border-gray-200 flex flex-col gap-3">
                  <div className="bg-gray-200 aspect-square rounded-lg"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-5 bg-gray-200 rounded w-1/3 mt-2"></div>
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {products.map((product) => {
                const imageSrc = getProductImage(product);
                const isWishlisted = wishlist.has(product.id);
                const IconComponent = CATEGORY_ICONS[product.category?.name] || ShoppingBag;

                return (
                  <div 
                    key={product.id}
                    className="group bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col"
                  >
                    {/* Top Image Box */}
                    <div className="relative aspect-square bg-[#fbfbfa] flex items-center justify-center overflow-hidden p-3 border-b border-gray-100">
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt={product.title}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60";
                          }}
                          className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-gray-300">
                          <IconComponent className="w-12 h-12 text-gray-300 mb-1.5" />
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
                            <BadgeCheck className="w-3 h-3 text-emerald-600 fill-emerald-100" />
                            Verified Listing
                          </span>
                        </div>
                      )}
                      
                      {/* Wishlist Heart Button */}
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(product.id, e)}
                        className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          isWishlisted ? "bg-red-50 text-red-600" : "bg-white/90 text-gray-500 hover:text-red-500"
                        } shadow-xs backdrop-blur-xs`}
                        aria-label="Save to wishlist"
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted ? "fill-red-600" : ""}`} />
                      </button>

                      {product.stock <= 5 && product.stock > 0 && (
                        <span className="absolute bottom-2.5 left-2.5 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Only {product.stock} left
                        </span>
                      )}

                      {product.condition && product.condition !== "NEW" && (
                        <span className="absolute top-2.5 left-2.5 bg-gray-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                          {product.condition.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {product.category?.name && (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 truncate">
                            {product.category.name}
                          </div>
                        )}
                        <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-[#133825] transition-colors line-clamp-2 mb-1">
                          {product.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-600 line-clamp-1 mb-2">
                          <Store className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{product.seller?.store?.name || (product.brand ? `Brand: ${product.brand}` : "Independent Artisan")}</span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                            <BadgeCheck className="w-3 h-3 text-emerald-600 fill-emerald-100" />
                            Verified
                          </span>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <p className="text-base sm:text-lg font-black text-[#133825]">
                            ${(product.priceCents / 100).toFixed(2)}
                          </p>
                          {product.originalPriceCents && product.originalPriceCents > product.priceCents && (
                            <p className="text-[10px] text-gray-400 line-through">
                              ${(product.originalPriceCents / 100).toFixed(2)}
                            </p>
                          )}
                        </div>
                        <Link
                          href={`/product/${product.id}`}
                          className="px-3 py-1.5 bg-[#edf2e9] hover:bg-[#133825] hover:text-white text-[#133825] font-bold text-xs rounded-full transition-all flex items-center gap-1"
                        >
                          View <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
              <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-900">No Listings Uploaded Yet</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Be the first seller to upload products or check back as verified merchants publish new inventory.
              </p>
              <Link
                href="/seller/products/new"
                className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#133825] text-white text-xs font-bold rounded-full hover:bg-[#0e2d1d] transition-colors"
              >
                Upload a Product &rarr;
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* ── 4. Dynamic Department Shelves (Real Products By Category) ── */}
      {productsByCategory.map(({ category, items }) => (
        <section key={category.id} className="py-12 sm:py-16 bg-white border-b border-gray-200">
          <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#133825] bg-[#edf2e9] px-2 py-0.5 rounded">
                  Department Shelf
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  Trending in {category.name}
                </h2>
              </div>
              <Link
                href={`/search?categoryId=${category.id}&category=${encodeURIComponent(category.name)}`}
                className="text-xs font-bold text-[#133825] hover:underline flex items-center gap-1"
              >
                See all {items.length} {category.name} &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {items.slice(0, 4).map((product) => {
                const imageSrc = getProductImage(product);
                return (
                  <Link
                    key={product.id}
                    href={`/product/${product.id}`}
                    className="group flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-[#133825] hover:shadow-xs transition-all p-3"
                  >
                    <div className="relative aspect-square bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden mb-2 p-2">
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt={product.title}
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <ShoppingBag className="w-8 h-8 text-gray-300" />
                      )}
                    </div>
                    <h3 className="text-xs font-bold text-gray-900 group-hover:text-[#133825] line-clamp-1 mb-1">
                      {product.title}
                    </h3>
                    <p className="text-sm font-extrabold text-[#133825]">
                      ${(product.priceCents / 100).toFixed(2)}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      {/* ── 5. Active Verified Stores Spotlight (From Database) ── */}
      {activeStores.length > 0 && (
        <section className="py-12 sm:py-16 bg-[#f9f7f1] border-b border-gray-200">
          <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-1">
                  VERIFIED STORES
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Shop from Independent Storefronts
                </h2>
              </div>
              <Link href="/seller" className="text-xs font-bold text-[#133825] hover:underline">
                Open a Store &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {activeStores.map((store) => (
                <div
                  key={store.name}
                  className="bg-white p-5 rounded-xl border border-gray-200 flex items-center gap-4 shadow-xs hover:border-[#133825] transition-all"
                >
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full bg-[#133825] text-white flex items-center justify-center font-bold text-base shadow-xs">
                      {store.name[0]}
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-xs">
                      <BadgeCheck className="w-4 h-4 text-emerald-600 fill-emerald-100" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-gray-900 truncate">{store.name}</h3>
                      <span title="Verified Merchant">
                        <BadgeCheck className="w-4 h-4 text-emerald-600 fill-emerald-100 shrink-0" />
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{store.itemCount} published {store.itemCount === 1 ? 'item' : 'items'}</p>
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full font-bold">
                      <BadgeCheck className="w-3 h-3 text-emerald-600 fill-emerald-100" />
                      KYC Verified Merchant
                    </span>
                  </div>
                  <Link
                    href={`/search`}
                    className="p-2 text-gray-400 hover:text-[#133825] transition-colors"
                    aria-label={`View ${store.name}`}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 6. How ZAARVE Works (The Real Multi-Vendor Protocol) ── */}
      <section id="how-it-works" className="py-16 sm:py-24 bg-[#0e2d1d] text-white relative overflow-hidden scroll-mt-14" aria-labelledby="process-title">
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, #84cc16 1px, transparent 1px)",
            backgroundSize: "32px 32px"
          }}
        ></div>

        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 sm:mb-16 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lime-400 mb-2">
                BUYER & SELLER PROTECTION
              </p>
              <h2 id="process-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
                How ZAARVE works.<br />
                <em className="font-serif italic font-normal text-lime-400">Trust built on escrow.</em>
              </h2>
            </div>
            <div className="md:text-right max-w-md">
              <p className="text-xs sm:text-sm text-gray-300">
                A modern cross-border marketplace built on verified merchant identity and escrow-backed delivery peace of mind.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const StepIcon = step.icon || ShieldCheck;
              return (
                <div
                  key={step.step}
                  className="bg-white/5 border border-white/10 rounded-xl p-6 sm:p-8 backdrop-blur-xs flex flex-col justify-between hover:bg-white/10 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="text-xs font-black tracking-widest text-lime-400">
                        {step.step}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-lime-400/10 border border-lime-400/25 flex items-center justify-center text-lime-400 shadow-xs">
                        <StepIcon className="w-5 h-5 text-lime-400" />
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1">
                      {step.title}
                    </h3>
                    <p className="text-xs font-medium text-gray-400 mb-4">
                      {step.subtitle}
                    </p>

                    <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-6 font-light">
                      {step.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-2.5">
                    {step.details.map((detail, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-xs text-gray-300">
                        <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
                        <span>{detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 7. Real Marketplace FAQs ── */}
      <section id="buyer-faqs" className="py-16 sm:py-24 bg-[#fbfbfa] border-b border-gray-200 scroll-mt-14" aria-labelledby="faq-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                  MARKETPLACE FAQs
                </p>
                <h2 id="faq-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight mb-4">
                  Good questions.<br />
                  <em className="font-serif italic font-normal text-[#133825]">Clear answers.</em>
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6">
                  Learn how multi-seller checkout, escrow fund release, and 14-day dispute guarantees operate.
                </p>
                <div className="w-12 h-1 bg-[#133825] mb-6"></div>
                <Link
                  href="/info?tab=overview"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#133825] hover:underline"
                >
                  View full policy center <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {MARKETPLACE_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-gray-900 hover:text-[#133825] transition-colors"
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-gray-400">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{faq.q}</span>
                      </div>
                      <span className={`w-7 h-7 rounded-full bg-[#edf2e9] text-[#133825] flex items-center justify-center text-xs shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-0 text-xs sm:text-sm text-gray-600 leading-relaxed border-t border-gray-100">
                        <div className="pt-3">
                          {faq.a}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 8. Merchant CTA Banner ── */}
      <section className="bg-gradient-to-r from-[#0a1e13] via-[#0e2d1d] to-[#143b27] text-white py-14 sm:py-20 relative overflow-hidden">
        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight mb-2">
              SELL ON ZAARVE. <span className="text-lime-400">REACH BUYERS WORLDWIDE.</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 max-w-xl font-light">
              Join verified independent makers. Set your own prices, manage inventory, and enjoy automated escrow payouts directly to your bank account.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href="/seller"
              className="px-7 py-3.5 bg-lime-400 hover:bg-lime-300 text-[#0a1e13] font-extrabold text-xs sm:text-sm rounded-full transition-colors shadow-md inline-flex items-center gap-1.5"
            >
              Open Your Store Today <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              href="/info?tab=selling"
              className="px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-full transition-colors"
            >
              Seller Fee Schedule & Policy
            </Link>
          </div>
        </div>
      </section>

      {/* ── 9. Comprehensive Architectural Footer ── */}
      <footer className="bg-[#0b1a12] text-gray-300 text-xs border-t border-white/10 pt-16 pb-12">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            {/* Column 1: Support */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Support & Trust
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                <li><a href="#buyer-faqs" className="hover:text-lime-400 transition-colors">Buyer FAQs</a></li>
                <li><a href="#how-it-works" className="hover:text-lime-400 transition-colors">How Escrow Works</a></li>
                <li><Link href="/info?tab=guarantee" className="hover:text-lime-400 transition-colors text-white font-medium">Money Back Guarantee</Link></li>
                <li><Link href="/info?tab=shipping" className="hover:text-lime-400 transition-colors">Shipping & Delivery Times</Link></li>
                <li><Link href="/info?tab=contact" className="hover:text-lime-400 transition-colors">Contact Support Desk</Link></li>
              </ul>
            </div>

            {/* Column 2: Departments */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Departments
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                {categories.slice(0, 6).map(cat => (
                  <li key={cat.id}>
                    <Link href={`/search?categoryId=${cat.id}&category=${encodeURIComponent(cat.name)}`} className="hover:text-lime-400 transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Selling on ZAARVE */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Sell on ZAARVE
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                <li><Link href="/seller" className="hover:text-lime-400 transition-colors">Seller Portal Dashboard</Link></li>
                <li><Link href="/seller/kyc" className="hover:text-lime-400 transition-colors">Merchant KYC Verification</Link></li>
                <li><Link href="/seller/products/new" className="hover:text-lime-400 transition-colors">List a New Product</Link></li>
                <li><Link href="/seller/ledger" className="hover:text-lime-400 transition-colors">Payouts & Escrow Ledger</Link></li>
                <li><Link href="/info?tab=selling" className="hover:text-lime-400 transition-colors">Seller Policies & Fees</Link></li>
              </ul>
            </div>

            {/* Column 4: Brand & Mission */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                About ZAARVE
              </h4>
              <p className="text-gray-400 leading-relaxed font-light mb-4">
                ZAARVE is the multi-vendor marketplace connecting independent makers, artisans, and stores directly with customers under automated escrow protection.
              </p>
              <Link 
                href="/seller" 
                className="inline-flex items-center gap-1 text-lime-400 hover:underline font-bold"
              >
                Become a verified merchant &rarr;
              </Link>
            </div>
          </div>

          {/* Official Security & Verification Strip */}
          <div className="py-6 border-t border-white/10 my-8 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Security & Trust:</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300 font-medium text-[11px]">
                <Lock className="w-3.5 h-3.5 text-lime-400" />
                256-Bit SSL Encrypted
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300 font-medium text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-lime-400" />
                100% Escrow Safe
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300 font-medium text-[11px]">
                <BadgeCheck className="w-3.5 h-3.5 text-lime-400" />
                KYC Verified Sellers
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300 font-medium text-[11px]">
                <RotateCcw className="w-3.5 h-3.5 text-lime-400" />
                14-Day Buyer Guarantee
              </span>
            </div>
            <div className="flex items-center gap-2 text-gray-400 text-[11px]">
              <PackageCheck className="w-4 h-4 text-lime-400" />
              <span>Official Tracked Courier Milestone Transit</span>
            </div>
          </div>

          {/* Bottom Legal / Copyright Bar */}
          <div className="pt-8 border-t border-white/10 text-gray-500 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px]">
            <div>
              &copy; {new Date().getFullYear()} ZAARVE Marketplace Inc. All rights reserved.
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/info?tab=terms" className="hover:text-gray-300">User Agreement</Link>
              <Link href="/info?tab=privacy" className="hover:text-gray-300">Privacy Policy</Link>
              <Link href="/info?tab=guarantee" className="hover:text-gray-300">Escrow Guarantee</Link>
              <a href="#" className="hover:text-lime-400">Back to top &uarr;</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
