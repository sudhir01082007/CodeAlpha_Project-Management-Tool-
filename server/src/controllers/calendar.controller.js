import mongoose from 'mongoose';
import { Project, Task, Milestone, User } from '../models/index.js';
import { createNotification } from './notification.controller.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

const USER_POPULATE_FIELDS = '_id id fullName username email role profileImage avatar department';
const PROJECT_POPULATE_FIELDS = '_id id name title category color status owner members';

/**
 * Resolve accessible projects for authenticated user
 */
const resolveAccessibleProjects = async (userId, filterProjectId = null) => {
  const query = {
    $or: [{ owner: userId }, { members: userId }],
  };

  const accessibleProjects = await Project.find(query).select(PROJECT_POPULATE_FIELDS);
  const accessibleProjectIds = accessibleProjects.map((p) => p._id);

  if (!filterProjectId) {
    return {
      projects: accessibleProjects,
      projectIds: accessibleProjectIds,
    };
  }

  if (!mongoose.Types.ObjectId.isValid(filterProjectId)) {
    const err = new Error('Invalid project ID format');
    err.status = 400;
    throw err;
  }

  const hasAccess = accessibleProjectIds.some(
    (id) => id.toString() === filterProjectId.toString()
  );

  if (!hasAccess) {
    const err = new Error('You do not have permission to access the requested project');
    err.status = 403;
    throw err;
  }

  const filtered = accessibleProjects.filter(
    (p) => p._id.toString() === filterProjectId.toString()
  );

  return {
    projects: filtered,
    projectIds: [new mongoose.Types.ObjectId(filterProjectId)],
  };
};

/**
 * 1. Retrieve Unified Calendar Events (Tasks + Milestones)
 * GET /api/calendar/events
 */
export const getCalendarEvents = async (req, res) => {
  try {
    const { startDate, endDate, projectId, assignedTo } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        events: [],
        total: 0,
        countTasks: 0,
        countMilestones: 0,
      });
    }

    // Build task match filter
    const taskFilter = {
      project: { $in: projectIds },
      $or: [{ dueDate: { $ne: null } }, { startDate: { $ne: null } }],
    };

    if (assignedTo) {
      if (assignedTo === 'me') {
        taskFilter.assignedTo = userId;
      } else if (mongoose.Types.ObjectId.isValid(assignedTo)) {
        taskFilter.assignedTo = new mongoose.Types.ObjectId(assignedTo);
      }
    }

    // Date range filtering
    if (startDate || endDate) {
      const dateCond = {};
      if (startDate) {
        const sDate = new Date(startDate);
        if (isNaN(sDate.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid startDate format' });
        }
        dateCond.$gte = sDate;
      }
      if (endDate) {
        const eDate = new Date(endDate);
        if (isNaN(eDate.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid endDate format' });
        }
        dateCond.$lte = eDate;
      }

      taskFilter.$and = [
        {
          $or: [
            { dueDate: dateCond },
            { startDate: dateCond },
          ],
        },
      ];
    }

    // Build milestone match filter
    const milestoneFilter = {
      project: { $in: projectIds },
    };

    if (startDate || endDate) {
      const mDateCond = {};
      if (startDate) mDateCond.$gte = new Date(startDate);
      if (endDate) mDateCond.$lte = new Date(endDate);
      milestoneFilter.dueDate = mDateCond;
    }

    const [tasks, milestones] = await Promise.all([
      Task.find(taskFilter)
        .populate('project', 'name color status')
        .populate('assignedTo', USER_POPULATE_FIELDS)
        .populate('createdBy', USER_POPULATE_FIELDS)
        .sort({ dueDate: 1 }),
      Milestone.find(milestoneFilter)
        .populate('project', 'name color status')
        .populate('createdBy', USER_POPULATE_FIELDS)
        .sort({ dueDate: 1 }),
    ]);

    const now = new Date();

    // Map tasks to unified calendar events
    const taskEvents = tasks.map((t) => {
      const isCompleted = t.status === 'done' || t.status === 'completed';
      const isOverdue = t.dueDate && new Date(t.dueDate) < now && !isCompleted;

      return {
        _id: t._id,
        id: t._id,
        title: t.title,
        description: t.description,
        type: 'task',
        startDate: t.startDate,
        dueDate: t.dueDate,
        date: t.dueDate || t.startDate,
        status: t.status,
        priority: t.priority,
        isCompleted,
        isOverdue,
        project: t.project,
        assignedTo: t.assignedTo,
        createdBy: t.createdBy,
        tags: t.tags || [],
      };
    });

    // Map milestones to unified calendar events
    const milestoneEvents = milestones.map((m) => {
      const isCompleted = m.status === 'completed';
      const isOverdue = m.dueDate && new Date(m.dueDate) < now && !isCompleted;

      return {
        _id: m._id,
        id: m._id,
        title: m.title,
        description: m.description,
        type: 'milestone',
        startDate: m.dueDate,
        dueDate: m.dueDate,
        date: m.dueDate,
        status: m.status,
        priority: 'high',
        isCompleted,
        isOverdue,
        color: m.color || '#8b5cf6',
        project: m.project,
        createdBy: m.createdBy,
      };
    });

    // Merge & sort chronologically
    const allEvents = [...taskEvents, ...milestoneEvents].sort((a, b) => {
      const dateA = new Date(a.dueDate || a.date);
      const dateB = new Date(b.dueDate || b.date);
      return dateA - dateB;
    });

    return res.status(200).json({
      success: true,
      events: allEvents,
      total: allEvents.length,
      countTasks: taskEvents.length,
      countMilestones: milestoneEvents.length,
    });
  } catch (error) {
    console.error('getCalendarEvents error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve calendar events',
    });
  }
};

/**
 * 2. Retrieve Scheduled Tasks
 * GET /api/calendar/tasks
 */
export const getCalendarTasks = async (req, res) => {
  try {
    const { startDate, endDate, projectId, assignedTo, status, priority } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        tasks: [],
        total: 0,
      });
    }

    const taskFilter = {
      project: { $in: projectIds },
    };

    if (status) taskFilter.status = status;
    if (priority) taskFilter.priority = priority;

    if (assignedTo) {
      if (assignedTo === 'me') {
        taskFilter.assignedTo = userId;
      } else if (mongoose.Types.ObjectId.isValid(assignedTo)) {
        taskFilter.assignedTo = new mongoose.Types.ObjectId(assignedTo);
      }
    }

    if (startDate || endDate) {
      const dateCond = {};
      if (startDate) {
        const s = new Date(startDate);
        if (isNaN(s.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid startDate format' });
        }
        dateCond.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        if (isNaN(e.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid endDate format' });
        }
        dateCond.$lte = e;
      }

      taskFilter.$or = [
        { dueDate: dateCond },
        { startDate: dateCond },
      ];
    }

    const tasks = await Task.find(taskFilter)
      .populate('project', 'name color status')
      .populate('assignedTo', USER_POPULATE_FIELDS)
      .populate('createdBy', USER_POPULATE_FIELDS)
      .sort({ dueDate: 1 });

    return res.status(200).json({
      success: true,
      tasks,
      total: tasks.length,
    });
  } catch (error) {
    console.error('getCalendarTasks error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve scheduled tasks',
    });
  }
};

/**
 * 3. Update Task Schedule (startDate, dueDate)
 * PATCH /api/calendar/tasks/:taskId/schedule
 */
export const updateTaskSchedule = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { startDate, dueDate } = req.body;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format',
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Verify user has access to task project
    const project = await Project.findById(task.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    const userIdStr = userId.toString();
    const isOwner = project.owner && project.owner.toString() === userIdStr;
    const isMember =
      Array.isArray(project.members) &&
      project.members.some((m) => (m._id || m).toString() === userIdStr);

    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this task schedule',
      });
    }

    // Validate dates
    let parsedStartDate = task.startDate;
    let parsedDueDate = task.dueDate;

    if (startDate !== undefined) {
      if (startDate === null || startDate === '') {
        parsedStartDate = null;
      } else {
        const s = new Date(startDate);
        if (isNaN(s.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid start date format' });
        }
        parsedStartDate = s;
      }
    }

    if (dueDate !== undefined) {
      if (dueDate === null || dueDate === '') {
        parsedDueDate = null;
      } else {
        const d = new Date(dueDate);
        if (isNaN(d.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid due date format' });
        }
        parsedDueDate = d;
      }
    }

    // Validate that startDate does not exceed dueDate
    if (parsedStartDate && parsedDueDate && parsedStartDate > parsedDueDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot exceed due date',
      });
    }

    task.startDate = parsedStartDate;
    task.dueDate = parsedDueDate;
    await task.save();

    await task.populate([
      { path: 'project', select: 'name color status' },
      { path: 'assignedTo', select: USER_POPULATE_FIELDS },
      { path: 'createdBy', select: USER_POPULATE_FIELDS },
    ]);

    // Format readable dates for logs
    const dueStr = task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : 'Flexible';
    const startStr = task.startDate ? new Date(task.startDate).toISOString().slice(0, 10) : 'None';

    // Record Activity Log
    await createActivityLog({
      user: userId,
      project: task.project._id || task.project,
      action: 'task_scheduled',
      entityType: 'task',
      entityId: task._id,
      description: `${req.user.name || req.user.username} updated schedule for task "${task.title}" (Start: ${startStr}, Due: ${dueStr})`,
    });

    // Notify assignee if different from scheduling user
    if (task.assignedTo && task.assignedTo._id.toString() !== userIdStr) {
      await createNotification({
        recipient: task.assignedTo._id,
        sender: userId,
        project: task.project._id || task.project,
        task: task._id,
        type: 'task_scheduled',
        message: `${req.user.name || req.user.username} updated the schedule for task "${task.title}" (Due: ${dueStr})`,
      });
    }

    // Broadcast live event via Socket.IO
    emitToProject(project._id.toString(), 'task_updated', task);

    return res.status(200).json({
      success: true,
      message: 'Task schedule updated successfully',
      task,
    });
  } catch (error) {
    console.error('updateTaskSchedule error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to update task schedule',
    });
  }
};

/**
 * 4. Retrieve Project Milestones
 * GET /api/calendar/milestones
 */
export const getMilestones = async (req, res) => {
  try {
    const { projectId, status, startDate, endDate } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        milestones: [],
        total: 0,
      });
    }

    const filter = {
      project: { $in: projectIds },
    };

    if (status) filter.status = status;

    if (startDate || endDate) {
      const dateCond = {};
      if (startDate) {
        const s = new Date(startDate);
        if (isNaN(s.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid startDate format' });
        }
        dateCond.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        if (isNaN(e.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid endDate format' });
        }
        dateCond.$lte = e;
      }
      filter.dueDate = dateCond;
    }

    const milestones = await Milestone.find(filter)
      .populate('project', 'name color status')
      .populate('createdBy', USER_POPULATE_FIELDS)
      .sort({ dueDate: 1 });

    return res.status(200).json({
      success: true,
      milestones,
      total: milestones.length,
    });
  } catch (error) {
    console.error('getMilestones error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve milestones',
    });
  }
};

/**
 * 5. Create a Project Milestone
 * POST /api/calendar/milestones
 */
export const createMilestone = async (req, res) => {
  try {
    const { title, description, project: projectIdParam, projectId, dueDate, color } = req.body;
    const userId = req.user._id;

    const targetProjectId = projectIdParam || projectId;
    if (!targetProjectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required to create a milestone',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(targetProjectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format',
      });
    }

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Milestone title is required',
      });
    }

    if (!dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Milestone due date is required',
      });
    }

    const parsedDueDate = new Date(dueDate);
    if (isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid milestone due date format',
      });
    }

    // Check project membership / authorization
    const project = await Project.findById(targetProjectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    const userIdStr = userId.toString();
    const isOwner = project.owner && project.owner.toString() === userIdStr;
    const isMember =
      Array.isArray(project.members) &&
      project.members.some((m) => (m._id || m).toString() === userIdStr);

    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'You must be a project member or owner to add a milestone',
      });
    }

    const milestone = await Milestone.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      project: targetProjectId,
      dueDate: parsedDueDate,
      color: color || '#8b5cf6',
      createdBy: userId,
    });

    await milestone.populate([
      { path: 'project', select: 'name color status' },
      { path: 'createdBy', select: USER_POPULATE_FIELDS },
    ]);

    // Record Activity Log
    await createActivityLog({
      user: userId,
      project: project._id,
      action: 'milestone_created',
      entityType: 'milestone',
      entityId: milestone._id,
      description: `${req.user.name || req.user.username} created milestone "${milestone.title}" (Due: ${parsedDueDate.toISOString().slice(0, 10)})`,
    });

    // Notify project members
    const notifyTargets = [project.owner, ...(project.members || [])]
      .map((id) => (id._id || id).toString())
      .filter((id) => id !== userIdStr);

    for (const recipientId of notifyTargets) {
      await createNotification({
        recipient: recipientId,
        sender: userId,
        project: project._id,
        type: 'milestone_created',
        message: `${req.user.name || req.user.username} created a new milestone: "${milestone.title}"`,
      });
    }

    // Broadcast Socket event
    emitToProject(project._id.toString(), 'milestone_created', milestone);

    return res.status(201).json({
      success: true,
      milestone,
    });
  } catch (error) {
    console.error('createMilestone error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to create milestone',
    });
  }
};

/**
 * 6. Update a Milestone
 * PUT /api/calendar/milestones/:id
 */
export const updateMilestone = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, dueDate, status, color } = req.body;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid milestone ID format',
      });
    }

    const milestone = await Milestone.findById(id);
    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found',
      });
    }

    const project = await Project.findById(milestone.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    const userIdStr = userId.toString();
    const isOwner = project.owner && project.owner.toString() === userIdStr;
    const isMember =
      Array.isArray(project.members) &&
      project.members.some((m) => (m._id || m).toString() === userIdStr);

    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this milestone',
      });
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      }
      milestone.title = title.trim();
    }

    if (description !== undefined) {
      milestone.description = description.trim();
    }

    if (dueDate !== undefined) {
      const parsed = new Date(dueDate);
      if (isNaN(parsed.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid milestone due date format' });
      }
      milestone.dueDate = parsed;
    }

    const wasCompleted = milestone.status === 'completed';
    if (status !== undefined) {
      if (!['pending', 'completed'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be either "pending" or "completed"',
        });
      }
      milestone.status = status;
    }

    if (color !== undefined) {
      milestone.color = color;
    }

    await milestone.save();
    await milestone.populate([
      { path: 'project', select: 'name color status' },
      { path: 'createdBy', select: USER_POPULATE_FIELDS },
    ]);

    const isNowCompleted = milestone.status === 'completed' && !wasCompleted;
    const action = isNowCompleted ? 'milestone_completed' : 'milestone_updated';

    await createActivityLog({
      user: userId,
      project: project._id,
      action,
      entityType: 'milestone',
      entityId: milestone._id,
      description: isNowCompleted
        ? `${req.user.name || req.user.username} completed milestone "${milestone.title}"`
        : `${req.user.name || req.user.username} updated milestone "${milestone.title}"`,
    });

    if (isNowCompleted) {
      const notifyTargets = [project.owner, ...(project.members || [])]
        .map((id) => (id._id || id).toString())
        .filter((id) => id !== userIdStr);

      for (const recipientId of notifyTargets) {
        await createNotification({
          recipient: recipientId,
          sender: userId,
          project: project._id,
          type: 'milestone_completed',
          message: `Milestone "${milestone.title}" has been completed!`,
        });
      }
    }

    emitToProject(project._id.toString(), 'milestone_updated', milestone);

    return res.status(200).json({
      success: true,
      milestone,
    });
  } catch (error) {
    console.error('updateMilestone error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to update milestone',
    });
  }
};

/**
 * 7. Delete a Milestone
 * DELETE /api/calendar/milestones/:id
 */
export const deleteMilestone = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid milestone ID format',
      });
    }

    const milestone = await Milestone.findById(id);
    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found',
      });
    }

    const project = await Project.findById(milestone.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    const userIdStr = userId.toString();
    const isOwner = project.owner && project.owner.toString() === userIdStr;
    const isCreator = milestone.createdBy && milestone.createdBy.toString() === userIdStr;

    // Only project owner or milestone creator can delete
    if (!isOwner && !isCreator) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner or milestone creator can delete this milestone',
      });
    }

    await Milestone.findByIdAndDelete(id);

    await createActivityLog({
      user: userId,
      project: project._id,
      action: 'milestone_deleted',
      entityType: 'milestone',
      entityId: id,
      description: `${req.user.name || req.user.username} deleted milestone "${milestone.title}"`,
    });

    emitToProject(project._id.toString(), 'milestone_deleted', { milestoneId: id });

    return res.status(200).json({
      success: true,
      message: 'Milestone deleted successfully',
      milestoneId: id,
    });
  } catch (error) {
    console.error('deleteMilestone error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to delete milestone',
    });
  }
};
