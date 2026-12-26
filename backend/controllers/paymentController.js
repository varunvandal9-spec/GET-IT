const db = require('../config/db');
const { getProviderStatus } = require('../config/env');
const { evaluateCoupon } = require('./couponController');
const { notifyRole, notifyUser, emitOrderEvent } = require('../services/socketService');
const {
  createRazorpayOrder,
  fetchRazorpayPayment,
  verifyPaymentSignature,
  verifyWebhookSignature
} = require('../services/razorpayService');

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `GET-${y}${m}${d}-${rand}`;
}

function finalizeVerifiedPaidOrder(orderId, { paymentId, signature, method, rawPayload, actorRole = 'system' }) {
  const result = db.transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      const err = new Error('Order not found.');
      err.status = 404;
      throw err;
    }

    // Idempotency guard: if already marked completed, do NOT double-decrement stock or re-notify
    if (order.payment_status === 'completed') {
      return { alreadyProcessed: true, order };
    }

    // Verify & decrement stock atomically
    const items = db.prepare('SELECT product_id, product_name, quantity FROM order_items WHERE order_id = ?').all(order.id);
    for (const item of items) {
      const p = db.prepare('SELECT stock_quantity FROM products WHERE id = ?').get(item.product_id);
      if (!p || p.stock_quantity < item.quantity) {
        const err = new Error(`Insufficient stock for "${item.product_name}". Contact support for a refund referencing payment ${paymentId}.`);
        err.status = 409;
        throw err;
      }
      db.prepare('UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(item.quantity, item.product_id);
    }

    // Record coupon redemption if applicable
    if (order.coupon_code && order.coupon_discount > 0) {
      const coupon = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = ?').get(order.coupon_code.toUpperCase());
      if (coupon) {
        const alreadyRedeemed = db.prepare('SELECT id FROM coupon_redemptions WHERE order_id = ?').get(order.id);
        if (!alreadyRedeemed) {
          db.prepare(`
            INSERT INTO coupon_redemptions (coupon_id, user_id, order_id, discount_applied)
            VALUES (?, ?, ?, ?)
          `).run(coupon.id, order.customer_id, order.id, order.coupon_discount);
          db.prepare('UPDATE coupons SET used_count = used_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(coupon.id);
        }
      }
    }

    // Update order status ONLY after verified payment; set 7-day estimated delivery from confirmation date
    const estimatedDeliveryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      UPDATE orders SET
        payment_status = 'completed',
        razorpay_payment_id = ?,
        order_status = 'Order Confirmed',
        estimated_delivery_date = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(paymentId, estimatedDeliveryDate, order.id);

    // Update payment audit record
    db.prepare(`
      UPDATE payments SET
        provider_payment_id = ?,
        provider_signature = COALESCE(?, provider_signature),
        method = COALESCE(?, method),
        status = 'captured',
        raw_payload = COALESCE(?, raw_payload),
        updated_at = CURRENT_TIMESTAMP
      WHERE order_id = ? AND provider = 'razorpay'
    `).run(paymentId, signature || null, method || null, rawPayload ? JSON.stringify(rawPayload) : null, order.id);

    // Clear customer cart
    const cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(order.customer_id);
    if (cart) {
      db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
    }

    // Tracking event
    db.prepare(`
      INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
      VALUES (?, 'Order Confirmed', 'Payment Verified & Order Confirmed', ?, ?, ?)
    `).run(order.id, `Online payment (${paymentId}) verified via Razorpay.`, order.customer_id, actorRole);

    // Customer notification
    db.prepare(`
      INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
      VALUES (?, 'customer', ?, 'Payment Confirmed', ?, 'order_placed', 0)
    `).run(
      order.customer_id,
      order.id,
      `Payment of ₹${order.total_amount.toLocaleString('en-IN')} verified for order ${order.order_number}. Your order is confirmed!`
    );

    // Manager notifications
    const managers = db.prepare("SELECT id FROM users WHERE role = 'manager' AND status = 'active'").all();
    for (const m of managers) {
      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'manager', ?, 'Paid Order Received', ?, 'order_placed', 0)
      `).run(
        m.id,
        order.id,
        `New PAID order ${order.order_number} from ${order.shipping_name} (₹${order.total_amount.toLocaleString('en-IN')}, Ref: ${paymentId}).`
      );
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    return { alreadyProcessed: false, order: updated };
  })();

  if (!result.alreadyProcessed) {
    emitOrderEvent('order:created', result.order);
    notifyRole('manager', {
      title: 'Paid Order Confirmed',
      message: `Order ${result.order.order_number} paid (₹${result.order.total_amount.toLocaleString('en-IN')}).`,
      order_id: result.order.id,
      type: 'order_placed',
      created_at: new Date().toISOString()
    });
    notifyUser(result.order.customer_id, {
      title: 'Payment Verified!',
      message: `Your order ${result.order.order_number} is confirmed.`,
      order_id: result.order.id,
      type: 'order_status',
      created_at: new Date().toISOString()
    });
  }

  return result;
}

// 1. Create Pending Order + Real Razorpay Order (Never marks paid!)
exports.createRazorpayOrderHandler = async (req, res, next) => {
  try {
    const customer = req.user;
    const { address_id, special_notes = '', coupon_code } = req.body;
    const status = getProviderStatus();

    const cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(customer.id);
    if (!cart) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    const cartItems = db.prepare(`
      SELECT ci.product_id, ci.quantity, p.name, p.brand, p.image, p.discount, p.final_price, p.stock_quantity, p.status
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ?
    `).all(cart.id);

    if (!cartItems.length) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    for (const item of cartItems) {
      if (item.status !== 'active') {
        return res.status(400).json({ success: false, message: `"${item.name}" is no longer available.` });
      }
      if (item.stock_quantity < item.quantity) {
        return res.status(400).json({ success: false, message: `Only ${item.stock_quantity} unit(s) of "${item.name}" are available.` });
      }
    }

    const shippingAddress = address_id
      ? db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(address_id, customer.id)
      : db.prepare('SELECT * FROM addresses WHERE user_id = ? AND is_default = 1').get(customer.id);

    if (!shippingAddress) {
      return res.status(400).json({ success: false, message: 'Please select or add a delivery address before paying.' });
    }

    // Authoritative server-side pricing
    let subtotal = 0;
    let productDiscount = 0;
    for (const item of cartItems) {
      subtotal += item.final_price * item.quantity;
      productDiscount += (item.discount || 0) * item.quantity;
    }

    let appliedCouponCode = null;
    let couponDiscount = 0;
    if (coupon_code && String(coupon_code).trim()) {
      const c = evaluateCoupon(coupon_code, subtotal, customer.id);
      if (!c.valid) {
        return res.status(400).json({ success: false, message: c.message });
      }
      appliedCouponCode = c.code;
      couponDiscount = c.discountAmount;
    }

    const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
    const deliveryFee = discountedSubtotal >= status.freeDeliveryThreshold ? 0 : status.deliveryFee;
    const totalAmount = Math.max(1, discountedSubtotal + deliveryFee);
    const orderNumber = generateOrderNumber();

    // Call real Razorpay API FIRST (fails cleanly with 503 if keys missing — zero simulation)
    const { order: rzpOrder, keyId, amountPaise } = await createRazorpayOrder({
      amountRupees: totalAmount,
      receipt: orderNumber,
      notes: {
        order_number: orderNumber,
        customer_id: String(customer.id)
      }
    });

    // Save pending awaiting_payment order & payment record
    const newOrderId = db.transaction(() => {
      const orderRes = db.prepare(`
        INSERT INTO orders (
          order_number, customer_id, address_id,
          shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_postal_code, shipping_landmark, delivery_instructions,
          subtotal, discount, coupon_code, coupon_discount, delivery_fee, total_amount,
          payment_method, payment_status, razorpay_order_id, order_status, special_notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'online', 'awaiting_payment', ?, 'Order Placed', ?)
      `).run(
        orderNumber,
        customer.id,
        shippingAddress.id,
        customer.name,
        customer.phone || '',
        `${shippingAddress.house_number}, ${shippingAddress.street || ''} ${shippingAddress.area || ''}`.trim(),
        shippingAddress.city,
        shippingAddress.state || '',
        shippingAddress.postal_code,
        shippingAddress.landmark || '',
        shippingAddress.delivery_instructions || special_notes || '',
        subtotal,
        productDiscount,
        appliedCouponCode,
        couponDiscount,
        deliveryFee,
        totalAmount,
        rzpOrder.id,
        special_notes || ''
      );

      const orderId = orderRes.lastInsertRowid;

      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, product_image, brand, price, quantity, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const item of cartItems) {
        insertItem.run(orderId, item.product_id, item.name, item.image, item.brand, item.final_price, item.quantity, item.final_price * item.quantity);
      }

      db.prepare(`
        INSERT INTO payments (order_id, user_id, provider, provider_order_id, amount, amount_paise, currency, status)
        VALUES (?, ?, 'razorpay', ?, ?, ?, 'INR', 'created')
      `).run(orderId, customer.id, rzpOrder.id, totalAmount, amountPaise);

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, 'Order Placed', 'Awaiting Online Payment', 'Razorpay payment order created. Awaiting verified payment completion.', ?, 'customer')
      `).run(orderId, customer.id);

      return orderId;
    })();

    return res.status(201).json({
      success: true,
      keyId,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: amountPaise,
        currency: 'INR'
      },
      order: {
        id: newOrderId,
        order_number: orderNumber,
        total_amount: totalAmount
      },
      customer: {
        name: customer.name,
        email: customer.email || '',
        contact: customer.phone || ''
      }
    });
  } catch (error) {
    next(error);
  }
};

// 2. Verify Razorpay Payment Signature on Server (Prevents Tampering & Duplicates)
exports.verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Incomplete Razorpay payment verification payload.' });
    }

    const order = db.prepare(`
      SELECT * FROM orders WHERE (id = ? OR razorpay_order_id = ?) AND customer_id = ?
    `).get(order_id || -1, razorpay_order_id, req.user.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Matching order not found for this account.' });
    }

    if (order.razorpay_order_id !== razorpay_order_id) {
      return res.status(400).json({ success: false, message: 'Razorpay order ID mismatch.' });
    }

    // Cryptographic HMAC-SHA256 verification
    const signatureOk = verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    if (!signatureOk) {
      db.prepare(`
        UPDATE payments SET status = 'failed', failure_code = 'SIGNATURE_MISMATCH', failure_description = 'Signature verification failed', updated_at = CURRENT_TIMESTAMP
        WHERE provider_order_id = ?
      `).run(razorpay_order_id);
      db.prepare(`UPDATE orders SET payment_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(order.id);
      return res.status(400).json({ success: false, message: 'Payment signature verification failed. Order was NOT confirmed.' });
    }

    // Optional live double-check with Razorpay API
    const paymentInfo = await fetchRazorpayPayment(razorpay_payment_id);
    if (paymentInfo && paymentInfo.status === 'failed') {
      return res.status(400).json({ success: false, message: 'Payment was declined by Razorpay.' });
    }

    const { alreadyProcessed, order: updatedOrder } = finalizeVerifiedPaidOrder(order.id, {
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      method: paymentInfo?.method || null,
      rawPayload: paymentInfo || null,
      actorRole: 'customer'
    });

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

    return res.json({
      success: true,
      alreadyProcessed,
      message: alreadyProcessed
        ? 'Payment was already verified.'
        : `Payment verified! Order ${updatedOrder.order_number} is confirmed.`,
      order: { ...updatedOrder, items }
    });
  } catch (error) {
    next(error);
  }
};

// 3. Record Failed Payment Safely (Never Marks Order Paid)
exports.recordPaymentFailure = (req, res, next) => {
  try {
    const { razorpay_order_id, error_code, error_description, payment_id } = req.body;
    if (!razorpay_order_id) {
      return res.status(400).json({ success: false, message: 'razorpay_order_id is required.' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE razorpay_order_id = ? AND customer_id = ?').get(razorpay_order_id, req.user.id);
    if (!order || order.payment_status === 'completed') {
      return res.json({ success: true });
    }

    db.transaction(() => {
      db.prepare(`
        UPDATE orders SET payment_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(order.id);

      db.prepare(`
        UPDATE payments SET
          provider_payment_id = COALESCE(?, provider_payment_id),
          status = 'failed',
          failure_code = ?,
          failure_description = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE provider_order_id = ?
      `).run(payment_id || null, error_code || 'PAYMENT_FAILED', error_description || 'Payment failed or cancelled.', razorpay_order_id);

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, 'Payment Failed', 'Online Payment Failed', ?, ?, 'customer')
      `).run(order.id, error_description || 'Payment was not completed.', req.user.id);
    })();

    return res.json({ success: true, message: 'Payment failure recorded.' });
  } catch (error) {
    next(error);
  }
};

// 4. Verified Razorpay Webhook Handler (payment.captured / payment.failed)
exports.handleWebhook = (req, res, next) => {
  try {
    const sig = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody;
    if (!verifyWebhookSignature(rawBody, sig)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    const paymentEntity = event?.payload?.payment?.entity;
    if (!paymentEntity || !paymentEntity.order_id) {
      return res.json({ success: true, ignored: true });
    }

    const order = db.prepare('SELECT id FROM orders WHERE razorpay_order_id = ?').get(paymentEntity.order_id);
    if (!order) {
      return res.json({ success: true, ignored: true });
    }

    if (event.event === 'payment.captured') {
      finalizeVerifiedPaidOrder(order.id, {
        paymentId: paymentEntity.id,
        method: paymentEntity.method,
        rawPayload: event,
        actorRole: 'webhook'
      });
    } else if (event.event === 'payment.failed') {
      db.prepare("UPDATE orders SET payment_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND payment_status != 'completed'").run(order.id);
      db.prepare(`
        UPDATE payments SET
          provider_payment_id = COALESCE(?, provider_payment_id),
          status = 'failed',
          failure_code = ?,
          failure_description = ?,
          raw_payload = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE provider_order_id = ? AND status != 'captured'
      `).run(
        paymentEntity.id,
        paymentEntity.error_code || 'PAYMENT_FAILED',
        paymentEntity.error_description || 'Payment failed',
        JSON.stringify(event),
        paymentEntity.order_id
      );
    }

    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
