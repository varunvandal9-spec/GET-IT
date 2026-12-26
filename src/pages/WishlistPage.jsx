import React from 'react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { Heart, ShoppingCart, Trash2, Loader2, ArrowRight } from 'lucide-react';

export default function WishlistPage({ onOpenProductDetail, onExploreProducts }) {
  const { items, loading, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  return (
    <div className="max-w-6xl mx-auto py-6 pb-20 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <Heart className="w-7 h-7 text-rose-500 fill-rose-500" />
            <span>My Wishlist</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {items.length} saved item{items.length === 1 ? '' : 's'} synced securely to your account
          </p>
        </div>
      </div>

      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-bold uppercase tracking-wider">Loading saved items...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-400 mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-lg">Your Wishlist is Empty</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Tap the heart icon on any product to save it here for later.
          </p>
          <button
            onClick={onExploreProducts}
            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs inline-flex items-center gap-2 shadow-md"
          >
            <span>Explore Products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-lg transition-all">
              <div
                onClick={() => onOpenProductDetail(item)}
                className="relative h-48 bg-slate-100 cursor-pointer overflow-hidden"
              >
                <img src={item.image} alt={item.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromWishlist(item.id);
                  }}
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 text-rose-600 hover:bg-rose-50 shadow-sm flex items-center justify-center"
                  title="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{item.brand}</span>
                  <h4
                    onClick={() => onOpenProductDetail(item)}
                    className="font-bold text-slate-900 text-sm line-clamp-2 cursor-pointer hover:text-emerald-700"
                  >
                    {item.name}
                  </h4>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-black text-slate-900">₹{item.final_price?.toLocaleString('en-IN')}</span>
                    {item.discount > 0 && (
                      <span className="text-xs text-slate-400 line-through">₹{item.price?.toLocaleString('en-IN')}</span>
                    )}
                  </div>
                  <button
                    disabled={item.stock_quantity <= 0}
                    onClick={() => addToCart(item.id, 1)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{item.stock_quantity <= 0 ? 'Out of Stock' : 'Move to Cart'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
