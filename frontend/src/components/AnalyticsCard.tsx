"use client";

import { useState } from "react";
import { 
  TrendingUp, 
  FileText, 
  ChevronDown, 
  AlertTriangle, 
  Package, 
  RotateCcw
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";

export interface HourlyDataPoint {
  time: string;
  sales: number;
  prevSales?: number;
}

interface AnalyticsCardProps {
  totalSales?: number;
  totalOrders?: number;
  conversionRate?: number;
  visitors?: number;
  ordersToFulfill?: number;
  highRiskOrders?: number;
  chargebacks?: number;
  chartData?: HourlyDataPoint[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 text-white text-xs rounded-lg p-2.5 shadow-xl border border-gray-800">
        <p className="font-semibold text-gray-300 mb-1">{label}</p>
        <p className="text-sky-400 font-bold">
          Sales: ${Number(payload[0]?.value || 0).toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

export default function AnalyticsCard({
  totalSales = 0,
  totalOrders = 0,
  conversionRate,
  visitors,
  ordersToFulfill = 0,
  highRiskOrders = 0,
  chargebacks = 0,
  chartData = []
}: AnalyticsCardProps) {
  const [timeframe, setTimeframe] = useState("Today");
  const data = chartData && chartData.length > 0 ? chartData : [];
  const hasSalesData = data.some((d) => (d.sales || 0) > 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-7 space-y-6">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-3">
          {/* Timeframe Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-gray-100 text-gray-800 text-xs font-semibold rounded-lg">
            <span>{timeframe}</span>
          </div>

          {/* Activity Indicator */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{visitors !== null && visitors !== undefined ? `${visitors} visitors` : "Live Activity"}</span>
          </div>
        </div>

        {/* Report Button */}
        <div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg transition-colors shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-gray-500" />
            <span>Report</span>
          </button>
        </div>
      </div>

      {/* Main Stats Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
        <div>
          <p className="text-xs font-medium text-gray-500 tracking-wide">Total sales</p>
          <div className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-1 tracking-tight">
            ${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            <span>Gross revenue</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-gray-500 tracking-wide">Total orders</p>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">
            {totalOrders}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            <span>Processed orders</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-gray-500 tracking-wide">Conversion</p>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">
            {conversionRate !== null && conversionRate !== undefined ? `${conversionRate}%` : "—"}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            <span>{conversionRate !== null && conversionRate !== undefined ? "Order conversion" : "Tracking pending"}</span>
          </div>
        </div>
      </div>

      {/* Real Interactive Recharts Graph or Clean Empty State */}
      <div className="w-full h-56 pt-2 select-none">
        {!hasSalesData ? (
          <div className="w-full h-full flex flex-col items-center justify-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50 text-gray-400 p-6 text-center">
            <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-600">No sales recorded yet for this period</p>
            <p className="text-xs text-gray-400 mt-1 max-w-sm">
              Hourly order breakdown will automatically populate here as customers complete purchases.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="liveSalesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                tickFormatter={(v) => `$${v >= 1000 ? `${v / 1000}K` : v}`}
                domain={[0, 'auto']}
              />

              <Tooltip content={<CustomTooltip />} />

              {/* Current Sales Filled Area with Smooth Curve */}
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#0284c7"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#liveSalesGradient)"
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Operational Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-gray-100/70 transition-colors flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 shadow-2xs">
            <Package className="w-5 h-5 text-gray-700" />
          </div>
          <div>
            <div className="text-lg font-bold text-gray-900">{ordersToFulfill}</div>
            <div className="text-xs text-gray-500 font-medium">Orders to fulfill</div>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-gray-100/70 transition-colors flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-amber-600 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <div className="text-lg font-bold text-gray-900">{highRiskOrders}</div>
            <div className="text-xs text-gray-500 font-medium">Open disputes</div>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-gray-100/70 transition-colors flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 shadow-2xs">
            <RotateCcw className="w-5 h-5 text-gray-700" />
          </div>
          <div>
            <div className="text-lg font-bold text-gray-900">{chargebacks}</div>
            <div className="text-xs text-gray-500 font-medium">Chargebacks</div>
          </div>
        </div>
      </div>
    </div>
  );
}
