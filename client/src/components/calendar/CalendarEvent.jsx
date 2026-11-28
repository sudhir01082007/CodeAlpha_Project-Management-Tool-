import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Flag,
  Clock,
  FolderKanban,
  User,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import PriorityBadge from '../common/PriorityBadge';
import StatusBadge from '../common/StatusBadge';

export const CalendarEvent = ({
  event,
  viewMode = 'month', // 'month', 'week', 'day', 'agenda'
  onClick,
  onDragStart,
}) => {
  const isMilestone = event.type === 'milestone';
  const isCompleted = event.isCompleted;
  const isOverdue = event.isOverdue;
  const isHighPriority = event.priority === 'high';
  const isUrgent = event.priority === 'urgent';

  const projectColor = event.project?.color || (isMilestone ? '#8b5cf6' : '#6366f1');

  // Month View Compact Pill
  if (viewMode === 'month' || viewMode === 'week') {
    return (
      <div
        className={`calendar-event-pill ${isCompleted ? 'completed' : ''} ${
          isOverdue ? 'overdue' : ''
        } ${isMilestone ? 'milestone' : ''} ${
          isHighPriority ? 'high-priority' : ''
        } ${isUrgent ? 'urgent-priority' : ''}`}
        style={{ borderLeftColor: projectColor }}
        onClick={(e) => {
          e.stopPropagation();
          if (onClick) onClick(event);
        }}
        draggable={!isMilestone}
        onDragStart={(e) => {
          if (!isMilestone && onDragStart) {
            onDragStart(e, event);
          }
        }}
        title={`${isMilestone ? 'Milestone' : 'Task'}: ${event.title} (${
          event.project?.name || 'Project'
        })`}
      >
        {isMilestone ? (
          <Flag size={11} color="#8b5cf6" style={{ flexShrink: 0 }} />
        ) : isCompleted ? (
          <CheckCircle2 size={11} color="#10b981" style={{ flexShrink: 0 }} />
        ) : isOverdue ? (
          <AlertTriangle size={11} color="#ef4444" style={{ flexShrink: 0 }} />
        ) : (
          <span
            className="calendar-event-dot"
            style={{ backgroundColor: projectColor }}
          />
        )}
        <span className="calendar-event-title">{event.title}</span>
      </div>
    );
  }

  // Expanded Card (Day View & Agenda View)
  return (
    <div
      className={`calendar-day-event-card ${isCompleted ? 'completed' : ''} ${
        isOverdue ? 'overdue' : ''
      }`}
      style={{ borderLeftColor: projectColor }}
      onClick={() => onClick && onClick(event)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {isMilestone ? (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              backgroundColor: '#f3e8ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Flag size={16} color="#8b5cf6" />
          </div>
        ) : (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              backgroundColor: isCompleted
                ? '#ecfdf5'
                : isOverdue
                ? '#fee2e2'
                : '#eef2ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isCompleted ? (
              <CheckCircle2 size={16} color="#10b981" />
            ) : isOverdue ? (
              <AlertTriangle size={16} color="#ef4444" />
            ) : (
              <Clock size={16} color="var(--primary)" />
            )}
          </div>
        )}

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              {event.title}
            </span>
            {isMilestone ? (
              <span
                style={{
                  fontSize: '0.7rem',
                  padding: '0.1rem 0.4rem',
                  backgroundColor: '#f3e8ff',
                  color: '#6b21a8',
                  borderRadius: '4px',
                  fontWeight: 600,
                }}
              >
                Milestone
              </span>
            ) : (
              <>
                {event.priority && <PriorityBadge priority={event.priority} />}
                {event.status && <StatusBadge status={event.status} />}
              </>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              marginTop: '0.2rem',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <FolderKanban size={12} /> {event.project?.name || 'Project'}
            </span>
            {event.assignedTo && (
              <span>
                • Assignee: {event.assignedTo.fullName || event.assignedTo.username}
              </span>
            )}
            {isOverdue && (
              <span style={{ color: '#ef4444', fontWeight: 600 }}>
                • Overdue
              </span>
            )}
          </div>
        </div>
      </div>

      <div>
        {event.assignedTo && (
          <Avatar
            name={event.assignedTo.fullName || event.assignedTo.username}
            src={event.assignedTo.profileImage}
            size={28}
          />
        )}
      </div>
    </div>
  );
};

export default CalendarEvent;
