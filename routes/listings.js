const express = require('express');
const {
  getListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  uploadListingImages,
  searchListings,
  getListingStats,
  getFeaturedListings,
  getListingsByCategory,
  getListingsByLocation
} = require('../controllers/listingController');
const { protect, authorize, requireVerification, checkOwnership } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validateListing, validateSearch, validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// Public routes
router.get('/search', validateSearch, searchListings);
router.get('/featured', getFeaturedListings);
router.get('/category/:category', getListingsByCategory);
router.get('/location/:city', getListingsByLocation);
router.get('/:id', validateObjectId(), getListing);

// Protected routes
router.use(protect);

// Customer and organizer routes
router.get('/', validatePagination, getListings);

// Organizer routes
router.post('/', authorize('organizer'), requireVerification, validateListing, createListing);
router.put('/:id', authorize('organizer'), requireVerification, validateObjectId(), checkOwnership(require('../models/Listing')), updateListing);
router.delete('/:id', authorize('organizer'), requireVerification, validateObjectId(), checkOwnership(require('../models/Listing')), deleteListing);
router.post('/:id/upload-images', authorize('organizer'), requireVerification, validateObjectId(), checkOwnership(require('../models/Listing')), upload.array('images', 10), uploadListingImages);
router.get('/:id/stats', authorize('organizer'), requireVerification, validateObjectId(), checkOwnership(require('../models/Listing')), getListingStats);

module.exports = router;
