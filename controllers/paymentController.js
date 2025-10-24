const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { asyncHandler } = require('../utils/asyncHandler');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// @desc    Create Stripe payment intent
// @route   POST /api/payments/create-intent
// @access  Private
const createPaymentIntent = asyncHandler(async (req, res) => {
  const { bookingId, paymentMethodId } = req.body;

  // Get booking details
  const booking = await Booking.findById(bookingId)
    .populate('customer', 'email firstName lastName')
    .populate('listing', 'title');

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to user
  if (booking.customer._id.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to pay for this booking'
    });
  }

  // Check if booking is pending payment
  if (booking.payment.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'Booking payment is not pending'
    });
  }

  try {
    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(booking.pricing.totalAmount * 100), // Convert to cents
      currency: booking.pricing.currency.toLowerCase(),
      customer: req.user.stripeCustomerId || undefined,
      payment_method: paymentMethodId,
      confirmation_method: 'manual',
      confirm: true,
      metadata: {
        bookingId: booking._id.toString(),
        userId: req.user.id
      },
      description: `Payment for booking ${booking.bookingId} - ${booking.listing.title}`
    });

    // Update booking with payment intent
    booking.payment.paymentIntentId = paymentIntent.id;
    booking.payment.method = 'stripe';
    await booking.save();

    res.status(200).json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status
      }
    });
  } catch (error) {
    console.error('Stripe payment intent error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Payment intent creation failed'
    });
  }
});

// @desc    Confirm Stripe payment
// @route   POST /api/payments/confirm
// @access  Private
const confirmPayment = asyncHandler(async (req, res) => {
  const { paymentIntentId } = req.body;

  try {
    // Retrieve payment intent
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    // Find booking
    const booking = await Booking.findOne({
      'payment.paymentIntentId': paymentIntentId
    });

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
        message: 'Not authorized to confirm this payment'
      });
    }

    if (paymentIntent.status === 'succeeded') {
      // Payment successful
      booking.payment.status = 'completed';
      booking.payment.transactionId = paymentIntent.charges.data[0].id;
      booking.payment.paidAt = new Date();
      booking.status = 'confirmed';
      booking.confirmedAt = new Date();
      await booking.save();

      res.status(200).json({
        success: true,
        message: 'Payment confirmed successfully',
        data: { booking }
      });
    } else if (paymentIntent.status === 'requires_action') {
      // Payment requires additional action
      res.status(200).json({
        success: true,
        requiresAction: true,
        clientSecret: paymentIntent.client_secret
      });
    } else {
      // Payment failed
      booking.payment.status = 'failed';
      await booking.save();

      res.status(400).json({
        success: false,
        message: 'Payment failed',
        data: { booking }
      });
    }
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Payment confirmation failed'
    });
  }
});

// @desc    Create Razorpay order
// @route   POST /api/payments/razorpay/create-order
// @access  Private
const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;

  // Get booking details
  const booking = await Booking.findById(bookingId)
    .populate('customer', 'email firstName lastName phone')
    .populate('listing', 'title');

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found'
    });
  }

  // Check if booking belongs to user
  if (booking.customer._id.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to pay for this booking'
    });
  }

  // Check if booking is pending payment
  if (booking.payment.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'Booking payment is not pending'
    });
  }

  try {
    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: Math.round(booking.pricing.totalAmount * 100), // Convert to paise
      currency: booking.pricing.currency === 'INR' ? 'INR' : 'USD',
      receipt: `booking_${booking.bookingId}`,
      notes: {
        bookingId: booking._id.toString(),
        userId: req.user.id,
        listingTitle: booking.listing.title
      }
    });

    // Update booking with Razorpay order ID
    booking.payment.razorpayOrderId = order.id;
    booking.payment.method = 'razorpay';
    await booking.save();

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID
      }
    });
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Order creation failed'
    });
  }
});

// @desc    Verify Razorpay payment
// @route   POST /api/payments/razorpay/verify
// @access  Private
const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body;

  try {
    // Verify payment signature
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (generatedSignature !== signature) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature'
      });
    }

    // Find booking
    const booking = await Booking.findOne({
      'payment.razorpayOrderId': orderId
    });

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
        message: 'Not authorized to verify this payment'
      });
    }

    // Payment verified successfully
    booking.payment.status = 'completed';
    booking.payment.razorpayPaymentId = paymentId;
    booking.payment.transactionId = paymentId;
    booking.payment.paidAt = new Date();
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: { booking }
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Payment verification failed'
    });
  }
});

// @desc    Get payment methods
// @route   GET /api/payments/methods
// @access  Private
const getPaymentMethods = asyncHandler(async (req, res) => {
  const methods = [
    {
      id: 'stripe',
      name: 'Credit/Debit Card',
      description: 'Pay with Visa, Mastercard, or American Express',
      icon: 'credit-card',
      available: true
    },
    {
      id: 'razorpay',
      name: 'UPI & Net Banking',
      description: 'Pay with UPI, Net Banking, or Wallets',
      icon: 'bank',
      available: process.env.RAZORPAY_KEY_ID ? true : false
    }
  ];

  res.status(200).json({
    success: true,
    data: { methods }
  });
});

// @desc    Refund payment
// @route   POST /api/payments/refund/:paymentId
// @access  Private/Admin
const refundPayment = asyncHandler(async (req, res) => {
  const { paymentId } = req.params;
  const { amount, reason } = req.body;

  try {
    let refund;

    // Check if it's a Stripe payment
    if (paymentId.startsWith('pi_')) {
      // Stripe refund
      refund = await stripe.refunds.create({
        payment_intent: paymentId,
        amount: amount ? Math.round(amount * 100) : undefined, // Convert to cents
        reason: reason || 'requested_by_customer'
      });
    } else {
      // Razorpay refund
      refund = await razorpay.payments.refund(paymentId, {
        amount: amount ? Math.round(amount * 100) : undefined, // Convert to paise
        notes: {
          reason: reason || 'requested_by_customer'
        }
      });
    }

    // Update booking with refund information
    const booking = await Booking.findOne({
      $or: [
        { 'payment.transactionId': paymentId },
        { 'payment.razorpayPaymentId': paymentId }
      ]
    });

    if (booking) {
      booking.payment.status = 'refunded';
      booking.payment.refundedAt = new Date();
      booking.payment.refundAmount = refund.amount / 100; // Convert back to currency unit
      booking.payment.refundReason = reason;
      await booking.save();
    }

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      data: { refund }
    });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Refund processing failed'
    });
  }
});

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
const getPaymentHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  let query = {};

  if (req.user.role === 'customer') {
    query.customer = req.user.id;
  } else if (req.user.role === 'organizer') {
    query.organizer = req.user.id;
  }

  // Filter by payment status
  if (req.query.status) {
    query['payment.status'] = req.query.status;
  }

  // Filter by payment method
  if (req.query.method) {
    query['payment.method'] = req.query.method;
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'firstName lastName email')
    .populate('organizer', 'firstName lastName businessName')
    .populate('listing', 'title type')
    .select('bookingId pricing payment status createdAt')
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
    data: { payments: bookings }
  });
});

// @desc    Get payment statistics
// @route   GET /api/payments/stats
// @access  Private
const getPaymentStats = asyncHandler(async (req, res) => {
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
        _id: '$payment.status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);

  // Get monthly revenue
  const monthlyRevenue = await Booking.aggregate([
    { 
      $match: { 
        ...matchQuery,
        'payment.status': 'completed'
      } 
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        revenue: { $sum: '$pricing.totalAmount' },
        transactions: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  res.status(200).json({
    success: true,
    data: {
      paymentStats: stats,
      monthlyRevenue
    }
  });
});

module.exports = {
  createPaymentIntent,
  confirmPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getPaymentMethods,
  refundPayment,
  getPaymentHistory,
  getPaymentStats
};
