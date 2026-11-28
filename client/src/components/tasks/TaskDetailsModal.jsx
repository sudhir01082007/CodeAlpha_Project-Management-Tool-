import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import PriorityBadge from '../common/PriorityBadge';
import StatusBadge from '../common/StatusBadge';
import Avatar from '../common/Avatar';
import TaskCommentsSection from './TaskCommentsSection';
import TaskAttachmentsSection from './TaskAttachmentsSection';
import { Calendar, User, Tag, Trash2, Edit2, Check, AlertTriangle, UserCheck, Search, X } from 'lucide-react';

export const TaskDetailsModal = ({
  task,
  isOpen,
  onClose,
  onUpdateStatus,
  onUpdateTask,
  onDeleteTask,
  projectMembers = [],
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingAssignee, setIsUpdatingAssignee] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'todo');
      setPriority(task.priority || 'medium');
      const currentAssigneeId = task.assignedTo
        ? typeof task.assignedTo === 'object'
          ? (task.assignedTo._id || task.assignedTo.id)
          : task.assignedTo
        : '';
      setAssignedTo(currentAssigneeId ? currentAssigneeId.toString() : '');
      setMemberSearch('');
      setIsEditing(false);
      setShowDeleteConfirm(false);
    }
  }, [task, isOpen]);

  // Aggregate assignable members from props and task.project
  const availableMembers = useMemo(() => {
    const map = new Map();

    // From projectMembers prop
    if (Array.isArray(projectMembers)) {
      projectMembers.forEach((m) => {
        const id = m._id || m.id;
        if (id) {
          map.set(id.toString(), {
            id: id.toString(),
            name: m.name || m.fullName || m.username || 'Member',
            avatar: m.avatar || m.profileImage || '',
            username: m.username || '',
            role: m.role || '',
          });
        }
      });
    }

    // From task.project if populated
    if (task?.project && typeof task.project === 'object') {
      if (task.project.owner) {
        const o = task.project.owner;
        const oId = typeof o === 'object' ? (o._id || o.id) : o;
        const oName = typeof o === 'object' ? (o.fullName || o.username || 'Owner') : 'Project Owner';
        if (oId && !map.has(oId.toString())) {
          map.set(oId.toString(), {
            id: oId.toString(),
            name: `${oName} (Owner)`,
            avatar: typeof o === 'object' ? (o.profileImage || '') : '',
            username: typeof o === 'object' ? (o.username || '') : '',
            role: 'Owner',
          });
        }
      }

      if (Array.isArray(task.project.members)) {
        task.project.members.forEach((m) => {
          const mId = typeof m === 'object' ? (m._id || m.id) : m;
          const mName = typeof m === 'object' ? (m.fullName || m.username || 'Member') : 'Member';
          if (mId && !map.has(mId.toString())) {
            map.set(mId.toString(), {
              id: mId.toString(),
              name: mName,
              avatar: typeof m === 'object' ? (m.profileImage || '') : '',
              username: typeof m === 'object' ? (m.username || '') : '',
              role: typeof m === 'object' ? (m.role || 'Member') : 'Member',
            });
          }
        });
      }
    }

    return Array.from(map.values());
  }, [projectMembers, task]);

  // Filtered members for member search
  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return availableMembers;
    const query = memberSearch.toLowerCase();
    return availableMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(query) ||
        (m.username && m.username.toLowerCase().includes(query))
    );
  }, [availableMembers, memberSearch]);

  if (!task) return null;

  const taskId = task._id || task.id;
  const assignee =
    task.assignedTo && typeof task.assignedTo === 'object'
      ? {
          name: task.assignedTo.fullName || task.assignedTo.username || 'Assignee',
          avatar: task.assignedTo.profileImage || '',
          username: task.assignedTo.username || '',
        }
      : null;

  const creator =
    task.createdBy && typeof task.createdBy === 'object'
      ? {
          name: task.createdBy.fullName || task.createdBy.username || 'Creator',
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
    ? new Date(task.dueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'No deadline';

  const handleSaveEdit = async () => {
    if (onUpdateTask) {
      await onUpdateTask(taskId, {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assignedTo: assignedTo || null,
      });
    }
    setIsEditing(false);
  };

  const handleAssigneeChange = async (newAssigneeId) => {
    setAssignedTo(newAssigneeId);
    if (!isEditing && onUpdateTask) {
      setIsUpdatingAssignee(true);
      try {
        await onUpdateTask(taskId, {
          assignedTo: newAssigneeId || null,
        });
      } finally {
        setIsUpdatingAssignee(false);
      }
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    if (onDeleteTask) {
      await onDeleteTask(taskId);
    }
    setIsDeleting(false);
    setShowDeleteConfirm(false);
    onClose();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Task Overview"
        size="large"
        footer={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div>
              {onDeleteTask && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ color: '#ef4444', borderColor: '#fca5a5' }}
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  <Trash2 size={14} />
                  <span>Delete Task</span>
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {isEditing ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSaveEdit}
                  >
                    Save Changes
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit2 size={14} />
                    <span>Edit Task</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                  >
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        }
      >
        <div className="task-details-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
              }}
            >
              {projectName} •
            </span>
            <PriorityBadge priority={priority} />
            <StatusBadge status={status} />
          </div>

          {isEditing ? (
            <input
              type="text"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ fontSize: '1.25rem', fontWeight: 700 }}
              placeholder="Task Title"
            />
          ) : (
            <h2 className="task-details-title">{task.title}</h2>
          )}
        </div>

        {/* Metadata Grid */}
        <div className="task-details-meta-grid" style={{ margin: '1.25rem 0' }}>
          {/* Assignee Selection Field */}
          <div>
            <div className="meta-field-label">
              Assigned To {isUpdatingAssignee && <span style={{ fontSize: '0.7rem', color: 'var(--primary)' }}>(Updating...)</span>}
            </div>
            {availableMembers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <select
                  className="form-select"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', width: '100%' }}
                  value={assignedTo}
                  onChange={(e) => handleAssigneeChange(e.target.value)}
                  disabled={isUpdatingAssignee}
                >
                  <option value="">Unassigned (None)</option>
                  {availableMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.username ? `(@${m.username})` : ''}
                    </option>
                  ))}
                </select>

                {/* Current Assignee Preview Badge */}
                {assignee && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
                    <Avatar src={assignee.avatar} name={assignee.name} size="xs" />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-main)', fontWeight: 600 }}>
                      {assignee.name}
                    </span>
                  </div>
                )}
              </div>
            ) : (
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
            )}
          </div>

          <div>
            <div className="meta-field-label">Due Date</div>
            <div className="meta-field-val">
              <Calendar size={15} color="var(--primary)" />
              <span>{formattedDueDate}</span>
            </div>
          </div>

          <div>
            <div className="meta-field-label">Workflow Status</div>
            <select
              className="form-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
              value={status}
              onChange={(e) => {
                const newStatus = e.target.value;
                setStatus(newStatus);
                if (onUpdateStatus) {
                  onUpdateStatus(taskId, newStatus);
                }
              }}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="completed">Done</option>
            </select>
          </div>

          {isEditing && (
            <div>
              <div className="meta-field-label">Priority</div>
              <select
                className="form-select"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          )}
        </div>

        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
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
          <h4 className="meta-field-label">Description</h4>
          {isEditing ? (
            <textarea
              className="form-textarea"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task details and acceptance criteria..."
            />
          ) : (
            <p
              style={{
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
                backgroundColor: 'var(--bg-main)',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                margin: 0,
              }}
            >
              {task.description || 'No detailed description provided for this task.'}
            </p>
          )}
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

        {/* Task File Attachments (Phase 13) */}
        <TaskAttachmentsSection
          taskId={taskId}
          projectId={task?.project?._id || task?.project}
        />

        {/* Task Discussion and Comments (Phase 9) */}
        <TaskCommentsSection taskId={taskId} projectOwnerId={projectOwnerId} />
      </Modal>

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
              onClick={handleConfirmDelete}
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
              "{task.title}" will be permanently removed from MongoDB.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default TaskDetailsModal;
