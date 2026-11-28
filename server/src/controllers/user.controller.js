import User from '../models/User.js';
import Project from '../models/Project.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Format user object into a safe public profile
 */
const formatSafeUser = (user) => {
  return {
    _id: user._id,
    id: user._id,
    fullName: user.fullName,
    name: user.fullName,
    username: user.username,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage || '',
    avatar: user.profileImage || '',
    bio: user.bio || '',
    department: user.department || 'Engineering',
    phone: user.phone || '',
    location: user.location || '',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

/**
 * @desc    Get logged-in user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    user: formatSafeUser(user),
  });
});

/**
 * @desc    Update logged-in user's profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
export const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  const {
    fullName,
    name,
    username,
    bio,
    profileImage,
    avatar,
    department,
    phone,
    location,
  } = req.body;

  // Validate and update fullName
  if (fullName !== undefined || name !== undefined) {
    const newName = (fullName || name || '').trim();
    if (!newName) {
      res.status(400);
      throw new Error('Full name cannot be empty');
    }
    user.fullName = newName;
  }

  // Validate and update username
  if (username !== undefined) {
    const newUsername = username.trim().toLowerCase();
    if (newUsername.length < 3) {
      res.status(400);
      throw new Error('Username must be at least 3 characters long');
    }

    if (newUsername !== user.username) {
      // Check if new username is already taken by another user
      const existingUser = await User.findOne({
        username: newUsername,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        res.status(400);
        throw new Error('Username is already taken. Please choose another username');
      }
      user.username = newUsername;
    }
  }

  // Update optional bio
  if (bio !== undefined) {
    user.bio = bio.trim();
  }

  // Update profile image / avatar URL
  if (profileImage !== undefined || avatar !== undefined) {
    user.profileImage = (profileImage !== undefined ? profileImage : avatar).trim();
  }

  // Update other optional profile fields
  if (department !== undefined) {
    user.department = department.trim();
  }
  if (phone !== undefined) {
    user.phone = phone.trim();
  }
  if (location !== undefined) {
    user.location = location.trim();
  }

  const updatedUser = await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: formatSafeUser(updatedUser),
  });
});

/**
 * @desc    Get list of registered users for team collaboration
 * @route   GET /api/users
 * @access  Private
 */
export const getUsers = asyncHandler(async (req, res) => {
  const { search } = req.query;

  let query = {};
  if (search && search.trim()) {
    const searchRegex = new RegExp(search.trim(), 'i');
    query = {
      $or: [
        { fullName: searchRegex },
        { username: searchRegex },
        { email: searchRegex },
      ],
    };
  }

  const users = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 });

  // Compute live project membership information for all users
  const userIds = users.map((u) => u._id);
  const userProjects = await Project.find({
    $or: [{ owner: { $in: userIds } }, { members: { $in: userIds } }],
  }).select('_id id name title category color status owner members');

  const usersWithProjects = users.map((u) => {
    const formatted = formatSafeUser(u);
    const uIdStr = u._id.toString();

    const memberOf = userProjects.filter((p) => {
      const isOwner = p.owner && p.owner.toString() === uIdStr;
      const isMember = Array.isArray(p.members) && p.members.some((m) => m.toString() === uIdStr);
      return isOwner || isMember;
    });

    return {
      ...formatted,
      projectsCount: memberOf.length,
      projects: memberOf.map((p) => ({
        id: p._id,
        _id: p._id,
        name: p.name || p.title,
        title: p.name || p.title,
        category: p.category,
        color: p.color,
        isOwner: p.owner && p.owner.toString() === uIdStr,
      })),
    };
  });

  res.status(200).json({
    success: true,
    count: usersWithProjects.length,
    users: usersWithProjects,
  });
});

/**
 * @desc    Get specific user's public profile
 * @route   GET /api/users/:id
 * @access  Private
 */
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    user: formatSafeUser(user),
  });
});

export default {
  getUserProfile,
  updateUserProfile,
  getUsers,
  getUserById,
};
