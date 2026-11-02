"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { ShieldAlert, Eye, EyeOff, RefreshCw, Package, Store, Star } from "lucide-react";

type Tab = "reviews" | "products" | "stores";

interface Review {
  id: string;
  rating: number;
  title?: string;
  body: string;
  isModerated: boolean;
  moderationReason?: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
  product: { id: string; name: string };
}

interface Product {
  id: string;
  name: string;
  status: string;
  price: number;
  store: { id: string; name: string };
}

interface StoreRecord {
  id: string;
  name: string;
  status: string;
  seller?: { id: string; email: string };
}

export default function AdminModerationPage() {
  const [activeTab, setActiveTab] = useState<Tab>("reviews");

  // --- Reviews ---
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewFilter, setReviewFilter] = useState<"all" | "visible" | "hidden">("all");
  const [moderatingReviewId, setModeratingReviewId] = useState<string | null>(null);
  const [moderateReason, setModerateReason] = useState("");
  const [moderateAction, setModerateAction] = useState<"hide" | "restore">("hide");

  // --- Products ---
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productPage, setProductPage] = useState(1);
  const [productTotalPages, setProductTotalPages] = useState(1);
  const [productStatus, setProductStatus] = useState("");

  // --- Stores ---
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [storePage, setStorePage] = useState(1);
  const [storeTotalPages, setStoreTotalPages] = useState(1);

  // ---- Fetch Reviews ----
  const fetchReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError("");
    try {
      const params: Record<string, any> = { page: reviewPage, limit: 15 };
      if (reviewFilter === "hidden") params.isModerated = "true";
      if (reviewFilter === "visible") params.isModerated = "false";
      const res = await api.get("/admin/moderation/reviews", { params });
      if (res.data.success) {
        setReviews(res.data.data.reviews || []);
        setReviewTotalPages(res.data.data.totalPages || 1);
      }
    } catch (err: any) {
      setReviewsError(err.response?.data?.error || "Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  }, [reviewPage, reviewFilter]);

  // ---- Fetch Products ----
  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const params: Record<string, any> = { page: productPage, limit: 15 };
      if (productStatus) params.status = productStatus;
      const res = await api.get("/admin/moderation/products", { params });
      if (res.data.success) {
        setProducts(res.data.data.products || []);
        setProductTotalPages(res.data.data.totalPages || 1);
      }
    } catch {
      // handled silently
    } finally {
      setProductsLoading(false);
    }
  }, [productPage, productStatus]);

  // ---- Fetch Stores ----
  const fetchStores = useCallback(async () => {
    setStoresLoading(true);
    try {
      const res = await api.get("/admin/moderation/stores", { params: { page: storePage, limit: 15 } });
      if (res.data.success) {
        setStores(res.data.data.stores || []);
        setStoreTotalPages(res.data.data.totalPages || 1);
      }
    } catch {
      // handled silently
    } finally {
      setStoresLoading(false);
    }
  }, [storePage]);

  useEffect(() => {
    if (activeTab === "reviews") fetchReviews();
    else if (activeTab === "products") fetchProducts();
    else fetchStores();
  }, [activeTab, fetchReviews, fetchProducts, fetchStores]);

  // ---- Moderate Review ----
  const handleModerateReview = async (reviewId: string, action: "hide" | "restore", reason = "") => {
    try {
      await api.patch(`/admin/moderation/reviews/${reviewId}`, { action, reason });
      fetchReviews();
    } catch (err: any) {
      alert(err.response?.data?.error || "Action failed");
    }
  };

  // ---- Moderate Product ----
  const handleModerateProduct = async (productId: string, status: string) => {
    try {
      await api.patch(`/admin/moderation/products/${productId}`, { status });
      fetchProducts();
    } catch (err: any) {
      alert(err.response?.data?.error || "Action failed");
    }
  };

  // ---- Moderate Store ----
  const handleModerateStore = async (storeId: string, status: string) => {
    try {
      await api.patch(`/admin/moderation/stores/${storeId}`, { status });
      fetchStores();
    } catch (err: any) {
      alert(err.response?.data?.error || "Action failed");
    }
  };

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "reviews", label: "Reviews", icon: <Star className="w-4 h-4" /> },
    { key: "products", label: "Products", icon: <Package className="w-4 h-4" /> },
    { key: "stores", label: "Stores", icon: <Store className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-red-100 rounded-lg">
          <ShieldAlert className="w-6 h-6 text-red-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Moderation</h1>
          <p className="text-sm text-gray-500">Manage reviews, products, and store visibility</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ---- REVIEWS TAB ---- */}
      {activeTab === "reviews" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {(["all", "visible", "hidden"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => { setReviewFilter(f); setReviewPage(1); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    reviewFilter === f ? "bg-gray-900 text-white border-gray-900" : "border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <button onClick={fetchReviews} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {reviewsLoading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : reviewsError ? (
            <div className="text-center py-12 text-red-500">{reviewsError}</div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No reviews found.</div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className={`bg-white border rounded-lg p-4 ${review.isModerated ? "border-red-200 bg-red-50" : "border-gray-200"}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900 text-sm">{review.user?.name || "Unknown"}</span>
                        <span className="text-xs text-gray-400">{review.user?.email}</span>
                        <span className="flex items-center gap-0.5 text-xs text-yellow-600 font-medium">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" /> {review.rating}/5
                        </span>
                        {review.isModerated && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-medium">Hidden</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mb-1">Product: {review.product?.name}</p>
                      {review.title && <p className="font-medium text-sm text-gray-800 mb-1">{review.title}</p>}
                      <p className="text-sm text-gray-700 line-clamp-3">{review.body}</p>
                      {review.isModerated && review.moderationReason && (
                        <p className="mt-1 text-xs text-red-600">Reason: {review.moderationReason}</p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      {review.isModerated ? (
                        <button
                          onClick={() => handleModerateReview(review.id, "restore")}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium hover:bg-green-100 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Restore
                        </button>
                      ) : (
                        <button
                          onClick={() => { setModeratingReviewId(review.id); setModerateAction("hide"); setModerateReason(""); }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Hide
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Hide reason modal inline */}
                  {moderatingReviewId === review.id && moderateAction === "hide" && (
                    <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <label className="block text-xs font-medium text-gray-700 mb-1">Reason for hiding (optional)</label>
                      <input
                        type="text"
                        value={moderateReason}
                        onChange={(e) => setModerateReason(e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        placeholder="e.g. Violates community guidelines"
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => { handleModerateReview(review.id, "hide", moderateReason); setModeratingReviewId(null); }}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs font-medium hover:bg-red-700"
                        >
                          Confirm Hide
                        </button>
                        <button
                          onClick={() => setModeratingReviewId(null)}
                          className="px-3 py-1.5 bg-white text-gray-600 border border-gray-300 rounded-md text-xs font-medium hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {reviewTotalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button onClick={() => setReviewPage((p) => Math.max(1, p - 1))} disabled={reviewPage === 1} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Prev</button>
              <span className="px-3 py-1.5 text-sm text-gray-600">Page {reviewPage} / {reviewTotalPages}</span>
              <button onClick={() => setReviewPage((p) => Math.min(reviewTotalPages, p + 1))} disabled={reviewPage === reviewTotalPages} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}

      {/* ---- PRODUCTS TAB ---- */}
      {activeTab === "products" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {["", "ACTIVE", "INACTIVE", "SUSPENDED"].map((s) => (
                <button
                  key={s}
                  onClick={() => { setProductStatus(s); setProductPage(1); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    productStatus === s ? "bg-gray-900 text-white border-gray-900" : "border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {s || "All"}
                </button>
              ))}
            </div>
            <button onClick={fetchProducts} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {productsLoading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No products found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 font-medium">Store</th>
                    <th className="pb-2 font-medium">Price</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium text-gray-900">{product.name}</td>
                      <td className="py-3 pr-4 text-gray-600">{product.store?.name}</td>
                      <td className="py-3 pr-4 text-gray-700">PKR {(product.price / 100).toLocaleString()}</td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          product.status === "ACTIVE" ? "bg-green-100 text-green-700" :
                          product.status === "SUSPENDED" ? "bg-red-100 text-red-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>
                          {product.status}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {product.status !== "ACTIVE" && (
                            <button onClick={() => handleModerateProduct(product.id, "ACTIVE")} className="px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-xs hover:bg-green-100">Activate</button>
                          )}
                          {product.status !== "SUSPENDED" && (
                            <button onClick={() => handleModerateProduct(product.id, "SUSPENDED")} className="px-2 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-xs hover:bg-red-100">Suspend</button>
                          )}
                          {product.status !== "INACTIVE" && (
                            <button onClick={() => handleModerateProduct(product.id, "INACTIVE")} className="px-2 py-1 bg-gray-50 text-gray-700 border border-gray-200 rounded text-xs hover:bg-gray-100">Deactivate</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {productTotalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button onClick={() => setProductPage((p) => Math.max(1, p - 1))} disabled={productPage === 1} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Prev</button>
              <span className="px-3 py-1.5 text-sm text-gray-600">Page {productPage} / {productTotalPages}</span>
              <button onClick={() => setProductPage((p) => Math.min(productTotalPages, p + 1))} disabled={productPage === productTotalPages} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}

      {/* ---- STORES TAB ---- */}
      {activeTab === "stores" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-gray-700">All Stores</h2>
            <button onClick={fetchStores} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {storesLoading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : stores.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No stores found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b">
                    <th className="pb-2 font-medium">Store Name</th>
                    <th className="pb-2 font-medium">Seller</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store) => (
                    <tr key={store.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium text-gray-900">{store.name}</td>
                      <td className="py-3 pr-4 text-gray-600">{store.seller?.email || "—"}</td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          store.status === "ACTIVE" ? "bg-green-100 text-green-700" :
                          store.status === "SUSPENDED" ? "bg-red-100 text-red-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>
                          {store.status}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {store.status !== "ACTIVE" && (
                            <button onClick={() => handleModerateStore(store.id, "ACTIVE")} className="px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-xs hover:bg-green-100">Activate</button>
                          )}
                          {store.status !== "SUSPENDED" && (
                            <button onClick={() => handleModerateStore(store.id, "SUSPENDED")} className="px-2 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-xs hover:bg-red-100">Suspend</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {storeTotalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button onClick={() => setStorePage((p) => Math.max(1, p - 1))} disabled={storePage === 1} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Prev</button>
              <span className="px-3 py-1.5 text-sm text-gray-600">Page {storePage} / {storeTotalPages}</span>
              <button onClick={() => setStorePage((p) => Math.min(storeTotalPages, p + 1))} disabled={storePage === storeTotalPages} className="px-3 py-1.5 border rounded text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
