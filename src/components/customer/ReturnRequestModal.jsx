import React, { useState, useRef } from 'react';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { RotateCcw, Upload, Trash2, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

const REASONS = [
  'Damaged or defective item',
  'Wrong item delivered',
  'Size or fit issue',
  'Product does not match description',
  'Missing parts or accessories',
  'Quality not as expected',
  'Other'
];

export default function ReturnRequestModal({ order, isOpen, onClose, onSubmitted }) {
  const fileRef = useRef(null);
  const items = order?.items || [];
  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id || '');
  const [requestType, setRequestType] = useState('return');
  const [reason, setReason] = useState(REASONS[0]);
  const [comments, setComments] = useState('');
  const [replacementVariant, setReplacementVariant] = useState('');
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!order) return null;

  const activeItemId = selectedItemId || items[0]?.id;
  const activeItem = items.find((i) => String(i.id) === String(activeItemId)) || items[0];

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo must be 5 MB or smaller.');
      return;
    }
    if (photos.length >= 5) {
      setError('You can attach up to 5 supporting photos.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read photo.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch('/returns/upload-photo', {
        method: 'POST',
        body: { dataUrl }
      });
      if (res.success && res.url) {
        setPhotos((p) => [...p, res.url]);
      }
    } catch (err) {
      setError(err.message || 'Failed to upload photo.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!activeItem) {
      setError('Please select a product.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/returns', {
        method: 'POST',
        body: {
          order_id: order.id,
          order_item_id: activeItem.id,
          request_type: requestType,
          reason,
          comments,
          replacement_variant: requestType === 'exchange' ? replacementVariant : '',
          photos
        }
      });
      if (res.success) {
        setSuccess(res.message);
        if (onSubmitted) onSubmitted(res.request);
        setTimeout(() => {
          setSuccess('');
          setPhotos([]);
          setComments('');
          onClose();
        }, 1200);
      }
    } catch (err) {
      setError(err.message || 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`7-Day Return / Exchange • ${order.order_number}`} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p>
            Eligible products may be returned or exchanged within <strong>7 days of delivery</strong> in unused condition with original packaging. Refunds are marked completed only after payment-provider confirmation.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div>
          <label className="block font-bold text-slate-700 mb-1">Select Product *</label>
          <select
            value={activeItemId || ''}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
          >
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.product_name} (Qty: {item.quantity} • ₹{Number(item.subtotal || 0).toLocaleString('en-IN')})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRequestType('return')}
            className={`py-2.5 rounded-xl border-2 font-bold transition-all ${
              requestType === 'return' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'
            }`}
          >
            Return for Refund
          </button>
          <button
            type="button"
            onClick={() => setRequestType('exchange')}
            className={`py-2.5 rounded-xl border-2 font-bold transition-all ${
              requestType === 'exchange' ? 'border-indigo-600 bg-indigo-50 text-indigo-800' : 'border-slate-200 text-slate-600'
            }`}
          >
            Exchange / Replace
          </button>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Reason *</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white">
            {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        {requestType === 'exchange' && (
          <div>
            <label className="block font-bold text-slate-700 mb-1">Preferred Replacement Size / Colour</label>
            <input
              type="text"
              placeholder="e.g. Size L, Matte Black"
              value={replacementVariant}
              onChange={(e) => setReplacementVariant(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        )}

        <div>
          <label className="block font-bold text-slate-700 mb-1">Additional Details</label>
          <textarea
            rows={2}
            placeholder="Describe the issue or exchange preference..."
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">Supporting Photos (Optional, up to 5)</span>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
            <button
              type="button"
              disabled={uploading || photos.length >= 5}
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
            </button>
          </div>
          {photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photos.map((url) => (
                <div key={url} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-300">
                  <img src={url} alt="Supporting evidence" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((p) => p.filter((u) => u !== url))}
                    className="absolute top-0.5 right-0.5 bg-slate-900/80 text-white rounded-full p-0.5"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{submitting ? 'Submitting...' : `Submit ${requestType === 'return' ? 'Return' : 'Exchange'} Request`}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
