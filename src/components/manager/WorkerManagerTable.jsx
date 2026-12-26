import React, { useState } from 'react';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { Truck, Plus, Phone, Mail, Check, Power, UserPlus } from 'lucide-react';

export default function WorkerManagerTable({ workers, onWorkerUpdated, onWorkerCreated }) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newWorkerForm, setNewWorkerForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/manager/workers', {
        method: 'POST',
        body: newWorkerForm
      });
      setLoading(false);
      if (data.success) {
        if (onWorkerCreated) onWorkerCreated(data.worker);
        setAddModalOpen(false);
        setNewWorkerForm({ name: '', email: '', phone: '', password: '' });
      } else {
        setError(data.message || 'Failed to add delivery worker.');
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Failed to add delivery worker.');
    }
  };

  const handleToggleStatus = async (workerId) => {
    try {
      const data = await apiFetch(`/manager/workers/${workerId}/status`, {
        method: 'PUT'
      });
      if (data.success && onWorkerUpdated) {
        onWorkerUpdated(workerId, data.status);
      }
    } catch (err) {
      alert(err.message || 'Failed to toggle status');
    }
  };

  const handleApproveWorker = async (workerId) => {
    try {
      const data = await apiFetch(`/manager/workers/${workerId}/approve`, { method: 'PUT' });
      if (data.success && onWorkerUpdated) onWorkerUpdated(workerId, 'active');
    } catch (err) {
      alert(err.message || 'Failed to approve worker.');
    }
  };

  const handleRejectWorker = async (workerId) => {
    if (!window.confirm('Reject and remove this pending delivery worker application?')) return;
    try {
      const data = await apiFetch(`/manager/workers/${workerId}/reject`, { method: 'DELETE' });
      if (data.success && onWorkerCreated) onWorkerCreated();
    } catch (err) {
      alert(err.message || 'Failed to reject application.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
      {/* Header & Add Worker Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg">Delivery Personnel Fleet</h3>
          <p className="text-xs text-slate-500">Monitor active delivery executives, dispatch capacity, and roster status</p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Delivery Partner</span>
        </button>
      </div>

      {/* Roster Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-y border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <th className="py-3 px-4">Partner Name & ID</th>
              <th className="py-3 px-4">Contact Info</th>
              <th className="py-3 px-4">Active Deliveries</th>
              <th className="py-3 px-4">Completed Deliveries</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Toggle Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {workers.map((w) => (
              <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={w.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'}
                      alt={w.name}
                      className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{w.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">Agent ID: #{w.id}</p>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-4">
                  <p className="text-slate-800 font-medium">{w.email}</p>
                  <p className="text-[11px] text-slate-500">{w.phone}</p>
                </td>

                <td className="py-3.5 px-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-black ${
                    w.active_deliveries > 0 ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {w.active_deliveries || 0} In Progress
                  </span>
                </td>

                <td className="py-3.5 px-4">
                  <span className="font-extrabold text-emerald-800 text-xs">
                    {w.completed_deliveries || 0} Successful
                  </span>
                </td>

                <td className="py-3.5 px-4">
                  <Badge status={w.status} />
                </td>

                <td className="py-3.5 px-4 text-right">
                  {w.status === 'pending' ? (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleApproveWorker(w.id)}
                        className="px-3 py-1 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleRejectWorker(w.id)}
                        className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleToggleStatus(w.id)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ml-auto ${
                        w.status === 'active'
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{w.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Worker Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Register New Delivery Worker"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateWorker} className="space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Kumar"
              value={newWorkerForm.name}
              onChange={(e) => setNewWorkerForm({ ...newWorkerForm, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              placeholder="worker5@getit.com"
              value={newWorkerForm.email}
              onChange={(e) => setNewWorkerForm({ ...newWorkerForm, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              placeholder="+91 98765 43219"
              value={newWorkerForm.phone}
              onChange={(e) => setNewWorkerForm({ ...newWorkerForm, phone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Initial Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Set a strong initial password"
              value={newWorkerForm.password}
              onChange={(e) => setNewWorkerForm({ ...newWorkerForm, password: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all flex items-center gap-1.5"
            >
              {loading ? <span>Registering...</span> : <span>Register Partner</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
