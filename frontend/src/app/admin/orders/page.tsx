"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Package, Clock, Truck, CheckCircle2, Search, Filter, AlertCircle, DollarSign, Banknote, CreditCard, RefreshCw } from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders/admin/all');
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

  const handleMarkPaymentCollected = async (masterOrderId: string) => {
    if (!confirm("Confirm that payment has been collected (e.g. cash received from courier or wire confirmed)? This will mark the order as PAID and credit the seller ledgers.")) {
      return;
    }

    setActionLoading(prev => ({ ...prev, [masterOrderId]: true }));
    try {
      const res = await api.patch(`/orders/admin/payments/${masterOrderId}/mark-collected`);
      if (res.data.success) {
        alert("Payment marked as collected! Seller ledgers have been credited.");
        fetchOrders();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to mark payment as collected.");
    } finally {
      setActionLoading(prev => ({ ...prev, [masterOrderId]: false }));
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      PENDING_PAYMENT: "bg-amber-100 text-amber-800 border border-amber-200",
      PAID: "bg-green-100 text-green-900 border border-green-200",
      PROCESSING: "bg-blue-100 text-blue-900 border border-blue-200",
      SHIPPED: "bg-purple-100 text-purple-900 border border-purple-200",
      DELIVERED: "bg-emerald-100 text-emerald-800 border border-emerald-200",
      CANCELLED: "bg-red-100 text-red-800 border border-red-200",
    };
    return map[status] || "bg-gray-100 text-gray-800";
  };

  const safeOrders = Array.isArray(orders) ? orders : [];
  const filteredOrders = safeOrders.filter(o => 
    o?.id?.toLowerCase().includes(search.toLowerCase()) ||
    o?.customer?.email?.toLowerCase().includes(search.toLowerCase()) ||
    `${o?.customer?.firstName || ''} ${o?.customer?.lastName || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Platform Orders & Collections</h1>
          <p className="mt-1 text-sm text-gray-500">Monitor multi-seller orders, track COD settlements, and verify payment collections.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Search ID, customer, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-sm text-sm focus:outline-none focus:ring-2 focus:ring-green-800 focus:border-transparent w-64 bg-gray-50 focus:bg-white"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          </div>
          <button
            onClick={fetchOrders}
            className="p-2 border border-gray-200 rounded-sm hover:bg-gray-50 text-gray-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" /> {error}
        </div>
      )}

      <div className="bg-white shadow-sm border border-gray-100 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 text-left">Master Order ID</th>
                <th className="px-6 py-4 text-left">Customer</th>
                <th className="px-6 py-4 text-left">Sellers</th>
                <th className="px-6 py-4 text-left">Total</th>
                <th className="px-6 py-4 text-left">Method</th>
                <th className="px-6 py-4 text-left">Payment Status</th>
                <th className="px-6 py-4 text-left">Date</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800 mx-auto"></div>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    <Package className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-mono text-gray-900">
                      {order.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-gray-900">
                        {order.customer?.firstName} {order.customer?.lastName}
                      </p>
                      <p className="text-xs text-gray-500">{order.customer?.email}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-600">
                      {order.sellerOrders?.length || 0} seller(s)
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {order.sellerOrders?.map((so: any) => so.seller?.store?.name || so.seller?.email).join(", ")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">
                      ${(order.totalAmountCents / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      {order.paymentMethod === "COD" ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          <Banknote className="w-3 h-3 mr-1" /> COD
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          <CreditCard className="w-3 h-3 mr-1" /> CARD
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded text-xs font-bold ${getStatusBadge(order.paymentStatus)}`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {order.paymentStatus === "PENDING_PAYMENT" ? (
                        <button
                          onClick={() => handleMarkPaymentCollected(order.id)}
                          disabled={actionLoading[order.id]}
                          className="inline-flex items-center px-3 py-1.5 bg-green-800 hover:bg-green-900 text-white text-xs font-semibold rounded-sm transition-colors shadow-xs disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          {actionLoading[order.id] ? "Processing..." : "Mark Collected"}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Settled</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
