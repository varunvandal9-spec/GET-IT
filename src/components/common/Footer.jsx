import React from 'react';
import { ShoppingBag, ShieldCheck, Truck, Clock, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Footer({ setCurrentView }) {
  const { openAuthModal, isManager, isDeliveryWorker, isAuthenticated } = useAuth();

  return (
    <footer className="bg-slate-900 text-slate-400 mt-auto border-t border-slate-800">
      {/* Feature Highlights Row */}
      <div className="border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Express Delivery</h4>
                <p className="text-xs text-slate-400 mt-0.5">Fast dispatch with live tracking updates</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 flex-shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Verified Payments</h4>
                <p className="text-xs text-slate-400 mt-0.5">Protected by Razorpay & Cash on Delivery</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Easy Cancellation</h4>
                <p className="text-xs text-slate-400 mt-0.5">Cancel eligible orders before dispatch</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 flex-shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Real-Time Tracking</h4>
                <p className="text-xs text-slate-400 mt-0.5">Every milestone saved & pushed live</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-2xl font-extrabold text-white tracking-tight">GET<span className="text-emerald-400">IT</span></span>
                <p className="text-xs text-emerald-400/90 font-medium tracking-tight">Order It. Track It. Get It.</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Full-stack Indian e-commerce & delivery management platform featuring OTP authentication, Razorpay checkout, persistent carts & wishlists, coupon discounts, and live delivery tracking.
            </p>
          </div>

          <div>
            <h5 className="text-white font-bold text-sm mb-4">Quick Links</h5>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => setCurrentView('home')} className="hover:text-emerald-400 transition-colors">
                  Home Storefront
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('products')} className="hover:text-emerald-400 transition-colors">
                  Browse Catalog
                </button>
              </li>
              <li>
                <button onClick={() => (isAuthenticated ? setCurrentView('wishlist') : openAuthModal('mobile_otp'))} className="hover:text-emerald-400 transition-colors">
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button onClick={() => (isAuthenticated ? setCurrentView('orders') : openAuthModal('mobile_otp'))} className="hover:text-emerald-400 transition-colors">
                  My Orders & Tracking
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-sm mb-4">Role Portals</h5>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => openAuthModal('mobile_otp')}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  Customer Sign In (OTP)
                </button>
              </li>
              <li>
                <button
                  onClick={() => (isManager ? setCurrentView('manager') : openAuthModal('manager_login'))}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors text-left"
                >
                  Admin Dashboard →
                </button>
              </li>
              <li>
                <button
                  onClick={() => (isDeliveryWorker ? setCurrentView('delivery') : openAuthModal('worker_login'))}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors text-left"
                >
                  Delivery Worker Portal →
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} GET IT Commerce. All rights reserved.</p>
          <p className="text-slate-400">Secured with server-side authentication & verified payments</p>
        </div>
      </div>
    </footer>
  );
}
