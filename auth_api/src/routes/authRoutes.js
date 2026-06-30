const express = require('express');
const router = express.Router();

const {
  register,
  login,
  logout,
  refreshToken,
  getMe,
  changePassword,
  deleteAccount,
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');
const {
  registerValidation,
  loginValidation,
  changePasswordValidation,
} = require('../middleware/validationMiddleware');

// ─── Public Routes ────────────────────────────────────────────────────────────

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { name, email, password, confirmPassword }
 */
router.post('/register', registerValidation, register);

/**
 * @route   POST /api/auth/login
 * @desc    Login with email and password
 * @access  Public
 * @body    { email, password }
 */
router.post('/login', loginValidation, login);

/**
 * @route   POST /api/auth/refresh-token
 * @desc    Get a new access token using refresh token (in cookie or body)
 * @access  Public
 */
router.post('/refresh-token', refreshToken);

// ─── Protected Routes (require valid JWT) ────────────────────────────────────

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user and invalidate refresh token
 * @access  Private
 */
router.post('/logout', protect, logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged-in user profile
 * @access  Private
 */
router.get('/me', protect, getMe);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 * @body    { currentPassword, newPassword }
 */
router.put('/change-password', protect, changePasswordValidation, changePassword);

/**
 * @route   DELETE /api/auth/me
 * @desc    Delete own account
 * @access  Private
 */
router.delete('/me', protect, deleteAccount);

module.exports = router;
