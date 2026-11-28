import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from './notification.controller.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

const USER_POPULATE_FIELDS = '_id id fullName username email role profileImage avatar';
const PROJECT_POPULATE_FIELDS = '_id id name title category color status owner members';

/**
 * Check if a user is a member or owner of a project
 */
const isUserProjectMember = (project, userId) => {
  if (!project || !userId) return false;
  const userIdStr = userId.toString();
  const isOwner = project.owner && project.owner.toString() === userIdStr;
  const isMember =
    Array.isArray(project.members) &&
    project.members.some((m) => (m._id || m).toString() === userIdStr);
  return isOwner || isMember;
};

/**
 * @desc    Create a new task inside a project
 * @route   POST /api/tasks
 * @access  Private (Project members only)
 */
export const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    project: projectIdParam,
    projectId,
    assignedTo,
    status,
    priority,
    dueDate,
    tags,
  } = req.body;

  const targetProjectId = projectIdParam || projectId;
  if (!targetProjectId) {
    res.status(400);
    throw new Error('Project ID is required to create a task');
  }

  if (!mongoose.Types.ObjectId.isValid(targetProjectId)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(targetProjectId);
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only project members or owner can create tasks
  if (!isUserProjectMember(project, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized to create tasks in this project. Only project members can create tasks.');
  }

  const taskTitle = (title || '').trim();
  if (!taskTitle) {
    res.status(400);
    throw new Error('Task title is required');
  }

  // Validate task assignment if provided
  let assigneeId = null;
  if (
    assignedTo &&
    assignedTo !== 'unassigned' &&
    assignedTo !== 'none'
  ) {
    const rawAssigneeId = typeof assignedTo === 'object' && assignedTo !== null
      ? (assignedTo._id || assignedTo.id)
      : assignedTo;

    if (!mongoose.Types.ObjectId.isValid(rawAssigneeId)) {
      res.status(400);
      throw new Error('Invalid assigned user ID');
    }

    const assignedUser = await User.findById(rawAssigneeId);
    if (!assignedUser) {
      res.status(404);
      throw new Error('Assigned user not found');
    }

    // Must belong to the project
    if (!isUserProjectMember(project, assignedUser._id)) {
      res.status(400);
      throw new Error('Assigned user must be a member of this project');
    }

    assigneeId = assignedUser._id;
  }

  // Parse tags
  let parsedTags = [];
  if (Array.isArray(tags)) {
    parsedTags = tags.map((t) => t.trim()).filter(Boolean);
  } else if (typeof tags === 'string' && tags.trim()) {
    parsedTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
  }

  const task = await Task.create({
    title: taskTitle,
    description: (description || '').trim(),
    project: project._id,
    assignedTo: assigneeId,
    createdBy: req.user._id,
    status: status || 'todo',
    priority: priority || 'medium',
    dueDate: dueDate || null,
    tags: parsedTags,
  });

  const populatedTask = await Task.findById(task._id)
    .populate('project', PROJECT_POPULATE_FIELDS)
    .populate('createdBy', USER_POPULATE_FIELDS)
    .populate('assignedTo', USER_POPULATE_FIELDS);

  // Automatically notify assignee if assigned upon creation
  if (task.assignedTo) {
    await createNotification({
      recipient: task.assignedTo,
      sender: req.user._id,
      project: task.project,
      task: task._id,
      type: 'task_assigned',
      message: `${req.user.fullName || req.user.username} assigned you to task "${task.title}"`,
    });
  }

  // Real-time project broadcast
  emitToProject(task.project, 'task_created', populatedTask);

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: task.project,
    action: 'task_created',
    entityType: 'task',
    entityId: task._id,
    description: `Task "${task.title}" was created by ${req.user.fullName || req.user.username}`,
    metadata: { taskTitle: task.title, status: task.status, priority: task.priority },
  });

  if (task.assignedTo) {
    await createActivityLog({
      user: req.user._id,
      project: task.project,
      action: 'task_assigned',
      entityType: 'task',
      entityId: task._id,
      description: `Task "${task.title}" was assigned to ${populatedTask.assignedTo?.fullName || populatedTask.assignedTo?.username || 'member'}`,
      metadata: { taskTitle: task.title, assignedTo: task.assignedTo },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    task: populatedTask,
  });
});

/**
 * @desc    Get tasks belonging to the logged-in user
 * @route   GET /api/tasks
 * @access  Private
 */
export const getTasks = asyncHandler(async (req, res) => {
  const { status, priority, project, assignedTo, createdBy, filter } = req.query;
  const userId = req.user._id;

  // Find all projects accessible to the logged-in user
  const accessibleProjects = await Project.find({
    $or: [{ owner: userId }, { members: userId }],
  }).select('_id');

  const accessibleProjectIds = accessibleProjects.map((p) => p._id);

  const query = {
    project: { $in: accessibleProjectIds },
  };

  if (project) {
    if (!mongoose.Types.ObjectId.isValid(project)) {
      res.status(400);
      throw new Error('Invalid project ID query filter');
    }
    // Verify user has access to this project
    const hasProjectAccess = accessibleProjectIds.some(
      (pId) => pId.toString() === project.toString()
    );
    if (!hasProjectAccess) {
      res.status(403);
      throw new Error('Not authorized to access tasks for this project');
    }
    query.project = project;
  }

  if (status) {
    query.status = status;
  }

  if (priority) {
    query.priority = priority;
  }

  // Filter by assignee
  if (assignedTo === 'me' || filter === 'assigned_to_me') {
    query.assignedTo = userId;
  } else if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) {
    query.assignedTo = assignedTo;
  }

  // Filter by creator
  if (createdBy === 'me' || filter === 'created_by_me') {
    query.createdBy = userId;
  } else if (createdBy && mongoose.Types.ObjectId.isValid(createdBy)) {
    query.createdBy = createdBy;
  }

  // Filter by overdue
  if (filter === 'overdue') {
    query.dueDate = { $lt: new Date() };
    query.status = { $nin: ['completed', 'done'] };
  }

  const tasks = await Task.find(query)
    .populate('project', PROJECT_POPULATE_FIELDS)
    .populate('createdBy', USER_POPULATE_FIELDS)
    .populate('assignedTo', USER_POPULATE_FIELDS)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: tasks.length,
    tasks,
  });
});

/**
 * @desc    Get all tasks belonging to a specific project
 * @route   GET /api/projects/:projectId/tasks
 * @access  Private (Project members only)
 */
export const getProjectTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only project members or owner can view project tasks
  if (!isUserProjectMember(project, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized to view tasks for this project');
  }

  const { assignee, priority, status } = req.query;
  const query = { project: projectId };

  if (assignee === 'unassigned') {
    query.assignedTo = null;
  } else if (assignee && mongoose.Types.ObjectId.isValid(assignee)) {
    query.assignedTo = assignee;
  }

  if (priority && priority !== 'all') {
    query.priority = priority;
  }

  if (status && status !== 'all') {
    query.status = status;
  }

  const tasks = await Task.find(query)
    .populate('project', PROJECT_POPULATE_FIELDS)
    .populate('createdBy', USER_POPULATE_FIELDS)
    .populate('assignedTo', USER_POPULATE_FIELDS)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: tasks.length,
    tasks,
  });
});

/**
 * @desc    Get single task details by ID
 * @route   GET /api/tasks/:id
 * @access  Private (Project members only)
 */
export const getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Task not found: Invalid ID');
  }

  const task = await Task.findById(id)
    .populate('project', PROJECT_POPULATE_FIELDS)
    .populate('createdBy', USER_POPULATE_FIELDS)
    .populate('assignedTo', USER_POPULATE_FIELDS);

  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  // Access Control: Verify user is a member of the task's project
  if (!isUserProjectMember(task.project, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized to view this task');
  }

  res.status(200).json({
    success: true,
    task,
  });
});

/**
 * @desc    Update task information
 * @route   PUT /api/tasks/:id
 * @access  Private (Project members only)
 */
export const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Task not found: Invalid ID');
  }

  const task = await Task.findById(id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  const project = await Project.findById(task.project);
  if (!project) {
    res.status(404);
    throw new Error('Associated project not found');
  }

  // Access Control: Only project members or owner can update tasks
  if (!isUserProjectMember(project, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized to update tasks in this project');
  }

  const previousAssigneeStr = (task.assignedTo?._id || task.assignedTo || '').toString();
  const previousStatus = task.status;

  const {
    title,
    description,
    status,
    priority,
    dueDate,
    assignedTo,
    tags,
  } = req.body;

  if (title !== undefined) {
    const updatedTitle = title.trim();
    if (!updatedTitle) {
      res.status(400);
      throw new Error('Task title cannot be empty');
    }
    task.title = updatedTitle;
  }

  if (description !== undefined) {
    task.description = description.trim();
  }

  if (status !== undefined) {
    task.status = status;
  }

  if (priority !== undefined) {
    task.priority = priority;
  }

  if (dueDate !== undefined) {
    task.dueDate = dueDate ? new Date(dueDate) : null;
  }

  if (tags !== undefined) {
    if (Array.isArray(tags)) {
      task.tags = tags.map((t) => t.trim()).filter(Boolean);
    } else if (typeof tags === 'string') {
      task.tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    }
  }

  // Handle task reassignment / removal
  if (assignedTo !== undefined) {
    if (
      assignedTo === null ||
      assignedTo === '' ||
      assignedTo === 'unassigned' ||
      assignedTo === 'none'
    ) {
      task.assignedTo = null;
    } else {
      const rawAssigneeId =
        typeof assignedTo === 'object' && assignedTo !== null
          ? (assignedTo._id || assignedTo.id)
          : assignedTo;

      if (!mongoose.Types.ObjectId.isValid(rawAssigneeId)) {
        res.status(400);
        throw new Error('Invalid assigned user ID');
      }

      const assignedUser = await User.findById(rawAssigneeId);
      if (!assignedUser) {
        res.status(404);
        throw new Error('Assigned user not found');
      }

      if (!isUserProjectMember(project, assignedUser._id)) {
        res.status(400);
        throw new Error('Assigned user must be a member of this project');
      }

      task.assignedTo = assignedUser._id;
    }
  }

  await task.save();

  // Automatic Notification: Task assigned or reassigned
  const currentAssigneeStr = (task.assignedTo?._id || task.assignedTo || '').toString();
  if (currentAssigneeStr && currentAssigneeStr !== previousAssigneeStr) {
    await createNotification({
      recipient: currentAssigneeStr,
      sender: req.user._id,
      project: task.project,
      task: task._id,
      type: 'task_assigned',
      message: `${req.user.fullName || req.user.username} assigned you to task "${task.title}"`,
    });
  }

  // Automatic Notification: Task status change or completion
  if (status !== undefined && status !== previousStatus) {
    const isDone = status === 'completed' || status === 'done';
    const notifType = isDone ? 'task_completed' : 'task_updated';
    const notifMsg = isDone
      ? `Task "${task.title}" was marked completed by ${req.user.fullName || req.user.username}`
      : `Task "${task.title}" status changed to ${status} by ${req.user.fullName || req.user.username}`;

    const recipients = new Set();
    if (task.assignedTo) {
      const aStr = (task.assignedTo._id || task.assignedTo).toString();
      if (aStr !== req.user._id.toString()) recipients.add(aStr);
    }
    if (task.createdBy) {
      const cStr = (task.createdBy._id || task.createdBy).toString();
      if (cStr !== req.user._id.toString()) recipients.add(cStr);
    }

    for (const recipientId of recipients) {
      await createNotification({
        recipient: recipientId,
        sender: req.user._id,
        project: task.project,
        task: task._id,
        type: notifType,
        message: notifMsg,
      });
    }
  }

  const populatedTask = await Task.findById(task._id)
    .populate('project', PROJECT_POPULATE_FIELDS)
    .populate('createdBy', USER_POPULATE_FIELDS)
    .populate('assignedTo', USER_POPULATE_FIELDS);

  // Real-time project broadcast
  emitToProject(task.project, 'task_updated', populatedTask);
  if (status === 'completed' || status === 'done') {
    emitToProject(task.project, 'task_completed', populatedTask);
  }
  if (currentAssigneeStr && currentAssigneeStr !== previousAssigneeStr) {
    emitToProject(task.project, 'task_assigned', populatedTask);
  }

  // Record activity log
  if (status !== undefined && status !== previousStatus) {
    const isDone = status === 'completed' || status === 'done';
    await createActivityLog({
      user: req.user._id,
      project: task.project,
      action: isDone ? 'task_completed' : 'task_status_changed',
      entityType: 'task',
      entityId: task._id,
      description: isDone
        ? `Task "${task.title}" was marked completed`
        : `Task "${task.title}" status changed to ${status}`,
      metadata: { taskTitle: task.title, previousStatus, newStatus: status },
    });
  }

  if (currentAssigneeStr && currentAssigneeStr !== previousAssigneeStr) {
    const isReassigned = Boolean(previousAssigneeStr);
    await createActivityLog({
      user: req.user._id,
      project: task.project,
      action: isReassigned ? 'task_reassigned' : 'task_assigned',
      entityType: 'task',
      entityId: task._id,
      description: isReassigned
        ? `Task "${task.title}" was reassigned`
        : `Task "${task.title}" was assigned`,
      metadata: { taskTitle: task.title, assignedTo: currentAssigneeStr },
    });
  } else if (title !== undefined || description !== undefined || priority !== undefined || dueDate !== undefined || tags !== undefined) {
    await createActivityLog({
      user: req.user._id,
      project: task.project,
      action: 'task_updated',
      entityType: 'task',
      entityId: task._id,
      description: `Task "${task.title}" was updated`,
      metadata: { taskTitle: task.title },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    task: populatedTask,
  });
});

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Private (Project owner or task creator only)
 */
export const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Task not found: Invalid ID');
  }

  const task = await Task.findById(id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  const project = await Project.findById(task.project);
  if (!project) {
    res.status(404);
    throw new Error('Associated project not found');
  }

  // Access Control: Only the project owner or the task creator can delete tasks
  const userIdStr = req.user._id.toString();
  const isOwner = project.owner && project.owner.toString() === userIdStr;
  const isCreator = task.createdBy && task.createdBy.toString() === userIdStr;

  if (!isOwner && !isCreator) {
    res.status(403);
    throw new Error('Not authorized to delete this task. Only the project owner or task creator can delete tasks.');
  }

  await Task.findByIdAndDelete(id);

  // Real-time project broadcast
  emitToProject(project._id, 'task_deleted', { taskId: id, projectId: project._id });

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'task_deleted',
    entityType: 'task',
    entityId: id,
    description: `Task "${task.title}" was deleted by ${req.user.fullName || req.user.username}`,
    metadata: { taskTitle: task.title },
  });

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});
