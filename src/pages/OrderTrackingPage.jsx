import React, { useState, useEffect } from 'react';
import DeliveryTracker from '../components/customer/DeliveryTracker';
import { apiFetch } from '../config/api';
import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react';

export default function OrderTrackingPage({ orderId, onBackToOrders }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrder = async () => {
    if (!orderId) return;
    try {
      setLoading(true);
      const data = await apiFetch(`/orders/${orderId}`);
      if (data.success && data.order) {
        setOrder(data.order);
      } else {
        setError(data.message || 'Order not found.');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch live order tracking.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  return (
    <div className="max-w-4xl mx-auto py-6 pb-20 space-y-6">
      {/* Back button */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToOrders}
          className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Orders</span>
        </button>

        <button
          onClick={fetchOrder}
          className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Tracking</span>
        </button>
      </div>

      {loading ? (
        <div className="min-h-[400px] bg-white rounded-3xl border border-slate-200 flex flex-col items-center justify-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-bold uppercase tracking-wider">Connecting to GPS Tracking Stream...</p>
        </div>
      ) : error ? (
        <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-3">
          <p className="text-rose-600 font-bold text-sm">{error}</p>
          <button
            onClick={onBackToOrders}
            className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
          >
            Return to Orders
          </button>
        </div>
      ) : (
        <DeliveryTracker order={order} />
      )}
    </div>
  );
}
