import React from 'react';
import { TrendingUp, PieChart, Layers } from 'lucide-react';

export default function AnalyticsCharts({ charts }) {
  if (!charts) return null;

  const { sevenDaySales = [], statusBreakdown = [], categorySales = [] } = charts;

  // Max revenue for scaling
  const maxRevenue = Math.max(1, ...sevenDaySales.map((s) => s.daily_revenue || 0));
  const totalCategorySales = categorySales.reduce((acc, c) => acc + (c.total_sales || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* 7-Day Revenue & Orders Trend */}
      <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm">7-Day Sales & Dispatch Trend</h4>
              <p className="text-xs text-slate-500">Daily revenue and order volume distribution</p>
            </div>
          </div>
        </div>

        {/* Dynamic Bar Chart */}
        <div className="pt-6 pb-2">
          {sevenDaySales.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
              No recent sales history available
            </div>
          ) : (
            <div className="h-56 flex items-end justify-between gap-3 pt-6">
              {sevenDaySales.map((item, idx) => {
                const heightPercent = Math.max(12, Math.round(((item.daily_revenue || 0) / maxRevenue) * 100));

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    {/* Tooltip on hover */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] py-1 px-2 rounded-md whitespace-nowrap mb-1 shadow-lg pointer-events-none font-mono">
                      ₹{item.daily_revenue?.toLocaleString('en-IN')} ({item.orders_count} orders)
                    </div>

                    {/* Bar */}
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full max-w-[42px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-xl transition-all group-hover:from-emerald-500 group-hover:to-teal-300 shadow-sm"
                    />

                    {/* Date label */}
                    <span className="text-[10px] font-bold text-slate-500">
                      {new Date(item.order_date).toLocaleDateString('en-IN', { weekday: 'short' })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Categories Breakdown */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-700">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-900 text-sm">Top Revenue Categories</h4>
            <p className="text-xs text-slate-500">Volume share by department</p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {categorySales.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No category sales data</p>
          ) : (
            categorySales.slice(0, 5).map((cat, idx) => {
              const sharePercent = totalCategorySales > 0 ? Math.round((cat.total_sales / totalCategorySales) * 100) : 0;

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span className="truncate max-w-[140px]">{cat.category_name}</span>
                    <span>₹{cat.total_sales?.toLocaleString('en-IN')} ({sharePercent}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${sharePercent}%` }}
                      className="bg-emerald-600 h-2 rounded-full"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
