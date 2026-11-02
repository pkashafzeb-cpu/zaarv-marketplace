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
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-8">
          Your Shopping Cart
        </h1>

        {!hasItems ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <ShoppingCart className="w-20 h-20 text-gray-200 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">Looks like you haven't added any items to your cart yet. Discover unique products from our sellers!</p>
            <Link href="/" className="inline-flex items-center px-8 py-4 bg-green-800 hover:bg-green-900 text-white font-bold rounded-sm transition-colors">
              Continue Shopping <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Cart Items List */}
            <div className="lg:w-2/3 space-y-4">
              {cart.items.map((item: any) => (
                <div key={item.id} className="bg-white rounded-sm border border-gray-100 shadow-sm p-6 flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-24 h-24 bg-gray-100 rounded-sm flex items-center justify-center flex-shrink-0">
                    <ShoppingBag className="w-8 h-8 text-gray-400" />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{item.product.title}</h3>
                    <p className="text-sm text-gray-500 mb-2">Sold by: Seller Store</p>
                    <div className="flex items-center justify-center sm:justify-start gap-4">
                      <span className="text-lg font-black text-gray-900">${(item.product.priceCents / 100).toFixed(2)}</span>
                      <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">Qty: {item.quantity}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="p-3 text-red-500 hover:bg-red-50 rounded-sm transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:w-1/3">
              <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-8 sticky top-24">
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
