import React from 'react';
import { CheckCircle2, Clock, PlayCircle, PauseCircle, Layers } from 'lucide-react';

/**
 * Reusable StatusBadge component for projects, tasks, and system statuses
 */
export const StatusBadge = ({ status = 'todo', label }) => {
  const normalized = status.toLowerCase().replace('-', '_');

  const getStatusConfig = () => {
    switch (normalized) {
      case 'active':
      case 'in_progress':
        return {
          icon: <PlayCircle size={13} />,
          text: label || 'In Progress',
          bg: '#eef2ff',
          color: '#4f46e5',
          border: '#c7d2fe',
        };
      case 'completed':
      case 'done':
      case 'healthy':
      case 'online':
        return {
          icon: <CheckCircle2 size={13} />,
          text: label || 'Completed',
          bg: '#ecfdf5',
          color: '#059669',
          border: '#a7f3d0',
        };
      case 'planning':
      case 'in_review':
        return {
          icon: <Clock size={13} />,
          text: label || (normalized === 'planning' ? 'Planning' : 'In Review'),
          bg: '#fffbeb',
          color: '#d97706',
          border: '#fde68a',
        };
      case 'on_hold':
      case 'paused':
        return {
          icon: <PauseCircle size={13} />,
          text: label || 'On Hold',
          bg: '#fef2f2',
          color: '#dc2626',
          border: '#fecaca',
        };
      case 'todo':
      default:
        return {
          icon: <Layers size={13} />,
          text: label || 'To Do',
          bg: '#f1f5f9',
          color: '#475569',
          border: '#e2e8f0',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <span
      className={`badge badge-${normalized}`}
      style={{
        backgroundColor: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '0.2rem 0.6rem',
        borderRadius: '9999px',
        fontSize: '0.725rem',
        fontWeight: 600,
        textTransform: 'capitalize',
        whiteSpace: 'nowrap',
      }}
    >
      {config.icon}
      <span>{config.text}</span>
    </span>
  );
};

export default StatusBadge;
