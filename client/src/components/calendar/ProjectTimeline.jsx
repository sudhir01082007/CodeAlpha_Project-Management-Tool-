import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Calendar as CalendarIcon,
  Flag,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from '../common/PriorityBadge';
import '../../styles/timeline.css';

export const ProjectTimeline = ({
  tasks = [],
  milestones = [],
  onSelectTask,
  onSelectMilestone,
}) => {
  const [zoomLevel, setZoomLevel] = useState('week'); // 'day', 'week', 'month'
  const [timelineStart, setTimelineStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d;
  });

  // Calculate timeline scale days (e.g., 28 days window)
  const daysCount = zoomLevel === 'day' ? 14 : zoomLevel === 'week' ? 28 : 60;

  const timelineDays = [];
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(timelineStart);
    d.setDate(timelineStart.getDate() + i);
    timelineDays.push(d);
  }

  const timelineEnd = timelineDays[timelineDays.length - 1];

  const handlePrev = () => {
    const shift = zoomLevel === 'day' ? 7 : zoomLevel === 'week' ? 14 : 30;
    const nextStart = new Date(timelineStart);
    nextStart.setDate(timelineStart.getDate() - shift);
    setTimelineStart(nextStart);
  };

  const handleNext = () => {
    const shift = zoomLevel === 'day' ? 7 : zoomLevel === 'week' ? 14 : 30;
    const nextStart = new Date(timelineStart);
    nextStart.setDate(timelineStart.getDate() + shift);
    setTimelineStart(nextStart);
  };

  const handleToday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    setTimelineStart(d);
  };

  const now = new Date();
  const isSameDay = (d1, d2) => {
    if (!d1 || !d2) return false;
    const a = new Date(d1);
    const b = new Date(d2);
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  };

  // Helper to calculate bar left and width percentages across the timeline window
  const getGanttPosition = (start, due) => {
    const windowStartMs = timelineStart.getTime();
    const windowEndMs = timelineEnd.getTime();
    const totalWindowMs = windowEndMs - windowStartMs;

    const taskStartMs = start ? new Date(start).getTime() : due ? new Date(due).getTime() - 86400000 : windowStartMs;
    const taskDueMs = due ? new Date(due).getTime() : taskStartMs + 86400000;

    const leftPct = Math.max(0, Math.min(100, ((taskStartMs - windowStartMs) / totalWindowMs) * 100));
    const rightPct = Math.max(0, Math.min(100, ((taskDueMs - windowStartMs) / totalWindowMs) * 100));
    const widthPct = Math.max(3, rightPct - leftPct);

    return { left: `${leftPct}%`, width: `${widthPct}%` };
  };

  return (
    <div className="timeline-container">
      {/* Timeline Toolbar */}
      <div className="timeline-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div className="calendar-nav-controls">
            <button className="calendar-nav-btn" onClick={handlePrev} title="Scroll timeline left">
              <ChevronLeft size={16} />
            </button>
            <button className="calendar-today-btn" onClick={handleToday} title="Center on today">
              Today
            </button>
            <button className="calendar-nav-btn" onClick={handleNext} title="Scroll timeline right">
              <ChevronRight size={16} />
            </button>
          </div>

          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {timelineStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
            {timelineEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="timeline-zoom-controls">
          {['day', 'week', 'month'].map((zoom) => (
            <button
              key={zoom}
              className={`timeline-zoom-btn ${zoomLevel === zoom ? 'active' : ''}`}
              onClick={() => setZoomLevel(zoom)}
            >
              {zoom.charAt(0).toUpperCase() + zoom.slice(1)} Zoom
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Scroll Area */}
      <div className="timeline-scroll-area">
        <div className="timeline-table">
          {/* Header Row */}
          <div className="timeline-header-row">
            <div className="timeline-task-title-col">Task / Deliverable</div>
            <div className="timeline-grid-header">
              {timelineDays.map((d, i) => {
                const isToday = isSameDay(d, now);
                return (
                  <div
                    key={i}
                    className={`timeline-scale-cell ${isToday ? 'today' : ''}`}
                    title={d.toDateString()}
                  >
                    <div>{d.toLocaleDateString('en-US', { weekday: 'narrow' })}</div>
                    <div>{d.getDate()}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Project Milestones Markers Row */}
          {milestones.length > 0 && (
            <div className="timeline-row" style={{ backgroundColor: '#faf5ff' }}>
              <div className="timeline-task-info" style={{ backgroundColor: '#faf5ff' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.8rem', color: '#7c3aed' }}>
                  <Flag size={14} color="#8b5cf6" />
                  <span>Project Milestones ({milestones.length})</span>
                </span>
              </div>
              <div className="timeline-track-area">
                {milestones.map((m) => {
                  const mTime = new Date(m.dueDate).getTime();
                  const totalMs = timelineEnd.getTime() - timelineStart.getTime();
                  const pct = ((mTime - timelineStart.getTime()) / totalMs) * 100;
                  if (pct < 0 || pct > 100) return null;

                  return (
                    <div
                      key={m._id || m.id}
                      className="timeline-milestone-marker"
                      style={{ left: `calc(${pct}% - 9px)`, backgroundColor: m.color || '#8b5cf6' }}
                      onClick={() => onSelectMilestone && onSelectMilestone(m)}
                      title={`Milestone: ${m.title} (Due: ${new Date(m.dueDate).toLocaleDateString()})`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Task Rows */}
          {tasks.length === 0 ? (
            <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No tasks scheduled for the current timeline view.
            </div>
          ) : (
            tasks.map((task) => {
              const isCompleted = task.status === 'done' || task.status === 'completed';
              const isOverdue = task.dueDate && new Date(task.dueDate) < now && !isCompleted;
              const pos = getGanttPosition(task.startDate, task.dueDate);
              const progressPct = isCompleted ? 100 : task.status === 'in-progress' ? 50 : 0;

              return (
                <div key={task._id || task.id} className="timeline-row">
                  <div className="timeline-task-info">
                    <span
                      className="timeline-task-label"
                      onClick={() => onSelectTask && onSelectTask(task)}
                      title={task.title}
                    >
                      {task.title}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {task.priority && <PriorityBadge priority={task.priority} />}
                      {task.assignedTo && (
                        <Avatar
                          name={task.assignedTo.fullName || task.assignedTo.username}
                          src={task.assignedTo.profileImage}
                          size={22}
                        />
                      )}
                    </div>
                  </div>

                  <div className="timeline-track-area">
                    <div
                      className={`timeline-gantt-bar ${isCompleted ? 'completed' : ''} ${
                        isOverdue ? 'overdue' : ''
                      }`}
                      style={{
                        left: pos.left,
                        width: pos.width,
                        backgroundColor: isCompleted
                          ? '#10b981'
                          : isOverdue
                          ? '#ef4444'
                          : task.project?.color || 'var(--primary, #6366f1)',
                      }}
                      onClick={() => onSelectTask && onSelectTask(task)}
                      title={`${task.title} (${progressPct}% completed)`}
                    >
                      <div
                        className="timeline-gantt-bar-fill"
                        style={{ width: `${progressPct}%` }}
                      />
                      <span style={{ position: 'relative', zIndex: 2, paddingLeft: '0.25rem' }}>
                        {task.title}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectTimeline;
