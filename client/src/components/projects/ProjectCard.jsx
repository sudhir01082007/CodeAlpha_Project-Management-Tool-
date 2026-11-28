import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import Avatar from '../common/Avatar';
import { Calendar, CheckSquare } from 'lucide-react';

export const ProjectCard = ({ project }) => {
  const navigate = useNavigate();

  const projectId = project._id || project.id;
  const projectTitle = project.name || project.title || 'Untitled Project';
  const projectCategory = project.category || 'General';
  const projectProgress = project.progress !== undefined ? project.progress : 0;
  const tasksCompleted = project.tasksCount?.completed || 0;
  const tasksTotal = project.tasksCount?.total || 0;

  // Handle populated user members or string IDs
  const rawMembers = Array.isArray(project.members) ? project.members : [];
  const projectMembers = rawMembers.map((m) => {
    if (typeof m === 'object' && m !== null) {
      return {
        id: m._id || m.id,
        name: m.fullName || m.username || 'Team Member',
        avatar: m.profileImage || m.avatar || '',
      };
    }
    return {
      id: m,
      name: 'Team Member',
      avatar: '',
    };
  });

  const getProgressColor = (progress) => {
    if (progress >= 80) return '#10b981';
    if (progress >= 50) return '#4f46e5';
    if (progress >= 25) return '#f59e0b';
    return '#94a3b8';
  };

  const formattedDueDate = project.dueDate
    ? new Date(project.dueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : 'No deadline';

  return (
    <div
      className="project-card"
      onClick={() => navigate(`/projects/${projectId}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') navigate(`/projects/${projectId}`);
      }}
    >
      <div>
        <div className="project-card-top">
          <span className="project-category-tag">{projectCategory}</span>
          <StatusBadge status={project.status || 'planning'} />
        </div>

        <h3 className="project-title">{projectTitle}</h3>
        <p className="project-desc">{project.description || 'No description provided'}</p>
      </div>

      <div>
        {/* Progress Bar */}
        <div className="project-progress-section">
          <div className="progress-labels">
            <span>Progress</span>
            <span>{projectProgress}%</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${projectProgress}%`,
                backgroundColor: getProgressColor(projectProgress),
              }}
            />
          </div>
        </div>

        {/* Footer: Member avatars & Meta */}
        <div className="project-card-footer">
          <div className="avatar-stack">
            {projectMembers.slice(0, 3).map((m, idx) => (
              <Avatar key={m.id || idx} src={m.avatar} name={m.name} size="xs" />
            ))}
            {projectMembers.length > 3 && (
              <div className="avatar-stack-more">
                +{projectMembers.length - 3}
              </div>
            )}
            {projectMembers.length === 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                No members
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div className="project-meta-item">
              <CheckSquare size={13} />
              <span>
                {tasksCompleted}/{tasksTotal}
              </span>
            </div>
            <div className="project-meta-item">
              <Calendar size={13} />
              <span>{formattedDueDate}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
