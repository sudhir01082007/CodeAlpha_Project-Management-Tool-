import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Paperclip,
  Download,
  Trash2,
  Loader2,
  FileText,
  Plus,
  CheckCircle,
  AlertCircle,
  File,
} from 'lucide-react';
import { getProjectFiles, uploadFile, downloadFileBlob, deleteFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export const TaskAttachmentsSection = ({ taskId, projectId }) => {
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const { socket } = useSocket();
  const currentUserId = (user?._id || user?.id || '').toString();

  const [attachments, setAttachments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTaskAttachments = useCallback(async () => {
    if (!projectId || !taskId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await getProjectFiles(projectId, { taskId });
      if (res && res.success) {
        setAttachments(res.files || []);
      } else {
        setAttachments([]);
      }
    } catch (err) {
      console.error('Failed to load task attachments:', err);
      setError(err.message || 'Error loading attachments');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, taskId]);

  useEffect(() => {
    fetchTaskAttachments();
  }, [fetchTaskAttachments]);

  // Socket.IO real-time listener for attachments
  useEffect(() => {
    if (!socket || !taskId) return;

    const handleFileUploaded = (newFile) => {
      const fileTaskId = (newFile.task?._id || newFile.task || '').toString();
      if (fileTaskId === taskId.toString()) {
        const id = (newFile._id || newFile.id).toString();
        setAttachments((prev) => {
          if (prev.some((f) => (f._id || f.id).toString() === id)) return prev;
          return [newFile, ...prev];
        });
      }
    };

    const handleFileDeleted = ({ fileId }) => {
      if (fileId) {
        setAttachments((prev) =>
          prev.filter((f) => (f._id || f.id).toString() !== fileId.toString())
        );
      }
    };

    socket.on('file_uploaded', handleFileUploaded);
    socket.on('file_deleted', handleFileDeleted);

    return () => {
      socket.off('file_uploaded', handleFileUploaded);
      socket.off('file_deleted', handleFileDeleted);
    };
  }, [socket, taskId]);

  const handleUploadFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !projectId || !taskId) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('File exceeds 10 MB limit.');
      return;
    }

    try {
      setIsUploading(true);
      setError(null);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectId);
      formData.append('taskId', taskId);

      const res = await uploadFile(formData);
      if (res && res.success) {
        setAttachments((prev) => [res.file, ...prev]);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    } catch (err) {
      console.error('Attachment upload failed:', err);
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (fileDoc) => {
    try {
      const blob = await downloadFileBlob(fileDoc._id || fileDoc.id);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileDoc.originalName || 'attachment');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download attachment failed:', err);
      alert('Download failed. Please verify your permissions.');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Remove this attachment?')) return;
    try {
      await deleteFile(fileId);
      setAttachments((prev) => prev.filter((f) => (f._id || f.id).toString() !== fileId.toString()));
    } catch (err) {
      console.error('Delete attachment failed:', err);
      alert('Failed to delete attachment.');
    }
  };

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleUploadFile}
        style={{ display: 'none' }}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Paperclip size={16} color="var(--primary)" />
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Task Attachments ({attachments.length})
          </h4>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
          disabled={isUploading}
        >
          {isUploading ? <Loader2 size={13} className="spinning" /> : <Plus size={13} />}
          <span>Attach File</span>
        </button>
      </div>

      {error && (
        <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <AlertCircle size={12} />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0' }}>
          <Loader2 size={14} className="spinning" />
          <span>Loading attachments...</span>
        </div>
      ) : attachments.length === 0 ? (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
          No files attached to this task yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {attachments.map((file) => {
            const fileId = file._id || file.id;
            const uploaderId = (file.uploadedBy?._id || file.uploadedBy || '').toString();
            const canDelete = uploaderId === currentUserId;

            return (
              <div
                key={fileId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0.75rem',
                  backgroundColor: 'var(--bg-main)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <FileText size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span
                    style={{ fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    title={file.originalName}
                  >
                    {file.originalName}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    ({formatSize(file.size)})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="file-action-btn download"
                    onClick={() => handleDownload(file)}
                    title="Download attachment"
                  >
                    <Download size={13} />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      className="file-action-btn delete"
                      onClick={() => handleDelete(fileId)}
                      title="Remove attachment"
                    >
                      <Trash2 size={13} />
                    </button>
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

export default TaskAttachmentsSection;
