import React from 'react';
import Badge from '../common/Badge';
import DeliveryStatusStepper from './DeliveryStatusStepper';
import { MapPin, Phone, User, Package, Clock, ShieldCheck } from 'lucide-react';

export default function DeliveryCard({ order, onUpdateStatus, onViewDetails }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden p-6 space-y-5 hover:border-indigo-300 hover:shadow-md transition-all">
      {/* Top Row: Order # & Status */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span className="font-mono font-black text-slate-900 text-sm">{order.order_number}</span>
          <Badge status={order.order_status} />
        </div>

        <div className="text-right">
          <span className="text-xs font-black text-slate-900">₹{order.total_amount?.toLocaleString('en-IN')}</span>
          <span className="text-[10px] text-slate-500 uppercase font-bold block">
            {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Prepaid Online'}
          </span>
        </div>
      </div>

      {/* Customer & Destination */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        {/* Customer Contact */}
        <div className="space-y-1 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <User className="w-3 h-3 text-indigo-600" /> Customer Contact
          </span>
          <p className="font-extrabold text-slate-900 text-sm">{order.shipping_name || order.customer_name}</p>
          <a
            href={`tel:${order.shipping_phone || order.customer_phone}`}
            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline pt-0.5"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{order.shipping_phone || order.customer_phone}</span>
          </a>
        </div>

        {/* Address */}
        <div className="space-y-1 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-indigo-600" /> Delivery Address
          </span>
          <p className="text-slate-800 font-medium leading-snug">
            {order.shipping_address}, {order.shipping_city} ({order.shipping_postal_code})
          </p>
          {order.shipping_landmark && (
            <p className="text-[11px] text-slate-500">Landmark: {order.shipping_landmark}</p>
          )}
        </div>
      </div>

      {/* Special Delivery Instructions */}
      {order.delivery_instructions && (
        <div className="bg-amber-50/70 border border-amber-200/80 p-2.5 rounded-xl text-xs text-amber-900 font-medium">
          <strong>Customer Note:</strong> {order.delivery_instructions}
        </div>
      )}

      {/* Items Summary */}
      {order.items_summary && (
        <div className="text-xs text-slate-600">
          <span className="font-bold text-slate-700">Items: </span>
          <span className="text-slate-500 line-clamp-1">{order.items_summary}</span>
        </div>
      )}

      {/* Bottom Actions: Stepper and View Details */}
      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1">
          <DeliveryStatusStepper order={order} onUpdateStatus={onUpdateStatus} />
        </div>

        <button
          onClick={() => onViewDetails(order)}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap text-center"
        >
          View Full Details
        </button>
      </div>
    </div>
  );
}
