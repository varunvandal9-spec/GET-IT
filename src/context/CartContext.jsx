import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../config/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, isCustomer, openAuthModal } = useAuth();
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: 0,
    discount: 0,
    deliveryFee: 0,
    total: 0
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchCart = async () => {
    if (!user || user.role !== 'customer') {
      setCart({ items: [], itemCount: 0, subtotal: 0, discount: 0, deliveryFee: 0, total: 0 });
      return;
    }
    try {
      setLoading(true);
      const data = await apiFetch('/cart');
      if (data.success && data.cart) {
        setCart(data.cart);
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const addToCart = async (productId, quantity = 1) => {
    if (!user) {
      openAuthModal('mobile_otp');
      return { success: false, message: 'Please log in to add items to your cart.' };
    }
    if (user.role !== 'customer') {
      return { success: false, message: 'Only customer accounts can make purchases.' };
    }

    try {
      const data = await apiFetch('/cart', {
        method: 'POST',
        body: { product_id: productId, quantity }
      });
      if (data.success) {
        await fetchCart();
        setIsCartOpen(true); // Auto reveal cart slide-over on add
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: err.message || 'Failed to add item to cart.' };
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const data = await apiFetch(`/cart/${itemId}`, {
        method: 'PUT',
        body: { quantity }
      });
      if (data.success) {
        await fetchCart();
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: err.message || 'Failed to update quantity.' };
    }
  };

  const removeItem = async (itemId) => {
    try {
      const data = await apiFetch(`/cart/${itemId}`, {
        method: 'DELETE'
      });
      if (data.success) {
        await fetchCart();
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const clearCart = async () => {
    try {
      const data = await apiFetch('/cart', {
        method: 'DELETE'
      });
      if (data.success) {
        await fetchCart();
      }
    } catch (err) {
      console.error('Error clearing cart:', err);
    }
  };

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen(prev => !prev);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount: cart.itemCount || 0,
        subtotal: cart.subtotal || 0,
        discount: cart.discount || 0,
        deliveryFee: cart.deliveryFee || 0,
        total: cart.total || 0,
        isCartOpen,
        loading,
        fetchCart,
        refreshCart: fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        openCart,
        closeCart,
        toggleCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
