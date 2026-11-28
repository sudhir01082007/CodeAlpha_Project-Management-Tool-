import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  FolderKanban,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Trash2,
  Edit2,
  Tag,
} from 'lucide-react';
import PriorityBadge from '../components/common/PriorityBadge';
import StatusBadge from '../components/common/StatusBadge';
import Avatar from '../components/common/Avatar';
import Modal from '../components/common/Modal';
import TaskCommentsSection from '../components/tasks/TaskCommentsSection';
import { useAuth } from '../context/AuthContext';
import {
  getTaskById,
  updateTask as apiUpdateTask,
  deleteTask as apiDeleteTask,
} from '../services/api';
import '../styles/tasks.css';

export const TaskDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getTaskById(id);
        if (res && res.task) {
          setTask(res.task);
        } else {
          setError('Task not found');
        }
      } catch (err) {
        if (err.response?.status === 403) {
          setError('Not authorized to access this task. Only project members can view project tasks.');
        } else if (err.response?.status === 404) {
          setError('Task not found or invalid task ID.');
        } else {
          setError(err.response?.data?.message || 'Error loading task details');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchTask();
  }, [id]);

  const handleUpdateStatus = async (newStatus) => {
    if (!task) return;
    setTask((prev) => (prev ? { ...prev, status: newStatus } : null));
    try {
      await apiUpdateTask(task._id || task.id, { status: newStatus });
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleDeleteTaskConfirm = async () => {
    if (!task) return;
    try {
      setIsDeleting(true);
      await apiDeleteTask(task._id || task.id);
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      navigate(-1);
    } catch (err) {
      setIsDeleting(false);
      alert(err.response?.data?.message || 'Failed to delete task');
    }
  };

  if (loading) {
    return (
      <div
        className="tasks-page"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px',
          gap: '1rem',
        }}
      >
        <Loader2 className="spinning" size={36} color="var(--primary)" />
        <p style={{ color: 'var(--text-muted)' }}>Loading task details from MongoDB...</p>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="tasks-page">
        <button
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
          style={{ marginBottom: '1.5rem' }}
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 2rem',
            textAlign: 'center',
            maxWidth: '550px',
            margin: '2rem auto',
          }}
        >
          <AlertTriangle
            size={36}
            color="#ef4444"
            style={{ margin: '0 auto 1rem' }}
          />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Access Restricted
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            {error || 'Task could not be loaded.'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/my-tasks')}>
            Return to My Tasks
          </button>
        </div>
      </div>
    );
  }

  const assignee =
    task.assignedTo && typeof task.assignedTo === 'object'
      ? {
          name: task.assignedTo.fullName || task.assignedTo.username,
          avatar: task.assignedTo.profileImage,
          username: task.assignedTo.username,
        }
      : null;

  const creator =
    task.createdBy && typeof task.createdBy === 'object'
      ? {
          name: task.createdBy.fullName || task.createdBy.username,
        }
      : null;

  const projectName =
    task.project && typeof task.project === 'object'
      ? task.project.name || task.project.title
      : 'Project';

  const projectOwnerId =
    task.project && typeof task.project === 'object'
      ? task.project.owner?._id || task.project.owner?.id || task.project.owner
      : null;

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'No deadline';

  return (
    <div className="tasks-page">
      {/* Back to Project / Tasks */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Project: <strong style={{ color: 'var(--text-main)' }}>{projectName}</strong>
          </span>
        </div>

        <button
          className="btn btn-secondary"
          style={{ color: '#ef4444', borderColor: '#fca5a5', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          onClick={() => setShowDeleteConfirm(true)}
        >
          <Trash2 size={14} />
          <span>Delete Task</span>
        </button>
      </div>

      <div className="dashboard-card">
        <div className="task-details-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <PriorityBadge priority={task.priority || 'medium'} />
            <StatusBadge status={task.status || 'todo'} />
          </div>
          <h1 className="task-details-title">{task.title}</h1>
        </div>

        {/* Metadata Grid */}
        <div className="task-details-meta-grid" style={{ margin: '1.5rem 0' }}>
          <div>
            <div className="meta-field-label">Assigned Member</div>
            <div className="meta-field-val">
              {assignee ? (
                <>
                  <Avatar src={assignee.avatar} name={assignee.name} size="xs" />
                  <span>
                    {assignee.name} {assignee.username && `(@${assignee.username})`}
                  </span>
                </>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Unassigned
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="meta-field-label">Due Date</div>
            <div className="meta-field-val">
              <Calendar size={15} color="var(--primary)" />
              <span>{formattedDueDate}</span>
            </div>
          </div>

          <div>
            <div className="meta-field-label">Update Status</div>
            <select
              className="form-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
              value={task.status || 'todo'}
              onChange={(e) => handleUpdateStatus(e.target.value)}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="completed">Done</option>
            </select>
          </div>
        </div>

        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div className="meta-field-label">Tags</div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {task.tags.map((t, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: '#eef2ff',
                    color: '#4f46e5',
                  }}
                >
                  #{t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 className="meta-field-label">Task Details & Description</h4>
          <p
            style={{
              fontSize: '0.925rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              backgroundColor: 'var(--bg-main)',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              margin: 0,
            }}
          >
            {task.description || 'No detailed description provided.'}
          </p>
        </div>

        {creator && (
          <div
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '0.75rem',
            }}
          >
            Created by <strong>{creator.name}</strong> •{' '}
            {new Date(task.createdAt).toLocaleDateString()}
          </div>
        )}

        {/* Task Discussion & Comments (Phase 9) */}
        <TaskCommentsSection taskId={task._id || task.id} projectOwnerId={projectOwnerId} />
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => !isDeleting && setShowDeleteConfirm(false)}
        title="Delete Sprint Task"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleDeleteTaskConfirm}
              disabled={isDeleting}
              style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}
            >
              {isDeleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <div
            style={{
              padding: '0.5rem',
              backgroundColor: '#fee2e2',
              borderRadius: '50%',
              color: '#ef4444',
            }}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: '0.925rem', marginBottom: '0.35rem' }}>
              Are you sure you want to delete this task?
            </p>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: 0 }}>
              This task will be permanently removed from MongoDB. Only project owners and task creators can delete tasks.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TaskDetailsPage;
