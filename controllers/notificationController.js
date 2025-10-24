const Notification = require('../models/Notification');
const User = require('../models/User');
const { asyncHandler } = require('../utils/asyncHandler');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const query = { recipient: req.user.id };

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  // Filter by read status
  if (req.query.isRead !== undefined) {
    query.isRead = req.query.isRead === 'true';
  }

  // Filter by priority
  if (req.query.priority) {
    query.priority = req.query.priority;
  }

  const notifications = await Notification.find(query)
    .populate('sender', 'firstName lastName avatar businessName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Notification.countDocuments(query);

  res.status(200).json({
    success: true,
    count: notifications.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { notifications }
  });
});

// @desc    Get single notification
// @route   GET /api/notifications/:id
// @access  Private
const getNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id)
    .populate('sender', 'firstName lastName avatar businessName');

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  // Check if notification belongs to user
  if (notification.recipient.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this notification'
    });
  }

  // Mark as read if not already read
  if (!notification.isRead) {
    await notification.markAsRead();
  }

  res.status(200).json({
    success: true,
    data: { notification }
  });
});

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  // Check if notification belongs to user
  if (notification.recipient.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this notification'
    });
  }

  await notification.markAsRead();

  res.status(200).json({
    success: true,
    message: 'Notification marked as read'
  });
});

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/mark-all-read
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.markAllAsRead(req.user.id);

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    data: { modifiedCount: result.modifiedCount }
  });
});

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }

  // Check if notification belongs to user
  if (notification.recipient.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this notification'
    });
  }

  await notification.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully'
  });
});

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.getUnreadCount(req.user.id);

  res.status(200).json({
    success: true,
    data: { unreadCount: count }
  });
});

// @desc    Create notification (Admin only)
// @route   POST /api/notifications
// @access  Private/Admin
const createNotification = asyncHandler(async (req, res) => {
  const { recipients, type, title, message, data, priority = 'medium' } = req.body;

  if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Recipients array is required'
    });
  }

  // Validate recipients exist
  const validRecipients = await User.find({
    _id: { $in: recipients }
  }).select('_id');

  if (validRecipients.length !== recipients.length) {
    return res.status(400).json({
      success: false,
      message: 'Some recipients are invalid'
    });
  }

  // Create notifications
  const notifications = await Notification.sendBulkNotifications(recipients, {
    sender: req.user.id,
    type,
    title,
    message,
    data,
    priority
  });

  res.status(201).json({
    success: true,
    message: 'Notifications created successfully',
    data: { 
      count: notifications.length,
      notifications: notifications.map(n => ({
        id: n._id,
        recipient: n.recipient
      }))
    }
  });
});

module.exports = {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
  createNotification
};
