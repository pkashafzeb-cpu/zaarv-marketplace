"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, ChevronDown } from "lucide-react";

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [trackingInputs, setTrackingInputs] = useState<Record<string, { carrier: string; trackingNumber: string }>>({});
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("search");
      if (q) setSearchQuery(q);
    }
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/seller-orders');
      if (res.data.success) {
        const raw = res.data.data;
        const list = Array.isArray(raw) ? raw : (raw?.orders || []);
        setOrders(list);
      }
    } catch (err: any) {
      setError("Failed to load orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTracking = async (orderId: string) => {
    const input = trackingInputs[orderId];
    if (!input?.carrier || !input?.trackingNumber) {
      alert("Please enter carrier and tracking number.");
      return;
    }
    setProcessingId(orderId);
    try {
      await api.post('/orders/tracking', {
        sellerOrderId: orderId,
        carrier: input.carrier,
        trackingNumber: input.trackingNumber
      });
      await fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to add tracking.");
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING_PAYMENT: "bg-gray-100 text-gray-600 border-gray-200",
      PAID: "bg-amber-100 text-amber-800 border-amber-200",
      PENDING: "bg-amber-100 text-amber-800 border-amber-200",
      PROCESSING: "bg-blue-100 text-blue-900 border-blue-200",
      SHIPPED: "bg-purple-100 text-purple-900 border-purple-200",
      DELIVERED: "bg-green-100 text-green-800 border-green-200",
      CANCELLED: "bg-red-100 text-red-800 border-red-200",
    };
    return styles[status] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const handleMarkProcessing = async (orderId: string) => {
    setStatusUpdatingId(orderId);
    try {
      await api.patch(`/orders/seller-orders/${orderId}/status`, {
        status: 'PROCESSING',
        notes: 'Seller confirmed order and started processing'
      });
      await fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to update status.");
    } finally {
      setStatusUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Incoming Orders</h1>
        <p className="mt-1 text-sm text-gray-500">Manage, fulfill, and track orders placed for your products.</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
        </div>
      ) : (() => {
        const q = searchQuery.trim().toLowerCase();
        const filteredOrders = q
          ? orders.filter((o) => {
              const buyerId = (o.masterOrderId || "").toLowerCase();
              const sellerOrderId = (o.id || "").toLowerCase();
              const itemMatch = (o.items || []).some(
                (i: any) =>
                  (i.product?.title || "").toLowerCase().includes(q) ||
                  (i.product?.sku || "").toLowerCase().includes(q)
              );
              return buyerId.includes(q) || sellerOrderId.includes(q) || itemMatch;
            })
          : orders;

        if (filteredOrders.length === 0) {
          return (
            <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
              <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900">
                {q ? `No orders matching "${searchQuery}"` : "No orders yet"}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {q ? "Check the buyer order ID, seller fulfillment ID, or SKU and try again." : "Orders from customers will appear here."}
              </p>
              {q && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-4 px-4 py-2 text-xs font-semibold bg-green-800 text-white rounded-sm hover:bg-green-900"
                >
                  Clear search
                </button>
              )}
            </div>
          );
        }

        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Filter orders by buyer order ID, seller order ID, or SKU"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by buyer order ID, seller order ID, or SKU..."
                className="w-full max-w-md px-3 py-2 text-sm border border-gray-200 rounded-sm bg-white focus:outline-none focus:ring-1 focus:ring-green-800"
              />
            </div>
            {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
              {/* Order Header */}
              <button 
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                className="w-full px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-gray-100 rounded-sm">
                    <Package className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Order #{order.id ? order.id.slice(0, 8).toUpperCase() : 'N/A'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''} · {(order.orderItems || order.items || []).length} item(s)</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-black text-gray-900">
                    ${(((order.subtotalCents || order.sellerAmountCents || 0) - (order.commissionCents || 0)) / 100).toFixed(2)}
                  </span>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(order.status)}`}>
                    {order.status}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${expandedOrder === order.id ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* Expanded Details */}
              {expandedOrder === order.id && (
                <div className="border-t border-gray-100 px-6 py-6 space-y-6">
                  {/* Customer Info */}
                  <div className="bg-gray-50 rounded-sm p-4">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Customer</p>
                    <p className="text-sm font-medium text-gray-900">
                      {order.masterOrder?.customer?.firstName || 'Customer'} {order.masterOrder?.customer?.lastName || ''}
                    </p>
                    <p className="text-sm text-gray-500">{order.masterOrder?.customer?.maskedEmail || order.masterOrder?.customer?.email || '—'}</p>
                  </div>

                  {/* Items Table */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Order Items</p>
                    <div className="space-y-3">
                      {(order.orderItems || order.items || []).map((item: any) => (
                        <div key={item.id} className="flex items-center gap-4 bg-gray-50 rounded-sm p-4">
                          <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Package className="w-5 h-5 text-gray-400" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900">{item.product?.title || "Product"}</p>
                            <p className="text-xs text-gray-500">Qty: {item.quantity} · ${((item.priceAtPurchaseCents || 0) / 100).toFixed(2)} each</p>
                          </div>
                          <p className="text-sm font-bold text-gray-900">
                            ${(((item.priceAtPurchaseCents || 0) * item.quantity) / 100).toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial Breakdown */}
                  <div className="bg-gray-50 rounded-sm p-4 text-sm space-y-2">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>${((order.subtotalCents || order.sellerAmountCents || 0) / 100).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-red-600">
                      <span>Platform Commission</span>
                      <span>-${((order.commissionCents || order.platformFeeCents || 0) / 100).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-2 text-base">
                      <span>Your Earnings</span>
                      <span>${(((order.subtotalCents || order.sellerAmountCents || 0) - (order.commissionCents || order.platformFeeCents || 0)) / 100).toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Accept / Mark Processing — for PAID orders */}
                  {(order.status === 'PAID' || order.status === 'PENDING_PAYMENT') && (
                    <div className="bg-amber-50 rounded-sm p-4 border border-amber-100 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
                          <Clock className="w-4 h-4" /> New Order — Action Required
                        </p>
                        <p className="text-xs text-amber-700 mt-0.5">Confirm you've received this order and will start packing.</p>
                      </div>
                      <button
                        onClick={() => handleMarkProcessing(order.id)}
                        disabled={statusUpdatingId === order.id}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-sm transition-colors disabled:opacity-50 flex-shrink-0"
                      >
                        {statusUpdatingId === order.id ? "Updating..." : "Accept & Process"}
                      </button>
                    </div>
                  )}

                  {/* Add Tracking Section */}
                  {(order.status === 'PENDING' || order.status === 'PROCESSING') && (
                    <div className="bg-green-50 rounded-sm p-5 border border-green-100">
                      <p className="text-sm font-bold text-green-900 mb-3 flex items-center">
                        <Truck className="w-4 h-4 mr-2" /> Add Shipping & Mark as Shipped
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                        <input
                          type="text"
                          placeholder="Carrier (e.g. DHL, FedEx)"
                          value={trackingInputs[order.id]?.carrier || ""}
                          onChange={(e) => setTrackingInputs({
                            ...trackingInputs,
                            [order.id]: { ...trackingInputs[order.id], carrier: e.target.value }
                          })}
                          className="py-2.5 px-3 border border-green-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-green-700 focus:border-transparent"
                        />
                        <input
                          type="text"
                          placeholder="Tracking Number"
                          value={trackingInputs[order.id]?.trackingNumber || ""}
                          onChange={(e) => setTrackingInputs({
                            ...trackingInputs,
                            [order.id]: { ...trackingInputs[order.id], trackingNumber: e.target.value }
                          })}
                          className="py-2.5 px-3 border border-green-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-green-700 focus:border-transparent"
                        />
                      </div>
                      <button
                        onClick={() => handleAddTracking(order.id)}
                        disabled={processingId === order.id}
                        className="w-full sm:w-auto px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                      >
                        {processingId === order.id ? "Submitting..." : "Ship Order"}
                      </button>
                    </div>
                  )}

                  {order.status === 'SHIPPED' && (
                    <div className="bg-green-50 rounded-sm p-4 border border-green-100 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <p className="text-sm font-medium text-green-800">Order has been shipped. Waiting for delivery confirmation.</p>
                    </div>
                  )}

                  {order.status === 'DELIVERED' && (
                    <div className="bg-green-50 rounded-sm p-4 border border-green-100 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <p className="text-sm font-medium text-green-800">Order delivered successfully. Funds have been credited to your balance.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        );
      })()}
    </div>
  );
}
