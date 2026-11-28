import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  FileImage,
  FileCode,
  File,
  Download,
  Trash2,
  Edit2,
  Check,
  X,
  Clock,
  Tag,
  Loader2,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import { downloadFileBlob, deleteFile, updateFileDescription } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const FileItem = ({ file, onDeleted, isOwner }) => {
  const { user } = useAuth();
  const currentUserId = (user?._id || user?.id || '').toString();

  const [isDownloading, setIsDownloading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [descText, setDescText] = useState(file.description || '');
  const [displayDesc, setDisplayDesc] = useState(file.description || '');

  if (!file) return null;

  const fileId = file._id || file.id;
  const uploader = file.uploadedBy && typeof file.uploadedBy === 'object' ? file.uploadedBy : null;
  const uploaderId = (uploader?._id || uploader?.id || file.uploadedBy || '').toString();
  const canDelete = isOwner || uploaderId === currentUserId;
  const uploaderName = uploader?.fullName || uploader?.username || 'Team Member';

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIconConfig = (fileName = '', mimeType = '') => {
    const ext = fileName.split('.').pop().toLowerCase();

    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) || mimeType.startsWith('image/')) {
      return { icon: <FileImage size={22} />, color: '#059669', bg: '#d1fae5' };
    }
    if (ext === 'pdf' || mimeType.includes('pdf')) {
      return { icon: <FileText size={22} />, color: '#dc2626', bg: '#fee2e2' };
    }
    if (['xls', 'xlsx', 'csv'].includes(ext) || mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
      return { icon: <FileSpreadsheet size={22} />, color: '#16a34a', bg: '#dcfce7' };
    }
    if (['doc', 'docx'].includes(ext) || mimeType.includes('word')) {
      return { icon: <FileText size={22} />, color: '#2563eb', bg: '#dbeafe' };
    }
    if (['ppt', 'pptx'].includes(ext) || mimeType.includes('presentation')) {
      return { icon: <FileText size={22} />, color: '#ea580c', bg: '#ffedd5' };
    }
    if (['txt', 'json', 'js', 'html', 'css'].includes(ext) || mimeType.startsWith('text/')) {
      return { icon: <FileCode size={22} />, color: '#475569', bg: '#f1f5f9' };
    }

    return { icon: <File size={22} />, color: '#6366f1', bg: '#eef2ff' };
  };

  const iconCfg = getFileIconConfig(file.originalName, file.mimeType);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const blob = await downloadFileBlob(fileId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.originalName || 'download');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Unable to download file. Please check your permissions.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to permanently delete "${file.originalName}"?`)) {
      return;
    }
    try {
      setIsDeleting(true);
      await deleteFile(fileId);
      if (onDeleted) onDeleted(fileId);
    } catch (err) {
      console.error('Delete failed:', err);
      alert(err.response?.data?.message || 'Failed to delete file');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveDescription = async () => {
    try {
      await updateFileDescription(fileId, descText);
      setDisplayDesc(descText);
      setIsEditingDesc(false);
    } catch (err) {
      console.error('Failed to update description:', err);
    }
  };

  return (
    <div className="file-card">
      <div>
        <div className="file-card-top">
          <div
            className="file-type-icon"
            style={{ backgroundColor: iconCfg.bg, color: iconCfg.color }}
          >
            {iconCfg.icon}
          </div>

          <div className="file-info">
            <h4 className="file-name" title={file.originalName}>
              {file.originalName}
            </h4>
            <div className="file-meta-sub">
              <span>{formatFileSize(file.size)}</span>
              <span>•</span>
              <span title={new Date(file.createdAt).toLocaleString()}>
                {new Date(file.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Task association tag */}
        {file.task && (
          <div style={{ marginTop: '0.65rem' }}>
            <span className="file-task-tag">
              <Tag size={10} />
              <span>
                Task: {typeof file.task === 'object' ? file.task.title : 'Attached Task'}
              </span>
            </span>
          </div>
        )}

        {/* Description */}
        <div style={{ marginTop: '0.65rem' }}>
          {isEditingDesc ? (
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <input
                type="text"
                className="form-input"
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                value={descText}
                onChange={(e) => setDescText(e.target.value)}
                placeholder="File description..."
              />
              <button
                className="file-action-btn"
                onClick={handleSaveDescription}
                title="Save description"
              >
                <Check size={12} color="#16a34a" />
              </button>
              <button
                className="file-action-btn"
                onClick={() => {
                  setDescText(displayDesc);
                  setIsEditingDesc(false);
                }}
                title="Cancel"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <p className="file-description">
              {displayDesc || (
                <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
                  No description provided
                </span>
              )}
            </p>
          )}
        </div>
      </div>

      <div className="file-card-footer">
        <div className="file-uploader">
          {uploader && (
            <Avatar
              src={uploader.profileImage || uploader.avatar}
              name={uploaderName}
              size="xs"
            />
          )}
          <span>{uploaderName}</span>
        </div>

        <div className="file-btn-actions">
          <button
            className="file-action-btn"
            onClick={() => setIsEditingDesc(!isEditingDesc)}
            title="Edit description"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="file-action-btn download"
            onClick={handleDownload}
            disabled={isDownloading}
            title="Download file"
          >
            {isDownloading ? <Loader2 size={13} className="spinning" /> : <Download size={13} />}
          </button>
          {canDelete && (
            <button
              className="file-action-btn delete"
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete file"
            >
              {isDeleting ? <Loader2 size={13} className="spinning" /> : <Trash2 size={13} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileItem;
