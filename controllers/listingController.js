const cloudinary = require('cloudinary').v2;
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { asyncHandler } = require('../utils/asyncHandler');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// @desc    Get all listings
// @route   GET /api/listings
// @access  Private
const getListings = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  let query = {};

  // If user is organizer, show only their listings
  if (req.user.role === 'organizer') {
    query.organizer = req.user.id;
  } else if (req.user.role === 'admin') {
    // Admin can see all listings
    if (req.query.status) {
      query.status = req.query.status;
    }
  } else {
    // Customers can only see approved listings
    query.status = 'approved';
    query.isActive = true;
  }

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  // Filter by category
  if (req.query.category) {
    query.category = req.query.category;
  }

  // Filter by location
  if (req.query.city) {
    query['location.city'] = new RegExp(req.query.city, 'i');
  }

  // Filter by price range
  if (req.query.minPrice || req.query.maxPrice) {
    query['pricing.basePrice'] = {};
    if (req.query.minPrice) {
      query['pricing.basePrice'].$gte = parseInt(req.query.minPrice);
    }
    if (req.query.maxPrice) {
      query['pricing.basePrice'].$lte = parseInt(req.query.maxPrice);
    }
  }

  const listings = await Listing.find(query)
    .populate('organizer', 'firstName lastName businessName avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Listing.countDocuments(query);

  res.status(200).json({
    success: true,
    count: listings.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { listings }
  });
});

// @desc    Get single listing
// @route   GET /api/listings/:id
// @access  Public
const getListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate('organizer', 'firstName lastName businessName avatar businessType verificationStatus');

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  // Check if listing is approved (for non-organizer, non-admin users)
  if (req.user && req.user.role !== 'organizer' && req.user.role !== 'admin') {
    if (listing.status !== 'approved' || !listing.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }
  }

  // Increment view count
  listing.stats.viewCount += 1;
  await listing.save();

  res.status(200).json({
    success: true,
    data: { listing }
  });
});

// @desc    Create new listing
// @route   POST /api/listings
// @access  Private/Organizer
const createListing = asyncHandler(async (req, res) => {
  // Add organizer to request body
  req.body.organizer = req.user.id;

  // Set status based on organizer verification
  if (req.user.verificationStatus === 'approved') {
    req.body.status = 'pending'; // Will be reviewed by admin
  } else {
    req.body.status = 'draft'; // Organizer needs to be verified first
  }

  const listing = await Listing.create(req.body);

  res.status(201).json({
    success: true,
    message: 'Listing created successfully',
    data: { listing }
  });
});

// @desc    Update listing
// @route   PUT /api/listings/:id
// @access  Private/Organizer
const updateListing = asyncHandler(async (req, res) => {
  let listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  // If listing is approved, set status back to pending for review
  if (listing.status === 'approved' && req.body.status !== 'approved') {
    req.body.status = 'pending';
  }

  listing = await Listing.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    message: 'Listing updated successfully',
    data: { listing }
  });
});

// @desc    Delete listing
// @route   DELETE /api/listings/:id
// @access  Private/Organizer
const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  // Check if listing has active bookings
  const activeBookings = await Booking.countDocuments({
    listing: req.params.id,
    status: { $in: ['pending', 'confirmed'] }
  });

  if (activeBookings > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete listing with active bookings'
    });
  }

  await listing.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully'
  });
});

// @desc    Upload listing images
// @route   POST /api/listings/:id/upload-images
// @access  Private/Organizer
const uploadListingImages = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please upload at least one image'
    });
  }

  try {
    const uploadedImages = [];

    for (const file of req.files) {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'yatraconnect/listings',
        width: 1200,
        height: 800,
        crop: 'fill',
        quality: 'auto'
      });

      uploadedImages.push({
        url: result.secure_url,
        alt: file.originalname,
        isPrimary: uploadedImages.length === 0 // First image is primary
      });
    }

    // Add new images to existing ones
    listing.images.push(...uploadedImages);
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Images uploaded successfully',
      data: { images: uploadedImages }
    });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Image upload failed'
    });
  }
});

// @desc    Search listings
// @route   GET /api/listings/search
// @access  Public
const searchListings = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  let query = {
    status: 'approved',
    isActive: true
  };

  // Text search
  if (req.query.q) {
    query.$text = { $search: req.query.q };
  }

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  // Filter by category
  if (req.query.category) {
    query.category = req.query.category;
  }

  // Filter by location
  if (req.query.city) {
    query['location.city'] = new RegExp(req.query.city, 'i');
  }

  if (req.query.state) {
    query['location.state'] = new RegExp(req.query.state, 'i');
  }

  // Filter by price range
  if (req.query.minPrice || req.query.maxPrice) {
    query['pricing.basePrice'] = {};
    if (req.query.minPrice) {
      query['pricing.basePrice'].$gte = parseInt(req.query.minPrice);
    }
    if (req.query.maxPrice) {
      query['pricing.basePrice'].$lte = parseInt(req.query.maxPrice);
    }
  }

  // Filter by date range (for events)
  if (req.query.startDate) {
    query['eventDetails.startDate'] = { $gte: new Date(req.query.startDate) };
  }

  if (req.query.endDate) {
    query['eventDetails.endDate'] = { $lte: new Date(req.query.endDate) };
  }

  // Filter by amenities
  if (req.query.amenities) {
    const amenities = req.query.amenities.split(',');
    query.amenities = { $in: amenities };
  }

  // Sort options
  let sort = {};
  if (req.query.sort) {
    switch (req.query.sort) {
      case 'price_low':
        sort = { 'pricing.basePrice': 1 };
        break;
      case 'price_high':
        sort = { 'pricing.basePrice': -1 };
        break;
      case 'rating':
        sort = { 'stats.averageRating': -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      case 'popular':
        sort = { 'stats.viewCount': -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }
  } else {
    sort = { createdAt: -1 };
  }

  const listings = await Listing.find(query)
    .populate('organizer', 'firstName lastName businessName avatar')
    .sort(sort)
    .skip(skip)
    .limit(limit);

  const total = await Listing.countDocuments(query);

  res.status(200).json({
    success: true,
    count: listings.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { listings }
  });
});

// @desc    Get featured listings
// @route   GET /api/listings/featured
// @access  Public
const getFeaturedListings = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 8;

  const listings = await Listing.find({
    status: 'approved',
    isActive: true,
    'stats.averageRating': { $gte: 4 }
  })
    .populate('organizer', 'firstName lastName businessName avatar')
    .sort({ 'stats.viewCount': -1, 'stats.averageRating': -1 })
    .limit(limit);

  res.status(200).json({
    success: true,
    count: listings.length,
    data: { listings }
  });
});

// @desc    Get listings by category
// @route   GET /api/listings/category/:category
// @access  Public
const getListingsByCategory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const listings = await Listing.find({
    category: req.params.category,
    status: 'approved',
    isActive: true
  })
    .populate('organizer', 'firstName lastName businessName avatar')
    .sort({ 'stats.averageRating': -1 })
    .skip(skip)
    .limit(limit);

  const total = await Listing.countDocuments({
    category: req.params.category,
    status: 'approved',
    isActive: true
  });

  res.status(200).json({
    success: true,
    count: listings.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { listings }
  });
});

// @desc    Get listings by location
// @route   GET /api/listings/location/:city
// @access  Public
const getListingsByLocation = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const listings = await Listing.find({
    'location.city': new RegExp(req.params.city, 'i'),
    status: 'approved',
    isActive: true
  })
    .populate('organizer', 'firstName lastName businessName avatar')
    .sort({ 'stats.averageRating': -1 })
    .skip(skip)
    .limit(limit);

  const total = await Listing.countDocuments({
    'location.city': new RegExp(req.params.city, 'i'),
    status: 'approved',
    isActive: true
  });

  res.status(200).json({
    success: true,
    count: listings.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { listings }
  });
});

// @desc    Get listing statistics
// @route   GET /api/listings/:id/stats
// @access  Private/Organizer
const getListingStats = asyncHandler(async (req, res) => {
  const listingId = req.params.id;

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    { $match: { listing: listingId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);

  // Get monthly bookings
  const monthlyBookings = await Booking.aggregate([
    { $match: { listing: listingId } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        bookings: { $sum: 1 },
        revenue: { $sum: '$pricing.totalAmount' }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  // Get review statistics
  const reviewStats = await Review.aggregate([
    { $match: { listing: listingId, status: 'approved' } },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: '$rating.overall' },
        ratingDistribution: {
          $push: '$rating.overall'
        }
      }
    }
  ]);

  // Get listing details
  const listing = await Listing.findById(listingId).select('title stats');

  res.status(200).json({
    success: true,
    data: {
      listing,
      bookingStats,
      monthlyBookings,
      reviewStats: reviewStats[0] || { totalReviews: 0, averageRating: 0 }
    }
  });
});

module.exports = {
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
};
