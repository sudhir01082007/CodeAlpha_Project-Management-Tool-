import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useOutletContext, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Users,
  Calendar,
  CheckSquare,
  Sparkles,
  FolderKanban,
  UserPlus,
  Edit2,
  Trash2,
  Shield,
  AlertTriangle,
  Loader2,
  UserCheck,
  X,
  Mail,
  Search,
  Filter,
  History,
  FolderUp,
} from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import PriorityBadge from '../components/common/PriorityBadge';
import Avatar from '../components/common/Avatar';
import Modal from '../components/common/Modal';
import TaskCard from '../components/tasks/TaskCard';
import TaskDetailsModal from '../components/tasks/TaskDetailsModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import EditProjectModal from '../components/projects/EditProjectModal';
import InviteProjectMemberModal from '../components/projects/InviteProjectMemberModal';
import ProjectActivity from '../components/activity/ProjectActivity';
import ProjectFiles from '../components/files/ProjectFiles';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  getProjectById,
  updateProject as apiUpdateProject,
  deleteProject as apiDeleteProject,
  removeProjectMember as apiRemoveProjectMember,
  getProjectTasks,
  createTask as apiCreateTask,
  updateTask as apiUpdateTask,
  deleteTask as apiDeleteTask,
} from '../services/api';
import '../styles/projects.css';
import '../styles/tasks.css';

export const ProjectDetailsPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();
  const {
    onDeleteProject: notifyProjectDeleted,
    onUpdateProject: notifyProjectUpdated,
  } = useOutletContext();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Live project tasks from MongoDB
  const [projectTasks, setProjectTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);

  // Modals state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Member removal confirmation
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);

  // View mode tab state (Kanban Board vs. Activity Timeline)
  const [activeViewTab, setActiveViewTab] = useState('kanban');

  // Kanban task modal state
  const [selectedTask, setSelectedTask] = useState(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [columnCreateStatus, setColumnCreateStatus] = useState('todo');

  // Interactive Drag & Drop state
  const [dragOverCol, setDragOverCol] = useState(null);

  // Kanban filters state
  const [kanbanSearchQuery, setKanbanSearchQuery] = useState('');
  const [kanbanPriorityFilter, setKanbanPriorityFilter] = useState('all');
  const [kanbanAssigneeFilter, setKanbanAssigneeFilter] = useState('all');

  // Fetch project details from backend API
  const fetchProjectDetails = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await getProjectById(id);
      if (res && res.project) {
        setProject(res.project);
      } else {
        setError('Project not found');
      }
    } catch (err) {
      console.error('Failed to load project details:', err);
      if (err.response?.status === 403) {
        setError('Not authorized to access this project. Only project members and the project owner can view details.');
      } else if (err.response?.status === 404) {
        setError('Project not found or invalid project ID.');
      } else {
        setError(err.response?.data?.message || 'Error fetching project details.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  // Fetch project tasks from backend API
  const fetchTasks = useCallback(async () => {
    try {
      setIsLoadingTasks(true);
      const res = await getProjectTasks(id);
      if (res && res.success) {
        setProjectTasks(res.tasks || []);
      }
    } catch (err) {
      console.error('Failed to load project tasks:', err);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProjectDetails();
    fetchTasks();
  }, [fetchProjectDetails, fetchTasks]);

  // Phase 14: Sync view tab and selected task from search navigation parameters
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['kanban', 'files', 'activity'].includes(tabParam)) {
      setActiveViewTab(tabParam);
    }
    const taskIdParam = searchParams.get('taskId');
    if (taskIdParam && projectTasks.length > 0) {
      const match = projectTasks.find(
        (t) => (t._id || t.id).toString() === taskIdParam.toString()
      );
      if (match) {
        setSelectedTask(match);
      }
    }
  }, [searchParams, projectTasks]);

  // Phase 11: Real-time project room subscription
  useEffect(() => {
    if (!id) return;
    joinProject(id);
    return () => {
      leaveProject(id);
    };
  }, [id, joinProject, leaveProject]);

  // Phase 11: Real-time project events listener
  useEffect(() => {
    if (!socket || !id) return;

    const handleTaskCreated = (newTask) => {
      if (!newTask) return;
      const taskProjId = (newTask.project?._id || newTask.project || '').toString();
      if (taskProjId === id.toString()) {
        setProjectTasks((prev) => {
          const taskId = (newTask._id || newTask.id).toString();
          if (prev.some((t) => (t._id || t.id).toString() === taskId)) return prev;
          return [newTask, ...prev];
        });
      }
    };

    const handleTaskUpdated = (updatedTask) => {
      if (!updatedTask) return;
      const taskId = (updatedTask._id || updatedTask.id).toString();
      setProjectTasks((prev) =>
        prev.map((t) => ((t._id || t.id).toString() === taskId ? updatedTask : t))
      );
      setSelectedTask((prevSelected) => {
        if (prevSelected && (prevSelected._id || prevSelected.id).toString() === taskId) {
          return updatedTask;
        }
        return prevSelected;
      });
    };

    const handleTaskDeleted = ({ taskId }) => {
      if (taskId) {
        setProjectTasks((prev) =>
          prev.filter((t) => (t._id || t.id).toString() !== taskId.toString())
        );
        setSelectedTask((prevSelected) => {
          if (prevSelected && (prevSelected._id || prevSelected.id).toString() === taskId.toString()) {
            return null;
          }
          return prevSelected;
        });
      }
    };

    const handleMemberChange = () => {
      fetchProjectDetails();
    };

    socket.on('task_created', handleTaskCreated);
    socket.on('task_updated', handleTaskUpdated);
    socket.on('task_assigned', handleTaskUpdated);
    socket.on('task_completed', handleTaskUpdated);
    socket.on('task_deleted', handleTaskDeleted);
    socket.on('member_added', handleMemberChange);
    socket.on('member_removed', handleMemberChange);

    return () => {
      socket.off('task_created', handleTaskCreated);
      socket.off('task_updated', handleTaskUpdated);
      socket.off('task_assigned', handleTaskUpdated);
      socket.off('task_completed', handleTaskUpdated);
      socket.off('task_deleted', handleTaskDeleted);
      socket.off('member_added', handleMemberChange);
      socket.off('member_removed', handleMemberChange);
    };
  }, [socket, id, fetchProjectDetails]);

  // Determine ownership
  const currentUserId = user?._id || user?.id;
  const isOwner = Boolean(
    project &&
      project.owner &&
      (project.owner._id
        ? project.owner._id.toString() === (currentUserId || '').toString()
        : project.owner.toString() === (currentUserId || '').toString())
  );

  // Task Operations
  const handleCreateTask = async (taskPayload) => {
    try {
      const res = await apiCreateTask(taskPayload);
      if (res && res.success && res.task) {
        setProjectTasks((prev) => [res.task, ...prev]);
        return { success: true, task: res.task };
      }
      return { success: false, message: 'Failed to create task' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to create task',
      };
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    setProjectTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id) === taskId ? { ...t, status: newStatus } : t
      )
    );
    try {
      await apiUpdateTask(taskId, { status: newStatus });
    } catch (err) {
      console.error('Failed to update status in MongoDB:', err);
      fetchTasks();
    }
  };

  // Drag-and-Drop Column Drop Handlers
  const handleDragOverColumn = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
  };

  const handleDragLeaveColumn = (e, colId) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    if (dragOverCol === colId) {
      setDragOverCol(null);
    }
  };

  const handleDropTask = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    const taskToMove = projectTasks.find(
      (t) => (t._id || t.id).toString() === taskId.toString()
    );
    if (!taskToMove) return;

    const currentCanonicalStatus =
      taskToMove.status === 'in-progress'
        ? 'in_progress'
        : taskToMove.status === 'review'
        ? 'in_review'
        : taskToMove.status === 'done'
        ? 'completed'
        : taskToMove.status;

    if (currentCanonicalStatus === targetStatus) return;

    // Optimistically update board state
    const previousTasks = [...projectTasks];
    setProjectTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id).toString() === taskId.toString()
          ? { ...t, status: targetStatus }
          : t
      )
    );

    try {
      const res = await apiUpdateTask(taskId, { status: targetStatus });
      if (res && res.success && res.task) {
        setProjectTasks((prev) =>
          prev.map((t) =>
            (t._id || t.id).toString() === taskId.toString() ? res.task : t
          )
        );
      }
    } catch (err) {
      console.error('Failed to move task across columns:', err);
      // Revert optimistic update
      setProjectTasks(previousTasks);
      alert(err.response?.data?.message || 'Failed to update task status in database.');
    }
  };

  const handleUpdateTask = async (taskId, updateData) => {
    try {
      const res = await apiUpdateTask(taskId, updateData);
      if (res && res.success && res.task) {
        setProjectTasks((prev) =>
          prev.map((t) => ((t._id || t.id) === taskId ? res.task : t))
        );
        setSelectedTask(res.task);
        return { success: true };
      }
      return { success: false, message: 'Failed to update task' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update task',
      };
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await apiDeleteTask(taskId);
      if (res && res.success) {
        setProjectTasks((prev) => prev.filter((t) => (t._id || t.id) !== taskId));
        return { success: true };
      }
      return { success: false, message: 'Failed to delete task' };
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete task');
      return { success: false };
    }
  };

  // Handle Edit Project
  const handleUpdateProjectSubmit = async (payload) => {
    try {
      const res = await apiUpdateProject(project._id || project.id, payload);
      if (res && res.success) {
        setProject(res.project);
        if (notifyProjectUpdated) {
          notifyProjectUpdated(res.project);
        }
        return { success: true };
      }
      return { success: false, message: 'Server did not confirm update' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update project',
      };
    }
  };

  // Handle Delete Project
  const handleDeleteProjectConfirm = async () => {
    try {
      setIsDeleting(true);
      await apiDeleteProject(project._id || project.id);
      if (notifyProjectDeleted) {
        notifyProjectDeleted(project._id || project.id);
      }
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      navigate('/projects');
    } catch (err) {
      setIsDeleting(false);
      alert(err.response?.data?.message || 'Failed to delete project');
    }
  };

  // Handle Remove Member
  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      setIsRemovingMember(true);
      const res = await apiRemoveProjectMember(
        project._id || project.id,
        memberToRemove._id || memberToRemove.id
      );
      if (res && res.success) {
        setProject(res.project);
        if (notifyProjectUpdated) {
          notifyProjectUpdated(res.project);
        }
      }
      setMemberToRemove(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    } finally {
      setIsRemovingMember(false);
    }
  };

  // Kanban Columns configuration
  const columns = [
    {
      id: 'todo',
      title: 'To Do',
      color: '#64748b',
      matcher: (t) => t.status === 'todo',
    },
    {
      id: 'in_progress',
      title: 'In Progress',
      color: '#4f46e5',
      matcher: (t) => t.status === 'in_progress' || t.status === 'in-progress',
    },
    {
      id: 'in_review',
      title: 'In Review',
      color: '#f59e0b',
      matcher: (t) => t.status === 'in_review' || t.status === 'review',
    },
    {
      id: 'completed',
      title: 'Done',
      color: '#10b981',
      matcher: (t) => t.status === 'completed' || t.status === 'done',
    },
  ];

  const openCreateForColumn = (colId) => {
    setColumnCreateStatus(colId);
    setShowCreateTask(true);
  };

  // Safe members array
  const rawMembers = Array.isArray(project?.members) ? project.members : [];
  const projectMembers = rawMembers.map((m) => {
    if (typeof m === 'object' && m !== null) {
      return {
        _id: m._id || m.id,
        id: m._id || m.id,
        name: m.fullName || m.username || 'Team Member',
        username: m.username,
        role: m.role || 'Member',
        avatar: m.profileImage || m.avatar || '',
      };
    }
    return {
      _id: m,
      id: m,
      name: 'Team Member',
      username: '',
      role: 'Member',
      avatar: '',
    };
  });

  const completedCount = projectTasks.filter(
    (t) => t.status === 'completed' || t.status === 'done'
  ).length;

  // Filtered Kanban tasks for board view
  const filteredKanbanTasks = useMemo(() => {
    return projectTasks.filter((task) => {
      // Search
      if (kanbanSearchQuery.trim()) {
        const q = kanbanSearchQuery.toLowerCase();
        const titleMatch = (task.title || '').toLowerCase().includes(q);
        const descMatch = (task.description || '').toLowerCase().includes(q);
        const tagMatch =
          Array.isArray(task.tags) &&
          task.tags.some((t) => t.toLowerCase().includes(q));
        if (!titleMatch && !descMatch && !tagMatch) return false;
      }

      // Priority
      if (kanbanPriorityFilter !== 'all') {
        if (task.priority !== kanbanPriorityFilter) return false;
      }

      // Assignee
      if (kanbanAssigneeFilter !== 'all') {
        if (kanbanAssigneeFilter === 'unassigned') {
          if (task.assignedTo) return false;
        } else {
          const aId =
            task.assignedTo && typeof task.assignedTo === 'object'
              ? task.assignedTo._id || task.assignedTo.id
              : task.assignedTo;
          if (!aId || aId.toString() !== kanbanAssigneeFilter.toString()) {
            return false;
          }
        }
      }

      return true;
    });
  }, [projectTasks, kanbanSearchQuery, kanbanPriorityFilter, kanbanAssigneeFilter]);

  // Loading state
  if (isLoading) {
    return (
      <div
        className="projects-page"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px',
          gap: '1rem',
        }}
      >
        <Loader2 className="spinning" size={38} color="var(--primary)" />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem' }}>
          Loading project workspace...
        </p>
      </div>
    );
  }

  // Error / Access Denied state
  if (error || !project) {
    return (
      <div className="projects-page">
        <div style={{ marginBottom: '1.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>
            <ArrowLeft size={14} />
            <span>Back to Projects</span>
          </button>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '4rem 2rem',
            textAlign: 'center',
            maxWidth: '600px',
            margin: '2rem auto',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#fef2f2',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
            }}
          >
            <AlertTriangle size={28} />
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.65rem' }}>
            Access Restricted
          </h2>
          <p
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              marginBottom: '1.75rem',
            }}
          >
            {error || 'The requested project could not be found or you do not have permission to view it.'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/projects')}>
            View Accessible Projects
          </button>
        </div>
      </div>
    );
  }

  const projectTitle = project.name || project.title || 'Untitled Project';
  const ownerName = project.owner?.fullName || project.owner?.username || 'Team Lead';
  const ownerId = project.owner?._id || project.owner?.id || project.owner;

  return (
    <div className="projects-page">
      {/* Back button & Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/projects')}
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          >
            <ArrowLeft size={14} />
            <span>All Projects</span>
          </button>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/</span>
          <span
            style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            {project.category || 'General'}
          </span>
        </div>

        {/* Access Badge */}
        {isOwner ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.3rem 0.65rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: '#eef2ff',
              color: '#4f46e5',
            }}
          >
            <Shield size={12} />
            <span>Project Owner (Full Control)</span>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.3rem 0.65rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: '#f1f5f9',
              color: '#475569',
            }}
          >
            <UserCheck size={12} />
            <span>Collaborator Access</span>
          </div>
        )}
      </div>

      {/* Project Overview Card */}
      <div className="dashboard-card" style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '0.4rem',
                flexWrap: 'wrap',
              }}
            >
              <span className="project-category-tag">{project.category}</span>
              <StatusBadge status={project.status || 'planning'} />
              {project.priority && <PriorityBadge priority={project.priority} />}
            </div>
            <h1 className="page-title" style={{ fontSize: '1.65rem' }}>
              {projectTitle}
            </h1>
            <div
              style={{
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                marginTop: '0.2rem',
              }}
            >
              Managed by <strong style={{ color: 'var(--text-secondary)' }}>{ownerName}</strong>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {isOwner && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(true)}
                  title="Edit project details"
                >
                  <Edit2 size={14} />
                  <span>Edit Project</span>
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowInviteModal(true)}
                  title="Invite registered team member"
                >
                  <UserPlus size={14} />
                  <span>Invite Member</span>
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowDeleteConfirm(true)}
                  style={{ color: '#ef4444', borderColor: '#fca5a5' }}
                  title="Delete project"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </>
            )}

            <button
              className="btn btn-primary"
              onClick={() => openCreateForColumn('todo')}
            >
              <Plus size={16} />
              <span>Add Task</span>
            </button>
          </div>
        </div>

        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
            maxWidth: '850px',
            marginBottom: '1.5rem',
          }}
        >
          {project.description || 'No detailed description provided.'}
        </p>

        {/* Project Meta Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', fontSize: '0.85rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: 'var(--text-muted)',
              }}
            >
              <Calendar size={15} color="var(--primary)" />
              <span>
                Due:{' '}
                {project.dueDate
                  ? new Date(project.dueDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Flexible'}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: 'var(--text-muted)',
              }}
            >
              <CheckSquare size={15} color="#10b981" />
              <span>
                {completedCount}/{projectTasks.length} Completed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Project Team & Collaborators Section */}
      <div className="dashboard-card" style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Users size={18} color="var(--primary)" />
              <span>Project Team & Collaborators ({projectMembers.length})</span>
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
              Active developers and stakeholders with workspace access
            </p>
          </div>

          {isOwner && (
            <button
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
              onClick={() => setShowInviteModal(true)}
            >
              <UserPlus size={14} />
              <span>Invite New Member</span>
            </button>
          )}
        </div>

        {/* Member Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '0.85rem',
          }}
        >
          {projectMembers.map((m) => {
            const isMemberOwner =
              ownerId &&
              (m._id ? m._id.toString() === ownerId.toString() : m.id === ownerId.toString());

            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem 1rem',
                  backgroundColor: 'var(--bg-main)',
                  border: isMemberOwner ? '1px solid #c7d2fe' : '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Avatar src={m.avatar} name={m.name} size="md" />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.875rem',
                          color: 'var(--text-main)',
                        }}
                      >
                        {m.name}
                      </span>
                      {isMemberOwner ? (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#eef2ff',
                            color: '#4f46e5',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Shield size={10} />
                          <span>Owner</span>
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontWeight: 600,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#f1f5f9',
                            color: '#64748b',
                          }}
                        >
                          Member
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      @{m.username || 'user'} • {m.role || 'Contributor'}
                    </div>
                  </div>
                </div>

                {isOwner && !isMemberOwner && (
                  <button
                    className="btn btn-secondary"
                    style={{
                      padding: '0.3rem 0.55rem',
                      fontSize: '0.75rem',
                      color: '#ef4444',
                      borderColor: '#fca5a5',
                    }}
                    onClick={() => setMemberToRemove(m)}
                    title={`Remove ${m.name} from project`}
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* View Mode Navigation: Kanban Board vs. Activity Timeline */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.65rem',
        }}
      >
        <button
          className={`btn ${activeViewTab === 'kanban' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveViewTab('kanban')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 1rem', fontSize: '0.85rem' }}
        >
          <FolderKanban size={16} />
          <span>Sprint Kanban Board</span>
        </button>
        <button
          className={`btn ${activeViewTab === 'files' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveViewTab('files')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 1rem', fontSize: '0.85rem' }}
        >
          <FolderUp size={16} />
          <span>Files & Documents</span>
        </button>
        <button
          className={`btn ${activeViewTab === 'activity' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveViewTab('activity')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 1rem', fontSize: '0.85rem' }}
        >
          <History size={16} />
          <span>Activity Log & Audit Trail</span>
        </button>
      </div>

      {activeViewTab === 'files' ? (
        <ProjectFiles projectId={id} isOwner={isOwner} />
      ) : activeViewTab === 'activity' ? (
        <ProjectActivity projectId={id} />
      ) : (
        /* Kanban Board Layout */
        <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <h2
            style={{
              fontSize: '1.1rem',
              fontWeight: 700,
              color: 'var(--text-main)',
            }}
          >
            Sprint Workflow Board
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Organize and track tasks across development phases in MongoDB
          </span>
        </div>

        {/* Kanban Filtering Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>
              <Filter size={14} />
              <span>Filter:</span>
            </div>

            {/* Assignee Filter */}
            <select
              className="form-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', width: 'auto' }}
              value={kanbanAssigneeFilter}
              onChange={(e) => setKanbanAssigneeFilter(e.target.value)}
            >
              <option value="all">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {projectMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.username ? `(@${m.username})` : ''}
                </option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              className="form-select"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', width: 'auto' }}
              value={kanbanPriorityFilter}
              onChange={(e) => setKanbanPriorityFilter(e.target.value)}
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            {(kanbanAssigneeFilter !== 'all' || kanbanPriorityFilter !== 'all' || kanbanSearchQuery) && (
              <button
                className="btn btn-secondary"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                onClick={() => {
                  setKanbanAssigneeFilter('all');
                  setKanbanPriorityFilter('all');
                  setKanbanSearchQuery('');
                }}
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Search Sprint Tasks */}
          <div style={{ position: 'relative', width: '220px' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '9px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ padding: '0.35rem 0.65rem 0.35rem 1.85rem', fontSize: '0.8rem' }}
              placeholder="Search sprint tasks..."
              value={kanbanSearchQuery}
              onChange={(e) => setKanbanSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {isLoadingTasks ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '3rem',
              gap: '0.5rem',
              color: 'var(--text-muted)',
            }}
          >
            <Loader2 className="spinning" size={24} color="var(--primary)" />
            <span>Loading sprint tasks...</span>
          </div>
        ) : (
          <div className="kanban-board-container">
            {columns.map((col) => {
              const colTasks = filteredKanbanTasks.filter(col.matcher);
              const isOver = dragOverCol === col.id;
              return (
                <div
                  key={col.id}
                  className={`kanban-column ${isOver ? 'drag-over' : ''}`}
                  onDragOver={(e) => handleDragOverColumn(e, col.id)}
                  onDragLeave={(e) => handleDragLeaveColumn(e, col.id)}
                  onDrop={(e) => handleDropTask(e, col.id)}
                >
                  <div className="kanban-column-header">
                    <div className="column-title-group">
                      <span
                        className="column-dot"
                        style={{ backgroundColor: col.color }}
                      />
                      <span className="column-title">{col.title}</span>
                    </div>
                    <span className="column-count-badge">{colTasks.length}</span>
                  </div>

                  <div className="column-cards-list">
                    {colTasks.length === 0 ? (
                      <div
                        style={{
                          padding: '2rem 1rem',
                          textAlign: 'center',
                          color: 'var(--text-muted)',
                          fontSize: '0.8rem',
                          border: isOver ? '1px dashed var(--primary)' : '1px dashed transparent',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        {isOver ? 'Drop card here' : `No tasks in ${col.title}`}
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <TaskCard
                          key={task.id || task._id}
                          task={task}
                          isDraggable={true}
                          onSelectTask={(t) => setSelectedTask(t)}
                        />
                      ))
                    )}
                  </div>

                  <button
                    className="add-card-btn"
                    onClick={() => openCreateForColumn(col.id)}
                  >
                    <Plus size={14} />
                    <span>Add Task</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Task Details Modal */}
      <TaskDetailsModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onUpdateStatus={handleUpdateTaskStatus}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        projectMembers={projectMembers}
      />

      {/* Scoped Create Task Modal */}
      <CreateTaskModal
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        onCreateTask={handleCreateTask}
        projects={[project]}
        defaultProjectId={project._id || project.id}
        defaultStatus={columnCreateStatus}
      />

      {/* Edit Project Modal */}
      {isOwner && (
        <EditProjectModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          project={project}
          onUpdateProject={handleUpdateProjectSubmit}
        />
      )}

      {/* Invite Member Modal */}
      {isOwner && (
        <InviteProjectMemberModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          project={project}
          onInvitationSent={() => {}}
        />
      )}

      {/* Delete Project Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => !isDeleting && setShowDeleteConfirm(false)}
        title="Delete Project"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleDeleteProjectConfirm}
              disabled={isDeleting}
              style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}
            >
              {isDeleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <div
            style={{
              padding: '0.65rem',
              backgroundColor: '#fee2e2',
              borderRadius: '50%',
              color: '#ef4444',
            }}
          >
            <AlertTriangle size={24} />
          </div>
          <div>
            <p
              style={{
                fontSize: '0.95rem',
                fontWeight: 600,
                color: 'var(--text-main)',
                marginBottom: '0.5rem',
              }}
            >
              Are you sure you want to delete "{projectTitle}"?
            </p>
            <p
              style={{
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              This action cannot be undone. All project metadata will be permanently deleted from the database.
            </p>
          </div>
        </div>
      </Modal>

      {/* Remove Member Confirmation Modal */}
      <Modal
        isOpen={Boolean(memberToRemove)}
        onClose={() => !isRemovingMember && setMemberToRemove(null)}
        title="Remove Member from Project"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setMemberToRemove(null)}
              disabled={isRemovingMember}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleRemoveMember}
              disabled={isRemovingMember}
              style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}
            >
              {isRemovingMember ? 'Removing...' : 'Remove Member'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
          Are you sure you want to remove <strong>{memberToRemove?.name}</strong> from this project?
          They will immediately lose access to this project.
        </p>
      </Modal>
    </div>
  );
};

export default ProjectDetailsPage;
