const db = require('../config/db');
const { getProviderStatus } = require('../config/env');

// Helper to get or create cart for user
function getOrCreateUserCartId(userId) {
  let cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(userId);
  if (!cart) {
    const res = db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(userId);
    return res.lastInsertRowid;
  }
  return cart.id;
}

// 1. Get Current User's Shopping Cart
exports.getCart = (req, res, next) => {
  try {
    const userId = req.user.id;
    const cartId = getOrCreateUserCartId(userId);

    const items = db.prepare(`
      SELECT 
        ci.id as item_id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.brand,
        p.image,
        p.price as original_price,
        p.discount,
        p.final_price,
        p.stock_quantity,
        p.status,
        (ci.quantity * p.final_price) as item_total
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ?
      ORDER BY ci.id DESC
    `).all(cartId);

    let subtotal = 0;
    let totalSavings = 0;
    let itemCount = 0;

    items.forEach(item => {
      subtotal += item.item_total;
      totalSavings += (item.discount || 0) * item.quantity;
      itemCount += item.quantity;
    });

    const cfg = getProviderStatus();
    const deliveryFee = subtotal >= cfg.freeDeliveryThreshold || subtotal === 0 ? 0 : cfg.deliveryFee;
    const finalTotal = subtotal + deliveryFee;

    return res.json({
      success: true,
      cart: {
        id: cartId,
        items,
        itemCount,
        subtotal,
        discount: totalSavings,
        deliveryFee,
        total: finalTotal,
        freeDeliveryThreshold: cfg.freeDeliveryThreshold
      }
    });
  } catch (error) {
    next(error);
  }
};

// 2. Add Product to Cart
exports.addToCart = (req, res, next) => {
  try {
    const userId = req.user.id;
    const { product_id, quantity = 1 } = req.body;

    if (!product_id) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.'
      });
    }

    const requestedQty = Math.max(1, parseInt(quantity, 10) || 1);
    const product = db.prepare('SELECT id, name, stock_quantity, status FROM products WHERE id = ?').get(product_id);

    if (!product || product.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'This product is no longer available in the catalog.'
      });
    }

    if (product.stock_quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently out of stock.'
      });
    }

    const cartId = getOrCreateUserCartId(userId);
    const existingItem = db.prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?').get(cartId, product_id);

    let newQty = requestedQty;
    if (existingItem) {
      newQty = existingItem.quantity + requestedQty;
    }

    if (newQty > product.stock_quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock_quantity} units are available in stock. You already have ${existingItem ? existingItem.quantity : 0} in your cart.`
      });
    }

    if (existingItem) {
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newQty, existingItem.id);
    } else {
      db.prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)').run(cartId, product_id, newQty);
    }

    return res.json({
      success: true,
      message: `Added ${product.name} to your cart.`
    });
  } catch (error) {
    next(error);
  }
};

// 3. Update Cart Item Quantity
exports.updateCartItem = (req, res, next) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const { quantity } = req.body;

    const newQty = parseInt(quantity, 10);
    const cartId = getOrCreateUserCartId(userId);

    const item = db.prepare(`
      SELECT ci.id, ci.product_id, ci.quantity, p.stock_quantity, p.name 
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.id = ? AND ci.cart_id = ?
    `).get(itemId, cartId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found.'
      });
    }

    if (newQty <= 0) {
      db.prepare('DELETE FROM cart_items WHERE id = ?').run(itemId);
      return res.json({
        success: true,
        message: 'Item removed from cart.'
      });
    }

    if (newQty > item.stock_quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${item.stock_quantity} units of ${item.name} are available.`
      });
    }

    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newQty, itemId);

    return res.json({
      success: true,
      message: 'Cart updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// 4. Remove Item from Cart
exports.removeFromCart = (req, res, next) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const cartId = getOrCreateUserCartId(userId);

    db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cartId);

    return res.json({
      success: true,
      message: 'Item removed from cart.'
    });
  } catch (error) {
    next(error);
  }
};

// 5. Clear Entire Cart
exports.clearCart = (req, res, next) => {
  try {
    const userId = req.user.id;
    const cartId = getOrCreateUserCartId(userId);

    db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cartId);

    return res.json({
      success: true,
      message: 'Shopping cart cleared.'
    });
  } catch (error) {
    next(error);
  }
};
