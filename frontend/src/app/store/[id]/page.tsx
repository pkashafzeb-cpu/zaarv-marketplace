"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Store, 
  Package, 
  Star, 
  MapPin, 
  ShieldCheck, 
  Mail, 
  Search, 
  SlidersHorizontal,
  RotateCcw,
  Truck,
  Heart,
  Calendar,
  AlertCircle
} from "lucide-react";

export default function StorePublicPage() {
  const { id } = useParams();
  const [storeData, setStoreData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStore();
  }, [id, selectedCategory, sortBy]);

  const fetchStore = async () => {
    setLoading(true);
    try {
      let endpoint = `/catalog/stores/${id}?sortBy=${sortBy}&`;
      if (selectedCategory !== 'ALL') endpoint += `categoryId=${encodeURIComponent(selectedCategory)}&`;
      if (search.trim()) endpoint += `search=${encodeURIComponent(search.trim())}&`;

      const res = await api.get(endpoint);
      if (res.data.success) {
        setStoreData(res.data.data);
      }
    } catch (err: any) {
      setError("Store not found or unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStore();
  };

  if (loading && !storeData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  if (error || !storeData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center flex-col px-4 text-center">
        <Store className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900">Store Not Found</h2>
        <p className="text-gray-500 text-sm mt-2 max-w-sm">
          The storefront you are looking for does not exist or may currently be under maintenance.
        </p>
        <Link href="/" className="mt-6 text-green-800 font-semibold text-sm hover:underline">
          Return to Marketplace Home
        </Link>
      </div>
    );
  }

  const products = storeData.products || [];
  const rating = storeData.ratingSummary?.averageRating || 0;
  const reviewCount = storeData.ratingSummary?.totalReviews || 0;
  const categories = storeData.availableCategories || [];

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {/* Store Header Banner */}
      <div className="bg-white border-b border-gray-200">
        <div className="h-56 sm:h-64 bg-gradient-to-r from-emerald-800 via-green-800 to-teal-900 w-full relative overflow-hidden">
          {storeData.bannerUrl && (
            <img 
              src={storeData.bannerUrl} 
              alt="Store Banner" 
              className="w-full h-full object-cover opacity-60 mix-blend-overlay" 
            />
          )}
          <div className="absolute inset-0 bg-black/20" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="relative -mt-20 sm:-mt-24 flex flex-col sm:flex-row items-center sm:items-end gap-6">
            {/* Logo */}
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-white bg-white shadow-md overflow-hidden flex-shrink-0 flex items-center justify-center relative z-10">
              {storeData.logoUrl ? (
                <img src={storeData.logoUrl} alt={storeData.name} className="w-full h-full object-cover" />
              ) : (
                <Store className="w-16 h-16 text-green-700" />
              )}
            </div>
            
            {/* Title & Stats */}
            <div className="flex-1 text-center sm:text-left pt-2 sm:pt-0 mb-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{storeData.name}</h1>
                {storeData.status === 'ACTIVE' && (
                  <span className="inline-flex items-center self-center sm:self-auto px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-900 border border-green-200">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-green-700" /> Verified Merchant
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-3 text-xs text-gray-500 font-medium">
                <span className="flex items-center">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 mr-1" />
                  <strong>{rating > 0 ? rating.toFixed(1) : "New"}</strong>
                  <span className="text-gray-400 ml-1">({reviewCount} reviews)</span>
                </span>
                <span className="flex items-center text-gray-400">•</span>
                <span className="flex items-center">
                  <Package className="w-4 h-4 mr-1 text-gray-400" />
                  {products.length} active listing{products.length !== 1 ? 's' : ''}
                </span>
                {storeData.joinedDate && (
                  <>
                    <span className="flex items-center text-gray-400">•</span>
                    <span className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1 text-gray-400" />
                      Member since {new Date(storeData.joinedDate).getFullYear()}
                    </span>
                  </>
                )}
              </div>
            </div>
            
            {/* Contact Action */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => alert(`Store contact request initiated for ${storeData.name}. Support message form will open.`)}
                className="px-5 py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold rounded-sm transition-colors flex items-center gap-2 shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" /> Contact Merchant
              </button>
            </div>
          </div>
          
          {/* Store Description & Policies */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-gray-100">
            <div className="md:col-span-2">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">About {storeData.name}</h3>
              <p className="text-gray-700 text-sm leading-relaxed">
                {storeData.description || "Welcome to our store! Browse our featured products below and reach out with any questions."}
              </p>
            </div>
            <div className="bg-gray-50/70 p-4 rounded-sm border border-gray-100 text-xs space-y-3">
              <div className="flex items-start gap-2">
                <Truck className="w-4 h-4 text-green-800 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gray-900">Shipping Policy</p>
                  <p className="text-gray-500">
                    {storeData.defaultShippingProfile?.name || "Standard Domestic Courier delivery within 2-4 business days."}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <RotateCcw className="w-4 h-4 text-green-800 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gray-900">Returns Policy</p>
                  <p className="text-gray-500">
                    {storeData.defaultReturnProfile?.name || "14-day standard return policy on eligible undamaged goods."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Storefront Catalog Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-white p-4 rounded-sm border border-gray-100 shadow-xs">
          {/* Store search */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder={`Search products in ${storeData.name}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-sm text-xs focus:outline-none focus:ring-2 focus:ring-green-800 bg-gray-50 focus:bg-white"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          </form>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs border border-gray-200 rounded-sm py-2 px-3 bg-white focus:outline-none focus:ring-2 focus:ring-green-800"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs border border-gray-200 rounded-sm py-2 px-3 bg-white focus:outline-none focus:ring-2 focus:ring-green-800"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <Package className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 mb-1">No products match your criteria</h3>
            <p className="text-xs text-gray-500">Try adjusting your search terms or category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product: any) => (
              <Link
                key={product.id}
                href={`/product/${product.id}`}
                className="bg-white border border-gray-100 rounded-sm shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="h-44 sm:h-48 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0].startsWith('http') ? product.images[0] : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`}
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-gray-300" />
                    )}
                  </div>

                  <div className="p-3.5">
                    {product.category?.name && (
                      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1 truncate">
                        {product.category.name}
                      </p>
                    )}
                    <h4 className="text-xs font-bold text-gray-900 line-clamp-2 group-hover:text-green-800 transition-colors">
                      {product.title}
                    </h4>

                    {product.averageRating > 0 && (
                      <div className="mt-1.5 flex items-center text-[11px] text-amber-500 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 mr-1" />
                        <span>{product.averageRating}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3.5 pt-0">
                  <div className="text-sm font-black text-gray-900">
                    ${(product.priceCents / 100).toFixed(2)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
