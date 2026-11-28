import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  CheckSquare,
  Search,
  Filter,
  Calendar,
  Check,
  Plus,
  Loader2,
  Clock,
  UserCheck,
  User,
  AlertCircle,
} from 'lucide-react';
import PriorityBadge from '../components/common/PriorityBadge';
import StatusBadge from '../components/common/StatusBadge';
import Avatar from '../components/common/Avatar';
import SearchBar from '../components/common/SearchBar';
import TaskDetailsModal from '../components/tasks/TaskDetailsModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import { useAuth } from '../context/AuthContext';
import '../styles/tasks.css';

export const MyTasksPage = () => {
  const { user } = useAuth();
  const {
    tasks = [],
    projects = [],
    isLoadingTasks,
    onUpdateTaskStatus,
    onUpdateTask,
    onDeleteTask,
    onCreateTask,
  } = useOutletContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'assigned_to_me', 'created_by_me', 'overdue', 'completed'
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showCreateTask, setShowCreateTask] = useState(false);

  const currentUserId = (user?._id || user?.id || '').toString();

  // Aggregate user's tasks
  const myTasks = useMemo(() => {
    return tasks.filter((t) => {
      const aId =
        t.assignedTo && typeof t.assignedTo === 'object'
          ? t.assignedTo._id || t.assignedTo.id
          : t.assignedTo;

      const cId =
        t.createdBy && typeof t.createdBy === 'object'
          ? t.createdBy._id || t.createdBy.id
          : t.createdBy;

      const isAssigned = aId && aId.toString() === currentUserId;
      const isCreator = cId && cId.toString() === currentUserId;

      return isAssigned || isCreator;
    });
  }, [tasks, currentUserId]);

  // Compute category counts
  const counts = useMemo(() => {
    let all = myTasks.length;
    let assigned = 0;
    let created = 0;
    let overdue = 0;
    let completed = 0;

    const now = new Date();

    myTasks.forEach((t) => {
      const aId =
        t.assignedTo && typeof t.assignedTo === 'object'
          ? t.assignedTo._id || t.assignedTo.id
          : t.assignedTo;
      const cId =
        t.createdBy && typeof t.createdBy === 'object'
          ? t.createdBy._id || t.createdBy.id
          : t.createdBy;

      const isAssigned = aId && aId.toString() === currentUserId;
      const isCreator = cId && cId.toString() === currentUserId;
      const isDone = t.status === 'completed' || t.status === 'done';
      const isLate = t.dueDate && new Date(t.dueDate) < now && !isDone;

      if (isAssigned) assigned++;
      if (isCreator) created++;
      if (isLate) overdue++;
      if (isDone) completed++;
    });

    return { all, assigned, created, overdue, completed };
  }, [myTasks, currentUserId]);

  const filterTabs = [
    { id: 'all', label: 'All Tasks', count: counts.all },
    { id: 'assigned_to_me', label: 'Assigned to Me', count: counts.assigned },
    { id: 'created_by_me', label: 'Created by Me', count: counts.created },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  // Filtered deliverables
  const filteredTasks = useMemo(() => {
    const now = new Date();
    return myTasks.filter((t) => {
      const aId =
        t.assignedTo && typeof t.assignedTo === 'object'
          ? t.assignedTo._id || t.assignedTo.id
          : t.assignedTo;
      const cId =
        t.createdBy && typeof t.createdBy === 'object'
          ? t.createdBy._id || t.createdBy.id
          : t.createdBy;

      const isAssigned = aId && aId.toString() === currentUserId;
      const isCreator = cId && cId.toString() === currentUserId;
      const isDone = t.status === 'completed' || t.status === 'done';
      const isLate = t.dueDate && new Date(t.dueDate) < now && !isDone;

      // Tab Category filter
      if (activeTab === 'assigned_to_me' && !isAssigned) return false;
      if (activeTab === 'created_by_me' && !isCreator) return false;
      if (activeTab === 'overdue' && !isLate) return false;
      if (activeTab === 'completed' && !isDone) return false;

      // Priority filter
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) {
        return false;
      }

      // Search by title or description
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (t.title || '').toLowerCase().includes(q);
        const descMatch = (t.description || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch) return false;
      }

      return true;
    });
  }, [myTasks, activeTab, priorityFilter, searchQuery, currentUserId]);

  const getProjectTitle = (task) => {
    if (task.project && typeof task.project === 'object') {
      return task.project.name || task.project.title || 'General';
    }
    const projId = task.project || task.projectId;
    const proj = projects.find(
      (p) => (p._id || p.id).toString() === (projId || '').toString()
    );
    return proj ? proj.name || proj.title : 'General';
  };

  // Find assignable project members for selected task
  const selectedTaskMembers = useMemo(() => {
    if (!selectedTask) return [];
    const projId =
      selectedTask.project && typeof selectedTask.project === 'object'
        ? selectedTask.project._id || selectedTask.project.id
        : selectedTask.project || selectedTask.projectId;

    const matchedProject = projects.find(
      (p) => (p._id || p.id).toString() === (projId || '').toString()
    );

    if (!matchedProject) return [];
    const membersMap = new Map();

    if (matchedProject.owner) {
      const o = matchedProject.owner;
      const oId = typeof o === 'object' ? o._id || o.id : o;
      const oName = typeof o === 'object' ? o.fullName || o.username : 'Owner';
      if (oId) {
        membersMap.set(oId.toString(), {
          id: oId.toString(),
          name: `${oName} (Owner)`,
        });
      }
    }

    if (Array.isArray(matchedProject.members)) {
      matchedProject.members.forEach((m) => {
        const mId = typeof m === 'object' ? m._id || m.id : m;
        const mName = typeof m === 'object' ? m.fullName || m.username : 'Member';
        if (mId && !membersMap.has(mId.toString())) {
          membersMap.set(mId.toString(), { id: mId.toString(), name: mName });
        }
      });
    }

    return Array.from(membersMap.values());
  }, [selectedTask, projects]);

  const toggleTaskCompleted = (e, task) => {
    e.stopPropagation();
    const taskId = task._id || task.id;
    const isDone = task.status === 'completed' || task.status === 'done';
    const newStatus = isDone ? 'todo' : 'completed';
    if (onUpdateTaskStatus) {
      onUpdateTaskStatus(taskId, newStatus);
    }
  };

  return (
    <div className="tasks-page">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">
            Manage your personal deliverables, due dates, and sprint priorities in MongoDB
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowCreateTask(true)}
        >
          <Plus size={16} />
          <span>Add Task</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="toolbar-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Tabs: All Tasks, Assigned to Me, Created by Me, Overdue, Completed */}
          <div className="filter-tabs">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                className={`filter-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    marginLeft: '0.35rem',
                    padding: '1px 6px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    borderRadius: '10px',
                    backgroundColor: activeTab === tab.id ? 'var(--primary)' : 'var(--bg-subtle)',
                    color: activeTab === tab.id ? '#ffffff' : 'var(--text-muted)',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Priority filter */}
          <select
            className="form-select"
            style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', width: 'auto' }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Search */}
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search deliverables..."
        />
      </div>

      {/* Tasks Table Card */}
      <div className="tasks-table-card">
        {isLoadingTasks ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4rem 2rem',
              gap: '0.5rem',
              color: 'var(--text-muted)',
            }}
          >
            <Loader2 className="spinning" size={28} color="var(--primary)" />
            <span>Loading tasks from database...</span>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
            <CheckSquare
              size={40}
              color="#94a3b8"
              style={{ margin: '0 auto 1rem' }}
            />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              No tasks found
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0 auto 1.25rem', maxWidth: '400px' }}>
              {searchQuery
                ? `No tasks match your search "${searchQuery}".`
                : "You don't have any tasks in this view. Click 'Add Task' to assign yourself a sprint deliverable."}
            </p>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setActiveTab('all');
                setPriorityFilter('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <table className="tasks-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>Done</th>
                <th>Task Title</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => {
                const isDone = task.status === 'completed' || task.status === 'done';
                const isLate =
                  task.dueDate &&
                  new Date(task.dueDate) < new Date() &&
                  !isDone;

                const formattedDate = task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Flexible';

                const assignee =
                  task.assignedTo && typeof task.assignedTo === 'object'
                    ? {
                        name:
                          task.assignedTo.fullName ||
                          task.assignedTo.username ||
                          'Assignee',
                        avatar: task.assignedTo.profileImage || '',
                      }
                    : null;

                return (
                  <tr
                    key={task._id || task.id}
                    onClick={() => setSelectedTask(task)}
                    title="Click to view details and reassign"
                  >
                    <td>
                      <div
                        className={`task-checkbox-mock ${isDone ? 'checked' : ''}`}
                        onClick={(e) => toggleTaskCompleted(e, task)}
                        title={isDone ? 'Mark as incomplete' : 'Mark as done'}
                      >
                        {isDone && <Check size={12} />}
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontWeight: 600,
                          color: isDone ? 'var(--text-muted)' : 'var(--text-main)',
                          textDecoration: isDone ? 'line-through' : 'none',
                        }}
                      >
                        {task.title}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {getProjectTitle(task)}
                      </span>
                    </td>
                    <td>
                      {assignee ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          <Avatar src={assignee.avatar} name={assignee.name} size="xs" />
                          <span
                            style={{
                              fontSize: '0.8rem',
                              color: 'var(--text-main)',
                              fontWeight: 500,
                            }}
                          >
                            {assignee.name}
                          </span>
                        </div>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                            fontStyle: 'italic',
                          }}
                        >
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td>
                      <PriorityBadge priority={task.priority || 'medium'} />
                    </td>
                    <td>
                      <StatusBadge status={task.status || 'todo'} />
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.8rem',
                          color: isLate ? '#ef4444' : 'var(--text-muted)',
                          fontWeight: isLate ? 600 : 'normal',
                        }}
                        title={isLate ? 'Overdue deliverable!' : undefined}
                      >
                        <Calendar size={13} color={isLate ? '#ef4444' : undefined} />
                        <span>{formattedDate}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Task Details Modal */}
      <TaskDetailsModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onUpdateStatus={onUpdateTaskStatus}
        onUpdateTask={onUpdateTask}
        onDeleteTask={onDeleteTask}
        projectMembers={selectedTaskMembers}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        onCreateTask={onCreateTask}
        projects={projects}
      />
    </div>
  );
};

export default MyTasksPage;
