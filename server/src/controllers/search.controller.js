import mongoose from 'mongoose';
import {
  Project,
  Task,
  User,
  Comment,
  File,
  ActivityLog,
} from '../models/index.js';

/**
 * Escape special characters for safe regular expression matching
 */
const escapeRegex = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
};

/**
 * Unified Global Search API Controller
 * Phase 14: Advanced Search & Global Search System
 * GET /api/search
 */
export const searchAll = async (req, res) => {
  try {
    const { q, type = 'all', projectId, page = 1, limit = 10 } = req.query;

    // 1. Validate query parameter 'q'
    if (q === undefined || q === null) {
      return res.status(400).json({
        success: false,
        message: 'Search query "q" is required',
      });
    }

    if (typeof q !== 'string' || !q.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Search query "q" must be a non-empty string',
      });
    }

    const trimmedQuery = q.trim();
    const safePattern = new RegExp(escapeRegex(trimmedQuery), 'i');

    // 2. Validate pagination parameters
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // 3. Resolve accessible projects for authenticated user
    const userId = req.user._id;
    const accessibleProjects = await Project.find({
      $or: [{ owner: userId }, { members: userId }],
    }).select('_id owner members name color');

    const accessibleProjectIds = accessibleProjects.map((p) => p._id);

    // 4. Validate and apply optional projectId filter
    let targetProjectIds = accessibleProjectIds;
    if (projectId) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid project ID format',
        });
      }

      const hasAccess = accessibleProjectIds.some(
        (id) => id.toString() === projectId.toString()
      );

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to access the requested project',
        });
      }

      targetProjectIds = [new mongoose.Types.ObjectId(projectId)];
    }

    // 5. Determine authorized team members (users who share projects with current user)
    const relatedUserSet = new Set();
    relatedUserSet.add(userId.toString());

    // If projectId filter is passed, restrict team search to that project's members
    const targetProjects = projectId
      ? accessibleProjects.filter(
          (p) => p._id.toString() === projectId.toString()
        )
      : accessibleProjects;

    targetProjects.forEach((p) => {
      if (p.owner) relatedUserSet.add(p.owner.toString());
      if (Array.isArray(p.members)) {
        p.members.forEach((m) => relatedUserSet.add(m.toString()));
      }
    });

    const relatedUserIds = Array.from(relatedUserSet).map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    // Normalize entity type
    const searchType = (type || 'all').toLowerCase();

    // 6. Build category queries
    const projectFilter = {
      _id: { $in: targetProjectIds },
      $or: [
        { name: safePattern },
        { description: safePattern },
        { category: safePattern },
      ],
    };

    const taskFilter = {
      project: { $in: targetProjectIds },
      $or: [
        { title: safePattern },
        { description: safePattern },
        { tags: safePattern },
      ],
    };

    const userFilter = {
      _id: { $in: relatedUserIds },
      $or: [
        { fullName: safePattern },
        { username: safePattern },
        { email: safePattern },
        { department: safePattern },
      ],
    };

    const commentFilter = {
      project: { $in: targetProjectIds },
      content: safePattern,
    };

    const fileFilter = {
      project: { $in: targetProjectIds },
      $or: [{ originalName: safePattern }, { description: safePattern }],
    };

    const activityFilter = {
      project: { $in: targetProjectIds },
      $or: [{ description: safePattern }, { action: safePattern }],
    };

    // If searching a single specific entity type
    if (searchType !== 'all') {
      let items = [];
      let total = 0;

      switch (searchType) {
        case 'projects':
        case 'project': {
          total = await Project.countDocuments(projectFilter);
          items = await Project.find(projectFilter)
            .populate('owner', 'fullName username email profileImage role')
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        case 'tasks':
        case 'task': {
          total = await Task.countDocuments(taskFilter);
          items = await Task.find(taskFilter)
            .populate('project', 'name color')
            .populate(
              'assignedTo createdBy',
              'fullName username profileImage avatar'
            )
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        case 'users':
        case 'user':
        case 'members':
        case 'team': {
          total = await User.countDocuments(userFilter);
          items = await User.find(userFilter)
            .select(
              'fullName username email profileImage avatar department role bio location'
            )
            .sort({ fullName: 1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        case 'comments':
        case 'comment': {
          total = await Comment.countDocuments(commentFilter);
          items = await Comment.find(commentFilter)
            .populate('author', 'fullName username profileImage avatar')
            .populate('task', 'title status')
            .populate('project', 'name color')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        case 'files':
        case 'file': {
          total = await File.countDocuments(fileFilter);
          items = await File.find(fileFilter)
            .select('-storagePath')
            .populate('uploadedBy', 'fullName username profileImage avatar')
            .populate('project', 'name color')
            .populate('task', 'title')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        case 'activities':
        case 'activity': {
          total = await ActivityLog.countDocuments(activityFilter);
          items = await ActivityLog.find(activityFilter)
            .populate('user', 'fullName username profileImage avatar')
            .populate('project', 'name color')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);
          break;
        }
        default:
          return res.status(400).json({
            success: false,
            message: `Unsupported entity type "${type}". Allowed values: all, projects, tasks, users, comments, files, activities.`,
          });
      }

      const totalPages = Math.ceil(total / limitNum) || 1;

      return res.status(200).json({
        success: true,
        query: trimmedQuery,
        type: searchType,
        projectId: projectId || null,
        counts: {
          projects: searchType === 'projects' || searchType === 'project' ? total : 0,
          tasks: searchType === 'tasks' || searchType === 'task' ? total : 0,
          users: ['users', 'user', 'members', 'team'].includes(searchType) ? total : 0,
          comments: searchType === 'comments' || searchType === 'comment' ? total : 0,
          files: searchType === 'files' || searchType === 'file' ? total : 0,
          activities: searchType === 'activities' || searchType === 'activity' ? total : 0,
          total,
        },
        totalResults: total,
        pagination: {
          page: pageNum,
          limit: limitNum,
          totalPages,
          total,
        },
        results: {
          projects: searchType === 'projects' || searchType === 'project' ? items : [],
          tasks: searchType === 'tasks' || searchType === 'task' ? items : [],
          users: ['users', 'user', 'members', 'team'].includes(searchType) ? items : [],
          comments: searchType === 'comments' || searchType === 'comment' ? items : [],
          files: searchType === 'files' || searchType === 'file' ? items : [],
          activities: searchType === 'activities' || searchType === 'activity' ? items : [],
        },
        items,
      });
    }

    // 7. Global Search (type === 'all'): Query across all 6 collections concurrently
    const [
      projectItems,
      taskItems,
      userItems,
      commentItems,
      fileItems,
      activityItems,
      countProjects,
      countTasks,
      countUsers,
      countComments,
      countFiles,
      countActivities,
    ] = await Promise.all([
      Project.find(projectFilter)
        .populate('owner', 'fullName username email profileImage role')
        .sort({ updatedAt: -1 })
        .limit(limitNum),
      Task.find(taskFilter)
        .populate('project', 'name color')
        .populate(
          'assignedTo createdBy',
          'fullName username profileImage avatar'
        )
        .sort({ updatedAt: -1 })
        .limit(limitNum),
      User.find(userFilter)
        .select(
          'fullName username email profileImage avatar department role bio location'
        )
        .sort({ fullName: 1 })
        .limit(limitNum),
      Comment.find(commentFilter)
        .populate('author', 'fullName username profileImage avatar')
        .populate('task', 'title status')
        .populate('project', 'name color')
        .sort({ createdAt: -1 })
        .limit(limitNum),
      File.find(fileFilter)
        .select('-storagePath')
        .populate('uploadedBy', 'fullName username profileImage avatar')
        .populate('project', 'name color')
        .populate('task', 'title')
        .sort({ createdAt: -1 })
        .limit(limitNum),
      ActivityLog.find(activityFilter)
        .populate('user', 'fullName username profileImage avatar')
        .populate('project', 'name color')
        .sort({ createdAt: -1 })
        .limit(limitNum),
      Project.countDocuments(projectFilter),
      Task.countDocuments(taskFilter),
      User.countDocuments(userFilter),
      Comment.countDocuments(commentFilter),
      File.countDocuments(fileFilter),
      ActivityLog.countDocuments(activityFilter),
    ]);

    const totalResults =
      countProjects +
      countTasks +
      countUsers +
      countComments +
      countFiles +
      countActivities;

    return res.status(200).json({
      success: true,
      query: trimmedQuery,
      type: 'all',
      projectId: projectId || null,
      counts: {
        projects: countProjects,
        tasks: countTasks,
        users: countUsers,
        comments: countComments,
        files: countFiles,
        activities: countActivities,
        total: totalResults,
      },
      totalResults,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalResults / limitNum) || 1,
        total: totalResults,
      },
      results: {
        projects: projectItems,
        tasks: taskItems,
        users: userItems,
        comments: commentItems,
        files: fileItems,
        activities: activityItems,
      },
    });
  } catch (error) {
    console.error('Search controller error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to execute global search query',
      error: error.message,
    });
  }
};
