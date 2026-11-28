import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import File from '../models/File.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { validateFileSignature } from '../middleware/upload.middleware.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

/**
 * Check if a user is an authorized project member or owner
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
 * Clean up uploaded physical file on failure
 */
const safeUnlink = async (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      await fs.promises.unlink(filePath);
    } catch (err) {
      console.error('Error cleaning up file:', err.message);
    }
  }
};

/**
 * @desc    Upload a file to a project (optionally attached to a task)
 * @route   POST /api/files/upload
 * @access  Private (Project members only)
 */
export const uploadFile = async (req, res, next) => {
  let uploadedFilePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided for upload',
      });
    }

    uploadedFilePath = req.file.path;
    const { projectId, taskId, description } = req.body;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      await safeUnlink(uploadedFilePath);
      return res.status(400).json({
        success: false,
        message: 'Valid project ID is required for file upload',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      await safeUnlink(uploadedFilePath);
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    // Authorization: User must belong to the project
    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      await safeUnlink(uploadedFilePath);
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You must be a project member to upload files',
      });
    }

    // Validate Task if attached (Reject cross-project task association)
    let validTaskId = null;
    if (taskId) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        await safeUnlink(uploadedFilePath);
        return res.status(400).json({
          success: false,
          message: 'Invalid task ID format',
        });
      }

      const task = await Task.findById(taskId);
      if (!task) {
        await safeUnlink(uploadedFilePath);
        return res.status(404).json({
          success: false,
          message: 'Task to attach file to was not found',
        });
      }

      const taskProjId = (task.project?._id || task.project).toString();
      if (taskProjId !== projectId.toString()) {
        await safeUnlink(uploadedFilePath);
        return res.status(400).json({
          success: false,
          message: 'Cross-project association rejected: Task does not belong to this project',
        });
      }

      validTaskId = task._id;
    }

    // Inspect file signature / magic bytes
    const ext = path.extname(req.file.originalname).toLowerCase();
    const sigCheck = validateFileSignature(uploadedFilePath, ext);
    if (!sigCheck.valid) {
      await safeUnlink(uploadedFilePath);
      return res.status(400).json({
        success: false,
        message: `File validation failed: ${sigCheck.reason}`,
      });
    }

    // Persist file metadata in MongoDB
    const fileDoc = await File.create({
      originalName: path.basename(req.file.originalname),
      storedName: req.file.filename,
      mimeType: req.file.mimetype || 'application/octet-stream',
      size: req.file.size,
      storagePath: uploadedFilePath,
      uploadedBy: req.user._id,
      project: project._id,
      task: validTaskId,
      description: (description || '').trim(),
    });

    await fileDoc.populate('uploadedBy', 'fullName username email profileImage avatar role');

    // Audit Log Integration (Phase 12)
    await createActivityLog({
      user: req.user._id,
      project: project._id,
      action: 'file_uploaded',
      entityType: 'file',
      entityId: fileDoc._id,
      description: `File "${fileDoc.originalName}" was uploaded by ${req.user.fullName || req.user.username}`,
      metadata: {
        fileId: fileDoc._id,
        fileName: fileDoc.originalName,
        size: fileDoc.size,
        mimeType: fileDoc.mimeType,
        taskId: validTaskId,
      },
    });

    // Real-Time Socket.IO broadcast to project members (Phase 11)
    emitToProject(project._id, 'file_uploaded', fileDoc.toJSON());

    return res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      file: fileDoc,
    });
  } catch (err) {
    if (uploadedFilePath) {
      await safeUnlink(uploadedFilePath);
    }
    next(err);
  }
};

/**
 * @desc    Get files belonging to a project
 * @route   GET /api/files/project/:projectId
 * @access  Private (Project members only)
 */
export const getProjectFiles = async (req, res, next) => {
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
        message: 'Access denied: You must be a member of this project to view files',
      });
    }

    const { search, taskId, page = 1, limit = 20 } = req.query;

    const filter = { project: projectId };

    if (taskId && mongoose.Types.ObjectId.isValid(taskId)) {
      filter.task = taskId;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { originalName: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const total = await File.countDocuments(filter);
    const files = await File.find(filter)
      .populate('uploadedBy', 'fullName username email profileImage avatar role')
      .populate('task', 'title status priority')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: files.length,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
      currentPage: pageNum,
      files,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Download a file securely with project authorization check
 * @route   GET /api/files/:id/download
 * @access  Private (Project members only)
 */
export const downloadFile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file ID format',
      });
    }

    const fileDoc = await File.findById(id);
    if (!fileDoc) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
      });
    }

    const project = await Project.findById(fileDoc.project);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Associated project not found',
      });
    }

    // Security check: Only project members or owner can download project files
    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You must be a project member to download this file',
      });
    }

    // Verify physical file exists on disk
    if (!fs.existsSync(fileDoc.storagePath)) {
      return res.status(404).json({
        success: false,
        message: 'Physical file not found on storage server',
      });
    }

    // Serve download with proper original filename and content disposition
    res.setHeader('Content-Type', fileDoc.mimeType);
    return res.download(fileDoc.storagePath, fileDoc.originalName);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a file (uploader or project owner only)
 * @route   DELETE /api/files/:id
 * @access  Private (Uploader or Project Owner)
 */
export const deleteFile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file ID format',
      });
    }

    const fileDoc = await File.findById(id);
    if (!fileDoc) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
      });
    }

    const project = await Project.findById(fileDoc.project);
    const userIdStr = req.user._id.toString();
    const isUploader = fileDoc.uploadedBy.toString() === userIdStr;
    const isOwner =
      project &&
      project.owner &&
      (project.owner._id || project.owner).toString() === userIdStr;

    // Security authorization: Only uploader or project owner can delete files
    if (!isUploader && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Only the file uploader or project owner can delete this file',
      });
    }

    // Delete physical file from storage safely
    await safeUnlink(fileDoc.storagePath);

    // Delete MongoDB document
    await File.findByIdAndDelete(id);

    // Audit Log Integration (Phase 12)
    await createActivityLog({
      user: req.user._id,
      project: fileDoc.project,
      action: 'file_deleted',
      entityType: 'file',
      entityId: id,
      description: `File "${fileDoc.originalName}" was deleted by ${req.user.fullName || req.user.username}`,
      metadata: { fileName: fileDoc.originalName, fileId: id },
    });

    // Real-Time Socket.IO broadcast to project members (Phase 11)
    emitToProject(fileDoc.project, 'file_deleted', {
      fileId: id,
      projectId: fileDoc.project,
    });

    return res.status(200).json({
      success: true,
      message: 'File deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update file description
 * @route   PUT /api/files/:id
 * @access  Private (Uploader or Project Member)
 */
export const updateFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { description } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file ID format',
      });
    }

    const fileDoc = await File.findById(id);
    if (!fileDoc) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
      });
    }

    const project = await Project.findById(fileDoc.project);
    if (!isUserProjectMemberOrOwner(project, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You must be a project member to update file details',
      });
    }

    fileDoc.description = (description || '').trim();
    await fileDoc.save();

    await fileDoc.populate('uploadedBy', 'fullName username email profileImage avatar role');

    // Audit Log Integration (Phase 12)
    await createActivityLog({
      user: req.user._id,
      project: fileDoc.project,
      action: 'file_updated',
      entityType: 'file',
      entityId: id,
      description: `File "${fileDoc.originalName}" details were updated`,
      metadata: { fileId: id, fileName: fileDoc.originalName },
    });

    // Real-Time Socket.IO broadcast (Phase 11)
    emitToProject(fileDoc.project, 'file_updated', fileDoc.toJSON());

    return res.status(200).json({
      success: true,
      message: 'File updated successfully',
      file: fileDoc,
    });
  } catch (err) {
    next(err);
  }
};

export default {
  uploadFile,
  getProjectFiles,
  downloadFile,
  deleteFile,
  updateFile,
};
