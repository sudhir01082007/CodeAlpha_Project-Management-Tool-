import React from 'react';
import {
  FolderKanban,
  CheckSquare,
  User,
  MessageSquare,
  FileText,
  History,
  CornerDownLeft,
  Calendar,
  Tag,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from '../common/PriorityBadge';

/**
 * Helper to highlight matching text query safely
 */
const HighlightMatch = ({ text = '', query = '' }) => {
  if (!text || !query.trim()) return <>{text}</>;

  const escaped = query.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = String(text).split(regex);

  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="search-item-match-highlight">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
};

/**
 * Format bytes to human readable size
 */
const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * SearchResults Component
 * Phase 14: Advanced Search & Global Search System
 */
export const SearchResults = ({
  results,
  counts,
  type,
  query,
  activeIndex,
  flatList,
  onSelect,
}) => {
  const {
    projects = [],
    tasks = [],
    users = [],
    comments = [],
    files = [],
    activities = [],
  } = results || {};

  const total =
    (counts && counts.total) ||
    projects.length +
      tasks.length +
      users.length +
      comments.length +
      files.length +
      activities.length;

  if (total === 0) {
    return (
      <div className="search-feedback-state">
        <FolderKanban size={36} color="var(--text-muted)" />
        <h3>No matching results</h3>
        <p>
          We couldn't find any projects, tasks, team members, comments, files,
          or activities matching "<strong>{query}</strong>".
        </p>
      </div>
    );
  }

  // Render individual item based on category
  const renderItem = (item, category, globalIndex) => {
    const isActive = activeIndex === globalIndex;

    switch (category) {
      case 'projects': {
        const ownerName =
          item.owner?.fullName || item.owner?.username || 'Team Lead';
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'project')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-project">
                <FolderKanban size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={item.name} query={query} />
                  </span>
                  {item.status && <StatusBadge status={item.status} />}
                </div>
                <div className="search-item-meta">
                  <span>Owner: {ownerName}</span>
                  {item.category && <span>• {item.category}</span>}
                  {item.members && <span>• {item.members.length} members</span>}
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      case 'tasks': {
        const projectName = item.project?.name || 'Project';
        const assignee = item.assignedTo?.fullName || item.assignedTo?.username;
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'task')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-task">
                <CheckSquare size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={item.title} query={query} />
                  </span>
                  {item.priority && <PriorityBadge priority={item.priority} />}
                  {item.status && <StatusBadge status={item.status} />}
                </div>
                <div className="search-item-meta">
                  <span className="search-item-project-tag">
                    <FolderKanban size={12} /> {projectName}
                  </span>
                  {assignee && <span>• Assigned: {assignee}</span>}
                  {item.dueDate && (
                    <span>
                      • Due {new Date(item.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      case 'users': {
        const displayName = item.fullName || item.name || item.username;
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'user')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-user">
                <User size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={displayName} query={query} />
                  </span>
                  {item.role && (
                    <span
                      style={{
                        fontSize: '0.7rem',
                        padding: '0.1rem 0.4rem',
                        backgroundColor: '#f1f5f9',
                        borderRadius: '4px',
                        color: '#64748b',
                        textTransform: 'capitalize',
                      }}
                    >
                      {item.role}
                    </span>
                  )}
                </div>
                <div className="search-item-meta">
                  <span>@{item.username}</span>
                  {item.email && <span>• {item.email}</span>}
                  {item.department && <span>• {item.department}</span>}
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      case 'comments': {
        const authorName =
          item.author?.fullName || item.author?.username || 'Team Member';
        const taskTitle = item.task?.title || 'Task';
        const projectName = item.project?.name || 'Project';
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'comment')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-comment">
                <MessageSquare size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={item.content} query={query} />
                  </span>
                </div>
                <div className="search-item-meta">
                  <span>By {authorName}</span>
                  <span>• On: {taskTitle}</span>
                  <span className="search-item-project-tag">
                    <FolderKanban size={12} /> {projectName}
                  </span>
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      case 'files': {
        const uploaderName =
          item.uploadedBy?.fullName ||
          item.uploadedBy?.username ||
          'Team Member';
        const projectName = item.project?.name || 'Project';
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'file')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-file">
                <FileText size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={item.originalName} query={query} />
                  </span>
                  {item.size && (
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {formatFileSize(item.size)}
                    </span>
                  )}
                </div>
                <div className="search-item-meta">
                  <span className="search-item-project-tag">
                    <FolderKanban size={12} /> {projectName}
                  </span>
                  <span>• Uploaded by: {uploaderName}</span>
                  {item.description && (
                    <span>• {item.description.slice(0, 40)}...</span>
                  )}
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      case 'activities': {
        const userName =
          item.user?.fullName || item.user?.username || 'Team Member';
        const projectName = item.project?.name || 'Project';
        return (
          <div
            key={item._id || item.id}
            className={`search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(item, 'activity')}
          >
            <div className="search-item-left">
              <div className="search-item-icon-wrap search-item-icon-activity">
                <History size={18} />
              </div>
              <div className="search-item-content">
                <div className="search-item-title-row">
                  <span className="search-item-title">
                    <HighlightMatch text={item.description} query={query} />
                  </span>
                </div>
                <div className="search-item-meta">
                  <span className="search-item-project-tag">
                    <FolderKanban size={12} /> {projectName}
                  </span>
                  <span>• {userName}</span>
                  {item.createdAt && (
                    <span>
                      • {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="search-item-right">
              <span className="search-item-select-hint">
                <CornerDownLeft size={13} />
              </span>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  // Grouped rendering
  let runningIndex = 0;

  const categories = [
    { key: 'projects', title: 'Projects', icon: FolderKanban, list: projects },
    { key: 'tasks', title: 'Tasks', icon: CheckSquare, list: tasks },
    { key: 'users', title: 'Team Members', icon: User, list: users },
    { key: 'comments', title: 'Task Comments', icon: MessageSquare, list: comments },
    { key: 'files', title: 'Uploaded Files', icon: FileText, list: files },
    { key: 'activities', title: 'Activity History', icon: History, list: activities },
  ];

  return (
    <div className="global-search-results-container">
      {categories.map((cat) => {
        if (!cat.list || cat.list.length === 0) return null;
        const Icon = cat.icon;
        return (
          <div key={cat.key} className="search-category-section">
            <div className="search-category-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Icon size={14} />
                <span>{cat.title}</span>
              </span>
              <span className="search-category-count">{cat.list.length}</span>
            </div>
            <div className="search-category-items">
              {cat.list.map((item) => {
                const itemIndex = runningIndex;
                runningIndex += 1;
                return renderItem(item, cat.key, itemIndex);
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SearchResults;
