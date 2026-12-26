import React, { useState } from 'react';
import { Search, User, MapPin, Phone, Mail, Package } from 'lucide-react';

export default function CustomerListTable({ customers }) {
  const [search, setSearch] = useState('');

  const filtered = customers.filter((c) => {
    return (
      !search ||
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search) ||
      c.city?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg">Customer Directory</h3>
          <p className="text-xs text-slate-500">Registered customers, delivery addresses, and cumulative order metrics</p>
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Search by customer name, email, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-y border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <th className="py-3 px-4">Customer Name</th>
              <th className="py-3 px-4">Contact Info</th>
              <th className="py-3 px-4">Default Delivery Address</th>
              <th className="py-3 px-4">Orders Placed</th>
              <th className="py-3 px-4 text-right">Lifetime Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-12 text-center text-slate-400">
                  No customers found matching search.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={c.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'}
                        alt={c.name}
                        className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
                      />
                      <div>
                        <p className="font-bold text-slate-900 text-xs">{c.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">User #{c.id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="text-slate-800 font-medium">{c.email}</p>
                    <p className="text-[11px] text-slate-500">{c.phone}</p>
                  </td>

                  <td className="py-3.5 px-4 max-w-xs">
                    {c.house_number ? (
                      <div>
                        <p className="text-slate-700 truncate">{c.house_number}, {c.street}</p>
                        <p className="text-[11px] text-slate-400">{c.city}, {c.state} - {c.postal_code}</p>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">No saved address yet</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-800">
                      {c.total_orders || 0} Orders
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <span className="font-black text-slate-900 text-sm">
                      ₹{c.total_spent?.toLocaleString('en-IN') || 0}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
