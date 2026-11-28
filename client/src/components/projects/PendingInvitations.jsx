import React, { useState, useEffect } from 'react';
import {
  Mail,
  Check,
  X,
  FolderKanban,
  Loader2,
  Calendar,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import {
  getMyInvitations,
  acceptInvitation,
  rejectInvitation,
} from '../../services/api';

export const PendingInvitations = ({ onActionComplete, hideIfEmpty = false }) => {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [notification, setNotification] = useState(null);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      const res = await getMyInvitations('pending');
      if (res && res.invitations) {
        setInvitations(res.invitations);
      } else {
        setInvitations([]);
      }
    } catch (err) {
      console.error('Failed to load pending invitations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleAccept = async (invitation) => {
    setProcessingId(invitation._id || invitation.id);
    setNotification(null);
    try {
      const res = await acceptInvitation(invitation._id || invitation.id);
      if (res && res.success) {
        setNotification({
          type: 'success',
          message: `Joined "${invitation.project?.name || invitation.project?.title}" successfully!`,
        });
        setInvitations((prev) =>
          prev.filter((i) => (i._id || i.id) !== (invitation._id || invitation.id))
        );
        if (onActionComplete) {
          onActionComplete({ action: 'accept', project: res.project });
        }
      }
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to accept invitation',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (invitation) => {
    setProcessingId(invitation._id || invitation.id);
    setNotification(null);
    try {
      const res = await rejectInvitation(invitation._id || invitation.id);
      if (res && res.success) {
        setNotification({
          type: 'info',
          message: `Declined invitation for "${invitation.project?.name || invitation.project?.title}".`,
        });
        setInvitations((prev) =>
          prev.filter((i) => (i._id || i.id) !== (invitation._id || invitation.id))
        );
        if (onActionComplete) {
          onActionComplete({ action: 'reject' });
        }
      }
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to decline invitation',
      });
    } finally {
      setProcessingId(null);
    }
  };

  if (hideIfEmpty && !loading && invitations.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.5rem',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              padding: '0.45rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#eef2ff',
              color: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Mail size={18} />
          </div>
          <div>
            <h3
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                margin: 0,
              }}
            >
              Pending Project Invitations
            </h3>
            <p
              style={{
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                margin: 0,
              }}
            >
              Colleagues have invited you to collaborate on their software repositories
            </p>
          </div>
        </div>

        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            padding: '0.2rem 0.65rem',
            borderRadius: 'var(--radius-full)',
            backgroundColor: invitations.length > 0 ? '#4f46e5' : '#94a3b8',
            color: '#ffffff',
          }}
        >
          {invitations.length} {invitations.length === 1 ? 'Invitation' : 'Invitations'}
        </span>
      </div>

      {notification && (
        <div
          style={{
            padding: '0.65rem 0.85rem',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.825rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor:
              notification.type === 'success'
                ? '#ecfdf5'
                : notification.type === 'error'
                ? '#fef2f2'
                : '#f0f9ff',
            color:
              notification.type === 'success'
                ? '#065f46'
                : notification.type === 'error'
                ? '#b91c1c'
                : '#0369a1',
            border: `1px solid ${
              notification.type === 'success'
                ? '#a7f3d0'
                : notification.type === 'error'
                ? '#fecaca'
                : '#bae6fd'
            }`,
          }}
        >
          {notification.type === 'error' ? (
            <AlertCircle size={15} />
          ) : (
            <Sparkles size={15} />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {loading ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            gap: '0.5rem',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
          }}
        >
          <Loader2 size={18} className="spinning" color="var(--primary)" />
          <span>Checking for invitations...</span>
        </div>
      ) : invitations.length === 0 ? (
        <div
          style={{
            padding: '1.5rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
            backgroundColor: 'var(--bg-main)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          No pending invitations at this time.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {invitations.map((inv) => {
            const invId = inv._id || inv.id;
            const isProcessing = processingId === invId;
            const projectName =
              inv.project?.name || inv.project?.title || 'Untitled Project';
            const inviterName =
              inv.invitedBy?.fullName || inv.invitedBy?.username || 'Project Lead';

            return (
              <div
                key={invId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: 'var(--bg-main)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <Avatar
                    src={inv.invitedBy?.profileImage}
                    name={inviterName}
                    size="md"
                  />
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.15rem',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.925rem',
                          color: 'var(--text-main)',
                        }}
                      >
                        {projectName}
                      </span>
                      {inv.project?.category && (
                        <span className="project-category-tag" style={{ margin: 0 }}>
                          {inv.project.category}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.775rem',
                        color: 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <span>
                        Invited by <strong style={{ color: 'var(--text-secondary)' }}>{inviterName}</strong> (@{inv.invitedBy?.username})
                      </span>
                      <span>•</span>
                      <span>
                        {new Date(inv.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    className="btn btn-secondary"
                    style={{
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.8rem',
                      borderColor: '#fca5a5',
                      color: '#b91c1c',
                    }}
                    onClick={() => handleReject(inv)}
                    disabled={isProcessing}
                  >
                    <X size={13} />
                    <span>Decline</span>
                  </button>

                  <button
                    className="btn btn-primary"
                    style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
                    onClick={() => handleAccept(inv)}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <Loader2 size={13} className="spinning" />
                    ) : (
                      <Check size={13} />
                    )}
                    <span>{isProcessing ? 'Joining...' : 'Accept & Join'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PendingInvitations;
