import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  Filter,
  RefreshCw,
  Loader2,
  AlertCircle,
  Inbox,
  ChevronDown,
} from 'lucide-react';
import ActivityItem from './ActivityItem';
import { getProjectActivity } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import '../../styles/activity.css';

export const ProjectActivity = ({ projectId }) => {
  const { socket } = useSocket();

  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Filter state
  const [selectedEntity, setSelectedEntity] = useState('all');
  const [selectedAction, setSelectedAction] = useState('all');

  const fetchActivities = useCallback(
    async (targetPage = 1, append = false) => {
      if (!projectId) return;
      try {
        if (targetPage === 1) setIsLoading(true);
        else setIsLoadingMore(true);
        setError(null);

        const params = {
          page: targetPage,
          limit: 15,
        };
        if (selectedEntity !== 'all') {
          params.entityType = selectedEntity;
        }
        if (selectedAction !== 'all') {
          params.action = selectedAction;
        }

        const res = await getProjectActivity(projectId, params);
        if (res && res.success) {
          if (append) {
            setActivities((prev) => {
              const existingIds = new Set(prev.map((a) => (a._id || a.id).toString()));
              const filteredNew = (res.activities || []).filter(
                (a) => !existingIds.has((a._id || a.id).toString())
              );
              return [...prev, ...filteredNew];
            });
          } else {
            setActivities(res.activities || []);
          }
          setPage(res.currentPage || targetPage);
          setTotalPages(res.totalPages || 1);
          setTotalCount(res.total || 0);
        } else {
          setActivities([]);
        }
      } catch (err) {
        console.error('Failed to load project activity history:', err);
        setError(err.response?.data?.message || err.message || 'Error loading activity log');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [projectId, selectedEntity, selectedAction]
  );

  useEffect(() => {
    fetchActivities(1, false);
  }, [fetchActivities]);

  /**
   * Real-Time Socket.IO Activity Updates (Phase 12)
   */
  useEffect(() => {
    if (!socket || !projectId) return;

    const handleNewActivity = (newLog) => {
      if (!newLog) return;
      const logProjId = (newLog.project?._id || newLog.project || '').toString();
      if (logProjId === projectId.toString()) {
        const logId = (newLog._id || newLog.id).toString();

        // Check if entity matches active filter
        if (selectedEntity !== 'all' && newLog.entityType !== selectedEntity) {
          return;
        }
        if (selectedAction !== 'all' && newLog.action !== selectedAction) {
          return;
        }

        setActivities((prev) => {
          if (prev.some((a) => (a._id || a.id).toString() === logId)) {
            return prev;
          }
          return [newLog, ...prev];
        });
        setTotalCount((prev) => prev + 1);
      }
    };

    socket.on('new_activity', handleNewActivity);

    return () => {
      socket.off('new_activity', handleNewActivity);
    };
  }, [socket, projectId, selectedEntity, selectedAction]);

  const handleLoadMore = () => {
    if (page < totalPages && !isLoadingMore) {
      fetchActivities(page + 1, true);
    }
  };

  return (
    <div className="project-activity-container">
      {/* Filters Toolbar */}
      <div className="activity-toolbar">
        <div className="activity-toolbar-left">
          <div className="activity-filter-group">
            <span className="filter-label">Entity:</span>
            <select
              className="activity-select"
              value={selectedEntity}
              onChange={(e) => {
                setSelectedEntity(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Activities</option>
              <option value="task">Tasks</option>
              <option value="comment">Comments</option>
              <option value="member">Team & Members</option>
              <option value="invitation">Invitations</option>
              <option value="project">Project Updates</option>
            </select>
          </div>

          <div className="activity-filter-group">
            <span className="filter-label">Action:</span>
            <select
              className="activity-select"
              value={selectedAction}
              onChange={(e) => {
                setSelectedAction(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Actions</option>
              <option value="task_created">Task Created</option>
              <option value="task_updated">Task Updated</option>
              <option value="task_assigned">Task Assigned</option>
              <option value="task_reassigned">Task Reassigned</option>
              <option value="task_status_changed">Status Changed</option>
              <option value="task_completed">Task Completed</option>
              <option value="task_deleted">Task Deleted</option>
              <option value="comment_created">Comment Added</option>
              <option value="comment_deleted">Comment Deleted</option>
              <option value="member_added">Member Added</option>
              <option value="member_removed">Member Removed</option>
              <option value="invitation_sent">Invite Sent</option>
              <option value="invitation_accepted">Invite Accepted</option>
              <option value="project_created">Project Created</option>
              <option value="project_updated">Project Updated</option>
            </select>
          </div>
        </div>

        <div className="activity-toolbar-right">
          <span className="activity-count-badge">
            {totalCount} {totalCount === 1 ? 'record' : 'records'}
          </span>
          <button
            className="activity-refresh-btn"
            onClick={() => fetchActivities(1, false)}
            title="Refresh activity logs"
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? 'spinning' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Timeline View */}
      {isLoading ? (
        <div className="activity-loading-state">
          <Loader2 size={32} className="spinning" color="var(--primary)" />
          <p>Loading activity history...</p>
        </div>
      ) : error ? (
        <div className="activity-error-state">
          <AlertCircle size={32} color="var(--danger)" />
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={() => fetchActivities(1, false)}>
            Retry
          </button>
        </div>
      ) : activities.length === 0 ? (
        <div className="activity-empty-state">
          <div className="empty-icon-wrap">
            <Inbox size={36} color="var(--text-muted)" />
          </div>
          <h3>No activity records found</h3>
          <p>
            {selectedEntity !== 'all' || selectedAction !== 'all'
              ? 'Try selecting different filters to view history records.'
              : 'Actions on tasks, comments, and members will automatically be logged here.'}
          </p>
        </div>
      ) : (
        <div className="activity-timeline-list">
          {activities.map((act) => (
            <ActivityItem key={act._id || act.id} activity={act} />
          ))}

          {/* Load More Button */}
          {page < totalPages && (
            <div className="activity-load-more-wrap">
              <button
                className="btn btn-secondary activity-load-more-btn"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 size={16} className="spinning" />
                    <span>Loading more activities...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={16} />
                    <span>Load More Activities</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProjectActivity;
