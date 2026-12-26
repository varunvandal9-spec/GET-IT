import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../config/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, openAuthModal } = useAuth();
  const [items, setItems] = useState([]);
  const [productIds, setProductIds] = useState(new Set());
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!user) {
      setItems([]);
      setProductIds(new Set());
      return;
    }
    try {
      setLoading(true);
      const res = await apiFetch('/wishlist');
      if (res.success) {
        setItems(res.items || []);
        setProductIds(new Set(res.productIds || []));
      }
    } catch (err) {
      console.error('Failed to load wishlist:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const toggleWishlist = async (productId) => {
    if (!user) {
      openAuthModal('mobile_otp');
      return { success: false };
    }
    try {
      const res = await apiFetch('/wishlist/toggle', {
        method: 'POST',
        body: { product_id: productId }
      });
      if (res.success) {
        await fetchWishlist();
      }
      return res;
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const removeFromWishlist = async (productId) => {
    if (!user) return;
    try {
      await apiFetch(`/wishlist/${productId}`, { method: 'DELETE' });
      await fetchWishlist();
    } catch (err) {
      console.error('Failed to remove wishlist item:', err);
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        count: items.length,
        loading,
        isWishlisted: (productId) => productIds.has(productId),
        toggleWishlist,
        removeFromWishlist,
        refreshWishlist: fetchWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
