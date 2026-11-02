"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { 
  Bell, 
  CheckCheck, 
  Package, 
  Truck, 
  RotateCcw, 
  ShieldAlert, 
  Info, 
  CheckCircle2, 
  Clock, 
  ArrowLeft,
  ChevronRight,
  Filter
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function NotificationsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchNotifications();
  }, [isAuthenticated, categoryFilter]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const endpoint = categoryFilter === 'ALL'
        ? '/notifications'
        : `/notifications?category=${categoryFilter}`;
      const res = await api.get(endpoint);
      if (res.data.success) {
        setNotifications(res.data.data);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string, link?: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      if (link) {
        router.push(link);
      }
    } catch (err) {
      console.error("Failed to mark as read");
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await api.patch('/notifications/mark-all-read', {
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ORDER': return <Package className="w-5 h-5 text-blue-700" />;
      case 'SHIPMENT': return <Truck className="w-5 h-5 text-purple-700" />;
      case 'RETURN': return <RotateCcw className="w-5 h-5 text-amber-700" />;
      case 'DISPUTE': return <ShieldAlert className="w-5 h-5 text-red-600" />;
      default: return <Info className="w-5 h-5 text-green-800" />;
    }
  };

  const categories = [
    { label: "All", value: "ALL" },
    { label: "Orders", value: "ORDER" },
    { label: "Shipments", value: "SHIPMENT" },
    { label: "Returns", value: "RETURN" },
    { label: "Disputes", value: "DISPUTE" },
    { label: "System", value: "SYSTEM" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-10 font-sans text-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link href="/profile" className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Account
              </Link>
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
              <Bell className="w-7 h-7 text-green-800" /> Notifications
              {unreadCount > 0 && (
                <span className="bg-green-100 text-green-900 text-xs font-bold px-2.5 py-0.5 rounded-full border border-green-200">
                  {unreadCount} unread
                </span>
              )}
            </h1>
            <p className="text-sm text-gray-500 mt-1">Order confirmations, shipments, returns, and dispute notices.</p>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              disabled={markingAll}
              className="inline-flex items-center text-xs font-bold text-green-800 hover:text-green-900 bg-white border border-gray-200 px-3.5 py-2 rounded-sm shadow-xs transition-colors disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4 mr-1.5" />
              {markingAll ? "Marking..." : "Mark All as Read"}
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategoryFilter(cat.value)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                categoryFilter === cat.value
                  ? "bg-green-800 text-white shadow-xs"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-800 mx-auto"></div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm p-16 text-center">
            <Bell className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 mb-1">No notifications here</h2>
            <p className="text-gray-500 text-xs">You're all caught up! New updates on orders and activity will appear here.</p>
          </div>
        ) : (
          <div className="bg-white rounded-sm border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => handleMarkAsRead(notif.id, notif.link)}
                className={`p-4 sm:p-5 flex items-start gap-4 transition-colors cursor-pointer hover:bg-gray-50 ${
                  !notif.isRead ? "bg-green-50/30" : ""
                }`}
              >
                <div className={`p-2.5 rounded-sm flex-shrink-0 ${
                  !notif.isRead ? "bg-white shadow-xs border border-green-100" : "bg-gray-100"
                }`}>
                  {getCategoryIcon(notif.category)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className={`text-sm tracking-tight truncate ${!notif.isRead ? "font-bold text-gray-900" : "font-semibold text-gray-700"}`}>
                      {notif.title || notif.type.replace(/_/g, ' ')}
                    </h3>
                    <span className="text-[11px] text-gray-400 whitespace-nowrap flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {notif.message}
                  </p>

                  {notif.link && (
                    <div className="mt-2 text-xs font-semibold text-green-800 flex items-center gap-1">
                      <span>View details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {!notif.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-green-600 mt-2 flex-shrink-0" title="Unread" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
