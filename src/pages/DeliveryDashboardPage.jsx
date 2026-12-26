import React, { useState, useEffect } from 'react';
import WorkerStatsHeader from '../components/delivery/WorkerStatsHeader';
import DeliveryCard from '../components/delivery/DeliveryCard';
import Modal from '../components/common/Modal';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../config/api';
import { RefreshCw, Loader2, Truck, Package, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function DeliveryDashboardPage({ onBackToStore }) {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [stats, setStats] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);

  const fetchDeliveryData = async () => {
    try {
      setLoading(true);
      const [ordersRes, statsRes] = await Promise.all([
        apiFetch('/orders'),
        apiFetch('/deliveries/stats')
      ]);

      if (ordersRes.success) {
        setDeliveries(ordersRes.orders || []);
      }
      if (statsRes.success) {
        setStats(statsRes.stats);
      }
    } catch (err) {
      console.error('Failed to load delivery worker data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeliveryData();
  }, [user]);

  const handleUpdateStatus = async (orderId, status, failureReason) => {
    try {
      const data = await apiFetch(`/deliveries/${orderId}/status`, {
        method: 'PUT',
        body: { status, failure_reason: failureReason }
      });
      if (data.success) {
        // Refresh local list and stats
        await fetchDeliveryData();
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const filteredDeliveries = deliveries.filter((d) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending') {
      return d.order_status === 'Assigned to Delivery Worker' || d.order_status === 'Picked Up';
    }
    if (statusFilter === 'out_for_delivery') {
      return d.order_status === 'Out for Delivery';
    }
    if (statusFilter === 'completed') {
      return d.order_status === 'Delivered';
    }
    if (statusFilter === 'failed') {
      return d.order_status === 'Failed Delivery';
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto py-6 pb-20 space-y-6">
      {/* Header and Stats */}
      <WorkerStatsHeader worker={user} stats={stats} />

      {/* Control bar & Queue Filter */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Tasks' },
            { id: 'pending', label: 'Pending Pickup / Hub' },
            { id: 'out_for_delivery', label: 'Out for Delivery' },
            { id: 'completed', label: 'Delivered' },
            { id: 'failed', label: 'Failed' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={fetchDeliveryData}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors self-end sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Tasks</span>
        </button>
      </div>

      {/* Deliveries Queue */}
      {loading ? (
        <div className="min-h-[300px] bg-white rounded-3xl border border-slate-200 flex flex-col items-center justify-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-xs font-bold uppercase tracking-wider">Syncing Assigned Deliveries...</p>
        </div>
      ) : filteredDeliveries.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Truck className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-extrabold text-slate-900 text-base">No Assigned Deliveries</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You currently have no tasks in this status. New delivery assignments from the company manager will appear here in real-time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDeliveries.map((order) => (
            <DeliveryCard
              key={order.id}
              order={order}
              onUpdateStatus={handleUpdateStatus}
              onViewDetails={(o) => setSelectedOrderDetails(o)}
            />
          ))}
        </div>
      )}

      {/* Delivery Details Modal */}
      <Modal
        isOpen={!!selectedOrderDetails}
        onClose={() => setSelectedOrderDetails(null)}
        title={`Delivery Details • ${selectedOrderDetails?.order_number}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrderDetails && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <Badge status={selectedOrderDetails.order_status} />
              <span className="font-black text-slate-900 text-base">
                Total: ₹{selectedOrderDetails.total_amount?.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <p className="font-bold text-slate-500 uppercase text-[10px]">Customer Destination</p>
              <p className="font-black text-slate-900 text-sm">{selectedOrderDetails.shipping_name}</p>
              <p className="text-slate-700 font-medium leading-relaxed">
                {selectedOrderDetails.shipping_address}, {selectedOrderDetails.shipping_city} ({selectedOrderDetails.shipping_postal_code})
              </p>
              <p className="text-emerald-700 font-bold">Contact: {selectedOrderDetails.shipping_phone}</p>
              {selectedOrderDetails.delivery_instructions && (
                <div className="p-2.5 bg-white rounded-xl border border-slate-200 mt-2 text-amber-900">
                  <strong>Delivery Notes:</strong> {selectedOrderDetails.delivery_instructions}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
