import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { emitToUser } from '../socket/socketHandler.js';

/**
 * Reusable helper to safely generate automatic notifications across controllers
 */
export const createNotification = async ({
  recipient,
  sender,
  project = null,
  task = null,
  type,
  message,
}) => {
  try {
    if (!recipient || !sender || !type || !message) return null;
    const rId = (recipient._id || recipient.id || recipient).toString();
    const sId = (sender._id || sender.id || sender).toString();

    // Rule: Do not notify users about their own actions
    if (rId === sId) return null;

    const notif = await Notification.create({
      recipient: rId,
      sender: sId,
      project: project ? (project._id || project.id || project) : null,
      task: task ? (task._id || task.id || task) : null,
      type,
      message,
    });

    // Populate details before emitting so recipient receives complete sender, project, and task data
    await notif.populate([
      { path: 'sender', select: 'fullName username profileImage avatar role email' },
      { path: 'project', select: 'name title category color' },
      { path: 'task', select: 'title status priority' },
    ]);

    // Recalculate recipient's unread count
    const unreadCount = await Notification.countDocuments({
      recipient: rId,
      isRead: false,
    });

    // Real-time delivery via Socket.IO
    emitToUser(rId, 'new_notification', notif);
    emitToUser(rId, 'notification', notif);
    emitToUser(rId, 'unread_count', { count: unreadCount, unreadCount });

    return notif;
  } catch (err) {
    console.error('Failed to create automatic notification:', err.message);
    return null;
  }
};

/**
 * @desc    Get logged-in user's notifications
 * @route   GET /api/notifications
 * @access  Private
 */
export const getNotifications = async (req, res, next) => {
  try {
    const { type, isRead, limit = 50 } = req.query;

    const filter = { recipient: req.user._id };

    if (type) {
      filter.type = type;
    }

    if (isRead !== undefined && isRead !== null && isRead !== '') {
      filter.isRead = isRead === 'true' || isRead === true;
    }

    const notifications = await Notification.find(filter)
      .populate('sender', 'fullName username profileImage avatar role email')
      .populate('project', 'name title category color')
      .populate('task', 'title status priority')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10) || 50);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get unread notification count for logged-in user
 * @route   GET /api/notifications/unread-count
 * @access  Private
 */
export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      count,
      unreadCount: count,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Mark one notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format',
      });
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    // Security: users can only modify their own notifications
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only modify your own notifications.',
      });
    }

    notification.isRead = true;
    await notification.save();

    await notification.populate('sender', 'fullName username profileImage avatar role');

    // Emit updated unread count to user's devices
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    emitToUser(req.user._id, 'unread_count', { count: unreadCount, unreadCount });
    emitToUser(req.user._id, 'notification_read', { id: notification._id, unreadCount });

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      notification,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Mark all notifications for logged-in user as read
 * @route   PUT /api/notifications/read-all
 * @access  Private
 */
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    // Emit zero unread count
    emitToUser(req.user._id, 'unread_count', { count: 0, unreadCount: 0 });
    emitToUser(req.user._id, 'notifications_all_read', { unreadCount: 0 });

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a notification
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format',
      });
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    // Security: users can only delete their own notifications
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete your own notifications.',
      });
    }

    await Notification.findByIdAndDelete(id);

    // Emit updated unread count to user's devices
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    emitToUser(req.user._id, 'unread_count', { count: unreadCount, unreadCount });
    emitToUser(req.user._id, 'notification_deleted', { id, unreadCount });

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};
