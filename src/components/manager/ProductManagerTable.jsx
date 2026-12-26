import React, { useState } from 'react';
import { Plus, Search, Edit2, Trash2, Check, AlertTriangle, ShoppingBag } from 'lucide-react';
import { apiFetch } from '../../config/api';

export default function ProductManagerTable({
  products,
  categories,
  onOpenAddModal,
  onOpenImportModal,
  onOpenEditModal,
  onDeleteProduct,
  onStockUpdated
}) {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [stockInputs, setStockInputs] = useState({});
  const [updatingStockId, setUpdatingStockId] = useState(null);

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCat === 'all' || p.category_slug === selectedCat || String(p.category_id) === selectedCat;
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleStockChange = (productId, val) => {
    setStockInputs({ ...stockInputs, [productId]: val });
  };

  const handleSaveStock = async (productId) => {
    const qty = stockInputs[productId];
    if (qty === undefined) return;

    setUpdatingStockId(productId);
    try {
      const data = await apiFetch(`/products/${productId}/stock`, {
        method: 'PUT',
        body: { stock_quantity: qty }
      });
      if (data.success) {
        if (onStockUpdated) onStockUpdated(productId, parseInt(qty, 10));
      }
    } catch (err) {
      alert(err.message || 'Failed to update stock');
    } finally {
      setUpdatingStockId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg">Product Catalog & Inventory</h3>
          <p className="text-xs text-slate-500">Manage 1,300+ items, adjust stock levels, and publish new products</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search product or brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-52 sm:w-60"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[160px]"
          >
            <option value="all">All Departments</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Import Verified Catalogue Button */}
          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <span>Import Catalogue</span>
            </button>
          )}

          {/* Add Product Button */}
          <button
            onClick={onOpenAddModal}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-y border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <th className="py-3 px-4">Product Info</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Brand</th>
              <th className="py-3 px-4">Final Price</th>
              <th className="py-3 px-4">Stock Level</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProducts.slice(0, 50).map((p) => {
              const currentStock = stockInputs[p.id] !== undefined ? stockInputs[p.id] : p.stock_quantity;
              const hasChanged = stockInputs[p.id] !== undefined && stockInputs[p.id] !== p.stock_quantity;

              return (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                      />
                      <div className="max-w-xs">
                        <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ID: {p.id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-slate-600">
                    {p.category_name || 'Category'}
                  </td>

                  <td className="py-3 px-4 font-bold text-slate-800">
                    {p.brand}
                  </td>

                  <td className="py-3 px-4">
                    <span className="font-black text-slate-900">
                      ₹{p.final_price?.toLocaleString('en-IN')}
                    </span>
                    {p.discount > 0 && (
                      <span className="ml-1 text-[10px] text-slate-400 line-through">
                        ₹{p.price?.toLocaleString('en-IN')}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={currentStock}
                        onChange={(e) => handleStockChange(p.id, e.target.value)}
                        className={`w-16 px-2 py-1 text-xs font-bold rounded-lg border focus:outline-none ${
                          currentStock <= 0
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : currentStock <= 5
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      />

                      {hasChanged && (
                        <button
                          onClick={() => handleSaveStock(p.id)}
                          disabled={updatingStockId === p.id}
                          className="p-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                          title="Save Stock"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onOpenEditModal(p)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                        title="Edit Product"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteProduct(p.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {filteredProducts.length > 50 && (
        <p className="text-center text-xs text-slate-400 pt-2">
          Showing top 50 of {filteredProducts.length} matching catalog items. Use search for specific items.
        </p>
      )}
    </div>
  );
}
