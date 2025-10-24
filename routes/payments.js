const express = require('express');
const {
  createPaymentIntent,
  confirmPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getPaymentMethods,
  refundPayment,
  getPaymentHistory,
  getPaymentStats
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// All routes are protected
router.use(protect);

// Payment routes
router.post('/create-intent', createPaymentIntent);
router.post('/confirm', confirmPayment);
router.post('/razorpay/create-order', createRazorpayOrder);
router.post('/razorpay/verify', verifyRazorpayPayment);
router.get('/methods', getPaymentMethods);
router.post('/refund/:paymentId', authorize('admin'), refundPayment);
router.get('/history', validatePagination, getPaymentHistory);
router.get('/stats', getPaymentStats);

module.exports = router;
