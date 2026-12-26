const db = require('../config/db');

exports.getWishlist = (req, res, next) => {
  try {
    const items = db.prepare(`
      SELECT
        w.id as wishlist_id,
        w.created_at as saved_at,
        p.id, p.name, p.slug, p.brand, p.price, p.discount, p.final_price,
        p.image, p.stock_quantity, p.rating, p.review_count, p.status,
        c.name as category_name
      FROM wishlists w
      JOIN products p ON w.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE w.user_id = ? AND p.status = 'active'
      ORDER BY w.created_at DESC
    `).all(req.user.id);

    return res.json({
      success: true,
      items,
      productIds: items.map((i) => i.id)
    });
  } catch (error) {
    next(error);
  }
};

exports.toggleWishlist = (req, res, next) => {
  try {
    const productId = parseInt(req.body.product_id, 10);
    if (!productId) {
      return res.status(400).json({ success: false, message: 'Valid product_id is required.' });
    }

    const product = db.prepare("SELECT id, name FROM products WHERE id = ? AND status = 'active'").get(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const existing = db.prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?').get(req.user.id, productId);

    if (existing) {
      db.prepare('DELETE FROM wishlists WHERE id = ?').run(existing.id);
      return res.json({ success: true, saved: false, message: `Removed "${product.name}" from wishlist.` });
    }

    db.prepare('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)').run(req.user.id, productId);
    return res.status(201).json({ success: true, saved: true, message: `Saved "${product.name}" to wishlist.` });
  } catch (error) {
    next(error);
  }
};

exports.removeFromWishlist = (req, res, next) => {
  try {
    const productId = parseInt(req.params.productId, 10);
    db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
    return res.json({ success: true, message: 'Removed from wishlist.' });
  } catch (error) {
    next(error);
  }
};
