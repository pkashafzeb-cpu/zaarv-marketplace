"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { MapPin, Plus, Trash2, Star, Edit, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    street: "", city: "", state: "", zip: "", country: "US", isDefault: false
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/customer/addresses');
      if (res.data.success) setAddresses(res.data.data);
    } catch (err) {
      setError("Failed to load addresses");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/customer/addresses', formData);
      if (res.data.success) {
        setShowForm(false);
        setFormData({ street: "", city: "", state: "", zip: "", country: "US", isDefault: false });
        fetchAddresses();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to add address");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/customer/addresses/${id}`);
      fetchAddresses();
    } catch (err) {
      alert("Failed to delete address");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Saved Addresses</h1>
            <p className="text-sm text-gray-500 mt-1">Manage your shipping and billing addresses.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center px-4 py-2.5 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Address
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-sm flex items-center mb-6">
            <AlertCircle className="w-5 h-5 mr-2" /> {error}
          </div>
        )}

        {/* Add Form */}
        {showForm && (
          <form onSubmit={handleAdd} className="bg-white rounded-sm border border-gray-100 shadow-sm p-6 mb-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
              <input type="text" required value={formData.street} onChange={(e) => setFormData({...formData, street: e.target.value})}
                className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input type="text" required value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})}
                  className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                <input type="text" required value={formData.state} onChange={(e) => setFormData({...formData, state: e.target.value})}
                  className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
                <input type="text" required value={formData.zip} onChange={(e) => setFormData({...formData, zip: e.target.value})}
                  className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isDefault" checked={formData.isDefault} onChange={(e) => setFormData({...formData, isDefault: e.target.checked})} className="rounded border-gray-300 text-green-800" />
              <label htmlFor="isDefault" className="text-sm text-gray-700">Set as default address</label>
            </div>
            <div className="flex gap-3">
              <button type="submit" className="px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm text-sm transition-colors">Save Address</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-6 py-2.5 border border-gray-200 text-gray-700 font-medium rounded-sm text-sm hover:bg-gray-50 transition-colors">Cancel</button>
            </div>
          </form>
        )}

        {/* Address List */}
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800"></div></div>
        ) : addresses.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-12 text-center">
            <MapPin className="w-12 h-12 text-gray-200 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 mb-2">No saved addresses</h2>
            <p className="text-gray-500">Add a shipping address to speed up checkout.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="bg-white rounded-sm border border-gray-100 shadow-sm p-6 flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 bg-green-50 text-green-800 rounded-sm"><MapPin className="w-5 h-5" /></div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{addr.street}</p>
                    <p className="text-sm text-gray-500">{addr.city}, {addr.state} {addr.zip}</p>
                    <p className="text-sm text-gray-500">{addr.country}</p>
                    {addr.isDefault && (
                      <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-900">
                        <Star className="w-3 h-3 mr-1" /> Default
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={() => handleDelete(addr.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6">
          <Link href="/profile" className="text-sm font-medium text-green-800 hover:text-green-900">← Back to Profile</Link>
        </div>
      </div>
    </div>
  );
}
