"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { User, Lock, MapPin, Package, Heart, LogOut, ChevronRight, Bell, Star } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (user) {
      setFormData({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: "",
      });
    }
  }, [isAuthenticated, user, router]);

  if (!mounted || !isAuthenticated || !user) return null;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const res = await api.put("/customer/profile", formData);
      if (res.data.success) {
        setMessage({ type: "success", text: "Profile updated successfully!" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to save" });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const res = await api.put("/customer/password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      if (res.data.success) {
        setMessage({ type: "success", text: "Password changed successfully!" });
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to change password." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const quickLinks = [
    { name: "My Orders", href: "/profile/orders", icon: Package, desc: "Track your purchases" },
    { name: "Addresses", href: "/profile/addresses", icon: MapPin, desc: "Manage shipping addresses" },
    { name: "My Wishlist", href: "/wishlist", icon: Heart, desc: "Saved products" },
    { name: "Notifications", href: "/notifications", icon: Bell, desc: "Order & activity updates" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Account</h1>
            <p className="mt-1 text-sm text-gray-500">Manage your profile, addresses, and orders.</p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-sm transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </button>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                href={link.href}
                className="bg-white rounded-sm border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-50 text-green-800 rounded-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{link.name}</p>
                    <p className="text-xs text-gray-500">{link.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-500 transition-colors" />
              </Link>
            );
          })}
        </div>

        {/* Profile / Password Tabs */}
        <div className="bg-white rounded-sm border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-100">
            <button
              onClick={() => setActiveTab("profile")}
              className={`flex-1 py-4 text-sm font-semibold text-center transition-colors ${
                activeTab === "profile" ? "text-green-800 border-b-2 border-green-800 bg-green-50/30" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <User className="w-4 h-4 inline mr-2" /> Personal Information
            </button>
            <button
              onClick={() => setActiveTab("password")}
              className={`flex-1 py-4 text-sm font-semibold text-center transition-colors ${
                activeTab === "password" ? "text-green-800 border-b-2 border-green-800 bg-green-50/30" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Lock className="w-4 h-4 inline mr-2" /> Change Password
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {message.text && (
              <div className={`mb-6 p-4 rounded-sm text-sm flex items-center ${
                message.type === "error" ? "bg-red-50 text-red-600 border border-red-100" : "bg-green-50 text-green-700 border border-green-100"
              }`}>
                {message.text}
              </div>
            )}

            {activeTab === "profile" && (
              <form onSubmit={handleProfileSave} className="space-y-6 max-w-lg">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-green-800 to-green-800 flex items-center justify-center text-2xl font-bold text-white">
                    {user.firstName[0]}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{user.firstName} {user.lastName}</p>
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                    className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>
            )}

            {activeTab === "password" && (
              <form onSubmit={handlePasswordChange} className="space-y-6 max-w-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    className="block w-full py-2.5 px-3 border border-gray-200 rounded-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-800 focus:border-transparent transition-all sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-sm transition-colors disabled:opacity-50"
                >
                  {saving ? "Changing..." : "Change Password"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
