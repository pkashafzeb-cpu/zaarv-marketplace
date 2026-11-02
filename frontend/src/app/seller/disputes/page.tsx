"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  AlertTriangle, MessageSquare, Eye, Send, Clock,
  CheckCircle2, XCircle, Filter, ChevronLeft, ChevronRight,
  Upload, FileText, ShieldAlert, User
} from "lucide-react";

interface Dispute {
  id: string;
  reason: string;
  evidenceUrl: string | null;
  sellerResponse: string | null;
  sellerEvidenceUrl: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  sellerOrder: {
    id: string;
    subtotalCents: number;
    status: string;
    createdAt: string;
    orderItems: {
      id: string;
      quantity: number;
      priceAtPurchase: number;
      product: { title: string; images: string[] };
    }[];
    masterOrder: {
      id: string;
      createdAt: string;
      paymentMethod: string;
      customer: {
        firstName: string;
        maskedEmail: string;
      };
    };
  };
}

const statusStyles: Record<string, string> = {
  OPEN: "bg-red-50 text-red-700",
  PENDING_SELLER: "bg-yellow-50 text-yellow-700",
  PENDING_CUSTOMER: "bg-blue-50 text-blue-700",
  RESOLVED: "bg-green-50 text-green-700",
  CLOSED: "bg-gray-100 text-gray-600",
};

const statusLabels: Record<string, string> = {
  OPEN: "Open",
  PENDING_SELLER: "Awaiting Your Response",
  PENDING_CUSTOMER: "Awaiting Customer",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export default function SellerDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Response modal
  const [responding, setResponding] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Expand detail
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchDisputes = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      params.append("page", page.toString());
      params.append("limit", "10");

      const res = await api.get(`/disputes/seller?${params.toString()}`);
      if (res.data.success) {
        setDisputes(res.data.data.disputes);
        setTotalPages(res.data.data.pagination.totalPages);
        setTotal(res.data.data.pagination.total);
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to load disputes." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDisputes(); }, [statusFilter, page]);

  const handleSubmitResponse = async (disputeId: string) => {
    if (!responseText.trim()) {
      setMessage({ type: "error", text: "Please enter a response message." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/disputes/respond", {
        disputeId,
        sellerResponse: responseText.trim(),
        sellerEvidenceUrl: evidenceUrl || undefined
      });
      if (res.data.success) {
        setMessage({ type: "success", text: "Response submitted successfully." });
        setResponding(null);
        setResponseText("");
        setEvidenceUrl("");
        fetchDisputes();
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to submit response." });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCents = (c: number) => `$${(c / 100).toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric"
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Disputes</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review and respond to customer disputes on your orders. {total > 0 && `${total} dispute${total > 1 ? "s" : ""} found.`}
        </p>
      </div>

      {/* Feedback */}
      {message && (
        <div className={`p-4 rounded-sm flex items-center gap-2 text-sm ${message.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {message.text}
          <button onClick={() => setMessage(null)} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Filter className="w-4 h-4 text-gray-400" />
        {["ALL", "OPEN", "PENDING_SELLER", "PENDING_CUSTOMER", "RESOLVED", "CLOSED"].map(s => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
              statusFilter === s
                ? "bg-green-800 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {s === "ALL" ? "All" : (statusLabels[s] || s)}
          </button>
        ))}
      </div>

      {/* Dispute List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
        </div>
      ) : disputes.length === 0 ? (
        <div className="bg-white rounded-sm border border-gray-100 p-12 text-center">
          <ShieldAlert className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No disputes found for the current filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {disputes.map(d => (
            <div key={d.id} className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
              {/* Header */}
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${statusStyles[d.status] || "bg-gray-100 text-gray-600"}`}>
                        {statusLabels[d.status] || d.status}
                      </span>
                      <span className="text-xs text-gray-400">{formatDate(d.createdAt)}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-900 mt-1">{d.reason}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {d.sellerOrder?.masterOrder?.customer?.firstName || "Customer"}
                        {d.sellerOrder?.masterOrder?.customer?.maskedEmail && ` (${d.sellerOrder.masterOrder.customer.maskedEmail})`}
                      </span>
                      <span>Order: {formatCents(d.sellerOrder?.subtotalCents || 0)}</span>
                      <span>{d.sellerOrder?.masterOrder?.paymentMethod || "N/A"}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setExpanded(expanded === d.id ? null : d.id)}
                      className="p-1.5 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {(d.status === "OPEN" || d.status === "PENDING_SELLER") && (
                      <button
                        onClick={() => { setResponding(d.id); setResponseText(d.sellerResponse || ""); setEvidenceUrl(d.sellerEvidenceUrl || ""); }}
                        className="p-1.5 text-gray-400 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {expanded === d.id && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                    {/* Order items */}
                    {d.sellerOrder?.orderItems?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1">Order Items</p>
                        {d.sellerOrder.orderItems.map(item => (
                          <div key={item.id} className="flex items-center gap-2 text-xs text-gray-600 py-1">
                            <span className="font-medium">{item.product.title}</span>
                            <span>×{item.quantity}</span>
                            <span className="text-gray-400">{formatCents(item.priceAtPurchase)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Customer evidence */}
                    {d.evidenceUrl && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1">Customer Evidence</p>
                        <a href={d.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                          <FileText className="w-3 h-3" /> View attachment
                        </a>
                      </div>
                    )}

                    {/* Your response */}
                    {d.sellerResponse && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1">Your Response</p>
                        <p className="text-xs text-gray-600 bg-green-50 rounded p-2">{d.sellerResponse}</p>
                        {d.sellerEvidenceUrl && (
                          <a href={d.sellerEvidenceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1">
                            <FileText className="w-3 h-3" /> Your evidence
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Response form */}
              {responding === d.id && (
                <div className="bg-gray-50 border-t border-gray-100 p-5 space-y-3">
                  <p className="text-sm font-semibold text-gray-800">Submit Response</p>
                  <textarea
                    rows={4}
                    value={responseText}
                    onChange={e => setResponseText(e.target.value)}
                    placeholder="Explain your position, provide context, offer a resolution..."
                    className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-white focus:ring-2 focus:ring-green-800 text-sm resize-none"
                  />
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Evidence URL (optional)</label>
                    <input
                      type="text"
                      value={evidenceUrl}
                      onChange={e => setEvidenceUrl(e.target.value)}
                      placeholder="/uploads/evidence/receipt.pdf"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-white focus:ring-2 focus:ring-green-800 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSubmitResponse(d.id)}
                      disabled={submitting}
                      className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 mr-1.5" /> {submitting ? "Submitting..." : "Submit Response"}
                    </button>
                    <button
                      onClick={() => { setResponding(null); setResponseText(""); setEvidenceUrl(""); }}
                      className="px-4 py-2 border border-gray-200 text-gray-600 font-semibold rounded-sm text-sm hover:bg-gray-100 transition-colors"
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
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
              className="p-1.5 border border-gray-200 rounded-sm hover:bg-gray-50 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
              className="p-1.5 border border-gray-200 rounded-sm hover:bg-gray-50 disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
