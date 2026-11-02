"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Search,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  User,
  Store,
  FileText
} from "lucide-react";

interface Dispute {
  id: string;
  reason: string;
  evidenceUrl?: string;
  sellerResponse?: string;
  status: "OPEN" | "PENDING_CUSTOMER" | "RESOLVED" | "CLOSED";
  createdAt: string;
  sellerOrder: {
    id: string;
    subtotalCents: number;
    seller: { email: string; store?: { name: string } };
    masterOrder: {
      id: string;
      customer: { email: string; firstName?: string; lastName?: string };
    };
  };
}

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/disputes');
      if (res.data.success) {
        setDisputes(res.data.data);
      }
    } catch (err: any) {
      setError("Failed to load disputes.");
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (disputeId: string, status: "RESOLVED" | "CLOSED") => {
    const actionLabel = status === "RESOLVED" ? "RESOLVE (approve customer refund/return)" : "CLOSE/DISMISS";
    if (!confirm(`Are you sure you want to mark this dispute as ${actionLabel}?`)) return;

    setActionLoading(prev => ({ ...prev, [disputeId]: true }));
    try {
      const res = await api.patch(`/disputes/${disputeId}/resolve`, { status });
      if (res.data.success) {
        alert(`Dispute ${status.toLowerCase()} successfully!`);
        fetchDisputes();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to update dispute status.");
    } finally {
      setActionLoading(prev => ({ ...prev, [disputeId]: false }));
    }
  };

  const filteredDisputes = disputes.filter(d => {
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    const matchesSearch =
      d.reason.toLowerCase().includes(search.toLowerCase()) ||
      d.sellerOrder?.masterOrder?.customer?.email.toLowerCase().includes(search.toLowerCase()) ||
      d.sellerOrder?.seller?.email.toLowerCase().includes(search.toLowerCase()) ||
      (d.sellerOrder?.seller?.store?.name || "").toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      OPEN: "bg-amber-100 text-amber-800 border border-amber-200",
      PENDING_CUSTOMER: "bg-blue-100 text-blue-800 border border-blue-200",
      RESOLVED: "bg-green-100 text-green-900 border border-green-200",
      CLOSED: "bg-gray-100 text-gray-700 border border-gray-200"
    };
    return map[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dispute & Return Resolution</h1>
          <p className="mt-1 text-sm text-gray-500">
            Arbitrate customer return requests, damaged deliveries, and merchant disputes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Search customer, seller, reason..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-sm text-sm focus:outline-none focus:ring-2 focus:ring-green-800 w-64 bg-gray-50 focus:bg-white"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          </div>
          <button
            onClick={fetchDisputes}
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

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-gray-100 pb-2">
        {["ALL", "OPEN", "RESOLVED", "CLOSED"].map(tab => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              statusFilter === tab
                ? "bg-green-800 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tab === "ALL" ? "All Cases" : tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
        </div>
      ) : filteredDisputes.length === 0 ? (
        <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
          <ShieldAlert className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 mb-1">No disputes found</h3>
          <p className="text-gray-500 text-sm">Everything is running smoothly without open conflicts.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDisputes.map(dispute => (
            <div key={dispute.id} className="bg-white border border-gray-100 rounded-sm shadow-sm overflow-hidden p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getStatusBadge(dispute.status)}`}>
                    {dispute.status}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">Case #{dispute.id.slice(0, 8).toUpperCase()}</span>
                  <span className="text-xs text-gray-400">• Opened {new Date(dispute.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="text-xs text-gray-600">
                  Sub-Order Value: <strong>${((dispute.sellerOrder?.subtotalCents || 0) / 100).toFixed(2)}</strong>
                </div>
              </div>

              {/* Parties */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-xs">
                <div className="bg-gray-50 p-3 rounded-sm border border-gray-100">
                  <p className="font-semibold text-gray-700 flex items-center mb-1">
                    <User className="w-3.5 h-3.5 mr-1 text-blue-600" /> Customer:
                  </p>
                  <p className="text-gray-900 font-medium">
                    {dispute.sellerOrder?.masterOrder?.customer?.firstName} {dispute.sellerOrder?.masterOrder?.customer?.lastName}
                  </p>
                  <p className="text-gray-500">{dispute.sellerOrder?.masterOrder?.customer?.email}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-sm border border-gray-100">
                  <p className="font-semibold text-gray-700 flex items-center mb-1">
                    <Store className="w-3.5 h-3.5 mr-1 text-green-700" /> Seller / Store:
                  </p>
                  <p className="text-gray-900 font-medium">
                    {dispute.sellerOrder?.seller?.store?.name || "Store"}
                  </p>
                  <p className="text-gray-500">{dispute.sellerOrder?.seller?.email}</p>
                </div>
              </div>

              {/* Customer Claim */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-700 mb-1 flex items-center">
                  <FileText className="w-3.5 h-3.5 mr-1 text-gray-500" /> Customer Complaint:
                </p>
                <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-sm text-sm text-gray-800">
                  {dispute.reason}
                </div>
                {dispute.evidenceUrl && (
                  <p className="mt-2 text-xs">
                    <a
                      href={dispute.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-800 hover:underline flex items-center"
                    >
                      <ExternalLink className="w-3 h-3 mr-1" /> View Customer Photo Evidence
                    </a>
                  </p>
                )}
              </div>

              {/* Seller Response if any */}
              {dispute.sellerResponse && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1 flex items-center">
                    <MessageSquare className="w-3.5 h-3.5 mr-1 text-gray-500" /> Seller Statement:
                  </p>
                  <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-sm text-sm text-gray-800">
                    {dispute.sellerResponse}
                  </div>
                </div>
              )}

              {/* Resolution Actions */}
              {dispute.status === "OPEN" && (
                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
                  <button
                    onClick={() => handleResolve(dispute.id, "CLOSED")}
                    disabled={actionLoading[dispute.id]}
                    className="inline-flex items-center px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-semibold rounded-sm transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
                    Dismiss / Close
                  </button>
                  <button
                    onClick={() => handleResolve(dispute.id, "RESOLVED")}
                    disabled={actionLoading[dispute.id]}
                    className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-xs font-semibold rounded-sm transition-colors shadow-xs disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    Approve & Resolve Return
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
