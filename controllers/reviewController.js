const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { asyncHandler } = require('../utils/asyncHandler');

// @desc    Get all reviews
// @route   GET /api/reviews
// @access  Private
const getReviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  let query = { status: 'approved' };

  // Filter by user
  if (req.query.user) {
    query.user = req.query.user;
  }

  // Filter by listing
  if (req.query.listing) {
    query.listing = req.query.listing;
  }

  // Filter by rating
  if (req.query.minRating) {
    query['rating.overall'] = { $gte: parseInt(req.query.minRating) };
  }

  // Filter by date range
  if (req.query.startDate) {
    query.createdAt = { $gte: new Date(req.query.startDate) };
  }

  if (req.query.endDate) {
    query.createdAt = { ...query.createdAt, $lte: new Date(req.query.endDate) };
  }

  const reviews = await Review.find(query)
    .populate('user', 'firstName lastName avatar')
    .populate('listing', 'title type category')
    .populate('booking', 'bookingId')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Review.countDocuments(query);

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { reviews }
  });
});

// @desc    Get single review
// @route   GET /api/reviews/:id
// @access  Private
const getReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
    .populate('user', 'firstName lastName avatar')
    .populate('listing', 'title type category')
    .populate('booking', 'bookingId')
    .populate('organizerResponse.respondedBy', 'firstName lastName businessName');

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { review }
  });
});

// @desc    Create new review
// @route   POST /api/reviews
// @access  Private/Customer
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, title, comment, images } = req.body;

  // Get booking details
  const booking = await Booking.findById(bookingId)
    .populate('listing', 'organizer');

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to user
  if (booking.customer.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to review this booking'
    });
  }

  // Check if booking is completed
  if (booking.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Can only review completed bookings'
    });
  }

  // Check if review already exists
  const existingReview = await Review.findOne({ booking: bookingId });
  if (existingReview) {
    return res.status(400).json({
      success: false,
      message: 'Review already exists for this booking'
    });
  }

  // Create review
  const reviewData = {
    user: req.user.id,
    listing: booking.listing._id,
    booking: bookingId,
    rating,
    title,
    comment,
    images: images || [],
    isVerified: true // Verified because it's from a completed booking
  };

  const review = await Review.create(reviewData);

  // Update booking with review reference
  booking.review = review._id;
  await booking.save();

  // Populate the review for response
  await review.populate([
    { path: 'user', select: 'firstName lastName avatar' },
    { path: 'listing', select: 'title type category' },
    { path: 'booking', select: 'bookingId' }
  ]);

  // Create notification for organizer
  await require('../models/Notification').create({
    recipient: booking.listing.organizer,
    sender: req.user.id,
    type: 'review_received',
    title: 'New Review Received',
    message: `You have received a new review for ${booking.listing.title}`,
    data: {
      reviewId: review._id,
      listingId: booking.listing._id
    }
  });

  res.status(201).json({
    success: true,
    message: 'Review created successfully',
    data: { review }
  });
});

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private
const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  // Check if review can be updated (within 24 hours of creation)
  const hoursSinceCreation = (Date.now() - review.createdAt) / (1000 * 60 * 60);
  if (hoursSinceCreation > 24) {
    return res.status(400).json({
      success: false,
      message: 'Review can only be updated within 24 hours of creation'
    });
  }

  // Update allowed fields
  const allowedUpdates = ['rating', 'title', 'comment', 'images'];
  const updates = {};

  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updatedReview = await Review.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  ).populate([
    { path: 'user', select: 'firstName lastName avatar' },
    { path: 'listing', select: 'title type category' },
    { path: 'booking', select: 'bookingId' }
  ]);

  res.status(200).json({
    success: true,
    message: 'Review updated successfully',
    data: { review: updatedReview }
  });
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  // Check if review can be deleted (within 24 hours of creation)
  const hoursSinceCreation = (Date.now() - review.createdAt) / (1000 * 60 * 60);
  if (hoursSinceCreation > 24) {
    return res.status(400).json({
      success: false,
      message: 'Review can only be deleted within 24 hours of creation'
    });
  }

  // Remove review reference from booking
  await Booking.findByIdAndUpdate(review.booking, { $unset: { review: 1 } });

  await review.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully'
  });
});

// @desc    Get reviews by listing
// @route   GET /api/reviews/listing/:listingId
// @access  Public
const getReviewsByListing = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {
    listing: req.params.listingId,
    status: 'approved'
  };

  // Filter by rating
  if (req.query.minRating) {
    query['rating.overall'] = { $gte: parseInt(req.query.minRating) };
  }

  // Sort options
  let sort = { createdAt: -1 };
  if (req.query.sort === 'rating_high') {
    sort = { 'rating.overall': -1 };
  } else if (req.query.sort === 'rating_low') {
    sort = { 'rating.overall': 1 };
  } else if (req.query.sort === 'helpful') {
    sort = { 'helpfulVotes.count': -1 };
  }

  const reviews = await Review.find(query)
    .populate('user', 'firstName lastName avatar')
    .populate('organizerResponse.respondedBy', 'firstName lastName businessName')
    .sort(sort)
    .skip(skip)
    .limit(limit);

  const total = await Review.countDocuments(query);

  // Get review statistics
  const stats = await Review.getReviewStats(req.params.listingId);

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { 
      reviews,
      stats: stats[0] || null
    }
  });
});

// @desc    Get reviews by user
// @route   GET /api/reviews/user/:userId
// @access  Public
const getReviewsByUser = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const reviews = await Review.find({
    user: req.params.userId,
    status: 'approved'
  })
    .populate('listing', 'title type category images')
    .populate('booking', 'bookingId')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Review.countDocuments({
    user: req.params.userId,
    status: 'approved'
  });

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { reviews }
  });
});

// @desc    Mark review as helpful
// @route   POST /api/reviews/:id/helpful
// @access  Private
const markReviewHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  await review.markHelpful(req.user.id);

  res.status(200).json({
    success: true,
    message: 'Review helpful status updated',
    data: { 
      helpfulCount: review.helpfulVotes.count,
      isHelpful: review.helpfulVotes.users.includes(req.user.id)
    }
  });
});

// @desc    Add organizer response to review
// @route   POST /api/reviews/:id/response
// @access  Private/Organizer
const addOrganizerResponse = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
    .populate('listing', 'organizer');

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  // Check if user is the organizer of the listing
  if (review.listing.organizer.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to respond to this review'
    });
  }

  // Check if response already exists
  if (review.organizerResponse.response) {
    return res.status(400).json({
      success: false,
      message: 'Response already exists for this review'
    });
  }

  await review.addOrganizerResponse(req.body.response, req.user.id);

  // Create notification for review author
  await require('../models/Notification').create({
    recipient: review.user,
    sender: req.user.id,
    type: 'review_response',
    title: 'Response to Your Review',
    message: `The organizer has responded to your review`,
    data: {
      reviewId: review._id,
      listingId: review.listing._id
    }
  });

  res.status(200).json({
    success: true,
    message: 'Response added successfully',
    data: { review }
  });
});

// @desc    Get review statistics
// @route   GET /api/reviews/stats/:listingId
// @access  Public
const getReviewStats = asyncHandler(async (req, res) => {
  const stats = await Review.getReviewStats(req.params.listingId);

  res.status(200).json({
    success: true,
    data: { stats: stats[0] || null }
  });
});

module.exports = {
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
};
