import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Notification from '../models/Notification.js';

let ioInstance = null;

/**
 * Access the active Socket.IO server instance
 */
export const getIO = () => ioInstance;

/**
 * Emit an event to a user's private room
 */
export const emitToUser = (userId, event, data) => {
  if (!ioInstance || !userId) return;
  const room = `user:${userId.toString()}`;
  ioInstance.to(room).emit(event, data);
};

/**
 * Emit an event to all members in a project room
 */
export const emitToProject = (projectId, event, data) => {
  if (!ioInstance || !projectId) return;
  const room = `project:${projectId.toString()}`;
  ioInstance.to(room).emit(event, data);
};

/**
 * Socket.IO Handler
 * Manages authenticated client connections, user rooms, and project rooms
 */
export const initializeSocket = (io) => {
  ioInstance = io;

  // 1. Socket Authentication Middleware (JWT Validation)
  io.use(async (socket, next) => {
    try {
      let token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization ||
        socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication error: Token required'));
      }

      if (typeof token === 'string' && token.startsWith('Bearer ')) {
        token = token.slice(7).trim();
      }

      const secret = process.env.JWT_SECRET || 'codealpha_super_secret_jwt_key_2026';
      let decoded;
      try {
        decoded = jwt.verify(token, secret);
      } catch (jwtErr) {
        return next(new Error('Authentication error: Invalid or expired token'));
      }

      const userId = decoded.id || decoded.userId || decoded._id;
      if (!userId) {
        return next(new Error('Authentication error: Invalid token payload'));
      }

      const user = await User.findById(userId).select('-password');
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      // Attach authenticated user to socket instance
      socket.user = user;
      next();
    } catch (err) {
      return next(new Error('Authentication error: ' + (err.message || 'Unauthorized')));
    }
  });

  // 2. Connection Handler
  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    const userRoom = `user:${userId}`;

    // Automatically join the user's private authenticated room
    socket.join(userRoom);
    console.log(`⚡ [Socket.IO] Authenticated user connected: ${socket.user.fullName || socket.user.username} (${userId}) on socket ${socket.id}`);

    // Prevent joining arbitrary user rooms (Security Requirement)
    socket.on('join_room', (roomName, callback) => {
      if (typeof roomName === 'string' && roomName.startsWith('user:')) {
        if (roomName !== userRoom) {
          const errMsg = 'Unauthorized: Cannot join another user private room';
          socket.emit('error', { message: errMsg });
          if (typeof callback === 'function') callback({ success: false, error: errMsg });
          return;
        }
      }
      socket.join(roomName);
      if (typeof callback === 'function') callback({ success: true, room: roomName });
    });

    // Join Project Room with strict authorization check
    socket.on('join_project', async (projectId, callback) => {
      try {
        if (!projectId) {
          const errMsg = 'Project ID is required';
          socket.emit('error', { message: errMsg });
          if (typeof callback === 'function') callback({ success: false, error: errMsg });
          return;
        }

        const project = await Project.findById(projectId);
        if (!project) {
          const errMsg = 'Project not found';
          socket.emit('error', { message: errMsg });
          if (typeof callback === 'function') callback({ success: false, error: errMsg });
          return;
        }

        const isOwner = project.owner && project.owner.toString() === userId;
        const isMember = Array.isArray(project.members) && project.members.some(
          (m) => (m._id || m).toString() === userId
        );

        if (!isOwner && !isMember) {
          const errMsg = 'Unauthorized: You are not a member of this project';
          socket.emit('error', { message: errMsg });
          if (typeof callback === 'function') callback({ success: false, error: errMsg });
          return;
        }

        const projectRoom = `project:${projectId.toString()}`;
        socket.join(projectRoom);
        console.log(`⚡ [Socket.IO] User ${userId} joined project room: ${projectRoom}`);

        if (typeof callback === 'function') {
          callback({ success: true, projectId, room: projectRoom });
        }
      } catch (err) {
        console.error('Error in join_project:', err.message);
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    // Leave Project Room
    socket.on('leave_project', (projectId, callback) => {
      if (projectId) {
        const projectRoom = `project:${projectId.toString()}`;
        socket.leave(projectRoom);
        console.log(`⚡ [Socket.IO] User ${userId} left project room: ${projectRoom}`);
        if (typeof callback === 'function') callback({ success: true, room: projectRoom });
      }
    });

    // Ping / test handler
    socket.on('ping_server', (data, callback) => {
      const response = {
        message: 'Socket.IO connection active',
        timestamp: new Date().toISOString(),
        userId: socket.user._id,
        received: data,
      };
      socket.emit('pong_client', response);
      if (typeof callback === 'function') callback(response);
    });

    // Disconnect event
    socket.on('disconnect', (reason) => {
      console.log(`⚡ [Socket.IO] User disconnected: ${userId} (reason: ${reason})`);
    });
  });
};

export default initializeSocket;
