// MongoDB initialization script for Docker
db = db.getSiblingDB('yatraconnect');

// Create collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['firstName', 'lastName', 'email', 'password', 'phone', 'role'],
      properties: {
        firstName: { bsonType: 'string', maxLength: 50 },
        lastName: { bsonType: 'string', maxLength: 50 },
        email: { bsonType: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$' },
        password: { bsonType: 'string', minLength: 6 },
        phone: { bsonType: 'string' },
        role: { enum: ['customer', 'organizer', 'admin'] }
      }
    }
  }
});

db.createCollection('listings', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'description', 'type', 'category', 'organizer', 'location', 'pricing'],
      properties: {
        title: { bsonType: 'string', maxLength: 100 },
        description: { bsonType: 'string', maxLength: 2000 },
        type: { enum: ['hotel', 'transport', 'event'] },
        category: { bsonType: 'string' },
        organizer: { bsonType: 'objectId' },
        status: { enum: ['draft', 'pending', 'approved', 'rejected', 'suspended'] }
      }
    }
  }
});

db.createCollection('bookings', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['bookingId', 'customer', 'listing', 'organizer', 'bookingDetails', 'pricing'],
      properties: {
        bookingId: { bsonType: 'string' },
        customer: { bsonType: 'objectId' },
        listing: { bsonType: 'objectId' },
        organizer: { bsonType: 'objectId' },
        status: { enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'] }
      }
    }
  }
});

db.createCollection('reviews', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['user', 'listing', 'booking', 'rating', 'title', 'comment'],
      properties: {
        user: { bsonType: 'objectId' },
        listing: { bsonType: 'objectId' },
        booking: { bsonType: 'objectId' },
        rating: {
          bsonType: 'object',
          required: ['overall'],
          properties: {
            overall: { bsonType: 'int', minimum: 1, maximum: 5 }
          }
        },
        title: { bsonType: 'string', maxLength: 100 },
        comment: { bsonType: 'string', maxLength: 1000 },
        status: { enum: ['pending', 'approved', 'rejected', 'flagged'] }
      }
    }
  }
});

db.createCollection('notifications', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['recipient', 'type', 'title', 'message'],
      properties: {
        recipient: { bsonType: 'objectId' },
        type: { 
          enum: [
            'booking_confirmed', 'booking_cancelled', 'booking_reminder',
            'payment_success', 'payment_failed', 'review_received',
            'listing_approved', 'listing_rejected', 'listing_suspended',
            'organizer_approved', 'organizer_rejected', 'message_received',
            'system_announcement', 'promotional'
          ]
        },
        title: { bsonType: 'string', maxLength: 100 },
        message: { bsonType: 'string', maxLength: 500 },
        priority: { enum: ['low', 'medium', 'high', 'urgent'] }
      }
    }
  }
});

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });
db.users.createIndex({ verificationStatus: 1 });

db.listings.createIndex({ type: 1, status: 1 });
db.listings.createIndex({ organizer: 1 });
db.listings.createIndex({ 'location.city': 1, 'location.state': 1 });
db.listings.createIndex({ 'eventDetails.startDate': 1 });
db.listings.createIndex({ tags: 1 });
db.listings.createIndex({ createdAt: -1 });
db.listings.createIndex({ title: 'text', description: 'text', tags: 'text', searchKeywords: 'text' });

db.bookings.createIndex({ bookingId: 1 }, { unique: true });
db.bookings.createIndex({ customer: 1 });
db.bookings.createIndex({ listing: 1 });
db.bookings.createIndex({ organizer: 1 });
db.bookings.createIndex({ status: 1 });
db.bookings.createIndex({ 'payment.status': 1 });
db.bookings.createIndex({ 'bookingDetails.startDate': 1 });
db.bookings.createIndex({ createdAt: -1 });

db.reviews.createIndex({ listing: 1, status: 1 });
db.reviews.createIndex({ user: 1 });
db.reviews.createIndex({ booking: 1 }, { unique: true });
db.reviews.createIndex({ 'rating.overall': 1 });
db.reviews.createIndex({ createdAt: -1 });

db.notifications.createIndex({ recipient: 1, isRead: 1 });
db.notifications.createIndex({ recipient: 1, createdAt: -1 });
db.notifications.createIndex({ type: 1 });
db.notifications.createIndex({ status: 1 });
db.notifications.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
db.notifications.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

print('Database initialized successfully!');
