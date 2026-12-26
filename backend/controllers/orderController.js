const db = require('../config/db');
const { getProviderStatus } = require('../config/env');
const { evaluateCoupon } = require('./couponController');
const { notifyRole, notifyUser, emitOrderEvent } = require('../services/socketService');

// Helper to generate Unique Order ID: GET-YYYYMMDD-XXXXX
function generateOrderNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `GET-${year}${month}${day}-${randomNum}`;
}

// 1. Create New Order (Checkout)
exports.createOrder = (req, res, next) => {
  try {
    const customer = req.user;
    const {
      payment_method = 'cod',
      address_id,
      custom_address,
      special_notes,
      coupon_code
    } = req.body;

    // Never allow unverified online payments via the COD endpoint
    if (payment_method === 'online') {
      return res.status(400).json({
        success: false,
        code: 'USE_RAZORPAY_CHECKOUT',
        message: 'Online payments must be created and cryptographically verified through Razorpay (/api/payments/razorpay/create-order).'
      });
    }
    if (payment_method !== 'cod') {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method.'
      });
    }

    // Fetch user's cart items
    const cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(customer.id);
    if (!cart) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty.'
      });
    }

    const cartItems = db.prepare(`
      SELECT 
        ci.id as cart_item_id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.brand,
        p.image,
        p.price,
        p.discount,
        p.final_price,
        p.stock_quantity,
        p.status
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ?
    `).all(cart.id);

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Please add products before placing an order.'
      });
    }

    // Resolve Delivery Address
    let shippingAddress = null;
    if (custom_address && custom_address.house_number && custom_address.city) {
      shippingAddress = {
        house_number: custom_address.house_number,
        street: custom_address.street || '',
        area: custom_address.area || '',
        city: custom_address.city,
        state: custom_address.state || '',
        postal_code: custom_address.postal_code,
        landmark: custom_address.landmark || '',
        delivery_instructions: custom_address.delivery_instructions || ''
      };
    } else if (address_id) {
      shippingAddress = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(address_id, customer.id);
    } else {
      shippingAddress = db.prepare('SELECT * FROM addresses WHERE user_id = ? AND is_default = 1').get(customer.id);
    }

    if (!shippingAddress) {
      return res.status(400).json({
        success: false,
        message: 'Delivery address is required. Please provide your complete shipping address.'
      });
    }

    // Validate Stock Availability for each product
    for (const item of cartItems) {
      if (item.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: `Item "${item.name}" is no longer available.`
        });
      }
      if (item.stock_quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Product "${item.name}" only has ${item.stock_quantity} units available, but you requested ${item.quantity}.`
        });
      }
    }

    // Calculate totals on backend to prevent client-side tampering
    const envCfg = getProviderStatus();
    let subtotal = 0;
    let totalDiscount = 0;
    cartItems.forEach(item => {
      subtotal += item.final_price * item.quantity;
      totalDiscount += (item.discount || 0) * item.quantity;
    });

    let appliedCouponCode = null;
    let couponDiscount = 0;
    let appliedCouponId = null;
    if (coupon_code && String(coupon_code).trim()) {
      const c = evaluateCoupon(coupon_code, subtotal, customer.id);
      if (!c.valid) {
        return res.status(400).json({ success: false, message: c.message });
      }
      appliedCouponCode = c.code;
      couponDiscount = c.discountAmount;
      appliedCouponId = c.coupon.id;
    }

    const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
    const deliveryFee = discountedSubtotal >= envCfg.freeDeliveryThreshold ? 0 : envCfg.deliveryFee;
    const totalAmount = Math.max(0, discountedSubtotal + deliveryFee);
    const orderNumber = generateOrderNumber();
    const paymentStatus = 'pending';

    const estimatedDeliveryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Execute atomic transaction for order creation, stock reduction, and cart cleanup
    const placeOrderTx = db.transaction(() => {
      const orderInsert = db.prepare(`
        INSERT INTO orders (
          order_number, customer_id, delivery_worker_id, address_id,
          shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_postal_code, shipping_landmark, delivery_instructions,
          subtotal, discount, coupon_code, coupon_discount, delivery_fee, total_amount, payment_method, payment_status, order_status, special_notes, estimated_delivery_date
        ) VALUES (
          ?, ?, NULL, ?,
          ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, 'Order Placed', ?, ?
        )
      `).run(
        orderNumber,
        customer.id,
        shippingAddress.id || null,
        customer.name,
        customer.phone || '',
        `${shippingAddress.house_number}, ${shippingAddress.street || ''} ${shippingAddress.area || ''}`.trim(),
        shippingAddress.city,
        shippingAddress.state || '',
        shippingAddress.postal_code,
        shippingAddress.landmark || '',
        shippingAddress.delivery_instructions || special_notes || '',
        subtotal,
        totalDiscount,
        appliedCouponCode,
        couponDiscount,
        deliveryFee,
        totalAmount,
        payment_method,
        paymentStatus,
        special_notes || '',
        estimatedDeliveryDate
      );

      const orderId = orderInsert.lastInsertRowid;

      if (appliedCouponId) {
        db.prepare(`
          INSERT INTO coupon_redemptions (coupon_id, user_id, order_id, discount_applied)
          VALUES (?, ?, ?, ?)
        `).run(appliedCouponId, customer.id, orderId, couponDiscount);
        db.prepare('UPDATE coupons SET used_count = used_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(appliedCouponId);
      }

      db.prepare(`
        INSERT INTO payments (order_id, user_id, provider, amount, amount_paise, currency, method, status)
        VALUES (?, ?, 'cod', ?, ?, 'INR', 'cod', 'created')
      `).run(orderId, customer.id, totalAmount, Math.round(totalAmount * 100));

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, 'Order Placed', 'Order Placed (Cash on Delivery)', ?, ?, 'customer')
      `).run(orderId, `Order ${orderNumber} placed with Cash on Delivery for ₹${totalAmount.toLocaleString('en-IN')}.`, customer.id);

      // Insert Order Items and decrement stock
      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, product_image, brand, price, quantity, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const decrementStock = db.prepare(`
        UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `);

      for (const item of cartItems) {
        insertOrderItem.run(
          orderId,
          item.product_id,
          item.name,
          item.image,
          item.brand,
          item.final_price,
          item.quantity,
          item.final_price * item.quantity
        );
        decrementStock.run(item.quantity, item.product_id);
      }

      // Empty customer cart
      db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);

      // Notification for Customer
      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'customer', ?, 'Order Placed Successfully', ?, 'order_placed', 0)
      `).run(
        customer.id,
        orderId,
        `Your order ${orderNumber} has been successfully placed for ₹${totalAmount.toLocaleString('en-IN')}. We are preparing it for dispatch.`
      );

      // Notification for Company Managers
      const managers = db.prepare(`SELECT id FROM users WHERE role = 'manager'`).all();
      const insertManagerNotif = db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'manager', ?, 'New Order Received', ?, 'order_placed', 0)
      `);

      for (const m of managers) {
        insertManagerNotif.run(
          m.id,
          orderId,
          `New order ${orderNumber} received from ${customer.name} for ₹${totalAmount.toLocaleString('en-IN')}.`
        );
      }

      return orderId;
    });

    const newOrderId = placeOrderTx();

    const createdOrder = db.prepare(`
      SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      WHERE o.id = ?
    `).get(newOrderId);

    createdOrder.items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(newOrderId);

    // Emit Real-time Socket Event to Manager and Customer
    emitOrderEvent('order:created', createdOrder);
    notifyRole('manager', {
      title: 'New Order Received',
      message: `Order ${orderNumber} received from ${customer.name} (₹${totalAmount.toLocaleString('en-IN')}).`,
      order_id: newOrderId,
      type: 'order_placed',
      created_at: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      message: `Order ${orderNumber} placed successfully!`,
      order: createdOrder
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get Orders (Role-Aware)
exports.getOrders = (req, res, next) => {
  try {
    const user = req.user;
    const { status, search, limit = 50, page = 1 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (pageNum - 1) * limitNum;

    let whereClauses = [];
    let params = [];

    if (user.role === 'customer') {
      whereClauses.push('o.customer_id = ?');
      params.push(user.id);
    } else if (user.role === 'delivery_worker') {
      whereClauses.push('o.delivery_worker_id = ?');
      params.push(user.id);
    }

    if (status && status !== 'all') {
      whereClauses.push('o.order_status = ?');
      params.push(status);
    }

    if (search && search.trim()) {
      const s = `%${search.trim()}%`;
      whereClauses.push('(o.order_number LIKE ? OR o.shipping_name LIKE ? OR o.shipping_phone LIKE ?)');
      params.push(s, s, s);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) as total FROM orders o ${whereSql}`;
    const totalCount = db.prepare(countSql).get(...params).total;

    const ordersSql = `
      SELECT 
        o.*,
        u.name as customer_name,
        u.email as customer_email,
        u.phone as customer_phone,
        w.name as worker_name,
        w.phone as worker_phone,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count,
        (SELECT GROUP_CONCAT(product_name, ', ') FROM order_items WHERE order_id = o.id) as items_summary
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      LEFT JOIN users w ON o.delivery_worker_id = w.id
      ${whereSql}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ? OFFSET ?
    `;

    const orders = db.prepare(ordersSql).all(...params, limitNum, offset);

    return res.json({
      success: true,
      orders,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

// 3. Get Single Order Details with Timeline & Delivery Assignment
exports.getOrderById = (req, res, next) => {
  try {
    const user = req.user;
    const { id } = req.params;

    const order = db.prepare(`
      SELECT 
        o.*,
        u.name as customer_name,
        u.email as customer_email,
        u.phone as customer_phone,
        w.name as worker_name,
        w.phone as worker_phone,
        w.email as worker_email
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      LEFT JOIN users w ON o.delivery_worker_id = w.id
      WHERE o.id = ? OR o.order_number = ?
    `).get(id, id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    // Role-based access security
    if (user.role === 'customer' && order.customer_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this order.'
      });
    }

    if (user.role === 'delivery_worker' && order.delivery_worker_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view deliveries not assigned to you.'
      });
    }

    const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
    const deliveryAssignment = db.prepare(`
      SELECT da.*, u.name as assigned_by_name 
      FROM delivery_assignments da
      LEFT JOIN users u ON da.assigned_by = u.id
      WHERE da.order_id = ?
    `).get(order.id);
    const trackingEvents = db.prepare(`
      SELECT id, status, title, description, actor_role, created_at
      FROM tracking_events
      WHERE order_id = ?
      ORDER BY id ASC
    `).all(order.id);
    const payment = db.prepare(`
      SELECT provider, provider_order_id, provider_payment_id, method, status, amount, currency, failure_code, failure_description, updated_at
      FROM payments
      WHERE order_id = ?
      ORDER BY id DESC LIMIT 1
    `).get(order.id) || null;

    return res.json({
      success: true,
      order: {
        ...order,
        items,
        deliveryAssignment,
        trackingEvents,
        payment
      }
    });
  } catch (error) {
    next(error);
  }
};

// 4. Cancel Order (Customer or Manager)
exports.cancelOrder = (req, res, next) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const { reason } = req.body;

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    if (user.role === 'customer' && order.customer_id !== user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own orders.'
      });
    }

    // Can only cancel if order is in initial stages
    const cancellableStatuses = ['Order Placed', 'Order Confirmed'];
    if (!cancellableStatuses.includes(order.order_status) && user.role !== 'manager') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order at stage "${order.order_status}". It has already been assigned or dispatched.`
      });
    }

    // Cancel transaction: restore stock and update status
    const cancelTx = db.transaction(() => {
      db.prepare(`
        UPDATE orders 
        SET order_status = 'Cancelled', updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).run(id);

      // Restore stock only if stock was deducted (i.e., COD or paid online order)
      if (order.payment_method === 'cod' || order.payment_status === 'completed') {
        const items = db.prepare(`SELECT product_id, quantity FROM order_items WHERE order_id = ?`).all(id);
        const restoreStock = db.prepare(`UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?`);
        for (const item of items) {
          restoreStock.run(item.quantity, item.product_id);
        }
      }

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, 'Cancelled', 'Order Cancelled', ?, ?, ?)
      `).run(id, `Cancelled by ${user.role}.${reason ? ` Reason: ${reason}` : ''}`, user.id, user.role);

      // Customer notification
      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'customer', ?, 'Order Cancelled', ?, 'order_status', 0)
      `).run(
        order.customer_id,
        id,
        `Your order ${order.order_number} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`
      );

      // Manager notification
      const managers = db.prepare(`SELECT id FROM users WHERE role = 'manager'`).all();
      for (const m of managers) {
        db.prepare(`
          INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
          VALUES (?, 'manager', ?, 'Order Cancelled', ?, 'order_status', 0)
        `).run(
          m.id,
          id,
          `Order ${order.order_number} was cancelled by ${user.role === 'manager' ? 'Manager' : 'Customer'}.`
        );
      }
    });

    cancelTx();

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    emitOrderEvent('order:status_updated', updatedOrder);

    return res.json({
      success: true,
      message: `Order ${order.order_number} has been cancelled.`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};

// 5. Manager Status Override
exports.updateOrderStatus = (req, res, next) => {
  try {
    const { id } = req.params;
    const { order_status, notes } = req.body;

    const allowed = [
      'Order Placed',
      'Order Confirmed',
      'Assigned to Delivery Worker',
      'Picked Up',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Failed Delivery'
    ];

    if (!allowed.includes(order_status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status specified.'
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    db.prepare(`
      UPDATE orders 
      SET order_status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(order_status, id);

    db.prepare(`
      INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
      VALUES (?, ?, ?, ?, ?, 'manager')
    `).run(id, order_status, `Order Status: ${order_status}`, notes || `Status updated by administrator to "${order_status}".`, req.user.id);

    // Notify Customer
    db.prepare(`
      INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
      VALUES (?, 'customer', ?, 'Order Status Updated', ?, 'order_status', 0)
    `).run(
      order.customer_id,
      id,
      `Your order ${order.order_number} status is now "${order_status}".`
    );

    notifyUser(order.customer_id, {
      title: 'Order Status Updated',
      message: `Your order ${order.order_number} is now "${order_status}".`,
      order_id: id,
      type: 'order_status',
      created_at: new Date().toISOString()
    });

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    emitOrderEvent('order:status_updated', updated);

    return res.json({
      success: true,
      message: `Order status updated to "${order_status}".`,
      order: updated
    });
  } catch (error) {
    next(error);
  }
};
