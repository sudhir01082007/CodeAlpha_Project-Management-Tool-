import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  Edit2,
  Trash2,
  Loader2,
  Check,
  X,
  AlertCircle,
  Clock,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  getTaskComments,
  createComment,
  updateComment,
  deleteComment,
} from '../../services/api';

export const TaskCommentsSection = ({ taskId, projectOwnerId }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const currentUserId = (user?._id || user?.id || '').toString();

  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // New comment input state
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Editing comment state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Deleting state
  const [deletingId, setDeletingId] = useState(null);

  const fetchComments = useCallback(async () => {
    if (!taskId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await getTaskComments(taskId);
      if (res && res.success) {
        setComments(res.comments || []);
      } else {
        setComments([]);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
      setError(err.message || 'Unable to load task discussion.');
      setComments([]);
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Phase 11: Real-time comments listener
  useEffect(() => {
    if (!socket || !taskId) return;

    const handleNewComment = (payload) => {
      const comment = payload?.comment || payload;
      if (!comment) return;
      const cTaskId = (comment.task?._id || comment.task || '').toString();
      if (cTaskId === taskId.toString()) {
        const cId = (comment._id || comment.id).toString();
        setComments((prev) => {
          if (prev.some((c) => (c._id || c.id).toString() === cId)) return prev;
          return [comment, ...prev];
        });
      }
    };

    const handleCommentDeleted = ({ commentId, taskId: deletedTaskId }) => {
      if (deletedTaskId && deletedTaskId.toString() === taskId.toString()) {
        setComments((prev) =>
          prev.filter((c) => (c._id || c.id).toString() !== commentId.toString())
        );
      }
    };

    socket.on('task_comment', handleNewComment);
    socket.on('new_comment', handleNewComment);
    socket.on('comment_deleted', handleCommentDeleted);

    return () => {
      socket.off('task_comment', handleNewComment);
      socket.off('new_comment', handleNewComment);
      socket.off('comment_deleted', handleCommentDeleted);
    };
  }, [socket, taskId]);

  // Post a new comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    const content = newCommentText.trim();
    if (!content) return;

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const res = await createComment(taskId, content);
      if (res && res.success && res.comment) {
        setComments((prev) => [res.comment, ...prev]);
        setNewCommentText('');
        setFeedback({ type: 'success', text: 'Comment posted successfully!' });
        setTimeout(() => setFeedback(null), 3000);
      }
    } catch (err) {
      console.error('Failed to post comment:', err);
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to post comment. Ensure you are an active project member.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start editing a comment
  const handleStartEdit = (comment) => {
    setEditingCommentId(comment._id);
    setEditingContent(comment.content);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingContent('');
  };

  // Save edited comment
  const handleSaveEdit = async (commentId) => {
    const content = editingContent.trim();
    if (!content) return;

    try {
      setIsSavingEdit(true);
      const res = await updateComment(commentId, content);
      if (res && res.success && res.comment) {
        setComments((prev) =>
          prev.map((c) => (c._id === commentId ? res.comment : c))
        );
        setEditingCommentId(null);
        setEditingContent('');
      }
    } catch (err) {
      alert(err.message || 'Failed to update comment.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Delete comment
  const handleDeleteComment = async (commentId) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to permanently delete this comment?'
    );
    if (!confirmDelete) return;

    try {
      setDeletingId(commentId);
      const res = await deleteComment(commentId);
      if (res && res.success) {
        setComments((prev) => prev.filter((c) => c._id !== commentId));
      }
    } catch (err) {
      alert(err.message || 'Failed to delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatCommentDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const isOwner =
    projectOwnerId && projectOwnerId.toString() === currentUserId;

  return (
    <div className="task-comments-section" style={{ marginTop: '1.5rem' }}>
      <h3 className="section-subheading">
        <MessageSquare size={16} color="var(--primary)" />
        <span>Discussion & Activity ({comments.length})</span>
      </h3>

      {/* Feedback banner */}
      {feedback && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 0.85rem',
            marginBottom: '1rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            backgroundColor: feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
            color: feedback.type === 'success' ? '#166534' : '#991b1b',
            border: feedback.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca',
          }}
        >
          {feedback.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* New Comment Input Box */}
      <form onSubmit={handlePostComment} className="add-comment-box" style={{ marginBottom: '1.75rem' }}>
        <Avatar
          src={user?.profileImage}
          name={user?.fullName || user?.username || 'You'}
          size="sm"
        />
        <div className="comment-input-wrap">
          <textarea
            className="comment-textarea"
            rows={3}
            placeholder="Write a message, share an update, or ask a question..."
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            disabled={isSubmitting}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '0.4rem',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Markdown & line breaks supported
            </span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || !newCommentText.trim()}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="spinning" size={14} />
                  <span>Posting...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Post Comment</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Comments List */}
      {isLoading ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '2rem 1rem',
            color: 'var(--text-muted)',
            fontSize: '0.875rem',
          }}
        >
          <Loader2 className="spinning" size={20} color="var(--primary)" />
          <span>Loading discussion from MongoDB...</span>
        </div>
      ) : error ? (
        <div
          style={{
            padding: '1.25rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem',
            textAlign: 'center',
          }}
        >
          {error}
        </div>
      ) : comments.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '2.5rem 1.5rem',
            backgroundColor: 'var(--bg-main)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-muted)',
          }}
        >
          <MessageSquare
            size={32}
            color="#94a3b8"
            style={{ margin: '0 auto 0.65rem' }}
          />
          <p style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem', color: 'var(--text-secondary)' }}>
            No comments yet
          </p>
          <p style={{ fontSize: '0.8rem', margin: 0 }}>
            Start the conversation by posting an update or feedback above.
          </p>
        </div>
      ) : (
        <div className="comments-list">
          {comments.map((comment) => {
            const authorId = (
              comment.author?._id ||
              comment.author?.id ||
              comment.author ||
              ''
            ).toString();
            const isAuthor = authorId === currentUserId;
            const canEdit = isAuthor;
            const canDelete = isAuthor || isOwner;

            const isCurrentlyEditing = editingCommentId === comment._id;
            const isDeletingThis = deletingId === comment._id;

            const isEdited =
              comment.updatedAt &&
              new Date(comment.updatedAt).getTime() -
                new Date(comment.createdAt).getTime() >
                2000;

            const authorName =
              comment.author?.fullName ||
              comment.author?.username ||
              'Team Member';
            const authorUsername = comment.author?.username;
            const authorAvatar =
              comment.author?.profileImage || comment.author?.avatar;

            return (
              <div key={comment._id} className="comment-bubble">
                <Avatar src={authorAvatar} name={authorName} size="sm" />
                <div className="comment-body">
                  <div className="comment-meta">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span className="comment-author">{authorName}</span>
                      {authorUsername && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          @{authorUsername}
                        </span>
                      )}
                      {authorId === (projectOwnerId || '').toString() && (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: '4px',
                            backgroundColor: '#eef2ff',
                            color: '#4f46e5',
                          }}
                        >
                          Owner
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.725rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <Clock size={11} />
                        <span>{formatCommentDate(comment.createdAt)}</span>
                        {isEdited && (
                          <span
                            style={{
                              fontStyle: 'italic',
                              marginLeft: '0.2rem',
                              color: 'var(--text-muted)',
                            }}
                            title={`Edited on ${formatCommentDate(comment.updatedAt)}`}
                          >
                            (edited)
                          </span>
                        )}
                      </div>

                      {/* Action buttons (Edit & Delete) */}
                      {!isCurrentlyEditing && (canEdit || canDelete) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          {canEdit && (
                            <button
                              type="button"
                              className="comment-action-btn"
                              onClick={() => handleStartEdit(comment)}
                              title="Edit comment"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="comment-action-btn delete"
                              onClick={() => handleDeleteComment(comment._id)}
                              disabled={isDeletingThis}
                              title={
                                isAuthor
                                  ? 'Delete my comment'
                                  : 'Delete comment (Project Owner)'
                              }
                            >
                              {isDeletingThis ? (
                                <Loader2 className="spinning" size={13} />
                              ) : (
                                <Trash2 size={13} />
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Comment Body / Edit View */}
                  {isCurrentlyEditing ? (
                    <div style={{ marginTop: '0.5rem' }}>
                      <textarea
                        className="comment-textarea"
                        rows={3}
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        disabled={isSavingEdit}
                        style={{ marginBottom: '0.5rem' }}
                      />
                      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                          onClick={handleCancelEdit}
                          disabled={isSavingEdit}
                        >
                          <X size={12} />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                          onClick={() => handleSaveEdit(comment._id)}
                          disabled={isSavingEdit || !editingContent.trim()}
                        >
                          {isSavingEdit ? (
                            <>
                              <Loader2 className="spinning" size={12} />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Check size={12} />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="comment-text" style={{ whiteSpace: 'pre-wrap' }}>
                      {comment.content}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TaskCommentsSection;
