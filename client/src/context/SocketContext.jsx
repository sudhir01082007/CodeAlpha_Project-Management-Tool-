import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // If user is unauthenticated or token is removed (e.g. on logout), cleanly disconnect
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        console.log('⚡ [SocketContext] User logged out, disconnecting socket');
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Determine backend server URL
    const baseUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
        : (import.meta.env.PROD && typeof window !== 'undefined'
            ? window.location.origin
            : 'http://localhost:5000'));

    // If socket is already connected with this token, do not reconnect unnecessarily
    if (socketRef.current && socketRef.current.connected) {
      return;
    }

    // Cleanup previous instance if any
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    // Initialize authenticated socket connection
    const newSocket = io(baseUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      autoConnect: true,
    });

    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      console.log('⚡ [SocketContext] Socket connected successfully, ID:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('⚡ [SocketContext] Socket disconnected:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.warn('⚡ [SocketContext] Socket connection error:', err.message);
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [token, isAuthenticated]);

  /**
   * Helper to safely join a project room
   */
  const joinProject = useCallback((projectId, callback) => {
    if (socketRef.current && socketRef.current.connected && projectId) {
      socketRef.current.emit('join_project', projectId, (res) => {
        if (typeof callback === 'function') callback(res);
      });
    }
  }, []);

  /**
   * Helper to safely leave a project room
   */
  const leaveProject = useCallback((projectId, callback) => {
    if (socketRef.current && socketRef.current.connected && projectId) {
      socketRef.current.emit('leave_project', projectId, (res) => {
        if (typeof callback === 'function') callback(res);
      });
    }
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        joinProject,
        leaveProject,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketContext;
