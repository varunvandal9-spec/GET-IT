import React, { useState, useEffect } from 'react';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import CartDrawer from './components/customer/CartDrawer';
import AuthModal from './components/auth/AuthModal';
import ProductDetailModal from './components/customer/ProductDetailModal';
import OrderSuccessAnimation from './components/customer/OrderSuccessAnimation';
import Toast from './components/common/Toast';

import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import ProfilePage from './pages/ProfilePage';
import WishlistPage from './pages/WishlistPage';
import ManagerDashboardPage from './pages/ManagerDashboardPage';
import DeliveryDashboardPage from './pages/DeliveryDashboardPage';

import { useAuth } from './context/AuthContext';
import { useCart } from './context/CartContext';
import { apiFetch } from './config/api';

export default function App() {
  const { user, isManager, isDeliveryWorker, isCustomer, openAuthModal } = useAuth();
  const { addToCart } = useCart();

  // Navigation View State
  const [currentView, setCurrentView] = useState('home'); // 'home' | 'products' | 'checkout' | 'orders' | 'tracking' | 'profile' | 'manager' | 'delivery'
  
  // Shared Product & Order Selection State
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductDetail, setSelectedProductDetail] = useState(null);
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState(null);
  const [confirmedOrderOverlay, setConfirmedOrderOverlay] = useState(null);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState('');

  // Fetch product categories on mount
  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await apiFetch('/products/categories');
        if (data.success && data.categories) {
          setCategories(data.categories);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    loadCategories();
  }, []);

  // Auto route to respective portal when manager or delivery worker logs in
  useEffect(() => {
    if (user?.role === 'manager' && (currentView === 'home' || currentView === 'orders')) {
      setCurrentView('manager');
    } else if (user?.role === 'delivery_worker' && (currentView === 'home' || currentView === 'orders')) {
      setCurrentView('delivery');
    }
  }, [user]);

  const handleOpenProductDetail = (product) => {
    setSelectedProductDetail(product);
  };

  const handleExploreCategory = (slug) => {
    setSelectedCategory(slug);
    setCurrentView('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackOrder = (orderId) => {
    setActiveTrackingOrderId(orderId);
    setCurrentView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyNow = async (product, quantity = 1) => {
    if (!user) {
      openAuthModal('mobile_otp');
      return;
    }
    await addToCart(product.id, quantity);
    setCurrentView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderPlaced = (order) => {
    if (!order || !order.order_number) return;
    // Prevent re-playing / duplicating order state on page refresh
    try {
      sessionStorage.setItem('getit_last_confirmed_order', String(order.id));
    } catch {}
    setActiveTrackingOrderId(order.id);
    setConfirmedOrderOverlay(order);
    setCurrentView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
      {/* Global Navbar */}
      <Navbar
        currentView={currentView}
        setCurrentView={(v) => {
          if (v === 'manager' && !isManager) {
            openAuthModal('manager_login');
            return;
          }
          if (v === 'delivery' && !isDeliveryWorker) {
            openAuthModal('worker_login');
            return;
          }
          setCurrentView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSelectOrder={handleTrackOrder}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        {accountDeletedNotice && (
          <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3">
            <span>{accountDeletedNotice}</span>
            <button onClick={() => setAccountDeletedNotice('')} className="font-bold text-emerald-700 hover:underline">Dismiss</button>
          </div>
        )}
        {currentView === 'home' && (
          <HomePage
            categories={categories}
            onOpenProductDetail={handleOpenProductDetail}
            onExploreProducts={() => {
              setCurrentView('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectCategory={handleExploreCategory}
            onBuyNow={handleBuyNow}
          />
        )}

        {currentView === 'products' && (
          <ProductsPage
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onOpenProductDetail={handleOpenProductDetail}
            onBuyNow={handleBuyNow}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutPage
            onOrderPlaced={handleOrderPlaced}
            onBackToCart={() => setCurrentView('products')}
          />
        )}

        {currentView === 'orders' && (
          <OrdersPage
            onTrackOrder={handleTrackOrder}
            onShopNow={() => setCurrentView('products')}
          />
        )}

        {currentView === 'tracking' && (
          <OrderTrackingPage
            orderId={activeTrackingOrderId}
            onBackToOrders={() => setCurrentView('orders')}
          />
        )}

        {currentView === 'profile' && (
          <ProfilePage
            onAccountDeleted={(msg) => {
              setAccountDeletedNotice(msg || 'Your account has been permanently deleted.');
              setCurrentView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentView === 'wishlist' && (
          <WishlistPage
            onOpenProductDetail={handleOpenProductDetail}
            onExploreProducts={() => {
              setCurrentView('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentView === 'manager' && (
          <ManagerDashboardPage
            onBackToStore={() => setCurrentView('home')}
          />
        )}

        {currentView === 'delivery' && (
          <DeliveryDashboardPage
            onBackToStore={() => setCurrentView('home')}
          />
        )}
      </main>

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        onProceedToCheckout={() => {
          setCurrentView('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onBrowseCatalog={() => {
          setCurrentView('products');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProductDetail}
        isOpen={!!selectedProductDetail}
        onClose={() => setSelectedProductDetail(null)}
        onBuyNow={handleBuyNow}
      />

      {/* Role-Based Auth Modal */}
      <AuthModal />

      {/* Branded GET IT 3D Order Success Animation (ONLY after server confirms order) */}
      <OrderSuccessAnimation
        order={confirmedOrderOverlay}
        onTrackOrder={() => {
          const id = confirmedOrderOverlay?.id;
          setConfirmedOrderOverlay(null);
          if (id) handleTrackOrder(id);
        }}
        onContinueShopping={() => {
          setConfirmedOrderOverlay(null);
          setCurrentView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Real-time Floating Toast Stack */}
      <Toast />

      {/* Global Footer */}
      <Footer setCurrentView={(v) => {
        setCurrentView(v);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }} />
    </div>
  );
}
