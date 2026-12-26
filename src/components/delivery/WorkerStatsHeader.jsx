import React from 'react';
import { Truck, Clock, CheckCircle2, AlertTriangle, Package } from 'lucide-react';

export default function WorkerStatsHeader({ worker, stats }) {
  if (!stats) return null;

  return (
    <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-800 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-xl font-black shadow-lg shadow-indigo-600/30 ring-4 ring-indigo-500/20">
            <Truck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                Welcome, {worker?.name || 'Delivery Partner'}
              </h2>
              <span className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                Active On Duty
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              Partner ID: #{worker?.id} • Express Dispatch Assigned
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-800/80 px-4 py-2 rounded-2xl border border-slate-700">
          <Clock className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-slate-300">Live GPS Sync Active</span>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
        <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Today's Assigned</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white mt-1.5">{stats.total || 0}</p>
        </div>

        <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-800/40">
          <div className="flex items-center justify-between">
            <span className="text-xs text-amber-300 font-bold uppercase tracking-wider">Pending Pickups</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-400 mt-1.5">{stats.pending || 0}</p>
        </div>

        <div className="p-4 rounded-2xl bg-orange-950/30 border border-orange-800/40">
          <div className="flex items-center justify-between">
            <span className="text-xs text-orange-300 font-bold uppercase tracking-wider">Out for Delivery</span>
            <Truck className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-orange-400 mt-1.5">{stats.out_for_delivery || 0}</p>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/40">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-300 font-bold uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400 mt-1.5">{stats.completed || 0}</p>
        </div>
      </div>
    </div>
  );
}
