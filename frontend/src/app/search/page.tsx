"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Search, 
  Package, 
  Star, 
  SlidersHorizontal, 
  ArrowLeft,
  X,
  Filter,
  Check,
  ChevronDown
} from "lucide-react";

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const q = searchParams.get("q") || "";
  const initialCategory = searchParams.get("categoryId") || searchParams.get("category") || "ALL";

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search and filter parameters
  const [query, setQuery] = useState(q);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minRating, setMinRating] = useState("0");
  const [sortBy, setSortBy] = useState("newest");
  const [totalCount, setTotalCount] = useState(0);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Lock body scroll when mobile filter drawer is open
  useEffect(() => {
    if (showMobileFilters) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showMobileFilters]);

  // Keep state synchronized with URL search parameters
  useEffect(() => {
    const urlCategory = searchParams.get("categoryId") || searchParams.get("category") || "ALL";
    const urlQ = searchParams.get("q") || "";
    setSelectedCategory(urlCategory);
    setQuery(urlQ);
  }, [searchParams]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchResults();
  }, [selectedCategory, inStockOnly, minRating, sortBy]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch categories");
    }
  };

  const fetchResults = async () => {
    setLoading(true);
    try {
      let endpoint = `/catalog/products/search?sortBy=${sortBy}&`;
      if (query.trim()) endpoint += `q=${encodeURIComponent(query.trim())}&`;
      if (selectedCategory && selectedCategory !== 'ALL') endpoint += `categoryId=${encodeURIComponent(selectedCategory)}&`;
      if (minPrice) endpoint += `minPrice=${encodeURIComponent(minPrice)}&`;
      if (maxPrice) endpoint += `maxPrice=${encodeURIComponent(maxPrice)}&`;
      if (inStockOnly) endpoint += `inStock=true&`;
      if (parseFloat(minRating) > 0) endpoint += `minRating=${encodeURIComponent(minRating)}&`;

      const res = await api.get(endpoint);
      if (res.data.success) {
        setProducts(res.data.data);
        setTotalCount(res.data.pagination?.total || res.data.data.length);
      }
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchResults();
  };

  const handleResetFilters = () => {
    setSelectedCategory("ALL");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setMinRating("0");
    setSortBy("newest");
  };

  const renderFilterControls = (isMobileDrawer = false) => (
    <>
      {!isMobileDrawer && (
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Filter className="w-4 h-4 text-green-800" /> Filters
          </h3>
          <button
            onClick={handleResetFilters}
            className="text-xs text-gray-400 hover:text-green-800 transition-colors"
          >
            Reset All
          </button>
        </div>
      )}

      {/* Category Filter */}
      <div className="mb-6">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Category</label>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full text-xs border border-gray-200 rounded-sm py-2 px-3 bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Price Range Filter */}
      <div className="mb-6">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Price Range ($)</label>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-sm py-1.5 px-2.5 bg-white"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-sm py-1.5 px-2.5 bg-white"
          />
        </div>
        {!isMobileDrawer && (
          <button
            onClick={fetchResults}
            className="w-full py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-sm transition-colors"
          >
            Apply Price
          </button>
        )}
      </div>

      {/* Availability Filter */}
      <div className="mb-6">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Availability</label>
        <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded text-green-800 focus:ring-green-800"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      {/* Rating Filter */}
      <div>
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Customer Rating</label>
        <div className="space-y-1.5">
          {[4, 3, 2, 1].map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(minRating === r.toString() ? "0" : r.toString())}
              className={`w-full flex items-center justify-between text-xs p-1.5 rounded-sm transition-colors ${
                minRating === r.toString() ? "bg-amber-50 text-amber-900 font-bold" : "hover:bg-gray-50 text-gray-600"
              }`}
            >
              <div className="flex items-center">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 mr-1.5" />
                <span>{r} Stars & Above</span>
              </div>
              {minRating === r.toString() && <Check className="w-3.5 h-3.5 text-amber-700" />}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {/* Mobile Filter Slide-over Drawer Backdrop */}
      {showMobileFilters && (
        <div
          onClick={() => setShowMobileFilters(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[90] lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Mobile Filter Slide-over Drawer */}
      <aside
        className={`fixed inset-y-0 right-0 z-[100] w-[85%] max-w-sm bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden flex flex-col ${
          showMobileFilters ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Filter Products"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-green-800" />
            <h2 className="text-sm font-bold text-gray-900">Filters</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-gray-500 hover:text-green-800 transition-colors"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setShowMobileFilters(false)}
              className="p-1.5 text-gray-400 hover:text-gray-900 rounded-sm hover:bg-gray-100 transition-colors"
              aria-label="Close filters"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {renderFilterControls(true)}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <button
            type="button"
            onClick={() => {
              fetchResults();
              setShowMobileFilters(false);
            }}
            className="w-full py-2.5 px-4 bg-green-800 hover:bg-green-900 text-white font-bold text-xs rounded-sm transition-colors shadow-xs"
          >
            Show Results ({totalCount} items)
          </button>
        </div>
      </aside>

      {/* Search Header */}
      <div className="bg-white border-b border-gray-200 py-4 sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4">
          <Link href="/" className="text-gray-400 hover:text-gray-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <form onSubmit={handleSearchSubmit} className="flex-1 relative max-w-3xl">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-gray-100 border border-transparent rounded-sm py-2.5 pl-11 pr-4 text-xs focus:bg-white focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-all"
              placeholder="Search products, brands, models, or keywords across all stores..."
            />
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
          </form>
          <button
            onClick={fetchResults}
            className="hidden sm:inline-flex px-5 py-2.5 bg-green-800 hover:bg-green-900 text-white text-xs font-bold rounded-sm transition-colors"
          >
            Search
          </button>
        </div>
      </div>

      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Desktop Left Sidebar Filters */}
          <div className="hidden lg:block lg:col-span-1 space-y-6">
            <div className="bg-white p-5 rounded-sm border border-gray-100 shadow-xs">
              {renderFilterControls(false)}
            </div>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-3">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-6 bg-white p-3.5 sm:p-4 rounded-sm border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-sm sm:text-base font-bold text-gray-900">
                    {loading ? "Searching..." : `${totalCount} item${totalCount !== 1 ? 's' : ''} found`}
                  </h1>
                  {query && <p className="text-xs text-gray-400 mt-0.5">Results matching &ldquo;{query}&rdquo;</p>}
                </div>

                {/* Mobile Filter Button */}
                <button
                  onClick={() => setShowMobileFilters(!showMobileFilters)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-sm text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100"
                >
                  <Filter className="w-3.5 h-3.5 text-green-800" />
                  <span>{showMobileFilters ? "Hide Filters" : "Filters"}</span>
                  {(selectedCategory !== 'ALL' || minPrice || maxPrice || inStockOnly || minRating !== '0') && (
                    <span className="w-2 h-2 rounded-full bg-green-700"></span>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs text-gray-500 font-medium">Sort:</span>
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs border border-gray-200 rounded-sm py-1.5 px-3 bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
                >
                  <option value="newest">Newest Listed</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="popular">Most Popular</option>
                </select>
              </div>
            </div>

            {/* Product Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white p-4 rounded-sm border border-gray-100 animate-pulse space-y-3">
                    <div className="h-44 bg-gray-200 rounded-sm"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
                <Package className="w-16 h-16 text-gray-200 mx-auto mb-3" />
                <h2 className="text-base font-bold text-gray-900 mb-1">No products match your search</h2>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                  Check your spelling or try clearing some filters to expand your search.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-xs font-bold rounded-sm transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                {products.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.id}`}
                    className="bg-white border border-gray-100 rounded-sm shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
                  >
                    <div>
                      <div className="h-36 sm:h-48 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                        {product.images?.[0] ? (
                          <img
                            src={product.images[0].startsWith('http') ? product.images[0] : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`}
                            alt={product.title}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60";
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <Package className="w-10 h-10 text-gray-300" />
                        )}

                        {product.stock === 0 && (
                          <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                            Out of Stock
                          </div>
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

                        <div className="mt-2 flex items-center gap-1.5">
                          {product.averageRating > 0 ? (
                            <span className="flex items-center text-[11px] font-bold text-amber-500">
                              <Star className="w-3 h-3 fill-amber-400 mr-1" />
                              {product.averageRating} ({product.reviewCount})
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-400 italic">No reviews yet</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 pt-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-black text-gray-900">
                          ${(product.priceCents / 100).toFixed(2)}
                        </span>
                        {product.originalPriceCents && product.originalPriceCents > product.priceCents && (
                          <span className="text-[11px] text-gray-400 line-through">
                            ${(product.originalPriceCents / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs">Loading search...</div>}>
      <SearchResultsContent />
    </Suspense>
  );
}
