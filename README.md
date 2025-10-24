# YatraConnect Backend

A comprehensive MERN stack backend for YatraConnect - an event and travel booking platform with multi-role support (Customer, Organizer/Partner, Admin).

## 🚀 Features

### User Authentication & Authorization
- JWT-based authentication for customers, organizers, and admins
- User registration, login, password reset
- Email verification system
- Role-based access control (RBAC)

### Customer Features
- Search and filter hotels, transportation, and events
- Book services and events
- Manage bookings (view, cancel, modify)
- Leave reviews and ratings
- Real-time notifications

### Organizer/Partner Features
- Register and apply for verification
- CRUD operations for managing listings (hotels, transport, events)
- View analytics (attendance, reviews, revenue)
- Manage bookings for their services/events
- Respond to customer reviews

### Admin Features
- Approve/reject organizers and listings
- Moderate all content (listings, users, reviews)
- Handle disputes and refunds
- Access comprehensive reporting
- Send system announcements

### Additional Features
- Real-time notifications with Socket.IO
- Email notification system
- Payment gateway integration (Stripe & Razorpay)
- Image upload with Cloudinary
- Comprehensive search and filtering
- Review and rating system
- Booking management system

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer + Cloudinary
- **Email**: Nodemailer
- **Real-time**: Socket.IO
- **Payments**: Stripe & Razorpay
- **Validation**: Express-validator
- **Security**: Helmet, CORS, Rate limiting
- **Containerization**: Docker & Docker Compose

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (v6.0 or higher)
- Redis (optional, for caching)
- Docker & Docker Compose (optional)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd yatraconnect-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Copy the example environment file and configure your variables:

```bash
cp env.example .env
```

Update the `.env` file with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/yatraconnect

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Payment Gateway Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

### 4. Start the Application

#### Development Mode
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```

### 5. Seed Sample Data (Optional)

```bash
npm run seed
```

## 🐳 Docker Setup

### Development with Docker

```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up --build

# Stop development environment
docker-compose -f docker-compose.dev.yml down
```

### Production with Docker

```bash
# Start production environment
docker-compose up --build

# Stop production environment
docker-compose down
```

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | User login | Public |
| POST | `/api/auth/forgot-password` | Request password reset | Public |
| POST | `/api/auth/reset-password/:token` | Reset password | Public |
| GET | `/api/auth/verify-email/:token` | Verify email | Public |
| GET | `/api/auth/me` | Get current user | Private |
| PUT | `/api/auth/update-profile` | Update user profile | Private |
| PUT | `/api/auth/update-password` | Update password | Private |

### User Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/users` | Get all users | Admin |
| GET | `/api/users/:id` | Get user by ID | Private |
| PUT | `/api/users/:id` | Update user | Private/Admin |
| DELETE | `/api/users/:id` | Delete user | Private/Admin |
| GET | `/api/users/stats` | Get user statistics | Private |
| POST | `/api/users/upload-avatar` | Upload user avatar | Private |

### Listing Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/listings` | Get all listings | Private |
| GET | `/api/listings/search` | Search listings | Public |
| GET | `/api/listings/featured` | Get featured listings | Public |
| GET | `/api/listings/:id` | Get listing by ID | Public |
| POST | `/api/listings` | Create new listing | Organizer |
| PUT | `/api/listings/:id` | Update listing | Organizer |
| DELETE | `/api/listings/:id` | Delete listing | Organizer |
| POST | `/api/listings/:id/upload-images` | Upload listing images | Organizer |

### Booking Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/bookings` | Get all bookings | Private |
| GET | `/api/bookings/:id` | Get booking by ID | Private |
| POST | `/api/bookings` | Create new booking | Customer |
| PUT | `/api/bookings/:id` | Update booking | Private |
| PUT | `/api/bookings/:id/cancel` | Cancel booking | Customer |
| PUT | `/api/bookings/:id/confirm` | Confirm booking | Organizer |
| PUT | `/api/bookings/:id/complete` | Complete booking | Organizer |

### Review System

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/reviews` | Get all reviews | Private |
| GET | `/api/reviews/listing/:listingId` | Get reviews by listing | Public |
| GET | `/api/reviews/user/:userId` | Get reviews by user | Public |
| POST | `/api/reviews` | Create new review | Customer |
| PUT | `/api/reviews/:id` | Update review | Private |
| DELETE | `/api/reviews/:id` | Delete review | Private |
| POST | `/api/reviews/:id/helpful` | Mark review as helpful | Private |

### Payment Integration

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/payments/create-intent` | Create Stripe payment intent | Private |
| POST | `/api/payments/confirm` | Confirm Stripe payment | Private |
| POST | `/api/payments/razorpay/create-order` | Create Razorpay order | Private |
| POST | `/api/payments/razorpay/verify` | Verify Razorpay payment | Private |
| GET | `/api/payments/methods` | Get available payment methods | Private |
| POST | `/api/payments/refund/:paymentId` | Process refund | Admin |

### Notification System

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/notifications` | Get user notifications | Private |
| GET | `/api/notifications/unread-count` | Get unread count | Private |
| PUT | `/api/notifications/:id/read` | Mark as read | Private |
| PUT | `/api/notifications/mark-all-read` | Mark all as read | Private |
| DELETE | `/api/notifications/:id` | Delete notification | Private |

### Admin Panel

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/admin/dashboard` | Get dashboard stats | Admin |
| GET | `/api/admin/users` | Get all users | Admin |
| GET | `/api/admin/listings` | Get all listings | Admin |
| GET | `/api/admin/bookings` | Get all bookings | Admin |
| GET | `/api/admin/reviews` | Get all reviews | Admin |
| PUT | `/api/admin/listings/:id/approve` | Approve listing | Admin |
| PUT | `/api/admin/listings/:id/reject` | Reject listing | Admin |
| GET | `/api/admin/reports` | Get system reports | Admin |

## 🔧 Configuration

### Database Models

#### User Model
- Personal information (name, email, phone)
- Role-based access (customer, organizer, admin)
- Business information (for organizers)
- Verification status and documents
- Preferences and statistics

#### Listing Model
- Basic information (title, description, type)
- Location and pricing details
- Type-specific fields (hotel, transport, event)
- Availability and capacity
- Images and amenities
- Statistics and reviews

#### Booking Model
- Customer and organizer references
- Booking details (dates, quantity, guests)
- Pricing breakdown
- Payment information
- Status tracking
- Communication messages

#### Review Model
- User and listing references
- Rating system (overall + specific ratings)
- Review content and images
- Organizer responses
- Helpful votes
- Verification status

#### Notification Model
- Recipient and sender information
- Notification type and content
- Priority and channel
- Status tracking
- Expiration handling

### Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting
- CORS configuration
- Helmet security headers
- Input validation and sanitization
- File upload restrictions

### Error Handling

- Centralized error handling middleware
- Custom error classes
- Validation error handling
- Database error handling
- Payment gateway error handling

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📊 Monitoring & Logging

- Health check endpoint (`/health`)
- Request logging with Morgan
- Error logging
- Performance monitoring
- Database query optimization

## 🚀 Deployment

### Environment Variables for Production

Ensure all environment variables are properly configured for production:

- Use strong JWT secrets
- Configure production database URLs
- Set up proper email credentials
- Configure payment gateway keys
- Set up Cloudinary for image storage
- Configure CORS for production domains

### Docker Deployment

```bash
# Build and start production containers
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

### Manual Deployment

1. Install dependencies: `npm ci --only=production`
2. Set environment variables
3. Start the application: `npm start`
4. Use PM2 for process management: `pm2 start server.js`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Version History

- **v1.0.0** - Initial release with core features
- **v1.1.0** - Added payment integration
- **v1.2.0** - Added real-time notifications
- **v1.3.0** - Enhanced admin panel

## 📞 Contact

- **Email**: support@yatraconnect.com
- **Website**: https://yatraconnect.com
- **Documentation**: https://docs.yatraconnect.com

---

**YatraConnect Backend** - Powering the future of travel and event booking! 🚀
