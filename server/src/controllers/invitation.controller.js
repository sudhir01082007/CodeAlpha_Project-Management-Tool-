import mongoose from 'mongoose';
import Invitation from '../models/Invitation.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from './notification.controller.js';
import { emitToProject } from '../socket/socketHandler.js';
import { createActivityLog } from './activity.controller.js';

const SAFE_USER_FIELDS = '_id id fullName username email role profileImage avatar';

/**
 * @desc    Send a project invitation to a registered user
 * @route   POST /api/projects/:id/invitations
 * @access  Private (Owner only)
 */
export const sendProjectInvitation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404);
    throw new Error('Project not found: Invalid ID');
  }

  const project = await Project.findById(id);
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Access Control: Only the project owner can invite users
  if (project.owner.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Only the project owner can invite users');
  }

  const { userId, email, username } = req.body;

  let userToInvite = null;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    userToInvite = await User.findById(userId);
  } else if (email) {
    userToInvite = await User.findOne({ email: email.trim().toLowerCase() });
  } else if (username) {
    userToInvite = await User.findOne({ username: username.trim().toLowerCase() });
  }

  if (!userToInvite) {
    res.status(404);
    throw new Error('User not found. Only registered users can be invited to projects');
  }

  const targetUserIdStr = userToInvite._id.toString();

  // Rule 1: Cannot invite existing project members
  const alreadyMember = project.members.some(
    (m) => m.toString() === targetUserIdStr
  );
  if (alreadyMember) {
    res.status(400);
    throw new Error('User is already a member of this project');
  }

  // Rule 2: Cannot invite the project owner
  if (targetUserIdStr === project.owner.toString()) {
    res.status(400);
    throw new Error('User is the owner of this project');
  }

  // Rule 3: Prevent duplicate pending invitations
  const existingPending = await Invitation.findOne({
    project: project._id,
    invitedUser: userToInvite._id,
    status: 'pending',
  });

  if (existingPending) {
    res.status(400);
    throw new Error('A pending invitation has already been sent to this user');
  }

  // Create invitation
  const invitation = await Invitation.create({
    project: project._id,
    invitedBy: req.user._id,
    invitedUser: userToInvite._id,
    status: 'pending',
  });

  // Automatically notify invited user
  await createNotification({
    recipient: userToInvite._id,
    sender: req.user._id,
    project: project._id,
    type: 'project_invitation',
    message: `${req.user.fullName || req.user.username} invited you to join project "${project.name || project.title}"`,
  });

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'invitation_sent',
    entityType: 'invitation',
    entityId: invitation._id,
    description: `Invitation sent to ${userToInvite.fullName || userToInvite.username}`,
    metadata: { invitedUserId: userToInvite._id, invitedUserName: userToInvite.fullName || userToInvite.username },
  });

  const populated = await Invitation.findById(invitation._id)
    .populate('project', '_id id name title category color status description')
    .populate('invitedBy', SAFE_USER_FIELDS)
    .populate('invitedUser', SAFE_USER_FIELDS);

  res.status(201).json({
    success: true,
    message: `Invitation successfully sent to ${userToInvite.fullName || userToInvite.username}`,
    invitation: populated,
  });
});

/**
 * @desc    Get all invitations for the logged-in user
 * @route   GET /api/projects/invitations
 * @access  Private
 */
export const getMyInvitations = asyncHandler(async (req, res) => {
  const { status } = req.query;

  const query = {
    invitedUser: req.user._id,
  };

  if (status && ['pending', 'accepted', 'rejected'].includes(status)) {
    query.status = status;
  }

  const invitations = await Invitation.find(query)
    .populate('project', '_id id name title category color status description')
    .populate('invitedBy', SAFE_USER_FIELDS)
    .populate('invitedUser', SAFE_USER_FIELDS)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: invitations.length,
    invitations,
  });
});

/**
 * @desc    Accept a project invitation
 * @route   POST /api/projects/invitations/:invitationId/accept
 * @access  Private (Invited user only)
 */
export const acceptInvitation = asyncHandler(async (req, res) => {
  const { invitationId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(invitationId)) {
    res.status(404);
    throw new Error('Invitation not found: Invalid ID');
  }

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    res.status(404);
    throw new Error('Invitation not found');
  }

  // Access Control: Only the invited user can accept
  if (invitation.invitedUser.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized: Only the invited user can accept this invitation');
  }

  // State check: Must be pending
  if (invitation.status !== 'pending') {
    res.status(400);
    throw new Error(`Invitation has already been ${invitation.status}`);
  }

  const project = await Project.findById(invitation.project);
  if (!project) {
    res.status(404);
    throw new Error('Project associated with this invitation was not found or has been deleted');
  }

  // Add user to project members if not already member
  const isAlreadyMember = project.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isAlreadyMember) {
    project.members.push(req.user._id);
    await project.save();
  }

  invitation.status = 'accepted';
  await invitation.save();

  // Automatically notify project owner that invitation was accepted
  await createNotification({
    recipient: project.owner,
    sender: req.user._id,
    project: project._id,
    type: 'member_added',
    message: `${req.user.fullName || req.user.username} accepted your invitation to join "${project.name || project.title}"`,
  });

  const populatedProject = await Project.findById(project._id)
    .populate('owner', SAFE_USER_FIELDS)
    .populate('members', SAFE_USER_FIELDS);

  // Real-time project broadcast
  emitToProject(project._id, 'member_added', {
    user: req.user,
    projectId: project._id,
    project: populatedProject,
  });

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: project._id,
    action: 'invitation_accepted',
    entityType: 'invitation',
    entityId: invitation._id,
    description: `${req.user.fullName || req.user.username} accepted the project invitation`,
    metadata: { userId: req.user._id, projectId: project._id },
  });

  const populatedInvitation = await Invitation.findById(invitation._id)
    .populate('project', '_id id name title category color status description')
    .populate('invitedBy', SAFE_USER_FIELDS)
    .populate('invitedUser', SAFE_USER_FIELDS);

  res.status(200).json({
    success: true,
    message: `Invitation accepted! You have joined "${project.name || project.title}".`,
    project: populatedProject,
    invitation: populatedInvitation,
  });
});

/**
 * @desc    Reject a project invitation
 * @route   POST /api/projects/invitations/:invitationId/reject
 * @access  Private (Invited user only)
 */
export const rejectInvitation = asyncHandler(async (req, res) => {
  const { invitationId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(invitationId)) {
    res.status(404);
    throw new Error('Invitation not found: Invalid ID');
  }

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    res.status(404);
    throw new Error('Invitation not found');
  }

  // Access Control: Only the invited user can reject
  if (invitation.invitedUser.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized: Only the invited user can reject this invitation');
  }

  // State check: Must be pending
  if (invitation.status !== 'pending') {
    res.status(400);
    throw new Error(`Invitation has already been ${invitation.status}`);
  }

  invitation.status = 'rejected';
  await invitation.save();

  // Record activity log
  await createActivityLog({
    user: req.user._id,
    project: invitation.project,
    action: 'invitation_rejected',
    entityType: 'invitation',
    entityId: invitation._id,
    description: `${req.user.fullName || req.user.username} declined the project invitation`,
    metadata: { userId: req.user._id, projectId: invitation.project },
  });

  const populatedInvitation = await Invitation.findById(invitation._id)
    .populate('project', '_id id name title category color status description')
    .populate('invitedBy', SAFE_USER_FIELDS)
    .populate('invitedUser', SAFE_USER_FIELDS);

  res.status(200).json({
    success: true,
    message: 'Invitation declined',
    invitation: populatedInvitation,
  });
});
