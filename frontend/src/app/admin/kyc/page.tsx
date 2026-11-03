"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { CheckCircle, XCircle, Eye, AlertCircle, X, User, Mail, Store, FileText, CreditCard, Clock, ShieldCheck, Phone, MapPin, Zap } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://zaarv-marketplace.onrender.com/api/v1';

export default function AdminKYCPage() {
  const [kycRequests, setKycRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedKyc, setSelectedKyc] = useState<any>(null);
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    fetchKycRequests();
  }, []);

  const fetchKycRequests = async () => {
    try {
      const res = await api.get('/kyc/pending');
      if (res.data.success) {
        setKycRequests(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to load KYC requests");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setProcessingId(id);
    try {
      const res = await api.patch(`/kyc/${id}/status`, { status, adminNotes: adminNotes || `Status updated to ${status}` });
      if (res.data.success) {
        setKycRequests((prev) => prev.filter((req) => req.id !== id));
        setSelectedKyc(null);
        setAdminNotes("");
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to update KYC status");
    } finally {
      setProcessingId(null);
    }
  };

  const getSecureFileUrl = (filePath: string) => {
    if (!filePath) return null;
    const filename = filePath.split('/').pop();
    return `${API_BASE}/kyc/file/${filename}`;
  };

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">KYC Approvals</h1>
        <p className="mt-1 text-sm text-gray-500">Review seller identity, address proof, and bank documents before approving.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" /> {error}
        </div>
      )}

      {kycRequests.length === 0 && !error ? (
        <div className="bg-white border border-gray-200 rounded-sm p-12 text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <p className="text-lg font-medium text-gray-900">All caught up!</p>
          <p className="text-sm text-gray-500">There are no pending KYC applications right now.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {kycRequests.map((request) => (
            <div key={request.id} className="bg-white border border-gray-200 rounded-sm p-5 flex items-center justify-between hover:border-green-300 transition-colors">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 flex-shrink-0 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-lg">
                  {(request.fullName || request.seller?.firstName)?.[0] || '?'}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {request.fullName || `${request.seller?.firstName} ${request.seller?.lastName}`}
                  </p>
                  <p className="text-sm text-gray-500">{request.seller?.email}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    {request.phoneNumber && <p className="text-xs text-gray-400">{request.phoneNumber}</p>}
                    {request.city && <p className="text-xs text-gray-400">📍 {request.city}</p>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  {request.status}
                </span>
                <button
                  onClick={() => { setSelectedKyc(request); setAdminNotes(""); }}
                  className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white rounded-sm text-sm font-medium transition-colors"
                >
                  <Eye className="w-4 h-4 mr-1.5" /> Review Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== Full Detail Review Modal ===== */}
      {selectedKyc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedKyc(null)}>
          <div className="bg-white rounded-sm shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 sticky top-0 z-10">
              <h2 className="text-lg font-bold text-gray-900">KYC Review — {selectedKyc.fullName || `${selectedKyc.seller?.firstName} ${selectedKyc.seller?.lastName}`}</h2>
              <button onClick={() => setSelectedKyc(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-6 space-y-6">

              {/* ── Personal Information ── */}
              <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-green-800" /> Personal Information
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Full Name (as per CNIC)</span>
                    <p className="font-medium text-gray-900">{selectedKyc.fullName || "—"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3" /> Email</span>
                    <p className="font-medium text-gray-900">{selectedKyc.seller?.email}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 flex items-center gap-1"><Phone className="w-3 h-3" /> Phone</span>
                    <p className="font-medium text-gray-900">{selectedKyc.phoneNumber || "—"}</p>
                  </div>
                </div>
              </div>

              {/* ── Address ── */}
              <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-green-800" /> Address
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div className="col-span-2 md:col-span-3">
                    <span className="text-gray-500">Full Address</span>
                    <p className="font-medium text-gray-900">{selectedKyc.address || "—"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">City</span>
                    <p className="font-medium text-gray-900">{selectedKyc.city || "—"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Province / State</span>
                    <p className="font-medium text-gray-900">{selectedKyc.province || "—"}</p>
                  </div>
                </div>
              </div>

              {/* ── Store Information ── */}
              {selectedKyc.seller?.store && (
                <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Store className="w-4 h-4 text-green-800" /> Store Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Store Name</span>
                      <p className="font-medium text-gray-900">{selectedKyc.seller.store.name}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Store Description</span>
                      <p className="font-medium text-gray-900">{selectedKyc.seller.store.description || "—"}</p>
                    </div>
                    <div>
                      <span className="text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" /> Member Since</span>
                      <p className="font-medium text-gray-900">{new Date(selectedKyc.seller?.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Seller ID</span>
                      <p className="font-mono text-xs text-gray-700">{selectedKyc.sellerId}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── CNIC Documents ── */}
              <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-green-800" /> CNIC Documents
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-2">CNIC Front</p>
                    {selectedKyc.cnicFrontUrl ? (
                      <a href={getSecureFileUrl(selectedKyc.cnicFrontUrl) || '#'} target="_blank" rel="noreferrer"
                        className="block border border-gray-300 rounded-sm overflow-hidden hover:border-green-500 transition-colors">
                        <img src={getSecureFileUrl(selectedKyc.cnicFrontUrl) || ''} alt="CNIC Front" className="w-full h-40 object-cover bg-gray-100"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="w-full h-40 bg-gray-100 flex items-center justify-center text-gray-400 text-sm">Click to view document</div>'; }} />
                      </a>
                    ) : (
                      <div className="w-full h-40 bg-gray-100 border border-gray-200 rounded-sm flex items-center justify-center text-gray-400 text-sm">Not uploaded</div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-2">CNIC Back</p>
                    {selectedKyc.cnicBackUrl ? (
                      <a href={getSecureFileUrl(selectedKyc.cnicBackUrl) || '#'} target="_blank" rel="noreferrer"
                        className="block border border-gray-300 rounded-sm overflow-hidden hover:border-green-500 transition-colors">
                        <img src={getSecureFileUrl(selectedKyc.cnicBackUrl) || ''} alt="CNIC Back" className="w-full h-40 object-cover bg-gray-100"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="w-full h-40 bg-gray-100 flex items-center justify-center text-gray-400 text-sm">Click to view document</div>'; }} />
                      </a>
                    ) : (
                      <div className="w-full h-40 bg-gray-100 border border-gray-200 rounded-sm flex items-center justify-center text-gray-400 text-sm">Not uploaded</div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Utility Bill (Address Proof) ── */}
              <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-green-800" /> Utility Bill (Address Proof)
                </h3>
                {selectedKyc.utilityBillUrl ? (
                  <a href={getSecureFileUrl(selectedKyc.utilityBillUrl) || '#'} target="_blank" rel="noreferrer"
                    className="block border border-gray-300 rounded-sm overflow-hidden hover:border-green-500 transition-colors max-w-sm">
                    <img src={getSecureFileUrl(selectedKyc.utilityBillUrl) || ''} alt="Utility Bill" className="w-full h-48 object-cover bg-gray-100"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400 text-sm">Click to view document</div>'; }} />
                  </a>
                ) : (
                  <div className="w-full max-w-sm h-32 bg-gray-100 border border-gray-200 rounded-sm flex items-center justify-center text-gray-400 text-sm">Not uploaded</div>
                )}
              </div>

              {/* ── Bank Details ── */}
              <div className="bg-gray-50 border border-gray-200 rounded-sm p-4">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-green-800" /> Bank Account Details
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Account Holder Name</span>
                    <p className="font-medium text-gray-900">{selectedKyc.bankAccountName || "—"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Bank Name</span>
                    <p className="font-medium text-gray-900">{selectedKyc.bankName || "—"}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Account Number / IBAN</span>
                    <p className="font-mono font-medium text-gray-900">{selectedKyc.bankAccountNumber || "—"}</p>
                  </div>
                </div>
              </div>

              {/* ── Admin Notes + Actions ── */}
              <div className="border-t border-gray-200 pt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Admin Notes (optional)</label>
                  <textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Add a note for your records or to inform the seller if rejected..."
                    rows={2} className="block w-full py-2 px-3 border border-gray-200 rounded-sm text-sm focus:ring-1 focus:ring-green-800 focus:border-green-800" />
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => handleUpdateStatus(selectedKyc.id, 'REJECTED')} disabled={processingId === selectedKyc.id}
                    className="inline-flex items-center px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-sm text-sm font-semibold transition-colors disabled:opacity-50">
                    <XCircle className="w-4 h-4 mr-1.5" /> Reject
                  </button>
                  <button onClick={() => handleUpdateStatus(selectedKyc.id, 'APPROVED')} disabled={processingId === selectedKyc.id}
                    className="inline-flex items-center px-5 py-2.5 bg-green-800 hover:bg-green-900 text-white rounded-sm text-sm font-semibold transition-colors disabled:opacity-50">
                    <CheckCircle className="w-4 h-4 mr-1.5" /> Approve
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
