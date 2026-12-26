import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useNotification } from '../../context/NotificationContext';
import NotificationDropdown from './NotificationDropdown';
import {
  ShoppingBag,
  Search,
  User,
  Bell,
  LogOut,
  Package,
  ShieldCheck,
  Truck,
  MapPin,
  ChevronDown,
  Menu,
  X,
  Heart,
  Layers,
  Sparkles
} from 'lucide-react';

export default function Navbar({
  currentView,
  setCurrentView,
  searchQuery,
  setSearchQuery,
  onOpenProductDetail,
  onSelectOrder
}) {
  const { user, address, logout, openAuthModal, isCustomer, isManager, isDeliveryWorker } = useAuth();
  const { itemCount, openCart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { unreadCount, isDropdownOpen, toggleDropdown, closeDropdown } = useNotification();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const notifRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        closeDropdown();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closeDropdown]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentView('products');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm">
      {/* Top Utility Bar */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Express Delivery in 60 Minutes Available
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-300">Free delivery on orders above ₹1,000</span>
          </div>

          <div className="flex items-center gap-4">
            {address && isCustomer && (
              <div className="flex items-center gap-1 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Deliver to: <strong className="text-white">{address.city} - {address.postal_code}</strong></span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => setCurrentView('home')}>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-2xl font-extrabold tracking-tight text-slate-900">GET<span className="text-emerald-600">IT</span></span>
                <span className="px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded">Express</span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 tracking-tight -mt-0.5">Order It. Track It. Get It.</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Search thousands of phones, laptops, clothing, snacks, appliances..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-24 py-3 rounded-full bg-slate-100/90 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all shadow-inner"
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-full transition-colors shadow-sm"
              >
                Search
              </button>
            </form>
          </div>

          {/* Nav Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Storefront / Products */}
            <button
              onClick={() => setCurrentView('products')}
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                currentView === 'products'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Catalog</span>
            </button>

            {/* My Orders (Customer) */}
            {isCustomer && (
              <button
                onClick={() => setCurrentView('orders')}
                className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  currentView === 'orders'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>My Orders</span>
              </button>
            )}

            {/* Manager Portal Link */}
            {isManager && (
              <button
                onClick={() => setCurrentView('manager')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  currentView === 'manager'
                    ? 'bg-slate-900 text-white'
                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </button>
            )}

            {/* Delivery Portal Link */}
            {isDeliveryWorker && (
              <button
                onClick={() => setCurrentView('delivery')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  currentView === 'delivery'
                    ? 'bg-slate-900 text-white'
                    : 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Delivery Queue</span>
              </button>
            )}

            {/* Notification Bell */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleDropdown}
                  className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 relative transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                <NotificationDropdown onSelectOrder={onSelectOrder} />
              </div>
            )}

            {/* Wishlist Button */}
            {(!user || isCustomer) && (
              <button
                onClick={() => (user ? setCurrentView('wishlist') : openAuthModal('mobile_otp'))}
                className={`p-2.5 rounded-xl relative transition-colors ${
                  currentView === 'wishlist' ? 'bg-rose-50 text-rose-600' : 'text-slate-600 hover:bg-slate-100 hover:text-rose-600'
                }`}
                aria-label="Wishlist"
                title="Wishlist"
              >
                <Heart className={`w-5 h-5 ${wishlistCount > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </button>
            )}

            {/* Shopping Cart Button */}
            {(!user || isCustomer) && (
              <button
                onClick={openCart}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-emerald-600/20 active:scale-95"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-800/80 font-extrabold">
                  {itemCount}
                </span>
              </button>
            )}

            {/* User Account / Login */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200"
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                    alt={user.name}
                    className="w-8 h-8 rounded-lg object-cover ring-2 ring-emerald-500/30"
                  />
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 py-3 z-50 animate-fade-in">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="font-bold text-slate-900 text-sm truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email || user.phone}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-slate-100 text-slate-700">
                        Role: {user.role.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="py-2">
                      {isCustomer && (
                        <>
                          <button
                            onClick={() => {
                              setCurrentView('orders');
                              setUserMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                          >
                            <Package className="w-4 h-4 text-slate-400" />
                            My Order History
                          </button>
                          <button
                            onClick={() => {
                              setCurrentView('profile');
                              setUserMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                          >
                            <MapPin className="w-4 h-4 text-slate-400" />
                            Shipping Addresses & Profile
                          </button>
                        </>
                      )}

                      {isManager && (
                        <button
                          onClick={() => {
                            setCurrentView('manager');
                            setUserMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          Company Operations Portal
                        </button>
                      )}

                      {isDeliveryWorker && (
                        <button
                          onClick={() => {
                            setCurrentView('delivery');
                            setUserMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                        >
                          <Truck className="w-4 h-4 text-indigo-600" />
                          Assigned Deliveries Queue
                        </button>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-2 px-2">
                      <button
                        onClick={() => {
                          logout();
                          setUserMenuOpen(false);
                          setCurrentView('home');
                        }}
                        className="w-full text-left px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2.5 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuthModal('mobile_otp')}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  Log In
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="hidden sm:inline-flex bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm px-3.5 py-2.5 rounded-xl transition-all"
                >
                  Register
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search & Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-100 animate-fade-in space-y-4">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                Search
              </button>
            </form>

            <div className="flex flex-col gap-1">
              <button
                onClick={() => {
                  setCurrentView('home');
                  setMobileMenuOpen(false);
                }}
                className="text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-slate-100"
              >
                Home
              </button>
              <button
                onClick={() => {
                  setCurrentView('products');
                  setMobileMenuOpen(false);
                }}
                className="text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-slate-100"
              >
                Browse Catalog
              </button>
              {isCustomer && (
                <>
                  <button
                    onClick={() => {
                      setCurrentView('orders');
                      setMobileMenuOpen(false);
                    }}
                    className="text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-slate-100"
                  >
                    My Orders
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView('profile');
                      setMobileMenuOpen(false);
                    }}
                    className="text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-slate-100"
                  >
                    Saved Addresses & Profile
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
