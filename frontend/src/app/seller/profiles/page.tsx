"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import {
  Plus, Trash2, Edit, Save, X, Truck, RotateCcw,
  AlertCircle, CheckCircle, Package, Clock
} from "lucide-react";

// ─────────────────── Types ───────────────────
interface ShippingProfile {
  id: string;
  name: string;
  processingTime: string;
  domesticCarrier: string | null;
  domesticCostCents: number;
  expressCostCents: number | null;
  freeShipping: boolean;
  isDefault: boolean;
}

interface ReturnProfile {
  id: string;
  name: string;
  acceptReturns: boolean;
  returnWindowDays: number;
  returnShippingPaidBy: string;
  refundMethod: string;
  policyDetails: string | null;
  isDefault: boolean;
}

const defaultShipping = {
  id: "", name: "", processingTime: "1-3 business days",
  domesticCarrier: "", domesticCostCents: "0",
  expressCostCents: "", freeShipping: false, isDefault: false
};

const defaultReturn = {
  id: "", name: "", acceptReturns: true,
  returnWindowDays: "30", returnShippingPaidBy: "BUYER",
  refundMethod: "MONEY_BACK", policyDetails: "", isDefault: false
};

export default function SellerProfilesPage() {
  const [shippingProfiles, setShippingProfiles] = useState<ShippingProfile[]>([]);
  const [returnProfiles, setReturnProfiles] = useState<ReturnProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Shipping form
  const [showShipForm, setShowShipForm] = useState(false);
  const [shipForm, setShipForm] = useState<any>(defaultShipping);
  const [shipSaving, setShipSaving] = useState(false);

  // Return form
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnForm, setReturnForm] = useState<any>(defaultReturn);
  const [returnSaving, setReturnSaving] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [shipRes, retRes] = await Promise.all([
        api.get('/seller/shipping-profiles'),
        api.get('/seller/return-profiles')
      ]);
      if (shipRes.data.success) setShippingProfiles(shipRes.data.data);
      if (retRes.data.success) setReturnProfiles(retRes.data.data);
    } catch (err) {
      setError("Failed to load profiles.");
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  // ── Shipping ──
  const handleShipEdit = (p: ShippingProfile) => {
    setShipForm({
      id: p.id,
      name: p.name,
      processingTime: p.processingTime,
      domesticCarrier: p.domesticCarrier || "",
      domesticCostCents: String(p.domesticCostCents),
      expressCostCents: p.expressCostCents ? String(p.expressCostCents) : "",
      freeShipping: p.freeShipping,
      isDefault: p.isDefault
    });
    setShowShipForm(true);
  };

  const handleShipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShipSaving(true);
    try {
      const payload = {
        ...shipForm,
        domesticCostCents: parseInt(shipForm.domesticCostCents) || 0,
        expressCostCents: shipForm.expressCostCents ? parseInt(shipForm.expressCostCents) : null
      };
      const res = await api.post('/seller/shipping-profiles', payload);
      if (res.data.success) {
        if (shipForm.id) {
          setShippingProfiles(prev => prev.map(p => p.id === shipForm.id ? res.data.data : p));
        } else {
          setShippingProfiles(prev => [res.data.data, ...prev]);
        }
        setShowShipForm(false);
        setShipForm(defaultShipping);
        showSuccess("Shipping profile saved!");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save shipping profile.");
    } finally {
      setShipSaving(false);
    }
  };

  const handleShipDelete = async (id: string) => {
    if (!confirm("Delete this shipping profile? Any products using it will lose the link.")) return;
    try {
      await api.delete(`/seller/shipping-profiles/${id}`);
      setShippingProfiles(prev => prev.filter(p => p.id !== id));
      showSuccess("Shipping profile deleted.");
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to delete shipping profile.");
    }
  };

  // ── Return ──
  const handleReturnEdit = (p: ReturnProfile) => {
    setReturnForm({
      id: p.id,
      name: p.name,
      acceptReturns: p.acceptReturns,
      returnWindowDays: String(p.returnWindowDays),
      returnShippingPaidBy: p.returnShippingPaidBy,
      refundMethod: p.refundMethod,
      policyDetails: p.policyDetails || "",
      isDefault: p.isDefault
    });
    setShowReturnForm(true);
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReturnSaving(true);
    try {
      const payload = {
        ...returnForm,
        returnWindowDays: parseInt(returnForm.returnWindowDays) || 30
      };
      const res = await api.post('/seller/return-profiles', payload);
      if (res.data.success) {
        if (returnForm.id) {
          setReturnProfiles(prev => prev.map(p => p.id === returnForm.id ? res.data.data : p));
        } else {
          setReturnProfiles(prev => [res.data.data, ...prev]);
        }
        setShowReturnForm(false);
        setReturnForm(defaultReturn);
        showSuccess("Return policy saved!");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save return profile.");
    } finally {
      setReturnSaving(false);
    }
  };

  const handleReturnDelete = async (id: string) => {
    if (!confirm("Delete this return policy? Any products using it will lose the link.")) return;
    try {
      await api.delete(`/seller/return-profiles/${id}`);
      setReturnProfiles(prev => prev.filter(p => p.id !== id));
      showSuccess("Return policy deleted.");
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to delete return policy.");
    }
  };

  const formatCents = (cents: number) => cents === 0 ? "Free" : `$${(cents / 100).toFixed(2)}`;

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Shipping & Return Profiles</h1>
        <p className="mt-1 text-sm text-gray-500">Create reusable profiles and attach them to your listings instead of entering shipping and return details every time.</p>
      </div>

      {/* Feedback */}
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-sm flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          <button onClick={() => setError("")} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 text-green-800 p-4 rounded-sm flex items-center gap-2 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" /> {successMsg}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
        </div>
      ) : (
        <>
          {/* ─────────── SHIPPING PROFILES ─────────── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-green-700" />
                <h2 className="text-lg font-bold text-gray-900">Shipping Profiles</h2>
                <span className="text-sm text-gray-400">({shippingProfiles.length})</span>
              </div>
              {!showShipForm && (
                <button
                  onClick={() => { setShipForm(defaultShipping); setShowShipForm(true); }}
                  className="inline-flex items-center px-3 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> New Profile
                </button>
              )}
            </div>

            {/* Shipping Form */}
            {showShipForm && (
              <form onSubmit={handleShipSubmit} className="bg-white rounded-sm border border-green-200 shadow-sm p-6 mb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">{shipForm.id ? "Edit Shipping Profile" : "New Shipping Profile"}</h3>
                  <button type="button" onClick={() => setShowShipForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Profile Name *</label>
                    <input type="text" required value={shipForm.name}
                      onChange={e => setShipForm({ ...shipForm, name: e.target.value })}
                      placeholder="e.g. Standard Domestic"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Processing Time</label>
                    <select value={shipForm.processingTime}
                      onChange={e => setShipForm({ ...shipForm, processingTime: e.target.value })}
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm">
                      {["Same day", "1 business day", "1-2 business days", "1-3 business days", "3-5 business days", "5-7 business days"].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Carrier</label>
                    <input type="text" value={shipForm.domesticCarrier}
                      onChange={e => setShipForm({ ...shipForm, domesticCarrier: e.target.value })}
                      placeholder="e.g. TCS, Leopards, DHL"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Standard Shipping Cost (PKR cents)</label>
                    <input type="number" min="0" value={shipForm.domesticCostCents}
                      disabled={shipForm.freeShipping}
                      onChange={e => setShipForm({ ...shipForm, domesticCostCents: e.target.value })}
                      placeholder="e.g. 20000 = Rs. 200"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm disabled:opacity-40" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Express Cost (cents, optional)</label>
                    <input type="number" min="0" value={shipForm.expressCostCents}
                      onChange={e => setShipForm({ ...shipForm, expressCostCents: e.target.value })}
                      placeholder="Leave blank if not offered"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={shipForm.freeShipping}
                        onChange={e => setShipForm({ ...shipForm, freeShipping: e.target.checked, domesticCostCents: e.target.checked ? "0" : shipForm.domesticCostCents })}
                        className="w-4 h-4 accent-green-800" />
                      <span className="text-sm text-gray-700 font-medium">Free Shipping</span>
                    </label>
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={shipForm.isDefault}
                        onChange={e => setShipForm({ ...shipForm, isDefault: e.target.checked })}
                        className="w-4 h-4 accent-green-800" />
                      <span className="text-sm text-gray-700 font-medium">Set as Default Profile</span>
                    </label>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={shipSaving}
                    className="inline-flex items-center px-5 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors disabled:opacity-50">
                    <Save className="w-4 h-4 mr-1.5" /> {shipSaving ? "Saving..." : "Save Profile"}
                  </button>
                  <button type="button" onClick={() => setShowShipForm(false)}
                    className="px-5 py-2.5 border border-gray-200 text-gray-600 font-semibold rounded-sm text-sm hover:bg-gray-50 transition-colors">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Shipping Profiles List */}
            {shippingProfiles.length === 0 ? (
              <div className="bg-white rounded-sm border border-gray-100 p-10 text-center">
                <Truck className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-sm text-gray-500">No shipping profiles yet. Create one to reuse across listings.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shippingProfiles.map(p => (
                  <div key={p.id} className="bg-white rounded-sm border border-gray-100 shadow-sm p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{p.name}</p>
                        {p.domesticCarrier && <p className="text-xs text-gray-500 mt-0.5">via {p.domesticCarrier}</p>}
                        {p.isDefault && <span className="inline-flex px-1.5 py-0.5 bg-green-100 text-green-800 rounded text-[10px] font-bold mt-1">DEFAULT</span>}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => handleShipEdit(p)} className="p-1.5 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded transition-colors"><Edit className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleShipDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        <span>{p.processingTime}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-gray-400" />
                        <span>Standard: {p.freeShipping ? <span className="text-green-700 font-semibold">Free</span> : formatCents(p.domesticCostCents)}</span>
                      </div>
                      {p.expressCostCents != null && (
                        <div className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-gray-400" />
                          <span>Express: {formatCents(p.expressCostCents)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ─────────── RETURN PROFILES ─────────── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-green-700" />
                <h2 className="text-lg font-bold text-gray-900">Return Policies</h2>
                <span className="text-sm text-gray-400">({returnProfiles.length})</span>
              </div>
              {!showReturnForm && (
                <button
                  onClick={() => { setReturnForm(defaultReturn); setShowReturnForm(true); }}
                  className="inline-flex items-center px-3 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> New Policy
                </button>
              )}
            </div>

            {/* Return Form */}
            {showReturnForm && (
              <form onSubmit={handleReturnSubmit} className="bg-white rounded-sm border border-green-200 shadow-sm p-6 mb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">{returnForm.id ? "Edit Return Policy" : "New Return Policy"}</h3>
                  <button type="button" onClick={() => setShowReturnForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Policy Name *</label>
                    <input type="text" required value={returnForm.name}
                      onChange={e => setReturnForm({ ...returnForm, name: e.target.value })}
                      placeholder="e.g. 30-Day Free Returns"
                      className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm" />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={returnForm.acceptReturns}
                        onChange={e => setReturnForm({ ...returnForm, acceptReturns: e.target.checked })}
                        className="w-4 h-4 accent-green-800" />
                      <span className="text-sm text-gray-700 font-medium">Accept Returns</span>
                    </label>
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={returnForm.isDefault}
                        onChange={e => setReturnForm({ ...returnForm, isDefault: e.target.checked })}
                        className="w-4 h-4 accent-green-800" />
                      <span className="text-sm text-gray-700 font-medium">Set as Default Policy</span>
                    </label>
                  </div>
                  {returnForm.acceptReturns && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Return Window (days)</label>
                        <select value={returnForm.returnWindowDays}
                          onChange={e => setReturnForm({ ...returnForm, returnWindowDays: e.target.value })}
                          className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm">
                          {["7", "14", "30", "45", "60", "90"].map(d => (
                            <option key={d} value={d}>{d} days</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Return Shipping Paid By</label>
                        <select value={returnForm.returnShippingPaidBy}
                          onChange={e => setReturnForm({ ...returnForm, returnShippingPaidBy: e.target.value })}
                          className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm">
                          <option value="BUYER">Buyer pays return shipping</option>
                          <option value="SELLER">Seller pays return shipping</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Refund Method</label>
                        <select value={returnForm.refundMethod}
                          onChange={e => setReturnForm({ ...returnForm, refundMethod: e.target.value })}
                          className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm">
                          <option value="MONEY_BACK">Money Back</option>
                          <option value="EXCHANGE">Exchange Only</option>
                          <option value="STORE_CREDIT">Store Credit</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Additional Policy Details</label>
                        <textarea rows={3} value={returnForm.policyDetails}
                          onChange={e => setReturnForm({ ...returnForm, policyDetails: e.target.value })}
                          placeholder="e.g. Item must be in original packaging. Returns not accepted for opened electronics."
                          className="block w-full py-2 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 text-sm resize-none" />
                      </div>
                    </>
                  )}
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={returnSaving}
                    className="inline-flex items-center px-5 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors disabled:opacity-50">
                    <Save className="w-4 h-4 mr-1.5" /> {returnSaving ? "Saving..." : "Save Policy"}
                  </button>
                  <button type="button" onClick={() => setShowReturnForm(false)}
                    className="px-5 py-2.5 border border-gray-200 text-gray-600 font-semibold rounded-sm text-sm hover:bg-gray-50 transition-colors">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Return Profiles List */}
            {returnProfiles.length === 0 ? (
              <div className="bg-white rounded-sm border border-gray-100 p-10 text-center">
                <RotateCcw className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-sm text-gray-500">No return policies yet. Create one to attach to your listings.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {returnProfiles.map(p => (
                  <div key={p.id} className="bg-white rounded-sm border border-gray-100 shadow-sm p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{p.name}</p>
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium mt-1 ${p.acceptReturns ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                          {p.acceptReturns ? "Returns Accepted" : "No Returns"}
                        </span>
                        {p.isDefault && <span className="inline-flex px-1.5 py-0.5 bg-green-100 text-green-800 rounded text-[10px] font-bold mt-1 ml-1">DEFAULT</span>}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => handleReturnEdit(p)} className="p-1.5 text-gray-400 hover:text-green-800 hover:bg-green-50 rounded transition-colors"><Edit className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleReturnDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    {p.acceptReturns && (
                      <div className="space-y-1.5 text-xs text-gray-600">
                        <div>{p.returnWindowDays}-day window &middot; {p.refundMethod.replace(/_/g, ' ')}</div>
                        <div>{p.returnShippingPaidBy === 'SELLER' ? 'Seller pays return shipping' : 'Buyer pays return shipping'}</div>
                        {p.policyDetails && <p className="text-gray-400 italic truncate">{p.policyDetails}</p>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
