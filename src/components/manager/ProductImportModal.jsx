import React, { useState } from 'react';
import Modal from '../common/Modal';
import { apiFetch } from '../../config/api';
import { Upload, CheckCircle2, AlertCircle, FileJson } from 'lucide-react';

const SAMPLE_JSON = JSON.stringify([
  {
    name: 'Example Real Product Name',
    brand: 'Verified Brand',
    category: 'smartphones-tablets',
    description: 'Exact verified manufacturer description and specs.',
    selling_price: 1499,
    mrp: 1999,
    stock_quantity: 20,
    image_url: 'https://your-verified-cdn.com/product-front.jpg',
    gallery_urls: ['https://your-verified-cdn.com/product-side.jpg'],
    model_360_images: [],
    colors: [{ name: 'Black', hex: '#111827' }],
    sizes: ['Standard'],
    data_source: 'authorized_supplier_csv',
    return_eligible: true,
    return_window_days: 7,
    delivery_days: 7
  }
], null, 2);

export default function ProductImportModal({ isOpen, onClose, onImported }) {
  const [rawText, setRawText] = useState('');
  const [replaceUnverified, setReplaceUnverified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleFileLoad = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    setError('');
    setResult(null);
  };

  const parseCsv = (csvText) => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) throw new Error('CSV must include a header row and at least one product row.');
    const headers = lines[0].split(',').map((h) => h.trim());
    return lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      const row = {};
      headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
      return row;
    });
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    let items;
    try {
      const trimmed = rawText.trim();
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        items = Array.isArray(parsed) ? parsed : [parsed];
      } else {
        items = parseCsv(trimmed);
      }
    } catch (err) {
      setError(`Invalid JSON/CSV format: ${err.message}`);
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/products/import', {
        method: 'POST',
        body: { items, replaceUnverified }
      });
      setResult(res);
      if (res.success && onImported) onImported();
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import Verified Supplier Catalogue (JSON / CSV)" maxWidth="max-w-2xl">
      <form onSubmit={handleImport} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          Import genuine supplier product feeds here. Imported rows are marked <strong>verified</strong> in the database. Existing procedurally seeded items remain marked <em>awaiting verified supplier data</em> unless you opt to deactivate them below.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="px-3 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>Load .JSON or .CSV File</span>
            <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleFileLoad} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_JSON)}
            className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Show Schema Template</span>
          </button>
        </div>

        <textarea
          rows={10}
          required
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Paste verified JSON array or CSV rows here..."
          className="w-full p-3 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <label className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={replaceUnverified}
            onChange={(e) => setReplaceUnverified(e.target.checked)}
            className="rounded text-emerald-600"
          />
          <span>Deactivate all unverified seed products when importing this verified catalogue</span>
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> {result.message}</p>
            {result.errors?.length > 0 && (
              <ul className="list-disc pl-5 text-[11px] text-rose-700 max-h-24 overflow-y-auto">
                {result.errors.map((e, i) => <li key={i}>Row {e.row} ({e.name}): {e.error}</li>)}
              </ul>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100">Close</button>
          <button type="submit" disabled={loading || !rawText.trim()} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold disabled:opacity-50">
            {loading ? 'Importing...' : 'Validate & Import Products'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
