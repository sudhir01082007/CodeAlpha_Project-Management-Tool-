import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  Inbox,
  ChevronDown,
  Filter,
} from 'lucide-react';
import FileItem from './FileItem';
import FileUpload from './FileUpload';
import { getProjectFiles } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import '../../styles/files.css';

export const ProjectFiles = ({ projectId, isOwner }) => {
  const { socket } = useSocket();

  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiles, setTotalFiles] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchFiles = useCallback(
    async (targetPage = 1, append = false) => {
      if (!projectId) return;
      try {
        if (targetPage === 1) setIsLoading(true);
        else setIsLoadingMore(true);
        setError(null);

        const params = {
          page: targetPage,
          limit: 12,
        };
        if (searchQuery.trim()) {
          params.search = searchQuery.trim();
        }

        const res = await getProjectFiles(projectId, params);
        if (res && res.success) {
          if (append) {
            setFiles((prev) => {
              const existingIds = new Set(prev.map((f) => (f._id || f.id).toString()));
              const filteredNew = (res.files || []).filter(
                (f) => !existingIds.has((f._id || f.id).toString())
              );
              return [...prev, ...filteredNew];
            });
          } else {
            setFiles(res.files || []);
          }
          setPage(res.currentPage || targetPage);
          setTotalPages(res.totalPages || 1);
          setTotalFiles(res.total || 0);
        } else {
          setFiles([]);
        }
      } catch (err) {
        console.error('Failed to load project files:', err);
        setError(err.response?.data?.message || err.message || 'Error loading project files');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [projectId, searchQuery]
  );

  useEffect(() => {
    fetchFiles(1, false);
  }, [fetchFiles]);

  /**
   * Real-Time Socket.IO File Updates (Phase 13)
   */
  useEffect(() => {
    if (!socket || !projectId) return;

    const handleFileUploaded = (newFile) => {
      if (!newFile) return;
      const fileProjId = (newFile.project?._id || newFile.project || '').toString();
      if (fileProjId === projectId.toString()) {
        const fileId = (newFile._id || newFile.id).toString();
        setFiles((prev) => {
          if (prev.some((f) => (f._id || f.id).toString() === fileId)) {
            return prev;
          }
          return [newFile, ...prev];
        });
        setTotalFiles((prev) => prev + 1);
      }
    };

    const handleFileDeleted = ({ fileId }) => {
      if (fileId) {
        setFiles((prev) =>
          prev.filter((f) => (f._id || f.id).toString() !== fileId.toString())
        );
        setTotalFiles((prev) => Math.max(0, prev - 1));
      }
    };

    const handleFileUpdated = (updatedFile) => {
      if (!updatedFile) return;
      const fileId = (updatedFile._id || updatedFile.id).toString();
      setFiles((prev) =>
        prev.map((f) => ((f._id || f.id).toString() === fileId ? updatedFile : f))
      );
    };

    socket.on('file_uploaded', handleFileUploaded);
    socket.on('file_deleted', handleFileDeleted);
    socket.on('file_updated', handleFileUpdated);

    return () => {
      socket.off('file_uploaded', handleFileUploaded);
      socket.off('file_deleted', handleFileDeleted);
      socket.off('file_updated', handleFileUpdated);
    };
  }, [socket, projectId]);

  const handleLoadMore = () => {
    if (page < totalPages && !isLoadingMore) {
      fetchFiles(page + 1, true);
    }
  };

  const handleFileDeletedCallback = (deletedId) => {
    setFiles((prev) => prev.filter((f) => (f._id || f.id).toString() !== deletedId.toString()));
    setTotalFiles((prev) => Math.max(0, prev - 1));
  };

  return (
    <div className="project-files-container">
      {/* Upload Zone */}
      <FileUpload
        projectId={projectId}
        onUploaded={() => fetchFiles(1, false)}
      />

      {/* Toolbar: Search & Counts */}
      <div className="files-toolbar">
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            className="files-search-input"
            placeholder="Search documents and files..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {totalFiles} {totalFiles === 1 ? 'file' : 'files'}
          </span>
          <button
            className="file-action-btn"
            style={{ padding: '0.4rem 0.65rem', gap: '0.35rem', display: 'flex' }}
            onClick={() => fetchFiles(1, false)}
            title="Refresh files"
            disabled={isLoading}
          >
            <RefreshCw size={13} className={isLoading ? 'spinning' : ''} />
            <span style={{ fontSize: '0.775rem' }}>Refresh</span>
          </button>
        </div>
      </div>

      {/* Files Grid List */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
          <Loader2 size={32} className="spinning" color="var(--primary)" style={{ margin: '0 auto 0.5rem' }} />
          <p>Loading project files...</p>
        </div>
      ) : error ? (
        <div style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--danger)' }}>
          <AlertCircle size={32} style={{ margin: '0 auto 0.5rem' }} />
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={() => fetchFiles(1, false)}>
            Retry
          </button>
        </div>
      ) : files.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', color: 'var(--text-muted)' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.75rem',
            }}
          >
            <Inbox size={32} />
          </div>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', margin: '0 0 0.35rem' }}>
            No files uploaded yet
          </h3>
          <p style={{ fontSize: '0.825rem', maxWidth: '380px', margin: '0 auto' }}>
            {searchQuery
              ? 'No files matched your search query. Try searching for a different keyword.'
              : 'Upload project documentation, specifications, spreadsheets, and assets to share with team members.'}
          </p>
        </div>
      ) : (
        <>
          <div className="files-grid">
            {files.map((f) => (
              <FileItem
                key={f._id || f.id}
                file={f}
                onDeleted={handleFileDeletedCallback}
                isOwner={isOwner}
              />
            ))}
          </div>

          {/* Load More */}
          {page < totalPages && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '1rem' }}>
              <button
                className="btn btn-secondary"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 size={15} className="spinning" />
                    <span>Loading more...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={15} />
                    <span>Load More Files</span>
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProjectFiles;
