import React, { useState, useMemo } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { FolderKanban, Plus, Search, Loader2 } from 'lucide-react';
import ProjectCard from '../components/projects/ProjectCard';
import PendingInvitations from '../components/projects/PendingInvitations';
import SearchBar from '../components/common/SearchBar';
import '../styles/projects.css';

export const ProjectsPage = () => {
  const {
    projects = [],
    onOpenCreateProject,
    isLoadingProjects,
    refreshProjects,
  } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeFilter, setActiveFilter] = useState('all');

  const filterTabs = [
    { id: 'all', label: 'All Projects' },
    { id: 'active', label: 'In Progress' },
    { id: 'planning', label: 'Planning' },
    { id: 'completed', label: 'Completed' },
    { id: 'archived', label: 'Archived' },
  ];

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const title = (project.name || project.title || '').toLowerCase();
      const desc = (project.description || '').toLowerCase();
      const cat = (project.category || '').toLowerCase();
      const query = searchQuery.toLowerCase();

      const matchesSearch =
        title.includes(query) || desc.includes(query) || cat.includes(query);

      const matchesStatus =
        activeFilter === 'all' || project.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, activeFilter]);

  return (
    <div className="projects-page">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Manage your team's software repositories, deliverables, and sprint initiatives
          </p>
        </div>

        <button className="btn btn-primary" onClick={onOpenCreateProject}>
          <Plus size={16} />
          <span>Create Project</span>
        </button>
      </div>

      {/* Pending Invitations Section (Phase 6 Core Feature) */}
      <PendingInvitations
        onActionComplete={() => {
          if (refreshProjects) refreshProjects();
        }}
      />

      {/* Toolbar & Filter Bar */}
      <div className="toolbar-row">
        <div className="filter-tabs">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              className={`filter-tab ${activeFilter === tab.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <SearchBar
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val);
            if (val) setSearchParams({ search: val });
            else setSearchParams({});
          }}
          placeholder="Filter by title or category..."
        />
      </div>

      {/* Loading State */}
      {isLoadingProjects ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5rem 2rem',
            color: 'var(--text-muted)',
            gap: '0.75rem',
          }}
        >
          <Loader2 className="spinning" size={36} color="var(--primary)" />
          <p style={{ fontSize: '0.9rem' }}>Loading workspace projects from server...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        /* Empty State */
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 2rem',
            textAlign: 'center',
          }}
        >
          <FolderKanban
            size={44}
            color="#94a3b8"
            style={{ margin: '0 auto 1rem' }}
          />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {projects.length === 0 ? 'No projects yet' : 'No matching projects found'}
          </h3>
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--text-muted)',
              marginBottom: '1.5rem',
              maxWidth: '450px',
              margin: '0 auto 1.5rem',
            }}
          >
            {projects.length === 0
              ? 'Get started by creating your first project to collaborate with team members and track tasks.'
              : `No projects match "${searchQuery}" with status "${activeFilter}".`}
          </p>

          {projects.length === 0 ? (
            <button className="btn btn-primary" onClick={onOpenCreateProject}>
              <Plus size={16} />
              <span>Create Project</span>
            </button>
          ) : (
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
                setSearchParams({});
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        /* Projects Grid */
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project._id || project.id}
              project={project}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectsPage;
