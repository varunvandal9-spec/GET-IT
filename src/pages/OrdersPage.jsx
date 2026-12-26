import React, { useState, useEffect } from 'react';
import Badge from '../components/common/Badge';
import ReturnRequestModal from '../components/customer/ReturnRequestModal';
import { apiFetch } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { formatDeliveryDate, isWithinReturnWindow } from '../utils/deliveryPolicy';
import { Package, Clock, Truck, ArrowRight, Loader2, RotateCcw } from 'lucide-react';

export default function OrdersPage({ onTrackOrder, onShopNow }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('orders'); // 'orders' | 'returns'
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [returnOrder, setReturnOrder] = useState(null);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [ordRes, retRes] = await Promise.all([
        apiFetch('/orders'),
        apiFetch('/returns/my')
      ]);
      if (ordRes.success) setOrders(ordRes.orders || []);
      if (retRes.success) setReturns(retRes.returns || []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [user]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order? Item stock will be released.')) return;
    try {
      setCancellingId(orderId);
      const data = await apiFetch(`/orders/${orderId}/cancel`, {
        method: 'PUT',
        body: { reason: 'Customer requested cancellation.' }
      });
      if (data.success) await fetchAll();
    } catch (err) {
      alert(err.message || 'Failed to cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  const openReturnModal = async (orderId) => {
    try {
      const res = await apiFetch(`/orders/${orderId}`);
      if (res.success && res.order) {
        setReturnOrder(res.order);
      }
    } catch (err) {
      alert(err.message || 'Unable to load order items.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">My Orders & Returns</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Track real order progress (7-day delivery policy) and manage 7-day returns or exchanges</p>
        </div>
        <div className="flex p-1 bg-slate-100 rounded-xl text-xs font-bold self-start">
          <button
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-lg transition-all ${tab === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
          >
            Orders ({orders.length})
          </button>
          <button
            onClick={() => setTab('returns')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${tab === 'returns' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Returns ({returns.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-bold uppercase tracking-wider">Fetching your order history...</p>
        </div>
      ) : tab === 'returns' ? (
        returns.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
            <RotateCcw className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-extrabold text-slate-900">No Return or Exchange Requests</h3>
            <p className="text-xs text-slate-500">Eligible delivered orders can be returned or exchanged within 7 days of delivery.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {returns.map((r) => (
              <div key={r.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-slate-900 text-sm">{r.request_number}</span>
                    <Badge status={r.status} />
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase font-bold text-[10px]">{r.request_type}</span>
                  </div>
                  <span className="font-mono text-slate-500">Order: {r.order_number}</span>
                </div>
                <div className="flex items-center gap-3">
                  {r.product_image && <img src={r.product_image} alt={r.product_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />}
                  <div>
                    <p className="font-bold text-slate-900">{r.product_name}</p>
                    <p className="text-slate-600">Reason: {r.reason}</p>
                    {r.replacement_variant && <p className="text-indigo-700 font-semibold">Replacement: {r.replacement_variant}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div><span className="text-slate-400 font-bold block text-[10px] uppercase">Pickup</span><span className="font-bold capitalize text-slate-800">{r.pickup_status}</span></div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Refund</span>
                    <span className="font-bold capitalize text-slate-800">
                      {r.request_type === 'return' ? `${r.refund_status} (₹${Number(r.refund_amount || 0).toLocaleString('en-IN')})` : 'Exchange'}
                    </span>
                  </div>
                  {r.refund_reference_id && <div><span className="text-slate-400 font-bold block text-[10px] uppercase">Refund Ref</span><span className="font-mono text-emerald-700 font-bold">{r.refund_reference_id}</span></div>}
                </div>
                {r.admin_note && <p className="text-slate-600 bg-amber-50 border border-amber-200/80 p-2.5 rounded-xl"><strong>Update Note:</strong> {r.admin_note}</p>}
              </div>
            ))}
          </div>
        )
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-lg">No Orders Placed Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">Browse our catalog with 7-day delivery and 7-day return/exchange coverage.</p>
          <button onClick={onShopNow} className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md">
            Explore Catalog Now
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isCancellable = order.order_status === 'Order Placed' || order.order_status === 'Order Confirmed';
            const canReturn = order.order_status === 'Delivered' && isWithinReturnWindow(order, 7);
            const estDate = formatDeliveryDate(order.estimated_delivery_date || order.created_at, order.estimated_delivery_date ? 0 : 7);

            return (
              <div key={order.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 hover:border-emerald-300 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono font-black text-slate-900 text-base">{order.order_number}</span>
                      <Badge status={order.order_status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Ordered on {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {order.order_status !== 'Cancelled' && order.order_status !== 'Delivered' && (
                      <p className="text-xs font-bold text-emerald-700 mt-1">
                        Estimated Delivery: {estDate} (7-day policy)
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-500 font-medium">Order Total</span>
                    <p className="text-xl font-black text-slate-900">₹{order.total_amount?.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-700">Delivery Address:</span>
                    <p className="text-slate-600 truncate">{order.shipping_address}, {order.shipping_city}</p>
                    {order.worker_name && (
                      <p className="text-emerald-700 font-semibold flex items-center gap-1 pt-1">
                        <Truck className="w-3.5 h-3.5" /> Assigned Partner: {order.worker_name} ({order.worker_phone})
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <span className="font-bold text-slate-700">Package Summary:</span>
                    <p className="text-slate-600 line-clamp-2">{order.items_summary || `${order.item_count || 1} items`}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {isCancellable && (
                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        disabled={cancellingId === order.id}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200"
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                    {canReturn && (
                      <button
                        onClick={() => openReturnModal(order.id)}
                        className="text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg border border-amber-200 inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return / Exchange</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => onTrackOrder(order.id)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition-all shadow-sm active:scale-95"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Order Details & Tracking</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReturnRequestModal
        order={returnOrder}
        isOpen={!!returnOrder}
        onClose={() => setReturnOrder(null)}
        onSubmitted={() => {
          fetchAll();
          setTab('returns');
        }}
      />
    </div>
  );
}
