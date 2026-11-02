"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Save, AlertCircle, Percent, DollarSign, Clock } from "lucide-react";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    platformCommissionRate: 0.05,
    perOrderChargeCents: 50,
    advertisingFeeRate: 0.02,
    globalReturnWindowDays: 14
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/settings');
        if (res.data.success && res.data.data) {
          setSettings(res.data.data);
        }
      } catch (err: any) {
        setMessage({ type: "error", text: "Failed to load platform settings." });
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await api.put('/settings', {
        platformCommissionRate: parseFloat(settings.platformCommissionRate.toString()),
        perOrderChargeCents: parseInt(settings.perOrderChargeCents.toString(), 10),
        advertisingFeeRate: parseFloat(settings.advertisingFeeRate.toString()),
        globalReturnWindowDays: parseInt(settings.globalReturnWindowDays.toString(), 10)
      });
      
      if (res.data.success) {
        setMessage({ type: "success", text: "Settings saved successfully!" });
        setSettings(res.data.data);
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to save settings." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Platform Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Configure global marketplace fees, commissions, and policies.</p>
      </div>

      {message.text && (
        <div className={`px-4 py-3 rounded-lg flex items-center ${
          message.type === 'error' ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'
        }`}>
          <AlertCircle className="w-5 h-5 mr-2" />
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-sm shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 sm:p-8 space-y-8">
          
          {/* Revenue & Commission Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-2 mb-6">Revenue & Fees</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Global Commission Rate
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Percent className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={settings.platformCommissionRate}
                    onChange={(e) => setSettings({ ...settings, platformCommissionRate: parseFloat(e.target.value) })}
                    className="block w-full pl-10 py-2.5 sm:text-sm border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">e.g. 0.05 for 5%</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Per-Order Flat Charge (Cents)
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    required
                    value={settings.perOrderChargeCents}
                    onChange={(e) => setSettings({ ...settings, perOrderChargeCents: parseInt(e.target.value) || 0 })}
                    className="block w-full pl-10 py-2.5 sm:text-sm border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">cents</span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-gray-500">Value currently represents ${(settings.perOrderChargeCents / 100).toFixed(2)}</p>
              </div>

            </div>
          </div>

          {/* Operations Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-2 mb-6">Operations & Policies</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Return Window
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Clock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    required
                    value={settings.globalReturnWindowDays}
                    onChange={(e) => setSettings({ ...settings, globalReturnWindowDays: parseInt(e.target.value) || 0 })}
                    className="block w-full pl-10 py-2.5 sm:text-sm border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">Days</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Advertising Fee Rate (Optional)
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Percent className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={settings.advertisingFeeRate}
                    onChange={(e) => setSettings({ ...settings, advertisingFeeRate: parseFloat(e.target.value) })}
                    className="block w-full pl-10 py-2.5 sm:text-sm border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all"
                  />
                </div>
              </div>

            </div>
          </div>

        </div>

        <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center px-6 py-2.5 border border-transparent text-sm font-semibold rounded-lg shadow-sm text-white bg-green-800 hover:bg-green-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-800 disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      </form>
    </div>
  );
}
