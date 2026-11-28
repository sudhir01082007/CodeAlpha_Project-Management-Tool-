import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle, AlertCircle, Loader2, X } from 'lucide-react';
import { uploadFile } from '../../services/api';

export const FileUpload = ({ projectId, taskId = null, onUploaded }) => {
  const fileInputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMsg(null);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    setErrorMsg(null);
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file) => {
    // 10 MB limit check
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File size exceeds 10 MB limit. Please select a smaller file.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || !projectId) return;

    try {
      setIsUploading(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      setUploadProgress(10);

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('projectId', projectId);
      if (taskId) {
        formData.append('taskId', taskId);
      }
      if (description.trim()) {
        formData.append('description', description.trim());
      }

      const res = await uploadFile(formData, (percent) => {
        setUploadProgress(percent);
      });

      if (res && res.success) {
        setSuccessMsg(`File "${selectedFile.name}" successfully uploaded!`);
        setSelectedFile(null);
        setDescription('');
        setUploadProgress(0);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (onUploaded) onUploaded(res.file);

        setTimeout(() => setSuccessMsg(null), 3500);
      }
    } catch (err) {
      console.error('File upload failed:', err);
      setErrorMsg(err.response?.data?.message || err.message || 'File upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setDescription('');
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />

      <div
        className={`file-upload-dropzone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current && fileInputRef.current.click()}
      >
        <div className="upload-icon-circle">
          <UploadCloud size={28} />
        </div>

        <h3 className="dropzone-title">
          {selectedFile ? selectedFile.name : 'Click to select or drag and drop a file'}
        </h3>
        <p className="dropzone-subtitle">
          Supported: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, CSV, PNG, JPG, WEBP (Max 10 MB)
        </p>

        {isUploading && (
          <div className="upload-progress-bar-container">
            <div
              className="upload-progress-fill"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Selected file actions bar */}
      {selectedFile && (
        <form
          onSubmit={handleUploadSubmit}
          style={{
            marginTop: '0.85rem',
            padding: '1rem',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
              Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </span>
            <button
              type="button"
              className="file-action-btn"
              onClick={clearSelection}
              disabled={isUploading}
              title="Cancel selection"
            >
              <X size={14} />
            </button>
          </div>

          <input
            type="text"
            className="form-input"
            style={{ fontSize: '0.825rem' }}
            placeholder="Add an optional file description..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isUploading}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={clearSelection}
              disabled={isUploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isUploading}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              {isUploading ? (
                <>
                  <Loader2 size={15} className="spinning" />
                  <span>Uploading {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <UploadCloud size={15} />
                  <span>Upload File</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Status Messages */}
      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: 'var(--danger)',
            fontSize: '0.825rem',
            marginTop: '0.65rem',
            fontWeight: 500,
          }}
        >
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#16a34a',
            fontSize: '0.825rem',
            marginTop: '0.65rem',
            fontWeight: 500,
          }}
        >
          <CheckCircle size={15} />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
