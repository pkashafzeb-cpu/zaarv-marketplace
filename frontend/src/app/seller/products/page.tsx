"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  PackageSearch, 
  AlertCircle, 
  Globe, 
  EyeOff, 
  Filter, 
  Copy,
  Layers,
  ArrowUpRight
} from "lucide-react";

export default function SellerProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {}
  };

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products/my-products');
      if (res.data.success) {
        setProducts(res.data.data);
      }
    } catch (err: any) {
      setError("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    setUpdatingId(id);
    try {
      const res = await api.patch(`/products/${id}/toggle-status`, { status: nextStatus });
      if (res.data.success) {
        fetchProducts();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to update product status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to archive this product listing?")) return;
    try {
      const res = await api.delete(`/products/${id}`);
      if (res.data.success) {
        fetchProducts();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to archive product");
    }
  };

  const handleDuplicate = async (p: any) => {
    if (!confirm(`Duplicate "${p.title}" as a new draft?`)) return;
    try {
      const payload = new FormData();
      payload.append("title", `${p.title} (Copy)`);
      payload.append("categoryId", p.categoryId);
      payload.append("description", p.description || "");
      payload.append("priceCents", p.priceCents.toString());
      payload.append("stock", p.stock.toString());
      payload.append("status", "DRAFT");
      if (p.images && p.images.length > 0) {
        payload.append("existingImages", JSON.stringify(p.images));
      }

      const res = await api.post('/products/upsert', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        fetchProducts();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to duplicate product");
    }
  };

  // Filter Logic
  const filteredProducts = products.filter((p) => {
    // Tab filter
    if (activeTab === "ACTIVE" && p.status !== "PUBLISHED") return false;
    if (activeTab === "DRAFT" && p.status !== "DRAFT") return false;
    if (activeTab === "PENDING" && p.status !== "PENDING_REVIEW") return false;
    if (activeTab === "OUT_OF_STOCK" && p.stock > 0) return false;
    if (activeTab === "ARCHIVED" && p.status !== "ARCHIVED") return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title?.toLowerCase().includes(q);
      const matchSku = p.sku?.toLowerCase().includes(q);
      if (!matchTitle && !matchSku) return false;
    }

    // Category filter
    if (selectedCategory && p.categoryId !== selectedCategory) {
      return false;
    }

    return true;
  });

  const counts = {
    all: products.length,
    active: products.filter(p => p.status === 'PUBLISHED').length,
    drafts: products.filter(p => p.status === 'DRAFT').length,
    pending: products.filter(p => p.status === 'PENDING_REVIEW').length,
    outOfStock: products.filter(p => p.stock === 0).length,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Marketplace Listings</h1>
          <p className="mt-1 text-xs text-gray-500">
            Manage your inventory, variations, fulfillment profiles, and live storefront publications.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Link 
            href="/seller/products/new"
            className="inline-flex items-center px-4 py-2.5 bg-green-800 hover:bg-green-900 text-white text-xs font-bold rounded-sm transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Create New Listing
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded text-xs flex items-center">
          <AlertCircle className="w-4 h-4 mr-2" />
          {error}
        </div>
      )}

      {/* Filter Tabs Bar */}
      <div className="bg-white border border-gray-200 rounded-sm overflow-hidden shadow-2xs">
        <div className="flex items-center gap-1 border-b border-gray-200 px-4 overflow-x-auto text-xs font-semibold">
          {[
            { id: "ALL", label: `All (${counts.all})` },
            { id: "ACTIVE", label: `Active (${counts.active})` },
            { id: "DRAFT", label: `Drafts (${counts.drafts})` },
            { id: "PENDING", label: `Pending Review (${counts.pending})` },
            { id: "OUT_OF_STOCK", label: `Out of Stock (${counts.outOfStock})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-3.5 border-b-2 font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-green-800 text-green-900 font-bold"
                  : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Category Filter Bar */}
        <div className="p-3 bg-gray-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Title or SKU..."
              className="pl-9 pr-3 py-1.5 border border-gray-200 rounded-sm w-full bg-white text-xs focus:outline-none focus:ring-1 focus:ring-green-800"
            />
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-gray-400" />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="py-1.5 px-3 border border-gray-200 rounded-sm bg-white text-xs focus:outline-none focus:ring-1 focus:ring-green-800 w-full sm:w-48"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Listings Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50/90 text-gray-600 font-semibold">
              <tr>
                <th scope="col" className="px-5 py-3 text-left">Listing Details</th>
                <th scope="col" className="px-4 py-3 text-left">SKU</th>
                <th scope="col" className="px-4 py-3 text-left">Price ($)</th>
                <th scope="col" className="px-4 py-3 text-left">Inventory</th>
                <th scope="col" className="px-4 py-3 text-left">Status</th>
                <th scope="col" className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                    <div className="w-6 h-6 border-2 border-green-800 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading marketplace listings...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-gray-500">
                    <PackageSearch className="mx-auto h-10 w-10 text-gray-300 mb-2" />
                    <p className="text-sm font-bold text-gray-900 mb-1">No matching listings</p>
                    <p className="text-xs text-gray-400 mb-3">Adjust your search filters or create a new listing.</p>
                    <Link 
                      href="/seller/products/new"
                      className="inline-flex items-center px-3 py-1.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded text-xs"
                    >
                      + Add New Product
                    </Link>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const rawImg = p.images && p.images.length > 0 ? p.images[0] : null;
                  const firstImg = rawImg
                    ? (rawImg.startsWith('http') ? rawImg : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${rawImg}`)
                    : null;

                  return (
                    <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 flex-shrink-0 bg-[#f8f8f8] border border-gray-200 rounded flex items-center justify-center overflow-hidden p-1">
                            {firstImg ? (
                              <img src={firstImg} alt={p.title} className="max-h-full max-w-full object-contain" />
                            ) : (
                              <PackageSearch className="h-6 w-6 text-gray-300" />
                            )}
                          </div>
                          <div>
                            <Link 
                              href={`/product/${p.id}`} 
                              target="_blank"
                              className="font-bold text-gray-900 hover:text-green-800 hover:underline truncate max-w-[240px] block"
                            >
                              {p.title}
                            </Link>
                            <div className="text-[11px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                              <span>{p.category?.name || "Catalog"}</span>
                              {p.hasVariants && (
                                <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 rounded">
                                  Variants
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-mono text-gray-600">
                        {p.sku || "—"}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-bold text-gray-900">
                        ${(p.priceCents / 100).toFixed(2)}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                          p.stock > 10 ? 'bg-green-50 text-green-800' :
                          p.stock > 0 ? 'bg-amber-50 text-amber-800' :
                          'bg-red-50 text-red-700'
                        }`}>
                          {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            p.status === 'PENDING_REVIEW' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-gray-100 text-gray-700 border border-gray-200'
                          }`}>
                            {p.status.replace(/_/g, ' ')}
                          </span>

                          <button
                            onClick={() => handleToggleStatus(p.id, p.status)}
                            disabled={updatingId === p.id}
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded border transition-colors ${
                              p.status === 'PUBLISHED'
                                ? 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'
                                : 'text-white bg-green-800 border-green-800 hover:bg-green-900'
                            }`}
                          >
                            {updatingId === p.id ? (
                              'Updating...'
                            ) : p.status === 'PUBLISHED' ? (
                              <>
                                <EyeOff className="w-3 h-3" /> Unpublish
                              </>
                            ) : (
                              <>
                                <Globe className="w-3 h-3" /> Publish
                              </>
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-3 whitespace-nowrap text-right">
                        <div className="flex justify-end items-center gap-1">
                          <Link 
                            href={`/product/${p.id}`}
                            target="_blank"
                            className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded"
                            title="View on Storefront"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded"
                            title="Duplicate as new draft"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <Link 
                            href={`/seller/products/${p.id}/edit`}
                            className="p-1.5 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded"
                            title="Edit full listing"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                          <button 
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Archive listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
