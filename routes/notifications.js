const express = require('express');
const {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
  createNotification
} = require('../controllers/notificationController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// All routes are protected
router.use(protect);

// User routes
router.get('/', validatePagination, getNotifications);
router.get('/unread-count', getUnreadCount);
router.get('/:id', validateObjectId(), getNotification);
router.put('/:id/read', validateObjectId(), markAsRead);
router.put('/mark-all-read', markAllAsRead);
router.delete('/:id', validateObjectId(), deleteNotification);

// Admin routes
router.post('/', authorize('admin'), createNotification);

module.exports = router;
