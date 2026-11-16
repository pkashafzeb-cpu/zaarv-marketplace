"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Package, ShoppingCart, DollarSign, TrendingUp, AlertCircle, Plus, AlertTriangle, ShieldCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import AnalyticsCard from "@/components/AnalyticsCard";

export default function SellerDashboardPage() {
  const [stats, setStats] = useState<any>({
    totalSales: 0,
    totalSalesCents: 0,
    totalOrders: 0,
    activeProducts: 0,
    pendingFulfillment: 0,
    hourlyChart: [],
    metrics: {}
  });
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [outOfStockCount, setOutOfStockCount] = useState(0);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/seller/dashboard');
        if (res.data.success && res.data.data) {
          const data = res.data.data;
          setStats(data);
          setKycStatus(data.kycStatus?.status || null);
          setLowStockCount(data.lowStockProducts ?? 0);
          setOutOfStockCount(data.outOfStockProducts ?? 0);
        }
      } catch (err: any) {
        if (err?.response?.status !== 403) {
          console.error("Failed to load dashboard stats", err);
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, []);

  const totalSalesDollars = stats.totalSalesCents > 0
    ? stats.totalSalesCents / 100
    : (stats.totalSales > 0 ? stats.totalSales / 100 : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Store Overview</h1>
          <p className="mt-1 text-sm text-gray-500">Welcome back. Here is what's happening with your store today.</p>
        </div>
        <Link 
          href="/seller/products/new"
          className="inline-flex items-center px-4 py-2 bg-green-800 hover:bg-green-900 text-white text-sm font-semibold rounded-sm transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" /> Add New Product
        </Link>
      </div>

      {/* Alert Banners */}
      {!loading && (
        <div className="space-y-3">
          {/* KYC Warning */}
          {kycStatus && kycStatus !== 'APPROVED' && (
            <div className={`flex items-center justify-between gap-4 p-4 rounded-sm border ${
              kycStatus === 'REJECTED'
                ? 'bg-red-50 border-red-200 text-red-900'
                : kycStatus === 'PENDING'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}>
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold">
                    {kycStatus === 'REJECTED' && 'KYC Rejected — Resubmission Required'}
                    {kycStatus === 'PENDING' && 'KYC Under Review'}
                    {kycStatus === 'NOT_SUBMITTED' && 'KYC Not Submitted — Required for Payouts'}
                  </p>
                  <p className="text-xs mt-0.5 opacity-80">
                    {kycStatus === 'REJECTED' && 'Your documents were rejected. Please resubmit with valid documents to continue receiving payouts.'}
                    {kycStatus === 'PENDING' && 'Your documents are being reviewed. This takes 2-3 business days.'}
                    {kycStatus === 'NOT_SUBMITTED' && 'Complete KYC verification to receive your earnings from sales.'}
                  </p>
                </div>
              </div>
              <Link href="/seller/kyc" className="text-xs font-semibold underline flex items-center gap-1 flex-shrink-0">
                Go to KYC <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          {/* Low Stock Warning */}
          {(lowStockCount > 0 || outOfStockCount > 0) && (
            <div className="flex items-center justify-between gap-4 p-4 rounded-sm border bg-orange-50 border-orange-200 text-orange-900">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold">Inventory Alert</p>
                  <p className="text-xs mt-0.5 opacity-80">
                    {outOfStockCount > 0 && `${outOfStockCount} product${outOfStockCount > 1 ? 's' : ''} out of stock. `}
                    {lowStockCount > 0 && `${lowStockCount} product${lowStockCount > 1 ? 's' : ''} running low (≤5 units).`}
                  </p>
                </div>
              </div>
              <Link href="/seller/products" className="text-xs font-semibold underline flex items-center gap-1 flex-shrink-0">
                Manage Inventory <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Modern Analytics & Real Interactive Curve */}
      <AnalyticsCard
        totalSales={totalSalesDollars}
        totalOrders={stats.totalOrders || 0}
        conversionRate={stats.metrics?.conversionRate ?? undefined}
        visitors={stats.metrics?.visitors ?? undefined}
        ordersToFulfill={stats.metrics?.ordersToFulfill ?? stats.pendingOrders ?? 0}
        highRiskOrders={stats.metrics?.highRiskOrders ?? stats.openDisputes ?? 0}
        chargebacks={stats.metrics?.chargebacks || 0}
        chartData={stats.hourlyChart || []}
      />
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white rounded-sm p-5 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Gross Sales</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                ${loading ? '...' : totalSalesDollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-800 rounded-sm">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
            <span className="text-green-700 font-medium">Active Store</span>
          </div>
        </div>

        <div className="bg-white rounded-sm p-5 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Orders</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{loading ? '...' : (stats.totalOrders ?? 0)}</p>
            </div>
            <div className="p-3 bg-green-50 text-green-800 rounded-sm">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-sm p-5 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Products</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{loading ? '...' : (stats.totalProducts ?? 0)}</p>
            </div>
            <div className="p-3 bg-green-50 text-green-800 rounded-sm">
              <Package className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="relative bg-white rounded-sm p-5 border border-amber-200">
          <div className="absolute top-0 left-0 w-full h-1 bg-amber-400 rounded-t-sm"></div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-amber-800">Pending Fulfillment</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{loading ? '...' : (stats.metrics?.ordersToFulfill ?? stats.pendingOrders ?? 0)}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-sm">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-sm border border-gray-200 p-8 text-center">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to sell?</h3>
        <p className="text-gray-500 max-w-lg mx-auto mb-6">
          Your dashboard is live and connected to your store. Start adding products to your catalog to appear in the marketplace.
        </p>
        <Link 
          href="/seller/products/new"
          className="inline-flex items-center px-6 py-3 bg-green-800 hover:bg-green-900 text-white font-medium rounded-sm transition-colors"
        >
          Add Your First Product
        </Link>
      </div>
    </div>
  );
}
