import React, { useState } from 'react';
import Badge from '../common/Badge';
import { Search, Filter, Truck, Eye, CheckCircle2, Clock, MapPin, Phone } from 'lucide-react';

export default function OrderManagementTable({
  orders,
  onOpenAssignModal,
  onViewOrderDetails,
  onUpdateStatus
}) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = filterStatus === 'all' || o.order_status === filterStatus;
    const matchesSearch =
      !searchQuery ||
      o.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.shipping_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.shipping_phone?.includes(searchQuery);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg">Live Order Operations</h3>
          <p className="text-xs text-slate-500">Monitor incoming orders, assign delivery personnel, and track fulfillment</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by order #, name, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-56 sm:w-64"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="Order Placed">Order Placed</option>
            <option value="Order Confirmed">Order Confirmed</option>
            <option value="Assigned to Delivery Worker">Assigned</option>
            <option value="Picked Up">Picked Up</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Failed Delivery">Failed Delivery</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-y border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <th className="py-3 px-4">Order ID & Date</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Delivery Location</th>
              <th className="py-3 px-4">Items / Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Assigned Agent</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-12 text-center text-slate-400">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="font-semibold text-sm">No orders matching selected criteria</p>
                </td>
              </tr>
            ) : (
              filteredOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900 font-mono text-xs">{o.order_number}</p>
                    <span className="text-[11px] text-slate-400">
                      {new Date(o.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{o.shipping_name || o.customer_name}</p>
                    <p className="text-[11px] text-slate-500">{o.shipping_phone || o.customer_phone}</p>
                  </td>

                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="text-slate-700 truncate">{o.shipping_address}</p>
                    <p className="text-[11px] text-slate-400">{o.shipping_city} ({o.shipping_postal_code})</p>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-black text-slate-900 text-sm">₹{o.total_amount?.toLocaleString('en-IN')}</p>
                    <p className="text-[11px] text-slate-500">{o.item_count || 1} item(s) • {o.payment_method?.toUpperCase()}</p>
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge status={o.order_status} />
                  </td>

                  <td className="py-3.5 px-4">
                    {o.worker_name ? (
                      <div>
                        <p className="font-bold text-slate-800">{o.worker_name}</p>
                        <p className="text-[10px] text-slate-400">{o.worker_phone}</p>
                      </div>
                    ) : (
                      <span className="text-amber-600 font-semibold text-[11px] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Unassigned
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Assign Worker Button */}
                      {!o.worker_name && o.order_status !== 'Cancelled' && (
                        <button
                          onClick={() => onOpenAssignModal(o)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Assign</span>
                        </button>
                      )}

                      {/* View Details */}
                      <button
                        onClick={() => onViewOrderDetails(o)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                        title="View Full Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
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
