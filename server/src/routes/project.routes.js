import express from 'express';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} from '../controllers/project.controller.js';
import {
  sendProjectInvitation,
  getMyInvitations,
  acceptInvitation,
  rejectInvitation,
} from '../controllers/invitation.controller.js';
import { getProjectTasks } from '../controllers/task.controller.js';
import protect from '../middleware/auth.middleware.js';

const router = express.Router();

// All project routes require authentication
router.use(protect);

// Global Project Collection routes
router.route('/')
  .post(createProject)
  .get(getProjects);

// User Project Invitations routes (Must precede /:id)
router.get('/invitations', getMyInvitations);
router.post('/invitations/:invitationId/accept', acceptInvitation);
router.post('/invitations/:invitationId/reject', rejectInvitation);

// Project Invitation Sender route
router.post('/:id/invitations', sendProjectInvitation);

// Project Tasks route
router.get('/:projectId/tasks', getProjectTasks);

// Project Member Direct Management routes
router.route('/:id/members')
  .post(addProjectMember);

router.route('/:id/members/:userId')
  .delete(removeProjectMember);

// Individual Project by ID routes
router.route('/:id')
  .get(getProjectById)
  .put(updateProject)
  .delete(deleteProject);

export default router;
