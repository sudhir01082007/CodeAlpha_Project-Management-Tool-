import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL !== undefined && import.meta.env.VITE_API_URL !== ''
    ? import.meta.env.VITE_API_URL
    : (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

/**
 * Pre-configured Axios instance for CodeAlpha PM Tool
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to attach JWT token if present in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for unified error formatting
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const customError = {
      message:
        error.response?.data?.message ||
        error.message ||
        'An unexpected server error occurred',
      status: error.response?.status || 500,
      data: error.response?.data,
    };
    return Promise.reject(customError);
  }
);

/**
 * Auth API Service Methods
 */
export const registerUser = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

/**
 * User Profile & Team Member API Methods
 */
export const getUserProfile = async () => {
  const response = await api.get('/users/profile');
  return response.data;
};

export const updateUserProfile = async (profileData) => {
  const response = await api.put('/users/profile', profileData);
  return response.data;
};

export const getUsers = async (searchQuery = '') => {
  const params = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
  const response = await api.get(`/users${params}`);
  return response.data;
};

export const getAllUsers = getUsers;

export const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

/**
 * Project Management API Methods
 */
export const createProject = async (projectData) => {
  const response = await api.post('/projects', projectData);
  return response.data;
};

export const getProjects = async () => {
  const response = await api.get('/projects');
  return response.data;
};

export const getProjectById = async (id) => {
  const response = await api.get(`/projects/${id}`);
  return response.data;
};

export const updateProject = async (id, projectData) => {
  const response = await api.put(`/projects/${id}`, projectData);
  return response.data;
};

export const deleteProject = async (id) => {
  const response = await api.delete(`/projects/${id}`);
  return response.data;
};

export const addProjectMember = async (id, memberData) => {
  const response = await api.post(`/projects/${id}/members`, memberData);
  return response.data;
};

export const removeProjectMember = async (id, userId) => {
  const response = await api.delete(`/projects/${id}/members/${userId}`);
  return response.data;
};

/**
 * Project Invitation API Methods
 */
export const sendProjectInvitation = async (projectId, inviteData) => {
  const response = await api.post(`/projects/${projectId}/invitations`, inviteData);
  return response.data;
};

export const getMyInvitations = async (status = '') => {
  const params = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await api.get(`/projects/invitations${params}`);
  return response.data;
};

export const acceptInvitation = async (invitationId) => {
  const response = await api.post(`/projects/invitations/${invitationId}/accept`);
  return response.data;
};

export const rejectInvitation = async (invitationId) => {
  const response = await api.post(`/projects/invitations/${invitationId}/reject`);
  return response.data;
};

/**
 * Task Management API Methods
 */
export const createTask = async (taskData) => {
  const response = await api.post('/tasks', taskData);
  return response.data;
};

export const getTasks = async (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : '';
  const response = await api.get(`/tasks${queryString}`);
  return response.data;
};

export const getTaskById = async (id) => {
  const response = await api.get(`/tasks/${id}`);
  return response.data;
};

export const updateTask = async (id, taskData) => {
  const response = await api.put(`/tasks/${id}`, taskData);
  return response.data;
};

export const deleteTask = async (id) => {
  const response = await api.delete(`/tasks/${id}`);
  return response.data;
};

export const getProjectTasks = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/tasks`);
  return response.data;
};

/**
 * Task Comments API Methods (Phase 9)
 */
export const getTaskComments = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/comments`);
  return response.data;
};

export const addComment = async (taskId, content) => {
  const response = await api.post(`/tasks/${taskId}/comments`, { content });
  return response.data;
};

export const createComment = addComment;

export const editComment = async (commentId, content) => {
  const response = await api.put(`/comments/${commentId}`, { content });
  return response.data;
};

export const updateComment = editComment;

export const deleteComment = async (commentId) => {
  const response = await api.delete(`/comments/${commentId}`);
  return response.data;
};

/**
 * Notifications API Methods (Phase 10)
 */
export const getNotifications = async (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : '';
  const response = await api.get(`/notifications${queryString}`);
  return response.data;
};

export const getUnreadNotificationCount = async () => {
  const response = await api.get('/notifications/unread-count');
  return response.data;
};

export const markNotificationAsRead = async (id) => {
  const response = await api.put(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await api.put('/notifications/read-all');
  return response.data;
};

export const deleteNotification = async (id) => {
  const response = await api.delete(`/notifications/${id}`);
  return response.data;
};

/**
 * Activity Log & Audit Trail API Methods (Phase 12)
 */
export const getProjectActivity = async (projectId, params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : '';
  const response = await api.get(`/activity/${projectId}${queryString}`);
  return response.data;
};

export const getRecentProjectActivity = async (projectId) => {
  const response = await api.get(`/activity/${projectId}/recent`);
  return response.data;
};

export const getMyActivity = async () => {
  const response = await api.get('/activity/user/me');
  return response.data;
};

/**
 * File Management & Document Sharing API Methods (Phase 13)
 */
export const uploadFile = async (formData, onProgress) => {
  const response = await api.post('/files/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });
  return response.data;
};

export const getProjectFiles = async (projectId, params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : '';
  const response = await api.get(`/files/project/${projectId}${queryString}`);
  return response.data;
};

export const downloadFileBlob = async (fileId) => {
  const response = await api.get(`/files/${fileId}/download`, {
    responseType: 'blob',
  });
  return response.data;
};

export const deleteFile = async (fileId) => {
  const response = await api.delete(`/files/${fileId}`);
  return response.data;
};

export const updateFileDescription = async (fileId, description) => {
  const response = await api.put(`/files/${fileId}`, { description });
  return response.data;
};

/**
 * Global Search API Service Method
 * Phase 14: Advanced Search & Global Search System
 */
export const searchGlobal = async (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : '';
  const response = await api.get(`/search${queryString}`);
  return response.data;
};

/**
 * Analytics & Productivity API Service Methods
 * Phase 15: Dashboard, Reports & Productivity Analytics
 */
const buildQueryString = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, val);
    }
  });
  return query.toString() ? `?${query.toString()}` : '';
};

export const getAnalyticsOverview = async (params = {}) => {
  const response = await api.get(`/analytics/overview${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsTaskStatus = async (params = {}) => {
  const response = await api.get(`/analytics/task-status${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsTaskPriority = async (params = {}) => {
  const response = await api.get(`/analytics/task-priority${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsProductivity = async (params = {}) => {
  const response = await api.get(`/analytics/productivity${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsProjects = async (params = {}) => {
  const response = await api.get(`/analytics/projects${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsTeam = async (params = {}) => {
  const response = await api.get(`/analytics/team${buildQueryString(params)}`);
  return response.data;
};

export const getAnalyticsReport = async (params = {}) => {
  const response = await api.get(`/analytics/reports${buildQueryString(params)}`);
  return response.data;
};

export const downloadReportCsvBlob = async (params = {}) => {
  const p = { ...params, format: 'csv' };
  const response = await api.get(`/analytics/reports${buildQueryString(p)}`, {
    responseType: 'blob',
  });
  return response.data;
};

/**
 * Calendar & Scheduling API Service Methods
 * Phase 16: Calendar, Timeline & Project Scheduling System
 */
export const getCalendarEvents = async (params = {}) => {
  const response = await api.get(`/calendar/events${buildQueryString(params)}`);
  return response.data;
};

export const getCalendarTasks = async (params = {}) => {
  const response = await api.get(`/calendar/tasks${buildQueryString(params)}`);
  return response.data;
};

export const updateTaskSchedule = async (taskId, scheduleData) => {
  const response = await api.patch(`/calendar/tasks/${taskId}/schedule`, scheduleData);
  return response.data;
};

export const getMilestones = async (params = {}) => {
  const response = await api.get(`/calendar/milestones${buildQueryString(params)}`);
  return response.data;
};

export const createMilestone = async (milestoneData) => {
  const response = await api.post('/calendar/milestones', milestoneData);
  return response.data;
};

export const updateMilestone = async (id, milestoneData) => {
  const response = await api.put(`/calendar/milestones/${id}`, milestoneData);
  return response.data;
};

export const deleteMilestone = async (id) => {
  const response = await api.delete(`/calendar/milestones/${id}`);
  return response.data;
};

/**
 * Health check service method
 */
export const getHealthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
