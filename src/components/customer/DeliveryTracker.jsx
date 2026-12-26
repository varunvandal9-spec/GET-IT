import React from 'react';
import Badge from '../common/Badge';
import { formatDeliveryDate } from '../../utils/deliveryPolicy';
import {
  Package,
  CheckCircle2,
  Truck,
  User,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  AlertCircle,
  XCircle,
  FileText
} from 'lucide-react';

const ORDER_STEPS = [
  { key: 'Order Placed', label: 'Order Placed', desc: 'Received & logged into system' },
  { key: 'Order Confirmed', label: 'Order Confirmed', desc: 'Inventory verified & packed' },
  { key: 'Assigned to Delivery Worker', label: 'Worker Assigned', desc: 'Assigned to delivery agent' },
  { key: 'Picked Up', label: 'Picked Up', desc: 'Package picked from warehouse' },
  { key: 'Out for Delivery', label: 'Out for Delivery', desc: 'Agent on the way to you' },
  { key: 'Delivered', label: 'Delivered', desc: 'Handed over successfully' }
];

export default function DeliveryTracker({ order }) {
  if (!order) return null;

  const isCancelled = order.order_status === 'Cancelled';
  const isFailed = order.order_status === 'Failed Delivery';

  const getStepIndex = (status) => {
    switch (status) {
      case 'Order Placed': return 0;
      case 'Order Confirmed': return 1;
      case 'Assigned to Delivery Worker': return 2;
      case 'Picked Up': return 3;
      case 'Out for Delivery': return 4;
      case 'Delivered': return 5;
      default: return 0;
    }
  };

  const currentStepIdx = getStepIndex(order.order_status);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-6 p-6 sm:p-8">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {order.order_number}
            </h2>
            <Badge status={order.order_status} />
          </div>
          {order.order_status !== 'Cancelled' && (
            <p className="text-xs font-bold text-emerald-700 mt-1">
              {order.order_status === 'Delivered'
                ? `Delivered on ${formatDeliveryDate(order.delivered_at || order.updated_at, 0)} • 7-day return window applies`
                : `Estimated Delivery: ${formatDeliveryDate(order.estimated_delivery_date, 7)} (within 7 days of confirmation)`}
            </p>
          )}
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Placed on {new Date(order.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-500 font-medium">Total Order Amount</span>
          <p className="text-2xl font-black text-emerald-700">
            ₹{order.total_amount?.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] font-bold uppercase text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            Payment: {order.payment_method?.toUpperCase()} ({order.payment_status})
          </span>
        </div>
      </div>

      {/* Special State: Cancelled or Failed */}
      {isCancelled ? (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-4">
          <XCircle className="w-8 h-8 text-rose-600 flex-shrink-0" />
          <div>
            <h4 className="font-extrabold text-base">This Order Has Been Cancelled</h4>
            <p className="text-xs text-rose-700 mt-1">
              Any payment debited will be refunded to your original payment source within 3-5 business days. The items have been restocked.
            </p>
          </div>
        </div>
      ) : isFailed ? (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-4">
          <AlertCircle className="w-8 h-8 text-amber-600 flex-shrink-0" />
          <div>
            <h4 className="font-extrabold text-base">Delivery Attempt Unsuccessful</h4>
            <p className="text-xs text-amber-800 mt-1">
              Our delivery partner was unable to complete the drop-off. A re-attempt will be scheduled shortly.
            </p>
          </div>
        </div>
      ) : (
        /* Normal Visual Stepper */
        <div className="py-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-6">
            Live Delivery Milestones
          </h4>

          {/* Stepper (Responsive Grid & Connecting Bar) */}
          <div className="relative">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              {ORDER_STEPS.map((step, idx) => {
                const isCompleted = currentStepIdx > idx || order.order_status === 'Delivered';
                const isCurrent = currentStepIdx === idx && order.order_status !== 'Delivered';

                return (
                  <div
                    key={step.key}
                    className={`relative flex flex-col items-center text-center p-3 rounded-2xl transition-all border ${
                      isCurrent
                        ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                        : isCompleted
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-white border-transparent opacity-50'
                    }`}
                  >
                    {/* Step Icon */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 transition-all ${
                        isCompleted
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : isCurrent
                          ? 'bg-emerald-500 text-white ring-4 ring-emerald-200 animate-pulse'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isCurrent ? (
                        <Truck className="w-5 h-5" />
                      ) : (
                        <span className="text-xs font-black">{idx + 1}</span>
                      )}
                    </div>

                    <p className={`text-xs font-extrabold ${isCurrent ? 'text-emerald-950' : 'text-slate-800'}`}>
                      {step.label}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Two Column Section: Assigned Delivery Partner & Delivery Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
        {/* Delivery Partner Details */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-emerald-600" />
              Delivery Partner
            </span>
            {order.worker_name && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800">
                Assigned
              </span>
            )}
          </div>

          {order.worker_name ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black">
                  {order.worker_name.charAt(0)}
                </div>
                <div>
                  <h5 className="font-extrabold text-slate-900 text-sm">{order.worker_name}</h5>
                  <p className="text-xs text-slate-500">Express Delivery Executive</p>
                </div>
              </div>

              {order.worker_phone && (
                <a
                  href={`tel:${order.worker_phone}`}
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100/70 hover:bg-emerald-100 px-3 py-2 rounded-xl transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{order.worker_phone}</span>
                </a>
              )}
            </div>
          ) : (
            <div className="py-3 text-slate-400 text-xs flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>Matching with nearest express delivery partner...</span>
            </div>
          )}
        </div>

        {/* Delivery Address Details */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Shipping Destination
          </span>

          <div>
            <p className="text-xs font-bold text-slate-900">{order.shipping_name}</p>
            <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
              {order.shipping_address}, {order.shipping_city}, {order.shipping_state} - {order.shipping_postal_code}
            </p>
            {order.shipping_landmark && (
              <p className="text-[11px] text-slate-500 mt-1">
                Landmark: <strong className="text-slate-700">{order.shipping_landmark}</strong>
              </p>
            )}
            {order.delivery_instructions && (
              <p className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-1 rounded mt-1.5">
                Notes: {order.delivery_instructions}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Real Payment Record & Tracking Events */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
        {order.payment && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Payment Record</span>
            <p className="font-bold text-slate-900">
              {order.payment.provider === 'razorpay' ? 'Razorpay Online' : 'Cash on Delivery'}
              {' • '}
              <span className="uppercase text-emerald-700">{order.payment.status}</span>
            </p>
            {order.payment.provider_payment_id && (
              <p className="font-mono text-[11px] text-slate-600">Ref: {order.payment.provider_payment_id}</p>
            )}
            {order.payment.method && (
              <p className="text-[11px] text-slate-500 capitalize">Method: {order.payment.method}</p>
            )}
            {order.coupon_code && (
              <p className="text-[11px] text-emerald-700 font-semibold">
                Coupon {order.coupon_code}: -₹{Number(order.coupon_discount || 0).toLocaleString('en-IN')}
              </p>
            )}
          </div>
        )}

        {Array.isArray(order.trackingEvents) && order.trackingEvents.length > 0 && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Tracking Event History</span>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {order.trackingEvents.map((ev) => (
                <div key={ev.id} className="border-l-2 border-emerald-500 pl-2.5">
                  <p className="font-bold text-slate-900">{ev.title}</p>
                  {ev.description && <p className="text-[11px] text-slate-600">{ev.description}</p>}
                  <p className="text-[10px] text-slate-400">
                    {new Date(ev.created_at + (ev.created_at?.endsWith('Z') ? '' : 'Z')).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ordered Items Summary */}
      {order.items && order.items.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Package Contents ({order.items.length} item{order.items.length > 1 ? 's' : ''})
          </h4>
          <div className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.product_name}</p>
                    <p className="text-[11px] text-slate-500">
                      Qty: {item.quantity} × ₹{item.price?.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black text-slate-900">
                  ₹{item.subtotal?.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
