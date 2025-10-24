const express = require('express');
const {
  getDashboardStats,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getListings,
  getListing,
  updateListing,
  deleteListing,
  approveListing,
  rejectListing,
  getBookings,
  getBooking,
  updateBooking,
  getReviews,
  getReview,
  updateReview,
  deleteReview,
  getReports,
  getSystemStats,
  sendSystemAnnouncement
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// All routes are protected and admin only
router.use(protect);
router.use(authorize('admin'));

// Dashboard
router.get('/dashboard', getDashboardStats);
router.get('/stats', getSystemStats);

// User management
router.get('/users', validatePagination, getUsers);
router.get('/users/:id', validateObjectId(), getUser);
router.put('/users/:id', validateObjectId(), updateUser);
router.delete('/users/:id', validateObjectId(), deleteUser);

// Listing management
router.get('/listings', validatePagination, getListings);
router.get('/listings/:id', validateObjectId(), getListing);
router.put('/listings/:id', validateObjectId(), updateListing);
router.delete('/listings/:id', validateObjectId(), deleteListing);
router.put('/listings/:id/approve', validateObjectId(), approveListing);
router.put('/listings/:id/reject', validateObjectId(), rejectListing);

// Booking management
router.get('/bookings', validatePagination, getBookings);
router.get('/bookings/:id', validateObjectId(), getBooking);
router.put('/bookings/:id', validateObjectId(), updateBooking);

// Review management
router.get('/reviews', validatePagination, getReviews);
router.get('/reviews/:id', validateObjectId(), getReview);
router.put('/reviews/:id', validateObjectId(), updateReview);
router.delete('/reviews/:id', validateObjectId(), deleteReview);

// Reports
router.get('/reports', getReports);

// System
router.post('/announcement', sendSystemAnnouncement);

module.exports = router;
