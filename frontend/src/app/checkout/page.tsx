"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { CreditCard, CheckCircle2, AlertCircle, ShieldCheck, Banknote, Truck, Store, Package } from "lucide-react";
import Link from "next/link";

export default function CheckoutPage() {
  const router = useRouter();
  
  const [shippingAddress, setShippingAddress] = useState({
    street1: "",
    street2: "",
    city: "",
    state: "",
    zipCode: "",
    country: "US"
  });
  
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "CARD">("COD");
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);
  const [quote, setQuote] = useState<{
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    discountCents: number;
    totalAmountCents: number;
  } | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  useEffect(() => {
    if (!cart || !cart.items?.length) return;
    const fetchQuote = async () => {
      setQuoteLoading(true);
      try {
        const res = await api.post('/checkout/quote', { shippingAddress });
        if (res.data.success) {
          setQuote(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch checkout quote', err);
      } finally {
        setQuoteLoading(false);
      }
    };
    fetchQuote();
  }, [cart, shippingAddress.country, shippingAddress.zipCode]);

  useEffect(() => {
    const fetchCartAndAddresses = async () => {
      try {
        const [cartRes, addrRes] = await Promise.all([
          api.get('/cart'),
          api.get('/customer/addresses').catch(() => null)
        ]);
        if (cartRes.data.success && cartRes.data.data.items.length > 0) {
          setCart(cartRes.data.data);
        } else {
          router.push('/cart'); // empty cart, go back
        }
        if (addrRes?.data?.success && Array.isArray(addrRes.data.data) && addrRes.data.data.length > 0) {
          const defaultAddr = addrRes.data.data.find((a: any) => a.isDefault) || addrRes.data.data[0];
          setShippingAddress({
            street1: defaultAddr.street1 || "",
            street2: defaultAddr.street2 || "",
            city: defaultAddr.city || "",
            state: defaultAddr.state || "",
            zipCode: defaultAddr.zipCode || "",
            country: defaultAddr.country || "US"
          });
        }
      } catch (err: any) {
        if (err?.response?.status === 403) {
          router.push('/');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCartAndAddresses();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setShippingAddress({
      ...shippingAddress,
      [e.target.name]: e.target.value
    });
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Country-aware postal code validation
    const zip = shippingAddress.zipCode.trim();
    if (shippingAddress.country === "US" && !/^\d{5}(-\d{4})?$/.test(zip)) {
      setError("Please enter a valid US ZIP code (5 digits or ZIP+4, e.g. 90210).");
      return;
    }

    setProcessing(true);

    try {
      const res = await api.post('/checkout', { shippingAddress, paymentMethod });
      if (res.data.success) {
        const checkoutUrl = res.data.data?.paymentSession?.checkoutUrl;
        if (paymentMethod === "CARD" && checkoutUrl) {
          window.location.href = checkoutUrl;
          return;
        }
        setConfirmedOrder(res.data.data?.masterOrder);
        setSuccess(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to process checkout");
      setProcessing(false);
    }
  };

  if (loading) return null;

  if (success) {
    const sellerOrders = confirmedOrder?.sellerOrders || [];
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-sm shadow-lg border border-gray-100 p-8 max-w-lg w-full">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Order Confirmed!</h1>
            {confirmedOrder?.id && (
              <p className="text-xs text-gray-400 font-mono mt-1">Order #{confirmedOrder.id.slice(0, 8).toUpperCase()}</p>
            )}
          </div>

          {paymentMethod === "COD" ? (
            <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-900 rounded-sm p-4 text-sm text-left space-y-1">
              <p className="font-semibold flex items-center">
                <Banknote className="w-4 h-4 mr-1.5 text-amber-700" /> Cash on Delivery Selected
              </p>
              <p className="text-amber-800 text-xs">
                Your order is confirmed with status <strong>PENDING PAYMENT</strong>. Please have the exact cash amount ready for the delivery courier.
              </p>
            </div>
          ) : (
            <p className="text-gray-500 mb-5 text-sm text-center">
              Your online payment authorization was received. Your items will be dispatched shortly.
            </p>
          )}

          {/* Per-seller sub-order breakdown */}
          {sellerOrders.length > 0 ? (
            <div className="mb-5 space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Your Order — {sellerOrders.length} Seller{sellerOrders.length > 1 ? "s" : ""}</p>
              {sellerOrders.map((so: any) => (
                <div key={so.id} className="bg-gray-50 border border-gray-100 rounded-sm p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Store className="w-3.5 h-3.5 text-green-700" />
                    <span className="text-xs font-semibold text-gray-800">{so.seller?.store?.name || "Marketplace Seller"}</span>
                    <span className="ml-auto text-xs font-bold text-gray-900">${((so.subtotalCents || 0) / 100).toFixed(2)}</span>
                  </div>
                  {so.orderItems?.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-2 text-xs text-gray-600 py-0.5">
                      <Package className="w-3 h-3 text-gray-400 flex-shrink-0" />
                      <span className="flex-1 truncate">{item.product?.title || "Item"}</span>
                      <span>×{item.quantity}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-5 bg-gray-50 rounded-sm p-3 text-xs text-gray-500 text-center">
              Order total: <span className="font-bold text-gray-900">${confirmedOrder ? (confirmedOrder.totalAmountCents / 100).toFixed(2) : "—"}</span>
            </div>
          )}

          <div className="space-y-3">
            <Link href="/profile/orders" className="block w-full py-3.5 px-6 bg-green-800 hover:bg-green-900 text-white font-bold rounded-sm transition-all shadow-sm text-sm text-center">
              View Order in Profile
            </Link>
            <Link href="/" className="block w-full py-3 px-6 border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold rounded-sm transition-all text-sm text-center">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-10 lg:py-12">
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mb-6 sm:mb-8">
          Secure Checkout
        </h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-sm flex items-center mb-6">
            <AlertCircle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          {/* Shipping Form */}
          <div className="lg:w-2/3">
            <form onSubmit={handleCheckout} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-4 py-4 sm:px-8 sm:py-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">Shipping Information</h2>
              </div>
              <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    name="street1"
                    required
                    value={shippingAddress.street1}
                    onChange={handleChange}
                    className="block w-full py-3 px-4 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Apartment, suite, etc. (optional)</label>
                  <input
                    type="text"
                    name="street2"
                    value={shippingAddress.street2}
                    onChange={handleChange}
                    className="block w-full py-3 px-4 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={shippingAddress.city}
                      onChange={handleChange}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                    <input
                      type="text"
                      name="state"
                      required
                      value={shippingAddress.state}
                      onChange={handleChange}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                    <input
                      type="text"
                      name="zipCode"
                      required
                      value={shippingAddress.zipCode}
                      onChange={handleChange}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h3 className="text-base font-bold text-gray-900 mb-4">Select Payment Method</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* COD Option */}
                    <div
                      onClick={() => setPaymentMethod("COD")}
                      className={`cursor-pointer p-4 rounded-sm border-2 transition-all flex items-start gap-3 ${
                        paymentMethod === "COD"
                          ? "border-green-800 bg-green-50/40 shadow-sm"
                          : "border-gray-200 hover:border-gray-300 bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                        className="mt-1 accent-green-800"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-gray-900 text-sm">
                          <Banknote className="w-4 h-4 text-green-700" />
                          Cash on Delivery (COD)
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Pay in cash directly to the courier when your package arrives at your doorstep.
                        </p>
                      </div>
                    </div>

                    {/* Card Option */}
                    <div
                      onClick={() => setPaymentMethod("CARD")}
                      className={`cursor-pointer p-4 rounded-sm border-2 transition-all flex items-start gap-3 ${
                        paymentMethod === "CARD"
                          ? "border-green-800 bg-green-50/40 shadow-sm"
                          : "border-gray-200 hover:border-gray-300 bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "CARD"}
                        onChange={() => setPaymentMethod("CARD")}
                        className="mt-1 accent-green-800"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-gray-900 text-sm">
                          <CreditCard className="w-4 h-4 text-green-700" />
                          Online Card Payment
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Simulated credit/debit card session for instant processing.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
              <div className="px-4 py-4 sm:px-8 sm:py-6 bg-gray-50/50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-gray-500 text-center sm:text-left">
                  {paymentMethod === "COD" ? (
                    <span className="flex items-center text-amber-700 font-medium">
                      <Truck className="w-4 h-4 mr-1 shrink-0" /> Order now, pay upon delivery
                    </span>
                  ) : (
                    <span className="flex items-center text-gray-600">
                      <CreditCard className="w-4 h-4 mr-1 shrink-0" /> Instant online checkout
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={processing}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 sm:py-4 bg-green-800 hover:bg-green-900 text-white font-bold rounded-sm transition-all disabled:opacity-50 text-sm shadow-sm"
                >
                  {processing ? (
                    "Placing Order..."
                  ) : paymentMethod === "COD" ? (
                    <>Confirm COD Order <CheckCircle2 className="w-4 h-4 ml-2" /></>
                  ) : (
                    <>Pay Now <CreditCard className="w-4 h-4 ml-2" /></>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Checkout Summary */}
          <div className="lg:w-1/3">
            <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-5 sm:p-8 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Order Overview</h2>
              
              <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
                {cart?.items.map((item: any) => (
                  <div key={item.id} className="flex justify-between items-center text-sm">
                    <div className="flex items-center">
                      <span className="font-medium text-gray-900 truncate max-w-[150px]">{item.product.title}</span>
                      <span className="text-gray-400 ml-2">x{item.quantity}</span>
                    </div>
                    <span className="font-semibold text-gray-700">${((item.product.priceCents * item.quantity) / 100).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Item Subtotal</span>
                  <span className="font-medium text-gray-900">
                    ${((quote ? quote.subtotalCents : (cart?.items.reduce((sum: number, item: any) => sum + (item.product.priceCents * item.quantity), 0) || 0)) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  {quoteLoading && !quote ? (
                    <span className="text-gray-400">Calculating...</span>
                  ) : quote && quote.shippingCents === 0 ? (
                    <span className="font-medium text-green-600">Free ($0.00)</span>
                  ) : (
                    <span className="font-medium text-gray-900">${((quote?.shippingCents || 0) / 100).toFixed(2)}</span>
                  )}
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Estimated Tax</span>
                  <span className="font-medium text-gray-900">
                    ${((quote?.taxCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                {quote && quote.discountCents > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Discount</span>
                    <span className="font-medium">-${(quote.discountCents / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                  <span className="text-base font-bold text-gray-900">Total to Pay</span>
                  <span className="text-2xl font-black text-green-800">
                    ${((quote ? quote.totalAmountCents : (cart?.items.reduce((sum: number, item: any) => sum + (item.product.priceCents * item.quantity), 0) || 0)) / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mt-8 bg-green-50 text-green-900 p-4 rounded-sm flex text-sm">
                <ShieldCheck className="w-5 h-5 mr-2 flex-shrink-0" />
                <p>This is a simulated checkout environment. No real payment will be processed.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
