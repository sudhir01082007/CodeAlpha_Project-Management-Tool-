import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  GitBranch,
  Filter,
  Plus,
  Flag,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  getCalendarEvents,
  getCalendarTasks,
  getMilestones,
  getProjects,
  updateTaskSchedule,
} from '../services/api';
import { useSocket } from '../context/SocketContext';
import CalendarView from '../components/calendar/CalendarView';
import CalendarFilters from '../components/calendar/CalendarFilters';
import ProjectTimeline from '../components/calendar/ProjectTimeline';
import MilestoneModal from '../components/calendar/MilestoneModal';
import TaskDetailsModal from '../components/tasks/TaskDetailsModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import '../styles/calendar.css';

export const CalendarPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket } = useSocket();
  const { onOpenCreateTask: globalOpenCreateTask } = useOutletContext() || {};

  // View Mode: 'calendar' vs 'timeline'
  const currentTab = searchParams.get('tab') === 'timeline' ? 'timeline' : 'calendar';
  const [calendarViewMode, setCalendarViewMode] = useState('month'); // 'month', 'week', 'day', 'agenda'
  const [currentDate, setCurrentDate] = useState(new Date());

  // Filters State
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Datasets
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [rescheduleMessage, setRescheduleMessage] = useState(null);

  // Modals state
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);

  // Fetch Accessible Projects
  useEffect(() => {
    getProjects()
      .then((res) => {
        if (res && res.projects) {
          setProjects(res.projects);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch Calendar Events, Tasks, and Milestones
  const fetchCalendarData = useCallback(async () => {
    setIsLoading(true);
    try {
      const baseParams = {
        projectId: selectedProjectId || undefined,
        assignedTo: assignedFilter || undefined,
      };

      const [eventsRes, tasksRes, milestonesRes] = await Promise.all([
        getCalendarEvents(baseParams),
        getCalendarTasks(baseParams),
        getMilestones({ projectId: selectedProjectId || undefined }),
      ]);

      if (eventsRes && eventsRes.events) {
        let filteredEvents = eventsRes.events;
        if (typeFilter !== 'all') {
          filteredEvents = filteredEvents.filter((e) => e.type === typeFilter);
        }
        if (statusFilter !== 'all') {
          if (statusFilter === 'completed') {
            filteredEvents = filteredEvents.filter((e) => e.isCompleted);
          } else if (statusFilter === 'overdue') {
            filteredEvents = filteredEvents.filter((e) => e.isOverdue);
          } else if (statusFilter === 'pending') {
            filteredEvents = filteredEvents.filter((e) => !e.isCompleted);
          }
        }
        setEvents(filteredEvents);
      }

      if (tasksRes && tasksRes.tasks) setTasks(tasksRes.tasks);
      if (milestonesRes && milestonesRes.milestones) setMilestones(milestonesRes.milestones);
    } catch (err) {
      console.error('Failed to load calendar datasets:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedProjectId, assignedFilter, typeFilter, statusFilter]);

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  // Real-time socket events for live scheduling sync
  useEffect(() => {
    if (!socket) return;

    const handleTaskUpdated = () => fetchCalendarData();
    const handleMilestoneCreated = () => fetchCalendarData();
    const handleMilestoneUpdated = () => fetchCalendarData();
    const handleMilestoneDeleted = () => fetchCalendarData();

    socket.on('task_updated', handleTaskUpdated);
    socket.on('task_created', handleTaskUpdated);
    socket.on('milestone_created', handleMilestoneCreated);
    socket.on('milestone_updated', handleMilestoneUpdated);
    socket.on('milestone_deleted', handleMilestoneDeleted);

    return () => {
      socket.off('task_updated', handleTaskUpdated);
      socket.off('task_created', handleTaskUpdated);
      socket.off('milestone_created', handleMilestoneCreated);
      socket.off('milestone_updated', handleMilestoneUpdated);
      socket.off('milestone_deleted', handleMilestoneDeleted);
    };
  }, [socket, fetchCalendarData]);

  // Reschedule task drag-and-drop handler
  const handleRescheduleTask = async (taskId, targetDate) => {
    try {
      setRescheduleMessage('Rescheduling task...');
      const targetDateIso = new Date(targetDate).toISOString();
      await updateTaskSchedule(taskId, { dueDate: targetDateIso });
      setRescheduleMessage('Task rescheduled successfully!');
      setTimeout(() => setRescheduleMessage(null), 3000);
      fetchCalendarData();
    } catch (err) {
      console.error('Failed to reschedule task:', err);
      setRescheduleMessage('Failed to reschedule task. You must be an authorized member.');
      setTimeout(() => setRescheduleMessage(null), 4000);
    }
  };

  // Event Selection: task opens TaskDetailsModal, milestone opens MilestoneModal
  const handleSelectEvent = (event) => {
    if (event.type === 'milestone') {
      setSelectedMilestone(event);
      setShowMilestoneModal(true);
    } else {
      setSelectedTask(event);
    }
  };

  const handleTabSwitch = (tabName) => {
    setSearchParams({ tab: tabName });
  };

  return (
    <div className="calendar-page">
      {/* Top Bar with Mode Switcher & Title */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.85rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
            Calendar & Scheduling Hub
          </h1>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
            Plan deliverables, schedule sprint milestones, and monitor roadmap timelines.
          </p>
        </div>

        {/* Tab Switcher: Calendar vs Timeline */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            className={`btn ${currentTab === 'calendar' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleTabSwitch('calendar')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <CalendarIcon size={16} />
            <span>Calendar View</span>
          </button>
          <button
            className={`btn ${currentTab === 'timeline' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleTabSwitch('timeline')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <GitBranch size={16} />
            <span>Timeline / Gantt</span>
          </button>
        </div>
      </div>

      {/* Reschedule Feedback Message Banner */}
      {rescheduleMessage && (
        <div
          style={{
            padding: '0.65rem 1rem',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '6px',
            color: '#166534',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{rescheduleMessage}</span>
          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#166534' }}
            onClick={() => setRescheduleMessage(null)}
          >
            ×
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <CalendarFilters
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
        assignedFilter={assignedFilter}
        onSelectAssigned={setAssignedFilter}
        typeFilter={typeFilter}
        onSelectType={setTypeFilter}
        statusFilter={statusFilter}
        onSelectStatus={setStatusFilter}
        onOpenCreateMilestone={() => {
          setSelectedMilestone(null);
          setShowMilestoneModal(true);
        }}
        onOpenCreateTask={() => {
          if (globalOpenCreateTask) globalOpenCreateTask();
          else setShowCreateTaskModal(true);
        }}
      />

      {/* Main View Area */}
      {isLoading ? (
        <div style={{ padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Loader2 size={32} className="animate-spin" style={{ margin: '0 auto 1rem' }} />
          <p>Loading scheduled events and milestones...</p>
        </div>
      ) : currentTab === 'calendar' ? (
        <CalendarView
          events={events}
          currentDate={currentDate}
          onDateChange={setCurrentDate}
          viewMode={calendarViewMode}
          onViewModeChange={setCalendarViewMode}
          onSelectEvent={handleSelectEvent}
          onRescheduleTask={handleRescheduleTask}
        />
      ) : (
        <ProjectTimeline
          tasks={tasks}
          milestones={milestones}
          onSelectTask={(task) => setSelectedTask(task)}
          onSelectMilestone={(milestone) => {
            setSelectedMilestone(milestone);
            setShowMilestoneModal(true);
          }}
        />
      )}

      {/* Task Details Modal */}
      {selectedTask && (
        <TaskDetailsModal
          task={selectedTask}
          isOpen={Boolean(selectedTask)}
          onClose={() => setSelectedTask(null)}
          onUpdateTask={(updated) => {
            setSelectedTask(null);
            fetchCalendarData();
          }}
          onDeleteTask={() => {
            setSelectedTask(null);
            fetchCalendarData();
          }}
        />
      )}

      {/* Milestone Modal */}
      <MilestoneModal
        isOpen={showMilestoneModal}
        onClose={() => {
          setShowMilestoneModal(false);
          setSelectedMilestone(null);
        }}
        milestone={selectedMilestone}
        projects={projects}
        defaultProjectId={selectedProjectId}
        onSuccess={() => fetchCalendarData()}
      />

      {/* Create Task Modal Fallback */}
      {showCreateTaskModal && (
        <CreateTaskModal
          isOpen={showCreateTaskModal}
          onClose={() => setShowCreateTaskModal(false)}
          defaultProjectId={selectedProjectId || (projects[0]?._id || '')}
          onTaskCreated={() => {
            setShowCreateTaskModal(false);
            fetchCalendarData();
          }}
        />
      )}
    </div>
  );
};

export default CalendarPage;
