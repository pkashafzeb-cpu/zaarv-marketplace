"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, ShieldAlert, X, Send, Store, Banknote, CreditCard } from "lucide-react";
import Link from "next/link";

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Dispute modal state
  const [disputeModal, setDisputeModal] = useState<{
    isOpen: boolean;
    sellerOrderId: string;
    productTitle: string;
    sellerName: string;
  } | null>(null);

  const [disputeReason, setDisputeReason] = useState("Damaged or Broken Item");
  const [disputeNotes, setDisputeNotes] = useState("");
  const [disputeEvidence, setDisputeEvidence] = useState("");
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
    setDisputeModal({
      isOpen: true,
      sellerOrderId,
      productTitle,
      sellerName
    });
    setDisputeReason("Damaged or Broken Item");
    setDisputeNotes("");
    setDisputeEvidence("");
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeModal) return;

    setDisputeSubmitting(true);
    try {
      const fullReason = `${disputeReason}: ${disputeNotes}`;
      const res = await api.post('/disputes', {
        sellerOrderId: disputeModal.sellerOrderId,
        reason: fullReason,
        evidenceUrl: disputeEvidence || undefined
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Your Orders</h1>
            <p className="text-sm text-gray-500 mt-1">Track packages, manage deliveries, or open returns and disputes.</p>
          </div>
          <Link href="/" className="text-sm font-semibold text-green-800 hover:text-green-900">
            Continue Shopping →
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center mb-6">
            <AlertCircle className="w-5 h-5 mr-2" /> {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No orders yet</h2>
            <p className="text-gray-500">You haven't placed any orders. Start browsing our catalog!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 bg-gray-50/70 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Order Placed</p>
                    <p className="text-sm font-semibold text-gray-900">{new Date(order.createdAt).toLocaleDateString()}</p>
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
                        <h3 className="text-base font-bold text-gray-900">{order.paymentStatus.replace('_', ' ')}</h3>
                        <p className="text-xs text-gray-500">
                          {order.paymentStatus === 'PENDING_PAYMENT' && "Awaiting payment settlement (COD will be paid on delivery)."}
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

                  {/* Seller-Specific Sub-Orders */}
                  <div className="space-y-6">
                    {order.sellerOrders?.map((sellerOrder: any) => (
                      <div key={sellerOrder.id} className="border border-gray-100 rounded-sm p-4 bg-gray-50/30">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-gray-100 text-xs">
                          <span className="font-semibold text-gray-700 flex items-center">
                            <Store className="w-3.5 h-3.5 mr-1 text-green-700" />
                            Store: {sellerOrder.seller?.store?.name || "Marketplace Seller"}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400 font-mono">Sub-Order: #{sellerOrder.id.slice(0, 6)}</span>
                            {/* Dispute / Issue Button */}
                            <button
                              onClick={() => handleOpenDispute(
                                sellerOrder.id,
                                sellerOrder.orderItems?.[0]?.product?.title || "Items",
                                sellerOrder.seller?.store?.name || "Seller"
                              )}
                              className="inline-flex items-center text-xs font-medium text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-sm border border-amber-200 transition-colors"
                            >
                              <ShieldAlert className="w-3 h-3 mr-1" />
                              Report Issue / Return
                            </button>
                          </div>
                        </div>

                        {/* Order Items */}
                        <div className="space-y-3">
                          {sellerOrder.orderItems?.map((item: any) => (
                            <div key={item.id} className="flex items-center gap-4 bg-white p-2.5 rounded-sm border border-gray-100">
                              <div className="w-12 h-12 bg-gray-100 rounded-sm flex items-center justify-center flex-shrink-0">
                                <Package className="w-5 h-5 text-gray-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-semibold text-gray-900 truncate">
                                  {item.product?.title || "Product"}
                                </h4>
                                <p className="text-xs text-gray-400">Quantity: {item.quantity}</p>
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                ${((item.priceAtPurchase * item.quantity) / 100).toFixed(2)}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Tracking info if any */}
                        {sellerOrder.shipments && sellerOrder.shipments.length > 0 && (
                          <div className="mt-3 pt-2 text-xs text-purple-700 flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Carrier: <strong>{sellerOrder.shipments[0].carrier || 'Standard'}</strong></span>
                            <span>• Tracking: <strong className="font-mono">{sellerOrder.shipments[0].trackingNumber || 'Pending'}</strong></span>
                            <span>• Status: <strong>{sellerOrder.shipments[0].status}</strong></span>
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
            <div className="bg-white rounded-sm shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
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
                  <input
                    type="url"
                    value={disputeEvidence}
                    onChange={e => setDisputeEvidence(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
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
