import React, { useState, useMemo } from 'react';
import { Bell, CheckCheck, Trash2, Filter, Loader2, AlertCircle } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import NotificationItem from '../components/notifications/NotificationItem';
import PendingInvitations from '../components/projects/PendingInvitations';
import '../styles/notifications.css';

export const NotificationsPage = () => {
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState('all');

  const filteredNotifications = useMemo(() => {
    if (activeTab === 'unread') {
      return notifications.filter((n) => !(n.isRead ?? n.read));
    }
    if (activeTab === 'tasks') {
      return notifications.filter(
        (n) =>
          n.type === 'task_assigned' ||
          n.type === 'task_updated' ||
          n.type === 'task_completed'
      );
    }
    if (activeTab === 'comments') {
      return notifications.filter((n) => n.type === 'task_comment');
    }
    if (activeTab === 'projects') {
      return notifications.filter(
        (n) => n.type === 'project_invitation' || n.type === 'member_added'
      );
    }
    return notifications;
  }, [notifications, activeTab]);

  return (
    <div className="notifications-page">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Notifications & Activity</h1>
          <p className="page-subtitle">
            Stay informed about task assignments, review requests, and team collaboration invitations
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary" onClick={markAllAsRead}>
              <CheckCheck size={16} color="var(--primary)" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {/* Pending Project Invitations Widget */}
      <PendingInvitations />

      {/* Tabs */}
      <div className="toolbar-row">
        <div className="filter-tabs">
          <button
            className={`filter-tab ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All Updates ({notifications.length})
          </button>
          <button
            className={`filter-tab ${activeTab === 'unread' ? 'active' : ''}`}
            onClick={() => setActiveTab('unread')}
          >
            Unread ({unreadCount})
          </button>
          <button
            className={`filter-tab ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            Tasks & Deliverables
          </button>
          <button
            className={`filter-tab ${activeTab === 'comments' ? 'active' : ''}`}
            onClick={() => setActiveTab('comments')}
          >
            Comments
          </button>
          <button
            className={`filter-tab ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('projects')}
          >
            Projects & Invites
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.85rem 1rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.875rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Notification List Container */}
      <div className="notifications-container">
        {isLoading ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4rem 2rem',
              gap: '0.5rem',
              color: 'var(--text-muted)',
            }}
          >
            <Loader2 className="spinning" size={24} color="var(--primary)" />
            <span>Loading notifications from MongoDB...</span>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
            <Bell size={36} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              All caught up!
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
              {activeTab === 'unread'
                ? 'You have read all notifications.'
                : 'No notifications found in this category.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((n) => (
            <NotificationItem
              key={n._id || n.id}
              notification={n}
              onMarkRead={markAsRead}
              onDelete={deleteNotification}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
