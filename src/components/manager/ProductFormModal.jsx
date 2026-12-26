import React, { useState, useEffect, useRef } from 'react';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { Check, Upload, Trash2, Plus } from 'lucide-react';

export default function ProductFormModal({ product, categories, isOpen, onClose, onSaved }) {
  const isEditing = !!product;
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: '',
    brand: '',
    price: '',
    discount: '0',
    image: '',
    images: [],
    model_360_text: '',
    return_eligible: true,
    return_window_days: '7',
    return_policy_note: '',
    delivery_days: '7',
    stock_quantity: '25'
  });
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setNewGalleryUrl('');
    if (product) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        category_id: product.category_id || (categories[0]?.id || ''),
        brand: product.brand || '',
        price: product.price || '',
        discount: product.discount || '0',
        image: product.image || '',
        images: product.images ? product.images.map((i) => i.image_url || i) : (product.image ? [product.image] : []),
        model_360_text: Array.isArray(product.model_360_images) ? product.model_360_images.join('\n') : '',
        return_eligible: product.return_eligible !== false && product.return_eligible !== 0,
        return_window_days: String(product.return_window_days || 7),
        return_policy_note: product.return_policy_note || '',
        delivery_days: String(product.delivery_days || 7),
        stock_quantity: product.stock_quantity !== undefined ? String(product.stock_quantity) : '25'
      });
      // Fetch full gallery images & 360 frames if editing
      apiFetch(`/products/${product.id}`)
        .then((res) => {
          if (res.success && res.product) {
            setFormData((prev) => ({
              ...prev,
              images: Array.isArray(res.product.images) ? res.product.images.map((i) => i.image_url) : prev.images,
              model_360_text: Array.isArray(res.product.model_360_images) ? res.product.model_360_images.join('\n') : prev.model_360_text
            }));
          }
        })
        .catch(() => {});
    } else {
      setFormData({
        name: '',
        description: '',
        category_id: categories[0]?.id || '',
        brand: '',
        price: '',
        discount: '0',
        image: '',
        images: [],
        model_360_text: '',
        return_eligible: true,
        return_window_days: '7',
        return_policy_note: '',
        delivery_days: '7',
        stock_quantity: '25'
      });
    }
  }, [product, categories, isOpen]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch('/uploads/product-image', {
        method: 'POST',
        body: { dataUrl }
      });
      if (res.success && res.url) {
        setFormData((prev) => ({
          ...prev,
          image: prev.image || res.url,
          images: [...new Set([...(prev.images || []), res.url])]
        }));
      }
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const addGalleryUrl = () => {
    const url = newGalleryUrl.trim();
    if (!url) return;
    setFormData((prev) => ({
      ...prev,
      image: prev.image || url,
      images: [...new Set([...(prev.images || []), url])]
    }));
    setNewGalleryUrl('');
  };

  const removeGalleryImage = (url) => {
    setFormData((prev) => {
      const filtered = prev.images.filter((u) => u !== url);
      return {
        ...prev,
        image: prev.image === url ? (filtered[0] || '') : prev.image,
        images: filtered
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) {
      setError('Please upload or provide at least one primary product image.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...formData,
        images: formData.images.length > 0 ? formData.images : [formData.image],
        model_360_images: formData.model_360_text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        data_source: 'admin_verified',
        is_verified_data: true
      };
      const data = isEditing
        ? await apiFetch(`/products/${product.id}`, { method: 'PUT', body: payload })
        : await apiFetch('/products', { method: 'POST', body: payload });

      setLoading(false);
      if (data.success) {
        if (onSaved) onSaved(data.product);
        onClose();
      } else {
        setError(data.message || 'Failed to save product.');
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Failed to save product.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Catalog Product' : 'Add New Product to Catalog'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Product Title *</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
            <select required value={formData.category_id} onChange={(e) => setFormData({ ...formData, category_id: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Brand *</label>
            <input type="text" required value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Original Price (₹) *</label>
            <input type="number" required min="1" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Discount Amount (₹)</label>
            <input type="number" min="0" value={formData.discount} onChange={(e) => setFormData({ ...formData, discount: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Stock Quantity *</label>
            <input type="number" required min="0" value={formData.stock_quantity} onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Primary Image URL *</label>
            <input type="text" required placeholder="/uploads/products/... or https://..." value={formData.image} onChange={(e) => setFormData({ ...formData, image: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          {/* Image Upload & Gallery Builder */}
          <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">Upload Product Images & Gallery</span>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Image File (JPEG/PNG/WebP)'}</span>
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Or paste additional image URL..."
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
              />
              <button
                type="button"
                onClick={addGalleryUrl}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {formData.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.images.map((url) => (
                  <div key={url} className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 ${formData.image === url ? 'border-emerald-600' : 'border-slate-200'}`}>
                    <img
                      src={url}
                      alt="Gallery"
                      onClick={() => setFormData((p) => ({ ...p, image: url }))}
                      className="w-full h-full object-cover cursor-pointer"
                      title="Click to set as primary"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(url)}
                      className="absolute top-0.5 right-0.5 bg-slate-900/80 text-white rounded-full p-0.5"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
            <textarea required rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>

          <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              360° Multi-Angle Photography URLs (one per line, min 4 real angles)
            </label>
            <textarea
              rows={3}
              placeholder="Leave blank if no real 360° photo sequence is available (falls back to gallery)."
              value={formData.model_360_text}
              onChange={(e) => setFormData({ ...formData, model_360_text: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="returnEligible"
              checked={formData.return_eligible}
              onChange={(e) => setFormData({ ...formData, return_eligible: e.target.checked })}
              className="rounded text-emerald-600"
            />
            <label htmlFor="returnEligible" className="text-xs font-bold text-slate-700">Eligible for Return / Exchange</label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Return Days</label>
              <input type="number" min="0" max="30" value={formData.return_window_days} onChange={(e) => setFormData({ ...formData, return_window_days: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Delivery Days</label>
              <input type="number" min="1" max="30" value={formData.delivery_days} onChange={(e) => setFormData({ ...formData, delivery_days: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={loading || uploading} className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50">
            <Check className="w-4 h-4" />
            <span>{loading ? 'Saving...' : isEditing ? 'Update Product' : 'Add to Catalog'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
