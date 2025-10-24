const express = require('express');
const {
  getReviews,
  getReview,
  createReview,
  updateReview,
  deleteReview,
  getReviewsByListing,
  getReviewsByUser,
  markReviewHelpful,
  addOrganizerResponse,
  getReviewStats
} = require('../controllers/reviewController');
const { protect, authorize, checkOwnership } = require('../middleware/auth');
const { validateReview, validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// Public routes
router.get('/listing/:listingId', validateObjectId('listingId'), getReviewsByListing);
router.get('/user/:userId', validateObjectId('userId'), getReviewsByUser);
router.get('/stats/:listingId', validateObjectId('listingId'), getReviewStats);

// Protected routes
router.use(protect);

// Customer routes
router.get('/', validatePagination, getReviews);
router.get('/:id', validateObjectId(), getReview);
router.post('/', validateReview, createReview);
router.put('/:id', validateObjectId(), checkOwnership(require('../models/Review')), updateReview);
router.delete('/:id', validateObjectId(), checkOwnership(require('../models/Review')), deleteReview);
router.post('/:id/helpful', validateObjectId(), markReviewHelpful);

// Organizer routes
router.post('/:id/response', authorize('organizer'), validateObjectId(), addOrganizerResponse);

module.exports = router;
