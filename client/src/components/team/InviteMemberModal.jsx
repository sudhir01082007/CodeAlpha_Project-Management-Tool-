import React, { useState } from 'react';
import Modal from '../common/Modal';

export const InviteMemberModal = ({ isOpen, onClose, onInvite }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Frontend Developer',
    department: 'Engineering',
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@'))
      errs.email = 'Valid corporate email address is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (onInvite) {
      onInvite({
        id: `usr-${Date.now()}`,
        name: formData.name.trim(),
        username: formData.name.toLowerCase().replace(/\s+/g, ''),
        email: formData.email.trim(),
        role: formData.role,
        department: formData.department,
        status: 'online',
        activeTasks: 0,
        projects: ['proj-1'],
      });
    }
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      name: '',
      email: '',
      role: 'Frontend Developer',
      department: 'Engineering',
    });
    setErrors({});
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Invite Team Member"
      footer={
        <>
          <button className="btn btn-secondary" onClick={handleClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            Send Invitation
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label required">Full Name</label>
          <input
            type="text"
            className={`form-input ${errors.name ? 'error' : ''}`}
            placeholder="e.g. Jordan Hayes"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          {errors.name && <span className="form-error-msg">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label className="form-label required">Email Address</label>
          <input
            type="email"
            className={`form-input ${errors.email ? 'error' : ''}`}
            placeholder="jordan.h@codealpha.dev"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          {errors.email && <span className="form-error-msg">{errors.email}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="Lead Full Stack Engineer">Lead Full Stack Engineer</option>
              <option value="Frontend Developer">Frontend Developer</option>
              <option value="Backend Systems Architect">Backend Systems Architect</option>
              <option value="Senior Product Designer">Senior Product Designer</option>
              <option value="QA Engineer">QA Engineer</option>
              <option value="DevOps Specialist">DevOps Specialist</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={formData.department}
              onChange={(e) =>
                setFormData({ ...formData, department: e.target.value })
              }
            >
              <option value="Engineering">Engineering</option>
              <option value="Product Design">Product Design</option>
              <option value="Quality Assurance">Quality Assurance</option>
              <option value="Product Management">Product Management</option>
              <option value="Operations">Operations</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default InviteMemberModal;
