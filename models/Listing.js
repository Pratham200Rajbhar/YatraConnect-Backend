const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  type: {
    type: String,
    enum: ['hotel', 'transport', 'event'],
    required: [true, 'Listing type is required']
  },
  category: {
    type: String,
    required: [true, 'Category is required']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Organizer is required']
  },
  location: {
    address: {
      type: String,
      required: [true, 'Address is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    country: {
      type: String,
      required: [true, 'Country is required']
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    alt: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'INR', 'EUR', 'GBP']
    },
    pricingType: {
      type: String,
      enum: ['per_night', 'per_person', 'per_booking', 'per_hour', 'per_day'],
      required: [true, 'Pricing type is required']
    },
    additionalFees: [{
      name: String,
      amount: Number,
      type: {
        type: String,
        enum: ['fixed', 'percentage']
      }
    }]
  },
  capacity: {
    min: {
      type: Number,
      default: 1
    },
    max: {
      type: Number,
      required: [true, 'Maximum capacity is required']
    }
  },
  amenities: [String],
  // Hotel specific fields
  hotelDetails: {
    starRating: {
      type: Number,
      min: 1,
      max: 5
    },
    roomTypes: [{
      type: String,
      price: Number,
      capacity: Number,
      amenities: [String]
    }],
    checkInTime: String,
    checkOutTime: String,
    policies: {
      cancellation: String,
      checkIn: String,
      checkOut: String
    }
  },
  // Transport specific fields
  transportDetails: {
    vehicleType: {
      type: String,
      enum: ['car', 'bus', 'train', 'flight', 'boat', 'bike']
    },
    departureLocation: {
      address: String,
      city: String,
      state: String
    },
    arrivalLocation: {
      address: String,
      city: String,
      state: String
    },
    duration: String, // e.g., "2 hours", "1 day"
    schedule: [{
      departureTime: Date,
      arrivalTime: Date,
      availableSeats: Number
    }],
    features: [String] // AC, WiFi, etc.
  },
  // Event specific fields
  eventDetails: {
    startDate: {
      type: Date,
      required: function() {
        return this.type === 'event';
      }
    },
    endDate: {
      type: Date,
      required: function() {
        return this.type === 'event';
      }
    },
    startTime: String,
    endTime: String,
    eventType: {
      type: String,
      enum: ['conference', 'workshop', 'concert', 'festival', 'sports', 'cultural', 'business', 'social']
    },
    ageRestriction: {
      min: Number,
      max: Number
    },
    requirements: [String],
    agenda: [{
      time: String,
      activity: String,
      description: String
    }]
  },
  availability: {
    isAvailable: {
      type: Boolean,
      default: true
    },
    availableDates: [{
      date: Date,
      availableSlots: Number,
      price: Number
    }],
    blackoutDates: [Date]
  },
  status: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'rejected', 'suspended'],
    default: 'pending'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Statistics
  stats: {
    totalBookings: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    viewCount: {
      type: Number,
      default: 0
    }
  },
  // SEO and search
  tags: [String],
  searchKeywords: [String],
  // Admin notes
  adminNotes: String,
  rejectionReason: String
}, {
  timestamps: true
});

// Indexes for better query performance
listingSchema.index({ type: 1, status: 1 });
listingSchema.index({ organizer: 1 });
listingSchema.index({ 'location.city': 1, 'location.state': 1 });
listingSchema.index({ 'eventDetails.startDate': 1 });
listingSchema.index({ tags: 1 });
listingSchema.index({ createdAt: -1 });

// Text search index
listingSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text',
  searchKeywords: 'text'
});

// Virtual for primary image
listingSchema.virtual('primaryImage').get(function() {
  if (!this.images || !Array.isArray(this.images)) {
    return '';
  }
  const primary = this.images.find(img => img.isPrimary);
  return primary ? primary.url : (this.images.length > 0 ? this.images[0].url : '');
});

// Virtual for current availability
listingSchema.virtual('isCurrentlyAvailable').get(function() {
  if (!this.availability.isAvailable) return false;
  
  if (this.type === 'event') {
    return this.eventDetails.startDate > new Date();
  }
  
  return true;
});

// Method to check availability for specific dates
listingSchema.methods.checkAvailability = function(startDate, endDate, quantity = 1) {
  if (!this.availability.isAvailable) return false;
  
  // Check blackout dates
  const hasBlackout = this.availability.blackoutDates.some(date => 
    date >= startDate && date <= endDate
  );
  
  if (hasBlackout) return false;
  
  // Check available dates and capacity
  if (this.availability.availableDates.length > 0) {
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const availableDate = this.availability.availableDates.find(ad => 
        ad.date.toDateString() === d.toDateString()
      );
      
      if (!availableDate || availableDate.availableSlots < quantity) {
        return false;
      }
    }
  }
  
  return true;
};

// Method to update stats
listingSchema.methods.updateStats = function() {
  return this.constructor.aggregate([
    { $match: { _id: this._id } },
    {
      $lookup: {
        from: 'bookings',
        localField: '_id',
        foreignField: 'listing',
        as: 'bookings'
      }
    },
    {
      $lookup: {
        from: 'reviews',
        localField: '_id',
        foreignField: 'listing',
        as: 'reviews'
      }
    },
    {
      $addFields: {
        'stats.totalBookings': { $size: '$bookings' },
        'stats.totalRevenue': { $sum: '$bookings.totalAmount' },
        'stats.totalReviews': { $size: '$reviews' },
        'stats.averageRating': {
          $cond: {
            if: { $gt: [{ $size: '$reviews' }, 0] },
            then: { $avg: '$reviews.rating' },
            else: 0
          }
        }
      }
    }
  ]);
};

// Ensure virtual fields are serialized
listingSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Listing', listingSchema);
