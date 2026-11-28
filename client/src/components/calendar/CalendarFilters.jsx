import React from 'react';
import {
  FolderKanban,
  User,
  Filter,
  Plus,
  Flag,
  CheckCircle2,
} from 'lucide-react';

export const CalendarFilters = ({
  projects = [],
  selectedProjectId = '',
  onSelectProject,
  assignedFilter = '',
  onSelectAssigned,
  typeFilter = 'all',
  onSelectType,
  statusFilter = 'all',
  onSelectStatus,
  onOpenCreateMilestone,
  onOpenCreateTask,
}) => {
  return (
    <div className="calendar-filter-bar">
      <div className="calendar-filter-group">
        {/* Project Selector */}
        <select
          className="calendar-select"
          value={selectedProjectId}
          onChange={(e) => onSelectProject(e.target.value)}
          title="Filter events by project"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id || p.id} value={p._id || p.id}>
              {p.name}
            </option>
          ))}
        </select>

        {/* Assigned-To Filter */}
        <select
          className="calendar-select"
          value={assignedFilter}
          onChange={(e) => onSelectAssigned(e.target.value)}
          title="Filter events by assignee"
        >
          <option value="">All Assignees</option>
          <option value="me">Assigned to Me</option>
        </select>

        {/* Type Filter */}
        <select
          className="calendar-select"
          value={typeFilter}
          onChange={(e) => onSelectType(e.target.value)}
          title="Filter by event type"
        >
          <option value="all">All Events</option>
          <option value="task">Tasks Only</option>
          <option value="milestone">Milestones Only</option>
        </select>

        {/* Status Filter */}
        <select
          className="calendar-select"
          value={statusFilter}
          onChange={(e) => onSelectStatus(e.target.value)}
          title="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {onOpenCreateMilestone && (
          <button
            className="btn btn-secondary"
            onClick={onOpenCreateMilestone}
            style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Flag size={14} color="#8b5cf6" />
            <span>Add Milestone</span>
          </button>
        )}
        {onOpenCreateTask && (
          <button
            className="btn btn-primary"
            onClick={onOpenCreateTask}
            style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Plus size={15} />
            <span>Add Task</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default CalendarFilters;
