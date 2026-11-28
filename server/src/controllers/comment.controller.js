import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { createNotification } from './notification.controller.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

/**
 * Helper to retrieve project document reliably
 */
const getProjectDocument = async (projectField) => {
  if (
    projectField &&
    typeof projectField === 'object' &&
    projectField.owner &&
    projectField.members
  ) {
    return projectField;
  }
  const projId =
    projectField && typeof projectField === 'object'
      ? projectField._id || projectField.id
      : projectField;
  if (!projId || !mongoose.Types.ObjectId.isValid(projId)) return null;
  return await Project.findById(projId);
};

/**
 * Helper to check if a user is an active member or owner of the project
 */
const isUserProjectMemberOrOwner = (project, userId) => {
  if (!project || !userId) return false;
  const uStr = userId.toString();
  const oStr = (project.owner?._id || project.owner || '').toString();
  if (oStr === uStr) return true;
  if (Array.isArray(project.members)) {
    return project.members.some((m) => (m?._id || m || '').toString() === uStr);
  }
  return false;
};

/**
 * @desc    Get all comments for a task (sorted newest first)
 * @route   GET /api/tasks/:taskId/comments
 * @access  Private (Project members and owner only)
 */
export const getTaskComments = async (req, res, next) => {
  try {
    const taskId = req.params.taskId || req.params.id;

    if (!taskId || !mongoose.Types.ObjectId.isValid(taskId)) {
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

    const project = await getProjectDocument(task.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    // Only project members and the project owner can view comments
    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only project members and the project owner can view comments.',
      });
    }

    const comments = await Comment.find({ task: taskId })
      .populate('author', 'fullName username profileImage avatar role email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Add a comment to a task
 * @route   POST /api/tasks/:taskId/comments
 * @access  Private (Project members and owner only)
 */
export const addComment = async (req, res, next) => {
  try {
    const taskId = req.params.taskId || req.params.id;
    const { content } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required and cannot be empty',
      });
    }

    if (!taskId || !mongoose.Types.ObjectId.isValid(taskId)) {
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

    const project = await getProjectDocument(task.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    // Only project members and the project owner can add comments
    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only project members and the project owner can add comments.',
      });
    }

    const projectId = project._id || project.id;
    const comment = await Comment.create({
      task: taskId,
      project: projectId,
      author: req.user._id,
      content: content.trim(),
    });

    await comment.populate('author', 'fullName username profileImage avatar role email');

    // Automatically notify task assignee, creator, and project owner
    const recipients = new Set();
    if (task.assignedTo) {
      const aStr = (task.assignedTo._id || task.assignedTo).toString();
      if (aStr !== req.user._id.toString()) recipients.add(aStr);
    }
    if (task.createdBy) {
      const cStr = (task.createdBy._id || task.createdBy).toString();
      if (cStr !== req.user._id.toString()) recipients.add(cStr);
    }
    if (project.owner) {
      const oStr = (project.owner._id || project.owner).toString();
      if (oStr !== req.user._id.toString()) recipients.add(oStr);
    }

    for (const recipientId of recipients) {
      await createNotification({
        recipient: recipientId,
        sender: req.user._id,
        project: projectId,
        task: task._id,
        type: 'task_comment',
        message: `${req.user.fullName || req.user.username} commented on task "${task.title}"`,
      });
    }

    // Real-time broadcast to project room
    emitToProject(projectId, 'task_comment', { comment, taskId, projectId });
    emitToProject(projectId, 'new_comment', comment);

    // Record activity log
    await createActivityLog({
      user: req.user._id,
      project: projectId,
      action: 'comment_created',
      entityType: 'comment',
      entityId: comment._id,
      description: `${req.user.fullName || req.user.username} commented on task "${task.title}"`,
      metadata: { taskId: task._id, taskTitle: task.title },
    });

    return res.status(201).json({
      success: true,
      message: 'Comment posted successfully',
      comment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Edit an existing comment
 * @route   PUT /api/comments/:commentId
 * @access  Private (Comment author only)
 */
export const editComment = async (req, res, next) => {
  try {
    const commentId = req.params.commentId || req.params.id;
    const { content } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required and cannot be empty',
      });
    }

    if (!commentId || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid comment ID format',
      });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    // Security rule: Only the comment author can edit their own comment
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the comment author can edit this comment.',
      });
    }

    comment.content = content.trim();
    await comment.save();

    await comment.populate('author', 'fullName username profileImage avatar role email');

    return res.status(200).json({
      success: true,
      message: 'Comment updated successfully',
      comment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a comment
 * @route   DELETE /api/comments/:commentId
 * @access  Private (Comment author or Project owner only)
 */
export const deleteComment = async (req, res, next) => {
  try {
    const commentId = req.params.commentId || req.params.id;

    if (!commentId || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid comment ID format',
      });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    const project = await getProjectDocument(comment.project);

    const isAuthor = comment.author.toString() === req.user._id.toString();
    const isOwner =
      project &&
      project.owner &&
      (project.owner._id || project.owner).toString() === req.user._id.toString();

    // Security rule: Only the comment author or project owner can delete a comment
    if (!isAuthor && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the comment author or project owner can delete this comment.',
      });
    }

    await Comment.findByIdAndDelete(commentId);

    // Real-time broadcast to project room
    const projectId = (comment.project?._id || comment.project || '').toString();
    if (projectId) {
      emitToProject(projectId, 'comment_deleted', {
        commentId,
        taskId: comment.task,
        projectId,
      });

      // Record activity log
      await createActivityLog({
        user: req.user._id,
        project: projectId,
        action: 'comment_deleted',
        entityType: 'comment',
        entityId: commentId,
        description: `A comment was removed from task`,
        metadata: { taskId: comment.task, commentId },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};
