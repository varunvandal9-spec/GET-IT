import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Product360Viewer from './Product360Viewer';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { apiFetch } from '../../config/api';
import { formatDeliveryDate } from '../../utils/deliveryPolicy';
import {
  Star, ShoppingCart, Zap, Truck, ShieldCheck, RefreshCw, Check,
  Plus, Minus, AlertTriangle, Heart, RotateCw, Image as ImageIcon
} from 'lucide-react';

export default function ProductDetailModal({ product: initialProduct, isOpen, onClose, onBuyNow }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [product, setProduct] = useState(initialProduct);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [viewMode, setViewMode] = useState('photos'); // 'photos' | '360'
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (initialProduct?.id && isOpen) {
      setProduct(initialProduct);
      setActiveImage(initialProduct.image || '');
      setViewMode('photos');
      setSelectedColor(null);
      setSelectedSize(null);
      setQuantity(1);
      setAdded(false);
      apiFetch(`/products/${initialProduct.id}`)
        .then((res) => {
          if (res.success) {
            setProduct(res.product);
            const primary = res.product.images?.[0]?.image_url || res.product.image;
            setActiveImage(primary);
            setRelated(res.relatedProducts || []);
            if (Array.isArray(res.product.colors) && res.product.colors.length > 0) {
              setSelectedColor(res.product.colors[0]);
            }
            if (Array.isArray(res.product.sizes) && res.product.sizes.length > 0) {
              setSelectedSize(res.product.sizes[0]);
            }
          }
        })
        .catch(console.error);
    }
  }, [initialProduct, isOpen]);

  if (!product) return null;

  const galleryImages = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [{ id: 0, image_url: product.image, alt_text: product.name }];
  const frames360 = Array.isArray(product.model_360_images) ? product.model_360_images.filter(Boolean) : [];
  const hasReal360 = frames360.length >= 4;
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const specs = product.specifications && typeof product.specifications === 'object' ? Object.entries(product.specifications) : [];

  const saved = isWishlisted(product.id);
  const isOutOfStock = product.stock_quantity <= 0;
  const discountPercent = product.price > 0 && product.discount > 0
    ? Math.round((product.discount / product.price) * 100)
    : 0;
  const estDeliveryText = formatDeliveryDate(null, product.delivery_days || 7);

  const handleSelectColor = (c) => {
    setSelectedColor(c);
    setViewMode('photos');
    if (c?.image_url) {
      setActiveImage(c.image_url);
    }
  };

  const handleAddToCart = async () => {
    if (isOutOfStock || adding) return;
    setAdding(true);
    const res = await addToCart(product.id, quantity);
    setAdding(false);
    if (res.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    onClose();
    if (onBuyNow) {
      onBuyNow(product, quantity);
    } else {
      addToCart(product.id, quantity);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Product Details" maxWidth="max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left: Genuine Image Gallery + True Multi-Angle 360° Viewer */}
        <div className="md:col-span-6 space-y-3">
          {/* View Mode Toggle (shows 360° tab ONLY when genuine multi-angle frames exist) */}
          {hasReal360 && (
            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('photos')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  viewMode === 'photos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Gallery ({galleryImages.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('360')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  viewMode === '360' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                <span>360° View ({frames360.length} angles)</span>
              </button>
            </div>
          )}

          {viewMode === '360' && hasReal360 ? (
            <Product360Viewer frames={frames360} productName={product.name} />
          ) : (
            <div className="relative aspect-square rounded-2xl bg-slate-100 overflow-hidden border border-slate-200 shadow-inner flex items-center justify-center p-4 group">
              <img
                key={activeImage || product.image}
                src={activeImage || product.image}
                alt={product.name}
                className="w-full h-full object-cover rounded-xl img-crossfade group-hover:scale-105"
              />
              {discountPercent > 0 && product.is_verified_data && (
                <span className="absolute top-4 left-4 bg-rose-600 text-white font-black text-xs px-2.5 py-1 rounded-md shadow-md">
                  {discountPercent}% OFF
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center transition-transform active:scale-90"
              >
                <Heart className={`w-5 h-5 ${saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
              </button>
            </div>
          )}

          {/* Thumbnails */}
          {viewMode === 'photos' && galleryImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                    (activeImage || product.image) === img.image_url
                      ? 'border-emerald-600 ring-2 ring-emerald-200'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img src={img.image_url} alt={img.alt_text || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* 7-Day Delivery & Return Guarantee Cards */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-slate-600">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <Truck className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <span>By {estDeliveryText.split(',')[0]}</span>
              <span className="block text-[9px] text-slate-400">7-Day Delivery</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <ShieldCheck className="w-4 h-4 text-indigo-600 mx-auto mb-1" />
              <span>Verified Order</span>
              <span className="block text-[9px] text-slate-400">Secure Checkout</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <RefreshCw className="w-4 h-4 text-amber-600 mx-auto mb-1" />
              <span>{product.return_eligible ? `${product.return_window_days}-Day Return` : 'Non-Returnable'}</span>
              <span className="block text-[9px] text-slate-400">{product.return_eligible ? 'Return / Exchange' : 'Policy applies'}</span>
            </div>
          </div>
        </div>

        {/* Right: Details & Purchase Form */}
        <div className="md:col-span-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-800">
                {product.brand}
              </span>
              {!product.is_verified_data ? (
                <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                  Awaiting verified supplier data
                </span>
              ) : (
                <span className="text-[11px] font-bold text-emerald-700">✓ Verified Catalogue ({product.data_source})</span>
              )}
            </div>

            <h2 className="text-2xl font-black text-slate-900 leading-tight">{product.name}</h2>

            {/* Rating & Stock */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {product.review_count > 0 && product.is_verified_data && (
                <>
                  <div className="flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{Number(product.rating).toFixed(1)}</span>
                  </div>
                  <span className="text-slate-500 font-medium">{product.review_count} verified reviews</span>
                  <span className="text-slate-300">|</span>
                </>
              )}
              {isOutOfStock ? (
                <span className="text-rose-600 font-bold">Out of Stock</span>
              ) : (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  In Stock ({product.stock_quantity} available)
                </span>
              )}
            </div>

            {/* Price Box */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-slate-900">
                  ₹{product.final_price?.toLocaleString('en-IN')}
                </span>
                {product.is_verified_data && product.discount > 0 && (
                  <>
                    <span className="text-base text-slate-400 line-through font-medium">
                      ₹{(product.mrp || product.price)?.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-extrabold text-rose-600">
                      Save ₹{product.discount?.toLocaleString('en-IN')} ({discountPercent}%)
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-600 font-semibold">
                Estimated Delivery: <span className="text-emerald-700">{estDeliveryText}</span> (within 7 days of confirmation)
              </p>
              <p className="text-[11px] text-slate-500">
                {product.return_eligible
                  ? `Eligible for ${product.return_window_days}-day Return & Exchange in unused condition.${product.return_policy_note ? ` ${product.return_policy_note}` : ''}`
                  : (product.return_policy_note || 'This item is not eligible for return or exchange.')}
              </p>
            </div>

            {/* Colour Swatches */}
            {colors.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Colour: <strong className="text-slate-900">{selectedColor?.name || colors[0]?.name}</strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleSelectColor(c)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                        selectedColor?.name === c.name ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {c.hex && <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />}
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {sizes.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Size: <strong className="text-slate-900">{selectedSize}</strong></span>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`px-3 py-1 rounded-lg border text-xs font-bold transition-all ${
                        selectedSize === s ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">Product Overview</h4>
              <p className="text-xs text-slate-600 leading-relaxed max-h-28 overflow-y-auto">{product.description}</p>
            </div>

            {/* Verified Specifications */}
            {specs.length > 0 && (
              <div className="border-t border-slate-100 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">Specifications</h4>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  {specs.map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-slate-100 py-0.5">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-semibold text-slate-800">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-3 border-t border-slate-100">
            {!isOutOfStock && (
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Quantity:</span>
                <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white shadow-xs">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1} className="p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30">
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-xs font-extrabold text-slate-800">{quantity}</span>
                  <button onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))} disabled={quantity >= product.stock_quantity} className="p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {quantity >= product.stock_quantity && (
                  <span className="text-[11px] text-amber-600 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Max stock
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || adding}
                className={`py-3.5 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                  isOutOfStock
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : added
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 animate-cart-pop'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs'
                }`}
              >
                {added ? <><Check className="w-4 h-4 text-emerald-600" /><span>Added!</span></> : <><ShoppingCart className="w-4 h-4 text-emerald-700" /><span>{adding ? 'Adding...' : 'Add to Cart'}</span></>}
              </button>

              <button
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`py-3.5 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 shadow-md active:scale-95 ${
                  isOutOfStock ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Instant Checkout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="mt-8 pt-6 border-t border-slate-100">
          <h4 className="text-sm font-extrabold text-slate-900 mb-3">
            Similar Products in {product.category_name || 'Category'}
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {related.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setProduct(item);
                  setActiveImage(item.image);
                  setViewMode('photos');
                }}
                className="group p-2.5 rounded-xl border border-slate-200 hover:border-emerald-300 transition-all cursor-pointer bg-white product-card-hover"
              >
                <img src={item.image} alt={item.name} className="w-full h-20 object-cover rounded-lg mb-2 group-hover:scale-105 transition-transform" />
                <p className="text-[11px] font-bold text-slate-900 truncate">{item.name}</p>
                <p className="text-xs font-extrabold text-emerald-700 mt-0.5">₹{item.final_price?.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
