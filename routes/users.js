const express = require('express');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  uploadAvatar,
  getOrganizerApplications,
  approveOrganizer,
  rejectOrganizer,
  getUserStats,
  getOrganizerStats
} = require('../controllers/userController');
const { protect, authorize, checkOwnership } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// All routes are protected
router.use(protect);

// User routes
router.get('/', authorize('admin'), validatePagination, getUsers);
router.get('/stats', getUserStats);
router.get('/organizer-stats', authorize('organizer'), getOrganizerStats);
router.get('/organizer-applications', authorize('admin'), getOrganizerApplications);
router.get('/:id', validateObjectId(), getUser);
router.put('/:id', validateObjectId(), checkOwnership(require('../models/User')), updateUser);
router.delete('/:id', validateObjectId(), checkOwnership(require('../models/User')), deleteUser);
router.post('/upload-avatar', upload.single('avatar'), uploadAvatar);

// Admin routes for organizer management
router.put('/approve-organizer/:id', authorize('admin'), validateObjectId(), approveOrganizer);
router.put('/reject-organizer/:id', authorize('admin'), validateObjectId(), rejectOrganizer);

module.exports = router;
