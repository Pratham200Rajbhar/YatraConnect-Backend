const express = require('express');
const {
  getBookings,
  getBooking,
  createBooking,
  updateBooking,
  cancelBooking,
  confirmBooking,
  completeBooking,
  getBookingMessages,
  sendBookingMessage,
  getBookingStats,
  getUpcomingBookings,
  getPastBookings
} = require('../controllers/bookingController');
const { protect, authorize, checkOwnership } = require('../middleware/auth');
const { validateBooking, validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// All routes are protected
router.use(protect);

// Customer and organizer routes
router.get('/', validatePagination, getBookings);
router.get('/upcoming', getUpcomingBookings);
router.get('/past', getPastBookings);
router.get('/stats', getBookingStats);
router.get('/:id', validateObjectId(), getBooking);
router.get('/:id/messages', validateObjectId(), getBookingMessages);

// Customer routes
router.post('/', authorize('customer'), validateBooking, createBooking);
router.put('/:id/cancel', authorize('customer'), validateObjectId(), cancelBooking);

// Organizer routes
router.put('/:id/confirm', authorize('organizer'), validateObjectId(), confirmBooking);
router.put('/:id/complete', authorize('organizer'), validateObjectId(), completeBooking);

// Shared routes (customer and organizer)
router.put('/:id', validateObjectId(), checkOwnership(require('../models/Booking')), updateBooking);
router.post('/:id/messages', validateObjectId(), sendBookingMessage);

module.exports = router;
