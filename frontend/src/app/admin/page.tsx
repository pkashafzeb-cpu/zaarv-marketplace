"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Users, DollarSign, ShoppingBag, ShieldAlert, ArrowUpRight, LayoutDashboard } from "lucide-react";
import AnalyticsCard from "@/components/AnalyticsCard";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>({
    totalUsers: 0,
    activeStores: 0,
    pendingKYC: 0,
    totalSalesCents: 0,
    totalOrders: 0,
    hourlyChart: [],
    metrics: {}
  });

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await api.get('/seller/admin-stats');
        if (res.data.success && res.data.data) {
          setStats(res.data.data);
        }
      } catch (err: any) {
        // Silently ignore 403 (role mismatch during navigation)
        if (err?.response?.status !== 403) {
          console.error("Failed to load admin dashboard stats");
        }
      }
    };

    fetchAdminStats();
  }, []);

  const totalSalesDollars = stats.totalSalesCents ? stats.totalSalesCents / 100 : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Platform Overview</h1>
        <p className="mt-1 text-sm text-gray-500">Monitor your marketplace performance and pending actions.</p>
      </div>

      {/* Modern Analytics & Real Interactive Curve */}
      <AnalyticsCard
        totalSales={totalSalesDollars}
        totalOrders={stats.totalOrders || 0}
        conversionRate={stats.metrics?.conversionRate ?? undefined}
        visitors={stats.metrics?.visitors ?? undefined}
        ordersToFulfill={stats.metrics?.ordersToFulfill || 0}
        highRiskOrders={stats.metrics?.highRiskOrders || 0}
        chargebacks={stats.metrics?.chargebacks || 0}
        chartData={stats.hourlyChart || []}
      />
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Users</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
            <div className="p-3 bg-green-50 text-green-800 rounded-sm">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-gray-400">
            <span>Registered customer & seller accounts</span>
          </div>
        </div>

        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Gross Sales</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                ${totalSalesDollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-sm">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-gray-400">
            <span>Platform lifetime volume</span>
          </div>
        </div>

        <div className="bg-white rounded-sm p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Stores</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.activeStores}</p>
            </div>
            <div className="p-3 bg-green-50 text-green-800 rounded-sm">
              <ShoppingBag className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-gray-400">
            <span>Verified merchant storefronts</span>
          </div>
        </div>

        <div className="bg-white rounded-sm p-6 border border-amber-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-amber-400"></div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-amber-800">Action Required</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.pendingKYC}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-sm">
              <ShieldAlert className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-amber-600 font-medium">Pending KYC Approvals</span>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-sm border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Platform Activity</h2>
          <div className="text-center py-12 text-gray-400 flex flex-col items-center">
            <LayoutDashboard className="w-12 h-12 mb-3 text-gray-200" />
            <p>Activity feed will populate as users interact with the platform.</p>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-sm shadow-sm p-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <ShoppingBag className="w-32 h-32" />
          </div>
          <div className="relative z-10">
            <h2 className="text-lg font-bold mb-2">ZAARVE v1.0</h2>
            <p className="text-gray-400 text-sm mb-6">
              The platform is running smoothly. Use the navigation to manage sellers and platform settings.
            </p>
            <div className="space-y-3">
              <Link 
                href="/admin/kyc" 
                className="w-full bg-white/10 hover:bg-white/20 text-left px-4 py-3 rounded-sm text-sm font-medium transition-colors flex justify-between items-center"
              >
                Review Pending KYC
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link 
                href="/admin/settings" 
                className="w-full bg-white/10 hover:bg-white/20 text-left px-4 py-3 rounded-sm text-sm font-medium transition-colors flex justify-between items-center"
              >
                Update Commission Rates
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
