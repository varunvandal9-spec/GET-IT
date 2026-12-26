import React from 'react';

const statusStyles = {
  'Order Placed': 'bg-blue-50 text-blue-700 border-blue-200',
  'Order Confirmed': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Assigned to Delivery Worker': 'bg-amber-50 text-amber-700 border-amber-200',
  'Picked Up': 'bg-purple-50 text-purple-700 border-purple-200',
  'Out for Delivery': 'bg-orange-50 text-orange-700 border-orange-200 animate-pulse',
  'Delivered': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Cancelled': 'bg-rose-50 text-rose-700 border-rose-200',
  'Failed Delivery': 'bg-red-50 text-red-700 border-red-200',
  'active': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'inactive': 'bg-slate-100 text-slate-600 border-slate-300',
  'pending': 'bg-amber-50 text-amber-700 border-amber-200',
  'deleted': 'bg-slate-200 text-slate-600 border-slate-300',
  'Requested': 'bg-amber-50 text-amber-800 border-amber-200',
  'Approved': 'bg-blue-50 text-blue-700 border-blue-200',
  'Rejected': 'bg-rose-50 text-rose-700 border-rose-200',
  'Pickup Scheduled': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Received': 'bg-purple-50 text-purple-700 border-purple-200',
  'Replacement Shipped': 'bg-sky-50 text-sky-700 border-sky-200',
  'Refund Initiated': 'bg-orange-50 text-orange-700 border-orange-200',
  'Refund Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'cod': 'bg-slate-100 text-slate-800 border-slate-200',
  'online': 'bg-sky-50 text-sky-700 border-sky-200'
};

export default function Badge({ status, label, className = '' }) {
  const displayLabel = label || status || 'Unknown';
  const style = statusStyles[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style} ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70"></span>
      {displayLabel}
    </span>
  );
}
