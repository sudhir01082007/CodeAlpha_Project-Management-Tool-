import mongoose from 'mongoose';
import Project from '../models/Project.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from './notification.controller.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

// Safe user fields for population
const USER_POPULATE_FIELDS = '_id id fullName username email role profileImage avatar';

/**
 * Format project object to include UI convenience fields (title, progress, tasksCount)
 */
const formatProjectResponse = (project) => {
  const p = project.toObject ? project.toObject() : project;
  return {
    ...p,
    title: p.name || p.title,
    // Add fallback progress and tasksCount if not stored yet
    progress: p.progress !== undefined ? p.progress : (p.status === 'completed' ? 100 : p.status === 'active' ? 50 : 15),
    tasksCount: p.tasksCount || { total: 0, completed: 0 },
  };
};

/**
 * @desc    Create a new project
 * @route   POST /api/projects
 * @access  Private
 */
export const createProject = asyncHandler(async (req, res) => {
  const {
    name,
    title,
    description,
    status,
    priority,
    category,
    startDate,
    dueDate,
    color,
    members = [],
  } = req.body;

  const projectName = (name || title || '').trim();
  if (!projectName) {
    res.status(400);
    throw new Error('Project name is required');
  }

  // Ensure owner is included in members without duplicates
  const memberSet = new Set([req.user._id.toString()]);
  if (Array.isArray(members)) {
    members.forEach((m) => {
      const id = typeof m === 'object' && m !== null ? (m._id || m.id) : m;
      if (id && mongoose.Types.ObjectId.isValid(id)) {
        memberSet.add(id.toString());
      }
    });
  }

  const project = await Project.create({
    name: projectName,
    description: (description || '').trim(),
    owner: req.user._id,
    members: Array.from(memberSet),
    status: status || 'planning',
    priority: priority || 'medium',
    category: (category || 'Full Stack App').trim(),
    startDate: startDate || Date.now(),
    dueDate: dueDate || undefined,
    color: color || '#6366f1',
  });

  const populated = await Project.findById(project._id)
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS);

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'project_created',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" was created by ${req.user.fullName || req.user.username}`,
    metadata: { projectName: project.name, status: project.status, priority: project.priority },
  });

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    project: formatProjectResponse(populated),
  });
});

/**
 * @desc    Get all projects accessible to the logged-in user (as owner or member)
 * @route   GET /api/projects
 * @access  Private
 */
export const getProjects = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Retrieve projects where user is owner OR member
  const projects = await Project.find({
    $or: [{ owner: userId }, { members: userId }],
  })
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: projects.length,
    projects: projects.map(formatProjectResponse),
  });
});

/**
 * @desc    Get project details by ID
 * @route   GET /api/projects/:id
 * @access  Private
 */
export const getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(id)
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS);

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only owner or members can view details
  const userIdStr = req.user._id.toString();
  const isOwner = project.owner && project.owner._id.toString() === userIdStr;
  const isMember = project.members.some(
    (m) => m && m._id.toString() === userIdStr
  );

  if (!isOwner && !isMember) {
    res.status(403);
    throw new Error('Not authorized to access this project');
  }

  res.status(200).json({
    success: true,
    project: formatProjectResponse(project),
  });
});

/**
 * @desc    Update project information
 * @route   PUT /api/projects/:id
 * @access  Private (Owner only)
 */
export const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(id);

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only owner can update
  if (project.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Only the project owner can update this project');
  }

  const {
    name,
    title,
    description,
    status,
    priority,
    category,
    startDate,
    dueDate,
    color,
  } = req.body;

  if (name !== undefined || title !== undefined) {
    const updatedName = (name || title || '').trim();
    if (!updatedName) {
      res.status(400);
      throw new Error('Project name cannot be empty');
    }
    project.name = updatedName;
  }

  if (description !== undefined) {
    project.description = description.trim();
  }
  if (status !== undefined) {
    project.status = status;
  }
  if (priority !== undefined) {
    project.priority = priority;
  }
  if (category !== undefined) {
    project.category = category.trim();
  }
  if (startDate !== undefined) {
    project.startDate = startDate;
  }
  if (dueDate !== undefined) {
    project.dueDate = dueDate;
  }
  if (color !== undefined) {
    project.color = color.trim();
  }

  await project.save();

  const populated = await Project.findById(project._id)
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS);

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'project_updated',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" details were updated`,
    metadata: { projectName: project.name, status: project.status, priority: project.priority },
  });

  res.status(200).json({
    success: true,
    message: 'Project updated successfully',
    project: formatProjectResponse(populated),
  });
});

/**
 * @desc    Delete a project
 * @route   DELETE /api/projects/:id
 * @access  Private (Owner only)
 */
export const deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(id);

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only owner can delete
  if (project.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Only the project owner can delete this project');
  }

  await Project.findByIdAndDelete(id);

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'project_deleted',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" was deleted by ${req.user.fullName || req.user.username}`,
    metadata: { projectName: project.name },
  });

  res.status(200).json({
    success: true,
    message: 'Project deleted successfully',
  });
});

/**
 * @desc    Add a registered team member to a project
 * @route   POST /api/projects/:id/members
 * @access  Private (Owner only)
 */
export const addProjectMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(id);

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only owner can add members
  if (project.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Only the project owner can add members');
  }

  const { userId, email, username } = req.body;

  let userToAdd = null;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    userToAdd = await User.findById(userId);
  } else if (email) {
    userToAdd = await User.findOne({ email: email.trim().toLowerCase() });
  } else if (username) {
    userToAdd = await User.findOne({ username: username.trim().toLowerCase() });
  }

  if (!userToAdd) {
    res.status(404);
    throw new Error('User not found. Only registered users can be added to projects');
  }

  const userToAddIdStr = userToAdd._id.toString();

  // Rule: Cannot add same member twice
  const alreadyMember = project.members.some(
    (m) => m.toString() === userToAddIdStr
  );

  if (alreadyMember) {
    res.status(400);
    throw new Error('User is already a member of this project');
  }

  project.members.push(userToAdd._id);
  await project.save();

  // Automatically notify newly added member
  await createNotification({
    recipient: userToAdd._id,
    sender: req.user._id,
    project: project._id,
    type: 'member_added',
    message: `You were added to project "${project.name || project.title}" by ${req.user.fullName || req.user.username}`,
  });

  const populated = await Project.findById(project._id)
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS);

  // Real-time project broadcast
  emitToProject(project._id, 'member_added', {
    user: userToAdd,
    projectId: project._id,
    project: formatProjectResponse(populated),
  });

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'member_added',
    entityType: 'member',
    entityId: userToAdd._id,
    description: `${userToAdd.fullName || userToAdd.username} was added to the project`,
    metadata: { memberId: userToAdd._id, memberName: userToAdd.fullName || userToAdd.username },
  });

  res.status(200).json({
    success: true,
    message: 'Member added successfully',
    project: formatProjectResponse(populated),
  });
});

/**
 * @desc    Remove a member from a project
 * @route   DELETE /api/projects/:id/members/:userId
 * @access  Private (Owner only)
 */
export const removeProjectMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
    res.status(404);
    throw new Error('Project or Member ID invalid');
  }

  const project = await Project.findById(id);

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only owner can remove members
  if (project.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Only the project owner can remove members');
  }

  // Rule: Owner cannot remove themselves
  if (userId === project.owner.toString()) {
    res.status(400);
    throw new Error('Project owner cannot be removed from project members');
  }

  // Check if user is actually in members array
  const isMember = project.members.some((m) => m.toString() === userId);
  if (!isMember) {
    res.status(404);
    throw new Error('User is not a member of this project');
  }

  project.members = project.members.filter((m) => m.toString() !== userId);
  await project.save();

  const populated = await Project.findById(project._id)
    .populate('owner', USER_POPULATE_FIELDS)
    .populate('members', USER_POPULATE_FIELDS);

  // Real-time project broadcast
  emitToProject(project._id, 'member_removed', {
    userId,
    projectId: project._id,
    project: formatProjectResponse(populated),
  });

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'member_removed',
    entityType: 'member',
    entityId: userId,
    description: `A team member was removed from the project`,
    metadata: { removedUserId: userId },
  });

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
    project: formatProjectResponse(populated),
  });
});

export default {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
};
