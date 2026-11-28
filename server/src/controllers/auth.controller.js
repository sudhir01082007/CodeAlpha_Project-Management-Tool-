import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import logger from '../utils/logger.js';

/**
 * Helper to generate JWT Token
 */
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'codealpha_pm_dev_secret_key_2026',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  const { fullName, name, username, email, password, profileImage, bio } = req.body;

  const actualFullName = (fullName || name || '').trim();
  const actualUsername = (username || '').trim().toLowerCase();
  const actualEmail = (email || '').trim().toLowerCase();

  // Validate required fields
  if (!actualFullName) {
    res.status(400);
    throw new Error('Please provide your full name');
  }
  if (!actualUsername) {
    res.status(400);
    throw new Error('Please provide a username');
  }
  if (!actualEmail) {
    res.status(400);
    throw new Error('Please provide a valid email address');
  }
  if (!password || password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters long');
  }

  // Check if email already exists
  const emailExists = await User.findOne({ email: actualEmail });
  if (emailExists) {
    res.status(400);
    throw new Error('A user with this email address already exists');
  }

  // Check if username already exists
  const usernameExists = await User.findOne({ username: actualUsername });
  if (usernameExists) {
    res.status(400);
    throw new Error('Username is already taken. Please choose another username');
  }

  // Create new user in MongoDB (password will be hashed by User schema pre-save hook)
  const user = await User.create({
    fullName: actualFullName,
    username: actualUsername,
    email: actualEmail,
    password,
    profileImage: profileImage || '',
    bio: bio || '',
    role: 'user',
  });

  // Generate JWT token
  const token = generateToken(user._id);

  // Return token and safe user payload
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: {
      _id: user._id,
      id: user._id,
      fullName: user.fullName,
      name: user.fullName,
      username: user.username,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
      avatar: user.profileImage,
      bio: user.bio,
      createdAt: user.createdAt,
    },
  });
});

/**
 * @desc    Authenticate user and get token (Login)
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const inputIdentifier = (email || '').trim();

  // Validate inputs
  if (!inputIdentifier || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  // Find user by email or username, explicitly selecting password
  const user = await User.findOne({
    $or: [
      { email: inputIdentifier.toLowerCase() },
      { username: inputIdentifier.toLowerCase() },
    ],
  }).select('+password');

  // Check user existence
  if (!user) {
    logger.warn('Failed authentication attempt: user not found', { identifier: inputIdentifier, ip: req.ip });
    res.status(401);
    throw new Error('Invalid email or password');
  }

  // Compare passwords
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    logger.warn('Failed authentication attempt: incorrect password', { identifier: inputIdentifier, ip: req.ip });
    res.status(401);
    throw new Error('Invalid email or password');
  }

  // Generate token
  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      _id: user._id,
      id: user._id,
      fullName: user.fullName,
      name: user.fullName,
      username: user.username,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
      avatar: user.profileImage,
      bio: user.bio,
      createdAt: user.createdAt,
    },
  });
});

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
  // req.user is set by the protect middleware
  res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      id: req.user._id,
      fullName: req.user.fullName,
      name: req.user.fullName,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
      profileImage: req.user.profileImage,
      avatar: req.user.profileImage,
      bio: req.user.bio,
      createdAt: req.user.createdAt,
    },
  });
});

/**
 * @desc    Logout user / clear token session
 * @route   POST /api/auth/logout
 * @access  Public
 */
export const logout = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export default {
  register,
  login,
  getMe,
  logout,
};
