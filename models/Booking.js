const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    unique: true,
    sparse: true,
    default: null
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Customer is required']
  },
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: [true, 'Listing is required']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Organizer is required']
  },
  bookingDetails: {
    startDate: {
      type: Date,
      required: [true, 'Start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    guests: [{
      name: String,
      age: Number,
      email: String,
      phone: String
    }],
    specialRequests: String,
    notes: String
  },
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Base price is required']
    },
    additionalFees: [{
      name: String,
      amount: Number,
      type: {
        type: String,
        enum: ['fixed', 'percentage']
      }
    }],
    discount: {
      amount: Number,
      type: {
        type: String,
        enum: ['fixed', 'percentage']
      },
      code: String
    },
    taxes: {
      amount: Number,
      rate: Number
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required']
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'INR', 'EUR', 'GBP']
    }
  },
  payment: {
    method: {
      type: String,
      enum: ['stripe', 'razorpay', 'cash', 'bank_transfer'],
      required: [true, 'Payment method is required']
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending'
    },
    transactionId: String,
    paymentIntentId: String, // For Stripe
    razorpayOrderId: String, // For Razorpay
    razorpayPaymentId: String,
    paidAt: Date,
    refundedAt: Date,
    refundAmount: Number,
    refundReason: String
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'],
    default: 'pending'
  },
  cancellation: {
    isCancelled: {
      type: Boolean,
      default: false
    },
    cancelledAt: Date,
    cancelledBy: {
      type: String,
      enum: ['customer', 'organizer', 'admin', 'system']
    },
    reason: String,
    refundAmount: Number,
    refundStatus: {
      type: String,
      enum: ['pending', 'processed', 'failed']
    }
  },
  // Communication
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    isRead: {
      type: Boolean,
      default: false
    }
  }],
  // Check-in/Check-out (for hotels)
  checkIn: {
    time: Date,
    status: {
      type: String,
      enum: ['pending', 'completed', 'late']
    },
    notes: String
  },
  checkOut: {
    time: Date,
    status: {
      type: String,
      enum: ['pending', 'completed', 'late']
    },
    notes: String
  },
  // Review
  review: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  },
  // Admin notes
  adminNotes: String,
  // Timestamps
  confirmedAt: Date,
  completedAt: Date
}, {
  timestamps: true
});

// Indexes for better query performance
bookingSchema.index({ bookingId: 1 });
bookingSchema.index({ customer: 1 });
bookingSchema.index({ listing: 1 });
bookingSchema.index({ organizer: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ 'payment.status': 1 });
bookingSchema.index({ 'bookingDetails.startDate': 1 });
bookingSchema.index({ createdAt: -1 });

// Pre-save middleware to generate booking ID
bookingSchema.pre('save', async function(next) {
  if (!this.bookingId) {
    const count = await this.constructor.countDocuments();
    this.bookingId = `YC${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// Virtual for booking duration
bookingSchema.virtual('duration').get(function() {
  if (this.bookingDetails.startDate && this.bookingDetails.endDate) {
    const diffTime = Math.abs(this.bookingDetails.endDate - this.bookingDetails.startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for is upcoming
bookingSchema.virtual('isUpcoming').get(function() {
  return this.bookingDetails.startDate > new Date() && this.status === 'confirmed';
});

// Virtual for is past
bookingSchema.virtual('isPast').get(function() {
  return this.bookingDetails.endDate < new Date();
});

// Virtual for can be cancelled
bookingSchema.virtual('canBeCancelled').get(function() {
  if (this.status === 'cancelled' || this.status === 'completed') return false;
  
  const now = new Date();
  const startDate = this.bookingDetails.startDate;
  const hoursUntilStart = (startDate - now) / (1000 * 60 * 60);
  
  // Can cancel up to 24 hours before start
  return hoursUntilStart > 24;
});

// Method to calculate refund amount
bookingSchema.methods.calculateRefund = function() {
  if (!this.cancellation.isCancelled) return 0;
  
  const now = new Date();
  const startDate = this.bookingDetails.startDate;
  const hoursUntilStart = (startDate - now) / (1000 * 60 * 60);
  
  let refundPercentage = 0;
  
  if (hoursUntilStart > 72) {
    refundPercentage = 100; // Full refund if cancelled more than 72 hours before
  } else if (hoursUntilStart > 24) {
    refundPercentage = 75; // 75% refund if cancelled 24-72 hours before
  } else if (hoursUntilStart > 12) {
    refundPercentage = 50; // 50% refund if cancelled 12-24 hours before
  } else {
    refundPercentage = 0; // No refund if cancelled less than 12 hours before
  }
  
  return (this.pricing.totalAmount * refundPercentage) / 100;
};

// Method to update booking status
bookingSchema.methods.updateStatus = function(newStatus, updatedBy) {
  this.status = newStatus;
  
  if (newStatus === 'confirmed') {
    this.confirmedAt = new Date();
  } else if (newStatus === 'completed') {
    this.completedAt = new Date();
  } else if (newStatus === 'cancelled') {
    this.cancellation.isCancelled = true;
    this.cancellation.cancelledAt = new Date();
    this.cancellation.cancelledBy = updatedBy;
    this.cancellation.refundAmount = this.calculateRefund();
  }
  
  return this.save();
};

// Static method to get booking statistics
bookingSchema.statics.getBookingStats = function(organizerId, startDate, endDate) {
  const matchStage = { organizer: organizerId };
  
  if (startDate && endDate) {
    matchStage['bookingDetails.startDate'] = {
      $gte: startDate,
      $lte: endDate
    };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.totalAmount' }
      }
    }
  ]);
};

// Ensure virtual fields are serialized
bookingSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Booking', bookingSchema);
