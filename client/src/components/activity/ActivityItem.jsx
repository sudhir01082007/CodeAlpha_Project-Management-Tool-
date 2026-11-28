import React from 'react';
import {
  FolderPlus,
  FolderEdit,
  Trash2,
  CheckCircle2,
  Edit3,
  UserCheck,
  RefreshCw,
  MessageSquare,
  UserPlus,
  UserMinus,
  Mail,
  Clock,
  Activity,
} from 'lucide-react';
import Avatar from '../common/Avatar';

export const ActivityItem = ({ activity }) => {
  if (!activity) return null;

  const user = activity.user && typeof activity.user === 'object' ? activity.user : null;
  const userName = user?.fullName || user?.username || 'Team Member';

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return 'Just now';
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffSecs = Math.floor((now - date) / 1000);

      if (diffSecs < 60) return 'Just now';
      const diffMins = Math.floor(diffSecs / 60);
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    } catch {
      return 'Recently';
    }
  };

  const getActionConfig = (action, entityType) => {
    switch (action) {
      case 'project_created':
        return {
          icon: <FolderPlus size={16} />,
          color: '#4f46e5',
          bg: '#eef2ff',
          label: 'Project Created',
        };
      case 'project_updated':
        return {
          icon: <FolderEdit size={16} />,
          color: '#0284c7',
          bg: '#e0f2fe',
          label: 'Project Updated',
        };
      case 'project_deleted':
        return {
          icon: <Trash2 size={16} />,
          color: '#ef4444',
          bg: '#fee2e2',
          label: 'Project Deleted',
        };
      case 'task_created':
        return {
          icon: <FolderPlus size={16} />,
          color: '#2563eb',
          bg: '#eff6ff',
          label: 'Task Created',
        };
      case 'task_completed':
        return {
          icon: <CheckCircle2 size={16} />,
          color: '#16a34a',
          bg: '#dcfce7',
          label: 'Task Completed',
        };
      case 'task_status_changed':
        return {
          icon: <RefreshCw size={16} />,
          color: '#d97706',
          bg: '#fef3c7',
          label: 'Status Changed',
        };
      case 'task_assigned':
      case 'task_reassigned':
        return {
          icon: <UserCheck size={16} />,
          color: '#7c3aed',
          bg: '#f3e8ff',
          label: action === 'task_reassigned' ? 'Task Reassigned' : 'Task Assigned',
        };
      case 'task_updated':
        return {
          icon: <Edit3 size={16} />,
          color: '#0891b2',
          bg: '#ecfeff',
          label: 'Task Updated',
        };
      case 'task_deleted':
        return {
          icon: <Trash2 size={16} />,
          color: '#ef4444',
          bg: '#fee2e2',
          label: 'Task Deleted',
        };
      case 'comment_created':
        return {
          icon: <MessageSquare size={16} />,
          color: '#0d9488',
          bg: '#ccfbf1',
          label: 'Comment Added',
        };
      case 'comment_deleted':
        return {
          icon: <Trash2 size={16} />,
          color: '#64748b',
          bg: '#f1f5f9',
          label: 'Comment Removed',
        };
      case 'member_added':
        return {
          icon: <UserPlus size={16} />,
          color: '#10b981',
          bg: '#d1fae5',
          label: 'Member Added',
        };
      case 'member_removed':
        return {
          icon: <UserMinus size={16} />,
          color: '#f43f5e',
          bg: '#ffe4e6',
          label: 'Member Removed',
        };
      case 'invitation_sent':
        return {
          icon: <Mail size={16} />,
          color: '#6366f1',
          bg: '#eef2ff',
          label: 'Invite Sent',
        };
      case 'invitation_accepted':
        return {
          icon: <UserPlus size={16} />,
          color: '#16a34a',
          bg: '#dcfce7',
          label: 'Invite Accepted',
        };
      case 'invitation_rejected':
        return {
          icon: <UserMinus size={16} />,
          color: '#94a3b8',
          bg: '#f1f5f9',
          label: 'Invite Declined',
        };
      default:
        return {
          icon: <Activity size={16} />,
          color: '#6366f1',
          bg: '#eef2ff',
          label: entityType ? `${entityType.toUpperCase()} Update` : 'Activity',
        };
    }
  };

  const actionCfg = getActionConfig(activity.action, activity.entityType);

  return (
    <div className="activity-timeline-item">
      {/* Icon Badge */}
      <div
        className="activity-icon-badge"
        style={{
          backgroundColor: actionCfg.bg,
          color: actionCfg.color,
        }}
        title={actionCfg.label}
      >
        {actionCfg.icon}
      </div>

      {/* Main Content */}
      <div className="activity-item-body">
        <div className="activity-item-header">
          <div className="activity-user-info">
            {user && (
              <Avatar
                src={user.profileImage || user.avatar}
                name={userName}
                size="xs"
              />
            )}
            <span className="activity-user-name">{userName}</span>
            <span
              className="activity-action-tag"
              style={{
                backgroundColor: actionCfg.bg,
                color: actionCfg.color,
              }}
            >
              {actionCfg.label}
            </span>
          </div>

          <span className="activity-time" title={new Date(activity.createdAt).toLocaleString()}>
            <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
            {formatRelativeTime(activity.createdAt)}
          </span>
        </div>

        <p className="activity-desc">{activity.description}</p>

        {/* Optional Metadata pills */}
        {activity.metadata && Object.keys(activity.metadata).length > 0 && (
          <div className="activity-metadata-row">
            {activity.metadata.taskTitle && (
              <span className="activity-meta-pill">Task: {activity.metadata.taskTitle}</span>
            )}
            {activity.metadata.newStatus && (
              <span className="activity-meta-pill">
                Status: {activity.metadata.previousStatus ? `${activity.metadata.previousStatus} → ` : ''}
                {activity.metadata.newStatus}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityItem;
