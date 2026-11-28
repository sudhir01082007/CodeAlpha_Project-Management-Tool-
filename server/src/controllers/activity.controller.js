import mongoose from 'mongoose';
import ActivityLog from '../models/ActivityLog.js';
import Project from '../models/Project.js';
import { emitToProject } from '../socket/socketHandler.js';

// Recent activity memory buffer to prevent duplicate identical logs
const recentLogsBuffer = new Map();

/**
 * Reusable helper to record an activity in MongoDB and emit real-time updates
 */
export const createActivityLog = async ({
  user,
  project,
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
}) => {
  try {
    if (!user || !project || !action || !entityType || !description) {
      return null;
    }

    const userId = (user._id || user.id || user).toString();
    const projectId = (project._id || project.id || project).toString();
    const entId = entityId ? (entityId._id || entityId.id || entityId).toString() : null;

    // Check for duplicate rapid triggers (within 1.5 seconds)
    const dedupKey = `${userId}:${projectId}:${action}:${entId || ''}:${description}`;
    const now = Date.now();
    const lastTime = recentLogsBuffer.get(dedupKey);
    if (lastTime && now - lastTime < 1500) {
      return null;
    }
    recentLogsBuffer.set(dedupKey, now);

    // Keep buffer size managed
    if (recentLogsBuffer.size > 200) {
      const firstKey = recentLogsBuffer.keys().next().value;
      recentLogsBuffer.delete(firstKey);
    }

    const log = await ActivityLog.create({
      user: userId,
      project: projectId,
      action,
      entityType,
      entityId: entId,
      description: description.trim(),
      metadata,
    });

    await log.populate('user', 'fullName username email profileImage avatar role');

    // Real-time broadcast to authorized project room via Socket.IO
    emitToProject(projectId, 'new_activity', log);

    return log;
  } catch (err) {
    console.error('Failed to record activity log:', err.message);
    return null;
  }
};

/**
 * Helper to check project membership
 */
const isUserProjectMemberOrOwner = (project, userId) => {
  if (!project || !userId) return false;
  const uId = userId.toString();
  const isOwner = project.owner && (project.owner._id || project.owner).toString() === uId;
  const isMember =
    Array.isArray(project.members) &&
    project.members.some((m) => (m._id || m).toString() === uId);
  return isOwner || isMember;
};

/**
 * @desc    Get project activity history (paginated with filters)
 * @route   GET /api/activity/:projectId
 * @access  Private (Project members only)
 */
export const getProjectActivity = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only project members can view activity logs.',
      });
    }

    const { action, entityType, page = 1, limit = 20 } = req.query;

    const filter = { project: projectId };

    if (action) {
      filter.action = action;
    }
    if (entityType) {
      filter.entityType = entityType;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const total = await ActivityLog.countDocuments(filter);
    const activities = await ActivityLog.find(filter)
      .populate('user', 'fullName username email profileImage avatar role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: activities.length,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
      currentPage: pageNum,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get latest 10 activities for a project
 * @route   GET /api/activity/:projectId/recent
 * @access  Private (Project members only)
 */
export const getRecentProjectActivity = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only project members can view activity logs.',
      });
    }

    const activities = await ActivityLog.find({ project: projectId })
      .populate('user', 'fullName username email profileImage avatar role')
      .sort({ createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get activity logs performed by current user
 * @route   GET /api/activity/user/me
 * @access  Private
 */
export const getMyActivity = async (req, res, next) => {
  try {
    // Find all projects where current user is owner or member to preserve privacy
    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select('_id');

    const accessibleProjectIds = accessibleProjects.map((p) => p._id);

    const activities = await ActivityLog.find({
      user: req.user._id,
      project: { $in: accessibleProjectIds },
    })
      .populate('project', 'name title color category')
      .populate('user', 'fullName username email profileImage avatar role')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

export default {
  createActivityLog,
  getProjectActivity,
  getRecentProjectActivity,
  getMyActivity,
};
