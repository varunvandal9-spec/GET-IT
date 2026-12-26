import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../config/api';
import { Tag, Plus, Trash2, Power } from 'lucide-react';

export default function CouponManagerPanel() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: '',
    min_order_amount: '0',
    max_discount_amount: '',
    usage_limit: '',
    per_user_limit: '1',
    valid_until: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadCoupons = async () => {
    try {
      const res = await apiFetch('/coupons');
      if (res.success) setCoupons(res.coupons || []);
    } catch (err) {
      setError(err.message || 'Unable to load coupons.');
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/coupons', { method: 'POST', body: form });
      if (!res.success) throw new Error(res.message);
      setForm({
        code: '', description: '', discount_type: 'percent', discount_value: '',
        min_order_amount: '0', max_discount_amount: '', usage_limit: '', per_user_limit: '1', valid_until: ''
      });
      loadCoupons();
    } catch (err) {
      setError(err.message || 'Failed to create coupon.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (c) => {
    try {
      await apiFetch(`/coupons/${c.id}`, {
        method: 'PUT',
        body: { status: c.status === 'active' ? 'inactive' : 'active' }
      });
      loadCoupons();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon permanently?')) return;
    try {
      await apiFetch(`/coupons/${id}`, { method: 'DELETE' });
      loadCoupons();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-emerald-600" />
          <h3 className="font-extrabold text-slate-900 text-base">Create Discount Coupon</h3>
        </div>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">{error}</div>}

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input type="text" required placeholder="CODE (e.g. WELCOME10)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="px-3.5 py-2 rounded-xl border border-slate-200 font-mono uppercase" />
          <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white">
            <option value="percent">Percentage (%)</option>
            <option value="flat">Flat Amount (₹)</option>
          </select>
          <input type="number" required min="1" placeholder={form.discount_type === 'percent' ? 'Discount %' : 'Flat ₹ Off'} value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200" />
          <input type="number" min="0" placeholder="Min Order ₹" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200" />
          <input type="number" min="0" placeholder="Max Discount ₹ (optional)" value={form.max_discount_amount} onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200" />
          <input type="date" placeholder="Valid Until" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200" />
          <input type="text" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200" />
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
            <Plus className="w-4 h-4" />
            <span>{loading ? 'Creating...' : 'Create Coupon'}</span>
          </button>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">Code</th>
              <th className="px-5 py-3">Discount</th>
              <th className="px-5 py-3">Min Order</th>
              <th className="px-5 py-3">Used</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-400">No coupons created yet.</td></tr>
            ) : coupons.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-mono font-bold text-slate-900">{c.code}</td>
                <td className="px-5 py-3 font-bold text-emerald-700">
                  {c.discount_type === 'percent' ? `${c.discount_value}%` : `₹${c.discount_value}`}
                  {c.max_discount_amount ? ` (up to ₹${c.max_discount_amount})` : ''}
                </td>
                <td className="px-5 py-3">₹{Number(c.min_order_amount || 0).toLocaleString('en-IN')}</td>
                <td className="px-5 py-3">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                <td className="px-5 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    {c.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right space-x-1">
                  <button onClick={() => handleToggle(c)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100" title="Toggle Active">
                    <Power className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
