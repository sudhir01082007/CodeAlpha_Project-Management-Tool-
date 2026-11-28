import React, { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import CreateProjectModal from '../projects/CreateProjectModal';
import CreateTaskModal from '../tasks/CreateTaskModal';
import { useAuth } from '../../context/AuthContext';
import {
  getProjects,
  createProject,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../../services/api';
import '../../styles/layout.css';
import '../../styles/modal.css';

export const MainLayout = () => {
  const { isAuthenticated } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Live projects state from backend
  const [projects, setProjects] = useState([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [projectError, setProjectError] = useState(null);

  // Live tasks state from backend
  const [tasks, setTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);

  // Global modals
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);

  // Fetch real projects from backend
  const fetchProjects = useCallback(async () => {
    if (!isAuthenticated) {
      setProjects([]);
      setIsLoadingProjects(false);
      return;
    }
    try {
      setIsLoadingProjects(true);
      setProjectError(null);
      const data = await getProjects();
      if (data && data.success) {
        setProjects(data.projects || []);
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
      setProjectError(err.response?.data?.message || 'Failed to load projects');
      setProjects([]);
    } finally {
      setIsLoadingProjects(false);
    }
  }, [isAuthenticated]);

  // Fetch real tasks from backend
  const fetchTasks = useCallback(async () => {
    if (!isAuthenticated) {
      setTasks([]);
      setIsLoadingTasks(false);
      return;
    }
    try {
      setIsLoadingTasks(true);
      const data = await getTasks();
      if (data && data.success) {
        setTasks(data.tasks || []);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Failed to load tasks:', err);
      setTasks([]);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchProjects();
    fetchTasks();
  }, [fetchProjects, fetchTasks]);

  const handleCreateProject = async (projectData) => {
    try {
      const result = await createProject(projectData);
      if (result && result.success && result.project) {
        setProjects((prev) => [result.project, ...prev]);
        return { success: true, project: result.project };
      }
      return { success: false, message: 'Invalid response from server' };
    } catch (err) {
      console.error('Failed to create project:', err);
      const message = err.response?.data?.message || 'Failed to create project';
      return { success: false, message };
    }
  };

  const handleDeleteProject = (deletedId) => {
    setProjects((prev) => prev.filter((p) => (p._id || p.id) !== deletedId));
    // Also remove tasks of deleted project from local state
    setTasks((prev) =>
      prev.filter((t) => {
        const pId = typeof t.project === 'object' && t.project !== null ? (t.project._id || t.project.id) : (t.project || t.projectId);
        return pId !== deletedId;
      })
    );
  };

  const handleUpdateProject = (updatedProject) => {
    setProjects((prev) =>
      prev.map((p) =>
        (p._id || p.id) === (updatedProject._id || updatedProject.id)
          ? updatedProject
          : p
      )
    );
  };

  const handleCreateTask = async (taskData) => {
    try {
      const res = await createTask(taskData);
      if (res && res.success && res.task) {
        setTasks((prev) => [res.task, ...prev]);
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

  const handleUpdateTask = async (taskId, updateData) => {
    try {
      const res = await updateTask(taskId, updateData);
      if (res && res.success && res.task) {
        setTasks((prev) =>
          prev.map((t) => ((t._id || t.id) === taskId ? res.task : t))
        );
        return { success: true, task: res.task };
      }
      return { success: false, message: 'Failed to update task' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update task',
      };
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    // Optimistically update status
    setTasks((prev) =>
      prev.map((t) =>
        (t._id || t.id) === taskId ? { ...t, status: newStatus } : t
      )
    );
    try {
      await updateTask(taskId, { status: newStatus });
    } catch (err) {
      console.error('Failed to update task status in DB:', err);
      fetchTasks();
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await deleteTask(taskId);
      if (res && res.success) {
        setTasks((prev) => prev.filter((t) => (t._id || t.id) !== taskId));
        return { success: true };
      }
      return { success: false, message: 'Failed to delete task' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to delete task',
      };
    }
  };

  return (
    <div className="app-container">
      {/* Mobile Drawer Backdrop */}
      <div
        className={`mobile-overlay ${isMobileOpen ? 'visible' : ''}`}
        onClick={() => setIsMobileOpen(false)}
      />

      {/* Dark Navy Sidebar */}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Main Wrapper */}
      <div className="main-wrapper">
        <Header
          onOpenMobile={() => setIsMobileOpen(true)}
          onOpenCreateProject={() => setShowCreateProject(true)}
          onOpenCreateTask={() => setShowCreateTask(true)}
        />

        <main className="content-body">
          <Outlet
            context={{
              projects,
              tasks,
              isLoadingProjects,
              isLoadingTasks,
              projectError,
              refreshProjects: fetchProjects,
              refreshTasks: fetchTasks,
              onOpenCreateProject: () => setShowCreateProject(true),
              onOpenCreateTask: () => setShowCreateTask(true),
              onCreateProject: handleCreateProject,
              onDeleteProject: handleDeleteProject,
              onUpdateProject: handleUpdateProject,
              onCreateTask: handleCreateTask,
              onUpdateTask: handleUpdateTask,
              onUpdateTaskStatus: handleUpdateTaskStatus,
              onDeleteTask: handleDeleteTask,
            }}
          />
        </main>
      </div>

      {/* Global Modals */}
      <CreateProjectModal
        isOpen={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        onCreateProject={handleCreateProject}
      />

      <CreateTaskModal
        isOpen={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        onCreateTask={handleCreateTask}
        projects={projects}
      />
    </div>
  );
};

export default MainLayout;
