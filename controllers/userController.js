const cloudinary = require('cloudinary').v2;
const User = require('../models/User');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const Review = require('../models/Review');
const { asyncHandler } = require('../utils/asyncHandler');
const { sendEmail } = require('../utils/email');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// @desc    Get all users (Admin only)
// @route   GET /api/users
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

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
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

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
const updateUser = asyncHandler(async (req, res) => {
  const fieldsToUpdate = {
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    phone: req.body.phone,
    preferences: req.body.preferences
  };

  // Add organizer-specific fields if user is organizer
  if (req.user.role === 'organizer') {
    fieldsToUpdate.businessName = req.body.businessName;
    fieldsToUpdate.businessType = req.body.businessType;
    fieldsToUpdate.businessAddress = req.body.businessAddress;
  }

  // Admin can update additional fields
  if (req.user.role === 'admin') {
    fieldsToUpdate.isActive = req.body.isActive;
    fieldsToUpdate.verificationStatus = req.body.verificationStatus;
    fieldsToUpdate.adminNotes = req.body.adminNotes;
  }

  const user = await User.findByIdAndUpdate(req.params.id, fieldsToUpdate, {
    new: true,
    runValidators: true
  }).select('-password');

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user }
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Soft delete - deactivate user instead of deleting
  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully'
  });
});

// @desc    Upload user avatar
// @route   POST /api/users/upload-avatar
// @access  Private
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please upload an image file'
    });
  }

  try {
    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'yatraconnect/avatars',
      width: 500,
      height: 500,
      crop: 'fill',
      quality: 'auto'
    });

    // Update user avatar
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: result.secure_url },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: { user }
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Avatar upload failed'
    });
  }
});

// @desc    Get organizer applications (Admin only)
// @route   GET /api/users/organizer-applications
// @access  Private/Admin
const getOrganizerApplications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = {
    role: 'organizer',
    verificationStatus: req.query.status || 'pending'
  };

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

// @desc    Approve organizer
// @route   PUT /api/users/approve-organizer/:id
// @access  Private/Admin
const approveOrganizer = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (user.role !== 'organizer') {
    return res.status(400).json({
      success: false,
      message: 'User is not an organizer'
    });
  }

  user.verificationStatus = 'approved';
  user.adminNotes = req.body.adminNotes || '';
  await user.save();

  // Send approval email
  try {
    await sendEmail({
      email: user.email,
      subject: 'Organizer Application Approved - YatraConnect',
      message: `
        <h2>Congratulations!</h2>
        <p>Hi ${user.firstName},</p>
        <p>Your organizer application has been approved. You can now start creating and managing your listings on YatraConnect.</p>
        <p>Welcome to the YatraConnect partner community!</p>
        <p>Best regards,<br>The YatraConnect Team</p>
      `
    });
  } catch (error) {
    console.error('Email sending error:', error);
  }

  res.status(200).json({
    success: true,
    message: 'Organizer approved successfully',
    data: { user }
  });
});

// @desc    Reject organizer
// @route   PUT /api/users/reject-organizer/:id
// @access  Private/Admin
const rejectOrganizer = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (user.role !== 'organizer') {
    return res.status(400).json({
      success: false,
      message: 'User is not an organizer'
    });
  }

  user.verificationStatus = 'rejected';
  user.adminNotes = req.body.adminNotes || '';
  await user.save();

  // Send rejection email
  try {
    await sendEmail({
      email: user.email,
      subject: 'Organizer Application Update - YatraConnect',
      message: `
        <h2>Application Update</h2>
        <p>Hi ${user.firstName},</p>
        <p>Thank you for your interest in becoming a YatraConnect organizer. After careful review, we are unable to approve your application at this time.</p>
        <p>Reason: ${req.body.rejectionReason || 'Please contact support for more information.'}</p>
        <p>You can reapply in the future with updated information.</p>
        <p>Best regards,<br>The YatraConnect Team</p>
      `
    });
  } catch (error) {
    console.error('Email sending error:', error);
  }

  res.status(200).json({
    success: true,
    message: 'Organizer rejected successfully',
    data: { user }
  });
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
const getUserStats = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    { $match: { customer: userId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);

  // Get review statistics
  const reviewStats = await Review.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: '$rating.overall' }
      }
    }
  ]);

  // Get favorite categories
  const favoriteCategories = await Booking.aggregate([
    { $match: { customer: userId } },
    {
      $lookup: {
        from: 'listings',
        localField: 'listing',
        foreignField: '_id',
        as: 'listing'
      }
    },
    { $unwind: '$listing' },
    {
      $group: {
        _id: '$listing.category',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 5 }
  ]);

  res.status(200).json({
    success: true,
    data: {
      bookingStats,
      reviewStats: reviewStats[0] || { totalReviews: 0, averageRating: 0 },
      favoriteCategories
    }
  });
});

// @desc    Get organizer statistics
// @route   GET /api/users/organizer-stats
// @access  Private/Organizer
const getOrganizerStats = asyncHandler(async (req, res) => {
  const organizerId = req.user.id;

  // Get listing statistics
  const listingStats = await Listing.aggregate([
    { $match: { organizer: organizerId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Get booking statistics
  const bookingStats = await Booking.aggregate([
    { $match: { organizer: organizerId } },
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
    { $match: { organizer: organizerId, status: 'completed' } },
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

  // Get top performing listings
  const topListings = await Listing.aggregate([
    { $match: { organizer: organizerId } },
    {
      $lookup: {
        from: 'bookings',
        localField: '_id',
        foreignField: 'listing',
        as: 'bookings'
      }
    },
    {
      $addFields: {
        totalBookings: { $size: '$bookings' },
        totalRevenue: { $sum: '$bookings.pricing.totalAmount' }
      }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 5 },
    { $project: { title: 1, totalBookings: 1, totalRevenue: 1, stats: 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      listingStats,
      bookingStats,
      monthlyRevenue,
      topListings
    }
  });
});

module.exports = {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  uploadAvatar,
  getOrganizerApplications,
  approveOrganizer,
  rejectOrganizer,
  getUserStats,
  getOrganizerStats
};
