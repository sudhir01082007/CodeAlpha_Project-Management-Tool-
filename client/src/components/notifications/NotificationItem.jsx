import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  UserCheck,
  RefreshCw,
  CheckCircle,
  MessageSquare,
  Users,
  Check,
  Trash2,
  Bell,
  Clock,
} from 'lucide-react';
import Avatar from '../common/Avatar';

export const NotificationItem = ({
  notification,
  onMarkRead,
  onDelete,
}) => {
  const navigate = useNavigate();

  const notifId = notification._id || notification.id;
  const isUnread = !(notification.isRead ?? notification.read);

  const sender =
    notification.sender && typeof notification.sender === 'object'
      ? notification.sender
      : null;

  const senderName = sender?.fullName || sender?.username || 'System';

  const getTypeDetails = () => {
    switch (notification.type) {
      case 'project_invitation':
        return {
          icon: <Mail size={17} />,
          label: 'Project Invitation',
          bg: '#eef2ff',
          color: '#4f46e5',
        };
      case 'task_assigned':
        return {
          icon: <UserCheck size={17} />,
          label: 'Task Assignment',
          bg: '#eff6ff',
          color: '#2563eb',
        };
      case 'task_updated':
        return {
          icon: <RefreshCw size={17} />,
          label: 'Task Updated',
          bg: '#fffbeb',
          color: '#d97706',
        };
      case 'task_completed':
        return {
          icon: <CheckCircle size={17} />,
          label: 'Task Completed',
          bg: '#ecfdf5',
          color: '#059669',
        };
      case 'task_comment':
        return {
          icon: <MessageSquare size={17} />,
          label: 'New Comment',
          bg: '#f5f3ff',
          color: '#7c3aed',
        };
      case 'member_added':
        return {
          icon: <Users size={17} />,
          label: 'Team Update',
          bg: '#ecfeff',
          color: '#0891b2',
        };
      default:
        return {
          icon: <Bell size={17} />,
          label: 'Notification',
          bg: '#f1f5f9',
          color: '#475569',
        };
    }
  };

  const typeDetails = getTypeDetails();

  const formatTimestamp = (dateStr) => {
    if (!dateStr) return notification.timestamp || 'Just now';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const handleRowClick = () => {
    if (isUnread && onMarkRead) {
      onMarkRead(notifId);
    }

    if (notification.task) {
      const taskId =
        typeof notification.task === 'object'
          ? notification.task._id || notification.task.id
          : notification.task;
      if (taskId) {
        navigate(`/tasks/${taskId}`);
        return;
      }
    }

    if (notification.project) {
      const projId =
        typeof notification.project === 'object'
          ? notification.project._id || notification.project.id
          : notification.project;
      if (projId) {
        navigate(`/projects/${projId}`);
      }
    }
  };

  return (
    <div
      className={`notification-row ${isUnread ? 'unread' : ''}`}
      onClick={handleRowClick}
      style={{ cursor: 'pointer' }}
    >
      {/* Icon Badge */}
      <div
        className="notification-icon-wrap"
        style={{
          backgroundColor: typeDetails.bg,
          color: typeDetails.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '38px',
          height: '38px',
          borderRadius: '50%',
          flexShrink: 0,
        }}
        title={typeDetails.label}
      >
        {typeDetails.icon}
      </div>

      {/* Body */}
      <div className="notification-body">
        <div className="notification-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {sender && (
              <Avatar
                src={sender.profileImage || sender.avatar}
                name={senderName}
                size="xs"
              />
            )}
            <span style={{ fontWeight: isUnread ? 700 : 600, fontSize: '0.85rem' }}>
              {senderName}
            </span>
          </div>

          <span
            style={{
              fontSize: '0.675rem',
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: '9999px',
              backgroundColor: typeDetails.bg,
              color: typeDetails.color,
            }}
          >
            {typeDetails.label}
          </span>

          {isUnread && <span className="unread-dot" title="Unread notification" />}
        </div>

        <div
          className="notification-msg"
          style={{
            fontSize: '0.85rem',
            color: isUnread ? 'var(--text-main)' : 'var(--text-secondary)',
            fontWeight: isUnread ? 600 : 'normal',
            lineHeight: 1.45,
          }}
        >
          {notification.message}
        </div>

        <div className="notification-time" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <Clock size={11} />
          <span>{formatTimestamp(notification.createdAt)}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div
        className="notification-actions"
        onClick={(e) => e.stopPropagation()}
      >
        {isUnread && (
          <button
            className="notif-btn"
            onClick={() => onMarkRead && onMarkRead(notifId)}
            title="Mark as read"
          >
            <Check size={13} />
            <span>Read</span>
          </button>
        )}
        <button
          className="notif-btn"
          onClick={() => onDelete && onDelete(notifId)}
          title="Delete notification"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};

export default NotificationItem;
