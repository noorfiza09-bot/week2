const User = require('../models/User');
const {
  sendTokenResponse,
  generateAccessToken,
  verifyRefreshToken,
} = require('../utils/tokenUtils');
const { sendSuccess, sendError, ApiError } = require('../utils/apiResponse');

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    // 2. Create user (password hashed via pre-save hook in model)
    const user = await User.create({ name, email, password });

    // 3. Generate tokens and send response
    const refreshToken = sendTokenResponse(user, 201, res, 'Account created successfully');

    // 4. Save refresh token to DB (hashed in production ideally)
    await User.findByIdAndUpdate(user._id, { refreshToken });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find user (explicitly select password and refreshToken)
    const user = await User.findOne({ email }).select('+password +refreshToken');

    if (!user) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    // 2. Check if account is locked (brute-force protection)
    if (user.isLocked) {
      const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return sendError(
        res,
        423,
        `Account temporarily locked. Try again in ${lockTimeRemaining} minute(s).`
      );
    }

    // 3. Check if account is active
    if (!user.isActive) {
      return sendError(res, 403, 'Account deactivated. Please contact support.');
    }

    // 4. Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      // Increment failed attempts
      await user.incLoginAttempts();
      return sendError(res, 401, 'Invalid email or password.');
    }

    // 5. Reset login attempts on successful login
    await User.findByIdAndUpdate(user._id, {
      $set: { loginAttempts: 0, lastLogin: new Date() },
      $unset: { lockUntil: 1 },
    });

    // 6. Generate tokens and send response
    const refreshToken = sendTokenResponse(user, 200, res, 'Login successful');

    // 7. Save refresh token to DB
    await User.findByIdAndUpdate(user._id, { refreshToken });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    // Clear refresh token from DB
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });

    // Clear cookie
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return sendSuccess(res, 200, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Refresh access token using refresh token
// @route   POST /api/auth/refresh-token
// @access  Public (requires valid refresh token cookie)
// ─────────────────────────────────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!token) {
      return sendError(res, 401, 'No refresh token provided. Please log in.');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return sendError(res, 401, 'Invalid or expired refresh token. Please log in.');
    }

    // Find user and match refresh token
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== token) {
      return sendError(res, 401, 'Refresh token mismatch. Please log in.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Account deactivated.');
    }

    // Issue new access token
    const newAccessToken = generateAccessToken(user._id, user.role);

    return sendSuccess(res, 200, 'Token refreshed successfully', {
      accessToken: newAccessToken,
      expiresIn: process.env.JWT_EXPIRE || '7d',
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get currently logged-in user
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return sendError(res, 404, 'User not found.');
    }
    return sendSuccess(res, 200, 'User fetched successfully', {
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Fetch user with password
    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 400, 'Current password is incorrect.');
    }

    // Update password (pre-save hook will hash it)
    user.password = newPassword;
    await user.save();

    return sendSuccess(res, 200, 'Password changed successfully. Please log in again.');
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete own account
// @route   DELETE /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const deleteAccount = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.clearCookie('refreshToken');
    return sendSuccess(res, 200, 'Account deleted successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  getMe,
  changePassword,
  deleteAccount,
};
