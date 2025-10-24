const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { asyncHandler } = require('../utils/asyncHandler');
const { sendBookingConfirmation } = require('../utils/email');

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private
const getBookings = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  let query = {};

  // Filter by user role
  if (req.user.role === 'customer') {
    query.customer = req.user.id;
  } else if (req.user.role === 'organizer') {
    query.organizer = req.user.id;
  } else if (req.user.role === 'admin') {
    // Admin can see all bookings
    if (req.query.customer) {
      query.customer = req.query.customer;
    }
    if (req.query.organizer) {
      query.organizer = req.query.organizer;
    }
  }

  // Filter by status
  if (req.query.status) {
    query.status = req.query.status;
  }

  // Filter by payment status
  if (req.query.paymentStatus) {
    query['payment.status'] = req.query.paymentStatus;
  }

  // Filter by date range
  if (req.query.startDate) {
    query['bookingDetails.startDate'] = { $gte: new Date(req.query.startDate) };
  }

  if (req.query.endDate) {
    query['bookingDetails.endDate'] = { $lte: new Date(req.query.endDate) };
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'firstName lastName email phone')
    .populate('organizer', 'firstName lastName businessName email phone')
    .populate('listing', 'title type category location pricing')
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

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'firstName lastName email phone avatar')
    .populate('organizer', 'firstName lastName businessName email phone avatar')
    .populate('listing', 'title type category location pricing images organizer')
    .populate('review');

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if user has access to this booking
  const isCustomer = booking.customer._id.toString() === req.user.id;
  const isOrganizer = booking.organizer._id.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isOrganizer && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this booking'
    });
  }

  res.status(200).json({
    success: true,
    data: { booking }
  });
});

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private/Customer
const createBooking = asyncHandler(async (req, res) => {
  const { listing, listingId, startDate, endDate, quantity, guests, specialRequests } = req.body;
  
  // Use listing or listingId (for backward compatibility)
  const targetListingId = listing || listingId;

  // Get listing details
  const listingData = await Listing.findById(targetListingId);
  if (!listingData) {
    return res.status(404).json({
      success: false,
      message: 'Listing not found'
    });
  }

  // Check if listing is available
  if (listingData.status !== 'approved' || !listingData.isActive) {
    return res.status(400).json({
      success: false,
      message: 'Listing is not available for booking'
    });
  }

  // Check availability
  const isAvailable = listingData.checkAvailability(new Date(startDate), new Date(endDate), quantity);
  if (!isAvailable) {
    return res.status(400).json({
      success: false,
      message: 'Listing is not available for the selected dates'
    });
  }

  // Calculate pricing
  const duration = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
  let basePrice = listingData.pricing.basePrice;

  // Adjust price based on pricing type
  switch (listingData.pricing.pricingType) {
    case 'per_night':
      basePrice = basePrice * duration;
      break;
    case 'per_person':
      basePrice = basePrice * quantity;
      break;
    case 'per_booking':
      // Base price is already per booking
      break;
    case 'per_hour':
      basePrice = basePrice * (duration * 24);
      break;
    case 'per_day':
      basePrice = basePrice * duration;
      break;
  }

  // Calculate additional fees
  let additionalFees = 0;
  if (listingData.pricing.additionalFees) {
    listingData.pricing.additionalFees.forEach(fee => {
      if (fee.type === 'fixed') {
        additionalFees += fee.amount;
      } else if (fee.type === 'percentage') {
        additionalFees += (basePrice * fee.amount) / 100;
      }
    });
  }

  // Calculate taxes (assuming 10% tax)
  const taxRate = 0.10;
  const taxAmount = (basePrice + additionalFees) * taxRate;

  const totalAmount = basePrice + additionalFees + taxAmount;

  // Generate booking ID
  const bookingCount = await Booking.countDocuments();
  const bookingId = `YC${String(bookingCount + 1).padStart(6, '0')}`;

  // Create booking
  const bookingData = {
    bookingId: bookingId,
    customer: req.user.id,
    listing: targetListingId,
    organizer: listingData.organizer,
    bookingDetails: {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      quantity,
      guests: guests || [],
      specialRequests
    },
    pricing: {
      basePrice,
      additionalFees: listingData.pricing.additionalFees || [],
      taxes: {
        amount: taxAmount,
        rate: taxRate
      },
      totalAmount,
      currency: listingData.pricing.currency
    },
    payment: {
      method: 'stripe', // Default to stripe, can be updated later
      status: 'pending'
    },
    status: 'pending'
  };

  const booking = await Booking.create(bookingData);

  // Populate the booking for response
  await booking.populate([
    { path: 'customer', select: 'firstName lastName email phone' },
    { path: 'organizer', select: 'firstName lastName businessName email phone' },
    { path: 'listing', select: 'title type category location pricing' }
  ]);

  // Create notification for organizer
  await Notification.create({
    recipient: listingData.organizer,
    sender: req.user.id,
    type: 'booking_confirmed',
    title: 'New Booking Received',
    message: `You have received a new booking for ${listingData.title}`,
    data: {
      bookingId: bookingId,
      listingId: targetListingId
    }
  });

  res.status(201).json({
    success: true,
    message: 'Booking created successfully',
    data: { booking }
  });
});

// @desc    Update booking
// @route   PUT /api/bookings/:id
// @access  Private
const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking can be updated
  if (booking.status === 'cancelled' || booking.status === 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Cannot update cancelled or completed booking'
    });
  }

  // Update allowed fields
  const allowedUpdates = ['specialRequests', 'notes', 'guests'];
  const updates = {};

  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      if (field === 'guests') {
        updates[`bookingDetails.${field}`] = req.body[field];
      } else {
        updates[`bookingDetails.${field}`] = req.body[field];
      }
    }
  });

  // Organizer can update additional fields
  if (req.user.role === 'organizer' && booking.organizer.toString() === req.user.id) {
    if (req.body.adminNotes !== undefined) {
      updates.adminNotes = req.body.adminNotes;
    }
  }

  const updatedBooking = await Booking.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  ).populate([
    { path: 'customer', select: 'firstName lastName email phone' },
    { path: 'organizer', select: 'firstName lastName businessName email phone' },
    { path: 'listing', select: 'title type category location pricing' }
  ]);

  res.status(200).json({
    success: true,
    message: 'Booking updated successfully',
    data: { booking: updatedBooking }
  });
});

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private/Customer
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to customer
  if (booking.customer.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to cancel this booking'
    });
  }

  // Check if booking can be cancelled
  if (booking.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      message: 'Booking is already cancelled'
    });
  }

  if (!booking.canBeCancelled) {
    return res.status(400).json({
      success: false,
      message: 'Booking cannot be cancelled (less than 24 hours before start)'
    });
  }

  // Calculate refund amount
  const refundAmount = booking.calculateRefund();

  // Update booking status
  await booking.updateStatus('cancelled', 'customer');

  // Create notification for organizer
  await Notification.create({
    recipient: booking.organizer,
    sender: req.user.id,
    type: 'booking_cancelled',
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingId} has been cancelled`,
    data: {
      bookingId: booking.bookingId,
      refundAmount
    }
  });

  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully',
    data: { 
      booking,
      refundAmount
    }
  });
});

// @desc    Confirm booking
// @route   PUT /api/bookings/:id/confirm
// @access  Private/Organizer
const confirmBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to organizer
  if (booking.organizer.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to confirm this booking'
    });
  }

  // Check if booking can be confirmed
  if (booking.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'Only pending bookings can be confirmed'
    });
  }

  // Update booking status
  await booking.updateStatus('confirmed', 'organizer');

  // Send confirmation email to customer
  try {
    const customer = await User.findById(booking.customer);
    await sendBookingConfirmation(customer, booking);
  } catch (error) {
    console.error('Email sending error:', error);
  }

  // Create notification for customer
  await Notification.create({
    recipient: booking.customer,
    sender: req.user.id,
    type: 'booking_confirmed',
    title: 'Booking Confirmed',
    message: `Your booking ${booking.bookingId} has been confirmed`,
    data: {
      bookingId: booking.bookingId
    }
  });

  res.status(200).json({
    success: true,
    message: 'Booking confirmed successfully',
    data: { booking }
  });
});

// @desc    Complete booking
// @route   PUT /api/bookings/:id/complete
// @access  Private/Organizer
const completeBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to organizer
  if (booking.organizer.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to complete this booking'
    });
  }

  // Check if booking can be completed
  if (booking.status !== 'confirmed') {
    return res.status(400).json({
      success: false,
      message: 'Only confirmed bookings can be completed'
    });
  }

  // Update booking status
  await booking.updateStatus('completed', 'organizer');

  // Create notification for customer
  await Notification.create({
    recipient: booking.customer,
    sender: req.user.id,
    type: 'booking_completed',
    title: 'Booking Completed',
    message: `Your booking ${booking.bookingId} has been completed. Please leave a review!`,
    data: {
      bookingId: booking.bookingId
    }
  });

  res.status(200).json({
    success: true,
    message: 'Booking completed successfully',
    data: { booking }
  });
});

// @desc    Get booking messages
// @route   GET /api/bookings/:id/messages
// @access  Private
const getBookingMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if user has access to this booking
  const isCustomer = booking.customer.toString() === req.user.id;
  const isOrganizer = booking.organizer.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isOrganizer && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this booking'
    });
  }

  res.status(200).json({
    success: true,
    data: { messages: booking.messages }
  });
});

// @desc    Send booking message
// @route   POST /api/bookings/:id/messages
// @access  Private
const sendBookingMessage = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if user has access to this booking
  const isCustomer = booking.customer.toString() === req.user.id;
  const isOrganizer = booking.organizer.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isOrganizer && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to send messages for this booking'
    });
  }

  const message = {
    sender: req.user.id,
    message: req.body.message,
    timestamp: new Date(),
    isRead: false
  };

  booking.messages.push(message);
  await booking.save();

  // Create notification for the other party
  const recipientId = isCustomer ? booking.organizer : booking.customer;
  await Notification.create({
    recipient: recipientId,
    sender: req.user.id,
    type: 'message_received',
    title: 'New Message',
    message: `You have received a new message for booking ${booking.bookingId}`,
    data: {
      bookingId: booking.bookingId
    }
  });

  res.status(200).json({
    success: true,
    message: 'Message sent successfully',
    data: { message }
  });
});

// @desc    Get booking statistics
// @route   GET /api/bookings/stats
// @access  Private
const getBookingStats = asyncHandler(async (req, res) => {
  let matchQuery = {};

  if (req.user.role === 'customer') {
    matchQuery.customer = req.user.id;
  } else if (req.user.role === 'organizer') {
    matchQuery.organizer = req.user.id;
  }

  const stats = await Booking.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: { stats }
  });
});

// @desc    Get upcoming bookings
// @route   GET /api/bookings/upcoming
// @access  Private
const getUpcomingBookings = asyncHandler(async (req, res) => {
  let query = {
    'bookingDetails.startDate': { $gte: new Date() },
    status: { $in: ['confirmed', 'pending'] }
  };

  if (req.user.role === 'customer') {
    query.customer = req.user.id;
  } else if (req.user.role === 'organizer') {
    query.organizer = req.user.id;
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'firstName lastName email phone')
    .populate('organizer', 'firstName lastName businessName email phone')
    .populate('listing', 'title type category location')
    .sort({ 'bookingDetails.startDate': 1 })
    .limit(10);

  res.status(200).json({
    success: true,
    count: bookings.length,
    data: { bookings }
  });
});

// @desc    Get past bookings
// @route   GET /api/bookings/past
// @access  Private
const getPastBookings = asyncHandler(async (req, res) => {
  let query = {
    'bookingDetails.endDate': { $lt: new Date() },
    status: { $in: ['completed', 'cancelled'] }
  };

  if (req.user.role === 'customer') {
    query.customer = req.user.id;
  } else if (req.user.role === 'organizer') {
    query.organizer = req.user.id;
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'firstName lastName email phone')
    .populate('organizer', 'firstName lastName businessName email phone')
    .populate('listing', 'title type category location')
    .sort({ 'bookingDetails.endDate': -1 })
    .limit(10);

  res.status(200).json({
    success: true,
    count: bookings.length,
    data: { bookings }
  });
});

module.exports = {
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
};
