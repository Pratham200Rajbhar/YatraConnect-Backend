const User = require('../models/User');
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const { asyncHandler } = require('../utils/asyncHandler');
// Socket.IO functionality will be added later when needed

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  // Get user statistics
  const userStats = await User.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get organizer verification statistics
  const organizerStats = await User.aggregate([
    { $match: { role: 'organizer' } },
    {
      $group: {
        _id: '$verificationStatus',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get listing statistics
  const listingStats = await Listing.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);

  // Get monthly revenue
  const monthlyRevenue = await Booking.aggregate([
    { $match: { 'payment.status': 'completed' } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        revenue: { $sum: '$pricing.totalAmount' },
        bookings: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  // Get recent activities
  const recentBookings = await Booking.find()
    .populate('customer', 'firstName lastName')
    .populate('listing', 'title')
    .sort({ createdAt: -1 })
    .limit(5);

  const recentListings = await Listing.find()
    .populate('organizer', 'firstName lastName businessName')
    .sort({ createdAt: -1 })
    .limit(5);

  const pendingApprovals = await Listing.countDocuments({ status: 'pending' });
  const pendingOrganizers = await User.countDocuments({ 
    role: 'organizer', 
    verificationStatus: 'pending' 
  });

  res.status(200).json({
    success: true,
    data: {
      userStats,
      organizerStats,
      listingStats,
      bookingStats,
      monthlyRevenue,
      recentBookings,
      recentListings,
      pendingApprovals,
      pendingOrganizers
    }
  });
});

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
const getSystemStats = asyncHandler(async (req, res) => {
  const totalUsers = await User.countDocuments();
  const totalListings = await Listing.countDocuments();
  const totalBookings = await Booking.countDocuments();
  const totalRevenue = await Booking.aggregate([
    { $match: { 'payment.status': 'completed' } },
    { $group: { _id: null, total: { $sum: '$pricing.totalAmount' } } }
  ]);

  const activeUsers = await User.countDocuments({ isActive: true });
  const approvedListings = await Listing.countDocuments({ status: 'approved' });
  const completedBookings = await Booking.countDocuments({ status: 'completed' });

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      totalListings,
      totalBookings,
      totalRevenue: totalRevenue[0]?.total || 0,
      activeUsers,
      approvedListings,
      completedBookings
    }
  });
});

// @desc    Get all users (Admin view)
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {};

  // Filter by role
  if (req.query.role) {
    query.role = req.query.role;
  }

  // Filter by verification status
  if (req.query.verificationStatus) {
    query.verificationStatus = req.query.verificationStatus;
  }

  // Filter by active status
  if (req.query.isActive !== undefined) {
    query.isActive = req.query.isActive === 'true';
  }

  const users = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    count: users.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { users }
  });
});

// @desc    Get single user (Admin view)
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { user }
  });
});

// @desc    Update user (Admin)
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user }
  });
});

// @desc    Delete user (Admin)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Soft delete - deactivate user
  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully'
  });
});

// @desc    Get all listings (Admin view)
// @route   GET /api/admin/listings
// @access  Private/Admin
const getListings = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {};

  // Filter by status
  if (req.query.status) {
    query.status = req.query.status;
  }

  // Filter by type
  if (req.query.type) {
    query.type = req.query.type;
  }

  // Filter by organizer
  if (req.query.organizer) {
    query.organizer = req.query.organizer;
  }

  const listings = await Listing.find(query)
    .populate('organizer', 'firstName lastName businessName email')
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

// @desc    Get single listing (Admin view)
// @route   GET /api/admin/listings/:id
// @access  Private/Admin
const getListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate('organizer', 'firstName lastName businessName email phone');

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { listing }
  });
});

// @desc    Update listing (Admin)
// @route   PUT /api/admin/listings/:id
// @access  Private/Admin
const updateListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate('organizer', 'firstName lastName businessName email');

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  res.status(200).json({
    success: true,
    message: 'Listing updated successfully',
    data: { listing }
  });
});

// @desc    Delete listing (Admin)
// @route   DELETE /api/admin/listings/:id
// @access  Private/Admin
const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  await listing.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully'
  });
});

// @desc    Approve listing
// @route   PUT /api/admin/listings/:id/approve
// @access  Private/Admin
const approveListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  listing.status = 'approved';
  listing.adminNotes = req.body.adminNotes || '';
  await listing.save();

  // Create notification for organizer
  await Notification.create({
    recipient: listing.organizer,
    type: 'listing_approved',
    title: 'Listing Approved',
    message: `Your listing "${listing.title}" has been approved`,
    data: {
      listingId: listing._id
    }
  });

  res.status(200).json({
    success: true,
    message: 'Listing approved successfully',
    data: { listing }
  });
});

// @desc    Reject listing
// @route   PUT /api/admin/listings/:id/reject
// @access  Private/Admin
const rejectListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  listing.status = 'rejected';
  listing.rejectionReason = req.body.rejectionReason || '';
  listing.adminNotes = req.body.adminNotes || '';
  await listing.save();

  // Create notification for organizer
  await Notification.create({
    recipient: listing.organizer,
    type: 'listing_rejected',
    title: 'Listing Rejected',
    message: `Your listing "${listing.title}" has been rejected`,
    data: {
      listingId: listing._id,
      reason: listing.rejectionReason
    }
  });

  res.status(200).json({
    success: true,
    message: 'Listing rejected successfully',
    data: { listing }
  });
});

// @desc    Get all bookings (Admin view)
// @route   GET /api/admin/bookings
// @access  Private/Admin
const getBookings = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {};

  // Filter by status
  if (req.query.status) {
    query.status = req.query.status;
  }

  // Filter by payment status
  if (req.query.paymentStatus) {
    query['payment.status'] = req.query.paymentStatus;
  }

  // Filter by customer
  if (req.query.customer) {
    query.customer = req.query.customer;
  }

  // Filter by organizer
  if (req.query.organizer) {
    query.organizer = req.query.organizer;
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'firstName lastName email phone')
    .populate('organizer', 'firstName lastName businessName email phone')
    .populate('listing', 'title type category')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Booking.countDocuments(query);

  res.status(200).json({
    success: true,
    count: bookings.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { bookings }
  });
});

// @desc    Get single booking (Admin view)
// @route   GET /api/admin/bookings/:id
// @access  Private/Admin
const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'firstName lastName email phone')
    .populate('organizer', 'firstName lastName businessName email phone')
    .populate('listing', 'title type category location')
    .populate('review');

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { booking }
  });
});

// @desc    Update booking (Admin)
// @route   PUT /api/admin/bookings/:id
// @access  Private/Admin
const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate([
    { path: 'customer', select: 'firstName lastName email phone' },
    { path: 'organizer', select: 'firstName lastName businessName email phone' },
    { path: 'listing', select: 'title type category' }
  ]);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  res.status(200).json({
    success: true,
    message: 'Booking updated successfully',
    data: { booking }
  });
});

// @desc    Get all reviews (Admin view)
// @route   GET /api/admin/reviews
// @access  Private/Admin
const getReviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {};

  // Filter by status
  if (req.query.status) {
    query.status = req.query.status;
  }

  // Filter by rating
  if (req.query.minRating) {
    query['rating.overall'] = { $gte: parseInt(req.query.minRating) };
  }

  const reviews = await Review.find(query)
    .populate('user', 'firstName lastName email')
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

// @desc    Get single review (Admin view)
// @route   GET /api/admin/reviews/:id
// @access  Private/Admin
const getReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
    .populate('user', 'firstName lastName email')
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

// @desc    Update review (Admin)
// @route   PUT /api/admin/reviews/:id
// @access  Private/Admin
const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate([
    { path: 'user', select: 'firstName lastName email' },
    { path: 'listing', select: 'title type category' },
    { path: 'booking', select: 'bookingId' }
  ]);

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  res.status(200).json({
    success: true,
    message: 'Review updated successfully',
    data: { review }
  });
});

// @desc    Delete review (Admin)
// @route   DELETE /api/admin/reviews/:id
// @access  Private/Admin
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return res.status(404).json({
      success: false,
      message: 'Review not found'
    });
  }

  await review.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully'
  });
});

// @desc    Get reports
// @route   GET /api/admin/reports
// @access  Private/Admin
const getReports = asyncHandler(async (req, res) => {
  const { startDate, endDate, type } = req.query;

  let matchQuery = {};

  if (startDate && endDate) {
    matchQuery.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  let reports = {};

  switch (type) {
    case 'revenue':
      reports = await Booking.aggregate([
        { $match: { ...matchQuery, 'payment.status': 'completed' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$pricing.totalAmount' },
            totalBookings: { $sum: 1 },
            averageBookingValue: { $avg: '$pricing.totalAmount' }
          }
        }
      ]);
      break;

    case 'users':
      reports = await User.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]);
      break;

    case 'listings':
      reports = await Listing.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 }
          }
        }
      ]);
      break;

    default:
      // Return all reports
      const revenueReport = await Booking.aggregate([
        { $match: { ...matchQuery, 'payment.status': 'completed' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$pricing.totalAmount' },
            totalBookings: { $sum: 1 }
          }
        }
      ]);

      const userReport = await User.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]);

      const listingReport = await Listing.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 }
          }
        }
      ]);

      reports = {
        revenue: revenueReport,
        users: userReport,
        listings: listingReport
      };
  }

  res.status(200).json({
    success: true,
    data: { reports }
  });
});

// @desc    Send system announcement
// @route   POST /api/admin/announcement
// @access  Private/Admin
const sendSystemAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, priority = 'medium', targetUsers = 'all' } = req.body;

  let recipients = [];

  if (targetUsers === 'all') {
    const users = await User.find({ isActive: true }).select('_id');
    recipients = users.map(user => user._id);
  } else if (targetUsers === 'customers') {
    const users = await User.find({ role: 'customer', isActive: true }).select('_id');
    recipients = users.map(user => user._id);
  } else if (targetUsers === 'organizers') {
    const users = await User.find({ role: 'organizer', isActive: true }).select('_id');
    recipients = users.map(user => user._id);
  }

  // Create notifications
  const notifications = await Notification.sendBulkNotifications(recipients, {
    sender: req.user.id,
    type: 'system_announcement',
    title,
    message,
    priority
  });

  // TODO: Add Socket.IO real-time announcement functionality

  res.status(200).json({
    success: true,
    message: 'System announcement sent successfully',
    data: { 
      recipientsCount: recipients.length,
      notificationsSent: notifications.length
    }
  });
});

module.exports = {
  getDashboardStats,
  getSystemStats,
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
  sendSystemAnnouncement
};
