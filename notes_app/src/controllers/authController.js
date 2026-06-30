const bcrypt = require('bcryptjs');
const User = require('../models/User');
const db = require('../config/db');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');

const REFRESH_EXPIRES_DAYS = 7;

function storeRefreshToken(userId, token) {
  const expiresAt = new Date(
    Date.now() + REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  db.insertRefreshToken({ userId, token, expiresAt });
}

function issueTokens(user) {
  const payload = { userId: user.id };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  storeRefreshToken(user.id, refreshToken);
  return { accessToken, refreshToken };
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existing = User.findByEmail(email.toLowerCase().trim());
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      hashedPassword,
    });

    const { accessToken, refreshToken } = issueTokens(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const userRow = User.findByEmail(email.toLowerCase().trim());
    if (!userRow) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, userRow.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    const { accessToken, refreshToken } = issueTokens(user);

    res.json({
      success: true,
      message: 'Login successful.',
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token is required.' });
    }

    const stored = db.findRefreshToken(refreshToken);

    if (!stored) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    if (new Date(stored.expires_at) < new Date()) {
      db.deleteRefreshToken(refreshToken);
      return res.status(401).json({ success: false, message: 'Refresh token expired.' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      db.deleteRefreshToken(refreshToken);
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const user = User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }

    // Rotate refresh token: delete old, issue new
    db.deleteRefreshToken(refreshToken);
    const tokens = issueTokens(user);

    res.json({
      success: true,
      message: 'Token refreshed successfully.',
      data: tokens,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      db.deleteRefreshToken(refreshToken);
    }
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

module.exports = { register, login, refresh, logout, getMe };
