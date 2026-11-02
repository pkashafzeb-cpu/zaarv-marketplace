"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { 
  DollarSign, 
  Wallet, 
  ArrowUpRight, 
  RotateCcw, 
  Sliders, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle,
  Filter,
  Plus,
  Search,
  Eye,
  RefreshCw
} from "lucide-react";

export default function AdminPayoutsPage() {
  const [activeTab, setActiveTab] = useState<"payouts" | "refunds" | "adjustments" | "balances">("payouts");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Payouts state
  const [payouts, setPayouts] = useState<any[]>([]);
  const [payoutsMeta, setPayoutsMeta] = useState<any>({});
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Balances state
  const [balances, setBalances] = useState<any[]>([]);

  // Refunds state
  const [refunds, setRefunds] = useState<any[]>([]);
  const [refundsMeta, setRefundsMeta] = useState<any>({});

  // Adjustments state
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [adjustmentsMeta, setAdjustmentsMeta] = useState<any>({});

  // Modals
  const [showDirectPayoutModal, setShowDirectPayoutModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedPayout, setSelectedPayout] = useState<any>(null);

  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);

  // Form states
  const [directPayoutForm, setDirectPayoutForm] = useState({
    sellerId: "",
    amountDollars: "",
    providerRef: ""
  });

  const [reviewForm, setReviewForm] = useState({
    status: "APPROVED",
    providerRef: "",
    adminNote: ""
  });

  const [refundForm, setRefundForm] = useState({
    masterOrderId: "",
    sellerOrderId: "",
    amountDollars: "",
    reason: "",
    isDeductedFromSeller: true,
    notes: ""
  });

  const [adjustmentForm, setAdjustmentForm] = useState({
    sellerId: "",
    adjustmentType: "CREDIT" as "CREDIT" | "DEBIT",
    amountDollars: "",
    reason: "",
    referenceNote: ""
  });

  const loadData = async () => {
    setLoading(true);
    setMessage(null);
    try {
      if (activeTab === "payouts") {
        const res = await api.get(`/seller/payouts${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`);
        if (res.data.success) {
          setPayouts(res.data.data || []);
          setPayoutsMeta(res.data.meta || {});
        }
      } else if (activeTab === "balances") {
        const res = await api.get('/seller/balances');
        if (res.data.success) {
          setBalances(res.data.data || []);
        }
      } else if (activeTab === "refunds") {
        const res = await api.get('/seller/refunds');
        if (res.data.success) {
          setRefunds(res.data.data || []);
          setRefundsMeta(res.data.meta || {});
        }
      } else if (activeTab === "adjustments") {
        const res = await api.get('/seller/commission-adjustments');
        if (res.data.success) {
          setAdjustments(res.data.data || []);
          setAdjustmentsMeta(res.data.meta || {});
        }
      }
    } catch (err: any) {
      console.error("Error loading financial data:", err);
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to load financial records." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, statusFilter]);

  // Handle Direct Payout submit
  const handleDirectPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);
    try {
      const amountCents = Math.round(parseFloat(directPayoutForm.amountDollars) * 100);
      if (isNaN(amountCents) || amountCents <= 0) {
        throw new Error("Please enter a valid positive dollar amount.");
      }

      const res = await api.post('/seller/payouts', {
        sellerId: directPayoutForm.sellerId,
        amountCents,
        providerRef: directPayoutForm.providerRef || "MANUAL_BANK_TRANSFER"
      });

      if (res.data.success) {
        setMessage({ type: "success", text: `Payout of $${directPayoutForm.amountDollars} created and recorded.` });
        setShowDirectPayoutModal(false);
        setDirectPayoutForm({ sellerId: "", amountDollars: "", providerRef: "" });
        loadData();
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || err.message || "Failed to create payout." });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Review Payout
  const handleReviewPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayout) return;
    setActionLoading(true);
    setMessage(null);
    try {
      const res = await api.patch(`/seller/payouts/${selectedPayout.id}/status`, {
        status: reviewForm.status,
        providerRef: reviewForm.providerRef,
        adminNote: reviewForm.adminNote
      });

      if (res.data.success) {
        setMessage({ type: "success", text: `Payout ${reviewForm.status.toLowerCase()} successfully.` });
        setShowReviewModal(false);
        setSelectedPayout(null);
        loadData();
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to review payout." });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Manual Refund submit
  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);
    try {
      const amountCents = Math.round(parseFloat(refundForm.amountDollars) * 100);
      if (isNaN(amountCents) || amountCents <= 0) {
        throw new Error("Please enter a valid positive refund amount.");
      }

      const res = await api.post('/seller/refunds', {
        masterOrderId: refundForm.masterOrderId.trim(),
        sellerOrderId: refundForm.sellerOrderId.trim() || undefined,
        amountCents,
        reason: refundForm.reason,
        isDeductedFromSeller: refundForm.isDeductedFromSeller,
        notes: refundForm.notes
      });

      if (res.data.success) {
        setMessage({ type: "success", text: `Manual refund record for $${refundForm.amountDollars} successfully created.` });
        setShowRefundModal(false);
        setRefundForm({ masterOrderId: "", sellerOrderId: "", amountDollars: "", reason: "", isDeductedFromSeller: true, notes: "" });
        loadData();
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || err.message || "Failed to create refund record." });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Commission Adjustment submit
  const handleCreateAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);
    try {
      const parsedDollars = parseFloat(adjustmentForm.amountDollars);
      if (isNaN(parsedDollars) || parsedDollars <= 0) {
        throw new Error("Please enter a valid positive dollar amount.");
      }

      const multiplier = adjustmentForm.adjustmentType === "CREDIT" ? 1 : -1;
      const amountCents = Math.round(parsedDollars * 100) * multiplier;

      const res = await api.post('/seller/commission-adjustments', {
        sellerId: adjustmentForm.sellerId,
        amountCents,
        reason: adjustmentForm.reason,
        referenceNote: adjustmentForm.referenceNote
      });

      if (res.data.success) {
        setMessage({ type: "success", text: res.data.message || "Commission adjustment applied." });
        setShowAdjustmentModal(false);
        setAdjustmentForm({ sellerId: "", adjustmentType: "CREDIT", amountDollars: "", reason: "", referenceNote: "" });
        loadData();
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || err.message || "Failed to create adjustment." });
    } finally {
      setActionLoading(false);
    }
  };

  const openDirectPayoutForSeller = (sellerId: string, currentBalanceCents: number) => {
    setDirectPayoutForm({
      sellerId,
      amountDollars: (Math.max(0, currentBalanceCents) / 100).toFixed(2),
      providerRef: "BANK_TRANSFER"
    });
    setShowDirectPayoutModal(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Financial & Payout Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Audit seller ledgers, review pending withdrawal requests, process manual refunds, and make balance adjustments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "payouts" && (
            <button
              onClick={() => setShowDirectPayoutModal(true)}
              className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" /> Direct Payout
            </button>
          )}

          {activeTab === "refunds" && (
            <button
              onClick={() => setShowRefundModal(true)}
              className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors shadow-sm"
            >
              <RotateCcw className="w-4 h-4 mr-2" /> Record Manual Refund
            </button>
          )}

          {activeTab === "adjustments" && (
            <button
              onClick={() => setShowAdjustmentModal(true)}
              className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors shadow-sm"
            >
              <Sliders className="w-4 h-4 mr-2" /> New Adjustment
            </button>
          )}

          <button
            onClick={loadData}
            title="Refresh"
            className="p-2 text-gray-500 hover:text-gray-700 bg-white border border-gray-200 rounded-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className={`p-4 rounded-sm border ${message.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            {message.type === "success" ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <AlertCircle className="w-5 h-5 text-red-600" />}
            <span className="text-sm font-medium">{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-sm font-bold opacity-60 hover:opacity-100">&times;</button>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 -mb-px">
          {[
            { id: "payouts", label: "Payout Requests & History", icon: Wallet },
            { id: "balances", label: "Seller Balances", icon: DollarSign },
            { id: "refunds", label: "Manual Refund Records", icon: RotateCcw },
            { id: "adjustments", label: "Commission Adjustments", icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isActive
                    ? "border-green-800 text-green-800"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <Icon className={`w-4 h-4 mr-2 ${isActive ? "text-green-800" : "text-gray-400"}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: PAYOUTS */}
      {activeTab === "payouts" && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white p-5 border border-gray-200 rounded-sm">
              <p className="text-sm font-medium text-gray-500">Pending Requests</p>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {payoutsMeta.summary?.pendingCount ?? 0} request(s)
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Amount: ${((payoutsMeta.summary?.pendingTotalCents || 0) / 100).toFixed(2)}
              </p>
            </div>

            <div className="bg-white p-5 border border-gray-200 rounded-sm">
              <p className="text-sm font-medium text-gray-500">Completed Payouts</p>
              <p className="mt-2 text-2xl font-bold text-green-800">
                ${((payoutsMeta.summary?.completedTotalCents || 0) / 100).toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">Lifetime disbursed volume</p>
            </div>

            <div className="bg-white p-5 border border-gray-200 rounded-sm">
              <p className="text-sm font-medium text-gray-500">Total Payout Records</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {payoutsMeta.total ?? payouts.length}
              </p>
              <p className="text-xs text-gray-400 mt-1">All statuses</p>
            </div>
          </div>

          {/* Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {["ALL", "PENDING", "APPROVED", "PROCESSING", "COMPLETED", "SENT", "REJECTED"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
                  statusFilter === st
                    ? "bg-green-800 text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Seller / Store</th>
                    <th className="px-6 py-3 text-left">Amount</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Requested Date</th>
                    <th className="px-6 py-3 text-left">Provider Ref</th>
                    <th className="px-6 py-3 text-left">Admin Notes</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">Loading payout records...</td>
                    </tr>
                  ) : payouts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                        No payout records found matching the selected filter.
                      </td>
                    </tr>
                  ) : (
                    payouts.map((p) => {
                      const isPending = p.status === "PENDING";
                      const isActionable = ["PENDING", "APPROVED", "PROCESSING"].includes(p.status);

                      let badgeClass = "bg-gray-100 text-gray-800";
                      if (p.status === "PENDING") badgeClass = "bg-amber-100 text-amber-800";
                      else if (p.status === "APPROVED" || p.status === "PROCESSING") badgeClass = "bg-blue-100 text-blue-800";
                      else if (p.status === "COMPLETED" || p.status === "SENT") badgeClass = "bg-green-100 text-green-800";
                      else if (p.status === "REJECTED" || p.status === "FAILED") badgeClass = "bg-red-100 text-red-800";

                      return (
                        <tr key={p.id} className="hover:bg-gray-50/50">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-gray-900">{p.seller?.store?.name || `${p.seller?.firstName || ""} ${p.seller?.lastName || ""}`}</p>
                            <p className="text-xs text-gray-400">{p.seller?.email}</p>
                          </td>
                          <td className="px-6 py-4 font-bold text-gray-900">
                            ${(p.amountCents / 100).toFixed(2)}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${badgeClass}`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-500 text-xs">
                            {new Date(p.createdAt).toLocaleDateString()} {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-6 py-4 text-xs font-mono text-gray-500">
                            {p.providerRef || "—"}
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-500 max-w-xs truncate">
                            {p.adminNote || "—"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isActionable ? (
                              <button
                                onClick={() => {
                                  setSelectedPayout(p);
                                  setReviewForm({
                                    status: isPending ? "APPROVED" : "COMPLETED",
                                    providerRef: p.providerRef || "",
                                    adminNote: p.adminNote || ""
                                  });
                                  setShowReviewModal(true);
                                }}
                                className="px-3 py-1.5 bg-green-50 text-green-800 hover:bg-green-100 font-semibold text-xs rounded-sm transition-colors"
                              >
                                Review
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">Finalized</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SELLER BALANCES */}
      {activeTab === "balances" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-base font-semibold text-gray-900">Registered Seller Balances</h3>
              <p className="text-xs text-gray-500">Computed in real-time by summing immutable double-entry ledger entries.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Seller Name</th>
                    <th className="px-6 py-3 text-left">Email</th>
                    <th className="px-6 py-3 text-left">Available Balance</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gray-500">Loading seller balances...</td>
                    </tr>
                  ) : balances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gray-400">No seller accounts found.</td>
                    </tr>
                  ) : (
                    balances.map((s) => (
                      <tr key={s.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-4 font-semibold text-gray-900">
                          {s.firstName} {s.lastName}
                        </td>
                        <td className="px-6 py-4 text-gray-500">{s.email}</td>
                        <td className="px-6 py-4 font-bold text-gray-900">
                          <span className={s.balanceCents > 0 ? "text-green-800" : "text-gray-500"}>
                            ${(s.balanceCents / 100).toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => openDirectPayoutForSeller(s.id, s.balanceCents)}
                            disabled={s.balanceCents <= 0}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
                              s.balanceCents > 0
                                ? "bg-green-800 hover:bg-green-900 text-white"
                                : "bg-gray-100 text-gray-400 cursor-not-allowed"
                            }`}
                          >
                            Pay Out Balance
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MANUAL REFUNDS */}
      {activeTab === "refunds" && (
        <div className="space-y-6">
          <div className="bg-white p-5 border border-gray-200 rounded-sm">
            <p className="text-sm font-medium text-gray-500">Total Recorded Refunds</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              ${((refundsMeta.totalRefundedCents || 0) / 100).toFixed(2)}
            </p>
            <p className="text-xs text-gray-400 mt-1">{refundsMeta.total || refunds.length} recorded refund transactions</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Master Order ID</th>
                    <th className="px-6 py-3 text-left">Amount</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Reason</th>
                    <th className="px-6 py-3 text-left">Deducted from Seller?</th>
                    <th className="px-6 py-3 text-left">Recorded At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">Loading refund records...</td>
                    </tr>
                  ) : refunds.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                        No manual refund records recorded yet.
                      </td>
                    </tr>
                  ) : (
                    refunds.map((r) => (
                      <tr key={r.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-4 font-mono text-xs font-semibold text-gray-900">
                          {r.masterOrderId}
                        </td>
                        <td className="px-6 py-4 font-bold text-red-700">
                          -${(r.amountCents / 100).toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {r.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-700">{r.reason}</td>
                        <td className="px-6 py-4 text-xs font-semibold">
                          {r.isDeductedFromSeller ? (
                            <span className="text-red-700">Yes (Seller Debited)</span>
                          ) : (
                            <span className="text-gray-500">No (Platform Absorbed)</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500">
                          {new Date(r.createdAt).toLocaleDateString()} {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COMMISSION ADJUSTMENTS */}
      {activeTab === "adjustments" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-base font-semibold text-gray-900">Commission & Balance Adjustments</h3>
              <p className="text-xs text-gray-500">Immutable ledger adjustments created by platform administrators.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Seller ID</th>
                    <th className="px-6 py-3 text-left">Adjustment Amount</th>
                    <th className="px-6 py-3 text-left">Type</th>
                    <th className="px-6 py-3 text-left">Reason</th>
                    <th className="px-6 py-3 text-left">Reference Note</th>
                    <th className="px-6 py-3 text-left">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">Loading adjustments...</td>
                    </tr>
                  ) : adjustments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                        No commission adjustments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    adjustments.map((a) => {
                      const isCredit = a.amountCents > 0;
                      return (
                        <tr key={a.id} className="hover:bg-gray-50/50">
                          <td className="px-6 py-4 font-mono text-xs text-gray-600">
                            {a.sellerId}
                          </td>
                          <td className="px-6 py-4 font-bold">
                            <span className={isCredit ? "text-green-800" : "text-red-700"}>
                              {isCredit ? "+" : ""}${(a.amountCents / 100).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${isCredit ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                              {isCredit ? "Credit (Rebate)" : "Debit (Fee)"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-800">{a.reason}</td>
                          <td className="px-6 py-4 text-xs text-gray-500">{a.referenceNote || "—"}</td>
                          <td className="px-6 py-4 text-xs text-gray-500">
                            {new Date(a.createdAt).toLocaleDateString()} {new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: DIRECT PAYOUT */}
      {showDirectPayoutModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-gray-900">Initiate Direct Payout</h3>
            <p className="text-xs text-gray-500">Disburse available earnings directly to a seller's bank account. This immediately debits their ledger balance.</p>

            <form onSubmit={handleDirectPayout} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Seller ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. user_uuid"
                  value={directPayoutForm.sellerId}
                  onChange={(e) => setDirectPayoutForm({ ...directPayoutForm, sellerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Payout Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="50.00"
                  value={directPayoutForm.amountDollars}
                  onChange={(e) => setDirectPayoutForm({ ...directPayoutForm, amountDollars: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Provider Reference / Wire Note</label>
                <input
                  type="text"
                  placeholder="e.g. HBL-FT-9841289"
                  value={directPayoutForm.providerRef}
                  onChange={(e) => setDirectPayoutForm({ ...directPayoutForm, providerRef: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDirectPayoutModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-green-800 text-white text-sm font-semibold rounded-sm hover:bg-green-900 disabled:opacity-50"
                >
                  {actionLoading ? "Processing..." : "Confirm Payout"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REVIEW PAYOUT REQUEST */}
      {showReviewModal && selectedPayout && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-gray-900">Review Payout Request</h3>
            <div className="bg-gray-50 p-3 rounded-sm text-xs space-y-1">
              <p><strong>Seller:</strong> {selectedPayout.seller?.email}</p>
              <p><strong>Requested Amount:</strong> ${(selectedPayout.amountCents / 100).toFixed(2)}</p>
              <p><strong>Current Status:</strong> {selectedPayout.status}</p>
            </div>

            <form onSubmit={handleReviewPayout} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Decision / New Status</label>
                <select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                >
                  <option value="APPROVED">Approve (Ready to Disburse)</option>
                  <option value="PROCESSING">Processing (Bank Transfer Sent)</option>
                  <option value="COMPLETED">Completed (Confirmed Settled)</option>
                  <option value="REJECTED">Reject (Refund Balance Back to Seller)</option>
                </select>
              </div>

              {reviewForm.status === "REJECTED" && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800">
                  Rejecting this payout will automatically refund ${(selectedPayout.amountCents / 100).toFixed(2)} back into the seller's available ledger balance.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Provider Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Bank wire reference"
                  value={reviewForm.providerRef}
                  onChange={(e) => setReviewForm({ ...reviewForm, providerRef: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Admin Note / Reason</label>
                <textarea
                  rows={3}
                  placeholder="Reason for approval/rejection or transfer tracking note..."
                  value={reviewForm.adminNote}
                  onChange={(e) => setReviewForm({ ...reviewForm, adminNote: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-green-800 text-white text-sm font-semibold rounded-sm hover:bg-green-900 disabled:opacity-50"
                >
                  {actionLoading ? "Submitting..." : "Update Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RECORD MANUAL REFUND */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-gray-900">Record Manual Refund</h3>
            <p className="text-xs text-gray-500">Record a customer refund for an order. This records an immutable refund record and optionally debits the seller's earnings ledger.</p>

            <form onSubmit={handleCreateRefund} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Master Order ID</label>
                <input
                  type="text"
                  required
                  placeholder="order_uuid"
                  value={refundForm.masterOrderId}
                  onChange={(e) => setRefundForm({ ...refundForm, masterOrderId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Seller Order ID (Optional if single-seller)</label>
                <input
                  type="text"
                  placeholder="seller_order_uuid"
                  value={refundForm.sellerOrderId}
                  onChange={(e) => setRefundForm({ ...refundForm, sellerOrderId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Refund Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="25.00"
                  value={refundForm.amountDollars}
                  onChange={(e) => setRefundForm({ ...refundForm, amountDollars: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Reason for Refund</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Defective item returned, delivery delay"
                  value={refundForm.reason}
                  onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isDeducted"
                  checked={refundForm.isDeductedFromSeller}
                  onChange={(e) => setRefundForm({ ...refundForm, isDeductedFromSeller: e.target.checked })}
                  className="rounded border-gray-300 text-green-800 focus:ring-green-800"
                />
                <label htmlFor="isDeducted" className="text-xs font-medium text-gray-700 cursor-pointer">
                  Debit refund amount from seller ledger balance
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-green-800 text-white text-sm font-semibold rounded-sm hover:bg-green-900 disabled:opacity-50"
                >
                  {actionLoading ? "Recording..." : "Record Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: COMMISSION ADJUSTMENT */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-gray-900">Create Commission Adjustment</h3>
            <p className="text-xs text-gray-500">Apply a positive credit rebate or negative fee debit directly to a seller's ledger.</p>

            <form onSubmit={handleCreateAdjustment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Seller ID</label>
                <input
                  type="text"
                  required
                  placeholder="seller_user_uuid"
                  value={adjustmentForm.sellerId}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, sellerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Adjustment Type</label>
                <select
                  value={adjustmentForm.adjustmentType}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, adjustmentType: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                >
                  <option value="CREDIT">Credit / Rebate (+ increases seller balance)</option>
                  <option value="DEBIT">Debit / Fee (- reduces seller balance)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Adjustment Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="15.00"
                  value={adjustmentForm.amountDollars}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, amountDollars: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Reason for Adjustment</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Promotional commission fee waiver"
                  value={adjustmentForm.reason}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Reference / Ticket Note</label>
                <input
                  type="text"
                  placeholder="e.g. Support ticket #892"
                  value={adjustmentForm.referenceNote}
                  onChange={(e) => setAdjustmentForm({ ...adjustmentForm, referenceNote: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustmentModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-green-800 text-white text-sm font-semibold rounded-sm hover:bg-green-900 disabled:opacity-50"
                >
                  {actionLoading ? "Applying..." : "Apply Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
