"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { ShieldCheck, Upload, AlertCircle, Clock, CheckCircle2, XCircle, FileText, Image, User, Phone, MapPin, CreditCard, Zap } from "lucide-react";

export default function SellerKYCPage() {
  const [kyc, setKyc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // File uploads
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [utilityBillFile, setUtilityBillFile] = useState<File | null>(null);

  // Text fields
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankName, setBankName] = useState("");

  useEffect(() => {
    fetchKycStatus();
  }, []);

  const fetchKycStatus = async () => {
    try {
      const res = await api.get('/kyc/my-status');
      if (res.data.success) {
        const data = res.data.data;
        setKyc(data);
        if (data && data.status !== 'NOT_SUBMITTED') {
          setFullName(data.fullName || "");
          setPhoneNumber(data.phoneNumber || "");
          setAddress(data.address || "");
          setCity(data.city || "");
          setProvince(data.province || "");
          setBankAccountName(data.bankAccountName || "");
          setBankAccountNumber(data.bankAccountNumber || "");
          setBankName(data.bankName || "");
        }
      }
    } catch (err) {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phoneNumber || !address || !city) {
      setError("Please fill in all required personal details.");
      return;
    }
    if (!frontFile && !kyc?.cnicFrontUrl) {
      setError("Please upload CNIC Front image.");
      return;
    }
    if (!backFile && !kyc?.cnicBackUrl) {
      setError("Please upload CNIC Back image.");
      return;
    }
    if (!bankAccountName || !bankAccountNumber || !bankName) {
      setError("Please fill in all bank details.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = new FormData();
      payload.append('fullName', fullName);
      payload.append('phoneNumber', phoneNumber);
      payload.append('address', address);
      payload.append('city', city);
      if (province) payload.append('province', province);
      if (frontFile) payload.append('cnicFront', frontFile);
      if (backFile) payload.append('cnicBack', backFile);
      if (utilityBillFile) payload.append('utilityBill', utilityBillFile);
      payload.append('bankAccountName', bankAccountName);
      payload.append('bankAccountNumber', bankAccountNumber);
      payload.append('bankName', bankName);

      const res = await api.post('/kyc/submit', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        setSuccess("KYC submitted successfully! Our team will review it within 2-3 business days.");
        setFrontFile(null);
        setBackFile(null);
        setUtilityBillFile(null);
        fetchKycStatus();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to submit KYC.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
    </div>
  );

  const isApproved = kyc?.status === 'APPROVED';
  const isPending = kyc?.status === 'PENDING';

  const inputClass = "block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-white focus:ring-1 focus:ring-green-800 focus:border-green-800 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500";
  const fileClass = "block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-sm file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-800 hover:file:bg-green-100 disabled:opacity-50";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">KYC Verification</h1>
        <p className="mt-1 text-sm text-gray-500">Submit your identity, address proof, and bank documents to start receiving payouts.</p>
      </div>

      {/* Status Banners */}
      {isApproved && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-800 rounded-sm p-5">
          <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div><p className="font-bold text-green-900">KYC Approved!</p><p className="text-sm">Your store is fully verified.</p></div>
        </div>
      )}
      {isPending && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-sm p-5">
          <Clock className="w-6 h-6 text-amber-600 flex-shrink-0" />
          <div><p className="font-bold">KYC Under Review</p><p className="text-sm">Your documents are being reviewed. This typically takes 2-3 business days.</p></div>
        </div>
      )}
      {kyc?.status === 'REJECTED' && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-800 rounded-sm p-5">
          <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
          <div><p className="font-bold">KYC Rejected</p><p className="text-sm">{kyc.adminNotes || "Please resubmit with valid documents."}</p></div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-700 p-4 rounded-sm flex items-center border border-green-200">
          <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" /> {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center border border-red-200">
          <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ===== Section 1: Personal Information ===== */}
        <div className="bg-white rounded-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <User className="w-5 h-5 text-green-800" />
            <h3 className="text-base font-semibold text-gray-900">Personal Information</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="As per your CNIC" disabled={isApproved} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number <span className="text-red-500">*</span></label>
                <input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="e.g. 03001234567" disabled={isApproved} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Address <span className="text-red-500">*</span></label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House #, Street, Area" disabled={isApproved} className={inputClass} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City <span className="text-red-500">*</span></label>
                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Lahore" disabled={isApproved} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Province / State</label>
                <input type="text" value={province} onChange={(e) => setProvince(e.target.value)} placeholder="e.g. Punjab" disabled={isApproved} className={inputClass} />
              </div>
            </div>
          </div>
        </div>

        {/* ===== Section 2: CNIC Documents ===== */}
        <div className="bg-white rounded-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <FileText className="w-5 h-5 text-green-800" />
            <h3 className="text-base font-semibold text-gray-900">National ID (CNIC)</h3>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">CNIC Front Photo <span className="text-red-500">*</span></label>
              {kyc?.cnicFrontUrl && !frontFile && (
                <div className="mb-2 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
                  <Image className="w-4 h-4" /><span>Previously uploaded ✓</span>
                </div>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFrontFile(e.target.files?.[0] || null)} disabled={isApproved} className={fileClass} />
              {frontFile && <p className="text-xs text-gray-500 mt-1">Selected: {frontFile.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">CNIC Back Photo <span className="text-red-500">*</span></label>
              {kyc?.cnicBackUrl && !backFile && (
                <div className="mb-2 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
                  <Image className="w-4 h-4" /><span>Previously uploaded ✓</span>
                </div>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setBackFile(e.target.files?.[0] || null)} disabled={isApproved} className={fileClass} />
              {backFile && <p className="text-xs text-gray-500 mt-1">Selected: {backFile.name}</p>}
            </div>
          </div>
        </div>

        {/* ===== Section 3: Utility Bill (Address Proof) ===== */}
        <div className="bg-white rounded-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <Zap className="w-5 h-5 text-green-800" />
            <h3 className="text-base font-semibold text-gray-900">Address Proof (Utility Bill)</h3>
          </div>
          <div className="p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Gas Bill / Electric Bill / Phone Bill</label>
            {kyc?.utilityBillUrl && !utilityBillFile && (
              <div className="mb-2 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
                <Image className="w-4 h-4" /><span>Previously uploaded ✓</span>
              </div>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setUtilityBillFile(e.target.files?.[0] || null)} disabled={isApproved} className={fileClass} />
            {utilityBillFile && <p className="text-xs text-gray-500 mt-1">Selected: {utilityBillFile.name}</p>}
            <p className="text-xs text-gray-400 mt-1">Upload a recent gas, electric, or phone bill to verify your address. JPEG, PNG, PDF — max 5MB</p>
          </div>
        </div>

        {/* ===== Section 4: Bank Account Details ===== */}
        <div className="bg-white rounded-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-green-800" />
            <h3 className="text-base font-semibold text-gray-900">Bank Account Details</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Holder Name <span className="text-red-500">*</span></label>
                <input type="text" value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} placeholder="As it appears on your bank account" disabled={isApproved} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name <span className="text-red-500">*</span></label>
                <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. HBL, MCB, UBL" disabled={isApproved} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Number / IBAN <span className="text-red-500">*</span></label>
              <input type="text" value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} placeholder="e.g. PK36 SCBL 0000 0011 2345 6702" disabled={isApproved} className={`${inputClass} font-mono`} />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={submitting || isApproved}
            className="inline-flex items-center px-8 py-3 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            <Upload className="w-4 h-4 mr-2" />
            {submitting ? "Submitting..." : isApproved ? "Already Approved" : isPending ? "Resubmit Documents" : "Submit for Review"}
          </button>
        </div>
      </form>
    </div>
  );
}
