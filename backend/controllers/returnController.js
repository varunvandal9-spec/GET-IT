const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/db');
const { notifyUser, notifyRole } = require('../services/socketService');

const RETURN_UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'returns');
const MAX_BYTES = 5 * 1024 * 1024;

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return 'png';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

function generateRequestNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `RET-${y}${m}${d}-${crypto.randomInt(10000, 99999)}`;
}

// 1. Upload supporting photo for return/exchange
exports.uploadReturnPhoto = (req, res, next) => {
  try {
    const { dataUrl } = req.body;
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ success: false, message: 'Image data is required.' });
    }
    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({ success: false, message: 'Only valid JPEG, PNG, or WebP photos are allowed.' });
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > MAX_BYTES) {
      return res.status(413).json({ success: false, message: 'Photo exceeds maximum allowed size of 5 MB.' });
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      return res.status(400).json({ success: false, message: 'File failed image signature verification.' });
    }
    fs.mkdirSync(RETURN_UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(RETURN_UPLOAD_DIR, filename), buffer);
    return res.status(201).json({
      success: true,
      url: `/uploads/returns/${filename}`
    });
  } catch (error) {
    next(error);
  }
};

// 2. Customer: Submit 7-day Return / Exchange Request
exports.createReturnRequest = (req, res, next) => {
  try {
    const { order_id, order_item_id, request_type, reason, comments = '', photos = [], replacement_variant = '' } = req.body;

    if (!order_id || !order_item_id || !['return', 'exchange'].includes(request_type) || !reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order, product item, request type (return/exchange), and reason are required.'
      });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?').get(order_id, req.user.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found for your account.' });
    }
    if (order.order_status !== 'Delivered') {
      return res.status(400).json({ success: false, message: 'Returns or exchanges can only be requested for delivered orders.' });
    }

    const item = db.prepare(`
      SELECT oi.*, p.return_eligible, p.return_window_days, p.return_policy_note
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.id = ? AND oi.order_id = ?
    `).get(order_item_id, order.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Order item not found.' });
    }

    if (item.return_eligible === 0) {
      return res.status(400).json({
        success: false,
        message: item.return_policy_note || 'This product is not eligible for return or exchange.'
      });
    }

    const windowDays = Number(item.return_window_days || 7);
    const deliveredRef = order.delivered_at || order.updated_at;
    const deliveredMs = new Date(deliveredRef + (String(deliveredRef).endsWith('Z') ? '' : 'Z')).getTime();
    const ageDays = (Date.now() - deliveredMs) / (1000 * 60 * 60 * 24);
    if (ageDays > windowDays) {
      return res.status(400).json({
        success: false,
        message: `The ${windowDays}-day ${request_type} window for this delivered item has expired.`
      });
    }

    const existing = db.prepare(`
      SELECT id, request_number, status FROM return_requests
      WHERE order_item_id = ? AND status != 'Rejected'
    `).get(item.id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A ${request_type} request (${existing.request_number}) is already active for this item (Status: ${existing.status}).`
      });
    }

    const cleanPhotos = Array.isArray(photos)
      ? photos.filter((u) => typeof u === 'string' && u.startsWith('/uploads/returns/')).slice(0, 5)
      : [];

    const requestNumber = generateRequestNumber();
    const refundStatus = request_type === 'return' ? 'pending' : 'not_applicable';
    const refundAmount = request_type === 'return' ? Number(item.subtotal || 0) : 0;

    const result = db.transaction(() => {
      const ins = db.prepare(`
        INSERT INTO return_requests (
          request_number, order_id, order_item_id, product_id, user_id,
          request_type, reason, comments, photos, replacement_variant,
          status, pickup_status, refund_status, refund_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Requested', 'pending', ?, ?)
      `).run(
        requestNumber,
        order.id,
        item.id,
        item.product_id,
        req.user.id,
        request_type,
        String(reason).trim(),
        String(comments || '').trim(),
        JSON.stringify(cleanPhotos),
        String(replacement_variant || '').trim() || null,
        refundStatus,
        refundAmount
      );

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, ?, ?, ?, ?, 'customer')
      `).run(
        order.id,
        request_type === 'return' ? 'Return Requested' : 'Exchange Requested',
        `${request_type === 'return' ? 'Return' : 'Exchange'} Request Submitted (${requestNumber})`,
        `Item: ${item.product_name} • Reason: ${String(reason).trim()}`,
        req.user.id
      );

      const managers = db.prepare("SELECT id FROM users WHERE role = 'manager' AND status = 'active'").all();
      const insNotif = db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'manager', ?, ?, ?, 'order_status', 0)
      `);
      for (const m of managers) {
        insNotif.run(
          m.id,
          order.id,
          `New ${request_type === 'return' ? 'Return' : 'Exchange'} Request`,
          `${requestNumber} submitted for Order ${order.order_number} (${item.product_name}).`
        );
      }

      return ins.lastInsertRowid;
    })();

    notifyRole('manager', {
      title: `New ${request_type === 'return' ? 'Return' : 'Exchange'} Request`,
      message: `${requestNumber} for Order ${order.order_number}.`,
      order_id: order.id,
      type: 'order_status',
      created_at: new Date().toISOString()
    });

    const created = db.prepare('SELECT * FROM return_requests WHERE id = ?').get(result);
    return res.status(201).json({
      success: true,
      message: `${request_type === 'return' ? 'Return' : 'Exchange'} request ${requestNumber} submitted successfully.`,
      request: { ...created, photos: cleanPhotos }
    });
  } catch (error) {
    next(error);
  }
};

// 3. Customer: List My Return & Exchange Requests
exports.getMyReturns = (req, res, next) => {
  try {
    const rows = db.prepare(`
      SELECT rr.*, o.order_number, o.payment_method, o.payment_status,
             oi.product_name, oi.product_image, oi.quantity, oi.price
      FROM return_requests rr
      JOIN orders o ON rr.order_id = o.id
      JOIN order_items oi ON rr.order_item_id = oi.id
      WHERE rr.user_id = ?
      ORDER BY rr.created_at DESC, rr.id DESC
    `).all(req.user.id).map((r) => ({
      ...r,
      photos: r.photos ? JSON.parse(r.photos) : []
    }));

    return res.json({ success: true, returns: rows });
  } catch (error) {
    next(error);
  }
};

// 4. Admin: List All Return & Exchange Requests
exports.listAllReturns = (req, res, next) => {
  try {
    const { status } = req.query;
    const where = status && status !== 'all' ? 'WHERE rr.status = ?' : '';
    const params = status && status !== 'all' ? [status] : [];

    const rows = db.prepare(`
      SELECT rr.*, o.order_number, o.payment_method, o.payment_status, o.razorpay_payment_id,
             oi.product_name, oi.product_image, oi.quantity, oi.price,
             u.name as customer_name, u.email as customer_email, u.phone as customer_phone
      FROM return_requests rr
      JOIN orders o ON rr.order_id = o.id
      JOIN order_items oi ON rr.order_item_id = oi.id
      JOIN users u ON rr.user_id = u.id
      ${where}
      ORDER BY rr.created_at DESC, rr.id DESC
    `).all(...params).map((r) => ({
      ...r,
      photos: r.photos ? JSON.parse(r.photos) : []
    }));

    return res.json({ success: true, returns: rows });
  } catch (error) {
    next(error);
  }
};

// 5. Admin: Approve / Reject / Update Pickup / Update Refund Status
exports.updateReturnRequest = (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, admin_note, pickup_status, refund_status, refund_reference_id } = req.body;

    const existing = db.prepare('SELECT * FROM return_requests WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Return request not found.' });
    }

    const validStatuses = [
      'Requested', 'Approved', 'Rejected', 'Pickup Scheduled', 'Picked Up',
      'Received', 'Replacement Shipped', 'Refund Initiated', 'Refund Completed', 'Completed'
    ];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid return status.' });
    }

    // Strict rule: Refund can ONLY be marked completed with an actual provider reference ID
    const targetRefundStatus = refund_status || (status === 'Refund Completed' ? 'completed' : existing.refund_status);
    const cleanRef = (refund_reference_id !== undefined ? String(refund_reference_id).trim() : (existing.refund_reference_id || ''));
    if (targetRefundStatus === 'completed' && !cleanRef) {
      return res.status(400).json({
        success: false,
        message: 'A verified payment-provider refund reference ID is required before marking a refund as completed.'
      });
    }

    const nextStatus = status || existing.status;
    db.transaction(() => {
      db.prepare(`
        UPDATE return_requests SET
          status = ?,
          admin_note = COALESCE(?, admin_note),
          pickup_status = COALESCE(?, pickup_status),
          refund_status = ?,
          refund_reference_id = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        nextStatus,
        admin_note !== undefined ? String(admin_note).trim() : null,
        pickup_status || null,
        targetRefundStatus,
        cleanRef || null,
        existing.id
      );

      if (targetRefundStatus === 'completed' && existing.request_type === 'return') {
        db.prepare("UPDATE orders SET payment_status = 'refunded', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(existing.order_id);
      }

      db.prepare(`
        INSERT INTO tracking_events (order_id, status, title, description, actor_id, actor_role)
        VALUES (?, ?, ?, ?, ?, 'manager')
      `).run(
        existing.order_id,
        nextStatus,
        `${existing.request_type === 'return' ? 'Return' : 'Exchange'} ${nextStatus} (${existing.request_number})`,
        admin_note ? String(admin_note).trim() : (cleanRef ? `Refund Ref: ${cleanRef}` : `Updated by admin.`),
        req.user.id
      );

      db.prepare(`
        INSERT INTO notifications (user_id, role, order_id, title, message, type, is_read)
        VALUES (?, 'customer', ?, ?, ?, 'order_status', 0)
      `).run(
        existing.user_id,
        existing.order_id,
        `${existing.request_type === 'return' ? 'Return' : 'Exchange'} Update: ${nextStatus}`,
        `Request ${existing.request_number} is now "${nextStatus}".${admin_note ? ` Note: ${admin_note}` : ''}`
      );
    })();

    notifyUser(existing.user_id, {
      title: `${existing.request_type === 'return' ? 'Return' : 'Exchange'} Update`,
      message: `Request ${existing.request_number} is now "${nextStatus}".`,
      order_id: existing.order_id,
      type: 'order_status',
      created_at: new Date().toISOString()
    });

    const updated = db.prepare('SELECT * FROM return_requests WHERE id = ?').get(existing.id);
    return res.json({
      success: true,
      message: `Request ${existing.request_number} updated to "${nextStatus}".`,
      request: { ...updated, photos: updated.photos ? JSON.parse(updated.photos) : [] }
    });
  } catch (error) {
    next(error);
  }
};
