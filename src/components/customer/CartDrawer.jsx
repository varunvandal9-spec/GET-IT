import React from 'react';
import { useCart } from '../../context/CartContext';
import { ShoppingBag, X, Trash2, Plus, Minus, ArrowRight, Truck, Sparkles, AlertCircle } from 'lucide-react';

export default function CartDrawer({ onProceedToCheckout, onBrowseCatalog }) {
  const {
    cart,
    itemCount,
    subtotal,
    discount,
    deliveryFee,
    total,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart
  } = useCart();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col animate-slide-right">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Shopping Cart</h3>
                <p className="text-xs text-slate-500">{itemCount} items in basket</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {cart.items?.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2 py-1 rounded hover:bg-rose-50 transition-colors"
                >
                  Clear All
                </button>
              )}
              <button
                onClick={closeCart}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
            {!cart.items || cart.items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Your Cart is Empty</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    Explore our 1,300+ catalog items with express delivery and amazing discounts.
                  </p>
                </div>
                <button
                  onClick={() => {
                    closeCart();
                    if (onBrowseCatalog) onBrowseCatalog();
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  Explore Products Now
                </button>
              </div>
            ) : (
              cart.items.map((item) => {
                const isMaxStock = item.quantity >= item.stock_quantity;

                return (
                  <div key={item.item_id} className="py-4 flex gap-3.5 group">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-100 flex-shrink-0"
                    />

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            {item.brand}
                          </span>
                          <button
                            onClick={() => removeItem(item.item_id)}
                            className="text-slate-300 hover:text-rose-600 transition-colors p-0.5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h5 className="font-bold text-slate-900 text-xs line-clamp-1 group-hover:text-emerald-700">
                          {item.name}
                        </h5>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        {/* Price */}
                        <div>
                          <span className="text-sm font-black text-slate-900">
                            ₹{item.final_price?.toLocaleString('en-IN')}
                          </span>
                          {item.discount > 0 && (
                            <span className="ml-1 text-[10px] text-slate-400 line-through">
                              ₹{item.original_price?.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Quantity Stepper */}
                        <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50">
                          <button
                            onClick={() => updateQuantity(item.item_id, item.quantity - 1)}
                            className="p-1 text-slate-600 hover:bg-slate-200 rounded-l-lg transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.item_id, item.quantity + 1)}
                            disabled={isMaxStock}
                            className="p-1 text-slate-600 hover:bg-slate-200 rounded-r-lg transition-colors disabled:opacity-30"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {isMaxStock && (
                        <p className="text-[10px] text-amber-600 font-semibold mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Max available units reached ({item.stock_quantity})
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout Breakdown */}
          {cart.items && cart.items.length > 0 && (
            <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-4">
              {/* Free delivery tracker */}
              {subtotal < 1000 ? (
                <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>
                    Add <strong>₹{(1000 - subtotal).toLocaleString('en-IN')}</strong> more for FREE Express Delivery!
                  </span>
                </div>
              ) : (
                <div className="bg-emerald-100 border border-emerald-300 p-2 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>You have unlocked FREE Express Delivery!</span>
                </div>
              )}

              {/* Cost Table */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Promotional Savings:</span>
                    <span>-₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charge:</span>
                  <span>{deliveryFee === 0 ? <strong className="text-emerald-700">FREE</strong> : `₹${deliveryFee}`}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Amount:</span>
                  <span className="text-emerald-700 text-base">₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Checkout CTA */}
              <button
                onClick={() => {
                  closeCart();
                  if (onProceedToCheckout) onProceedToCheckout();
                }}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 active:scale-98"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
