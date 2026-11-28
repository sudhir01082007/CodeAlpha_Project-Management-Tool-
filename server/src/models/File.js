import mongoose from 'mongoose';

/**
 * File Schema for CodeAlpha Project Management Tool
 * Phase 13: File Management & Document Sharing System
 */
const fileSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
    },
    storedName: {
      type: String,
      required: [true, 'Stored file name is required'],
      trim: true,
      unique: true,
    },
    mimeType: {
      type: String,
      required: [true, 'File MIME type is required'],
      trim: true,
    },
    size: {
      type: Number,
      required: [true, 'File size in bytes is required'],
      min: [1, 'File cannot be empty'],
    },
    storagePath: {
      type: String,
      required: [true, 'File storage path is required'],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader user ID is required'],
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Associated project reference is required'],
      index: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'File description cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Never expose internal storage paths to clients (Security Requirement)
fileSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.storagePath;
    return ret;
  },
});

fileSchema.set('toObject', {
  transform: (doc, ret) => {
    delete ret.storagePath;
    return ret;
  },
});

// Compound indexes for rapid retrieval by project and task
fileSchema.index({ project: 1, createdAt: -1 });
fileSchema.index({ task: 1, createdAt: -1 });
fileSchema.index({ uploadedBy: 1, createdAt: -1 });

const File = mongoose.models.File || mongoose.model('File', fileSchema);

export default File;
