import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import { Loader2, AlertCircle } from 'lucide-react';

export const CreateTaskModal = ({
  isOpen,
  onClose,
  onCreateTask,
  projects = [],
  defaultProjectId = '',
  defaultStatus = 'todo',
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectId: defaultProjectId || '',
    priority: 'medium',
    status: defaultStatus || 'todo',
    assignedTo: '',
    dueDate: '',
    tags: 'Frontend, Bug',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  // Sync default values when modal opens or defaults change
  useEffect(() => {
    if (isOpen) {
      const activeProjId =
        defaultProjectId || (projects.length > 0 ? (projects[0]._id || projects[0].id) : '');
      setFormData({
        title: '',
        description: '',
        projectId: activeProjId,
        priority: 'medium',
        status: defaultStatus || 'todo',
        assignedTo: '',
        dueDate: '',
        tags: '',
      });
      setErrors({});
      setServerError('');
    }
  }, [isOpen, defaultProjectId, defaultStatus, projects]);

  // Find currently selected project to dynamically extract its members
  const selectedProject = useMemo(() => {
    return projects.find(
      (p) => (p._id || p.id).toString() === formData.projectId.toString()
    );
  }, [projects, formData.projectId]);

  // Extract assignable members (project owner + members)
  const assignableMembers = useMemo(() => {
    if (!selectedProject) return [];
    const membersMap = new Map();

    // Add owner
    if (selectedProject.owner) {
      const o = selectedProject.owner;
      const oId = typeof o === 'object' && o !== null ? (o._id || o.id) : o;
      const oName = typeof o === 'object' && o !== null ? (o.fullName || o.username) : 'Project Owner';
      const oUsername = typeof o === 'object' && o !== null ? o.username : '';
      if (oId) {
        membersMap.set(oId.toString(), {
          id: oId.toString(),
          name: oUsername ? `${oName} (@${oUsername}) - Owner` : `${oName} - Owner`,
        });
      }
    }

    // Add members
    if (Array.isArray(selectedProject.members)) {
      selectedProject.members.forEach((m) => {
        const mId = typeof m === 'object' && m !== null ? (m._id || m.id) : m;
        const mName = typeof m === 'object' && m !== null ? (m.fullName || m.username) : 'Member';
        const mUsername = typeof m === 'object' && m !== null ? m.username : '';
        if (mId && !membersMap.has(mId.toString())) {
          membersMap.set(mId.toString(), {
            id: mId.toString(),
            name: mUsername ? `${mName} (@${mUsername})` : mName,
          });
        }
      });
    }

    return Array.from(membersMap.values());
  }, [selectedProject]);

  const validate = () => {
    const errs = {};
    if (!formData.title.trim()) errs.title = 'Task title is required';
    if (!formData.projectId) errs.projectId = 'Please select a project for this task';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setServerError('');

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      project: formData.projectId,
      projectId: formData.projectId,
      priority: formData.priority,
      status: formData.status,
      assignedTo: formData.assignedTo || null,
      dueDate: formData.dueDate ? formData.dueDate : null,
      tags: formData.tags
        ? formData.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    };

    if (onCreateTask) {
      const result = await onCreateTask(payload);
      if (result && !result.success) {
        setServerError(result.message || 'Failed to create task');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(false);
    handleClose();
  };

  const handleClose = () => {
    setErrors({});
    setServerError('');
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Sprint Task"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating Task...' : 'Create Task'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {serverError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              backgroundColor: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{serverError}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label required">Task Title</label>
          <input
            type="text"
            className={`form-input ${errors.title ? 'error' : ''}`}
            placeholder="e.g. Implement user profile avatar upload"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            disabled={isSubmitting}
          />
          {errors.title && <span className="form-error-msg">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label required">Project</label>
            <select
              className={`form-select ${errors.projectId ? 'error' : ''}`}
              value={formData.projectId}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  projectId: e.target.value,
                  assignedTo: '', // reset assignment on project switch
                });
              }}
              disabled={isSubmitting || Boolean(defaultProjectId)}
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name || p.title}
                </option>
              ))}
            </select>
            {errors.projectId && (
              <span className="form-error-msg">{errors.projectId}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Assignee (Project Member)</label>
            <select
              className="form-select"
              value={formData.assignedTo}
              onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              disabled={isSubmitting}
            >
              <option value="">Unassigned</option>
              {assignableMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select
              className="form-select"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              disabled={isSubmitting}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Sprint Column (Status)</label>
            <select
              className="form-select"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              disabled={isSubmitting}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="completed">Done</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input
              type="date"
              className="form-input"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tags (comma separated)</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Backend, API, Security"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea
            className="form-textarea"
            rows={3}
            placeholder="Detailed requirements, acceptance criteria, or implementation notes..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            disabled={isSubmitting}
          />
        </div>
      </form>
    </Modal>
  );
};

export default CreateTaskModal;
