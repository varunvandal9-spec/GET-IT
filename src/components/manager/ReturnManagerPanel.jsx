import React, { useState, useEffect } from 'react';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { RotateCcw, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

const STATUS_OPTIONS = [
  'Requested', 'Approved', 'Rejected', 'Pickup Scheduled', 'Picked Up',
  'Received', 'Replacement Shipped', 'Refund Initiated', 'Refund Completed', 'Completed'
];

export default function ReturnManagerPanel() {
  const [returns, setReturns] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    status: 'Approved',
    admin_note: '',
    pickup_status: 'pending',
    refund_status: 'pending',
    refund_reference_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadReturns = async () => {
    try {
      setLoading(true);
      const res = await apiFetch(`/returns${filter !== 'all' ? `?status=${encodeURIComponent(filter)}` : ''}`);
      if (res.success) setReturns(res.returns || []);
    } catch (err) {
      setError(err.message || 'Unable to load return requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReturns();
  }, [filter]);

  const openManage = (r) => {
    setSelected(r);
    setError('');
    setNotice('');
    setForm({
      status: r.status,
      admin_note: r.admin_note || '',
      pickup_status: r.pickup_status || 'pending',
      refund_status: r.refund_status || (r.request_type === 'return' ? 'pending' : 'not_applicable'),
      refund_reference_id: r.refund_reference_id || ''
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/returns/${selected.id}`, { method: 'PUT', body: form });
      if (res.success) {
        setNotice(res.message);
        await loadReturns();
        setTimeout(() => setSelected(null), 900);
      }
    } catch (err) {
      setError(err.message || 'Unable to update request.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-emerald-600" />
            <span>Returns & Exchanges (7-Day Policy)</span>
          </h3>
          <p className="text-xs text-slate-500">Approve/reject requests, schedule pickups, track exchanges, and record verified refunds.</p>
        </div>

        <div className="flex items-center gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-semibold">
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={loadReturns} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && !selected && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">{error}</div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <th className="py-3 px-4">Request #</th>
              <th className="py-3 px-4">Order & Customer</th>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Type / Reason</th>
              <th className="py-3 px-4">Refund</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {returns.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">No return or exchange requests found.</td></tr>
            ) : returns.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.request_number}</td>
                <td className="py-3 px-4">
                  <p className="font-mono font-bold text-slate-800">{r.order_number}</p>
                  <p className="text-[11px] text-slate-500">{r.customer_name}</p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900 line-clamp-1">{r.product_name}</p>
                  {r.replacement_variant && <p className="text-[10px] text-indigo-700">Replace: {r.replacement_variant}</p>}
                </td>
                <td className="py-3 px-4">
                  <span className={`uppercase text-[10px] font-black px-2 py-0.5 rounded ${r.request_type === 'return' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800'}`}>
                    {r.request_type}
                  </span>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{r.reason}</p>
                </td>
                <td className="py-3 px-4">
                  {r.request_type === 'return' ? (
                    <>
                      <p className="font-bold text-slate-900">₹{Number(r.refund_amount || 0).toLocaleString('en-IN')}</p>
                      <p className="text-[10px] text-slate-500 uppercase">{r.refund_status}</p>
                    </>
                  ) : <span className="text-slate-400">N/A</span>}
                </td>
                <td className="py-3 px-4"><Badge status={r.status} /></td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => openManage(r)} className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Manage ${selected?.request_number || ''}`} maxWidth="max-w-lg">
        {selected && (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-bold text-slate-900">{selected.product_name} ({selected.request_type.toUpperCase()})</p>
              <p className="text-slate-600">Reason: {selected.reason}</p>
              {selected.comments && <p className="text-slate-500">Customer Note: {selected.comments}</p>}
              {selected.photos?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {selected.photos.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" className="w-14 h-14 rounded-lg overflow-hidden border border-slate-300 block">
                      <img src={url} alt="Evidence" className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-semibold rounded-xl flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
            {notice && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{notice}</div>}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Request Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Pickup Status</label>
                <select value={form.pickup_status} onChange={(e) => setForm({ ...form, pickup_status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  <option value="pending">Pending</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="picked_up">Picked Up</option>
                  <option value="received">Received at Hub</option>
                </select>
              </div>
            </div>

            {selected.request_type === 'return' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Refund Status</label>
                  <select value={form.refund_status} onChange={(e) => setForm({ ...form, refund_status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                    <option value="pending">Pending</option>
                    <option value="initiated">Initiated</option>
                    <option value="completed">Completed (requires ref ID)</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Provider Refund Ref ID</label>
                  <input
                    type="text"
                    placeholder="rfnd_..."
                    value={form.refund_reference_id}
                    onChange={(e) => setForm({ ...form, refund_reference_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Admin Note / Rejection Reason</label>
              <textarea rows={2} value={form.admin_note} onChange={(e) => setForm({ ...form, admin_note: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold">Save Update</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
