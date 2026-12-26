import React, { useState } from 'react';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { Truck, User, Phone, Check, AlertCircle } from 'lucide-react';

export default function AssignWorkerModal({ order, workers, isOpen, onClose, onAssigned }) {
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedWorkerId) {
      setError('Please select a delivery worker to assign.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/deliveries/assign', {
        method: 'POST',
        body: {
          order_id: order.id,
          delivery_worker_id: parseInt(selectedWorkerId, 10)
        }
      });

      setLoading(false);
      if (data.success) {
        if (onAssigned) onAssigned(data.order);
        onClose();
      } else {
        setError(data.message || 'Failed to assign delivery.');
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Failed to assign delivery.');
    }
  };

  const activeWorkers = (workers || []).filter((w) => w.status === 'active');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign Delivery Partner" maxWidth="max-w-lg">
      <form onSubmit={handleAssign} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Order Brief Summary */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-500">Order ID:</span>
            <span className="font-black text-slate-900 font-mono text-sm">{order.order_number}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-500">Customer:</span>
            <span className="font-bold text-slate-800">{order.shipping_name || order.customer_name} ({order.shipping_phone})</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-500">Destination:</span>
            <span className="font-medium text-slate-700 truncate max-w-[200px]">{order.shipping_address}, {order.shipping_city}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-slate-200">
            <span className="font-bold text-slate-500">Total Order Amount:</span>
            <span className="font-black text-emerald-700 text-sm">₹{order.total_amount?.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Worker Selection */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Select Active Delivery Partner
          </label>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {activeWorkers.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                No active delivery workers available. Please activate or add a worker first in Delivery Operations.
              </p>
            ) : (
              activeWorkers.map((w) => (
                <label
                  key={w.id}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                    selectedWorkerId === String(w.id)
                      ? 'bg-emerald-50 border-emerald-400 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="delivery_worker"
                      value={w.id}
                      checked={selectedWorkerId === String(w.id)}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{w.name}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {w.phone}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {w.active_deliveries || 0} Active Task{(w.active_deliveries || 0) === 1 ? '' : 's'}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || activeWorkers.length === 0}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5 disabled:opacity-50"
          >
            {loading ? (
              <span>Assigning Worker...</span>
            ) : (
              <>
                <Truck className="w-4 h-4" />
                <span>Assign & Dispatch</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
