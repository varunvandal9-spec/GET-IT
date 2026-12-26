import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../config/api';
import { formatDeliveryDate } from '../utils/deliveryPolicy';
import AddressEditorModal from '../components/customer/AddressEditorModal';
import {
  MapPin,
  CreditCard,
  Banknote,
  ShieldCheck,
  Truck,
  Lock,
  ArrowRight,
  AlertTriangle,
  Edit2,
  Plus,
  Tag,
  CheckCircle2,
  X
} from 'lucide-react';

export default function CheckoutPage({ onOrderPlaced, onBackToCart }) {
  const { user, address, providers, openAuthModal } = useAuth();
  const { cart, subtotal, discount, deliveryFee, refreshCart } = useCart();

  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' | 'online'
  const [specialNotes, setSpecialNotes] = useState('');
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Discount coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    if (!user) {
      openAuthModal('mobile_otp');
    }
  }, [user]);

  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const freeThreshold = providers.freeDeliveryThreshold ?? 1000;
  const baseFee = providers.deliveryFee ?? 50;
  const effectiveDeliveryFee = discountedSubtotal === 0 || discountedSubtotal >= freeThreshold ? 0 : baseFee;
  const finalTotal = Math.max(0, discountedSubtotal + effectiveDeliveryFee);

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await apiFetch('/coupons/validate', {
        method: 'POST',
        body: { code: couponInput.trim() }
      });
      if (res.success && res.coupon) {
        setAppliedCoupon(res.coupon);
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4">
        <Lock className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-xl font-extrabold text-slate-900">Sign In Required</h3>
        <p className="text-xs text-slate-500">Please verify your mobile number or email to continue to checkout.</p>
        <button
          onClick={() => openAuthModal('mobile_otp')}
          className="w-full py-3 bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4">
        <Truck className="w-10 h-10 text-slate-400 mx-auto" />
        <h3 className="text-xl font-extrabold text-slate-900">Your Basket is Empty</h3>
        <p className="text-xs text-slate-500">Add items to your cart before proceeding to checkout.</p>
        <button
          onClick={onBackToCart}
          className="px-6 py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl"
        >
          Return to Store
        </button>
      </div>
    );
  }

  const handleRazorpayCheckout = async () => {
    if (!window.Razorpay) {
      setError('Razorpay Checkout SDK could not be loaded. Check your internet connection and reload.');
      return;
    }

    const createRes = await apiFetch('/payments/razorpay/create-order', {
      method: 'POST',
      body: {
        address_id: address.id,
        special_notes: specialNotes,
        coupon_code: appliedCoupon?.code || null
      }
    });

    if (!createRes.success) {
      throw new Error(createRes.message || 'Unable to initiate Razorpay payment order.');
    }

    await new Promise((resolve, reject) => {
      const options = {
        key: createRes.keyId,
        amount: createRes.razorpayOrder.amount,
        currency: createRes.razorpayOrder.currency,
        name: 'GET IT',
        description: `Order ${createRes.order.order_number}`,
        order_id: createRes.razorpayOrder.id,
        prefill: {
          name: createRes.customer.name,
          email: createRes.customer.email,
          contact: createRes.customer.contact
        },
        theme: { color: '#16a34a' },
        handler: async (response) => {
          try {
            const verifyRes = await apiFetch('/payments/razorpay/verify', {
              method: 'POST',
              body: {
                order_id: createRes.order.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              }
            });
            if (verifyRes.success && verifyRes.order) {
              await refreshCart();
              if (onOrderPlaced) onOrderPlaced(verifyRes.order);
              resolve();
            } else {
              reject(new Error(verifyRes.message || 'Payment verification failed.'));
            }
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment cancelled before completion. Your order has not been confirmed.'));
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (failResp) => {
        try {
          await apiFetch('/payments/razorpay/failure', {
            method: 'POST',
            body: {
              razorpay_order_id: createRes.razorpayOrder.id,
              payment_id: failResp.error?.metadata?.payment_id,
              error_code: failResp.error?.code,
              error_description: failResp.error?.description
            }
          });
        } catch (e) {}
        reject(new Error(failResp.error?.description || 'Payment failed. Please try another method.'));
      });
      rzp.open();
    });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!address) {
      setError('Please add your delivery address before placing the order.');
      setAddressModalOpen(true);
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      if (paymentMethod === 'online') {
        await handleRazorpayCheckout();
      } else {
        const data = await apiFetch('/orders', {
          method: 'POST',
          body: {
            payment_method: 'cod',
            address_id: address.id,
            special_notes: specialNotes,
            coupon_code: appliedCoupon?.code || null
          }
        });
        if (data.success && data.order) {
          await refreshCart();
          if (onOrderPlaced) onOrderPlaced(data.order);
        } else {
          setError(data.message || 'Failed to place order.');
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-6 pb-20 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Express Checkout</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Review your delivery address, apply discount coupons, and pay securely</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Delivery Address */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-xs">1</div>
                <h3 className="font-extrabold text-slate-900 text-sm">Delivery Address</h3>
              </div>
              {address && (
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Change / Edit</span>
                </button>
              )}
            </div>

            {address ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900 text-sm">{user.name}</span>
                  <span className="font-mono text-slate-500 font-semibold">{user.phone || user.email}</span>
                </div>
                <p className="text-slate-700 leading-relaxed font-medium">
                  {address.house_number}, {address.street}, {address.area}
                </p>
                <p className="text-slate-600">
                  {address.city}, {address.state} - <strong>{address.postal_code}</strong> ({address.country})
                </p>
                {address.landmark && <p className="text-slate-500 text-[11px]">Landmark: <strong className="text-slate-700">{address.landmark}</strong></p>}
              </div>
            ) : (
              <div className="p-6 rounded-2xl border-2 border-dashed border-slate-300 text-center space-y-3">
                <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="font-bold text-slate-900 text-sm">No Saved Delivery Address</h4>
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-sm inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Delivery Address</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Payment Method */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-xs">2</div>
              <h3 className="font-extrabold text-slate-900 text-sm">Payment Method</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-3 ${
                  paymentMethod === 'cod' ? 'border-emerald-600 bg-emerald-50/50 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                      <Banknote className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-xs">Cash on Delivery</p>
                      <p className="text-[10px] text-slate-500">Pay at your doorstep</p>
                    </div>
                  </div>
                  <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="text-emerald-600 mt-1" />
                </div>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/60 px-2 py-0.5 rounded self-start">✓ Available</span>
              </label>

              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-3 ${
                  paymentMethod === 'online' ? 'border-emerald-600 bg-emerald-50/50 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-xs">Razorpay Online Pay</p>
                      <p className="text-[10px] text-slate-500">UPI, Cards, Netbanking</p>
                    </div>
                  </div>
                  <input type="radio" name="payment" value="online" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} className="text-emerald-600 mt-1" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded self-start ${
                  providers.razorpayConfigured ? 'text-indigo-800 bg-indigo-100/80' : 'text-amber-800 bg-amber-100/80'
                }`}>
                  {providers.razorpayConfigured ? '✓ Verified Razorpay Checkout' : 'Keys Required in .env'}
                </span>
              </label>
            </div>

            {paymentMethod === 'online' && !providers.razorpayConfigured && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Razorpay Not Configured:</strong> Add <code className="bg-amber-100 px-1 rounded">RAZORPAY_KEY_ID</code> and <code className="bg-amber-100 px-1 rounded">RAZORPAY_KEY_SECRET</code> (Test Mode keys) to your server <code className="bg-amber-100 px-1 rounded">.env</code>. Simulated payments are disabled.
              </div>
            )}

            {paymentMethod === 'online' && providers.razorpayConfigured && (
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 text-xs text-indigo-900 flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                <span>You will be redirected to Razorpay's secure checkout to complete payment via UPI, Card, or Netbanking. Your order is confirmed only after server-side signature verification.</span>
              </div>
            )}
          </div>

          {/* 3. Delivery Notes */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Special Delivery Instructions (Optional)</h4>
            <textarea
              rows={2}
              placeholder="e.g. Ring bell twice, call on arrival, leave with security desk..."
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Right: Order Summary + Discount Coupon */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm">Order Summary</h3>
              <p className="text-xs text-slate-500">{cart.items.length} unique item(s)</p>
            </div>

            <div className="space-y-3 max-h-56 overflow-y-auto pr-1 divide-y divide-slate-100">
              {cart.items.map((item) => (
                <div key={item.item_id} className="pt-2 first:pt-0 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Qty: {item.quantity} × ₹{item.final_price?.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  <span className="font-black text-slate-900 flex-shrink-0">₹{item.item_total?.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            {/* Discount Coupon Input */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                <span>Have a Discount Coupon?</span>
              </label>

              {appliedCoupon ? (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{appliedCoupon.code} (-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setAppliedCoupon(null); setCouponInput(''); }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ENTER CODE"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={couponLoading || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
              )}
              {couponError && <p className="text-[11px] text-rose-600 font-semibold">{couponError}</p>}
            </div>

            {/* Totals Breakdown */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-bold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>MRP Savings Included:</span>
                  <span>₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Coupon ({appliedCoupon.code}):</span>
                  <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee:</span>
                <span>{effectiveDeliveryFee === 0 ? <strong className="text-emerald-700">FREE</strong> : `₹${effectiveDeliveryFee}`}</span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-200">
                <span>Total Payable:</span>
                <span className="text-emerald-700 text-xl">₹{finalTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] text-emerald-900 flex items-center gap-2 mt-2">
                <Truck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Estimated Delivery by <strong>{formatDeliveryDate(null, 7)}</strong> (within 7 days of confirmation)</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !address || (paymentMethod === 'online' && !providers.razorpayConfigured)}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-2xl transition-all shadow-xl shadow-emerald-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>
                {submitting
                  ? (paymentMethod === 'online' ? 'Opening Razorpay...' : 'Placing Order...')
                  : (paymentMethod === 'online' ? `Pay ₹${finalTotal.toLocaleString('en-IN')} with Razorpay` : 'Place Order (Cash on Delivery)')}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              All totals and discounts are verified server-side. Stock is reserved atomically.
            </p>
          </div>
        </div>
      </form>

      <AddressEditorModal isOpen={addressModalOpen} onClose={() => setAddressModalOpen(false)} />
    </div>
  );
}
