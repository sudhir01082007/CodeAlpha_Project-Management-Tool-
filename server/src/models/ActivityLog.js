import mongoose from 'mongoose';

/**
 * Activity Log Schema
 * Phase 12: Activity Logs & Audit Trail System
 */
const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Activity user is required'],
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Activity project reference is required'],
      index: true,
    },
    action: {
      type: String,
      required: [true, 'Activity action is required'],
      enum: [
        'project_created',
        'project_updated',
        'project_deleted',
        'task_created',
        'task_updated',
        'task_assigned',
        'task_reassigned',
        'task_status_changed',
        'task_completed',
        'task_deleted',
        'comment_created',
        'comment_deleted',
        'member_added',
        'member_removed',
        'invitation_sent',
        'invitation_accepted',
        'invitation_rejected',
        'file_uploaded',
        'file_deleted',
        'file_updated',
        'task_scheduled',
        'milestone_created',
        'milestone_updated',
        'milestone_completed',
        'milestone_deleted',
      ],
      index: true,
    },
    entityType: {
      type: String,
      required: [true, 'Activity entityType is required'],
      enum: ['project', 'task', 'comment', 'member', 'invitation', 'file', 'milestone'],
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    description: {
      type: String,
      required: [true, 'Activity description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for high-speed chronological history queries and filtering
activityLogSchema.index({ project: 1, createdAt: -1 });
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, action: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, entityType: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, description: 1 });

const ActivityLog =
  mongoose.models.ActivityLog ||
  mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;
