import React, { useState, useEffect } from 'react';
import { Flag, Trash2, CheckCircle2, Loader2, X } from 'lucide-react';
import Modal from '../common/Modal';
import { createMilestone, updateMilestone, deleteMilestone } from '../../services/api';

export const MilestoneModal = ({
  isOpen,
  onClose,
  milestone = null, // if provided, editing mode; if null, creation mode
  projects = [],
  defaultProjectId = '',
  onSuccess,
}) => {
  const isEditing = Boolean(milestone);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('pending');
  const [color, setColor] = useState('#8b5cf6');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (milestone) {
      setTitle(milestone.title || '');
      setDescription(milestone.description || '');
      setProjectId(milestone.project?._id || milestone.project || '');
      setDueDate(
        milestone.dueDate ? new Date(milestone.dueDate).toISOString().slice(0, 10) : ''
      );
      setStatus(milestone.status || 'pending');
      setColor(milestone.color || '#8b5cf6');
    } else {
      setTitle('');
      setDescription('');
      setProjectId(defaultProjectId || (projects[0]?._id || ''));
      setDueDate(new Date().toISOString().slice(0, 10));
      setStatus('pending');
      setColor('#8b5cf6');
    }
    setError(null);
  }, [milestone, defaultProjectId, projects, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Milestone title is required');
      return;
    }
    if (!projectId) {
      setError('Please select a project');
      return;
    }
    if (!dueDate) {
      setError('Please select a due date');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      if (isEditing) {
        await updateMilestone(milestone._id || milestone.id, {
          title: title.trim(),
          description: description.trim(),
          dueDate,
          status,
          color,
        });
      } else {
        await createMilestone({
          title: title.trim(),
          description: description.trim(),
          project: projectId,
          dueDate,
          color,
        });
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Milestone submit error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to save milestone');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete milestone "${title}"?`)) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      await deleteMilestone(milestone._id || milestone.id);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Milestone delete error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to delete milestone');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Project Milestone' : 'Add Project Milestone'}
    >
      <form onSubmit={handleSubmit} className="milestone-form">
        {error && (
          <div style={{ padding: '0.65rem 0.85rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.8rem' }}>
            {error}
          </div>
        )}

        <div className="milestone-form-group">
          <label>Milestone Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Beta Release 1.0"
            required
          />
        </div>

        <div className="milestone-form-group">
          <label>Target Project *</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            disabled={isEditing}
            required
          >
            <option value="">Select a project...</option>
            {projects.map((p) => (
              <option key={p._id || p.id} value={p._id || p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="milestone-form-group">
          <label>Milestone Due Date *</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </div>

        {isEditing && (
          <div className="milestone-form-group">
            <label>Milestone Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        )}

        <div className="milestone-form-group">
          <label>Milestone Marker Color</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {['#8b5cf6', '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: c,
                  border: color === c ? '3px solid #0f172a' : '2px solid transparent',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </div>

        <div className="milestone-form-group">
          <label>Description (Optional)</label>
          <textarea
            rows="3"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide key deliverable context..."
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem' }}>
          {isEditing ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDelete}
              disabled={isDeleting}
              style={{ color: '#ef4444', borderColor: '#fca5a5', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Trash2 size={14} />
              <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
            </button>
          ) : (
            <div />
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Milestone' : 'Create Milestone'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default MilestoneModal;
