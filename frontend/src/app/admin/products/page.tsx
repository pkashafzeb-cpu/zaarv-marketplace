"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  CheckCircle, XCircle, AlertCircle, Eye, Package,
  Search, Filter, RefreshCw, Clock, ChevronDown,
  Store, Tag, Image as ImageIcon, MessageSquare, ExternalLink
} from "lucide-react";
import Link from "next/link";

type ProductStatus = "PENDING_REVIEW" | "PUBLISHED" | "DRAFT" | "PAUSED" | "ARCHIVED";

interface Product {
  id: string;
  title: string;
  priceCents: number;
  stock: number;
  status: ProductStatus;
  images: string[];
  condition: string | null;
  brand: string | null;
  complianceNotes: string | null;
  safetyWarnings: string | null;
  adminModerationNotes: string | null;
  createdAt: string;
  category: { id: string; name: string } | null;
  seller: {
    email: string;
    store: { name: string } | null;
  };
  variants: { id: string; sku: string; priceCents: number; stock: number }[];
}

const STATUS_FILTERS: { value: string; label: string; color: string }[] = [
  { value: "PENDING_REVIEW", label: "Pending Review", color: "bg-yellow-100 text-yellow-800" },
  { value: "PUBLISHED", label: "Published", color: "bg-green-100 text-green-800" },
  { value: "DRAFT", label: "Draft", color: "bg-gray-100 text-gray-600" },
  { value: "PAUSED", label: "Paused", color: "bg-orange-100 text-orange-700" },
  { value: "ARCHIVED", label: "Archived", color: "bg-red-100 text-red-700" },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("PENDING_REVIEW");
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  // Rejection / note modal
  const [rejectModal, setRejectModal] = useState<{ productId: string; title: string } | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  // Expanded detail row
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, [statusFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products/pending?status=${statusFilter}`);
      if (res.data.success) setProducts(res.data.data);
    } catch (err) {
      console.error("Failed to load products", err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (productId: string, status: string, note?: string) => {
    setActionLoading(prev => ({ ...prev, [productId]: true }));
    try {
      const payload: any = { status };
      if (note) payload.adminModerationNotes = note;
      const res = await api.patch(`/products/${productId}/status`, payload);
      if (res.data.success) {
        setProducts(prev => prev.filter(p => p.id !== productId));
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Action failed.");
    } finally {
      setActionLoading(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handleApprove = (productId: string) => updateStatus(productId, "PUBLISHED");

  const handleReject = () => {
    if (!rejectModal) return;
    updateStatus(rejectModal.productId, "PAUSED", rejectNote || "Rejected by admin.");
    setRejectModal(null);
    setRejectNote("");
  };

  const handleRequestCorrections = () => {
    if (!rejectModal) return;
    updateStatus(rejectModal.productId, "DRAFT", rejectNote || "Corrections requested.");
    setRejectModal(null);
    setRejectNote("");
  };

  const filteredProducts = products.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.seller.email.toLowerCase().includes(search.toLowerCase()) ||
    (p.seller.store?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const s = STATUS_FILTERS.find(f => f.value === status);
    return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${s?.color || "bg-gray-100 text-gray-600"}`}>{s?.label || status}</span>;
  };

  const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  const getImageUrl = (img: string) => {
    if (!img) return null;
    if (img.startsWith('http')) return img;
    return `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${img}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Listing Moderation</h1>
          <p className="mt-1 text-sm text-gray-500">Review, approve, reject, or request corrections for seller product listings.</p>
        </div>
        <button onClick={fetchProducts}
          className="inline-flex items-center px-3 py-2 border border-gray-200 rounded-sm text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <RefreshCw className="w-4 h-4 mr-1.5" /> Refresh
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-sm w-fit flex-wrap">
        {STATUS_FILTERS.map(f => (
          <button key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors ${statusFilter === f.value
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by title or seller..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-sm text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent"
        />
      </div>

      {/* Products List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
          <Package className="w-12 h-12 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">No listings here</h3>
          <p className="text-gray-500 text-sm">
            {statusFilter === "PENDING_REVIEW"
              ? "No listings awaiting review. Great work!"
              : `No listings with status "${STATUS_FILTERS.find(f => f.value === statusFilter)?.label}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map(product => (
            <div key={product.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
              {/* Main Row */}
              <div className="p-4 flex items-start gap-4">
                {/* Thumbnail */}
                <div className="w-16 h-16 rounded-sm overflow-hidden flex-shrink-0 bg-gray-100 border border-gray-200">
                  {product.images?.[0] ? (
                    <img
                      src={getImageUrl(product.images[0]) || ""}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-gray-300" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 truncate max-w-md">{product.title}</h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                        <span className="flex items-center text-xs text-gray-500">
                          <Store className="w-3 h-3 mr-1" />
                          {product.seller.store?.name || product.seller.email}
                        </span>
                        {product.category && (
                          <span className="flex items-center text-xs text-gray-500">
                            <Tag className="w-3 h-3 mr-1" />
                            {product.category.name}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          {formatPrice(product.priceCents)} &middot; {product.stock} in stock
                        </span>
                        <span className="flex items-center text-xs text-gray-400">
                          <Clock className="w-3 h-3 mr-1" />
                          {new Date(product.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {getStatusBadge(product.status)}
                        {product.condition && (
                          <span className="inline-flex px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded font-medium">
                            {product.condition.replace(/_/g, ' ')}
                          </span>
                        )}
                        {product.brand && (
                          <span className="inline-flex px-2 py-0.5 bg-gray-50 text-gray-600 text-xs rounded">
                            {product.brand}
                          </span>
                        )}
                        {product.variants.length > 0 && (
                          <span className="inline-flex px-2 py-0.5 bg-purple-50 text-purple-700 text-xs rounded">
                            {product.variants.length} variants
                          </span>
                        )}
                        {product.images?.length > 0 && (
                          <span className="inline-flex px-2 py-0.5 bg-gray-50 text-gray-500 text-xs rounded">
                            {product.images.length} photos
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => setExpandedId(expandedId === product.id ? null : product.id)}
                        className="p-2 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded-sm transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {statusFilter === "PENDING_REVIEW" && (
                        <>
                          <button
                            onClick={() => handleApprove(product.id)}
                            disabled={actionLoading[product.id]}
                            className="inline-flex items-center px-3 py-1.5 bg-green-800 hover:bg-green-900 text-white text-xs font-semibold rounded-sm transition-colors disabled:opacity-50"
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1" />
                            {actionLoading[product.id] ? "..." : "Approve"}
                          </button>
                          <button
                            onClick={() => setRejectModal({ productId: product.id, title: product.title })}
                            disabled={actionLoading[product.id]}
                            className="inline-flex items-center px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-sm transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Reject / Note
                          </button>
                        </>
                      )}

                      {statusFilter !== "PENDING_REVIEW" && statusFilter !== "ARCHIVED" && (
                        <button
                          onClick={() => updateStatus(product.id, "PUBLISHED")}
                          disabled={actionLoading[product.id]}
                          className="inline-flex items-center px-3 py-1.5 bg-green-800 hover:bg-green-900 text-white text-xs font-semibold rounded-sm transition-colors disabled:opacity-50"
                        >
                          <CheckCircle className="w-3.5 h-3.5 mr-1" />
                          Publish
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Admin Moderation Notes (if any) */}
                  {product.adminModerationNotes && (
                    <div className="mt-2 text-xs text-orange-700 bg-orange-50 border border-orange-100 rounded-sm px-3 py-2 flex items-start gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span><strong>Admin note:</strong> {product.adminModerationNotes}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded Detail Panel */}
              {expandedId === product.id && (
                <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-4">
                  {/* Image Strip */}
                  {product.images?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Photos ({product.images.length})</p>
                      <div className="flex gap-2 flex-wrap">
                        {product.images.map((img, i) => (
                          <div key={i} className="w-20 h-20 rounded-sm overflow-hidden bg-gray-200 border border-gray-200">
                            <img src={getImageUrl(img) || ""} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {/* Compliance Info */}
                    {(product.complianceNotes || product.safetyWarnings) && (
                      <div className="col-span-2 bg-yellow-50 border border-yellow-100 rounded-sm p-3 space-y-1">
                        <p className="text-xs font-semibold text-yellow-800 uppercase tracking-wide flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Compliance & Safety
                        </p>
                        {product.complianceNotes && <p className="text-xs text-yellow-700"><strong>Compliance notes:</strong> {product.complianceNotes}</p>}
                        {product.safetyWarnings && <p className="text-xs text-yellow-700"><strong>Safety warnings:</strong> {product.safetyWarnings}</p>}
                      </div>
                    )}

                    {/* Variants */}
                    {product.variants.length > 0 && (
                      <div className="col-span-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Variants</p>
                        <div className="overflow-x-auto rounded-sm border border-gray-200">
                          <table className="w-full text-xs">
                            <thead className="bg-gray-100 text-gray-600">
                              <tr>
                                <th className="px-3 py-2 text-left font-semibold">SKU</th>
                                <th className="px-3 py-2 text-left font-semibold">Price</th>
                                <th className="px-3 py-2 text-left font-semibold">Stock</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                              {product.variants.map(v => (
                                <tr key={v.id}>
                                  <td className="px-3 py-2 font-mono">{v.sku || "—"}</td>
                                  <td className="px-3 py-2">{formatPrice(v.priceCents)}</td>
                                  <td className="px-3 py-2">{v.stock}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="flex gap-2 pt-1">
                    {statusFilter === "PENDING_REVIEW" && (
                      <>
                        <button
                          onClick={() => handleApprove(product.id)}
                          disabled={actionLoading[product.id]}
                          className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4 mr-1.5" />
                          {actionLoading[product.id] ? "Approving..." : "Approve & Publish"}
                        </button>
                        <button
                          onClick={() => setRejectModal({ productId: product.id, title: product.title })}
                          className="inline-flex items-center px-4 py-2 border border-red-200 text-red-600 bg-white hover:bg-red-50 font-semibold rounded-sm text-sm transition-colors"
                        >
                          <XCircle className="w-4 h-4 mr-1.5" />
                          Reject / Request Changes
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Reject / Note Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-sm shadow-xl w-full max-w-lg">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-1">Reject / Request Corrections</h3>
              <p className="text-sm text-gray-500 mb-4 truncate">"{rejectModal.title}"</p>

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note for seller <span className="text-gray-400 font-normal">(optional but recommended)</span>
              </label>
              <textarea
                value={rejectNote}
                onChange={e => setRejectNote(e.target.value)}
                rows={4}
                placeholder="e.g. Product images are blurry. Please upload clear photos. The title doesn't match the description."
                className="block w-full border border-gray-200 rounded-sm p-3 text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent resize-none"
              />

              <div className="flex gap-3 mt-5">
                <button
                  onClick={handleReject}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-sm text-sm transition-colors"
                >
                  Reject Listing
                </button>
                <button
                  onClick={handleRequestCorrections}
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-sm text-sm transition-colors"
                >
                  Send Back to Draft
                </button>
                <button
                  onClick={() => { setRejectModal(null); setRejectNote(""); }}
                  className="px-4 py-2.5 border border-gray-200 text-gray-600 font-semibold rounded-sm text-sm hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
