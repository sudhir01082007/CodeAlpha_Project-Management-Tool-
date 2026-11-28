import express from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import projectRoutes from './project.routes.js';
import taskRoutes from './task.routes.js';
import commentRoutes from './comment.routes.js';
import notificationRoutes from './notification.routes.js';
import activityRoutes from './activity.routes.js';
import fileRoutes from './file.routes.js';
import searchRoutes from './search.routes.js';
import analyticsRoutes from './analytics.routes.js';
import calendarRoutes from './calendar.routes.js';

const apiRouter = express.Router();

// Mount routes
apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/projects', projectRoutes);
apiRouter.use('/tasks', taskRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/notifications', notificationRoutes);
apiRouter.use('/activity', activityRoutes);
apiRouter.use('/activities', activityRoutes);
apiRouter.use('/files', fileRoutes);
apiRouter.use('/search', searchRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/calendar', calendarRoutes);

// Root API info endpoint
apiRouter.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to CodeAlpha Project Management Tool API',
    version: '1.0.0',
    documentation: '/api/health',
    endpoints: {
      health: '/api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me',
        logout: 'POST /api/auth/logout',
      },
      users: {
        profile: 'GET, PUT /api/users/profile',
        list: 'GET /api/users',
        byId: 'GET /api/users/:id',
      },
      projects: {
        base: 'GET, POST /api/projects',
        byId: 'GET, PUT, DELETE /api/projects/:id',
        members: 'POST /api/projects/:id/members',
        removeMember: 'DELETE /api/projects/:id/members/:userId',
      },
    },
  });
});

export default apiRouter;
