import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';
import { getAllUsers } from '../../services/api';
import { UserPlus, Check, Loader2, Users } from 'lucide-react';

export const AddMemberModal = ({
  isOpen,
  onClose,
  project,
  onMemberAdded,
}) => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [submittingUserId, setSubmittingUserId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch all registered users when modal opens
  useEffect(() => {
    if (isOpen) {
      const fetchUsers = async () => {
        setIsLoading(true);
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await getAllUsers();
          if (res && res.users) {
            setUsers(res.users);
          }
        } catch (err) {
          setErrorMsg(err.response?.data?.message || 'Failed to fetch registered users');
        } finally {
          setIsLoading(false);
        }
      };
      fetchUsers();
    }
  }, [isOpen]);

  // Current member IDs to filter out
  const currentMemberIds = useMemo(() => {
    if (!project || !Array.isArray(project.members)) return new Set();
    return new Set(
      project.members.map((m) =>
        typeof m === 'object' && m !== null ? (m._id || m.id) : m
      )
    );
  }, [project]);

  // Available users not yet in this project
  const availableUsers = useMemo(() => {
    return users.filter((u) => {
      const uId = u._id || u.id;
      // Don't show users who are already members
      if (currentMemberIds.has(uId)) return false;

      // Filter by search query
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const name = (u.fullName || '').toLowerCase();
      const username = (u.username || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      return name.includes(q) || username.includes(q) || email.includes(q);
    });
  }, [users, currentMemberIds, searchQuery]);

  const handleAddUser = async (userToAdd) => {
    setSubmittingUserId(userToAdd._id || userToAdd.id);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (onMemberAdded) {
        const result = await onMemberAdded(userToAdd._id || userToAdd.id);
        if (result && !result.success) {
          setErrorMsg(result.message || 'Failed to add member');
          setSubmittingUserId(null);
          return;
        }
      }
      setSuccessMsg(`Added ${userToAdd.fullName || userToAdd.username} successfully!`);
      // Update local member set
      currentMemberIds.add(userToAdd._id || userToAdd.id);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to add member to project');
    } finally {
      setSubmittingUserId(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setErrorMsg('');
    setSuccessMsg('');
    setSubmittingUserId(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Project Member"
      footer={
        <button className="btn btn-secondary" onClick={handleClose}>
          Done
        </button>
      }
    >
      <div>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            marginBottom: '1rem',
          }}
        >
          Select registered users to collaborate on <strong>{project?.name || project?.title}</strong>.
        </p>

        {errorMsg && (
          <div
            style={{
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              backgroundColor: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.825rem',
            }}
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            style={{
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.825rem',
            }}
          >
            {successMsg}
          </div>
        )}

        <div style={{ marginBottom: '1rem' }}>
          <SearchBar
            value={searchQuery}
            onChange={(val) => setSearchQuery(val)}
            placeholder="Search by name, username, or email..."
          />
        </div>

        {isLoading ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2.5rem',
              gap: '0.5rem',
              color: 'var(--text-muted)',
            }}
          >
            <Loader2 className="spinning" size={24} />
            <span>Loading registered users...</span>
          </div>
        ) : availableUsers.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '2rem 1rem',
              color: 'var(--text-muted)',
              backgroundColor: 'var(--bg-main)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <Users size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
            <p style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem' }}>
              {searchQuery ? 'No matching users found' : 'No available users to add'}
            </p>
            <p style={{ fontSize: '0.8rem' }}>
              {searchQuery
                ? 'Try a different search term.'
                : 'All registered platform users are already members of this project.'}
            </p>
          </div>
        ) : (
          <div
            style={{
              maxHeight: '280px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            {availableUsers.map((u) => {
              const uId = u._id || u.id;
              const isSubmitting = submittingUserId === uId;

              return (
                <div
                  key={uId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    backgroundColor: 'var(--bg-main)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Avatar
                      src={u.profileImage}
                      name={u.fullName || u.username}
                      size="sm"
                    />
                    <div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: '0.875rem',
                          color: 'var(--text-main)',
                        }}
                      >
                        {u.fullName || u.username}
                      </div>
                      <div
                        style={{
                          fontSize: '0.775rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        @{u.username} • {u.role || 'user'}
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn btn-primary"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                    onClick={() => handleAddUser(u)}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 size={13} className="spinning" />
                    ) : (
                      <UserPlus size={13} />
                    )}
                    <span>{isSubmitting ? 'Adding...' : 'Add'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AddMemberModal;
