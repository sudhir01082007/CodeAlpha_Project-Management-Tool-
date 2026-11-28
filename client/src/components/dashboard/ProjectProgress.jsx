import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

export const ProjectProgress = ({ projects = [], onNewProject }) => {
  const navigate = useNavigate();

  if (!projects || projects.length === 0) {
    return (
      <div className="dashboard-card">
        <div className="dashboard-card-header">
          <h2 className="dashboard-card-title">
            <FolderKanban size={18} color="var(--primary, #6366f1)" />
            <span>Project Progress & Health</span>
          </h2>
        </div>
        <div className="project-progress-empty">
          <FolderKanban size={36} color="var(--text-muted)" />
          <p>No accessible projects found.</p>
          {onNewProject && (
            <button className="btn btn-primary" onClick={onNewProject}>
              Create Project
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-card">
      <div className="dashboard-card-header">
        <h2 className="dashboard-card-title">
          <FolderKanban size={18} color="var(--primary, #6366f1)" />
          <span>Project Progress & Health</span>
        </h2>
        <button
          className="view-all-link"
          onClick={() => navigate('/projects')}
        >
          <span>View all ({projects.length})</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="project-progress-list">
        {projects.map((project) => {
          const isOverdue = project.isOverdue;
          const pct = project.completionPercentage || 0;
          const deadlineFormatted = project.dueDate
            ? new Date(project.dueDate).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'No deadline';

          return (
            <div
              key={project._id}
              className="project-progress-item"
              onClick={() => navigate(`/projects/${project._id}`)}
            >
              <div className="project-progress-head">
                <div className="project-progress-title-row">
                  <span
                    className="project-color-dot"
                    style={{ backgroundColor: project.color || '#6366f1' }}
                  />
                  <span className="project-progress-name">{project.name}</span>
                  {isOverdue && (
                    <span className="project-overdue-tag">
                      <AlertTriangle size={12} />
                      <span>Overdue</span>
                    </span>
                  )}
                </div>
                <div className="project-progress-stats">
                  <span className="project-progress-fraction">
                    <strong>{project.completedTasks}</strong> / {project.totalTasks} tasks
                  </span>
                  <span className="project-progress-pct">{pct}%</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="project-progress-bar-track">
                <div
                  className="project-progress-bar-fill"
                  style={{
                    width: `${pct}%`,
                    backgroundColor:
                      pct === 100
                        ? '#10b981'
                        : isOverdue
                        ? '#ef4444'
                        : project.color || 'var(--primary, #6366f1)',
                  }}
                />
              </div>

              {/* Footer Meta */}
              <div className="project-progress-meta">
                <div className="project-progress-deadline">
                  <Calendar size={13} />
                  <span>Due: {deadlineFormatted}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {project.overdueTasks > 0 && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444' }}>
                      {project.overdueTasks} overdue task{project.overdueTasks > 1 ? 's' : ''}
                    </span>
                  )}
                  <StatusBadge status={project.status || 'planning'} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProjectProgress;
