import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Menu,
  Bell,
  Plus,
  Search,
  User,
  Settings,
  LogOut,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';
import GlobalSearch from '../search/GlobalSearch';

export const Header = ({ onOpenMobile, onOpenCreateProject, onOpenCreateTask }) => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  const notifRef = useRef(null);
  const userRef = useRef(null);
  const createRef = useRef(null);
  const navigate = useNavigate();

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (userRef.current && !userRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (createRef.current && !createRef.current.contains(e.target)) {
        setShowCreateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (val) => {
    setGlobalSearch(val);
    if (val.trim()) {
      navigate(`/projects?search=${encodeURIComponent(val)}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="top-header">
      {/* Left: Mobile hamburger & Global Search Trigger */}
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Toggle navigation drawer"
        >
          <Menu size={20} />
        </button>

        <button
          className="header-search-trigger"
          onClick={() => setIsSearchOpen(true)}
          type="button"
          aria-label="Open global search"
          title="Global search (Ctrl+K)"
        >
          <span className="header-search-trigger-content">
            <Search size={15} />
            <span>Search workspace...</span>
          </span>
          <kbd className="header-search-kbd">
            <span>Ctrl</span>
            <span>K</span>
          </kbd>
        </button>
      </div>

      {/* Right: Quick actions, notifications, user avatar */}
      <div className="header-right">
        {/* Quick Create Dropdown */}
        <div style={{ position: 'relative' }} ref={createRef}>
          <button
            className="btn btn-primary"
            style={{ padding: '0.45rem 0.95rem', fontSize: '0.825rem' }}
            onClick={() => setShowCreateMenu(!showCreateMenu)}
          >
            <Plus size={16} />
            <span>New</span>
          </button>

          {showCreateMenu && (
            <div className="dropdown-menu">
              <button
                className="dropdown-item"
                onClick={() => {
                  setShowCreateMenu(false);
                  if (onOpenCreateProject) onOpenCreateProject();
                }}
              >
                <span>Create New Project</span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  setShowCreateMenu(false);
                  if (onOpenCreateTask) onOpenCreateTask();
                }}
              >
                <span>Add New Task</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="header-action-btn"
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            title="Notifications"
            aria-label="View notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifMenu && (
            <div className="notifications-popover">
              <div className="notif-popover-header">
                <span className="notif-popover-title">Notifications</span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                  }}
                >
                  {unreadCount} unread
                </span>
              </div>

              <div className="notif-popover-list">
                {notifications.length === 0 ? (
                  <div
                    style={{
                      padding: '1.75rem 1rem',
                      textAlign: 'center',
                      fontSize: '0.825rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 4).map((n) => {
                    const nId = n._id || n.id;
                    const isUnread = !(n.isRead ?? n.read);
                    const sender =
                      n.sender && typeof n.sender === 'object' ? n.sender : null;
                    const senderName =
                      sender?.fullName || sender?.username || 'System';

                    return (
                      <div
                        key={nId}
                        className={`notification-row ${isUnread ? 'unread' : ''}`}
                        onClick={() => {
                          if (isUnread) markAsRead(nId);
                          setShowNotifMenu(false);
                          if (n.task) {
                            const taskId =
                              typeof n.task === 'object'
                                ? n.task._id || n.task.id
                                : n.task;
                            if (taskId) {
                              navigate(`/tasks/${taskId}`);
                              return;
                            }
                          }
                          if (n.project) {
                            const projId =
                              typeof n.project === 'object'
                                ? n.project._id || n.project.id
                                : n.project;
                            if (projId) {
                              navigate(`/projects/${projId}`);
                              return;
                            }
                          }
                          navigate('/notifications');
                        }}
                        style={{ padding: '0.85rem 1rem', cursor: 'pointer' }}
                      >
                        <div className="notification-body">
                          <div
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: isUnread ? 700 : 600,
                              color: 'var(--text-main)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              marginBottom: '0.15rem',
                            }}
                          >
                            <span>{senderName}</span>
                            {isUnread && <span className="unread-dot" />}
                          </div>
                          <div
                            style={{
                              fontSize: '0.775rem',
                              color: isUnread ? 'var(--text-main)' : 'var(--text-secondary)',
                              lineHeight: 1.35,
                            }}
                          >
                            {n.message}
                          </div>
                          <div
                            style={{
                              fontSize: '0.7rem',
                              color: 'var(--text-muted)',
                              marginTop: '0.2rem',
                            }}
                          >
                            {n.createdAt
                              ? new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : n.timestamp || 'Just now'}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <Link
                to="/notifications"
                className="notif-popover-footer"
                onClick={() => setShowNotifMenu(false)}
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        {/* User Profile Dropdown Menu */}
        <div style={{ position: 'relative' }} ref={userRef}>
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.2rem',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
            }}
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="User menu"
          >
            <Avatar src={user?.avatar} name={user?.name || 'User'} size="sm" />
          </button>

          {showUserMenu && (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <div className="dropdown-user-name">{user?.name || 'Alex Morgan'}</div>
                <div className="dropdown-user-email">
                  {user?.email || 'alex.morgan@codealpha.dev'}
                </div>
              </div>

              <Link
                to="/settings"
                className="dropdown-item"
                onClick={() => setShowUserMenu(false)}
              >
                <User size={15} />
                <span>My Profile</span>
              </Link>
              <Link
                to="/my-tasks"
                className="dropdown-item"
                onClick={() => setShowUserMenu(false)}
              >
                <CheckCircle size={15} />
                <span>My Assigned Tasks</span>
              </Link>
              <Link
                to="/settings"
                className="dropdown-item"
                onClick={() => setShowUserMenu(false)}
              >
                <Settings size={15} />
                <span>Account Settings</span>
              </Link>

              <div className="dropdown-divider" />

              <button
                className="dropdown-item danger"
                onClick={() => {
                  setShowUserMenu(false);
                  handleLogout();
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Global Search Modal (Ctrl+K) */}
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpen={() => setIsSearchOpen(true)}
      />
    </header>
  );
};

export default Header;
