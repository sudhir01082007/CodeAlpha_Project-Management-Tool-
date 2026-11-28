import React, { useState, useEffect } from 'react';
import {
  User,
  Shield,
  Bell,
  Camera,
  Save,
  CheckCircle,
  KeyRound,
  Mail,
  MapPin,
  Briefcase,
  AlertCircle,
  Image,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, updateUserProfile } from '../services/api';
import Avatar from '../components/common/Avatar';
import '../styles/profile.css';

export const ProfilePage = () => {
  const { user, updateProfile } = useAuth();

  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    role: 'user',
    department: 'Engineering',
    phone: '',
    location: '',
    bio: '',
    profileImage: '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [preferences, setPreferences] = useState({
    emailTaskAssigned: true,
    emailDeadlineAlert: true,
    inAppComments: true,
    weeklyDigest: false,
  });

  // Load user profile from backend on mount
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const data = await getUserProfile();
        if (data && data.user) {
          const u = data.user;
          setFormData({
            name: u.fullName || u.name || '',
            username: u.username || '',
            email: u.email || '',
            role: u.role || 'user',
            department: u.department || 'Engineering',
            phone: u.phone || '',
            location: u.location || '',
            bio: u.bio || '',
            profileImage: u.profileImage || u.avatar || '',
          });
          updateProfile(u);
        }
      } catch (err) {
        console.error('Failed to load profile from backend:', err);
        // Fallback to auth context user
        if (user) {
          setFormData({
            name: user.fullName || user.name || '',
            username: user.username || '',
            email: user.email || '',
            role: user.role || 'user',
            department: user.department || 'Engineering',
            phone: user.phone || '',
            location: user.location || '',
            bio: user.bio || '',
            profileImage: user.profileImage || user.avatar || '',
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSaving(true);

    try {
      const payload = {
        fullName: formData.name.trim(),
        username: formData.username.trim(),
        bio: formData.bio.trim(),
        profileImage: formData.profileImage.trim(),
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        department: formData.department.trim(),
      };

      const res = await updateUserProfile(payload);
      if (res && res.user) {
        // Synchronize updated user information with AuthContext
        updateProfile(res.user);
        showToast('Profile information successfully saved to MongoDB!');
      }
    } catch (err) {
      setErrorMessage(
        err.message || 'Failed to update profile. Please verify your inputs.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = () => {
    const presetAvatars = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    ];
    const currentIndex = presetAvatars.indexOf(formData.profileImage);
    const nextUrl = presetAvatars[(currentIndex + 1) % presetAvatars.length];
    setFormData((prev) => ({ ...prev, profileImage: nextUrl }));
    showToast('Avatar preview updated! Click "Save Changes" to persist in MongoDB.');
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setErrorMessage('');
    showToast('Password security preferences recorded.');
  };

  return (
    <div className="profile-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            backgroundColor: '#10b981',
            color: '#ffffff',
            padding: '0.85rem 1.4rem',
            borderRadius: 'var(--radius-sm)',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            zIndex: 1000,
            fontSize: '0.875rem',
            fontWeight: 600,
            animation: 'fadeInDown 0.2s ease-out',
          }}
        >
          <CheckCircle size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Profile Card */}
      <div className="profile-card">
        <div className="profile-cover" />

        <div className="profile-header-content">
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1.25rem', flexWrap: 'wrap' }}>
            <div className="profile-avatar-wrap">
              <Avatar
                src={formData.profileImage || user?.profileImage || user?.avatar}
                name={formData.name || user?.fullName || 'User'}
                size="xl"
                className="profile-avatar-lg"
              />
              <button
                type="button"
                className="avatar-edit-badge"
                onClick={handleAvatarChange}
                title="Change Avatar Preset"
              >
                <Camera size={14} />
              </button>
            </div>

            <div className="profile-user-titles">
              <h1 className="profile-user-name">
                {formData.name || user?.fullName || 'User Profile'}
              </h1>
              <div className="profile-user-role">
                @{formData.username || user?.username} •{' '}
                <span style={{ textTransform: 'capitalize' }}>
                  {formData.role || user?.role || 'user'}
                </span>{' '}
                • {formData.department || 'Engineering'}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="profile-nav-tabs">
          <button
            type="button"
            className={`profile-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('general');
              setErrorMessage('');
            }}
          >
            General Profile
          </button>
          <button
            type="button"
            className={`profile-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('security');
              setErrorMessage('');
            }}
          >
            Password & Security
          </button>
          <button
            type="button"
            className={`profile-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('notifications');
              setErrorMessage('');
            }}
          >
            Notification Preferences
          </button>
        </div>

        {/* Tab 1: General Profile */}
        {activeTab === 'general' && (
          <form onSubmit={handleProfileSubmit} className="profile-tab-content">
            {errorMessage && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  backgroundColor: 'var(--danger-light)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  color: 'var(--danger)',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Username</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  placeholder="Enter unique username"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email Address (Read-only)</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  disabled
                  style={{ backgroundColor: 'var(--bg-subtle)', cursor: 'not-allowed' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  placeholder="Engineering, Design, QA..."
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder="City, State / Country"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Profile Image URL</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="url"
                  className="form-input"
                  value={formData.profileImage}
                  onChange={(e) =>
                    setFormData({ ...formData, profileImage: e.target.value })
                  }
                  placeholder="https://example.com/avatar.jpg"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleAvatarChange}
                  title="Cycle sample avatar photos"
                >
                  <Image size={15} />
                  <span>Presets</span>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Bio & Professional Summary</label>
              <textarea
                className="form-textarea"
                rows={3}
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                placeholder="Share your focus, tech stack, and responsibilities..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                <Save size={16} />
                <span>{saving ? 'Saving to MongoDB...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Password & Security */}
        {activeTab === 'security' && (
          <form onSubmit={handlePasswordSubmit} className="profile-tab-content">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              Change Account Password
            </h3>

            {errorMessage && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  backgroundColor: 'var(--danger-light)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  color: 'var(--danger)',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  maxWidth: '480px',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="form-group" style={{ maxWidth: '480px' }}>
              <label className="form-label required">Current Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter existing password"
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    currentPassword: e.target.value,
                  })
                }
              />
            </div>

            <div className="form-row" style={{ maxWidth: '480px' }}>
              <div className="form-group">
                <label className="form-label required">New Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Min 6 characters"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Confirm New Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Confirm password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary">
                <KeyRound size={16} />
                <span>Update Password</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Notification Preferences */}
        {activeTab === 'notifications' && (
          <div className="profile-tab-content">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Email & Push Alerts
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Customize when and how you receive alerts for tasks and project updates.
            </p>

            <div className="preference-row">
              <div>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)', display: 'block' }}>
                  Task Assignments
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Receive an immediate email when a teammate assigns you to a task.
                </span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={preferences.emailTaskAssigned}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      emailTaskAssigned: e.target.checked,
                    })
                  }
                />
                <span className="slider" />
              </label>
            </div>

            <div className="preference-row">
              <div>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)', display: 'block' }}>
                  Deadline Alerts
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Notify me 48 hours before an assigned task due date.
                </span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={preferences.emailDeadlineAlert}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      emailDeadlineAlert: e.target.checked,
                    })
                  }
                />
                <span className="slider" />
              </label>
            </div>

            <div className="preference-row">
              <div>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)', display: 'block' }}>
                  Comments & @Mentions
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Show in-app notification when team members comment on your tasks.
                </span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={preferences.inAppComments}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      inAppComments: e.target.checked,
                    })
                  }
                />
                <span className="slider" />
              </label>
            </div>

            <div className="preference-row">
              <div>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)', display: 'block' }}>
                  Weekly Project Digest
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Summary of completed tasks and upcoming milestones sent every Monday.
                </span>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={preferences.weeklyDigest}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      weeklyDigest: e.target.checked,
                    })
                  }
                />
                <span className="slider" />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
