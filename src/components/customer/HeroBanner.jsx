import React from 'react';
import { ArrowRight, Sparkles, ShieldCheck, Zap, Truck, ShoppingCart } from 'lucide-react';
import { useParallax } from '../../utils/useScrollReveal';

export default function HeroBanner({ onShopNow, onExploreCategory }) {
  const parallaxSlow = useParallax(0.08);
  const parallaxFast = useParallax(0.14);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white shadow-2xl my-6 border border-slate-800">
      {/* Background glowing gradients with subtle parallax depth */}
      <div
        className="absolute -right-20 -top-20 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"
        style={{ transform: `translateY(${parallaxFast}px)` }}
      />
      <div
        className="absolute -left-20 -bottom-20 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none"
        style={{ transform: `translateY(${-parallaxSlow}px)` }}
      />

      <div className="relative max-w-7xl mx-auto px-6 sm:px-10 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official Launch • Ultra-Fast Hyperlocal Express</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Everything You Need.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-green-400">
              Delivered Fast.
            </span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
            Shop thousands of genuine smartphones, laptops, fashion, groceries, and home appliances with real-time delivery tracking right to your doorstep.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              onClick={onShopNow}
              className="flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base transition-all shadow-lg shadow-emerald-500/30 active:scale-95"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Shop Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onExploreCategory('smartphones-tablets')}
              className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-md text-white font-bold text-sm sm:text-base transition-all border border-white/10"
            >
              Explore Top Electronics
            </button>
          </div>

          {/* Micro Trust Stats */}
          <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-800 text-slate-300">
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-white">1,380+</p>
              <p className="text-xs text-slate-400">Verified Products</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-400">45 Mins</p>
              <p className="text-xs text-slate-400">Avg Express Dispatch</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-white">100%</p>
              <p className="text-xs text-slate-400">Live GPS Tracking</p>
            </div>
          </div>
        </div>

        {/* Hero Interactive Card Display */}
        <div className="lg:col-span-5 relative">
          <div className="relative mx-auto max-w-sm rounded-3xl bg-slate-900/80 p-5 border border-slate-700/80 backdrop-blur-xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Live Order Tracking
              </span>
              <span className="text-xs text-slate-400 font-mono">GET-2026-LIVE</span>
            </div>

            <div className="h-44 rounded-2xl overflow-hidden relative group">
              <img
                src="https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80"
                alt="Product"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <p className="text-xs font-medium text-emerald-400">Featured Flagship</p>
                <p className="text-sm font-bold truncate">Apple iPhone 15 Pro Max Titanium</p>
              </div>
            </div>

            {/* Stepper Preview */}
            <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  Out for Delivery
                </span>
                <span className="text-slate-400 font-mono">15 mins away</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="bg-emerald-500 h-2 rounded-full w-4/5 animate-pulse" />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Picked Up</span>
                <span>En Route</span>
                <span>Doorstep</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
