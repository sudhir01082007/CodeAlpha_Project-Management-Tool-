import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';

export const EditProjectModal = ({
  isOpen,
  onClose,
  project,
  onUpdateProject,
}) => {
  const [formData, setFormData] = useState({
    title: '',
    category: 'Full Stack App',
    description: '',
    status: 'planning',
    priority: 'medium',
    dueDate: '',
    color: '#6366f1',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.name || project.title || '',
        category: project.category || 'Full Stack App',
        description: project.description || '',
        status: project.status || 'planning',
        priority: project.priority || 'medium',
        dueDate: project.dueDate ? project.dueDate.split('T')[0] : '',
        color: project.color || '#6366f1',
      });
    }
  }, [project, isOpen]);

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

    const payload = {
      name: formData.title.trim(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      status: formData.status,
      priority: formData.priority,
      dueDate: formData.dueDate || undefined,
      color: formData.color,
    };

    try {
      if (onUpdateProject) {
        const result = await onUpdateProject(payload);
        if (result && !result.success) {
          setServerError(result.message || 'Failed to update project');
          setIsSubmitting(false);
          return;
        }
      }
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || 'Update failed');
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Project Details"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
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
            {isSubmitting ? 'Saving...' : 'Save Changes'}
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
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            disabled={isSubmitting}
          />
          {errors.title && <span className="form-error-msg">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              disabled={isSubmitting}
            >
              <option value="planning">Planning</option>
              <option value="active">Active / In Progress</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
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
            <label className="form-label">Due Date</label>
            <input
              type="date"
              className="form-input"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label required">Description</label>
          <textarea
            className={`form-textarea ${errors.description ? 'error' : ''}`}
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

export default EditProjectModal;
