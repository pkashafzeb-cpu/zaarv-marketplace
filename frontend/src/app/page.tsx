"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, User, ArrowRight, Star, ShoppingBag } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";

export default function StorefrontPage() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const [cartCount, setCartCount] = useState(0);

  // Fetch products from our backend catalog
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get('/catalog/products');
        if (res.data.success) {
          setProducts(res.data.data);
        }
      } catch (err) {
        console.error("Failed to fetch products", err);
      } finally {
        setLoading(false);
      }
    };

    const fetchCartCount = async () => {
      // Only customers have carts. Admins and sellers will get 401/403 if they try to fetch.
      if (!isAuthenticated || user?.role !== 'CUSTOMER') return;
      
      try {
        const res = await api.get('/cart');
        if (res.data.success) {
          const items = res.data.data.items || [];
          const count = items.reduce((acc: number, item: any) => acc + item.quantity, 0);
          setCartCount(count);
        }
      } catch (err) {
        // Silently ignore auth/cart errors so they don't trigger the Next.js dev overlay
      }
    };

    fetchProducts();
    fetchCartCount();
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-gray-900">
      {/* Top Utility Nav (eBay style) */}
      <div className="border-b border-gray-200 text-xs">
        <div className="max-w-[1280px] mx-auto px-4 flex justify-between items-center h-8">
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <span>
                Hi, <b>{user?.firstName}</b>!
              </span>
            ) : (
              <span>
                Hi! <Link href="/login" className="text-green-800 hover:underline">Sign in</Link> or <Link href="/register" className="text-green-800 hover:underline">register</Link>
              </span>
            )}
            <Link href="#" className="hover:underline hidden sm:block">Daily Deals</Link>
            <Link href="#" className="hover:underline hidden sm:block">Help & Contact</Link>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/seller" className="hover:underline">Sell</Link>
            <Link href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'SELLER' ? '/seller' : '/profile'} className="hover:underline">My Account</Link>
            <Link href="/cart" className="flex items-center hover:underline relative">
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
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50 py-3 md:py-4">
        <div className="max-w-[1280px] mx-auto px-4 flex flex-col md:flex-row items-center gap-3 md:gap-6">
          {/* Logo */}
          <div className="w-full md:w-auto flex items-center justify-between">
            <Link href="/" className="text-2xl md:text-3xl font-black tracking-tighter text-green-800 shrink-0">
              ZAARV.
            </Link>
            
            {/* Mobile-only Cart Icon (shows when search wraps) */}
            <div className="md:hidden">
              <Link href="/cart" className="flex items-center text-gray-700 relative">
                <ShoppingCart className="h-6 w-6" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-green-800 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 w-full max-w-4xl flex items-center">
            <form onSubmit={(e) => { e.preventDefault(); if (searchQuery.trim()) router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`); }} className="flex w-full border-2 border-green-800 rounded-sm overflow-hidden">
              <div className="hidden sm:flex bg-white px-3 items-center">
                <Search className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-2 px-2 text-sm md:text-base focus:outline-none"
                placeholder="Search for anything"
              />
              <button type="submit" className="bg-green-800 text-white px-4 md:px-8 font-semibold hover:bg-green-900 transition-colors text-sm md:text-base">
                Search
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Category Nav */}
      <div className="border-b border-gray-200">
        <div className="max-w-[1280px] mx-auto px-4 flex space-x-6 py-2 text-sm text-gray-700 overflow-x-auto whitespace-nowrap no-scrollbar">
          <Link href="/" className="hover:underline hover:text-green-800 font-medium text-green-800">Home</Link>
          <Link href="/profile" className="hover:underline hover:text-green-800">Saved</Link>
          <Link href="/search?category=Electronics" className="hover:underline hover:text-green-800">Electronics</Link>
          <Link href="/search?category=Motors" className="hover:underline hover:text-green-800">Motors</Link>
          <Link href="/search?category=Fashion" className="hover:underline hover:text-green-800">Fashion</Link>
          <Link href="/search?category=Collectibles" className="hover:underline hover:text-green-800">Collectibles and Art</Link>
          <Link href="/search?category=Sports" className="hover:underline hover:text-green-800">Sports</Link>
          <Link href="/search?category=Health" className="hover:underline hover:text-green-800">Health & Beauty</Link>
          <Link href="/search?category=Industrial" className="hover:underline hover:text-green-800">Industrial equipment</Link>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="max-w-[1280px] mx-auto px-4 py-4 md:py-8 w-full">
        <div className="bg-green-800 text-white rounded-lg md:rounded-sm p-6 md:p-12 flex flex-col md:flex-row items-center justify-between relative overflow-hidden">
          <div className="max-w-xl relative z-10 text-center md:text-left">
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-3 md:mb-4">
              Discover Unique Finds
            </h1>
            <p className="text-sm sm:text-base md:text-xl mb-6 text-green-100">
              Shop directly from independent sellers. Get the best deals on millions of items.
            </p>
            <button 
              onClick={() => {
                const deals = document.getElementById('featured-deals');
                if (deals) deals.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-white text-green-900 px-6 py-3 text-sm md:text-base font-bold rounded-full hover:bg-gray-100 transition-colors w-full sm:w-auto shadow-md"
            >
              Start shopping <ArrowRight className="inline-block w-4 h-4 ml-1" />
            </button>
          </div>
          <div className="hidden md:block relative z-10">
            <ShoppingBag className="w-32 h-32 lg:w-48 lg:h-48 text-green-700 opacity-50" />
          </div>
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-green-700 rounded-full blur-2xl opacity-50 md:hidden pointer-events-none"></div>
        </div>
      </div>

      {/* Featured Products */}
      <main id="featured-deals" className="flex-1 max-w-[1280px] mx-auto px-4 py-8 w-full scroll-mt-20">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Today's Deals – All With Free Shipping</h2>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="animate-pulse flex flex-col gap-2">
                <div className="bg-gray-200 aspect-square w-full rounded-sm"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mt-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {products.map((product) => (
              <Link href={`/product/${product.id}`} key={product.id} className="group flex flex-col bg-white overflow-hidden hover:opacity-90 transition-opacity">
                <div className="relative aspect-square bg-[#f8f8f8] border border-gray-100 mb-3 rounded-sm flex items-center justify-center overflow-hidden p-2">
                  {product.images && product.images.length > 0 ? (
                    <img
                      src={`${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`}
                      alt={product.title}
                      className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <ShoppingCart className="w-12 h-12 text-gray-300" />
                  )}
                </div>
                <div className="flex flex-col flex-1">
                  <h3 className="text-gray-900 font-medium text-sm md:text-base leading-tight mb-1 group-hover:underline line-clamp-2">{product.title}</h3>
                  <div className="text-lg font-bold text-gray-900 mb-1">${(product.priceCents / 100).toFixed(2)}</div>
                  <div className="text-xs text-gray-500 mb-1">Free shipping</div>
                  <div className="flex items-center gap-1 mt-auto text-xs text-green-800 font-medium">
                    <Star className="w-3 h-3 fill-green-800" />
                    <span>Top Rated Seller</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white border border-gray-200 rounded-sm">
            <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900">No products found</h3>
            <p className="text-gray-500">Sellers haven't added any products to the catalog yet.</p>
          </div>
        )}
      </main>
      
      {/* eBay-Style Footer */}
      <footer className="bg-white border-t border-gray-200 pt-10 pb-6 mt-auto">
        <div className="max-w-[1280px] mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            {/* Column 1 */}
            <div>
              <h4 className="text-gray-700 font-bold text-sm mb-3">Buy</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/register" className="hover:underline">Registration</Link></li>
                <li><Link href="/info" className="hover:underline">ZAARV Money Back Guarantee</Link></li>
                <li><Link href="/info" className="hover:underline">Bidding & buying help</Link></li>
                <li><Link href="/" className="hover:underline">Stores</Link></li>
              </ul>
            </div>

            {/* Column 2 */}
            <div>
              <h4 className="text-gray-700 font-bold text-sm mb-3">Sell</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/seller" className="hover:underline">Start selling</Link></li>
                <li><Link href="/info" className="hover:underline">Learn to sell</Link></li>
                <li><Link href="/info" className="hover:underline">Affiliates</Link></li>
              </ul>
              
              <h4 className="text-gray-700 font-bold text-sm mt-6 mb-3">Tools & apps</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/info" className="hover:underline">Developers</Link></li>
                <li><Link href="/info" className="hover:underline">Security center</Link></li>
                <li><Link href="/info" className="hover:underline">Site map</Link></li>
              </ul>
            </div>

            {/* Column 3 */}
            <div>
              <h4 className="text-gray-700 font-bold text-sm mb-3">Stay connected</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/info" className="hover:underline">ZAARV's Blogs</Link></li>
                <li><a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-2">Facebook</a></li>
                <li><a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-2">Twitter</a></li>
              </ul>
            </div>

            {/* Column 4 */}
            <div>
              <h4 className="text-gray-700 font-bold text-sm mb-3">About ZAARV</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/info" className="hover:underline">Company info</Link></li>
                <li><Link href="/info" className="hover:underline">News</Link></li>
                <li><Link href="/info" className="hover:underline">Investors</Link></li>
                <li><Link href="/info" className="hover:underline">Careers</Link></li>
                <li><Link href="/info" className="hover:underline">Policies</Link></li>
              </ul>
              
              <h4 className="text-gray-700 font-bold text-sm mt-6 mb-3">Help & Contact</h4>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/info" className="hover:underline">Resolution Center</Link></li>
                <li><Link href="/info" className="hover:underline">Seller Information Center</Link></li>
                <li><Link href="/info" className="hover:underline">Contact us</Link></li>
              </ul>
            </div>
          </div>

          {/* Copyright Row */}
          <div className="pt-6 border-t border-gray-200 text-xs text-gray-500 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              &copy; {new Date().getFullYear()} ZAARV Marketplace. All rights reserved.
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/info" className="hover:underline">Accessibility</Link>
              <Link href="/info" className="hover:underline">User Agreement</Link>
              <Link href="/info" className="hover:underline">Privacy</Link>
              <Link href="/info" className="hover:underline">Payments Terms of Use</Link>
              <Link href="/info" className="hover:underline">Cookies</Link>
              <Link href="/info" className="hover:underline">Do not sell my personal information</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
