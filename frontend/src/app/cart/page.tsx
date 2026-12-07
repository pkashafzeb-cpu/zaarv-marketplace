"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Trash2, ArrowRight, ShoppingCart, ShoppingBag, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function CartPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchCart();
  }, [isAuthenticated, router]);

  const fetchCart = async () => {
    try {
      const res = await api.get('/cart');
      if (res.data.success) {
        setCart(res.data.data);
      }
    } catch (err: any) {
      if (err?.response?.status === 403) {
        // User is not a CUSTOMER — they shouldn't be on the cart page
        router.push('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const updateQuantity = async (itemId: string, newQty: number) => {
    if (newQty < 1 || updatingId) return;
    setUpdatingId(itemId);
    try {
      const res = await api.put(`/cart/items/${itemId}`, { quantity: newQty });
      if (res.data.success) {
        setCart(res.data.data);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || "Failed to update quantity");
    } finally {
      setUpdatingId(null);
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      await api.delete(`/cart/item/${itemId}`);
      fetchCart(); // refresh cart
    } catch (err: any) {
      alert(err?.response?.data?.error || "Failed to remove item");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  const hasItems = cart && cart.items && cart.items.length > 0;
  const subtotalCents = hasItems ? cart.items.reduce((sum: number, item: any) => sum + (item.product.priceCents * item.quantity), 0) : 0;

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-10 lg:py-12">
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mb-6 sm:mb-8">
          Your Shopping Cart
        </h1>

        {!hasItems ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-8 sm:p-16 text-center">
            <ShoppingCart className="w-16 h-16 sm:w-20 sm:h-20 text-gray-200 mx-auto mb-4 sm:mb-6" />
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6 sm:mb-8 max-w-md mx-auto text-xs sm:text-sm">Looks like you haven't added any items to your cart yet. Discover unique products from our sellers!</p>
            <Link href="/" className="inline-flex items-center px-6 py-3.5 sm:px-8 sm:py-4 bg-green-800 hover:bg-green-900 text-white font-bold rounded-sm transition-colors text-sm">
              Continue Shopping <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            {/* Cart Items List */}
            <div className="lg:w-2/3 space-y-3 sm:space-y-4">
              {cart.items.map((item: any) => {
                const imgSrc = item.product?.images?.[0]
                  ? (item.product.images[0].startsWith('http')
                      ? item.product.images[0]
                      : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://zaarv-marketplace.onrender.com'}${item.product.images[0]}`)
                  : null;

                return (
                  <div key={item.id} className="bg-white rounded-sm border border-gray-100 shadow-sm p-4 sm:p-6 flex items-center gap-4 sm:gap-6">
                    <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gray-50 border border-gray-100 rounded-sm flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.product?.title || "Product"}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60";
                          }}
                        />
                      ) : (
                        <ShoppingBag className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1 truncate">{item.product?.title}</h3>
                      {item.variantLabel && (
                        <p className="text-xs font-medium text-green-800 mb-1">
                          {item.variantLabel}{item.variantSku ? ` · SKU: ${item.variantSku}` : ""}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mb-2 truncate">Sold by: {item.product?.seller?.store?.name || "Independent Maker"}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-base sm:text-lg font-black text-gray-900">
                          ${(((item.variantPriceCents ?? item.product?.priceCents) || 0) / 100).toFixed(2)}
                        </span>
                        <div className="inline-flex items-center border border-gray-200 rounded-sm bg-gray-50">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.product?.title}`}
                            disabled={item.quantity <= 1 || updatingId === item.id}
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-2.5 py-1 text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="px-3 py-1 text-xs font-semibold text-gray-900 min-w-[2rem] text-center">
                            {updatingId === item.id ? "..." : item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.product?.title}`}
                            disabled={updatingId === item.id}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-2.5 py-1 text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => removeItem(item.id)}
                      className="p-2 sm:p-3 text-red-500 hover:bg-red-50 rounded-sm transition-colors flex-shrink-0"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="lg:w-1/3">
              <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-5 sm:p-8 sticky top-24">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>
                
                <div className="space-y-4 text-sm mb-6">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-gray-900">${(subtotalCents / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Shipping Estimate</span>
                    <span className="font-medium text-gray-900">Calculated at checkout</span>
                  </div>
                  <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
                    <span className="text-base font-bold text-gray-900">Estimated Total</span>
                    <span className="text-2xl font-black text-green-800">${(subtotalCents / 100).toFixed(2)}</span>
                  </div>
                </div>

                <Link 
                  href="/checkout"
                  className="w-full py-4 px-8 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-sm transition-all flex items-center justify-center shadow-sm hover:shadow-md mb-4"
                >
                  Proceed to Checkout <ArrowRight className="w-5 h-5 ml-2" />
                </Link>

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-gray-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" /> Secure and Encrypted Checkout
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
