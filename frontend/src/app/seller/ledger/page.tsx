"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { 
  Wallet, 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  ArrowUpRight, 
  Filter, 
  AlertCircle,
  RefreshCw,
  ArrowDownLeft,
  Calendar,
  Layers
} from "lucide-react";

export default function SellerLedgerPage() {
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [ledgerData, setLedgerData] = useState<any>({
    entries: [],
    summary: {
      availableBalanceCents: 0,
      totalEarningsCents: 0,
      totalPayoutsCents: 0,
      totalRefundsCents: 0,
      totalAdjustmentsCents: 0
    },
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1
    }
  });

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  // Request Payout Modal
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [payoutAmountDollars, setPayoutAmountDollars] = useState("");

  const [activeTab, setActiveTab] = useState<"ledger" | "payouts">("ledger");
  // Payout History
  const [payoutHistory, setPayoutHistory] = useState<any>({
    payouts: [], pagination: { page: 1, totalPages: 1, total: 0 }, summary: {}
  });
  const [payoutPage, setPayoutPage] = useState(1);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState("ALL");
  const [payoutLoading, setPayoutLoading] = useState(false);

  const fetchPayoutHistory = async () => {
    setPayoutLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (payoutStatusFilter !== "ALL") queryParams.append("status", payoutStatusFilter);
      queryParams.append("page", payoutPage.toString());
      queryParams.append("limit", "10");

      const res = await api.get(`/seller/my-payouts?${queryParams.toString()}`);
      if (res.data.success && res.data.data) {
        setPayoutHistory(res.data.data);
      }
    } catch (err: any) {
      console.error("Failed to fetch payout history", err);
    } finally {
      setPayoutLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "payouts") {
      fetchPayoutHistory();
    }
  }, [activeTab, payoutStatusFilter, payoutPage]);

  const fetchLedger = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (typeFilter !== "ALL") queryParams.append("type", typeFilter);
      queryParams.append("page", currentPage.toString());
      queryParams.append("limit", "20");

      const res = await api.get(`/seller/ledger?${queryParams.toString()}`);
      if (res.data.success && res.data.data) {
        setLedgerData(res.data.data);
      }
    } catch (err: any) {
      console.error("Failed to fetch ledger", err);
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to load financial records." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, [typeFilter, currentPage]);

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);

    try {
      const parsedDollars = parseFloat(payoutAmountDollars);
      if (isNaN(parsedDollars) || parsedDollars <= 0) {
        throw new Error("Please enter a valid positive dollar amount.");
      }

      const amountCents = Math.round(parsedDollars * 100);
      const availableCents = ledgerData.summary?.availableBalanceCents || 0;

      if (amountCents > availableCents) {
        throw new Error(`Requested amount ($${parsedDollars.toFixed(2)}) exceeds your available balance ($${(availableCents / 100).toFixed(2)}).`);
      }

      const res = await api.post('/seller/payout-request', { amountCents });

      if (res.data.success) {
        setMessage({
          type: "success",
          text: `Your payout request for $${parsedDollars.toFixed(2)} has been submitted and is pending administrator review.`
        });
        setShowRequestModal(false);
        setPayoutAmountDollars("");
        fetchLedger();
      }
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || err.message || "Failed to submit payout request."
      });
    } finally {
      setActionLoading(false);
    }
  };

  const summary = ledgerData.summary || {};
  const entries = ledgerData.entries || [];
  const pagination = ledgerData.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Financial Ledger & Payouts</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track your order earnings, transaction history, payouts, and available store balance.
          </p>
        </div>

        <button
          onClick={fetchLedger}
          title="Refresh Ledger"
          className="self-start sm:self-auto p-2 text-gray-500 hover:text-gray-700 bg-white border border-gray-200 rounded-sm hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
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

      {/* Financial KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-gray-500">Available Balance</p>
            <div className="p-2 bg-green-50 text-green-700 rounded-lg">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">
            ${loading ? '...' : ((summary.availableBalanceCents || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-green-700 font-semibold mt-2">Ready to withdraw</p>
        </div>

        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-gray-500">Lifetime Earnings</p>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">
            ${loading ? '...' : ((summary.totalEarningsCents || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 font-medium mt-2">Net from fulfilled orders</p>
        </div>

        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-gray-500">Total Paid Out</p>
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">
            ${loading ? '...' : ((summary.totalPayoutsCents || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 font-medium mt-2">Disbursed to bank account</p>
        </div>

        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-gray-500">Total Deductions</p>
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">
            ${loading ? '...' : ((summary.totalRefundsCents || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-amber-700 font-medium mt-2">Returns & adjustments</p>
        </div>
      </div>

      {/* Request Payout CTA Banner */}
      <div className="bg-gradient-to-br from-green-800 to-green-950 rounded-sm p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
        <div>
          <h3 className="text-lg font-bold mb-1">Request a Payout</h3>
          <p className="text-green-100 text-sm max-w-xl">
            Withdraw your cleared store earnings directly to your verified bank account. Available balance: ${(Math.max(0, summary.availableBalanceCents || 0) / 100).toFixed(2)}.
          </p>
        </div>
        <button
          onClick={() => {
            setPayoutAmountDollars(((summary.availableBalanceCents || 0) / 100).toFixed(2));
            setShowRequestModal(true);
          }}
          disabled={(summary.availableBalanceCents || 0) <= 0}
          className="px-6 py-3 bg-white text-green-900 font-bold rounded-sm hover:bg-green-50 transition-colors whitespace-nowrap flex items-center shadow disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Request Payout <ArrowUpRight className="w-4 h-4 ml-2" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("ledger")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === "ledger"
              ? "border-green-800 text-green-900"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Transaction Ledger
        </button>
        <button
          onClick={() => setActiveTab("payouts")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === "payouts"
              ? "border-green-800 text-green-900"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Payout History
        </button>
      </div>

      {activeTab === "ledger" ? (
      /* Transaction History Section */
      <div className="bg-white rounded-sm border border-gray-200 shadow-sm overflow-hidden">
        {/* Table Filter Bar */}
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Detailed Transaction History</h3>
            <p className="text-xs text-gray-500">Audit trail of all credits, debits, withdrawals, and fee adjustments.</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Filter:</span>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold px-3 py-1.5 bg-white border border-gray-300 rounded-sm focus:ring-1 focus:ring-green-800 outline-none"
            >
              <option value="ALL">All Transactions</option>
              <option value="SALE">Order Earnings (Credits)</option>
              <option value="PAYOUT">Completed Payouts</option>
              <option value="PAYOUT_REQUEST">Pending Payout Requests</option>
              <option value="PAYOUT_REVERSAL">Payout Reversals</option>
              <option value="REFUND">Customer Refunds</option>
              <option value="COMMISSION_ADJUSTMENT">Commission Adjustments</option>
            </select>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 text-left">Date & Time</th>
                <th className="px-6 py-3 text-left">Type</th>
                <th className="px-6 py-3 text-left">Description</th>
                <th className="px-6 py-3 text-left">Reference ID</th>
                <th className="px-6 py-3 text-right">Amount ($ USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">Loading ledger entries...</td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                    <Wallet className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    No transactions found for the selected filter.
                  </td>
                </tr>
              ) : (
                entries.map((entry: any) => {
                  const isPositive = entry.amountCents > 0;

                  let badgeColor = "bg-gray-100 text-gray-800";
                  if (entry.transactionType === "SALE") badgeColor = "bg-green-100 text-green-800";
                  else if (entry.transactionType === "PAYOUT") badgeColor = "bg-blue-100 text-blue-800";
                  else if (entry.transactionType === "PAYOUT_REQUEST") badgeColor = "bg-amber-100 text-amber-800";
                  else if (entry.transactionType === "PAYOUT_REVERSAL") badgeColor = "bg-purple-100 text-purple-800";
                  else if (entry.transactionType === "REFUND") badgeColor = "bg-red-100 text-red-800";
                  else if (entry.transactionType === "COMMISSION_ADJUSTMENT") {
                    badgeColor = isPositive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
                  }

                  return (
                    <tr key={entry.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleDateString()} {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${badgeColor}`}>
                          {entry.transactionType}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-900 font-medium">
                        {entry.description}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-gray-500 whitespace-nowrap">
                        {entry.referenceId || "—"}
                      </td>
                      <td className="px-6 py-4 text-right font-bold whitespace-nowrap">
                        <span className={isPositive ? "text-green-800" : "text-red-700"}>
                          {isPositive ? "+" : ""}${(entry.amountCents / 100).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30 flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total transactions)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="px-3 py-1 bg-white border border-gray-300 text-xs font-semibold rounded-sm hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className="px-3 py-1 bg-white border border-gray-300 text-xs font-semibold rounded-sm hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      ) : (
      /* Payout History Section (Task 3.1) */
      <div className="space-y-6">
        {/* Payout Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-sm p-4 border border-gray-100 shadow-sm">
            <p className="text-xs font-medium text-gray-500">Total Requested</p>
            <p className="text-xl font-bold text-gray-900 mt-1">
              ${((payoutHistory.summary?.totalRequestedCents || 0) / 100).toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-sm p-4 border border-gray-100 shadow-sm">
            <p className="text-xs font-medium text-gray-500">Pending Review</p>
            <p className="text-xl font-bold text-amber-600 mt-1">
              ${((payoutHistory.summary?.pendingTotalCents || 0) / 100).toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-sm p-4 border border-gray-100 shadow-sm">
            <p className="text-xs font-medium text-gray-500">Completed / Disbursed</p>
            <p className="text-xl font-bold text-green-700 mt-1">
              ${((payoutHistory.summary?.completedTotalCents || 0) / 100).toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-sm p-4 border border-gray-100 shadow-sm">
            <p className="text-xs font-medium text-gray-500">Rejected / Returned</p>
            <p className="text-xl font-bold text-red-600 mt-1">
              ${((payoutHistory.summary?.rejectedTotalCents || 0) / 100).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Payout Table Card */}
        <div className="bg-white rounded-sm border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-gray-900">Payout Requests History</h3>
              <p className="text-xs text-gray-500">Track status, administrative notes, and provider references for withdrawals.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">Status:</span>
              <select
                value={payoutStatusFilter}
                onChange={(e) => {
                  setPayoutStatusFilter(e.target.value);
                  setPayoutPage(1);
                }}
                className="text-xs font-semibold px-3 py-1.5 bg-white border border-gray-300 rounded-sm focus:ring-1 focus:ring-green-800 outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="PROCESSING">Processing</option>
                <option value="COMPLETED">Completed</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3 text-left">Request Date</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-left">Provider Ref</th>
                  <th className="px-6 py-3 text-left">Admin Notes</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payoutLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">Loading payout records...</td>
                  </tr>
                ) : !payoutHistory.payouts || payoutHistory.payouts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                      <Wallet className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      No payout requests found for the selected filter.
                    </td>
                  </tr>
                ) : (
                  payoutHistory.payouts.map((p: any) => {
                    let statusBadge = "bg-gray-100 text-gray-700";
                    if (p.status === "COMPLETED" || p.status === "SENT") statusBadge = "bg-green-100 text-green-800";
                    else if (p.status === "PENDING") statusBadge = "bg-amber-100 text-amber-800";
                    else if (p.status === "APPROVED" || p.status === "PROCESSING") statusBadge = "bg-blue-100 text-blue-800";
                    else if (p.status === "REJECTED" || p.status === "FAILED") statusBadge = "bg-red-100 text-red-800";

                    return (
                      <tr key={p.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString()} {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${statusBadge}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-gray-600 whitespace-nowrap">
                          {p.providerRef || "—"}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600">
                          {p.adminNote || "—"}
                        </td>
                        <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-gray-900">
                          ${(p.amountCents / 100).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {payoutHistory.pagination?.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30 flex items-center justify-between">
              <span className="text-xs text-gray-500">
                Page {payoutHistory.pagination.page} of {payoutHistory.pagination.totalPages} ({payoutHistory.pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPayoutPage((p) => Math.max(1, p - 1))}
                  disabled={payoutHistory.pagination.page <= 1}
                  className="px-3 py-1 bg-white border border-gray-300 text-xs font-semibold rounded-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPayoutPage((p) => Math.min(payoutHistory.pagination.totalPages, p + 1))}
                  disabled={payoutHistory.pagination.page >= payoutHistory.pagination.totalPages}
                  className="px-3 py-1 bg-white border border-gray-300 text-xs font-semibold rounded-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* REQUEST PAYOUT MODAL */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Request Withdrawal</h3>
              <button
                onClick={() => setShowRequestModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                &times;
              </button>
            </div>

            <div className="p-3 bg-green-50 border border-green-200 rounded-sm text-xs text-green-900">
              Available Balance: <strong>${((summary.availableBalanceCents || 0) / 100).toFixed(2)}</strong>.
              Funds will be held in review and disbursed via manual bank wire by the platform administrator.
            </div>

            <form onSubmit={handleRequestPayout} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Withdrawal Amount ($ USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={((summary.availableBalanceCents || 0) / 100).toFixed(2)}
                    required
                    placeholder="0.00"
                    value={payoutAmountDollars}
                    onChange={(e) => setPayoutAmountDollars(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-sm text-sm focus:ring-1 focus:ring-green-800 outline-none font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-green-800 text-white text-sm font-semibold rounded-sm hover:bg-green-900 disabled:opacity-50"
                >
                  {actionLoading ? "Submitting..." : "Submit Payout Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
