import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getSocket } from '../config/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

// Web Audio API beep chime for live notifications
function playNotificationChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // A5

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {
    // Audio autoplay policy fallback
  }
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', title = '') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiFetch('/notifications');
      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [user, fetchNotifications]);

  // Real-time Socket.IO event listeners
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const handleNewNotification = (notif) => {
      playNotificationChime();
      showToast(notif.message, notif.type === 'order_placed' ? 'success' : 'info', notif.title);
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(prev => prev + 1);
    };

    const handleOrderCreated = (order) => {
      if (user.role === 'manager') {
        playNotificationChime();
        showToast(`New order ${order.order_number} received from ${order.customer_name} (₹${order.total_amount})`, 'success', 'New Order');
        fetchNotifications();
      }
    };

    const handleOrderAssigned = (order) => {
      if (user.role === 'delivery_worker' && order.delivery_worker_id === user.id) {
        playNotificationChime();
        showToast(`New delivery assigned: Order ${order.order_number}`, 'info', 'Delivery Assigned');
        fetchNotifications();
      } else if (user.role === 'customer' && order.customer_id === user.id) {
        showToast(`Your order ${order.order_number} has been assigned to ${order.worker_name}`, 'info', 'Delivery Partner Assigned');
        fetchNotifications();
      }
    };

    const handleStatusChanged = (order) => {
      if (user.role === 'customer' && order.customer_id === user.id) {
        playNotificationChime();
        showToast(`Your order ${order.order_number} is now ${order.order_status}`, 'info', 'Order Update');
        fetchNotifications();
      } else if (user.role === 'manager' && order.order_status === 'Delivered') {
        playNotificationChime();
        showToast(`Order ${order.order_number} was successfully delivered by ${order.worker_name}!`, 'success', 'Delivery Completed');
        fetchNotifications();
      }
    };

    socket.on('notification', handleNewNotification);
    socket.on('order:created', handleOrderCreated);
    socket.on('order:assigned', handleOrderAssigned);
    socket.on('delivery:status_changed', handleStatusChanged);
    socket.on('order:status_updated', handleStatusChanged);

    return () => {
      socket.off('notification', handleNewNotification);
      socket.off('order:created', handleOrderCreated);
      socket.off('order:assigned', handleOrderAssigned);
      socket.off('delivery:status_changed', handleStatusChanged);
      socket.off('order:status_updated', handleStatusChanged);
    };
  }, [user, showToast, fetchNotifications]);

  const markAsRead = async (id) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PUT' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PUT' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const toggleDropdown = () => setIsDropdownOpen(prev => !prev);
  const closeDropdown = () => setIsDropdownOpen(false);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isDropdownOpen,
        toasts,
        showToast,
        removeToast,
        markAsRead,
        markAllAsRead,
        toggleDropdown,
        closeDropdown,
        fetchNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
