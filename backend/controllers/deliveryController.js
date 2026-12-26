const db = require('../config/db');
const { notifyUser, notifyRole, emitOrderEvent } = require('../services/socketService');

// 1. Manager: Assign Delivery Worker to an Order
exports.assignDelivery = (req, res, next) => {
  try {
    const managerId = req.user.id;
    const { order_id, delivery_worker_id } = req.body;

    if (!order_id || !delivery_worker_id) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and Delivery Worker ID are required.'
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    const worker = db.prepare(`SELECT id, name, phone, email, status FROM users WHERE id = ? AND role = 'delivery_worker'`).get(delivery_worker_id);
    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Selected delivery worker not found.'
      });
    }

    if (worker.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Selected delivery worker is inactive. Please choose an active worker.'
      });
    }

    const assignTx = db.transaction(() => {
      // 1. Update Order
      db.prepare(`
        UPDATE orders 
        SET 
          delivery_worker_id = ?, 
          order_status = 'Assigned to Delivery Worker', 
          updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).run(worker.id, order.id);

      // 2. Upsert Delivery Assignment
      const existingAssignment = db.prepare('SELECT id FROM delivery_assignments WHERE order_id = ?').get(order.id);
      if (existingAssignment) {
        db.prepare(`
          UPDATE delivery_assignments 
          SET 
            delivery_worker_id = ?, 
            assigned_by = ?, 
            assigned_at = CURRENT_TIMESTAMP, 
            delivery_status = 'Assigned'
          WHERE id = ?
        `).run(worker.id, managerId, existingAssignment.id);
      } else {
        db.prepare(`
          INSERT INTO delivery_assignments (
            order_id, delivery_worker_id, assigned_by, assigned_at, delivery_status
          ) VALUES (?, ?, ?, CURRENT_TIMESTAMP, 'Assigned')
        `).run(order.id, worker.id, managerId);
      }

      // 3. Tracking Event
      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, 'Assigned to Delivery Worker', 'Delivery Partner Assigned', ?, ?, 'manager')
      `).run(order.id, `Assigned to ${worker.name} (${worker.phone || 'contact available'}).`, managerId);

      // 4. Notification to Worker
      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'delivery_worker', ?, 'New Delivery Assigned', ?, 'order_assigned', 0)
      `).run(
        worker.id,
        order.id,
        `New delivery assigned to you! Order ${order.order_number} for ${order.shipping_name} (${order.shipping_city}).`
      );

      // 4. Notification to Customer
      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'customer', ?, 'Order Assigned for Delivery', ?, 'order_status', 0)
      `).run(
        order.customer_id,
        order.id,
        `Your order ${order.order_number} has been assigned to our delivery partner ${worker.name} (${worker.phone}).`
      );
    });

    assignTx();

    const updatedOrder = db.prepare(`
      SELECT o.*, u.name as customer_name, w.name as worker_name, w.phone as worker_phone
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      JOIN users w ON o.delivery_worker_id = w.id
      WHERE o.id = ?
    `).get(order.id);

    // Live Socket dispatch
    emitOrderEvent('order:assigned', updatedOrder);
    notifyUser(worker.id, {
      title: 'New Delivery Assigned',
      message: `You have a new delivery task: Order ${order.order_number}.`,
      order_id: order.id,
      type: 'order_assigned',
      created_at: new Date().toISOString()
    });

    notifyUser(order.customer_id, {
      title: 'Delivery Partner Assigned',
      message: `Your delivery partner ${worker.name} has been assigned to order ${order.order_number}.`,
      order_id: order.id,
      type: 'order_status',
      created_at: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: `Order ${order.order_number} assigned to ${worker.name}.`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};

// 2. Delivery Worker: Update Status (Picked Up, Out for Delivery, Delivered, Failed)
exports.updateDeliveryStatus = (req, res, next) => {
  try {
    const worker = req.user;
    const { id } = req.params; // order id
    const { status, failure_reason } = req.body;

    const validStatuses = ['Picked Up', 'Out for Delivery', 'Delivered', 'Failed Delivery'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    // Role check: Worker can only update their own assigned orders
    if (worker.role === 'delivery_worker' && order.delivery_worker_id !== worker.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only update deliveries assigned to your account.'
      });
    }

    const updateTx = db.transaction(() => {
      // Set timestamp fields based on status
      let pickedUpAt = null;
      let outForDeliveryAt = null;
      let deliveredAt = null;
      let failedAt = null;
      let paymentStatus = order.payment_status;

      if (status === 'Picked Up') {
        pickedUpAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      } else if (status === 'Out for Delivery') {
        outForDeliveryAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      } else if (status === 'Delivered') {
        deliveredAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
        if (order.payment_method === 'cod') {
          paymentStatus = 'completed';
          db.prepare("UPDATE payments SET status = 'captured', updated_at = CURRENT_TIMESTAMP WHERE order_id = ? AND provider = 'cod'").run(order.id);
        }
      } else if (status === 'Failed Delivery') {
        failedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      }

      // 1. Update Order record (persist delivered_at for 7-day return window calculation)
      db.prepare(`
        UPDATE orders 
        SET 
          order_status = ?, 
          payment_status = ?,
          delivered_at = COALESCE(?, delivered_at),
          updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).run(status, paymentStatus, deliveredAt, order.id);

      // 2. Update Delivery Assignment record
      db.prepare(`
        UPDATE delivery_assignments
        SET 
          delivery_status = ?,
          picked_up_at = COALESCE(?, picked_up_at),
          out_for_delivery_at = COALESCE(?, out_for_delivery_at),
          delivered_at = COALESCE(?, delivered_at),
          failed_at = COALESCE(?, failed_at),
          failure_reason = COALESCE(?, failure_reason)
        WHERE order_id = ?
      `).run(
        status,
        pickedUpAt,
        outForDeliveryAt,
        deliveredAt,
        failedAt,
        failure_reason || null,
        order.id
      );

      // 3. Tracking Event
      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        order.id,
        status,
        status === 'Delivered' ? 'Delivered to Customer' : status,
        failure_reason ? `Reason: ${failure_reason}` : `Updated by delivery partner ${worker.name}.`,
        worker.id,
        worker.role
      );

      // 4. Automated Notification to Customer
      let customerMsg = `Your order ${order.order_number} status is now "${status}".`;
      let notifType = 'order_status';

      if (status === 'Picked Up') {
        customerMsg = `Your package for order ${order.order_number} has been picked up from our fulfillment center.`;
      } else if (status === 'Out for Delivery') {
        customerMsg = `Your order ${order.order_number} is out for delivery! Our agent ${worker.name} is on the way.`;
      } else if (status === 'Delivered') {
        customerMsg = `Your order ${order.order_number} has been successfully delivered! Thank you for shopping with GET IT.`;
        notifType = 'delivery_completed';
      } else if (status === 'Failed Delivery') {
        customerMsg = `Delivery attempt for order ${order.order_number} was unsuccessful.${failure_reason ? ` Reason: ${failure_reason}` : ''}`;
      }

      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'customer', ?, ?, ?, ?, 0)
      `).run(
        order.customer_id,
        order.id,
        status === 'Delivered' ? 'Order Delivered Successfully' : `Order Update: ${status}`,
        customerMsg,
        notifType
      );

      // 4. Automated Notification to Manager on status changes (especially on Delivered / Failed)
      const managers = db.prepare(`SELECT id FROM users WHERE role = 'manager'`).all();
      for (const m of managers) {
        let managerMsg = `Order ${order.order_number} updated to "${status}" by worker ${worker.name}.`;
        if (status === 'Delivered') {
          managerMsg = `Order ${order.order_number} has been successfully delivered to ${order.shipping_name} by ${worker.name}. Total: ₹${order.total_amount}.`;
        }

        db.prepare(`
          INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
          VALUES (?, 'manager', ?, ?, ?, ?, 0)
        `).run(
          m.id,
          order.id,
          status === 'Delivered' ? 'Delivery Completed' : `Order ${status}`,
          managerMsg,
          notifType
        );
      }
    });

    updateTx();

    const updatedOrder = db.prepare(`
      SELECT o.*, u.name as customer_name, u.phone as customer_phone, w.name as worker_name
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      JOIN users w ON o.delivery_worker_id = w.id
      WHERE o.id = ?
    `).get(order.id);

    // Live Socket Broadcasting
    emitOrderEvent('delivery:status_changed', updatedOrder);
    notifyUser(order.customer_id, {
      title: status === 'Delivered' ? 'Order Delivered!' : `Order Update: ${status}`,
      message: `Your order ${order.order_number} is now ${status}.`,
      order_id: order.id,
      type: status === 'Delivered' ? 'delivery_completed' : 'order_status',
      created_at: new Date().toISOString()
    });

    notifyRole('manager', {
      title: status === 'Delivered' ? 'Delivery Completed' : `Order ${status}`,
      message: `Order ${order.order_number} was marked as ${status} by ${worker.name}.`,
      order_id: order.id,
      type: status === 'Delivered' ? 'delivery_completed' : 'order_status',
      created_at: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: `Delivery status updated to "${status}".`,
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};

// 3. Get Delivery Worker Stats
exports.getDeliveryStats = (req, res, next) => {
  try {
    const workerId = req.user.id;

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_assigned,
        SUM(CASE WHEN order_status = 'Assigned to Delivery Worker' THEN 1 ELSE 0 END) as assigned_pending,
        SUM(CASE WHEN order_status = 'Picked Up' THEN 1 ELSE 0 END) as picked_up,
        SUM(CASE WHEN order_status = 'Out for Delivery' THEN 1 ELSE 0 END) as out_for_delivery,
        SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN order_status = 'Failed Delivery' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN DATE(created_at) = DATE('now') THEN 1 ELSE 0 END) as today_total
      FROM orders
      WHERE delivery_worker_id = ?
    `).get(workerId);

    return res.json({
      success: true,
      stats: {
        total: stats.total_assigned || 0,
        pending: (stats.assigned_pending || 0) + (stats.picked_up || 0),
        out_for_delivery: stats.out_for_delivery || 0,
        completed: stats.completed || 0,
        failed: stats.failed || 0,
        today_total: stats.today_total || 0
      }
    });
  } catch (error) {
    next(error);
  }
};
