"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { 
  Heart, 
  Trash2, 
  ShoppingCart, 
  Package, 
  ArrowLeft, 
  Store, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function WishlistPage() {
  const { isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/wishlist');
      return;
    }
    fetchWishlist();
  }, [isAuthenticated]);

  const fetchWishlist = async () => {
    setLoading(true);
    try {
      const res = await api.get('/wishlist');
      if (res.data.success) {
        setItems(res.data.data);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
        router.push('/login?redirect=/wishlist&expired=1');
        return;
      }
      setError("Failed to load your wishlist.");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: string) => {
    setActionLoading(prev => ({ ...prev, [productId]: true }));
    try {
      const res = await api.delete(`/wishlist/${productId}`);
      if (res.data.success) {
        setItems(prev => prev.filter(item => item.productId !== productId));
        setNotification("Item removed from your wishlist.");
        setTimeout(() => setNotification(""), 3000);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        logout();
        router.push('/login?redirect=/wishlist&expired=1');
        return;
      }
      alert(err.response?.data?.error || "Failed to remove item.");
    } finally {
      setActionLoading(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handleAddToCart = async (product: any) => {
    setActionLoading(prev => ({ ...prev, [`cart_${product.id}`]: true }));
    try {
      const res = await api.post('/cart/add', {
        productId: product.id,
        quantity: 1
      });
      if (res.data.success) {
        setNotification(`Added "${product.title}" to your cart!`);
        setTimeout(() => setNotification(""), 3000);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to add to cart.");
    } finally {
      setActionLoading(prev => ({ ...prev, [`cart_${product.id}`]: false }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 font-sans text-gray-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link href="/profile" className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Account
              </Link>
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
              <Heart className="w-7 h-7 text-red-500 fill-red-500" /> My Saved Wishlist
            </h1>
            <p className="text-sm text-gray-500 mt-1">Keep track of items you love and move them directly to your cart.</p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center text-xs font-semibold text-green-800 hover:text-green-900 border border-green-200 bg-green-50 px-3.5 py-2 rounded-sm transition-colors"
          >
            Explore Marketplace →
          </Link>
        </div>

        {notification && (
          <div className="mb-6 p-4 rounded-sm bg-green-50 text-green-800 border border-green-200 text-sm font-medium flex items-center animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /> {notification}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-sm bg-red-50 text-red-600 border border-red-200 text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2" /> {error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <Heart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Your wishlist is empty</h2>
            <p className="text-gray-500 text-sm max-w-md mx-auto mb-6">
              Found something you like? Click the heart icon on any product card or detail page to save it for later.
            </p>
            <Link
              href="/"
              className="inline-flex items-center px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold text-xs rounded-sm transition-colors"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const product = item.product;
              const isAvailable = product && product.status === 'PUBLISHED' && product.stock > 0;
              const hasNoStock = product && product.stock === 0;

              return (
                <div key={item.id} className="bg-white border border-gray-100 rounded-sm shadow-xs overflow-hidden flex flex-col justify-between group hover:shadow-md transition-shadow">
                  <div>
                    {/* Image */}
                    <div className="h-52 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                      {product?.images?.[0] ? (
                        <img
                          src={product.images[0].startsWith('http') ? product.images[0] : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${product.images[0]}`}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package className="w-12 h-12 text-gray-300" />
                      )}

                      {/* Stock badge */}
                      <div className="absolute top-3 left-3">
                        {isAvailable ? (
                          <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                            In Stock
                          </span>
                        ) : hasNoStock ? (
                          <span className="bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                            Out of Stock
                          </span>
                        ) : (
                          <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                            Unavailable
                          </span>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => handleRemove(product.id)}
                        disabled={actionLoading[product.id]}
                        className="absolute top-3 right-3 p-1.5 bg-white/90 hover:bg-white text-gray-400 hover:text-red-600 rounded-full shadow-xs transition-colors"
                        title="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Details */}
                    <div className="p-4">
                      {product?.category?.name && (
                        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                          {product.category.name}
                        </p>
                      )}
                      <Link href={`/product/${product.id}`} className="block">
                        <h3 className="text-sm font-bold text-gray-900 line-clamp-2 hover:text-green-800 transition-colors">
                          {product.title}
                        </h3>
                      </Link>

                      {product?.seller?.store?.name && (
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <Store className="w-3 h-3 text-green-700" />
                          <span>{product.seller.store.name}</span>
                        </p>
                      )}

                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-lg font-black text-gray-900">
                          ${(product.priceCents / 100).toFixed(2)}
                        </span>
                        {product.originalPriceCents && product.originalPriceCents > product.priceCents && (
                          <span className="text-xs text-gray-400 line-through">
                            ${(product.originalPriceCents / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-4 pt-0 border-t border-gray-50 mt-2">
                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={!isAvailable || actionLoading[`cart_${product.id}`]}
                      className="w-full py-2 px-3 bg-green-800 hover:bg-green-900 text-white text-xs font-bold rounded-sm transition-colors flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      {actionLoading[`cart_${product.id}`] ? "Adding..." : isAvailable ? "Move to Cart" : "Unavailable"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
