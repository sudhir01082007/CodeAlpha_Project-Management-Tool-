import React from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  Award,
  Zap,
  Target,
} from 'lucide-react';

export const ProductivityOverview = ({ userStats = {}, completionRate = 0 }) => {
  const {
    assignedTotal = 0,
    assignedCompleted = 0,
    completionRate: userRate = 0,
    onTimeCompletions = 0,
  } = userStats;

  const onTimePercentage =
    assignedCompleted > 0
      ? Math.round((onTimeCompletions / assignedCompleted) * 100)
      : 100;

  return (
    <div className="dashboard-card">
      <div className="dashboard-card-header">
        <h2 className="dashboard-card-title">
          <Zap size={18} color="#f59e0b" />
          <span>My Productivity & Velocity</span>
        </h2>
      </div>

      <div className="productivity-stats-grid">
        <div className="productivity-stat-tile">
          <div className="productivity-tile-icon" style={{ backgroundColor: '#eff6ff', color: '#3b82f6' }}>
            <Target size={18} />
          </div>
          <div className="productivity-tile-content">
            <span className="productivity-tile-val">{assignedTotal}</span>
            <span className="productivity-tile-label">Assigned Deliverables</span>
          </div>
        </div>

        <div className="productivity-stat-tile">
          <div className="productivity-tile-icon" style={{ backgroundColor: '#ecfdf5', color: '#10b981' }}>
            <CheckCircle2 size={18} />
          </div>
          <div className="productivity-tile-content">
            <span className="productivity-tile-val">{assignedCompleted}</span>
            <span className="productivity-tile-label">Completed Tasks</span>
          </div>
        </div>

        <div className="productivity-stat-tile">
          <div className="productivity-tile-icon" style={{ backgroundColor: '#eef2ff', color: '#6366f1' }}>
            <TrendingUp size={18} />
          </div>
          <div className="productivity-tile-content">
            <span className="productivity-tile-val">{userRate}%</span>
            <span className="productivity-tile-label">Completion Velocity</span>
          </div>
        </div>

        <div className="productivity-stat-tile">
          <div className="productivity-tile-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
            <Award size={18} />
          </div>
          <div className="productivity-tile-content">
            <span className="productivity-tile-val">{onTimePercentage}%</span>
            <span className="productivity-tile-label">On-Time Delivery</span>
          </div>
        </div>
      </div>

      {/* Progress Metric Summary */}
      <div className="productivity-progress-banner">
        <div className="productivity-banner-text">
          <span>Overall Workspace Velocity</span>
          <strong>{completionRate}% Completed</strong>
        </div>
        <div className="productivity-banner-track">
          <div
            className="productivity-banner-fill"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default ProductivityOverview;
