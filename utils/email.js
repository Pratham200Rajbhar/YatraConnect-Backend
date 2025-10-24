const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email
const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `YatraConnect <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      html: options.message
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending error:', error);
    throw error;
  }
};

// Send welcome email
const sendWelcomeEmail = async (user) => {
  const message = `
    <h2>Welcome to YatraConnect!</h2>
    <p>Hi ${user.firstName},</p>
    <p>Thank you for joining YatraConnect. We're excited to have you on board!</p>
    <p>You can now start exploring amazing travel experiences and events.</p>
    <p>Best regards,<br>The YatraConnect Team</p>
  `;

  return sendEmail({
    email: user.email,
    subject: 'Welcome to YatraConnect!',
    message
  });
};

// Send booking confirmation email
const sendBookingConfirmation = async (user, booking) => {
  const message = `
    <h2>Booking Confirmed!</h2>
    <p>Hi ${user.firstName},</p>
    <p>Your booking has been confirmed. Here are the details:</p>
    <ul>
      <li>Booking ID: ${booking.bookingId}</li>
      <li>Start Date: ${booking.bookingDetails.startDate.toLocaleDateString()}</li>
      <li>End Date: ${booking.bookingDetails.endDate.toLocaleDateString()}</li>
      <li>Total Amount: ${booking.pricing.currency} ${booking.pricing.totalAmount}</li>
    </ul>
    <p>Thank you for choosing YatraConnect!</p>
  `;

  return sendEmail({
    email: user.email,
    subject: 'Booking Confirmed - YatraConnect',
    message
  });
};

// Send password reset email
const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  
  const message = `
    <h2>Password Reset Request</h2>
    <p>Hi ${user.firstName},</p>
    <p>You requested a password reset. Please click the link below to reset your password:</p>
    <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
    <p>If the button doesn't work, copy and paste this link: ${resetUrl}</p>
    <p>This link will expire in 10 minutes.</p>
    <p>If you didn't request this, please ignore this email.</p>
  `;

  return sendEmail({
    email: user.email,
    subject: 'Password Reset Request - YatraConnect',
    message
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendBookingConfirmation,
  sendPasswordResetEmail
};
