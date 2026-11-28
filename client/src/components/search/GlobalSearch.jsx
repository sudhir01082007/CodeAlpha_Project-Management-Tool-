import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Loader2,
  Clock,
  Trash2,
  FolderKanban,
  CheckSquare,
  User,
  MessageSquare,
  FileText,
  History,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { searchGlobal, getProjects } from '../../services/api';
import SearchResults from './SearchResults';
import '../../styles/search.css';

const RECENT_SEARCHES_KEY = 'codealpha_recent_searches';
const MAX_RECENT = 6;

export const GlobalSearch = ({ isOpen, onClose, onOpen }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  // Search input and debounce
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [type, setType] = useState('all');
  const [projectId, setProjectId] = useState('');

  // Live accessible projects for filter selector
  const [userProjects, setUserProjects] = useState([]);

  // Search results state
  const [results, setResults] = useState(null);
  const [counts, setCounts] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Keyboard navigation active index
  const [activeIndex, setActiveIndex] = useState(-1);

  // Recent searches stored in localStorage
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Fetch accessible projects for the project filter dropdown
  useEffect(() => {
    if (isOpen) {
      getProjects()
        .then((res) => {
          if (res && res.projects) {
            setUserProjects(res.projects);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K to open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          onOpen();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpen, onClose]);

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 50);
    } else {
      setQuery('');
      setDebouncedQuery('');
      setResults(null);
      setError(null);
      setActiveIndex(-1);
    }
  }, [isOpen]);

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  // Execute search API request
  const executeSearch = useCallback(async (q, filterType, projId) => {
    if (!q) {
      setResults(null);
      setCounts(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await searchGlobal({
        q,
        type: filterType === 'all' ? undefined : filterType,
        projectId: projId || undefined,
        limit: 10,
      });

      if (data && data.success) {
        setResults(data.results || {});
        setCounts(data.counts || {});
        setActiveIndex(0);
      } else {
        setError('Failed to fetch search results');
      }
    } catch (err) {
      console.error('Global search error:', err);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to execute search query'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Trigger search when debouncedQuery, type, or projectId changes
  useEffect(() => {
    if (isOpen && debouncedQuery) {
      executeSearch(debouncedQuery, type, projectId);
    } else {
      setResults(null);
      setCounts(null);
      setIsLoading(false);
    }
  }, [isOpen, debouncedQuery, type, projectId, executeSearch]);

  // Save query to recent searches
  const saveRecentSearch = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, MAX_RECENT);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Clear recent searches
  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {}
  };

  // Flatten active results for keyboard navigation
  const flatList = useMemo(() => {
    if (!results) return [];
    const list = [];
    const {
      projects = [],
      tasks = [],
      users = [],
      comments = [],
      files = [],
      activities = [],
    } = results;

    projects.forEach((item) => list.push({ item, category: 'project' }));
    tasks.forEach((item) => list.push({ item, category: 'task' }));
    users.forEach((item) => list.push({ item, category: 'user' }));
    comments.forEach((item) => list.push({ item, category: 'comment' }));
    files.forEach((item) => list.push({ item, category: 'file' }));
    activities.forEach((item) => list.push({ item, category: 'activity' }));
    return list;
  }, [results]);

  // Navigate to selected search item
  const handleSelectItem = (item, category) => {
    if (!item) return;
    if (query.trim()) {
      saveRecentSearch(query.trim());
    }
    onClose();

    switch (category) {
      case 'project': {
        const id = item._id || item.id;
        navigate(`/projects/${id}`);
        break;
      }
      case 'task': {
        const projId = item.project?._id || item.project;
        const taskId = item._id || item.id;
        if (projId) {
          navigate(`/projects/${projId}?tab=kanban&taskId=${taskId}`);
        } else {
          navigate(`/tasks/${taskId}`);
        }
        break;
      }
      case 'user': {
        navigate(`/team?search=${encodeURIComponent(item.username || item.fullName || '')}`);
        break;
      }
      case 'comment': {
        const projId = item.project?._id || item.project;
        const taskId = item.task?._id || item.task;
        if (projId && taskId) {
          navigate(`/projects/${projId}?tab=kanban&taskId=${taskId}`);
        }
        break;
      }
      case 'file': {
        const projId = item.project?._id || item.project;
        if (projId) {
          navigate(`/projects/${projId}?tab=files`);
        }
        break;
      }
      case 'activity': {
        const projId = item.project?._id || item.project;
        if (projId) {
          navigate(`/projects/${projId}?tab=activity`);
        }
        break;
      }
      default:
        break;
    }
  };

  // Keyboard navigation within modal
  const handleModalKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatList.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatList.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatList.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatList.length) % flatList.length);
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flatList.length) {
        const selected = flatList[activeIndex];
        handleSelectItem(selected.item, selected.category);
      }
    }
  };

  if (!isOpen) return null;

  const filterTabs = [
    { id: 'all', label: 'All', count: counts?.total },
    { id: 'projects', label: 'Projects', count: counts?.projects },
    { id: 'tasks', label: 'Tasks', count: counts?.tasks },
    { id: 'users', label: 'Team', count: counts?.users },
    { id: 'comments', label: 'Comments', count: counts?.comments },
    { id: 'files', label: 'Files', count: counts?.files },
    { id: 'activities', label: 'Activity', count: counts?.activities },
  ];

  return (
    <div
      className="global-search-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="global-search-modal" onKeyDown={handleModalKeyDown}>
        {/* Search Input Bar */}
        <div className="global-search-input-bar">
          <Search size={20} className="global-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="global-search-input"
            placeholder="Search projects, tasks, team, files, comments..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {isLoading && (
            <Loader2
              size={18}
              className="animate-spin"
              style={{ color: 'var(--primary, #6366f1)' }}
            />
          )}
          {query && (
            <button
              className="global-search-clear-btn"
              onClick={() => {
                setQuery('');
                if (inputRef.current) inputRef.current.focus();
              }}
              title="Clear search input"
            >
              <X size={16} />
            </button>
          )}
          <span className="global-search-esc-badge">ESC</span>
        </div>

        {/* Filter Pills & Project Selector */}
        <div className="global-search-filter-bar">
          <div className="global-search-pills">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                className={`global-search-pill ${type === tab.id ? 'active' : ''}`}
                onClick={() => setType(tab.id)}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="global-search-pill-badge">{tab.count}</span>
                )}
              </button>
            ))}
          </div>

          {userProjects.length > 0 && (
            <select
              className="global-search-project-select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              title="Filter by specific project"
            >
              <option value="">All Projects</option>
              {userProjects.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Recent Searches (when query is empty) */}
        {!query && recentSearches.length > 0 && (
          <div>
            <div className="global-search-recent-bar">
              <span className="global-search-recent-title">
                <Clock size={12} />
                <span>Recent Searches</span>
              </span>
              <button
                className="global-search-recent-clear"
                onClick={clearRecentSearches}
              >
                Clear all
              </button>
            </div>
            <div className="global-search-recent-chips">
              {recentSearches.map((item, idx) => (
                <button
                  key={idx}
                  className="global-search-recent-chip"
                  onClick={() => setQuery(item)}
                >
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div
            style={{
              padding: '1rem 1.25rem',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.875rem',
              backgroundColor: '#fef2f2',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Search Results Area */}
        {debouncedQuery && !error && (
          <SearchResults
            results={results}
            counts={counts}
            type={type}
            query={debouncedQuery}
            activeIndex={activeIndex}
            flatList={flatList}
            onSelect={handleSelectItem}
          />
        )}

        {/* Empty Search Prompt */}
        {!query && recentSearches.length === 0 && !error && (
          <div className="search-feedback-state">
            <Search size={36} color="var(--text-muted)" />
            <h3>Quick Global Search</h3>
            <p>
              Type a keyword to instantly find projects, tasks, team members,
              documents, comments, and activities across your workspace.
            </p>
          </div>
        )}

        {/* Keyboard Navigation Footer */}
        <div className="global-search-footer">
          <div className="global-search-footer-shortcuts">
            <span className="global-search-shortcut-item">
              <span className="global-search-shortcut-key">↑</span>
              <span className="global-search-shortcut-key">↓</span>
              <span>Navigate</span>
            </span>
            <span className="global-search-shortcut-item">
              <span className="global-search-shortcut-key">↵</span>
              <span>Select</span>
            </span>
            <span className="global-search-shortcut-item">
              <span className="global-search-shortcut-key">ESC</span>
              <span>Close</span>
            </span>
          </div>
          {counts && typeof counts.total === 'number' && (
            <span>{counts.total} results found</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;
