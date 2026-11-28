import React, { useState } from 'react';
import Modal from '../common/Modal';

export const CreateProjectModal = ({ isOpen, onClose, onCreateProject }) => {
  const [formData, setFormData] = useState({
    title: '',
    category: 'Full Stack App',
    description: '',
    dueDate: '',
    priority: 'medium',
    color: '#6366f1',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const validate = () => {
    const errs = {};
    if (!formData.title.trim()) errs.title = 'Project title is required';
    if (!formData.description.trim()) errs.description = 'Project description is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setServerError('');

    const projectPayload = {
      name: formData.title.trim(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      dueDate: formData.dueDate ? formData.dueDate : undefined,
      priority: formData.priority,
      color: formData.color,
      status: 'planning',
    };

    if (onCreateProject) {
      const result = await onCreateProject(projectPayload);
      if (result && !result.success) {
        setServerError(result.message || 'Failed to create project');
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(false);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      title: '',
      category: 'Full Stack App',
      description: '',
      dueDate: '',
      priority: 'medium',
      color: '#6366f1',
    });
    setErrors({});
    setServerError('');
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Project"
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
            {isSubmitting ? 'Creating...' : 'Create Project'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {serverError && (
          <div
            style={{
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              backgroundColor: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
            }}
          >
            {serverError}
          </div>
        )}

        <div className="form-group">
          <label className="form-label required">Project Title</label>
          <input
            type="text"
            className={`form-input ${errors.title ? 'error' : ''}`}
            placeholder="e.g. CodeAlpha NextGen Mobile App"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            disabled={isSubmitting}
          />
          {errors.title && <span className="form-error-msg">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              disabled={isSubmitting}
            >
              <option value="Full Stack App">Full Stack App</option>
              <option value="Mobile UX">Mobile UX</option>
              <option value="Cybersecurity">Cybersecurity</option>
              <option value="Data Analytics">Data Analytics</option>
              <option value="UI/UX System">UI/UX System</option>
              <option value="DevOps / Cloud">DevOps / Cloud</option>
            </select>
          </div>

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
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Target Due Date</label>
            <input
              type="date"
              className="form-input"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Accent Theme Color</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                disabled={isSubmitting}
                style={{
                  width: '40px',
                  height: '38px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  padding: '2px',
                }}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {formData.color}
              </span>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label required">Description</label>
          <textarea
            className={`form-textarea ${errors.description ? 'error' : ''}`}
            placeholder="Summarize project objectives, key milestones, and deliverables..."
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            disabled={isSubmitting}
          />
          {errors.description && (
            <span className="form-error-msg">{errors.description}</span>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default CreateProjectModal;
