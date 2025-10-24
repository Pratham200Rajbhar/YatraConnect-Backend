const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: [true, 'Listing is required']
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: [true, 'Booking is required']
  },
  rating: {
    overall: {
      type: Number,
      required: [true, 'Overall rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },
    // Hotel specific ratings
    cleanliness: {
      type: Number,
      min: 1,
      max: 5
    },
    location: {
      type: Number,
      min: 1,
      max: 5
    },
    service: {
      type: Number,
      min: 1,
      max: 5
    },
    value: {
      type: Number,
      min: 1,
      max: 5
    },
    // Transport specific ratings
    comfort: {
      type: Number,
      min: 1,
      max: 5
    },
    punctuality: {
      type: Number,
      min: 1,
      max: 5
    },
    safety: {
      type: Number,
      min: 1,
      max: 5
    },
    // Event specific ratings
    organization: {
      type: Number,
      min: 1,
      max: 5
    },
    content: {
      type: Number,
      min: 1,
      max: 5
    },
    venue: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  title: {
    type: String,
    required: [true, 'Review title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  comment: {
    type: String,
    required: [true, 'Review comment is required'],
    maxlength: [1000, 'Comment cannot exceed 1000 characters']
  },
  images: [{
    url: String,
    alt: String
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'flagged'],
    default: 'approved'
  },
  // Organizer response
  organizerResponse: {
    response: String,
    respondedAt: Date,
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  // Helpful votes
  helpfulVotes: {
    count: {
      type: Number,
      default: 0
    },
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  // Admin notes
  adminNotes: String,
  flaggedReason: String
}, {
  timestamps: true
});

// Indexes for better query performance
reviewSchema.index({ listing: 1, status: 1 });
reviewSchema.index({ user: 1 });
reviewSchema.index({ booking: 1 });
reviewSchema.index({ 'rating.overall': 1 });
reviewSchema.index({ createdAt: -1 });

// Compound index to ensure one review per booking
reviewSchema.index({ booking: 1 }, { unique: true });

// Pre-save middleware to verify booking belongs to user
reviewSchema.pre('save', async function(next) {
  if (this.isNew) {
    const Booking = mongoose.model('Booking');
    const booking = await Booking.findOne({
      _id: this.booking,
      customer: this.user,
      status: 'completed'
    });
    
    if (!booking) {
      return next(new Error('Invalid booking or booking not completed'));
    }
    
    // Check if review already exists for this booking
    const existingReview = await this.constructor.findOne({ booking: this.booking });
    if (existingReview) {
      return next(new Error('Review already exists for this booking'));
    }
  }
  next();
});

// Post-save middleware to update listing and user stats
reviewSchema.post('save', async function() {
  // Update listing average rating
  const Listing = mongoose.model('Listing');
  const User = mongoose.model('User');
  
  const listingStats = await this.constructor.aggregate([
    { $match: { listing: this.listing, status: 'approved' } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating.overall' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);
  
  if (listingStats.length > 0) {
    await Listing.findByIdAndUpdate(this.listing, {
      'stats.averageRating': Math.round(listingStats[0].averageRating * 10) / 10,
      'stats.totalReviews': listingStats[0].totalReviews
    });
  }
  
  // Update user stats
  const userStats = await this.constructor.aggregate([
    { $match: { user: this.user, status: 'approved' } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating.overall' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);
  
  if (userStats.length > 0) {
    await User.findByIdAndUpdate(this.user, {
      'stats.averageRating': Math.round(userStats[0].averageRating * 10) / 10
    });
  }
});

// Method to mark review as helpful
reviewSchema.methods.markHelpful = async function(userId) {
  if (this.helpfulVotes.users.includes(userId)) {
    // Remove helpful vote
    this.helpfulVotes.users.pull(userId);
    this.helpfulVotes.count = Math.max(0, this.helpfulVotes.count - 1);
  } else {
    // Add helpful vote
    this.helpfulVotes.users.push(userId);
    this.helpfulVotes.count += 1;
  }
  
  return this.save();
};

// Method to respond to review (organizer)
reviewSchema.methods.addOrganizerResponse = function(response, organizerId) {
  this.organizerResponse = {
    response,
    respondedAt: new Date(),
    respondedBy: organizerId
  };
  
  return this.save();
};

// Static method to get review statistics
reviewSchema.statics.getReviewStats = function(listingId) {
  return this.aggregate([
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
    },
    {
      $addFields: {
        ratingBreakdown: {
          $reduce: {
            input: [1, 2, 3, 4, 5],
            initialValue: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
            in: {
              $mergeObjects: [
                '$$value',
                {
                  $arrayToObject: [
                    {
                      $map: {
                        input: ['$$this'],
                        as: 'rating',
                        in: {
                          k: { $toString: '$$rating' },
                          v: {
                            $size: {
                              $filter: {
                                input: '$ratingDistribution',
                                cond: { $eq: ['$$this', '$$rating'] }
                              }
                            }
                          }
                        }
                      }
                    }
                  ]
                }
              ]
            }
          }
        }
      }
    }
  ]);
};

// Virtual for is recent
reviewSchema.virtual('isRecent').get(function() {
  const daysSinceCreated = (Date.now() - this.createdAt) / (1000 * 60 * 60 * 24);
  return daysSinceCreated <= 30;
});

// Ensure virtual fields are serialized
reviewSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Review', reviewSchema);
