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
  Compass
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";

const CATEGORY_ICONS: Record<string, any> = {
  "Homes": Layers,
  "Cabins and Offices": Store,
  "Cabin and Home Kits": Package,
  "Camping": Compass,
  "Trailers": Car,
  "Garden Buildings": Wrench,
  "Outdoor Saunas": HeartPulse,
  "Clothing & Apparel": Shirt,
  "Handicrafts": Gem,
  "Electronics": Laptop,
  "Fashion": Sparkles,
  "Collectibles and Art": Palette,
  "Sports": Dumbbell,
  "Health & Beauty": HeartPulse,
  "Industrial equipment": Wrench,
};

const FEATURED_COLLECTIONS = [
  {
    id: "homes",
    title: "Homes",
    models: "24 models",
    tagline: "A place to call your own",
    image: "https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Homes"
  },
  {
    id: "cabins-and-offices",
    title: "Cabins and Offices",
    models: "9 models",
    tagline: "Room for a different routine",
    image: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Cabins%20and%20Offices"
  },
  {
    id: "cabin-and-home-kits",
    title: "Cabin and Home Kits",
    models: "42 models",
    tagline: "Build your next chapter",
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Cabin%20and%20Home%20Kits"
  },
  {
    id: "camping",
    title: "Camping & Glamping",
    models: "3 models",
    tagline: "Closer to the outdoors",
    image: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Camping"
  },
  {
    id: "trailers",
    title: "Trailers & Mobile Living",
    models: "10 models",
    tagline: "Possibilities on the move",
    image: "https://images.unsplash.com/photo-1527786356703-4b100091cd2c?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Trailers"
  },
  {
    id: "garden-buildings",
    title: "Garden Buildings",
    models: "20 models",
    tagline: "Make more of your outdoors",
    image: "https://images.unsplash.com/photo-1584738766473-61c083514bf4?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Garden%20Buildings"
  },
  {
    id: "outdoor-saunas",
    title: "Outdoor Saunas & Wellness",
    models: "8 models",
    tagline: "Warmth, ritual, recovery",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop&q=80",
    href: "/search?category=Outdoor%20Saunas"
  }
];

const DELIVERY_STEPS = [
  {
    step: "STEP 01",
    title: "Find your fit",
    subtitle: "Dimensions & Architectural Specs",
    desc: "Verify floorplans, ceiling heights, electrical specifications, and thermal insulation ratings engineered for your local climate.",
    details: ["Verified architectural spec sheets", "CAD & 3D layout inspection", "Customizable window & door orientation"]
  },
  {
    step: "STEP 02",
    title: "Plan the way in",
    subtitle: "Site Access & Delivery Route",
    desc: "Survey access roads, turning radiuses, overhead power line clearances, and level staging ground for flatbed or crane placement.",
    details: ["Road clearance survey checklist", "Flatbed & crane coordination", "Escrow protection until offloaded"]
  },
  {
    step: "STEP 03",
    title: "Prepare your place",
    subtitle: "Foundation & Utility Hookups",
    desc: "Set concrete piers, helical ground screws, or compacted gravel pad. Connect water, 50A electric hookup, and greywater system.",
    details: ["Recommended pier spacing guides", "Standard RV/Home utility compatibility", "Dedicated support hotline"]
  }
];

const BUYER_FAQS = [
  {
    q: "How does ZAARVE escrow protection keep my purchase safe?",
    a: "Every transaction on ZAARVE is backed by automated escrow protection. When you place an order, your funds are securely held in trust and are never released to the merchant until your delivery is inspected, confirmed, and verified against the product specifications."
  },
  {
    q: "Where can I find detailed specifications, floorplans, and photos?",
    a: "Each listing features high-resolution interior and exterior galleries, detailed square-footage diagrams, structural framing schematics, and materials manifests. You can also message verified sellers directly for video walkthroughs."
  },
  {
    q: "How are delivery schedules and freight transport handled?",
    a: "Delivery is coordinated with specialized heavy-freight logistics partners. Once your order is confirmed, the seller shares live milestone tracking and schedules an arrival window. Drivers coordinate directly with you for final driveway delivery."
  },
  {
    q: "Can models be customized with off-grid solar or special finishes?",
    a: "Yes! Many sellers offer selectable variant configurations including off-grid solar packages, composite decking, luxury interior panelling, and bespoke window placements. Check the listing variant options or message the seller before ordering."
  },
  {
    q: "What is the return and dispute resolution policy?",
    a: "ZAARVE provides a 14-day formal dispute window. If an item arrives damaged, materially incomplete, or deviates from the approved listing specification, our resolution desk halts payout, issues a freight inspection, and secures your full refund."
  }
];

const JOURNAL_STORIES = [
  {
    topic: "Small-Space Living",
    readTime: "3 min read",
    title: "The art of intentional living in 400 square feet",
    excerpt: "How modern compact layouts and clever built-ins create an open, tranquil atmosphere without compromising everyday comfort.",
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80",
    href: "/info?tab=overview"
  },
  {
    topic: "Site Preparation",
    readTime: "5 min read",
    title: "Concrete piers vs. ground screws: Choosing your foundation",
    excerpt: "A practical guide to evaluating soil conditions, slopes, frost lines, and municipal permit requirements before your model arrives.",
    image: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80",
    href: "/info?tab=shipping"
  },
  {
    topic: "Architectural Design",
    readTime: "4 min read",
    title: "Passive solar and Scandinavian timber in prefab cabins",
    excerpt: "Exploring natural thermal efficiency, sustainable cedar siding, and minimalist aesthetic principles designed to withstand all four seasons.",
    image: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=80",
    href: "/info?tab=guarantee"
  }
];

const CUSTOMER_REVIEWS = [
  {
    author: "Elena Rostova",
    location: "Bozeman, MT",
    model: "Prefab Cabin - 200 Sq Ft",
    rating: 5,
    text: "The delivery team coordinated the drop-off flawlessly onto our gravel pad. Construction tolerances and double-glazed windows are exceptional. Kept warm all winter.",
    date: "Verified Delivery · October 2026"
  },
  {
    author: "Marcus Vance",
    location: "Bend, OR",
    model: "Sauna Kit - Novus Lux",
    rating: 5,
    text: "Escrow gave us complete peace of mind with a high-value purchase. The timber fragrance and craftsmanship are true Scandinavian quality.",
    date: "Verified Delivery · November 2026"
  },
  {
    author: "Claire & David Chen",
    location: "Asheville, NC",
    model: "Tiny Home - TSE-211",
    rating: 5,
    text: "Everything arrived exactly as detailed on the CAD spec sheet. The seller was responsive through every milestone of the cross-country transport.",
    date: "Verified Delivery · September 2026"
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
  const [collectionScrollIndex, setCollectionScrollIndex] = useState(0);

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
        const res = await api.get('/catalog/products?limit=24');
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
      router.push('/login?redirect=/');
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

  const scrollCollections = (direction: 'left' | 'right') => {
    const el = document.getElementById("collections-scroll-container");
    if (el) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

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

          {/* Featured Collections Section */}
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1">Shop Collections</p>
            <div className="space-y-0.5">
              <Link
                href="/search"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center justify-between py-2 px-2.5 text-xs font-bold text-[#133825] hover:bg-green-50 rounded-sm transition-colors"
              >
                <span>All Collections</span>
                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
              </Link>
              {FEATURED_COLLECTIONS.map((col) => (
                <Link
                  key={col.id}
                  href={col.href}
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center justify-between py-2 px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-sm transition-colors"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="truncate">{col.title}</span>
                  </div>
                  <span className="text-[10px] text-gray-400">{col.models}</span>
                </Link>
              ))}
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
            <a href="#collections" className="hover:underline hidden sm:inline">Collections</a>
            <a href="#process" className="hover:underline hidden md:inline">Delivery Planning</a>
            <a href="#questions" className="hover:underline hidden md:inline">Buyer FAQs</a>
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
                placeholder="Search homes, cabins, models, or categories..."
              />
              <button type="submit" className="bg-[#133825] text-white px-5 sm:px-8 font-bold hover:bg-[#0e2d1d] transition-colors text-xs sm:text-sm md:text-base flex items-center gap-1.5 shrink-0 rounded-r-full">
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
          <Link href="/" className="hover:text-[#133825] font-bold text-[#133825]">All Collections</Link>
          {FEATURED_COLLECTIONS.map((cat) => (
            <Link 
              key={cat.id} 
              href={cat.href}
              className="hover:text-[#133825] hover:underline transition-colors"
            >
              {cat.title}
            </Link>
          ))}
          {categories.filter(c => !FEATURED_COLLECTIONS.some(fc => fc.title.toLowerCase() === c.name.toLowerCase())).map((cat) => (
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

      {/* ── 1. Full-Bleed Architectural Hero Banner ── */}
      <section className="relative w-full bg-[#0a1e13] text-white overflow-hidden" aria-label="Hero Showcase">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=1800&auto=format&fit=crop&q=85" 
            alt="ZAARVE Portable Architectural Homes" 
            className="w-full h-full object-cover object-center opacity-40 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a1e13] via-[#0a1e13]/85 to-transparent"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(132,204,22,0.15),transparent_50%)]"></div>
        </div>

        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-lime-400 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse"></span>
              ZAARVE · PORTABLE HOMES & ARCHITECTURAL SPACES
            </p>
            
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight uppercase leading-[0.95] mb-6">
              <span>YOUR SPACE.</span><br />
              <span className="text-lime-400">YOUR NEXT CHAPTER.</span>
            </h1>

            <p className="text-base sm:text-lg lg:text-xl text-gray-200 mb-8 leading-relaxed font-light max-w-xl">
              Thoughtfully engineered portable homes, modular cabins, sauna retreats, and prefabricated kits delivered directly to your property with escrow-backed protection.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <a 
                href="#featured-models" 
                className="bg-lime-400 hover:bg-lime-300 text-[#0a1e13] px-8 py-4 text-sm font-extrabold rounded-full transition-all shadow-lg hover:shadow-lime-400/20 inline-flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                Shop Now
              </a>
              <a 
                href="#collections" 
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-8 py-4 text-sm font-bold rounded-full transition-colors backdrop-blur-xs inline-flex items-center gap-1.5"
              >
                Explore Collections <ArrowUpRight className="w-4 h-4 text-lime-400" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Hero Trust Ticker */}
        <div className="relative z-10 border-t border-white/10 bg-black/40 backdrop-blur-md py-4">
          <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-medium text-gray-300">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>Automated Escrow Protection</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-lime-400 shrink-0" />
              <span>Full Freight Delivery Coordination</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-lime-400 shrink-0" />
              <span>Direct-from-Manufacturer Pricing</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle className="w-4 h-4 text-lime-400 shrink-0" />
              <span>110+ Certified Architectural Models</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Category / Collection Showcase Carousel ── */}
      <section id="collections" className="py-16 sm:py-24 bg-[#f9f7f1] border-b border-gray-200 scroll-mt-14" aria-labelledby="collections-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Split Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                FIND WHAT FEELS LIKE YOU
              </p>
              <h2 id="collections-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Different spaces.<br />
                <em className="font-serif italic font-normal text-[#133825]">More possibilities.</em>
              </h2>
            </div>
            <div className="md:text-right max-w-md">
              <p className="text-xs sm:text-sm text-gray-600 mb-3">
                Explore 7 distinct collections designed for the way you want to live, work, and retreat.
              </p>
              <div className="flex items-center md:justify-end gap-3">
                <div className="hidden sm:flex items-center gap-1.5 mr-2">
                  <button 
                    onClick={() => scrollCollections('left')} 
                    className="w-9 h-9 rounded-full border border-gray-300 hover:border-[#133825] hover:bg-white text-gray-700 flex items-center justify-center transition-colors"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => scrollCollections('right')} 
                    className="w-9 h-9 rounded-full border border-gray-300 hover:border-[#133825] hover:bg-white text-gray-700 flex items-center justify-center transition-colors"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <Link 
                  href="/search" 
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133825] hover:underline"
                >
                  All collections <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Horizontal Scrollable Carousel */}
          <div 
            id="collections-scroll-container" 
            className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-4 pt-2 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth snap-x"
          >
            {FEATURED_COLLECTIONS.map((col) => (
              <Link
                key={col.id}
                href={col.href}
                className="group flex-shrink-0 w-[270px] sm:w-[320px] lg:w-[360px] bg-white rounded-xl overflow-hidden border border-gray-200 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col snap-start"
              >
                {/* Image Stage */}
                <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
                  <img 
                    src={col.image} 
                    alt={col.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-gray-900 group-hover:bg-[#133825] group-hover:text-white transition-colors shadow-xs">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>

                {/* Caption Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h3 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-[#133825] transition-colors">
                        {col.title}
                      </h3>
                      <span className="text-[11px] font-semibold text-[#133825] bg-[#edf2e9] px-2.5 py-0.5 rounded-full shrink-0">
                        {col.models}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-medium">
                      {col.tagline}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. Featured Models & Spaces Grid ── */}
      <section id="featured-models" className="py-16 sm:py-24 bg-[#f4f7f2] border-b border-gray-200 scroll-mt-14" aria-labelledby="featured-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Split Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                A FEW PLACES TO BEGIN
              </p>
              <h2 id="featured-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Spaces worth<br />
                <em className="font-serif italic font-normal text-[#133825]">a closer look.</em>
              </h2>
            </div>
            <div className="md:text-right max-w-md">
              <p className="text-xs sm:text-sm text-gray-600 mb-3">
                A home, a quiet workspace, a little retreat. See where your next chapter could begin.
              </p>
              <Link 
                href="/search" 
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133825] hover:underline"
              >
                Visit the shop <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Product Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="animate-pulse bg-white p-5 rounded-xl border border-gray-200 flex flex-col gap-4">
                  <div className="bg-gray-200 aspect-[4/3] rounded-lg"></div>
                  <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-6 bg-gray-200 rounded w-1/3 mt-2"></div>
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
              {products.slice(0, 8).map((product) => {
                const imageSrc = product.images?.[0]
                  ? (product.images[0].startsWith('http') 
                      ? product.images[0] 
                      : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`)
                  : "https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=800&auto=format&fit=crop&q=80";

                const isWishlisted = wishlist.has(product.id);

                return (
                  <div 
                    key={product.id}
                    className="group bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col"
                  >
                    {/* Top Image Box */}
                    <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
                      <img
                        src={imageSrc}
                        alt={product.title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=800&auto=format&fit=crop&q=80";
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      
                      {/* Floating Wishlist Heart */}
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(product.id, e)}
                        className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          isWishlisted ? "bg-red-50 text-red-600" : "bg-white/90 text-gray-500 hover:text-red-500"
                        } shadow-xs backdrop-blur-xs`}
                        aria-label="Save to wishlist"
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted ? "fill-red-600" : ""}`} />
                      </button>

                      {product.stock <= 5 && product.stock > 0 && (
                        <span className="absolute bottom-3 left-3 bg-[#133825] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          Only {product.stock} available
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          {product.category?.name || "Architectural Space"} · SKU-#{product.id.slice(0, 6)}
                        </div>
                        <h3 className="text-base font-bold text-gray-900 group-hover:text-[#133825] transition-colors line-clamp-1 mb-1">
                          {product.title}
                        </h3>
                        <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                          {product.description || "Certified modular construction with double-glazed glass and integrated structural frame."}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase font-semibold">Price</p>
                          <p className="text-lg font-black text-[#133825]">
                            ${(product.priceCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>
                        <Link
                          href={`/product/${product.id}`}
                          className="px-4 py-2 bg-[#edf2e9] hover:bg-[#133825] hover:text-white text-[#133825] font-bold text-xs rounded-full transition-all flex items-center gap-1"
                        >
                          Details <ArrowUpRight className="w-3.5 h-3.5" />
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
              <h3 className="text-base font-bold text-gray-900">Models Being Uploaded</h3>
              <p className="text-xs text-gray-500 mt-1">Verified sellers are listing new models shortly.</p>
            </div>
          )}

          {/* Discovery Outro Bar */}
          <div className="mt-12 text-center p-8 bg-white rounded-xl border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <h3 className="text-lg font-bold text-gray-900">There&apos;s more to discover.</h3>
              <p className="text-xs text-gray-500">Explore complete models across all sizes, layouts, and configurations.</p>
            </div>
            <Link
              href="/search"
              className="px-6 py-3 border-2 border-[#133825] text-[#133825] hover:bg-[#133825] hover:text-white font-bold text-xs sm:text-sm rounded-full transition-all inline-flex items-center gap-1.5"
            >
              Shop all 110 models &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* ── 4. Dark Delivery Planning & Process Band ── */}
      <section id="process" className="py-20 sm:py-28 bg-[#0e2d1d] text-white relative overflow-hidden scroll-mt-14" aria-labelledby="process-title">
        {/* Subtle Architectural Blueprint Grid */}
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, #84cc16 1px, transparent 1px)",
            backgroundSize: "32px 32px"
          }}
        ></div>

        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Split Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 sm:mb-16 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lime-400 mb-2">
                BEFORE YOUR NEXT CHAPTER
              </p>
              <h2 id="process-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Planning delivery,<br />
                <em className="font-serif italic font-normal text-lime-400">made clearer.</em>
              </h2>
            </div>
            <div className="md:text-right max-w-md">
              <p className="text-xs sm:text-sm text-gray-300">
                A little planning goes a long way. Three things to line up before your new space arrives.
              </p>
            </div>
          </div>

          {/* 3 Step Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {DELIVERY_STEPS.map((step) => (
              <div
                key={step.step}
                className="bg-white/5 border border-white/10 rounded-xl p-6 sm:p-8 backdrop-blur-xs flex flex-col justify-between hover:bg-white/10 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-black tracking-widest text-lime-400">
                      {step.step}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-gray-300">
                      ✓
                    </span>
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

                <div className="pt-4 border-t border-white/10 space-y-2">
                  {step.details.map((detail, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-gray-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-lime-400"></span>
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Consultation CTA Strip */}
          <div className="mt-12 text-center p-6 bg-white/5 border border-white/10 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <p className="text-sm font-bold text-white">Need site inspection advice?</p>
              <p className="text-xs text-gray-300">Speak with our dedicated freight & architectural support desk.</p>
            </div>
            <Link
              href="/info?tab=contact"
              className="px-6 py-2.5 bg-lime-400 hover:bg-lime-300 text-[#0e2d1d] font-bold text-xs rounded-full transition-colors"
            >
              Contact Support Desk
            </Link>
          </div>
        </div>
      </section>

      {/* ── 5. Buyer FAQs Split Section ── */}
      <section id="questions" className="py-16 sm:py-24 bg-[#fbfbfa] border-b border-gray-200 scroll-mt-14" aria-labelledby="faq-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
            {/* Left Intro (Sticky) */}
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                  BUYER FAQs
                </p>
                <h2 id="faq-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight mb-4">
                  Good questions.<br />
                  <em className="font-serif italic font-normal text-[#133825]">Clear answers.</em>
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6">
                  Useful details to help you take the next step with confidence. From payment escrow to foundation checks.
                </p>
                <div className="w-12 h-1 bg-[#133825] mb-6"></div>
                <Link
                  href="/info?tab=overview"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#133825] hover:underline"
                >
                  View full knowledge base <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Expandable Accordions */}
            <div className="lg:col-span-7 space-y-4">
              {BUYER_FAQS.map((faq, idx) => {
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

      {/* ── 6. Editorial Journal / News & Guides ── */}
      <section className="py-16 sm:py-24 bg-white border-b border-gray-200" aria-labelledby="journal-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Split Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                FROM THE ZAARVE JOURNAL
              </p>
              <h2 id="journal-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Good spaces start with good ideas.
              </h2>
            </div>
            <div className="md:text-right max-w-md">
              <p className="text-xs sm:text-sm text-gray-600 mb-3">
                Thoughtful reads and practical guides for the way you want to live.
              </p>
              <Link 
                href="/info?tab=overview" 
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133825] hover:underline"
              >
                All news & blogs <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* 3 Story Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {JOURNAL_STORIES.map((story, idx) => (
              <Link
                key={idx}
                href={story.href}
                className="group flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300"
              >
                <div className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                  <img
                    src={story.image}
                    alt={story.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-xs text-[10px] font-bold text-[#133825] px-2.5 py-0.5 rounded-full uppercase">
                    {story.topic}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] text-gray-400 font-medium">{story.readTime}</span>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-[#133825] transition-colors mt-1 mb-2">
                      {story.title}
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed font-light">
                      {story.excerpt}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs font-bold text-[#133825] group-hover:underline">
                    Read story <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. Customer Perspectives & Reviews ── */}
      <section className="py-16 sm:py-24 bg-[#f9f7f1] border-b border-gray-200" aria-labelledby="reviews-title">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#133825] mb-2">
                THE ZAARVE PERSPECTIVE
              </p>
              <h2 id="reviews-title" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                A space. A story.<br />
                <em className="font-serif italic font-normal text-[#133825]">A little perspective.</em>
              </h2>
            </div>
            <div className="flex items-center gap-4 bg-white px-5 py-3 rounded-xl border border-gray-200 shadow-2xs">
              <div className="text-3xl font-black text-[#133825]">4.9</div>
              <div>
                <div className="flex text-amber-400">
                  {"★".repeat(5)}
                </div>
                <p className="text-[11px] text-gray-500 font-semibold">120+ verified buyer deliveries</p>
              </div>
            </div>
          </div>

          {/* Testimonial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {CUSTOMER_REVIEWS.map((rev, idx) => (
              <div 
                key={idx}
                className="bg-white p-6 sm:p-8 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex text-amber-400 text-sm">
                      {"★".repeat(rev.rating)}
                    </div>
                    <span className="text-[10px] font-bold text-[#133825] bg-[#edf2e9] px-2 py-0.5 rounded">
                      Verified
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed italic mb-6">
                    &ldquo;{rev.text}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-900">{rev.author}</p>
                  <p className="text-[11px] text-gray-500">{rev.model} · {rev.location}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{rev.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8. Brand Statement & Architectural CTA Strip ── */}
      <section className="bg-gradient-to-r from-[#0a1e13] via-[#0e2d1d] to-[#143b27] text-white py-14 sm:py-20 relative overflow-hidden">
        <div className="relative z-10 max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight mb-2">
              YOUR SPACE. <span className="text-lime-400">YOUR NEXT CHAPTER.</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 max-w-xl font-light">
              Connect directly with verified builders, compare architectural specifications, and checkout with complete escrow peace of mind.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href="/search"
              className="px-7 py-3.5 bg-lime-400 hover:bg-lime-300 text-[#0a1e13] font-extrabold text-xs sm:text-sm rounded-full transition-colors shadow-md inline-flex items-center gap-1.5"
            >
              Explore the Collection <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              href="/seller"
              className="px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-full transition-colors"
            >
              Sell on ZAARVE
            </Link>
          </div>
        </div>
      </section>

      {/* ── 9. Comprehensive Dark Architectural Footer ── */}
      <footer className="bg-[#0b1a12] text-gray-300 text-xs border-t border-white/10 pt-16 pb-12">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            {/* Column 1: Support */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Support
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                <li><a href="#questions" className="hover:text-lime-400 transition-colors">Buyer FAQs</a></li>
                <li><a href="#process" className="hover:text-lime-400 transition-colors">Delivery Planning</a></li>
                <li><a href="#process" className="hover:text-lime-400 transition-colors">Site Preparation Checklist</a></li>
                <li><Link href="/info?tab=guarantee" className="hover:text-lime-400 transition-colors text-white font-medium">Money Back Guarantee</Link></li>
                <li><Link href="/info?tab=contact" className="hover:text-lime-400 transition-colors">Contact Support Desk</Link></li>
              </ul>
            </div>

            {/* Column 2: Shop Collections */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Shop Collections
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                {FEATURED_COLLECTIONS.map(col => (
                  <li key={col.id}>
                    <Link href={col.href} className="hover:text-lime-400 transition-colors">
                      {col.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Before You Order Guidance */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                Before You Order
              </h4>
              <ul className="space-y-2.5 text-gray-400">
                <li><Link href="/info?tab=shipping" className="hover:text-lime-400 transition-colors">Freight & Crane Coordination</Link></li>
                <li><Link href="/info?tab=overview" className="hover:text-lime-400 transition-colors">Foundation & Pier Guidelines</Link></li>
                <li><Link href="/info?tab=resolution" className="hover:text-lime-400 transition-colors">Escrow Inspection Period</Link></li>
                <li><Link href="/info?tab=selling" className="hover:text-lime-400 transition-colors">Builder KYC Verification</Link></li>
                <li><Link href="/info?tab=terms" className="hover:text-lime-400 transition-colors">User Agreement & Terms</Link></li>
              </ul>
            </div>

            {/* Column 4: Brand & Mission */}
            <div>
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-white/10 pb-2">
                About ZAARVE
              </h4>
              <p className="text-gray-400 leading-relaxed font-light mb-4">
                ZAARVE is the premier direct-to-consumer marketplace for portable architectural homes, prefab cabins, and functional outdoor spaces.
              </p>
              <Link 
                href="/seller" 
                className="inline-flex items-center gap-1 text-lime-400 hover:underline font-bold"
              >
                Become a verified merchant &rarr;
              </Link>
            </div>
          </div>

          {/* Bottom Legal / Copyright Bar */}
          <div className="pt-8 border-t border-white/10 text-gray-500 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px]">
            <div>
              &copy; {new Date().getFullYear()} ZAARVE Homes & Architectural Marketplace Inc. All rights reserved.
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
