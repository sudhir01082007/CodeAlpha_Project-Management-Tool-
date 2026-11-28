import mongoose from 'mongoose';
import { Project, Task, User } from '../models/index.js';

/**
 * Helper to resolve accessible projects for the authenticated user
 */
const resolveAccessibleProjects = async (userId, filterProjectId = null) => {
  const query = {
    $or: [{ owner: userId }, { members: userId }],
  };

  const accessibleProjects = await Project.find(query)
    .select('_id name status priority color startDate dueDate members owner createdAt')
    .populate('owner', 'fullName username email profileImage role')
    .populate('members', 'fullName username email profileImage department role');

  const accessibleProjectIds = accessibleProjects.map((p) => p._id);

  if (!filterProjectId) {
    return {
      projects: accessibleProjects,
      projectIds: accessibleProjectIds,
      isFiltered: false,
    };
  }

  if (!mongoose.Types.ObjectId.isValid(filterProjectId)) {
    const err = new Error('Invalid project ID format');
    err.status = 400;
    throw err;
  }

  const hasAccess = accessibleProjectIds.some(
    (id) => id.toString() === filterProjectId.toString()
  );

  if (!hasAccess) {
    const err = new Error('You do not have permission to access the requested project');
    err.status = 403;
    throw err;
  }

  const filteredProjects = accessibleProjects.filter(
    (p) => p._id.toString() === filterProjectId.toString()
  );

  return {
    projects: filteredProjects,
    projectIds: [new mongoose.Types.ObjectId(filterProjectId)],
    isFiltered: true,
  };
};

/**
 * Helper to build date range filter
 */
const buildDateFilter = (startDate, endDate) => {
  const dateFilter = {};
  if (startDate) {
    const sDate = new Date(startDate);
    if (isNaN(sDate.getTime())) {
      const err = new Error('Invalid startDate format');
      err.status = 400;
      throw err;
    }
    dateFilter.$gte = sDate;
  }
  if (endDate) {
    const eDate = new Date(endDate);
    if (isNaN(eDate.getTime())) {
      const err = new Error('Invalid endDate format');
      err.status = 400;
      throw err;
    }
    dateFilter.$lte = eDate;
  }
  return Object.keys(dateFilter).length > 0 ? dateFilter : null;
};

/**
 * 1. Overview Analytics
 * GET /api/analytics/overview
 */
export const getOverview = async (req, res) => {
  try {
    const { projectId, startDate, endDate } = req.query;
    const userId = req.user._id;

    const { projects, projectIds } = await resolveAccessibleProjects(
      userId,
      projectId
    );

    const now = new Date();
    const dateRange = buildDateFilter(startDate, endDate);

    // If user has no accessible projects
    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        overview: {
          totalProjects: 0,
          activeProjects: 0,
          completedProjects: 0,
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          inProgressTasks: 0,
          overdueTasks: 0,
          myAssignedTasks: 0,
          myCompletedTasks: 0,
          completionRate: 0,
        },
      });
    }

    // Projects summary counts
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'active').length;
    const completedProjects = projects.filter((p) => p.status === 'completed').length;

    // Build task match filter
    const taskMatch = {
      project: { $in: projectIds },
    };
    if (dateRange) {
      taskMatch.createdAt = dateRange;
    }

    // High performance MongoDB Aggregation Facet
    const aggregationResult = await Task.aggregate([
      { $match: taskMatch },
      {
        $facet: {
          totalTasks: [{ $count: 'count' }],
          completedTasks: [
            { $match: { status: { $in: ['done', 'completed'] } } },
            { $count: 'count' },
          ],
          pendingTasks: [
            { $match: { status: 'todo' } },
            { $count: 'count' },
          ],
          inProgressTasks: [
            {
              $match: {
                status: {
                  $in: ['in-progress', 'in_progress', 'review', 'in_review'],
                },
              },
            },
            { $count: 'count' },
          ],
          overdueTasks: [
            {
              $match: {
                dueDate: { $ne: null, $lt: now },
                status: { $nin: ['done', 'completed'] },
              },
            },
            { $count: 'count' },
          ],
          myAssignedTasks: [
            { $match: { assignedTo: userId } },
            { $count: 'count' },
          ],
          myCompletedTasks: [
            {
              $match: {
                assignedTo: userId,
                status: { $in: ['done', 'completed'] },
              },
            },
            { $count: 'count' },
          ],
        },
      },
    ]);

    const facets = aggregationResult[0] || {};
    const totalTasks = facets.totalTasks?.[0]?.count || 0;
    const completedTasks = facets.completedTasks?.[0]?.count || 0;
    const pendingTasks = facets.pendingTasks?.[0]?.count || 0;
    const inProgressTasks = facets.inProgressTasks?.[0]?.count || 0;
    const overdueTasks = facets.overdueTasks?.[0]?.count || 0;
    const myAssignedTasks = facets.myAssignedTasks?.[0]?.count || 0;
    const myCompletedTasks = facets.myCompletedTasks?.[0]?.count || 0;

    const completionRate =
      totalTasks > 0 ? parseFloat(((completedTasks / totalTasks) * 100).toFixed(1)) : 0;

    return res.status(200).json({
      success: true,
      overview: {
        totalProjects,
        activeProjects,
        completedProjects,
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        myAssignedTasks,
        myCompletedTasks,
        completionRate,
      },
    });
  } catch (error) {
    console.error('Analytics getOverview error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve overview analytics',
    });
  }
};

/**
 * 2. Task Status Distribution
 * GET /api/analytics/task-status
 */
export const getTaskStatusDistribution = async (req, res) => {
  try {
    const { projectId, startDate, endDate } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);
    const dateRange = buildDateFilter(startDate, endDate);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        distribution: [],
        total: 0,
      });
    }

    const taskMatch = {
      project: { $in: projectIds },
    };
    if (dateRange) {
      taskMatch.createdAt = dateRange;
    }

    const groupResult = await Task.aggregate([
      { $match: taskMatch },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Standardize status labels
    const statusMap = {
      todo: { label: 'To Do', color: '#64748b', count: 0 },
      'in-progress': { label: 'In Progress', color: '#3b82f6', count: 0 },
      review: { label: 'In Review', color: '#8b5cf6', count: 0 },
      done: { label: 'Completed', color: '#10b981', count: 0 },
    };

    let total = 0;
    groupResult.forEach((item) => {
      const rawStatus = (item._id || '').toLowerCase();
      total += item.count;

      if (rawStatus === 'todo') {
        statusMap.todo.count += item.count;
      } else if (rawStatus === 'in-progress' || rawStatus === 'in_progress') {
        statusMap['in-progress'].count += item.count;
      } else if (rawStatus === 'review' || rawStatus === 'in_review') {
        statusMap.review.count += item.count;
      } else if (rawStatus === 'done' || rawStatus === 'completed') {
        statusMap.done.count += item.count;
      } else {
        if (!statusMap[rawStatus]) {
          statusMap[rawStatus] = { label: rawStatus, color: '#f59e0b', count: 0 };
        }
        statusMap[rawStatus].count += item.count;
      }
    });

    const distribution = Object.entries(statusMap).map(([statusKey, val]) => ({
      status: statusKey,
      label: val.label,
      color: val.color,
      count: val.count,
      percentage: total > 0 ? parseFloat(((val.count / total) * 100).toFixed(1)) : 0,
    }));

    return res.status(200).json({
      success: true,
      distribution,
      total,
    });
  } catch (error) {
    console.error('Analytics getTaskStatusDistribution error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve task status distribution',
    });
  }
};

/**
 * 3. Task Priority Distribution
 * GET /api/analytics/task-priority
 */
export const getTaskPriorityDistribution = async (req, res) => {
  try {
    const { projectId, startDate, endDate } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);
    const dateRange = buildDateFilter(startDate, endDate);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        distribution: [],
        total: 0,
      });
    }

    const taskMatch = {
      project: { $in: projectIds },
    };
    if (dateRange) {
      taskMatch.createdAt = dateRange;
    }

    const groupResult = await Task.aggregate([
      { $match: taskMatch },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
        },
      },
    ]);

    const priorityMap = {
      low: { label: 'Low', color: '#10b981', count: 0 },
      medium: { label: 'Medium', color: '#f59e0b', count: 0 },
      high: { label: 'High', color: '#f97316', count: 0 },
      urgent: { label: 'Urgent', color: '#ef4444', count: 0 },
    };

    let total = 0;
    groupResult.forEach((item) => {
      const rawPriority = (item._id || 'medium').toLowerCase();
      total += item.count;
      if (priorityMap[rawPriority]) {
        priorityMap[rawPriority].count += item.count;
      } else {
        priorityMap.medium.count += item.count;
      }
    });

    const distribution = Object.entries(priorityMap).map(([pKey, val]) => ({
      priority: pKey,
      label: val.label,
      color: val.color,
      count: val.count,
      percentage: total > 0 ? parseFloat(((val.count / total) * 100).toFixed(1)) : 0,
    }));

    return res.status(200).json({
      success: true,
      distribution,
      total,
    });
  } catch (error) {
    console.error('Analytics getTaskPriorityDistribution error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve task priority distribution',
    });
  }
};

/**
 * 4. Productivity Trends & User Velocity
 * GET /api/analytics/productivity
 */
export const getProductivity = async (req, res) => {
  try {
    const { projectId, period = 'weekly', startDate, endDate } = req.query;
    const userId = req.user._id;

    const { projectIds } = await resolveAccessibleProjects(userId, projectId);
    const dateRange = buildDateFilter(startDate, endDate);

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        trends: [],
        userStats: {
          assignedTotal: 0,
          assignedCompleted: 0,
          completionRate: 0,
          onTimeCompletions: 0,
        },
      });
    }

    // Default to last 30 days if no date range is provided
    let rangeFilter = dateRange;
    if (!rangeFilter) {
      const past30Days = new Date();
      past30Days.setDate(past30Days.getDate() - 30);
      rangeFilter = { $gte: past30Days };
    }

    const taskMatch = {
      project: { $in: projectIds },
      createdAt: rangeFilter,
    };

    // Date format according to selected period
    let dateFormat = '%Y-%m-%d';
    if (period === 'monthly') {
      dateFormat = '%Y-%m';
    } else if (period === 'yearly') {
      dateFormat = '%Y';
    }

    // Trend of completed vs created tasks over time
    const trendsResult = await Task.aggregate([
      { $match: taskMatch },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          createdCount: { $sum: 1 },
          completedCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['done', 'completed']] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const trends = trendsResult.map((t) => ({
      date: t._id,
      label: t._id,
      created: t.createdCount,
      completed: t.completedCount,
    }));

    // Personal user productivity metrics
    const userTasks = await Task.find({
      project: { $in: projectIds },
      assignedTo: userId,
    }).select('status dueDate updatedAt createdAt');

    const assignedTotal = userTasks.length;
    const completedList = userTasks.filter(
      (t) => t.status === 'done' || t.status === 'completed'
    );
    const assignedCompleted = completedList.length;

    // Check on-time completions
    const onTimeCompletions = completedList.filter((t) => {
      if (!t.dueDate) return true;
      const completionDate = t.updatedAt || new Date();
      return new Date(completionDate) <= new Date(t.dueDate);
    }).length;

    const completionRate =
      assignedTotal > 0
        ? parseFloat(((assignedCompleted / assignedTotal) * 100).toFixed(1))
        : 0;

    return res.status(200).json({
      success: true,
      period,
      trends,
      userStats: {
        assignedTotal,
        assignedCompleted,
        completionRate,
        onTimeCompletions,
      },
    });
  } catch (error) {
    console.error('Analytics getProductivity error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve productivity analytics',
    });
  }
};

/**
 * 5. Project-Wise Analytics
 * GET /api/analytics/projects
 */
export const getProjectsAnalytics = async (req, res) => {
  try {
    const { projectId, status } = req.query;
    const userId = req.user._id;

    let { projects, projectIds } = await resolveAccessibleProjects(
      userId,
      projectId
    );

    if (status) {
      projects = projects.filter((p) => p.status === status);
      projectIds = projects.map((p) => p._id);
    }

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        projects: [],
        total: 0,
      });
    }

    const now = new Date();

    // Group tasks per project
    const taskStats = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $in: ['$status', ['done', 'completed']] }, 1, 0] },
          },
          pendingTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
          },
          inProgressTasks: {
            $sum: {
              $cond: [
                { $in: ['$status', ['in-progress', 'in_progress', 'review', 'in_review']] },
                1,
                0,
              ],
            },
          },
          overdueTasks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$dueDate', null] },
                    { $lt: ['$dueDate', now] },
                    { $not: { $in: ['$status', ['done', 'completed']] } },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const statsMap = new Map();
    taskStats.forEach((s) => statsMap.set(s._id.toString(), s));

    const projectAnalyticsList = projects.map((project) => {
      const stats = statsMap.get(project._id.toString()) || {
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      };

      const completionPercentage =
        stats.totalTasks > 0
          ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
          : 0;

      const isOverdue = Boolean(
        project.dueDate &&
          new Date(project.dueDate) < now &&
          project.status !== 'completed'
      );

      return {
        _id: project._id,
        name: project.name,
        status: project.status,
        priority: project.priority,
        color: project.color,
        startDate: project.startDate,
        dueDate: project.dueDate,
        isOverdue,
        totalTasks: stats.totalTasks,
        completedTasks: stats.completedTasks,
        pendingTasks: stats.pendingTasks,
        inProgressTasks: stats.inProgressTasks,
        overdueTasks: stats.overdueTasks,
        completionPercentage,
        memberCount: Array.isArray(project.members) ? project.members.length : 0,
        owner: project.owner,
      };
    });

    return res.status(200).json({
      success: true,
      projects: projectAnalyticsList,
      total: projectAnalyticsList.length,
    });
  } catch (error) {
    console.error('Analytics getProjectsAnalytics error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve project analytics',
    });
  }
};

/**
 * 6. Team Performance Analytics
 * GET /api/analytics/team
 */
export const getTeamAnalytics = async (req, res) => {
  try {
    const { projectId } = req.query;
    const userId = req.user._id;

    const { projects, projectIds } = await resolveAccessibleProjects(
      userId,
      projectId
    );

    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        team: [],
        total: 0,
      });
    }

    // Collect all unique authorized members across the accessible projects
    const memberMap = new Map();

    projects.forEach((p) => {
      if (p.owner && p.owner._id) {
        memberMap.set(p.owner._id.toString(), p.owner);
      }
      if (Array.isArray(p.members)) {
        p.members.forEach((m) => {
          if (m && m._id) {
            memberMap.set(m._id.toString(), m);
          }
        });
      }
    });

    const authorizedUserIds = Array.from(memberMap.keys()).map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    const now = new Date();

    // Aggregate tasks assigned to these authorized team members
    const memberTaskStats = await Task.aggregate([
      {
        $match: {
          project: { $in: projectIds },
          assignedTo: { $in: authorizedUserIds },
        },
      },
      {
        $group: {
          _id: '$assignedTo',
          assignedTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $in: ['$status', ['done', 'completed']] }, 1, 0] },
          },
          pendingTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
          },
          inProgressTasks: {
            $sum: {
              $cond: [
                { $in: ['$status', ['in-progress', 'in_progress', 'review', 'in_review']] },
                1,
                0,
              ],
            },
          },
          overdueTasks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$dueDate', null] },
                    { $lt: ['$dueDate', now] },
                    { $not: { $in: ['$status', ['done', 'completed']] } },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const statsMap = new Map();
    memberTaskStats.forEach((s) => statsMap.set(s._id.toString(), s));

    const teamPerformance = Array.from(memberMap.values()).map((user) => {
      const stats = statsMap.get(user._id.toString()) || {
        assignedTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      };

      const completionPercentage =
        stats.assignedTasks > 0
          ? Math.round((stats.completedTasks / stats.assignedTasks) * 100)
          : 0;

      return {
        user: {
          _id: user._id,
          fullName: user.fullName || user.username,
          username: user.username,
          email: user.email,
          profileImage: user.profileImage,
          department: user.department || 'General',
          role: user.role || 'Member',
        },
        assignedTasks: stats.assignedTasks,
        completedTasks: stats.completedTasks,
        pendingTasks: stats.pendingTasks,
        inProgressTasks: stats.inProgressTasks,
        overdueTasks: stats.overdueTasks,
        completionPercentage,
      };
    });

    // Sort by completed tasks descending
    teamPerformance.sort((a, b) => b.completedTasks - a.completedTasks);

    return res.status(200).json({
      success: true,
      team: teamPerformance,
      total: teamPerformance.length,
    });
  } catch (error) {
    console.error('Analytics getTeamAnalytics error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to retrieve team analytics',
    });
  }
};

/**
 * 7. Reports & CSV Export Endpoint
 * GET /api/analytics/reports
 * GET /api/analytics/reports/export
 */
export const getReport = async (req, res) => {
  try {
    const { reportType = 'projects', projectId, format = 'json' } = req.query;
    const userId = req.user._id;

    const { projects, projectIds } = await resolveAccessibleProjects(
      userId,
      projectId
    );

    const now = new Date();
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    let headers = [];
    let rows = [];

    switch (reportType.toLowerCase()) {
      case 'projects': {
        headers = [
          'Project Name',
          'Status',
          'Priority',
          'Start Date',
          'Due Date',
          'Total Tasks',
          'Completed Tasks',
          'Pending Tasks',
          'Progress %',
          'Overdue',
        ];

        // Gather task counts per project
        const taskCounts = await Task.aggregate([
          { $match: { project: { $in: projectIds } } },
          {
            $group: {
              _id: '$project',
              total: { $sum: 1 },
              completed: {
                $sum: { $cond: [{ $in: ['$status', ['done', 'completed']] }, 1, 0] },
              },
              pending: {
                $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
              },
            },
          },
        ]);

        const countMap = new Map();
        taskCounts.forEach((c) => countMap.set(c._id.toString(), c));

        rows = projects.map((p) => {
          const c = countMap.get(p._id.toString()) || { total: 0, completed: 0, pending: 0 };
          const progress = c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0;
          const isOverdue = p.dueDate && new Date(p.dueDate) < now && p.status !== 'completed';

          return [
            p.name,
            p.status,
            p.priority || 'medium',
            p.startDate ? new Date(p.startDate).toISOString().slice(0, 10) : '',
            p.dueDate ? new Date(p.dueDate).toISOString().slice(0, 10) : '',
            c.total,
            c.completed,
            c.pending,
            `${progress}%`,
            isOverdue ? 'Yes' : 'No',
          ];
        });
        break;
      }

      case 'tasks': {
        headers = [
          'Task Title',
          'Project',
          'Status',
          'Priority',
          'Assigned To',
          'Due Date',
          'Created At',
        ];

        const tasks = await Task.find({ project: { $in: projectIds } })
          .populate('project', 'name')
          .populate('assignedTo', 'fullName username')
          .sort({ createdAt: -1 });

        rows = tasks.map((t) => [
          t.title,
          t.project?.name || 'Unknown',
          t.status,
          t.priority || 'medium',
          t.assignedTo?.fullName || t.assignedTo?.username || 'Unassigned',
          t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : 'Flexible',
          t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : '',
        ]);
        break;
      }

      case 'overdue': {
        headers = [
          'Task Title',
          'Project',
          'Status',
          'Priority',
          'Assigned To',
          'Due Date',
          'Days Overdue',
        ];

        const overdueTasks = await Task.find({
          project: { $in: projectIds },
          dueDate: { $ne: null, $lt: now },
          status: { $nin: ['done', 'completed'] },
        })
          .populate('project', 'name')
          .populate('assignedTo', 'fullName username')
          .sort({ dueDate: 1 });

        rows = overdueTasks.map((t) => {
          const daysOverdue = Math.max(
            1,
            Math.floor((now - new Date(t.dueDate)) / (1000 * 60 * 60 * 24))
          );
          return [
            t.title,
            t.project?.name || 'Unknown',
            t.status,
            t.priority || 'medium',
            t.assignedTo?.fullName || t.assignedTo?.username || 'Unassigned',
            new Date(t.dueDate).toISOString().slice(0, 10),
            daysOverdue,
          ];
        });
        break;
      }

      case 'team': {
        headers = [
          'Member Name',
          'Username',
          'Department',
          'Role',
          'Assigned Tasks',
          'Completed Tasks',
          'Pending Tasks',
          'Overdue Tasks',
          'Completion Rate %',
        ];

        const memberMap = new Map();
        projects.forEach((p) => {
          if (p.owner) memberMap.set(p.owner._id.toString(), p.owner);
          if (Array.isArray(p.members)) {
            p.members.forEach((m) => {
              if (m && m._id) memberMap.set(m._id.toString(), m);
            });
          }
        });

        const authUserIds = Array.from(memberMap.keys()).map(
          (id) => new mongoose.Types.ObjectId(id)
        );

        const memberStats = await Task.aggregate([
          {
            $match: {
              project: { $in: projectIds },
              assignedTo: { $in: authUserIds },
            },
          },
          {
            $group: {
              _id: '$assignedTo',
              assigned: { $sum: 1 },
              completed: {
                $sum: { $cond: [{ $in: ['$status', ['done', 'completed']] }, 1, 0] },
              },
              pending: {
                $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
              },
              overdue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', now] },
                        { $not: { $in: ['$status', ['done', 'completed']] } },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ]);

        const statsMap = new Map();
        memberStats.forEach((s) => statsMap.set(s._id.toString(), s));

        rows = Array.from(memberMap.values()).map((user) => {
          const s = statsMap.get(user._id.toString()) || {
            assigned: 0,
            completed: 0,
            pending: 0,
            overdue: 0,
          };
          const rate = s.assigned > 0 ? Math.round((s.completed / s.assigned) * 100) : 0;
          return [
            user.fullName || user.username,
            user.username,
            user.department || 'General',
            user.role || 'Member',
            s.assigned,
            s.completed,
            s.pending,
            s.overdue,
            `${rate}%`,
          ];
        });
        break;
      }

      default:
        return res.status(400).json({
          success: false,
          message: `Unsupported reportType "${reportType}". Allowed values: projects, tasks, overdue, team.`,
        });
    }

    // Format as CSV if requested
    if (format.toLowerCase() === 'csv') {
      const csvLines = [
        headers.map(escapeCsv).join(','),
        ...rows.map((r) => r.map(escapeCsv).join(',')),
      ];
      const csvContent = csvLines.join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="analytics-report-${reportType}-${Date.now()}.csv"`
      );
      return res.status(200).send(csvContent);
    }

    // Format as JSON
    const objectRows = rows.map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = r[idx];
      });
      return obj;
    });

    return res.status(200).json({
      success: true,
      reportType,
      headers,
      totalRows: rows.length,
      data: objectRows,
    });
  } catch (error) {
    console.error('Analytics getReport error:', error);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to generate report',
    });
  }
};
