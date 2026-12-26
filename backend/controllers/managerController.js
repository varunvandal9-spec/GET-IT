const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { normalizeIndianPhone, normalizeEmail } = require('../middleware/security');
const { notifyUser } = require('../services/socketService');

// 1. Executive Dashboard Statistics & Charts
exports.getDashboardStats = (req, res, next) => {
  try {
    // Basic Counts & Financials
    const totalCustomers = db.prepare(`SELECT COUNT(*) as count FROM users WHERE role = 'customer'`).get().count;
    const totalProducts = db.prepare(`SELECT COUNT(*) as count FROM products WHERE status = 'active'`).get().count;
    const totalWorkers = db.prepare(`SELECT COUNT(*) as count FROM users WHERE role = 'delivery_worker' AND status = 'active'`).get().count;
    
    const orderStats = db.prepare(`
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(CASE WHEN order_status = 'Delivered' THEN total_amount ELSE 0 END), 0) as total_revenue,
        SUM(CASE WHEN order_status IN ('Order Placed', 'Order Confirmed', 'Assigned to Delivery Worker', 'Picked Up') THEN 1 ELSE 0 END) as pending_orders,
        SUM(CASE WHEN order_status = 'Out for Delivery' THEN 1 ELSE 0 END) as out_for_delivery,
        SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) as completed_orders,
        SUM(CASE WHEN order_status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled_orders,
        SUM(CASE WHEN order_status = 'Failed Delivery' THEN 1 ELSE 0 END) as failed_orders
      FROM orders
    `).get();

    // 7-day Sales & Orders Trend
    const sevenDaySales = db.prepare(`
      SELECT 
        DATE(created_at) as order_date,
        COUNT(*) as orders_count,
        SUM(total_amount) as daily_revenue
      FROM orders
      WHERE created_at >= DATE('now', '-7 days')
      GROUP BY DATE(created_at)
      ORDER BY order_date ASC
    `).all();

    // Order Status Breakdown
    const statusBreakdown = db.prepare(`
      SELECT order_status as status, COUNT(*) as count
      FROM orders
      GROUP BY order_status
    `).all();

    // Top Selling Categories
    const categorySales = db.prepare(`
      SELECT 
        c.name as category_name,
        COUNT(oi.id) as units_sold,
        COALESCE(SUM(oi.subtotal), 0) as total_sales
      FROM categories c
      JOIN products p ON c.id = p.category_id
      JOIN order_items oi ON p.id = oi.product_id
      GROUP BY c.id
      ORDER BY total_sales DESC
      LIMIT 6
    `).all();

    // Delivery Worker Performance Roster
    const workerPerformance = db.prepare(`
      SELECT 
        u.id, u.name, u.email, u.phone, u.status,
        COUNT(o.id) as total_assigned,
        SUM(CASE WHEN o.order_status = 'Delivered' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN o.order_status IN ('Assigned to Delivery Worker', 'Picked Up', 'Out for Delivery') THEN 1 ELSE 0 END) as active_deliveries
      FROM users u
      LEFT JOIN orders o ON u.id = o.delivery_worker_id
      WHERE u.role = 'delivery_worker'
      GROUP BY u.id
      ORDER BY completed_deliveries DESC
    `).all();

    return res.json({
      success: true,
      stats: {
        totalRevenue: orderStats.total_revenue || 0,
        totalOrders: orderStats.total_orders || 0,
        pendingOrders: orderStats.pending_orders || 0,
        outForDelivery: orderStats.out_for_delivery || 0,
        completedOrders: orderStats.completed_orders || 0,
        cancelledOrders: orderStats.cancelled_orders || 0,
        failedOrders: orderStats.failed_orders || 0,
        totalCustomers,
        totalProducts,
        totalWorkers
      },
      charts: {
        sevenDaySales,
        statusBreakdown,
        categorySales
      },
      workerPerformance
    });
  } catch (error) {
    next(error);
  }
};

// 2. Customer Directory
exports.getCustomers = (req, res, next) => {
  try {
    const { search } = req.query;
    let whereClause = "WHERE u.role = 'customer'";
    let params = [];

    if (search && search.trim()) {
      whereClause += " AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)";
      const s = `%${search.trim()}%`;
      params.push(s, s, s);
    }

    const customers = db.prepare(`
      SELECT 
        u.id, u.name, u.email, u.phone, u.status, u.avatar, u.created_at,
        a.house_number, a.street, a.area, a.city, a.state, a.postal_code, a.landmark,
        COUNT(DISTINCT o.id) as total_orders,
        COALESCE(SUM(CASE WHEN o.order_status = 'Delivered' THEN o.total_amount ELSE 0 END), 0) as total_spent
      FROM users u
      LEFT JOIN addresses a ON u.id = a.user_id AND a.is_default = 1
      LEFT JOIN orders o ON u.id = o.customer_id
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all(...params);

    return res.json({
      success: true,
      customers
    });
  } catch (error) {
    next(error);
  }
};

// 3. Single Customer Profile & Orders
exports.getCustomerDetails = (req, res, next) => {
  try {
    const { id } = req.params;

    const customer = db.prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.status, u.avatar, u.created_at
      FROM users u
      WHERE u.id = ? AND u.role = 'customer'
    `).get(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.'
      });
    }

    const address = db.prepare(`SELECT * FROM addresses WHERE user_id = ? AND is_default = 1`).get(id) || null;
    const orders = db.prepare(`
      SELECT o.*, (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
      FROM orders o
      WHERE o.customer_id = ?
      ORDER BY o.created_at DESC
    `).all(id);

    return res.json({
      success: true,
      customer,
      address,
      orders
    });
  } catch (error) {
    next(error);
  }
};

// 4. Delivery Workers Management List
exports.getWorkers = (req, res, next) => {
  try {
    const workers = db.prepare(`
      SELECT 
        u.id, u.name, u.email, u.phone, u.status, u.avatar, u.created_at,
        COUNT(DISTINCT CASE WHEN o.order_status IN ('Assigned to Delivery Worker', 'Picked Up', 'Out for Delivery') THEN o.id END) as active_deliveries,
        COUNT(DISTINCT CASE WHEN o.order_status = 'Delivered' THEN o.id END) as completed_deliveries
      FROM users u
      LEFT JOIN orders o ON u.id = o.delivery_worker_id
      WHERE u.role = 'delivery_worker'
      GROUP BY u.id
      ORDER BY u.status ASC, u.name ASC
    `).all();

    return res.json({
      success: true,
      workers
    });
  } catch (error) {
    next(error);
  }
};

// 5. Add New Delivery Worker (Fixed phone/email normalization & validation, NO hardcoded default password)
exports.createWorker = (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !String(name).trim() || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, Indian mobile number (+91), and password (min 8 chars) are required.'
      });
    }

    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address for the delivery worker.'
      });
    }

    const cleanPhone = normalizeIndianPhone(phone);
    if (!cleanPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit Indian mobile number (+91).'
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      });
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail);
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const existingPhone = db.prepare('SELECT id FROM users WHERE phone = ? OR phone = ?').get(cleanPhone, String(phone).trim());
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: 'An account with this mobile number already exists.'
      });
    }

    const salt = bcrypt.genSaltSync(12);
    const password_hash = bcrypt.hashSync(password, salt);

    const result = db.prepare(`
      INSERT INTO users (name, email, phone, password_hash, role, status, email_verified, phone_verified)
      VALUES (?, ?, ?, ?, 'delivery_worker', 'active', 0, 0)
    `).run(
      String(name).trim(),
      cleanEmail,
      cleanPhone,
      password_hash
    );

    const newWorker = db.prepare(`SELECT id, name, email, phone, role, status, avatar, created_at FROM users WHERE id = ?`).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: `Delivery worker "${newWorker.name}" created and activated.`,
      worker: { ...newWorker, active_deliveries: 0, completed_deliveries: 0 }
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        success: false,
        message: 'A user with this email or mobile number already exists.'
      });
    }
    next(error);
  }
};

// 6. Update Delivery Worker Details (with normalization & conflict checks)
exports.updateWorker = (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email, status } = req.body;

    const existing = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'delivery_worker'`).get(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Delivery worker not found.'
      });
    }

    const cleanEmail = email !== undefined ? normalizeEmail(email) : existing.email;
    if (email !== undefined && !cleanEmail) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    const cleanPhone = phone !== undefined ? normalizeIndianPhone(phone) : existing.phone;
    if (phone !== undefined && !cleanPhone) {
      return res.status(400).json({ success: false, message: 'Invalid Indian mobile number (+91).' });
    }

    if (cleanEmail && db.prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?').get(cleanEmail, id)) {
      return res.status(409).json({ success: false, message: 'Email is already registered to another account.' });
    }
    if (cleanPhone && db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(cleanPhone, id)) {
      return res.status(409).json({ success: false, message: 'Mobile number is already registered to another account.' });
    }

    const validStatuses = ['active', 'inactive', 'pending'];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid worker status.' });
    }

    db.prepare(`
      UPDATE users 
      SET 
        name = COALESCE(?, name),
        phone = ?,
        email = ?,
        status = COALESCE(?, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name ? String(name).trim() : null,
      cleanPhone,
      cleanEmail,
      status || null,
      id
    );

    const updated = db.prepare('SELECT id, name, email, phone, role, status, avatar FROM users WHERE id = ?').get(id);

    return res.json({
      success: true,
      message: 'Worker updated successfully.',
      worker: updated
    });
  } catch (error) {
    next(error);
  }
};

// 7. Approve Pending Delivery Worker Application
exports.approveWorker = (req, res, next) => {
  try {
    const { id } = req.params;
    const worker = db.prepare(`SELECT id, name, status FROM users WHERE id = ? AND role = 'delivery_worker'`).get(id);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Delivery worker application not found.' });
    }
    db.prepare("UPDATE users SET status = 'active', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    db.prepare(`
      INSERT INTO notifications (user_id, role, title, message, type, is_read)
      VALUES (?, 'delivery_worker', 'Application Approved', 'Your GET IT Delivery Partner account has been approved. You can now accept deliveries.', 'system', 0)
    `).run(id);
    notifyUser(id, { title: 'Account Approved', message: 'Your delivery partner account is now active!', type: 'system', created_at: new Date().toISOString() });
    return res.json({ success: true, message: `Delivery worker "${worker.name}" approved and activated.`, status: 'active' });
  } catch (error) {
    next(error);
  }
};

// 8. Reject / Remove Pending Delivery Worker Application
exports.rejectWorker = (req, res, next) => {
  try {
    const { id } = req.params;
    const worker = db.prepare(`SELECT id, name, status FROM users WHERE id = ? AND role = 'delivery_worker'`).get(id);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Delivery worker not found.' });
    }
    if (worker.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending applications can be rejected. Use Deactivate for active workers.' });
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return res.json({ success: true, message: `Application for "${worker.name}" rejected and removed.` });
  } catch (error) {
    next(error);
  }
};

// 9. Toggle Delivery Worker Status (Active / Inactive)
exports.toggleWorkerStatus = (req, res, next) => {
  try {
    const { id } = req.params;

    const worker = db.prepare(`SELECT id, name, status FROM users WHERE id = ? AND role = 'delivery_worker'`).get(id);
    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Delivery worker not found.'
      });
    }

    const newStatus = worker.status === 'active' ? 'inactive' : 'active';
    db.prepare('UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newStatus, id);

    return res.json({
      success: true,
      message: `Worker "${worker.name}" is now ${newStatus}.`,
      status: newStatus
    });
  } catch (error) {
    next(error);
  }
};
