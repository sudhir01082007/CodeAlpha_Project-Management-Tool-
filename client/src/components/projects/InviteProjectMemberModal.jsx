import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';
import { getUsers, sendProjectInvitation } from '../../services/api';
import { Send, Loader2, Users, CheckCircle, AlertCircle } from 'lucide-react';

export const InviteProjectMemberModal = ({
  isOpen,
  onClose,
  project,
  onInvitationSent,
}) => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [invitingUserId, setInvitingUserId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      const fetchUsers = async () => {
        setIsLoading(true);
        setErrorMsg('');
        setSuccessMsg('');
        try {
          const res = await getUsers();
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

  const currentMemberIds = useMemo(() => {
    if (!project || !Array.isArray(project.members)) return new Set();
    return new Set(
      project.members.map((m) =>
        typeof m === 'object' && m !== null ? (m._id || m.id).toString() : m.toString()
      )
    );
  }, [project]);

  const availableUsers = useMemo(() => {
    return users.filter((u) => {
      const uIdStr = (u._id || u.id).toString();
      // Exclude users who are already members
      if (currentMemberIds.has(uIdStr)) return false;

      // Filter by search query
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const name = (u.fullName || '').toLowerCase();
      const username = (u.username || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      return name.includes(q) || username.includes(q) || email.includes(q);
    });
  }, [users, currentMemberIds, searchQuery]);

  const handleSendInvite = async (userToInvite) => {
    const targetId = userToInvite._id || userToInvite.id;
    setInvitingUserId(targetId);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await sendProjectInvitation(project._id || project.id, {
        userId: targetId,
      });

      if (res && res.success) {
        setSuccessMsg(
          `Invitation sent to ${userToInvite.fullName || userToInvite.username}! They will join once they accept.`
        );
        if (onInvitationSent) {
          onInvitationSent(res.invitation);
        }
      } else {
        setErrorMsg('Failed to send invitation');
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Failed to send project invitation'
      );
    } finally {
      setInvitingUserId(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setErrorMsg('');
    setSuccessMsg('');
    setInvitingUserId(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Invite Team Member to Project"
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
          Send an invitation to join <strong>{project?.name || project?.title}</strong>. Users must accept before they gain access.
        </p>

        {errorMsg && (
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
              fontSize: '0.825rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.825rem',
            }}
          >
            <CheckCircle size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        <div style={{ marginBottom: '1rem' }}>
          <SearchBar
            value={searchQuery}
            onChange={(val) => setSearchQuery(val)}
            placeholder="Search registered colleagues by name, @username, or email..."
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
            <Loader2 className="spinning" size={24} color="var(--primary)" />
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
              {searchQuery ? 'No matching users found' : 'All colleagues are already project members'}
            </p>
            <p style={{ fontSize: '0.8rem' }}>
              {searchQuery
                ? 'Try a different search query.'
                : 'Every registered user on the platform is already a member of this project.'}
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
              const isInviting = invitingUserId === uId;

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
                        @{u.username} • {u.role || 'user'} • {u.department || 'Engineering'}
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn btn-primary"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                    onClick={() => handleSendInvite(u)}
                    disabled={isInviting}
                  >
                    {isInviting ? (
                      <Loader2 size={13} className="spinning" />
                    ) : (
                      <Send size={13} />
                    )}
                    <span>{isInviting ? 'Inviting...' : 'Send Invite'}</span>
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

export default InviteProjectMemberModal;
