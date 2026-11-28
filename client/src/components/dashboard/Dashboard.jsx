import React, { useState, useEffect, useCallback } from 'react';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Filter,
  Calendar,
  Layers,
  FileText,
  BarChart2,
  PieChart,
  Users,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  getAnalyticsOverview,
  getAnalyticsTaskStatus,
  getAnalyticsTaskPriority,
  getAnalyticsProductivity,
  getAnalyticsProjects,
  getAnalyticsTeam,
  getProjects,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../common/StatCard';
import { DonutChart, PriorityBarChart, CompletionTrendChart } from './AnalyticsCharts';
import ProjectProgress from './ProjectProgress';
import ProductivityOverview from './ProductivityOverview';
import TeamPerformance from './TeamPerformance';
import DashboardReports from './DashboardReports';
import '../../styles/dashboard.css';

export const Dashboard = ({ onOpenCreateProject, onOpenCreateTask }) => {
  const { user } = useAuth();

  // Filters State
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [dateRangeFilter, setDateRangeFilter] = useState('all'); // 'all', '7d', '30d', '90d'
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics', 'reports'

  // Live Data State
  const [overview, setOverview] = useState(null);
  const [statusDistribution, setStatusDistribution] = useState([]);
  const [priorityDistribution, setPriorityDistribution] = useState([]);
  const [productivity, setProductivity] = useState({ trends: [], userStats: {} });
  const [projectAnalytics, setProjectAnalytics] = useState([]);
  const [teamAnalytics, setTeamAnalytics] = useState([]);
  const [accessibleProjects, setAccessibleProjects] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Calculate start/end date from dateRangeFilter
  const getDateRangeParams = useCallback(() => {
    if (dateRangeFilter === 'all') return {};
    const now = new Date();
    const startDate = new Date();

    if (dateRangeFilter === '7d') {
      startDate.setDate(now.getDate() - 7);
    } else if (dateRangeFilter === '30d') {
      startDate.setDate(now.getDate() - 30);
    } else if (dateRangeFilter === '90d') {
      startDate.setDate(now.getDate() - 90);
    }

    return {
      startDate: startDate.toISOString(),
      endDate: now.toISOString(),
    };
  }, [dateRangeFilter]);

  // Fetch all analytics datasets concurrently
  const fetchAllAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    const dateParams = getDateRangeParams();
    const baseParams = {
      projectId: selectedProjectId || undefined,
      ...dateParams,
    };

    try {
      const [
        overviewRes,
        statusRes,
        priorityRes,
        productivityRes,
        projectsRes,
        teamRes,
        userProjectsRes,
      ] = await Promise.all([
        getAnalyticsOverview(baseParams),
        getAnalyticsTaskStatus(baseParams),
        getAnalyticsTaskPriority(baseParams),
        getAnalyticsProductivity({ ...baseParams, period: 'weekly' }),
        getAnalyticsProjects({ projectId: selectedProjectId || undefined }),
        getAnalyticsTeam({ projectId: selectedProjectId || undefined }),
        getProjects(),
      ]);

      if (overviewRes && overviewRes.success) setOverview(overviewRes.overview);
      if (statusRes && statusRes.success) setStatusDistribution(statusRes.distribution || []);
      if (priorityRes && priorityRes.success) setPriorityDistribution(priorityRes.distribution || []);
      if (productivityRes && productivityRes.success) {
        setProductivity({
          trends: productivityRes.trends || [],
          userStats: productivityRes.userStats || {},
        });
      }
      if (projectsRes && projectsRes.success) setProjectAnalytics(projectsRes.projects || []);
      if (teamRes && teamRes.success) setTeamAnalytics(teamRes.team || []);
      if (userProjectsRes && userProjectsRes.projects) setAccessibleProjects(userProjectsRes.projects);
    } catch (err) {
      console.error('Failed to load dashboard analytics:', err);
      setError('Unable to fetch analytics insights from server. Please try refreshing.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedProjectId, getDateRangeParams]);

  useEffect(() => {
    fetchAllAnalytics();
  }, [fetchAllAnalytics]);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const totalTasksCount = overview?.totalTasks || 0;

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-content">
          <div className="welcome-date-pill">
            <Sparkles size={14} />
            <span>{todayFormatted}</span>
          </div>
          <h1 className="welcome-title">
            Welcome back, {user?.name ? user.name.split(' ')[0] : 'Workspace Lead'}!
          </h1>
          <p className="welcome-desc">
            Workspace productivity insights, task velocities, and automated reports across all projects.
          </p>
        </div>

        <div className="welcome-actions">
          {onOpenCreateTask && (
            <button className="btn-glass" onClick={onOpenCreateTask}>
              <Plus size={16} />
              <span>Add Task</span>
            </button>
          )}
          {onOpenCreateProject && (
            <button className="btn-banner-primary" onClick={onOpenCreateProject}>
              <FolderKanban size={16} />
              <span>New Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Filter & Controls Bar */}
      <div className="dashboard-filter-bar">
        <div className="dashboard-filter-left">
          {/* View Tab Switcher */}
          <div className="dashboard-view-tabs">
            <button
              className={`dashboard-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              <BarChart2 size={15} />
              <span>Analytics Overview</span>
            </button>
            <button
              className={`dashboard-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => setActiveTab('reports')}
            >
              <FileText size={15} />
              <span>Reports & CSV Export</span>
            </button>
          </div>
        </div>

        <div className="dashboard-filter-right">
          {/* Project Filter Selector */}
          <div className="dashboard-select-wrap">
            <FolderKanban size={14} className="dashboard-select-icon" />
            <select
              className="dashboard-select-input"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              title="Filter by specific project"
            >
              <option value="">All Accessible Projects</option>
              {accessibleProjects.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="dashboard-select-wrap">
            <Calendar size={14} className="dashboard-select-icon" />
            <select
              className="dashboard-select-input"
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value)}
              title="Filter analytics by date range"
            >
              <option value="all">All Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>

          {/* Refresh Action */}
          <button
            className="btn btn-secondary dashboard-refresh-btn"
            onClick={() => fetchAllAnalytics(true)}
            disabled={isRefreshing}
            title="Refresh dashboard analytics"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="dashboard-error-banner">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button className="btn btn-secondary" onClick={() => fetchAllAnalytics(true)}>
            Retry
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === 'analytics' ? (
        <>
          {/* Summary Metric Cards (6 Cards) */}
          <div className="stats-grid">
            <StatCard
              title="Total Projects"
              value={overview?.totalProjects || 0}
              icon={FolderKanban}
              trend={`${overview?.activeProjects || 0} active`}
              trendLabel="in pipeline"
              color="#4f46e5"
              bgLight="#eef2ff"
            />
            <StatCard
              title="Active Projects"
              value={overview?.activeProjects || 0}
              icon={Layers}
              trend={`${overview?.completedProjects || 0} done`}
              trendLabel="sprints completed"
              color="#3b82f6"
              bgLight="#eff6ff"
            />
            <StatCard
              title="Total Tasks"
              value={overview?.totalTasks || 0}
              icon={CheckCircle2}
              trend={`${overview?.inProgressTasks || 0} ongoing`}
              trendLabel="underway"
              color="#6366f1"
              bgLight="#e0e7ff"
            />
            <StatCard
              title="Completed Tasks"
              value={overview?.completedTasks || 0}
              icon={CheckCircle2}
              trend={`${overview?.completionRate || 0}%`}
              trendLabel="completion velocity"
              color="#10b981"
              bgLight="#ecfdf5"
            />
            <StatCard
              title="Overdue Tasks"
              value={overview?.overdueTasks || 0}
              icon={AlertTriangle}
              trend="Requires attention"
              trendLabel="past deadline"
              color="#ef4444"
              bgLight="#fef2f2"
            />
            <StatCard
              title="My Assigned Tasks"
              value={overview?.myAssignedTasks || 0}
              icon={Clock}
              trend={`${overview?.myCompletedTasks || 0} completed`}
              trendLabel="by you"
              color="#f59e0b"
              bgLight="#fffbeb"
            />
          </div>

          {/* Charts Row: Status Donut Chart & Priority Bars */}
          <div className="dashboard-charts-grid">
            {/* Task Status Distribution */}
            <div className="dashboard-card">
              <div className="dashboard-card-header">
                <h2 className="dashboard-card-title">
                  <PieChart size={18} color="var(--primary, #6366f1)" />
                  <span>Task Status Distribution</span>
                </h2>
              </div>
              <DonutChart
                data={statusDistribution}
                total={totalTasksCount}
                centerLabel="Tasks"
              />
            </div>

            {/* Task Priority Distribution */}
            <div className="dashboard-card">
              <div className="dashboard-card-header">
                <h2 className="dashboard-card-title">
                  <BarChart2 size={18} color="#f59e0b" />
                  <span>Task Priority Distribution</span>
                </h2>
              </div>
              <PriorityBarChart
                data={priorityDistribution}
                total={totalTasksCount}
              />
            </div>
          </div>

          {/* Productivity Velocity Trend Chart */}
          <div className="dashboard-card">
            <div className="dashboard-card-header">
              <h2 className="dashboard-card-title">
                <Sparkles size={18} color="#10b981" />
                <span>Task Completion & Velocity Trend</span>
              </h2>
            </div>
            <CompletionTrendChart trends={productivity.trends} />
          </div>

          {/* 2-Column Section: Project Progress & Personal Productivity */}
          <div className="dashboard-columns">
            <ProjectProgress
              projects={projectAnalytics}
              onNewProject={onOpenCreateProject}
            />
            <ProductivityOverview
              userStats={productivity.userStats}
              completionRate={overview?.completionRate || 0}
            />
          </div>

          {/* Team Performance Leaderboard */}
          <TeamPerformance team={teamAnalytics} />
        </>
      ) : (
        /* Reports & CSV Export Center */
        <DashboardReports selectedProjectId={selectedProjectId} />
      )}
    </div>
  );
};

export default Dashboard;
