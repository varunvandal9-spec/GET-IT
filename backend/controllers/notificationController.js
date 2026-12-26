const db = require('../config/db');

// 1. Get User's Notifications
exports.getNotifications = (req, res, next) => {
  try {
    const user = req.user;
    const { limit = 30 } = req.query;

    const notifications = db.prepare(`
      SELECT n.*, o.order_number
      FROM notifications n
      LEFT JOIN orders o ON n.order_id = o.id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT ?
    `).all(user.id, parseInt(limit, 10));

    const unreadCount = db.prepare(`
      SELECT COUNT(*) as count 
      FROM notifications 
      WHERE user_id = ? AND is_read = 0
    `).get(user.id).count;

    return res.json({
      success: true,
      notifications,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

// 2. Mark Single Notification as Read
exports.markAsRead = (req, res, next) => {
  try {
    const user = req.user;
    const { id } = req.params;

    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(id, user.id);

    return res.json({
      success: true,
      message: 'Notification marked as read.'
    });
  } catch (error) {
    next(error);
  }
};

// 3. Mark All Notifications as Read
exports.markAllAsRead = (req, res, next) => {
  try {
    const user = req.user;

    db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(user.id);

    return res.json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (error) {
    next(error);
  }
};
