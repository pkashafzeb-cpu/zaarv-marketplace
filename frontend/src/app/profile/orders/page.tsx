"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, ShieldAlert, X, Send, Store, Banknote, CreditCard, Star } from "lucide-react";
import Link from "next/link";

const IMAGE_BASE = "https://zaarv-marketplace.onrender.com";

// 4-step shipment milestone stepper
const MILESTONES = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
type Milestone = typeof MILESTONES[number];

const milestoneLabel: Record<Milestone, string> = {
  CONFIRMED: "Confirmed",
  PROCESSING: "Packing",
  SHIPPED: "In Transit",
  DELIVERED: "Delivered",
};

function ShipmentStepper({ status }: { status: string }) {
  const statusToIdx: Record<string, number> = {
    PENDING_PAYMENT: 0,
    PAID: 0,
    PROCESSING: 1,
    SHIPPED: 2,
    DELIVERED: 3,
    CANCELLED: -1,
  };
  const activeIdx = statusToIdx[status] ?? 0;

  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-sm border border-red-100">
        <AlertCircle className="w-3.5 h-3.5" /> Sub-order cancelled
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0 mt-3 mb-1">
      {MILESTONES.map((m, i) => {
        const done = i < activeIdx;
        const active = i === activeIdx;
        return (
          <div key={m} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-shrink-0">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                  done
                    ? "bg-green-700 border-green-700"
                    : active
                    ? "bg-white border-green-700"
                    : "bg-white border-gray-200"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                ) : (
                  <div
                    className={`w-2 h-2 rounded-full ${active ? "bg-green-700" : "bg-gray-200"}`}
                  />
                )}
              </div>
              <span
                className={`text-[10px] mt-1 font-semibold text-center leading-tight ${
                  done || active ? "text-green-800" : "text-gray-400"
                }`}
              >
                {milestoneLabel[m]}
              </span>
            </div>
            {i < MILESTONES.length - 1 && (
              <div
                className={`h-0.5 flex-1 mx-1 mt-[-12px] transition-all ${
                  i < activeIdx ? "bg-green-700" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

type FilterTab = "ALL" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "ALL", label: "All Orders" },
  { key: "IN_TRANSIT", label: "In Transit" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");

  const [disputeModal, setDisputeModal] = useState<{
    isOpen: boolean;
    sellerOrderId: string;
    productTitle: string;
    sellerName: string;
  } | null>(null);

  const [disputeReason, setDisputeReason] = useState("Damaged or Broken Item");
  const [disputeNotes, setDisputeNotes] = useState("");
  const [disputeEvidence, setDisputeEvidence] = useState("");
  const [disputeFile, setDisputeFile] = useState<File | null>(null);
  const [disputePreview, setDisputePreview] = useState<string | null>(null);
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/my-orders');
      if (res.data.success) {
        const raw = res.data.data;
        const list = Array.isArray(raw) ? raw : (raw?.orders || []);
        setOrders(list);
      }
    } catch (err) {
      setError("Failed to load your orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm("Are you sure you want to cancel this order? This cannot be undone and your payment will be refunded.")) return;
    try {
      const res = await api.post(`/orders/my-orders/${orderId}/cancel`);
      if (res.data.success) {
        alert("Order cancelled successfully.");
        fetchOrders();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to cancel order.");
    }
  };

  const handleOpenDispute = (sellerOrderId: string, productTitle: string, sellerName: string) => {
    setDisputeModal({ isOpen: true, sellerOrderId, productTitle, sellerName });
    setDisputeReason("Damaged or Broken Item");
    setDisputeNotes("");
    setDisputeEvidence("");
    setDisputeFile(null);
    setDisputePreview(null);
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeModal) return;
    setDisputeSubmitting(true);
    try {
      const fullReason = `${disputeReason}: ${disputeNotes}`;
      const formData = new FormData();
      formData.append('sellerOrderId', disputeModal.sellerOrderId);
      formData.append('reason', fullReason);
      if (disputeFile) {
        formData.append('evidence', disputeFile);
      } else if (disputeEvidence) {
        formData.append('evidenceUrl', disputeEvidence);
      }
      const res = await api.post('/disputes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        alert("Dispute & return request opened successfully! The admin and seller have been alerted.");
        setDisputeModal(null);
        fetchOrders();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to submit dispute.");
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'DELIVERED': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'SHIPPED': return <Truck className="w-5 h-5 text-purple-700" />;
      case 'PROCESSING': return <Package className="w-5 h-5 text-blue-700" />;
      case 'CANCELLED': return <AlertCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-amber-500" />;
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "IN_TRANSIT") return ["PAID", "PROCESSING", "SHIPPED"].includes(order.paymentStatus);
    if (activeFilter === "DELIVERED") return order.paymentStatus === "DELIVERED";
    if (activeFilter === "CANCELLED") return order.paymentStatus === "CANCELLED";
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-10 lg:py-12">
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">Your Orders</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">Track packages, manage deliveries, or open returns and disputes.</p>
          </div>
          <Link href="/" className="text-xs sm:text-sm font-semibold text-green-800 hover:text-green-900">
            Continue Shopping →
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1 bg-white border border-gray-100 rounded-sm p-1 mb-6 shadow-sm w-fit max-w-full overflow-x-auto no-scrollbar">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-sm transition-all ${
                activeFilter === tab.key
                  ? "bg-green-800 text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => { setError(""); setLoading(true); fetchOrders(); }}
              className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-sm hover:bg-red-700 self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {orders.length === 0 ? "No orders yet" : "No orders in this category"}
            </h2>
            <p className="text-gray-500">
              {orders.length === 0
                ? "You haven't placed any orders. Start browsing our catalog!"
                : "Try a different filter tab above."}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 bg-gray-50/70 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Order Placed</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Total Amount</p>
                    <p className="text-sm font-bold text-gray-900">${(order.totalAmountCents / 100).toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Payment Method</p>
                    <p className="text-xs font-semibold text-gray-800 flex items-center">
                      {order.paymentMethod === "COD" ? (
                        <><Banknote className="w-3.5 h-3.5 mr-1 text-amber-700" /> Cash on Delivery</>
                      ) : (
                        <><CreditCard className="w-3.5 h-3.5 mr-1 text-blue-700" /> Card Payment</>
                      )}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Order ID</p>
                    <p className="text-sm font-mono text-gray-600">{order.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                </div>

                <div className="p-6">
                  {/* Status Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(order.paymentStatus)}
                      <div>
                        <h3 className="text-base font-bold text-gray-900">{order.paymentStatus.replace(/_/g, ' ')}</h3>
                        <p className="text-xs text-gray-500">
                          {order.paymentStatus === 'PENDING_PAYMENT' && (
                            order.paymentMethod === 'COD'
                              ? "Cash on Delivery: Pay the courier upon delivery."
                              : "Card authorization received. Awaiting payment capture."
                          )}
                          {order.paymentStatus === 'PAID' && "Payment confirmed. Items being prepared."}
                          {order.paymentStatus === 'PROCESSING' && "The sellers are packing your order."}
                          {order.paymentStatus === 'SHIPPED' && "Items are in transit to your address."}
                          {order.paymentStatus === 'DELIVERED' && "Order delivered. Enjoy your purchase!"}
                          {order.paymentStatus === 'CANCELLED' && "This order was cancelled."}
                        </p>
                      </div>
                    </div>
                    {['PENDING_PAYMENT', 'PAID', 'PROCESSING'].includes(order.paymentStatus) && (
                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        className="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-sm transition-colors border border-red-200"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>

                  {/* Seller Sub-Orders */}
                  <div className="space-y-6">
                    {order.sellerOrders?.map((sellerOrder: any) => (
                      <div key={sellerOrder.id} className="border border-gray-100 rounded-sm p-4 bg-gray-50/30">
                        {/* Sub-order header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-gray-100 text-xs">
                          <span className="font-semibold text-gray-700 flex items-center">
                            <Store className="w-3.5 h-3.5 mr-1 text-green-700" />
                            {sellerOrder.seller?.store?.name || "Marketplace Seller"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400 font-mono">#{sellerOrder.id.slice(0, 6)}</span>
                            <button
                              onClick={() => handleOpenDispute(
                                sellerOrder.id,
                                sellerOrder.orderItems?.[0]?.product?.title || "Items",
                                sellerOrder.seller?.store?.name || "Seller"
                              )}
                              className="inline-flex items-center text-xs font-medium text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-sm border border-amber-200 transition-colors"
                            >
                              <ShieldAlert className="w-3 h-3 mr-1" />
                              Report Issue
                            </button>
                          </div>
                        </div>

                        {/* 4-Step Shipment Stepper */}
                        <ShipmentStepper status={sellerOrder.status || "PAID"} />

                        {/* Order Items */}
                        <div className="space-y-3 mt-4">
                          {sellerOrder.orderItems?.map((item: any) => {
                            const imgSrc = item.product?.images?.[0]
                              ? `${IMAGE_BASE}${item.product.images[0]}`
                              : null;
                            return (
                              <div key={item.id} className="flex items-center gap-4 bg-white p-2.5 rounded-sm border border-gray-100">
                                <div className="w-12 h-12 bg-gray-100 rounded-sm flex items-center justify-center flex-shrink-0 overflow-hidden">
                                  {imgSrc ? (
                                    <img
                                      src={imgSrc}
                                      alt={item.product?.title || "Product"}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).style.display = "none";
                                      }}
                                    />
                                  ) : (
                                    <Package className="w-5 h-5 text-gray-400" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-semibold text-gray-900 truncate">
                                    {item.product?.title || "Product"}
                                  </h4>
                                  <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                                </div>
                                <div className="text-sm font-bold text-gray-900">
                                  ${((item.priceAtPurchase * item.quantity) / 100).toFixed(2)}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Tracking info */}
                        {sellerOrder.shipments && sellerOrder.shipments.length > 0 && (
                          <div className="mt-3 pt-2 text-xs text-purple-700 flex flex-wrap items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Carrier: <strong>{sellerOrder.shipments[0].carrier || 'Standard'}</strong></span>
                            <span>• Tracking: <strong className="font-mono">{sellerOrder.shipments[0].trackingNumber || 'Pending'}</strong></span>
                            <span>• Status: <strong>{sellerOrder.shipments[0].status}</strong></span>
                          </div>
                        )}

                        {/* Leave a Review — only on DELIVERED sub-orders */}
                        {sellerOrder.status === 'DELIVERED' && sellerOrder.orderItems?.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                            {sellerOrder.orderItems.map((item: any) =>
                              item.product?.id ? (
                                <Link
                                  key={item.id}
                                  href={`/product/${item.product.id}#reviews`}
                                  className="inline-flex items-center text-xs font-semibold text-green-800 hover:text-green-900 bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-sm border border-green-200 transition-colors"
                                >
                                  <Star className="w-3 h-3 mr-1 fill-green-700 text-green-700" />
                                  Review: {item.product.title?.slice(0, 22)}{(item.product.title?.length || 0) > 22 ? "…" : ""}
                                </Link>
                              ) : null
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dispute Modal */}
        {disputeModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-sm shadow-xl max-w-lg w-full overflow-hidden">
              <div className="px-6 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-700" />
                  <h3 className="font-bold text-gray-900">Report Issue or Request Return</h3>
                </div>
                <button onClick={() => setDisputeModal(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitDispute} className="p-6 space-y-4">
                <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-sm border border-gray-100">
                  <p><strong>Store:</strong> {disputeModal.sellerName}</p>
                  <p><strong>Item(s):</strong> {disputeModal.productTitle}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Issue Category *</label>
                  <select
                    value={disputeReason}
                    onChange={e => setDisputeReason(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-sm py-2 px-3 focus:outline-none focus:ring-2 focus:ring-green-800 bg-white"
                  >
                    <option value="Damaged or Broken Item">Damaged or Broken Item</option>
                    <option value="Wrong Item Received">Wrong Item Received</option>
                    <option value="Item Not as Described">Item Not as Described</option>
                    <option value="Package Missing / Not Received">Package Missing / Not Received</option>
                    <option value="Defective or Not Working">Defective or Not Working</option>
                    <option value="Return / Refund Request">Return / Refund Request</option>
                    <option value="Other Issue">Other Issue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Detailed Explanation *</label>
                  <textarea
                    required
                    rows={4}
                    value={disputeNotes}
                    onChange={e => setDisputeNotes(e.target.value)}
                    placeholder="Describe what happened with your order..."
                    className="w-full text-sm border border-gray-200 rounded-sm p-3 focus:outline-none focus:ring-2 focus:ring-green-800 bg-gray-50 focus:bg-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Photo / Evidence URL (Optional)</label>
                  <label htmlFor="dispute-photo-file" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Attach Photo Evidence (Optional · JPG, PNG, WebP up to 10MB)
                  </label>
                  <input
                    id="dispute-photo-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 10 * 1024 * 1024) {
                        alert("File size must be under 10MB.");
                        return;
                      }
                      setDisputeFile(file);
                      setDisputePreview(URL.createObjectURL(file));
                    }}
                    className="w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border-0 file:text-xs file:font-semibold file:bg-green-50 file:text-green-800 hover:file:bg-green-100 mb-2"
                  />
                  {disputePreview && (
                    <div className="relative inline-block mb-2">
                      <img src={disputePreview} alt="Dispute evidence preview" className="h-20 w-20 object-cover rounded-sm border border-gray-200" />
                      <button
                        type="button"
                        aria-label="Remove selected photo"
                        onClick={() => { setDisputeFile(null); setDisputePreview(null); }}
                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  )}
                  <input
                    type="url"
                    aria-label="Or paste evidence image URL"
                    value={disputeEvidence}
                    onChange={e => setDisputeEvidence(e.target.value)}
                    placeholder="Or paste photo URL (https://...)"
                    className="w-full text-sm border border-gray-200 rounded-sm py-2 px-3 focus:outline-none focus:ring-2 focus:ring-green-800 bg-gray-50 focus:bg-white"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setDisputeModal(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 rounded-sm text-xs font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={disputeSubmitting}
                    className="inline-flex items-center px-5 py-2 bg-green-800 hover:bg-green-900 text-white rounded-sm text-xs font-semibold disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 mr-1.5" />
                    {disputeSubmitting ? "Submitting..." : "Submit Dispute"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
