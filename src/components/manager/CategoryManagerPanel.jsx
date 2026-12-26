import React, { useState } from 'react';
import { apiFetch } from '../../config/api';
import { FolderTree, Plus, Trash2, Edit2, Check, X } from 'lucide-react';

export default function CategoryManagerPanel({ categories, onChanged }) {
  const [form, setForm] = useState({ name: '', description: '', image: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setForm({ name: '', description: '', image: '' });
    setEditingId(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = editingId
        ? await apiFetch(`/categories/${editingId}`, { method: 'PUT', body: form })
        : await apiFetch('/categories', { method: 'POST', body: form });
      if (!res.success) throw new Error(res.message);
      reset();
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || 'Unable to save category.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    setError('');
    try {
      await apiFetch(`/categories/${id}`, { method: 'DELETE' });
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || 'Unable to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <FolderTree className="w-5 h-5 text-emerald-600" />
          <h3 className="font-extrabold text-slate-900 text-base">{editingId ? 'Edit Category' : 'Add New Category'}</h3>
        </div>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">{error}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Category Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            placeholder="Short Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="flex-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
              {editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Update' : 'Add Category'}</span>
            </button>
            {editingId && (
              <button type="button" onClick={reset} className="px-3 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Slug</th>
              <th className="px-5 py-3">Active Products</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-5 py-3">
                  <p className="font-bold text-slate-900">{c.name}</p>
                  {c.description && <p className="text-[11px] text-slate-500">{c.description}</p>}
                </td>
                <td className="px-5 py-3 font-mono text-slate-500">{c.slug}</td>
                <td className="px-5 py-3 font-bold text-slate-800">{c.product_count ?? 0}</td>
                <td className="px-5 py-3 text-right space-x-2">
                  <button
                    onClick={() => {
                      setEditingId(c.id);
                      setForm({ name: c.name, description: c.description || '', image: c.image || '' });
                    }}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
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
