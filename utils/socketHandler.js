const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Store connected users
const connectedUsers = new Map();

// Initialize socket handlers
const initializeSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.userId} connected`);
    
    // Store user connection
    connectedUsers.set(socket.userId, socket);
    
    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Handle joining listing rooms (for real-time updates)
    socket.on('join_listing', (listingId) => {
      socket.join(`listing_${listingId}`);
      console.log(`User ${socket.userId} joined listing ${listingId}`);
    });

    // Handle leaving listing rooms
    socket.on('leave_listing', (listingId) => {
      socket.leave(`listing_${listingId}`);
      console.log(`User ${socket.userId} left listing ${listingId}`);
    });

    // Handle joining booking rooms
    socket.on('join_booking', (bookingId) => {
      socket.join(`booking_${bookingId}`);
      console.log(`User ${socket.userId} joined booking ${bookingId}`);
    });

    // Handle leaving booking rooms
    socket.on('leave_booking', (bookingId) => {
      socket.leave(`booking_${bookingId}`);
      console.log(`User ${socket.userId} left booking ${bookingId}`);
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      socket.to(`booking_${data.bookingId}`).emit('user_typing', {
        userId: socket.userId,
        userName: socket.user.firstName
      });
    });

    socket.on('typing_stop', (data) => {
      socket.to(`booking_${data.bookingId}`).emit('user_stopped_typing', {
        userId: socket.userId
      });
    });

    // Handle new message
    socket.on('new_message', async (data) => {
      try {
        // Emit to all users in the booking room
        io.to(`booking_${data.bookingId}`).emit('message_received', {
          id: data.id,
          sender: socket.userId,
          senderName: socket.user.firstName,
          message: data.message,
          timestamp: new Date()
        });

        // Create notification for other users in the booking
        // This would typically involve finding the booking and notifying the other party
        // Implementation depends on your booking model structure
      } catch (error) {
        console.error('Error handling new message:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected`);
      connectedUsers.delete(socket.userId);
    });
  });
};

// Send notification to user
const sendNotificationToUser = (io, userId, notification) => {
  const userSocket = connectedUsers.get(userId);
  if (userSocket) {
    userSocket.emit('notification', notification);
  }
  
  // Also emit to user's personal room
  io.to(`user_${userId}`).emit('notification', notification);
};

// Send notification to multiple users
const sendNotificationToUsers = (io, userIds, notification) => {
  userIds.forEach(userId => {
    sendNotificationToUser(io, userId, notification);
  });
};

// Send booking update to relevant users
const sendBookingUpdate = (io, booking) => {
  // Notify customer
  sendNotificationToUser(io, booking.customer.toString(), {
    type: 'booking_update',
    title: 'Booking Updated',
    message: `Your booking ${booking.bookingId} has been updated`,
    data: { bookingId: booking.bookingId }
  });

  // Notify organizer
  sendNotificationToUser(io, booking.organizer.toString(), {
    type: 'booking_update',
    title: 'Booking Updated',
    message: `Booking ${booking.bookingId} has been updated`,
    data: { bookingId: booking.bookingId }
  });

  // Emit to booking room
  io.to(`booking_${booking._id}`).emit('booking_updated', booking);
};

// Send listing update to interested users
const sendListingUpdate = (io, listing) => {
  // Emit to listing room
  io.to(`listing_${listing._id}`).emit('listing_updated', listing);
};

// Send system announcement to all connected users
const sendSystemAnnouncement = (io, announcement) => {
  io.emit('system_announcement', announcement);
};

// Get connected users count
const getConnectedUsersCount = () => {
  return connectedUsers.size;
};

// Check if user is online
const isUserOnline = (userId) => {
  return connectedUsers.has(userId);
};

module.exports = {
  initializeSocket,
  sendNotificationToUser,
  sendNotificationToUsers,
  sendBookingUpdate,
  sendListingUpdate,
  sendSystemAnnouncement,
  getConnectedUsersCount,
  isUserOnline
};
