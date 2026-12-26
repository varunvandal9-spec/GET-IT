import React, { useState } from 'react';
import { Star, ShoppingCart, Zap, Check, AlertTriangle, Heart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useScrollReveal } from '../../utils/useScrollReveal';

export default function ProductCard({ product, onOpenDetail, onBuyNow }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { ref: revealRef, visible } = useScrollReveal({ threshold: 0.05 });
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [popped, setPopped] = useState(false);
  const saved = isWishlisted(product.id);

  const isOutOfStock = product.stock_quantity <= 0;
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity <= 5;
  const discountPercent = product.price > 0 && product.discount > 0
    ? Math.round((product.discount / product.price) * 100)
    : 0;

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (isOutOfStock || adding) return;
    setAdding(true);
    const res = await addToCart(product.id, 1);
    setAdding(false);
    if (res.success) {
      setAdded(true);
      setPopped(true);
      setTimeout(() => setPopped(false), 360);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  const handleBuyNow = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    if (onBuyNow) {
      onBuyNow(product);
    } else {
      addToCart(product.id, 1);
    }
  };

  return (
    <div
      ref={revealRef}
      onClick={() => onOpenDetail(product)}
      className={`group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-emerald-300 hover:shadow-xl flex flex-col cursor-pointer relative product-card-hover reveal-base ${visible ? 'reveal-visible' : ''} ${popped ? 'animate-cart-pop' : ''}`}
    >
      {/* Discount Pill */}
      {discountPercent > 0 && (
        <div className="absolute top-3 left-3 z-10 bg-rose-600 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-md shadow-sm">
          {discountPercent}% OFF
        </div>
      )}

      {/* Wishlist Heart Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition-transform active:scale-90"
      >
        <Heart className={`w-4 h-4 ${saved ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
      </button>

      {/* Stock badge */}
      {isOutOfStock ? (
        <div className="absolute top-12 right-3 z-10 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
          Out of Stock
        </div>
      ) : isLowStock ? (
        <div className="absolute top-12 right-3 z-10 bg-amber-500 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-xs">
          <AlertTriangle className="w-3 h-3" />
          Only {product.stock_quantity} left
        </div>
      ) : null}

      {/* Image Container */}
      <div className="relative h-48 sm:h-52 w-full bg-slate-100/60 overflow-hidden flex items-center justify-center p-2">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 rounded-xl"
        />
      </div>

      {/* Content Section */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-bold text-emerald-700 uppercase tracking-wider text-[11px]">
              {product.brand}
            </span>
            {product.category_name && (
              <span className="text-[11px] text-slate-400 truncate max-w-[100px]">
                {product.category_name}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
            {product.name}
          </h3>

          {/* Rating (only show when verified review data exists) & Unverified notice */}
          <div className="flex items-center justify-between gap-1.5 mt-1.5 text-xs">
            {product.review_count > 0 && product.is_verified_data ? (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/80 px-1.5 py-0.5 rounded-md font-bold text-[11px]">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{Number(product.rating).toFixed(1)}</span>
                </div>
                <span className="text-slate-400 text-[11px]">({product.review_count})</span>
              </div>
            ) : (
              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded">
                Awaiting verified data
              </span>
            )}
          </div>
        </div>

        {/* Price & Actions */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black text-slate-900">
              ₹{product.final_price.toLocaleString('en-IN')}
            </span>
            {product.discount > 0 && (
              <span className="text-xs text-slate-400 line-through font-medium">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock || adding}
              className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                isOutOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : added
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{adding ? 'Adding...' : 'Add to Cart'}</span>
                </>
              )}
            </button>

            <button
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1 shadow-xs ${
                isOutOfStock
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-95'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
