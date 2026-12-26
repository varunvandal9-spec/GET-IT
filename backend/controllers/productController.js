const db = require('../config/db');

function safeJsonParse(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function hydrateProduct(p) {
  if (!p) return p;
  return {
    ...p,
    specifications: safeJsonParse(p.specifications, null),
    colors: safeJsonParse(p.colors, []),
    sizes: safeJsonParse(p.sizes, []),
    model_360_images: safeJsonParse(p.model_360_images, []),
    return_eligible: p.return_eligible !== 0,
    return_window_days: Number(p.return_window_days || 7),
    delivery_days: Number(p.delivery_days || 7),
    is_verified_data: p.is_verified_data === 1
  };
}

// 1. Get Products with Search, Multi-Filter, Sorting & Pagination
exports.getProducts = (req, res, next) => {
  try {
    const {
      q,
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      sort = 'newest',
      page = 1,
      limit = 20
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let whereClauses = ["p.status = 'active'"];
    let params = [];

    // Search query across name, brand, description, and category name
    if (q && q.trim()) {
      const searchTerm = `%${q.trim()}%`;
      whereClauses.push(`(p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ? OR c.name LIKE ?)`);
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Category filter (accepts category id or slug)
    if (category && category !== 'all') {
      if (isNaN(category)) {
        whereClauses.push(`c.slug = ?`);
        params.push(category);
      } else {
        whereClauses.push(`p.category_id = ?`);
        params.push(parseInt(category, 10));
      }
    }

    // Brand filter
    if (brand && brand !== 'all') {
      const brandsList = brand.split(',').map(b => b.trim()).filter(Boolean);
      if (brandsList.length > 0) {
        const placeholders = brandsList.map(() => '?').join(',');
        whereClauses.push(`p.brand IN (${placeholders})`);
        params.push(...brandsList);
      }
    }

    // Price range
    if (minPrice && !isNaN(minPrice)) {
      whereClauses.push(`p.final_price >= ?`);
      params.push(parseFloat(minPrice));
    }
    if (maxPrice && !isNaN(maxPrice)) {
      whereClauses.push(`p.final_price <= ?`);
      params.push(parseFloat(maxPrice));
    }

    // Min Rating
    if (minRating && !isNaN(minRating)) {
      whereClauses.push(`p.rating >= ?`);
      params.push(parseFloat(minRating));
    }

    // In Stock filter
    if (inStock === 'true' || inStock === '1') {
      whereClauses.push(`p.stock_quantity > 0`);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Sorting
    let orderBySql = 'ORDER BY p.id DESC';
    if (sort === 'price_asc') {
      orderBySql = 'ORDER BY p.final_price ASC';
    } else if (sort === 'price_desc') {
      orderBySql = 'ORDER BY p.final_price DESC';
    } else if (sort === 'rating_desc' || sort === 'rating') {
      orderBySql = 'ORDER BY p.rating DESC, p.review_count DESC';
    } else if (sort === 'discount_desc') {
      orderBySql = 'ORDER BY p.discount DESC';
    } else if (sort === 'newest') {
      orderBySql = 'ORDER BY p.created_at DESC, p.id DESC';
    }

    // Count Total
    const countSql = `
      SELECT COUNT(*) as total 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      ${whereSql}
    `;
    const totalCount = db.prepare(countSql).get(...params).total;

    // Fetch Page
    const dataSql = `
      SELECT 
        p.id, p.name, p.slug, p.description, p.category_id, p.brand,
        p.price, p.mrp, p.discount, p.final_price, p.image, p.stock_quantity,
        p.rating, p.review_count, p.status, p.created_at,
        p.data_source, p.is_verified_data, p.colors, p.sizes,
        p.return_eligible, p.return_window_days, p.delivery_days,
        c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereSql}
      ${orderBySql}
      LIMIT ? OFFSET ?
    `;
    const products = db.prepare(dataSql).all(...params, limitNum, offset).map(hydrateProduct);

    return res.json({
      success: true,
      products,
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

// 2. Get All Categories with Counts
exports.getCategories = (req, res, next) => {
  try {
    const categories = db.prepare(`
      SELECT 
        c.id, c.name, c.slug, c.description, c.image, c.icon,
        COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
      GROUP BY c.id
      ORDER BY c.name ASC
    `).all();

    return res.json({
      success: true,
      categories
    });
  } catch (error) {
    next(error);
  }
};

// 3. Get Brands (with optional category filter)
exports.getBrands = (req, res, next) => {
  try {
    const { category } = req.query;
    let query = `
      SELECT DISTINCT p.brand, COUNT(p.id) as product_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.status = 'active'
    `;
    const params = [];

    if (category && category !== 'all') {
      if (isNaN(category)) {
        query += ` AND c.slug = ?`;
        params.push(category);
      } else {
        query += ` AND p.category_id = ?`;
        params.push(parseInt(category, 10));
      }
    }

    query += ` GROUP BY p.brand ORDER BY p.brand ASC`;
    const brands = db.prepare(query).all(...params);

    return res.json({
      success: true,
      brands
    });
  } catch (error) {
    next(error);
  }
};

// 4. Get Product Details + Related Products
exports.getProductById = (req, res, next) => {
  try {
    const { id } = req.params;

    const product = db.prepare(`
      SELECT 
        p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `).get(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.'
      });
    }

    // Fetch image gallery
    const gallery = db.prepare(`
      SELECT id, image_url, alt_text, sort_order, is_primary
      FROM product_images
      WHERE product_id = ?
      ORDER BY is_primary DESC, sort_order ASC, id ASC
    `).all(product.id);
    product.images = gallery.length > 0 ? gallery : [{ id: 0, image_url: product.image, alt_text: product.name, is_primary: 1 }];

    // Get 6 related products from same category
    const relatedProducts = db.prepare(`
      SELECT 
        p.id, p.name, p.brand, p.price, p.discount, p.final_price, p.image, p.rating, p.review_count, p.stock_quantity
      FROM products p
      WHERE p.category_id = ? AND p.id != ? AND p.status = 'active'
      ORDER BY p.rating DESC, p.id DESC
      LIMIT 6
    `).all(product.category_id, product.id);

    return res.json({
      success: true,
      product: hydrateProduct(product),
      relatedProducts: relatedProducts.map(hydrateProduct)
    });
  } catch (error) {
    next(error);
  }
};

// 5. Manager: Create Product
exports.createProduct = (req, res, next) => {
  try {
    const {
      name,
      description,
      category_id,
      brand,
      price,
      mrp,
      discount = 0,
      image,
      images = [],
      stock_quantity = 10,
      data_source = 'verified',
      is_verified_data = true,
      specifications = null,
      colors = [],
      sizes = [],
      return_eligible = true,
      return_window_days = 7,
      return_policy_note = '',
      model_360_images = [],
      delivery_days = 7
    } = req.body;

    if (!name || !description || !category_id || !brand || !price || !image) {
      return res.status(400).json({
        success: false,
        message: 'All fields (name, description, category, brand, price, image) are required.'
      });
    }

    const numPrice = parseFloat(price);
    const numDiscount = parseFloat(discount) || 0;
    const finalPrice = Math.max(1, numPrice - numDiscount);
    const numMrp = mrp ? parseFloat(mrp) : (numDiscount > 0 ? numPrice : null);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const result = db.prepare(`
      INSERT INTO products (
        name, slug, description, category_id, brand, price, mrp, discount, final_price, image, stock_quantity,
        rating, review_count, status, data_source, is_verified_data, specifications, colors, sizes,
        return_eligible, return_window_days, return_policy_note, model_360_images, delivery_days
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name.trim(),
      slug,
      description.trim(),
      parseInt(category_id, 10),
      brand.trim(),
      numPrice,
      numMrp,
      numDiscount,
      finalPrice,
      image.trim(),
      parseInt(stock_quantity, 10) || 0,
      String(data_source || 'verified'),
      is_verified_data ? 1 : 0,
      specifications ? (typeof specifications === 'string' ? specifications : JSON.stringify(specifications)) : null,
      Array.isArray(colors) ? JSON.stringify(colors) : '[]',
      Array.isArray(sizes) ? JSON.stringify(sizes) : '[]',
      return_eligible === false || return_eligible === 0 ? 0 : 1,
      Math.max(0, Math.min(30, parseInt(return_window_days, 10) || 7)),
      String(return_policy_note || '').trim() || null,
      Array.isArray(model_360_images) ? JSON.stringify(model_360_images.filter(Boolean)) : '[]',
      Math.max(1, Math.min(30, parseInt(delivery_days, 10) || 7))
    );

    const galleryUrls = [image.trim(), ...(Array.isArray(images) ? images : [])]
      .map((u) => String(u || '').trim())
      .filter(Boolean);
    const uniqueUrls = [...new Set(galleryUrls)];
    const insImg = db.prepare('INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)');
    uniqueUrls.forEach((url, idx) => {
      insImg.run(result.lastInsertRowid, url, name.trim(), idx, idx === 0 ? 1 : 0);
    });

    const newProduct = db.prepare(`
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.id = ?
    `).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: newProduct
    });
  } catch (error) {
    next(error);
  }
};

// 6. Manager: Update Product
exports.updateProduct = (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      category_id,
      brand,
      price,
      mrp,
      discount = 0,
      image,
      images,
      stock_quantity,
      status,
      data_source,
      is_verified_data,
      specifications,
      colors,
      sizes,
      return_eligible,
      return_window_days,
      return_policy_note,
      model_360_images,
      delivery_days
    } = req.body;

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.'
      });
    }

    const numPrice = price !== undefined ? parseFloat(price) : existing.price;
    const numDiscount = discount !== undefined ? parseFloat(discount) : existing.discount;
    const finalPrice = Math.max(1, numPrice - numDiscount);
    const numMrp = mrp !== undefined ? (mrp ? parseFloat(mrp) : null) : existing.mrp;

    db.prepare(`
      UPDATE products
      SET 
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        category_id = COALESCE(?, category_id),
        brand = COALESCE(?, brand),
        price = ?,
        mrp = ?,
        discount = ?,
        final_price = ?,
        image = COALESCE(?, image),
        stock_quantity = COALESCE(?, stock_quantity),
        status = COALESCE(?, status),
        data_source = COALESCE(?, data_source),
        is_verified_data = COALESCE(?, is_verified_data),
        specifications = COALESCE(?, specifications),
        colors = COALESCE(?, colors),
        sizes = COALESCE(?, sizes),
        return_eligible = COALESCE(?, return_eligible),
        return_window_days = COALESCE(?, return_window_days),
        return_policy_note = COALESCE(?, return_policy_note),
        model_360_images = COALESCE(?, model_360_images),
        delivery_days = COALESCE(?, delivery_days),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name ? name.trim() : null,
      description ? description.trim() : null,
      category_id ? parseInt(category_id, 10) : null,
      brand ? brand.trim() : null,
      numPrice,
      numMrp,
      numDiscount,
      finalPrice,
      image ? image.trim() : null,
      stock_quantity !== undefined ? parseInt(stock_quantity, 10) : null,
      status || null,
      data_source || null,
      is_verified_data !== undefined ? (is_verified_data ? 1 : 0) : null,
      specifications !== undefined ? (specifications ? (typeof specifications === 'string' ? specifications : JSON.stringify(specifications)) : null) : null,
      colors !== undefined ? JSON.stringify(Array.isArray(colors) ? colors : []) : null,
      sizes !== undefined ? JSON.stringify(Array.isArray(sizes) ? sizes : []) : null,
      return_eligible !== undefined ? (return_eligible ? 1 : 0) : null,
      return_window_days !== undefined ? Math.max(0, Math.min(30, parseInt(return_window_days, 10) || 7)) : null,
      return_policy_note !== undefined ? (String(return_policy_note || '').trim() || null) : null,
      model_360_images !== undefined ? JSON.stringify(Array.isArray(model_360_images) ? model_360_images.filter(Boolean) : []) : null,
      delivery_days !== undefined ? Math.max(1, Math.min(30, parseInt(delivery_days, 10) || 7)) : null,
      id
    );

    if (Array.isArray(images)) {
      const primaryUrl = (image ? image.trim() : existing.image);
      const uniqueUrls = [...new Set([primaryUrl, ...images.map((u) => String(u || '').trim()).filter(Boolean)])];
      db.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
      const insImg = db.prepare('INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)');
      uniqueUrls.forEach((url, idx) => {
        insImg.run(id, url, name ? name.trim() : existing.name, idx, idx === 0 ? 1 : 0);
      });
    }

    const updated = db.prepare(`
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.id = ?
    `).get(id);

    return res.json({
      success: true,
      message: 'Product updated successfully.',
      product: updated
    });
  } catch (error) {
    next(error);
  }
};

// 7. Manager: Quick Stock Level Adjuster
exports.updateStock = (req, res, next) => {
  try {
    const { id } = req.params;
    const { stock_quantity } = req.body;

    if (stock_quantity === undefined || isNaN(stock_quantity)) {
      return res.status(400).json({
        success: false,
        message: 'Valid stock quantity is required.'
      });
    }

    const qty = Math.max(0, parseInt(stock_quantity, 10));
    db.prepare(`UPDATE products SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(qty, id);

    return res.json({
      success: true,
      message: `Stock quantity updated to ${qty}.`,
      stock_quantity: qty
    });
  } catch (error) {
    next(error);
  }
};

// 8. Manager: Delete Product
exports.deleteProduct = (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Check if product is in active orders
    const hasOrders = db.prepare(`SELECT COUNT(*) as count FROM order_items WHERE product_id = ?`).get(id).count;
    
    if (hasOrders > 0) {
      // Soft delete / deactivate so historical orders remain valid
      db.prepare(`UPDATE products SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(id);
      return res.json({
        success: true,
        message: 'Product has order history. It has been deactivated and hidden from the store catalog.'
      });
    } else {
      db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
      return res.json({
        success: true,
        message: 'Product deleted permanently.'
      });
    }
  } catch (error) {
    next(error);
  }
};

// 9. Manager: Bulk Import Real Supplier Catalogue (JSON rows)
exports.importProducts = (req, res, next) => {
  try {
    const { items, replaceUnverified = false } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide a non-empty array of supplier product items to import.'
      });
    }
    if (items.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 500 products per import batch.'
      });
    }

    const categories = db.prepare('SELECT id, LOWER(name) as lname, slug FROM categories').all();
    const catByKey = new Map();
    for (const c of categories) {
      catByKey.set(c.lname, c.id);
      catByKey.set(c.slug, c.id);
      catByKey.set(String(c.id), c.id);
    }

    const errors = [];
    let importedCount = 0;

    const tx = db.transaction(() => {
      if (replaceUnverified) {
        db.prepare(`
          UPDATE products SET status = 'inactive', updated_at = CURRENT_TIMESTAMP
          WHERE is_verified_data = 0 AND data_source = 'unverified_seed'
        `).run();
      }

      const insertProd = db.prepare(`
        INSERT INTO products (
          name, slug, description, category_id, brand, price, mrp, discount, final_price, image, stock_quantity,
          rating, review_count, status, data_source, is_verified_data, specifications, colors, sizes,
          return_eligible, return_window_days, return_policy_note, model_360_images, delivery_days
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertImg = db.prepare(`
        INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
        VALUES (?, ?, ?, ?, ?)
      `);

      items.forEach((raw, idx) => {
        const name = String(raw.name || '').trim();
        const brand = String(raw.brand || '').trim();
        const description = String(raw.description || '').trim();
        const image = String(raw.image_url || raw.image || '').trim();
        const sellingPrice = Number(raw.selling_price ?? raw.final_price ?? raw.price);
        const mrp = raw.mrp !== undefined && raw.mrp !== '' ? Number(raw.mrp) : null;
        const catKey = String(raw.category_id || raw.category || '').trim().toLowerCase();
        const categoryId = catByKey.get(catKey) || catByKey.get(catKey.replace(/[^a-z0-9]+/g, '-'));

        if (!name || !brand || !description || !image || !Number.isFinite(sellingPrice) || sellingPrice <= 0 || !categoryId) {
          errors.push({ row: idx + 1, name: name || '(unnamed)', error: 'Missing required field (name, brand, description, category, image_url, or positive selling_price).' });
          return;
        }
        if (mrp !== null && (!Number.isFinite(mrp) || mrp < sellingPrice)) {
          errors.push({ row: idx + 1, name, error: 'MRP must be numeric and >= selling_price.' });
          return;
        }

        const basePrice = mrp || sellingPrice;
        const discount = mrp && mrp > sellingPrice ? Math.round(mrp - sellingPrice) : 0;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const stockQty = Math.max(0, parseInt(raw.stock_quantity, 10) || 0);
        const rating = raw.rating !== undefined && raw.rating !== '' ? Math.min(5, Math.max(0, Number(raw.rating))) : 0;
        const reviewCount = raw.review_count !== undefined && raw.review_count !== '' ? Math.max(0, parseInt(raw.review_count, 10) || 0) : 0;
        const source = String(raw.data_source || 'supplier_import').trim();
        const gallery = Array.isArray(raw.gallery_urls) ? raw.gallery_urls : (typeof raw.gallery_urls === 'string' ? raw.gallery_urls.split('|') : []);
        const model360 = Array.isArray(raw.model_360_images) ? raw.model_360_images : (typeof raw.model_360_images === 'string' ? raw.model_360_images.split('|') : []);
        const colors = Array.isArray(raw.colors) ? raw.colors : safeJsonParse(raw.colors, []);
        const sizes = Array.isArray(raw.sizes) ? raw.sizes : (typeof raw.sizes === 'string' ? raw.sizes.split('|').map((s) => s.trim()).filter(Boolean) : []);
        const specs = raw.specifications ? (typeof raw.specifications === 'string' ? raw.specifications : JSON.stringify(raw.specifications)) : null;

        const resIns = insertProd.run(
          name,
          slug,
          description,
          categoryId,
          brand,
          basePrice,
          mrp,
          discount,
          sellingPrice,
          image,
          stockQty,
          rating,
          reviewCount,
          source,
          specs,
          JSON.stringify(colors),
          JSON.stringify(sizes),
          raw.return_eligible === false || raw.return_eligible === 'false' || raw.return_eligible === 0 ? 0 : 1,
          Math.max(0, Math.min(30, parseInt(raw.return_window_days, 10) || 7)),
          raw.return_policy_note ? String(raw.return_policy_note).trim() : null,
          JSON.stringify(model360.map((u) => String(u).trim()).filter(Boolean)),
          Math.max(1, Math.min(30, parseInt(raw.delivery_days, 10) || 7))
        );

        const allImgs = [...new Set([image, ...gallery.map((u) => String(u).trim()).filter(Boolean)])];
        allImgs.forEach((url, i) => insertImg.run(resIns.lastInsertRowid, url, name, i, i === 0 ? 1 : 0));
        importedCount++;
      });
    });

    tx();

    return res.status(importedCount > 0 ? 201 : 400).json({
      success: importedCount > 0,
      message: `Imported ${importedCount} verified supplier product(s).${errors.length ? ` ${errors.length} row(s) skipped due to validation errors.` : ''}`,
      importedCount,
      errors
    });
  } catch (error) {
    next(error);
  }
};
