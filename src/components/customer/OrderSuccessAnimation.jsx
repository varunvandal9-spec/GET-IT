import React, { useEffect, useState } from 'react';
import { ShoppingBag, CheckCircle2, Truck, Volume2, VolumeX, ArrowRight, Sparkles } from 'lucide-react';
import { formatDeliveryDate } from '../../utils/deliveryPolicy';

function playSuccessChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.38);
    });
  } catch {}
}

/**
 * Branded GET IT 3D-style shopping bag drop animation.
 * MUST ONLY be mounted after the backend confirms successful order creation.
 */
export default function OrderSuccessAnimation({ order, onTrackOrder, onContinueShopping }) {
  const [stage, setStage] = useState('bag'); // 'bag' -> 'drop' -> 'catch' -> 'seal' -> 'done'
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    if (!order?.order_number) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStage('done');
      return;
    }

    const t1 = setTimeout(() => setStage('drop'), 450);
    const t2 = setTimeout(() => setStage('catch'), 1250);
    const t3 = setTimeout(() => {
      setStage('seal');
      if (soundOn) playSuccessChime();
    }, 1700);
    const t4 = setTimeout(() => setStage('done'), 2100);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [order?.order_number]);

  if (!order) return null;

  const firstItem = order.items?.[0];
  const productThumb = firstItem?.product_image || firstItem?.image || null;
  const estDateText = formatDeliveryDate(order.estimated_delivery_date, 7);

  const sparks = [
    { tx: '-75px', ty: '-65px', color: '#34d399' },
    { tx: '72px', ty: '-60px', color: '#facc15' },
    { tx: '-95px', ty: '-12px', color: '#4ade80' },
    { tx: '92px', ty: '-18px', color: '#38bdf8' },
    { tx: '-40px', ty: '-95px', color: '#fb923c' },
    { tx: '42px', ty: '-92px', color: '#a7f3d0' }
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-gradient-to-br from-slate-950/92 via-emerald-950/90 to-slate-950/95 getit-order-overlay">
      {/* Sound toggle */}
      <button
        type="button"
        onClick={() => setSoundOn((s) => !s)}
        className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
        aria-label={soundOn ? 'Mute confirmation sound' : 'Unmute confirmation sound'}
      >
        {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-lg text-center space-y-6">
        {/* 3D Branded GET IT Bag Stage */}
        <div className="relative h-64 flex items-end justify-center overflow-visible">
          {/* Radial floor glow & realistic shadow */}
          <div className="absolute bottom-3 w-48 h-8 rounded-full bg-black/55 blur-lg" />
          <div className="absolute bottom-6 w-64 h-48 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

          {/* Falling Ordered Product */}
          {(stage === 'drop' || stage === 'catch') && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 getit-product-drop">
              {productThumb ? (
                <div className="w-20 h-20 rounded-2xl bg-white p-1.5 shadow-2xl border-2 border-emerald-300">
                  <img src={productThumb} alt={firstItem?.product_name || 'Ordered product'} className="w-full h-full object-cover rounded-xl" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-emerald-400 flex items-center justify-center text-slate-950 shadow-2xl">
                  <Sparkles className="w-8 h-8" />
                </div>
              )}
            </div>
          )}

          {/* Sparkle burst when bag catches & seals */}
          {(stage === 'seal' || stage === 'done') && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 pointer-events-none z-30">
              {sparks.map((sp, i) => (
                <span
                  key={i}
                  className="absolute w-2.5 h-2.5 rounded-full getit-spark"
                  style={{ '--tx': sp.tx, '--ty': sp.ty, backgroundColor: sp.color }}
                />
              ))}
            </div>
          )}

          {/* Branded GET IT 3D Shopping Bag */}
          <div className={`relative z-20 getit-bag-enter ${stage === 'catch' ? 'getit-bag-catch' : ''}`}>
            <div className={`relative w-44 h-40 ${stage === 'catch' ? 'getit-bag-catch' : ''}`}>
              {/* Back bag rim & dark interior opening */}
              <div className="w-40 h-6 mx-auto rounded-t-xl bg-emerald-950 border-x-2 border-t-2 border-emerald-600/60" />

              {/* Twin arched handles */}
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 w-24 h-12 rounded-t-full border-[6px] border-b-0 border-emerald-300 shadow-lg" />
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-20 h-10 rounded-t-full border-[4px] border-b-0 border-emerald-600/70" />

              {/* Seal flap (animates closed after drop) */}
              {(stage === 'seal' || stage === 'done') && (
                <div className="absolute top-2 left-2 right-2 h-8 bg-gradient-to-b from-emerald-500 to-emerald-600 rounded-b-2xl border-b-2 border-emerald-300/60 shadow-lg z-30 getit-bag-seal flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
              )}

              {/* Bag front body with 3D shading & GET IT logo */}
              <div className="relative -mt-1 w-44 h-36 rounded-b-3xl rounded-t-lg bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-800 shadow-[0_24px_48px_rgba(0,0,0,0.45)] border border-emerald-400/50 flex flex-col items-center justify-center overflow-hidden">
                {/* Side fold crease highlights */}
                <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/20 to-transparent" />
                <div className="absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-white/15 to-transparent" />
                {/* Gloss stripe */}
                <div className="absolute -top-6 -left-10 w-24 h-48 bg-white/10 rotate-12 pointer-events-none" />

                {/* GET IT Logo Badge */}
                <div className="flex items-center gap-1.5 bg-white px-3.5 py-2 rounded-2xl shadow-lg">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <span className="text-lg font-black tracking-tight text-slate-900">
                    GET<span className="text-emerald-600">IT</span>
                  </span>
                </div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-100 mt-2">
                  Order It. Track It. Get It.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Success Card (revealed after bag completes) */}
        <div
          className={`bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-200/60 space-y-5 transition-all duration-500 ${
            stage === 'done' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed by Server
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              ORDER PLACED SUCCESSFULLY
            </h2>
            <p className="text-xs text-slate-500">
              Thank you for shopping with GET IT. Your items are reserved and queued for dispatch.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order ID</p>
              <p className="font-mono font-black text-slate-900 text-sm mt-0.5">{order.order_number}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Truck className="w-3 h-3 text-emerald-600" /> Estimated Delivery
              </p>
              <p className="font-extrabold text-emerald-700 text-sm mt-0.5">{estDateText}</p>
              <p className="text-[10px] text-slate-500">Within 7 days of confirmation</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onTrackOrder}
              className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-transform active:scale-95"
            >
              <span>View Order & Track</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onContinueShopping}
              className="py-3.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
