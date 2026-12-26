import React, { useState } from 'react';
import { Truck, CheckCircle2, PackageCheck, AlertCircle, RefreshCw } from 'lucide-react';

export default function DeliveryStatusStepper({ order, onUpdateStatus }) {
  const [updating, setUpdating] = useState(false);
  const [showFailureInput, setShowFailureInput] = useState(false);
  const [failureReason, setFailureReason] = useState('');

  const currentStatus = order.order_status;

  const handleStatusClick = async (newStatus, reason = null) => {
    setUpdating(true);
    await onUpdateStatus(order.id, newStatus, reason);
    setUpdating(false);
    setShowFailureInput(false);
  };

  if (currentStatus === 'Delivered') {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black">
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        <span>Delivered Successfully to Customer</span>
      </div>
    );
  }

  if (currentStatus === 'Failed Delivery') {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-black">
        <AlertCircle className="w-4 h-4 text-red-600" />
        <span>Delivery Attempt Failed</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Primary Transition Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {/* If Assigned -> Mark Picked Up */}
        {currentStatus === 'Assigned to Delivery Worker' && (
          <button
            onClick={() => handleStatusClick('Picked Up')}
            disabled={updating}
            className="flex-1 py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 transition-all disabled:opacity-50"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Mark Picked Up from Hub</span>
          </button>
        )}

        {/* If Picked Up -> Mark Out for Delivery */}
        {currentStatus === 'Picked Up' && (
          <button
            onClick={() => handleStatusClick('Out for Delivery')}
            disabled={updating}
            className="flex-1 py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-orange-600/20 transition-all disabled:opacity-50"
          >
            <Truck className="w-4 h-4" />
            <span>Start En Route (Out for Delivery)</span>
          </button>
        )}

        {/* If Out for Delivery -> Mark Delivered */}
        {currentStatus === 'Out for Delivery' && (
          <>
            <button
              onClick={() => handleStatusClick('Delivered')}
              disabled={updating}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50 active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm & Mark Delivered</span>
            </button>

            <button
              onClick={() => setShowFailureInput(!showFailureInput)}
              disabled={updating}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-rose-700 font-bold text-xs transition-colors"
            >
              Report Issue
            </button>
          </>
        )}
      </div>

      {/* Failure reason drawer */}
      {showFailureInput && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2 animate-fade-in">
          <label className="block text-xs font-bold text-rose-900">
            Reason for Delivery Failure
          </label>
          <input
            type="text"
            placeholder="e.g. Customer unavailable, incorrect address"
            value={failureReason}
            onChange={(e) => setFailureReason(e.target.value)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFailureInput(false)}
              className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleStatusClick('Failed Delivery', failureReason)}
              className="px-3 py-1 text-xs font-bold bg-rose-600 text-white rounded hover:bg-rose-700 shadow-xs"
            >
              Submit Failed Status
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
