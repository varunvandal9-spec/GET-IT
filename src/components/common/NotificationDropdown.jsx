import React from 'react';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { Bell, CheckCheck, Package, Truck, CheckCircle2, Clock } from 'lucide-react';

export default function NotificationDropdown({ onSelectOrder }) {
  const { notifications, unreadCount, isDropdownOpen, markAsRead, markAllAsRead, closeDropdown } = useNotification();
  const { user } = useAuth();

  if (!isDropdownOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'order_placed':
        return <Package className="w-4 h-4 text-emerald-600" />;
      case 'order_assigned':
        return <Truck className="w-4 h-4 text-indigo-600" />;
      case 'delivery_completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      default:
        return <Bell className="w-4 h-4 text-blue-600" />;
    }
  };

  return (
    <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-100 z-50 overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800 text-sm">Notifications</span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="text-xs text-slate-400 mt-1">Updates on your orders and tasks will appear here in real-time.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.is_read) markAsRead(n.id);
                if (n.order_id && onSelectOrder) {
                  onSelectOrder(n.order_id);
                  closeDropdown();
                }
              }}
              className={`p-4 transition-colors cursor-pointer flex items-start gap-3 hover:bg-slate-50 ${
                !n.is_read ? 'bg-emerald-50/40' : ''
              }`}
            >
              <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-sm flex-shrink-0">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <p className={`text-xs font-bold truncate ${!n.is_read ? 'text-emerald-950' : 'text-slate-700'}`}>
                    {n.title}
                  </p>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{n.message}</p>
                <div className="flex items-center gap-1 mt-1.5 text-[10px] text-slate-400">
                  <Clock className="w-3 h-3" />
                  <span>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {n.order_number && (
                    <span className="ml-2 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                      {n.order_number}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
