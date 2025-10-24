const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/yatraconnect');
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

// Clear existing data
const clearData = async () => {
  try {
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Booking.deleteMany({});
    await Review.deleteMany({});
    console.log('Existing data cleared');
  } catch (error) {
    console.error('Error clearing data:', error);
  }
};

// Create sample users
const createUsers = async () => {
  try {
    const users = [
      // Admin user
      {
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@yatraconnect.com',
        password: 'admin123',
        phone: '+1234567890',
        role: 'admin',
        isVerified: true,
        isActive: true
      },
      // Customer users
      {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        password: 'password123',
        phone: '+1234567891',
        role: 'customer',
        isVerified: true,
        isActive: true,
        preferences: {
          interests: ['adventure', 'culture', 'nature'],
          budget: { min: 100, max: 1000 },
          location: 'Mumbai'
        }
      },
      {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        password: 'password123',
        phone: '+1234567892',
        role: 'customer',
        isVerified: true,
        isActive: true,
        preferences: {
          interests: ['luxury', 'spa', 'beach'],
          budget: { min: 500, max: 2000 },
          location: 'Goa'
        }
      },
      // Organizer users
      {
        firstName: 'Raj',
        lastName: 'Patel',
        email: 'raj@hotel.com',
        password: 'password123',
        phone: '+1234567893',
        role: 'organizer',
        businessName: 'Royal Palace Hotel',
        businessType: 'hotel',
        businessLicense: 'HOTEL123456',
        businessAddress: {
          street: '123 Main Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          zipCode: '400001',
          country: 'India'
        },
        verificationStatus: 'approved',
        isVerified: true,
        isActive: true
      },
      {
        firstName: 'Priya',
        lastName: 'Sharma',
        email: 'priya@events.com',
        password: 'password123',
        phone: '+1234567894',
        role: 'organizer',
        businessName: 'Event Masters',
        businessType: 'event',
        businessLicense: 'EVENT123456',
        businessAddress: {
          street: '456 Event Street',
          city: 'Delhi',
          state: 'Delhi',
          zipCode: '110001',
          country: 'India'
        },
        verificationStatus: 'approved',
        isVerified: true,
        isActive: true
      },
      {
        firstName: 'Amit',
        lastName: 'Kumar',
        email: 'amit@transport.com',
        password: 'password123',
        phone: '+1234567895',
        role: 'organizer',
        businessName: 'Swift Travels',
        businessType: 'transport',
        businessLicense: 'TRANS123456',
        businessAddress: {
          street: '789 Transport Road',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560001',
          country: 'India'
        },
        verificationStatus: 'approved',
        isVerified: true,
        isActive: true
      }
    ];

    const createdUsers = await User.insertMany(users);
    console.log(`${createdUsers.length} users created`);
    return createdUsers;
  } catch (error) {
    console.error('Error creating users:', error);
    return [];
  }
};

// Create sample listings
const createListings = async (users) => {
  try {
    const organizers = users.filter(user => user.role === 'organizer');
    
    const listings = [
      // Hotel listings
      {
        title: 'Luxury Beach Resort - Goa',
        description: 'Experience luxury at our beachfront resort with world-class amenities, spa services, and stunning ocean views.',
        type: 'hotel',
        category: 'Luxury Resort',
        organizer: organizers[0]._id,
        location: {
          address: 'Beach Road, Calangute',
          city: 'Goa',
          state: 'Goa',
          country: 'India',
          coordinates: { latitude: 15.5439, longitude: 73.7553 }
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d', alt: 'Beach Resort', isPrimary: true },
          { url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945', alt: 'Resort Pool' }
        ],
        pricing: {
          basePrice: 15000,
          currency: 'INR',
          pricingType: 'per_night',
          additionalFees: [
            { name: 'Service Tax', amount: 10, type: 'percentage' },
            { name: 'Resort Fee', amount: 500, type: 'fixed' }
          ]
        },
        capacity: { min: 1, max: 4 },
        amenities: ['WiFi', 'Pool', 'Spa', 'Restaurant', 'Beach Access', 'Parking'],
        hotelDetails: {
          starRating: 5,
          roomTypes: [
            { type: 'Deluxe Room', price: 15000, capacity: 2, amenities: ['AC', 'TV', 'Mini Bar'] },
            { type: 'Suite', price: 25000, capacity: 4, amenities: ['AC', 'TV', 'Mini Bar', 'Balcony'] }
          ],
          checkInTime: '2:00 PM',
          checkOutTime: '11:00 AM',
          policies: {
            cancellation: 'Free cancellation up to 24 hours before check-in',
            checkIn: 'Valid ID required',
            checkOut: 'Settle all charges before checkout'
          }
        },
        availability: {
          isAvailable: true,
          availableDates: [],
          blackoutDates: []
        },
        status: 'approved',
        isActive: true,
        tags: ['luxury', 'beach', 'resort', 'spa'],
        searchKeywords: ['goa', 'beach', 'luxury', 'resort', 'spa']
      },
      {
        title: 'Budget Hotel - Mumbai',
        description: 'Comfortable and affordable accommodation in the heart of Mumbai with easy access to major attractions.',
        type: 'hotel',
        category: 'Budget Hotel',
        organizer: organizers[0]._id,
        location: {
          address: 'Andheri West, Mumbai',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India',
          coordinates: { latitude: 19.1136, longitude: 72.8697 }
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791', alt: 'Budget Hotel', isPrimary: true }
        ],
        pricing: {
          basePrice: 3000,
          currency: 'INR',
          pricingType: 'per_night'
        },
        capacity: { min: 1, max: 2 },
        amenities: ['WiFi', 'AC', 'TV', 'Parking'],
        hotelDetails: {
          starRating: 3,
          roomTypes: [
            { type: 'Standard Room', price: 3000, capacity: 2, amenities: ['AC', 'TV'] }
          ],
          checkInTime: '12:00 PM',
          checkOutTime: '11:00 AM',
          policies: {
            cancellation: 'Free cancellation up to 12 hours before check-in',
            checkIn: 'Valid ID required',
            checkOut: 'Settle all charges before checkout'
          }
        },
        availability: {
          isAvailable: true,
          availableDates: [],
          blackoutDates: []
        },
        status: 'approved',
        isActive: true,
        tags: ['budget', 'mumbai', 'hotel'],
        searchKeywords: ['mumbai', 'budget', 'hotel', 'affordable']
      },
      // Event listings
      {
        title: 'Tech Conference 2024',
        description: 'Join us for the biggest tech conference of the year featuring industry leaders, workshops, and networking opportunities.',
        type: 'event',
        category: 'Conference',
        organizer: organizers[1]._id,
        location: {
          address: 'Convention Center, Delhi',
          city: 'Delhi',
          state: 'Delhi',
          country: 'India',
          coordinates: { latitude: 28.6139, longitude: 77.2090 }
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87', alt: 'Tech Conference', isPrimary: true }
        ],
        pricing: {
          basePrice: 5000,
          currency: 'INR',
          pricingType: 'per_person'
        },
        capacity: { min: 1, max: 500 },
        amenities: ['WiFi', 'Lunch', 'Networking', 'Workshops'],
        eventDetails: {
          startDate: new Date('2024-06-15'),
          endDate: new Date('2024-06-17'),
          startTime: '9:00 AM',
          endTime: '6:00 PM',
          eventType: 'conference',
          ageRestriction: { min: 18 },
          requirements: ['Laptop', 'Valid ID'],
          agenda: [
            { time: '9:00 AM', activity: 'Registration', description: 'Welcome and registration' },
            { time: '10:00 AM', activity: 'Keynote', description: 'Opening keynote by industry leader' },
            { time: '11:00 AM', activity: 'Workshops', description: 'Hands-on workshops' },
            { time: '1:00 PM', activity: 'Lunch', description: 'Networking lunch' },
            { time: '2:00 PM', activity: 'Sessions', description: 'Technical sessions' }
          ]
        },
        availability: {
          isAvailable: true,
          availableDates: [],
          blackoutDates: []
        },
        status: 'approved',
        isActive: true,
        tags: ['tech', 'conference', 'networking', 'workshops'],
        searchKeywords: ['tech', 'conference', 'delhi', 'networking']
      },
      // Transport listings
      {
        title: 'Mumbai to Goa Bus Service',
        description: 'Comfortable AC bus service from Mumbai to Goa with multiple daily departures.',
        type: 'transport',
        category: 'Bus Service',
        organizer: organizers[2]._id,
        location: {
          address: 'Mumbai Central Bus Station',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India'
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957', alt: 'AC Bus', isPrimary: true }
        ],
        pricing: {
          basePrice: 800,
          currency: 'INR',
          pricingType: 'per_person'
        },
        capacity: { min: 1, max: 40 },
        amenities: ['AC', 'WiFi', 'Water', 'Blanket'],
        transportDetails: {
          vehicleType: 'bus',
          departureLocation: {
            address: 'Mumbai Central Bus Station',
            city: 'Mumbai',
            state: 'Maharashtra'
          },
          arrivalLocation: {
            address: 'Goa Bus Station',
            city: 'Goa',
            state: 'Goa'
          },
          duration: '12 hours',
          schedule: [
            { departureTime: new Date('2024-01-01T22:00:00'), arrivalTime: new Date('2024-01-02T10:00:00'), availableSeats: 40 },
            { departureTime: new Date('2024-01-01T23:00:00'), arrivalTime: new Date('2024-01-02T11:00:00'), availableSeats: 40 }
          ],
          features: ['AC', 'WiFi', 'Water', 'Blanket', 'Charging Points']
        },
        availability: {
          isAvailable: true,
          availableDates: [],
          blackoutDates: []
        },
        status: 'approved',
        isActive: true,
        tags: ['bus', 'mumbai', 'goa', 'transport'],
        searchKeywords: ['mumbai', 'goa', 'bus', 'transport', 'ac']
      }
    ];

    const createdListings = await Listing.insertMany(listings);
    console.log(`${createdListings.length} listings created`);
    return createdListings;
  } catch (error) {
    console.error('Error creating listings:', error);
    return [];
  }
};

// Create sample bookings
const createBookings = async (users, listings) => {
  try {
    const customers = users.filter(user => user.role === 'customer');
    
    const bookings = [
      {
        customer: customers[0]._id,
        listing: listings[0]._id,
        organizer: listings[0].organizer,
        bookingDetails: {
          startDate: new Date('2024-02-15'),
          endDate: new Date('2024-02-17'),
          quantity: 2,
          guests: [
            { name: 'John Doe', age: 30, email: 'john@example.com', phone: '+1234567891' },
            { name: 'Jane Doe', age: 28, email: 'jane@example.com', phone: '+1234567892' }
          ],
          specialRequests: 'Late check-in requested'
        },
        pricing: {
          basePrice: 30000,
          additionalFees: [
            { name: 'Service Tax', amount: 3000, type: 'fixed' },
            { name: 'Resort Fee', amount: 500, type: 'fixed' }
          ],
          taxes: { amount: 3500, rate: 0.10 },
          totalAmount: 37000,
          currency: 'INR'
        },
        payment: {
          method: 'stripe',
          status: 'completed',
          transactionId: 'txn_123456789',
          paidAt: new Date('2024-01-15')
        },
        status: 'completed',
        confirmedAt: new Date('2024-01-15'),
        completedAt: new Date('2024-02-17')
      },
      {
        customer: customers[1]._id,
        listing: listings[2]._id,
        organizer: listings[2].organizer,
        bookingDetails: {
          startDate: new Date('2024-06-15'),
          endDate: new Date('2024-06-17'),
          quantity: 1,
          guests: [
            { name: 'Jane Smith', age: 25, email: 'jane@example.com', phone: '+1234567892' }
          ],
          specialRequests: 'Vegetarian lunch required'
        },
        pricing: {
          basePrice: 5000,
          additionalFees: [],
          taxes: { amount: 500, rate: 0.10 },
          totalAmount: 5500,
          currency: 'INR'
        },
        payment: {
          method: 'razorpay',
          status: 'completed',
          transactionId: 'pay_123456789',
          paidAt: new Date('2024-01-20')
        },
        status: 'confirmed',
        confirmedAt: new Date('2024-01-20')
      }
    ];

    const createdBookings = await Booking.insertMany(bookings);
    console.log(`${createdBookings.length} bookings created`);
    return createdBookings;
  } catch (error) {
    console.error('Error creating bookings:', error);
    return [];
  }
};

// Create sample reviews
const createReviews = async (users, listings, bookings) => {
  try {
    const reviews = [
      {
        user: users[1]._id, // John Doe
        listing: listings[0]._id,
        booking: bookings[0]._id,
        rating: {
          overall: 5,
          cleanliness: 5,
          location: 5,
          service: 4,
          value: 4
        },
        title: 'Amazing beach resort!',
        comment: 'The resort was absolutely beautiful with excellent service. The beach access was perfect and the staff was very helpful.',
        images: [
          { url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d', alt: 'Resort view' }
        ],
        isVerified: true,
        status: 'approved'
      },
      {
        user: users[2]._id, // Jane Smith
        listing: listings[2]._id,
        booking: bookings[1]._id,
        rating: {
          overall: 4,
          organization: 4,
          content: 5,
          venue: 4
        },
        title: 'Great tech conference',
        comment: 'Very informative sessions and excellent networking opportunities. The venue was well-organized and the speakers were knowledgeable.',
        isVerified: true,
        status: 'approved'
      }
    ];

    const createdReviews = await Review.insertMany(reviews);
    console.log(`${createdReviews.length} reviews created`);
    return createdReviews;
  } catch (error) {
    console.error('Error creating reviews:', error);
    return [];
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    await connectDB();
    await clearData();
    
    const users = await createUsers();
    const listings = await createListings(users);
    const bookings = await createBookings(users, listings);
    const reviews = await createReviews(users, listings, bookings);
    
    console.log('\n=== Seeding completed successfully ===');
    console.log(`Users: ${users.length}`);
    console.log(`Listings: ${listings.length}`);
    console.log(`Bookings: ${bookings.length}`);
    console.log(`Reviews: ${reviews.length}`);
    
    console.log('\n=== Sample Login Credentials ===');
    console.log('Admin: admin@yatraconnect.com / admin123');
    console.log('Customer: john@example.com / password123');
    console.log('Organizer: raj@hotel.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

// Run seeding
seedDatabase();
