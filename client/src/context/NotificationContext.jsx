import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Mail,
  UserCheck,
  RefreshCw,
  CheckCircle,
  MessageSquare,
  Users,
  X,
} from 'lucide-react';
import { useSocket } from './SocketContext';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification as apiDeleteNotification,
} from '../services/api';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const navigate = useNavigate();
  const { socket } = useSocket();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Live real-time toast notification state
  const [activeToast, setActiveToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  // Set of recently received notification IDs to prevent duplicates
  const recentNotifIdsRef = useRef(new Set());

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      const [notifsRes, countRes] = await Promise.all([
        getNotifications(),
        getUnreadNotificationCount(),
      ]);

      if (notifsRes && notifsRes.success) {
        setNotifications(notifsRes.notifications || []);
      }
      if (countRes && countRes.success) {
        setUnreadCount(countRes.unreadCount ?? countRes.count ?? 0);
      }
    } catch (err) {
      console.error('Failed to load notifications from backend:', err);
      setError(err.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  /**
   * Show a non-intrusive live toast for incoming real-time notifications
   */
  const triggerToast = useCallback((notif) => {
    if (!notif) return;
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setActiveToast(notif);
    toastTimeoutRef.current = setTimeout(() => {
      setActiveToast(null);
    }, 4500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setActiveToast(null);
  }, []);

  /**
   * Real-Time Socket.IO Event Listeners
   */
  useEffect(() => {
    if (!socket) return;

    const handleIncomingNotification = (notif) => {
      if (!notif) return;
      const id = (notif._id || notif.id || '').toString();

      // Duplicate prevention
      if (id) {
        if (recentNotifIdsRef.current.has(id)) {
          return;
        }
        recentNotifIdsRef.current.add(id);
        if (recentNotifIdsRef.current.size > 200) {
          const firstVal = recentNotifIdsRef.current.values().next().value;
          recentNotifIdsRef.current.delete(firstVal);
        }
      }

      // Add to notifications list maintaining newest-first order
      setNotifications((prev) => {
        if (prev.some((n) => (n._id || n.id)?.toString() === id)) {
          return prev;
        }
        return [notif, ...prev];
      });

      // Increment unread count if unread
      if (!notif.isRead) {
        setUnreadCount((prev) => prev + 1);
      }

      // Trigger non-intrusive live toast
      triggerToast(notif);
    };

    const handleUnreadCountUpdate = (data) => {
      if (typeof data?.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      } else if (typeof data?.count === 'number') {
        setUnreadCount(data.count);
      }
    };

    const handleNotificationReadSync = ({ id, unreadCount: count }) => {
      if (id) {
        setNotifications((prev) =>
          prev.map((n) =>
            (n._id || n.id)?.toString() === id.toString()
              ? { ...n, isRead: true, read: true }
              : n
          )
        );
      }
      if (typeof count === 'number') {
        setUnreadCount(count);
      }
    };

    const handleAllReadSync = ({ unreadCount: count = 0 }) => {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, read: true }))
      );
      setUnreadCount(count);
    };

    const handleNotificationDeletedSync = ({ id, unreadCount: count }) => {
      if (id) {
        setNotifications((prev) =>
          prev.filter((n) => (n._id || n.id)?.toString() !== id.toString())
        );
      }
      if (typeof count === 'number') {
        setUnreadCount(count);
      }
    };

    // Attach listeners
    socket.on('new_notification', handleIncomingNotification);
    socket.on('unread_count', handleUnreadCountUpdate);
    socket.on('notification_read', handleNotificationReadSync);
    socket.on('notifications_all_read', handleAllReadSync);
    socket.on('notification_deleted', handleNotificationDeletedSync);

    return () => {
      socket.off('new_notification', handleIncomingNotification);
      socket.off('unread_count', handleUnreadCountUpdate);
      socket.off('notification_read', handleNotificationReadSync);
      socket.off('notifications_all_read', handleAllReadSync);
      socket.off('notification_deleted', handleNotificationDeletedSync);
    };
  }, [socket, triggerToast]);

  const markAsRead = async (id) => {
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) =>
        (n._id || n.id) === id ? { ...n, isRead: true, read: true } : n
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await markNotificationAsRead(id);
    } catch (err) {
      console.error('Failed to mark notification as read in MongoDB:', err);
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, read: true }))
    );
    setUnreadCount(0);

    try {
      await markAllNotificationsAsRead();
    } catch (err) {
      console.error('Failed to mark all as read in MongoDB:', err);
      fetchNotifications();
    }
  };

  const deleteNotification = async (id) => {
    const target = notifications.find((n) => (n._id || n.id) === id);
    const wasUnread = target && !(target.isRead || target.read);

    setNotifications((prev) => prev.filter((n) => (n._id || n.id) !== id));
    if (wasUnread) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await apiDeleteNotification(id);
    } catch (err) {
      console.error('Failed to delete notification in MongoDB:', err);
      fetchNotifications();
    }
  };

  const handleToastClick = () => {
    if (!activeToast) return;
    const notifId = activeToast._id || activeToast.id;
    markAsRead(notifId);

    if (activeToast.task) {
      const taskId =
        typeof activeToast.task === 'object'
          ? activeToast.task._id || activeToast.task.id
          : activeToast.task;
      if (taskId) {
        navigate(`/tasks/${taskId}`);
        dismissToast();
        return;
      }
    }

    if (activeToast.project) {
      const projId =
        typeof activeToast.project === 'object'
          ? activeToast.project._id || activeToast.project.id
          : activeToast.project;
      if (projId) {
        navigate(`/projects/${projId}`);
        dismissToast();
        return;
      }
    }

    navigate('/notifications');
    dismissToast();
  };

  const getToastIcon = (type) => {
    switch (type) {
      case 'project_invitation':
        return <Mail size={18} color="#4f46e5" />;
      case 'task_assigned':
        return <UserCheck size={18} color="#2563eb" />;
      case 'task_updated':
        return <RefreshCw size={18} color="#d97706" />;
      case 'task_completed':
        return <CheckCircle size={18} color="#16a34a" />;
      case 'task_comment':
        return <MessageSquare size={18} color="#0d9488" />;
      case 'member_added':
        return <Users size={18} color="#7c3aed" />;
      default:
        return <Bell size={18} color="#4f46e5" />;
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        error,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        refreshNotifications: fetchNotifications,
      }}
    >
      {children}

      {/* Non-intrusive Real-Time Toast Notification */}
      {activeToast && (
        <div
          className="realtime-toast"
          onClick={handleToastClick}
          role="alert"
          aria-live="polite"
        >
          <div className="realtime-toast-icon">
            {getToastIcon(activeToast.type)}
          </div>
          <div className="realtime-toast-content">
            <div className="realtime-toast-header">
              <span className="realtime-toast-sender">
                {activeToast.sender?.fullName ||
                  activeToast.sender?.username ||
                  'System Notification'}
              </span>
              <button
                className="realtime-toast-close"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast();
                }}
                aria-label="Dismiss toast"
              >
                <X size={14} />
              </button>
            </div>
            <p className="realtime-toast-message">{activeToast.message}</p>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationContext;
