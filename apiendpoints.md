# YatraConnect API Endpoints Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
Most endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Response Format
All responses follow this format:
```json
{
  "success": true|false,
  "message": "Response message",
  "data": { ... },
  "count": number,
  "total": number,
  "page": number,
  "pages": number
}
```

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1 Register User
**POST** `/api/auth/register`

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890",
  "role": "customer"
}
```

**Organizer Registration:**
```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "password": "password123",
  "phone": "+1234567890",
  "role": "organizer",
  "businessName": "Smith Events",
  "businessType": "event",
  "businessLicense": "LIC123456",
  "businessAddress": {
    "street": "123 Business St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  }
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "password": "password123",
    "phone": "+1234567890",
    "role": "customer"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "User registered successfully. Please check your email to verify your account.",
  "data": {
    "user": {
      "id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "role": "customer",
      "isVerified": false
    }
  }
}
```

### 1.2 Login User
**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "role": "customer",
      "avatar": "",
      "isVerified": true,
      "verificationStatus": "approved",
      "businessName": null,
      "businessType": null
    }
  }
}
```

### 1.3 Get Current User
**GET** `/api/auth/me`

**Headers:** `Authorization: Bearer <token>`

**Curl Example:**
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "role": "customer",
      "avatar": "",
      "isVerified": true,
      "isActive": true,
      "preferences": {
        "interests": [],
        "budget": null,
        "location": null
      },
      "stats": {
        "totalBookings": 0,
        "totalSpent": 0,
        "averageRating": 0
      },
      "createdAt": "2023-09-01T10:00:00.000Z",
      "updatedAt": "2023-09-01T10:00:00.000Z"
    }
  }
}
```

### 1.4 Update Profile
**PUT** `/api/auth/update-profile`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "preferences": {
    "interests": ["travel", "events"],
    "budget": {
      "min": 100,
      "max": 1000
    },
    "location": "New York"
  }
}
```

**Curl Example:**
```bash
curl -X PUT http://localhost:5000/api/auth/update-profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890",
    "preferences": {
      "interests": ["travel", "events"],
      "budget": {
        "min": 100,
        "max": 1000
      },
      "location": "New York"
    }
  }'
```

### 1.5 Update Password
**PUT** `/api/auth/update-password`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currentPassword": "password123",
  "newPassword": "newpassword123"
}
```

### 1.6 Forgot Password
**POST** `/api/auth/forgot-password`

**Request Body:**
```json
{
  "email": "john@example.com"
}
```

### 1.7 Reset Password
**POST** `/api/auth/reset-password/:token`

**Request Body:**
```json
{
  "password": "newpassword123"
}
```

### 1.8 Verify Email
**GET** `/api/auth/verify-email/:token`

### 1.9 Resend Verification
**POST** `/api/auth/resend-verification`

**Request Body:**
```json
{
  "email": "john@example.com"
}
```

### 1.10 Logout
**POST** `/api/auth/logout`

**Headers:** `Authorization: Bearer <token>`

---

## 2. User Management Endpoints (`/api/users`)

### 2.1 Get All Users (Admin Only)
**GET** `/api/users`

**Headers:** `Authorization: Bearer <admin_token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `role` (optional): Filter by role (customer, organizer, admin)
- `verificationStatus` (optional): Filter by verification status
- `isActive` (optional): Filter by active status

**Curl Example:**
```bash
curl -X GET "http://localhost:5000/api/users?page=1&limit=10&role=customer" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Expected Response:**
```json
{
  "success": true,
  "count": 5,
  "total": 25,
  "page": 1,
  "pages": 3,
  "data": {
    "users": [
      {
        "id": "64f1a2b3c4d5e6f7g8h9i0j1",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com",
        "role": "customer",
        "isVerified": true,
        "isActive": true,
        "createdAt": "2023-09-01T10:00:00.000Z"
      }
    ]
  }
}
```

### 2.2 Get Single User
**GET** `/api/users/:id`

**Headers:** `Authorization: Bearer <token>`

### 2.3 Update User
**PUT** `/api/users/:id`

**Headers:** `Authorization: Bearer <token>`

### 2.4 Delete User (Soft Delete)
**DELETE** `/api/users/:id`

**Headers:** `Authorization: Bearer <token>`

### 2.5 Upload Avatar
**POST** `/api/users/upload-avatar`

**Headers:** `Authorization: Bearer <token>`

**Content-Type:** `multipart/form-data`

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/users/upload-avatar \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -F "avatar=@/path/to/image.jpg"
```

### 2.6 Get User Statistics
**GET** `/api/users/stats`

**Headers:** `Authorization: Bearer <token>`

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "bookingStats": [
      {
        "_id": "completed",
        "count": 5,
        "totalAmount": 2500
      }
    ],
    "reviewStats": {
      "totalReviews": 3,
      "averageRating": 4.5
    },
    "favoriteCategories": [
      {
        "_id": "hotel",
        "count": 3
      }
    ]
  }
}
```

### 2.7 Get Organizer Statistics
**GET** `/api/users/organizer-stats`

**Headers:** `Authorization: Bearer <organizer_token>`

### 2.8 Get Organizer Applications (Admin Only)
**GET** `/api/users/organizer-applications`

**Headers:** `Authorization: Bearer <admin_token>`

### 2.9 Approve Organizer (Admin Only)
**PUT** `/api/users/approve-organizer/:id`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "adminNotes": "Application approved after document verification"
}
```

### 2.10 Reject Organizer (Admin Only)
**PUT** `/api/users/reject-organizer/:id`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "rejectionReason": "Incomplete documentation",
  "adminNotes": "Please resubmit with complete business license"
}
```

---

## 3. Listing Endpoints (`/api/listings`)

### 3.1 Get All Listings
**GET** `/api/listings`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`, `limit`: Pagination
- `type`: Filter by type (hotel, transport, event)
- `category`: Filter by category
- `city`: Filter by city
- `minPrice`, `maxPrice`: Price range
- `status`: Filter by status (for admin/organizer)

**Curl Example:**
```bash
curl -X GET "http://localhost:5000/api/listings?type=hotel&city=New%20York&minPrice=100&maxPrice=500" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Expected Response:**
```json
{
  "success": true,
  "count": 3,
  "total": 15,
  "page": 1,
  "pages": 5,
  "data": {
    "listings": [
      {
        "id": "64f1a2b3c4d5e6f7g8h9i0j2",
        "title": "Luxury Hotel Downtown",
        "description": "Beautiful hotel in downtown area",
        "type": "hotel",
        "category": "luxury",
        "location": {
          "address": "123 Main St",
          "city": "New York",
          "state": "NY",
          "country": "USA"
        },
        "pricing": {
          "basePrice": 200,
          "currency": "USD",
          "pricingType": "per_night"
        },
        "images": [
          {
            "url": "https://example.com/image1.jpg",
            "alt": "Hotel exterior",
            "isPrimary": true
          }
        ],
        "organizer": {
          "id": "64f1a2b3c4d5e6f7g8h9i0j3",
          "firstName": "Jane",
          "lastName": "Smith",
          "businessName": "Smith Hotels",
          "avatar": ""
        },
        "stats": {
          "totalBookings": 25,
          "averageRating": 4.5,
          "viewCount": 150
        },
        "status": "approved",
        "isActive": true,
        "createdAt": "2023-09-01T10:00:00.000Z"
      }
    ]
  }
}
```

### 3.2 Get Single Listing
**GET** `/api/listings/:id`

**Curl Example:**
```bash
curl -X GET http://localhost:5000/api/listings/64f1a2b3c4d5e6f7g8h9i0j2
```

### 3.3 Create Listing (Organizer Only)
**POST** `/api/listings`

**Headers:** `Authorization: Bearer <organizer_token>`

**Request Body:**
```json
{
  "title": "Amazing Event Venue",
  "description": "Perfect venue for corporate events and weddings",
  "type": "event",
  "category": "venue",
  "location": {
    "address": "456 Event St",
    "city": "Los Angeles",
    "state": "CA",
    "country": "USA",
    "coordinates": {
      "latitude": 34.0522,
      "longitude": -118.2437
    }
  },
  "pricing": {
    "basePrice": 5000,
    "currency": "USD",
    "pricingType": "per_booking"
  },
  "capacity": {
    "min": 50,
    "max": 200
  },
  "amenities": ["parking", "catering", "sound_system", "projector"],
  "eventDetails": {
    "startDate": "2023-12-01T00:00:00.000Z",
    "endDate": "2023-12-31T23:59:59.000Z",
    "startTime": "09:00",
    "endTime": "23:00",
    "eventType": "business",
    "requirements": ["insurance", "deposit"]
  },
  "availability": {
    "isAvailable": true,
    "availableDates": [
      {
        "date": "2023-12-15T00:00:00.000Z",
        "availableSlots": 1,
        "price": 5000
      }
    ]
  },
  "tags": ["corporate", "wedding", "conference"],
  "searchKeywords": ["venue", "event", "corporate", "wedding"]
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/listings \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Amazing Event Venue",
    "description": "Perfect venue for corporate events and weddings",
    "type": "event",
    "category": "venue",
    "location": {
      "address": "456 Event St",
      "city": "Los Angeles",
      "state": "CA",
      "country": "USA"
    },
    "pricing": {
      "basePrice": 5000,
      "currency": "USD",
      "pricingType": "per_booking"
    },
    "capacity": {
      "min": 50,
      "max": 200
    },
    "amenities": ["parking", "catering", "sound_system"]
  }'
```

### 3.4 Update Listing (Organizer Only)
**PUT** `/api/listings/:id`

**Headers:** `Authorization: Bearer <organizer_token>`

### 3.5 Delete Listing (Organizer Only)
**DELETE** `/api/listings/:id`

**Headers:** `Authorization: Bearer <organizer_token>`

### 3.6 Upload Listing Images (Organizer Only)
**POST** `/api/listings/:id/upload-images`

**Headers:** `Authorization: Bearer <organizer_token>`

**Content-Type:** `multipart/form-data`

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/listings/64f1a2b3c4d5e6f7g8h9i0j2/upload-images \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -F "images=@/path/to/image1.jpg" \
  -F "images=@/path/to/image2.jpg"
```

### 3.7 Search Listings
**GET** `/api/listings/search`

**Query Parameters:**
- `q`: Search query
- `type`, `category`, `city`, `state`: Filters
- `minPrice`, `maxPrice`: Price range
- `startDate`, `endDate`: Date range (for events)
- `amenities`: Comma-separated amenities
- `sort`: Sort by (price_low, price_high, rating, newest, popular)

**Curl Example:**
```bash
curl -X GET "http://localhost:5000/api/listings/search?q=hotel&city=New%20York&minPrice=100&maxPrice=500&sort=price_low"
```

### 3.8 Get Featured Listings
**GET** `/api/listings/featured`

**Query Parameters:**
- `limit`: Number of listings (default: 8)

### 3.9 Get Listings by Category
**GET** `/api/listings/category/:category`

### 3.10 Get Listings by Location
**GET** `/api/listings/location/:city`

### 3.11 Get Listing Statistics (Organizer Only)
**GET** `/api/listings/:id/stats`

**Headers:** `Authorization: Bearer <organizer_token>`

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "listing": {
      "id": "64f1a2b3c4d5e6f7g8h9i0j2",
      "title": "Luxury Hotel Downtown",
      "stats": {
        "totalBookings": 25,
        "averageRating": 4.5,
        "viewCount": 150
      }
    },
    "bookingStats": [
      {
        "_id": "confirmed",
        "count": 20,
        "totalRevenue": 40000
      }
    ],
    "monthlyBookings": [
      {
        "_id": {
          "year": 2023,
          "month": 9
        },
        "bookings": 5,
        "revenue": 10000
      }
    ],
    "reviewStats": {
      "totalReviews": 15,
      "averageRating": 4.5
    }
  }
}
```

---

## 4. Booking Endpoints (`/api/bookings`)

### 4.1 Get All Bookings
**GET** `/api/bookings`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: Filter by status
- `paymentStatus`: Filter by payment status
- `startDate`, `endDate`: Date range

**Curl Example:**
```bash
curl -X GET "http://localhost:5000/api/bookings?status=confirmed&page=1&limit=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Expected Response:**
```json
{
  "success": true,
  "count": 3,
  "total": 12,
  "page": 1,
  "pages": 2,
  "data": {
    "bookings": [
      {
        "id": "64f1a2b3c4d5e6f7g8h9i0j4",
        "bookingId": "YC000001",
        "customer": {
          "id": "64f1a2b3c4d5e6f7g8h9i0j1",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com",
          "phone": "+1234567890"
        },
        "organizer": {
          "id": "64f1a2b3c4d5e6f7g8h9i0j3",
          "firstName": "Jane",
          "lastName": "Smith",
          "businessName": "Smith Hotels",
          "email": "jane@example.com",
          "phone": "+1234567891"
        },
        "listing": {
          "id": "64f1a2b3c4d5e6f7g8h9i0j2",
          "title": "Luxury Hotel Downtown",
          "type": "hotel",
          "category": "luxury",
          "location": {
            "city": "New York",
            "state": "NY"
          },
          "pricing": {
            "basePrice": 200,
            "currency": "USD"
          }
        },
        "bookingDetails": {
          "startDate": "2023-12-01T00:00:00.000Z",
          "endDate": "2023-12-03T00:00:00.000Z",
          "quantity": 1,
          "guests": [
            {
              "name": "John Doe",
              "age": 30,
              "email": "john@example.com"
            }
          ],
          "specialRequests": "Late check-in requested"
        },
        "pricing": {
          "basePrice": 200,
          "totalAmount": 400,
          "currency": "USD"
        },
        "payment": {
          "method": "stripe",
          "status": "completed",
          "paidAt": "2023-09-01T10:30:00.000Z"
        },
        "status": "confirmed",
        "confirmedAt": "2023-09-01T10:30:00.000Z",
        "createdAt": "2023-09-01T10:00:00.000Z"
      }
    ]
  }
}
```

### 4.2 Get Single Booking
**GET** `/api/bookings/:id`

**Headers:** `Authorization: Bearer <token>`

### 4.3 Create Booking (Customer Only)
**POST** `/api/bookings`

**Headers:** `Authorization: Bearer <customer_token>`

**Request Body:**
```json
{
  "listing": "64f1a2b3c4d5e6f7g8h9i0j2",
  "bookingDetails": {
    "startDate": "2023-12-01T00:00:00.000Z",
    "endDate": "2023-12-03T00:00:00.000Z",
    "quantity": 1,
    "guests": [
      {
        "name": "John Doe",
        "age": 30,
        "email": "john@example.com",
        "phone": "+1234567890"
      }
    ],
    "specialRequests": "Late check-in requested"
  },
  "payment": {
    "method": "stripe"
  }
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/bookings \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "listing": "64f1a2b3c4d5e6f7g8h9i0j2",
    "bookingDetails": {
      "startDate": "2023-12-01T00:00:00.000Z",
      "endDate": "2023-12-03T00:00:00.000Z",
      "quantity": 1,
      "guests": [
        {
          "name": "John Doe",
          "age": 30,
          "email": "john@example.com"
        }
      ],
      "specialRequests": "Late check-in requested"
    },
    "payment": {
      "method": "stripe"
    }
  }'
```

### 4.4 Update Booking
**PUT** `/api/bookings/:id`

**Headers:** `Authorization: Bearer <token>`

### 4.5 Cancel Booking (Customer Only)
**PUT** `/api/bookings/:id/cancel`

**Headers:** `Authorization: Bearer <customer_token>`

**Request Body:**
```json
{
  "reason": "Change of plans"
}
```

### 4.6 Confirm Booking (Organizer Only)
**PUT** `/api/bookings/:id/confirm`

**Headers:** `Authorization: Bearer <organizer_token>`

### 4.7 Complete Booking (Organizer Only)
**PUT** `/api/bookings/:id/complete`

**Headers:** `Authorization: Bearer <organizer_token>`

### 4.8 Get Booking Messages
**GET** `/api/bookings/:id/messages`

**Headers:** `Authorization: Bearer <token>`

### 4.9 Send Booking Message
**POST** `/api/bookings/:id/messages`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "message": "Thank you for your booking! We look forward to hosting you."
}
```

### 4.10 Get Booking Statistics
**GET** `/api/bookings/stats`

**Headers:** `Authorization: Bearer <token>`

### 4.11 Get Upcoming Bookings
**GET** `/api/bookings/upcoming`

**Headers:** `Authorization: Bearer <token>`

### 4.12 Get Past Bookings
**GET** `/api/bookings/past`

**Headers:** `Authorization: Bearer <token>`

---

## 5. Review Endpoints (`/api/reviews`)

### 5.1 Get All Reviews
**GET** `/api/reviews`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`, `limit`: Pagination
- `user`: Filter by user ID
- `listing`: Filter by listing ID
- `minRating`: Minimum rating
- `startDate`, `endDate`: Date range

### 5.2 Get Single Review
**GET** `/api/reviews/:id`

**Headers:** `Authorization: Bearer <token>`

### 5.3 Create Review (Customer Only)
**POST** `/api/reviews`

**Headers:** `Authorization: Bearer <customer_token>`

**Request Body:**
```json
{
  "bookingId": "64f1a2b3c4d5e6f7g8h9i0j4",
  "rating": {
    "overall": 5,
    "cleanliness": 5,
    "location": 4,
    "service": 5,
    "value": 4
  },
  "title": "Excellent stay!",
  "comment": "The hotel was amazing with great service and clean rooms. Highly recommended!",
  "images": [
    {
      "url": "https://example.com/review1.jpg",
      "alt": "Hotel room"
    }
  ]
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/reviews \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "64f1a2b3c4d5e6f7g8h9i0j4",
    "rating": {
      "overall": 5,
      "cleanliness": 5,
      "location": 4,
      "service": 5,
      "value": 4
    },
    "title": "Excellent stay!",
    "comment": "The hotel was amazing with great service and clean rooms. Highly recommended!"
  }'
```

### 5.4 Update Review
**PUT** `/api/reviews/:id`

**Headers:** `Authorization: Bearer <token>`

### 5.5 Delete Review
**DELETE** `/api/reviews/:id`

**Headers:** `Authorization: Bearer <token>`

### 5.6 Mark Review as Helpful
**POST** `/api/reviews/:id/helpful`

**Headers:** `Authorization: Bearer <token>`

### 5.7 Add Organizer Response (Organizer Only)
**POST** `/api/reviews/:id/response`

**Headers:** `Authorization: Bearer <organizer_token>`

**Request Body:**
```json
{
  "response": "Thank you for your wonderful review! We're delighted you enjoyed your stay."
}
```

### 5.8 Get Reviews by Listing
**GET** `/api/reviews/listing/:listingId`

**Query Parameters:**
- `page`, `limit`: Pagination

### 5.9 Get Reviews by User
**GET** `/api/reviews/user/:userId`

**Query Parameters:**
- `page`, `limit`: Pagination

### 5.10 Get Review Statistics
**GET** `/api/reviews/stats/:listingId`

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "totalReviews": 25,
    "averageRating": 4.3,
    "ratingBreakdown": {
      "1": 1,
      "2": 2,
      "3": 5,
      "4": 8,
      "5": 9
    }
  }
}
```

---

## 6. Payment Endpoints (`/api/payments`)

### 6.1 Create Stripe Payment Intent
**POST** `/api/payments/create-intent`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "bookingId": "64f1a2b3c4d5e6f7g8h9i0j4",
  "paymentMethodId": "pm_1234567890"
}
```

**Curl Example:**
```bash
curl -X POST http://localhost:5000/api/payments/create-intent \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "64f1a2b3c4d5e6f7g8h9i0j4",
    "paymentMethodId": "pm_1234567890"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "clientSecret": "pi_1234567890_secret_abcdef",
    "paymentIntentId": "pi_1234567890",
    "status": "requires_confirmation"
  }
}
```

### 6.2 Confirm Stripe Payment
**POST** `/api/payments/confirm`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "paymentIntentId": "pi_1234567890"
}
```

### 6.3 Create Razorpay Order
**POST** `/api/payments/razorpay/create-order`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "bookingId": "64f1a2b3c4d5e6f7g8h9i0j4",
  "amount": 40000,
  "currency": "INR"
}
```

### 6.4 Verify Razorpay Payment
**POST** `/api/payments/razorpay/verify`

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "orderId": "order_1234567890",
  "paymentId": "pay_1234567890",
  "signature": "signature_string"
}
```

### 6.5 Get Payment Methods
**GET** `/api/payments/methods`

**Headers:** `Authorization: Bearer <token>`

### 6.6 Refund Payment (Admin Only)
**POST** `/api/payments/refund/:paymentId`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "amount": 20000,
  "reason": "Customer cancellation"
}
```

### 6.7 Get Payment History
**GET** `/api/payments/history`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`, `limit`: Pagination

### 6.8 Get Payment Statistics
**GET** `/api/payments/stats`

**Headers:** `Authorization: Bearer <token>`

---

## 7. Notification Endpoints (`/api/notifications`)

### 7.1 Get User Notifications
**GET** `/api/notifications`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`, `limit`: Pagination
- `type`: Filter by notification type
- `isRead`: Filter by read status
- `priority`: Filter by priority

**Curl Example:**
```bash
curl -X GET "http://localhost:5000/api/notifications?page=1&limit=20&isRead=false" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Expected Response:**
```json
{
  "success": true,
  "count": 5,
  "total": 12,
  "page": 1,
  "pages": 1,
  "data": {
    "notifications": [
      {
        "id": "64f1a2b3c4d5e6f7g8h9i0j5",
        "type": "booking_confirmed",
        "title": "Booking Confirmed",
        "message": "Your booking for Luxury Hotel Downtown has been confirmed",
        "data": {
          "bookingId": "YC000001",
          "listingId": "64f1a2b3c4d5e6f7g8h9i0j2"
        },
        "priority": "medium",
        "isRead": false,
        "createdAt": "2023-09-01T10:30:00.000Z",
        "timeAgo": "2h ago"
      }
    ]
  }
}
```

### 7.2 Get Single Notification
**GET** `/api/notifications/:id`

**Headers:** `Authorization: Bearer <token>`

### 7.3 Mark Notification as Read
**PUT** `/api/notifications/:id/read`

**Headers:** `Authorization: Bearer <token>`

### 7.4 Mark All Notifications as Read
**PUT** `/api/notifications/mark-all-read`

**Headers:** `Authorization: Bearer <token>`

### 7.5 Delete Notification
**DELETE** `/api/notifications/:id`

**Headers:** `Authorization: Bearer <token>`

### 7.6 Get Unread Count
**GET** `/api/notifications/unread-count`

**Headers:** `Authorization: Bearer <token>`

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "unreadCount": 5
  }
}
```

### 7.7 Create Notification (Admin Only)
**POST** `/api/notifications`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "recipient": "64f1a2b3c4d5e6f7g8h9i0j1",
  "type": "system_announcement",
  "title": "System Maintenance",
  "message": "Scheduled maintenance will occur on Sunday from 2-4 AM",
  "priority": "high",
  "data": {
    "url": "/maintenance-info"
  }
}
```

---

## 8. Admin Endpoints (`/api/admin`)

### 8.1 Get Dashboard Statistics
**GET** `/api/admin/dashboard`

**Headers:** `Authorization: Bearer <admin_token>`

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "userStats": [
      {
        "_id": "customer",
        "count": 150
      },
      {
        "_id": "organizer",
        "count": 25
      }
    ],
    "organizerStats": [
      {
        "_id": "approved",
        "count": 20
      },
      {
        "_id": "pending",
        "count": 5
      }
    ],
    "listingStats": [
      {
        "_id": "approved",
        "count": 100
      },
      {
        "_id": "pending",
        "count": 15
      }
    ],
    "bookingStats": [
      {
        "_id": "confirmed",
        "count": 200,
        "totalRevenue": 50000
      }
    ],
    "monthlyRevenue": [
      {
        "_id": {
          "year": 2023,
          "month": 9
        },
        "revenue": 15000,
        "bookings": 45
      }
    ],
    "recentBookings": [...],
    "recentListings": [...],
    "pendingApprovals": 15,
    "pendingOrganizers": 5
  }
}
```

### 8.2 Get System Statistics
**GET** `/api/admin/stats`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.3 Get All Users (Admin)
**GET** `/api/admin/users`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.4 Get Single User (Admin)
**GET** `/api/admin/users/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.5 Update User (Admin)
**PUT** `/api/admin/users/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.6 Delete User (Admin)
**DELETE** `/api/admin/users/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.7 Get All Listings (Admin)
**GET** `/api/admin/listings`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.8 Get Single Listing (Admin)
**GET** `/api/admin/listings/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.9 Update Listing (Admin)
**PUT** `/api/admin/listings/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.10 Delete Listing (Admin)
**DELETE** `/api/admin/listings/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.11 Approve Listing (Admin)
**PUT** `/api/admin/listings/:id/approve`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "adminNotes": "Listing approved after verification"
}
```

### 8.12 Reject Listing (Admin)
**PUT** `/api/admin/listings/:id/reject`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "rejectionReason": "Incomplete information",
  "adminNotes": "Please provide complete address and contact details"
}
```

### 8.13 Get All Bookings (Admin)
**GET** `/api/admin/bookings`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.14 Get Single Booking (Admin)
**GET** `/api/admin/bookings/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.15 Update Booking (Admin)
**PUT** `/api/admin/bookings/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.16 Get All Reviews (Admin)
**GET** `/api/admin/reviews`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.17 Get Single Review (Admin)
**GET** `/api/admin/reviews/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.18 Update Review (Admin)
**PUT** `/api/admin/reviews/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.19 Delete Review (Admin)
**DELETE** `/api/admin/reviews/:id`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.20 Get Reports
**GET** `/api/admin/reports`

**Headers:** `Authorization: Bearer <admin_token>`

### 8.21 Send System Announcement
**POST** `/api/admin/announcement`

**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "title": "System Update",
  "message": "New features have been added to the platform",
  "priority": "medium",
  "targetRoles": ["customer", "organizer"]
}
```

---

## 9. Health Check & Documentation

### 9.1 Health Check
**GET** `/health`

**Curl Example:**
```bash
curl -X GET http://localhost:5000/health
```

**Expected Response:**
```json
{
  "status": "OK",
  "message": "YatraConnect Backend is running",
  "timestamp": "2023-09-01T10:00:00.000Z"
}
```

### 9.2 API Documentation
**GET** `/docs`

### 9.3 API Tester
**GET** `/docs/tester`

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Not authorized to access this resource"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Access denied. Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Rate Limiting

The API implements rate limiting:
- **Limit**: 100 requests per 15 minutes per IP
- **Response**: 429 Too Many Requests when limit exceeded

---

## Socket.IO Events

The server supports real-time notifications via Socket.IO:

### Connection
```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: 'your_jwt_token'
  }
});
```

### Events
- `notification`: New notification received
- `booking_update`: Booking status updated
- `message`: New message in booking chat

---

## File Uploads

### Supported Formats
- **Images**: JPG, PNG, GIF, WebP
- **Documents**: PDF, DOC, DOCX (for verification)

### Size Limits
- **Images**: 10MB per file
- **Documents**: 25MB per file

### Upload Endpoints
- User avatars: `/api/users/upload-avatar`
- Listing images: `/api/listings/:id/upload-images`

---

## Environment Variables

Required environment variables (see `env.example`):

```bash
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/yatraconnect

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Payments
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Frontend
FRONTEND_URL=http://localhost:3000
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Start the server:**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

4. **Seed demo data (optional):**
   ```bash
   npm run seed
   ```

5. **Access API documentation:**
   - Open http://localhost:5000/docs
   - Use API tester at http://localhost:5000/docs/tester

---

## Support

For API support and questions, please refer to the documentation or contact the development team.
