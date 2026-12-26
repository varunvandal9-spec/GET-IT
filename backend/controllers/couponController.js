const db = require('../config/db');

function evaluateCoupon(code, subtotal, userId) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return { valid: false, message: 'Coupon code is required.' };

  const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
  if (!coupon || coupon.status !== 'active') {
    return { valid: false, message: 'Invalid or inactive coupon code.' };
  }

  const now = Date.now();
  if (coupon.valid_from && new Date(coupon.valid_from).getTime() > now) {
    return { valid: false, message: 'This coupon is not active yet.' };
  }
  if (coupon.valid_until && new Date(coupon.valid_until).getTime() < now) {
    return { valid: false, message: 'This coupon has expired.' };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, message: 'This coupon has reached its maximum usage limit.' };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      message: `Minimum order value of ₹${Number(coupon.min_order_amount).toLocaleString('en-IN')} required for coupon ${coupon.code}.`
    };
  }

  if (userId && coupon.per_user_limit !== null) {
    const usedByUser = db.prepare(
      'SELECT COUNT(*) as cnt FROM coupon_redemptions WHERE coupon_id = ? AND user_id = ?'
    ).get(coupon.id, userId).cnt;
    if (usedByUser >= coupon.per_user_limit) {
      return { valid: false, message: `You have already used coupon ${coupon.code}.` };
    }
  }

  let discountAmount = 0;
  if (coupon.discount_type === 'percent') {
    discountAmount = Math.round((subtotal * coupon.discount_value) / 100);
    if (coupon.max_discount_amount !== null && discountAmount > coupon.max_discount_amount) {
      discountAmount = coupon.max_discount_amount;
    }
  } else {
    discountAmount = coupon.discount_value;
  }

  discountAmount = Math.min(subtotal, Math.max(0, Math.round(discountAmount)));

  return {
    valid: true,
    coupon,
    discountAmount,
    code: coupon.code,
    message: `Coupon ${coupon.code} applied! You save ₹${discountAmount.toLocaleString('en-IN')}.`
  };
}

// Customer: Validate coupon against real DB cart subtotal
exports.validateCoupon = (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.user.id);
    if (!cart) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    const row = db.prepare(`
      SELECT COALESCE(SUM(ci.quantity * p.final_price), 0) as subtotal
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ? AND p.status = 'active'
    `).get(cart.id);

    if (!row || row.subtotal <= 0) {
      return res.status(400).json({ success: false, message: 'Add items to your cart before applying a coupon.' });
    }

    const result = evaluateCoupon(code, row.subtotal, req.user.id);
    if (!result.valid) {
      return res.status(400).json({ success: false, message: result.message });
    }

    return res.json({
      success: true,
      message: result.message,
      coupon: {
        id: result.coupon.id,
        code: result.coupon.code,
        description: result.coupon.description,
        discount_type: result.coupon.discount_type,
        discount_value: result.coupon.discount_value,
        discountAmount: result.discountAmount
      }
    });
  } catch (error) {
    next(error);
  }
};

// Admin: List all coupons
exports.listCoupons = (req, res, next) => {
  try {
    const coupons = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC, id DESC').all();
    return res.json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
};

// Admin: Create coupon
exports.createCoupon = (req, res, next) => {
  try {
    const {
      code,
      description = '',
      discount_type,
      discount_value,
      min_order_amount = 0,
      max_discount_amount = null,
      usage_limit = null,
      per_user_limit = 1,
      valid_from = null,
      valid_until = null
    } = req.body;

    const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode || cleanCode.length < 3) {
      return res.status(400).json({ success: false, message: 'Coupon code must be at least 3 alphanumeric characters.' });
    }
    if (!['percent', 'flat'].includes(discount_type)) {
      return res.status(400).json({ success: false, message: 'Discount type must be "percent" or "flat".' });
    }
    const val = Number(discount_value);
    if (!Number.isFinite(val) || val <= 0) {
      return res.status(400).json({ success: false, message: 'Discount value must be greater than 0.' });
    }
    if (discount_type === 'percent' && val > 90) {
      return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 90%.' });
    }

    const exists = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
    if (exists) {
      return res.status(409).json({ success: false, message: `Coupon code "${cleanCode}" already exists.` });
    }

    const result = db.prepare(`
      INSERT INTO coupons (
        code, description, discount_type, discount_value, min_order_amount,
        max_discount_amount, usage_limit, per_user_limit, valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `).run(
      cleanCode,
      String(description).trim(),
      discount_type,
      val,
      Math.max(0, Number(min_order_amount) || 0),
      max_discount_amount ? Number(max_discount_amount) : null,
      usage_limit ? parseInt(usage_limit, 10) : null,
      Math.max(1, parseInt(per_user_limit, 10) || 1),
      valid_from || null,
      valid_until || null
    );

    const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ success: true, message: `Coupon ${cleanCode} created.`, coupon });
  } catch (error) {
    next(error);
  }
};

// Admin: Update / Toggle coupon
exports.updateCoupon = (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Coupon not found.' });
    }

    const { status, description, min_order_amount, max_discount_amount, usage_limit, valid_until } = req.body;
    db.prepare(`
      UPDATE coupons SET
        status = COALESCE(?, status),
        description = COALESCE(?, description),
        min_order_amount = COALESCE(?, min_order_amount),
        max_discount_amount = COALESCE(?, max_discount_amount),
        usage_limit = COALESCE(?, usage_limit),
        valid_until = COALESCE(?, valid_until),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      status || null,
      description !== undefined ? String(description).trim() : null,
      min_order_amount !== undefined ? Number(min_order_amount) : null,
      max_discount_amount !== undefined ? (max_discount_amount ? Number(max_discount_amount) : null) : null,
      usage_limit !== undefined ? (usage_limit ? parseInt(usage_limit, 10) : null) : null,
      valid_until !== undefined ? (valid_until || null) : null,
      id
    );

    const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
    return res.json({ success: true, message: 'Coupon updated.', coupon });
  } catch (error) {
    next(error);
  }
};

exports.deleteCoupon = (req, res, next) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
    return res.json({ success: true, message: 'Coupon deleted.' });
  } catch (error) {
    next(error);
  }
};

exports.evaluateCoupon = evaluateCoupon;
