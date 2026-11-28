import React from 'react';
import { Users, Award, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../common/Avatar';

export const TeamPerformance = ({ team = [] }) => {
  const navigate = useNavigate();

  if (!team || team.length === 0) {
    return (
      <div className="dashboard-card">
        <div className="dashboard-card-header">
          <h2 className="dashboard-card-title">
            <Users size={18} color="var(--primary, #6366f1)" />
            <span>Team Productivity & Performance</span>
          </h2>
        </div>
        <div className="team-performance-empty">
          <Users size={36} color="var(--text-muted)" />
          <p>No team performance data available for current selection.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-card">
      <div className="dashboard-card-header">
        <h2 className="dashboard-card-title">
          <Users size={18} color="var(--primary, #6366f1)" />
          <span>Team Productivity & Performance</span>
        </h2>
        <button className="view-all-link" onClick={() => navigate('/team')}>
          <span>Team Directory ({team.length})</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="team-performance-table-wrap">
        <table className="team-performance-table">
          <thead>
            <tr>
              <th>Team Member</th>
              <th>Assigned</th>
              <th>Completed</th>
              <th>Pending</th>
              <th>Overdue</th>
              <th>Completion Rate</th>
            </tr>
          </thead>
          <tbody>
            {team.map((member) => {
              const u = member.user || {};
              const pct = member.completionPercentage || 0;

              return (
                <tr key={u._id || u.id}>
                  <td>
                    <div className="team-member-cell">
                      <Avatar
                        name={u.fullName || u.username}
                        src={u.profileImage}
                        size={32}
                      />
                      <div className="team-member-meta">
                        <span className="team-member-name">
                          {u.fullName || u.username}
                        </span>
                        <span className="team-member-sub">
                          @{u.username} • {u.department || 'General'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="team-cell-badge">{member.assignedTasks}</span>
                  </td>
                  <td>
                    <span className="team-cell-badge completed">
                      {member.completedTasks}
                    </span>
                  </td>
                  <td>
                    <span className="team-cell-badge pending">
                      {member.pendingTasks}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`team-cell-badge ${
                        member.overdueTasks > 0 ? 'overdue' : ''
                      }`}
                    >
                      {member.overdueTasks}
                    </span>
                  </td>
                  <td>
                    <div className="team-pct-cell">
                      <div className="team-pct-track">
                        <div
                          className="team-pct-fill"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct >= 80 ? '#10b981' : 'var(--primary, #6366f1)',
                          }}
                        />
                      </div>
                      <span className="team-pct-text">{pct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TeamPerformance;
