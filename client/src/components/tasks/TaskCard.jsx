import React, { useState } from 'react';
import PriorityBadge from '../common/PriorityBadge';
import Avatar from '../common/Avatar';
import { Calendar, GripVertical } from 'lucide-react';

export const TaskCard = ({ task, onSelectTask, isDraggable = true }) => {
  const [isDragging, setIsDragging] = useState(false);

  // Read assignee from populated MongoDB User reference or object
  const assignee =
    task.assignedTo && typeof task.assignedTo === 'object'
      ? {
          name: task.assignedTo.fullName || task.assignedTo.username || 'Assignee',
          avatar: task.assignedTo.profileImage || '',
        }
      : null;

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : null;

  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    task.status !== 'completed' &&
    task.status !== 'done';

  const tagsList = Array.isArray(task.tags) ? task.tags : [];
  const taskId = task._id || task.id;

  const handleDragStart = (e) => {
    setIsDragging(true);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  return (
    <div
      className={`task-card ${isDragging ? 'dragging' : ''}`}
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onSelectTask && onSelectTask(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onSelectTask) onSelectTask(task);
      }}
    >
      <div className="task-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {isDraggable && (
            <span className="drag-handle" title="Drag to move task between sprint columns">
              <GripVertical size={14} color="var(--text-muted)" />
            </span>
          )}
          <PriorityBadge priority={task.priority || 'medium'} />
        </div>
        {tagsList.length > 0 && (
          <div className="task-tags-row">
            {tagsList.slice(0, 2).map((t, i) => (
              <span key={i} className="task-tag">
                {t}
              </span>
            ))}
            {tagsList.length > 2 && (
              <span className="task-tag" style={{ opacity: 0.7 }}>
                +{tagsList.length - 2}
              </span>
            )}
          </div>
        )}
      </div>

      <h4 className="task-card-title">{task.title}</h4>

      {task.description && (
        <p className="task-card-desc">{task.description}</p>
      )}

      <div className="task-card-footer">
        <div className="task-card-meta">
          {formattedDueDate && (
            <div
              className="task-meta-item"
              style={isOverdue ? { color: '#ef4444', fontWeight: 600 } : {}}
              title={isOverdue ? 'Overdue task' : undefined}
            >
              <Calendar size={13} color={isOverdue ? '#ef4444' : undefined} />
              <span>{formattedDueDate}</span>
            </div>
          )}
        </div>

        {assignee ? (
          <div
            title={`Assigned to ${assignee.name}`}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Avatar src={assignee.avatar} name={assignee.name} size="xs" />
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                maxWidth: '90px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {assignee.name.split(' ')[0]}
            </span>
          </div>
        ) : (
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Unassigned
          </span>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
