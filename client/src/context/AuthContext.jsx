import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, registerUser, getMe, logoutUser } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Restore authenticated session on page load/refresh
  useEffect(() => {
    const loadCurrentUser = async () => {
      const savedToken = localStorage.getItem('token');
      if (!savedToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const data = await getMe();
        if (data && data.user) {
          setUser(data.user);
        } else {
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.warn('Session verification failed:', err.message);
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadCurrentUser();
  }, []);

  /**
   * Real user login via backend API
   */
  const login = async (email, password, rememberMe = false) => {
    setAuthError(null);
    try {
      const data = await loginUser({ email, password });
      if (data && data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return { success: true, user: data.user };
      }
      throw new Error('Invalid response from authentication server');
    } catch (err) {
      const message = err.message || 'Login failed. Please check your credentials.';
      setAuthError(message);
      throw err;
    }
  };

  /**
   * Real user registration via backend API
   */
  const register = async (userData) => {
    setAuthError(null);
    try {
      const payload = {
        fullName: userData.fullName || userData.name,
        username: userData.username,
        email: userData.email,
        password: userData.password,
      };

      const data = await registerUser(payload);
      if (data && data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return { success: true, user: data.user };
      }
      throw new Error('Registration failed to return authentication token');
    } catch (err) {
      const message = err.message || 'Registration failed. Please check your inputs.';
      setAuthError(message);
      throw err;
    }
  };

  /**
   * Logout user and clear tokens
   */
  const logout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      setAuthError(null);
    }
  };

  /**
   * Update profile fields locally and preserve state
   */
  const updateProfile = (updatedFields) => {
    setUser((prev) => ({ ...prev, ...updatedFields }));
  };

  const isAuthenticated = Boolean(user && token);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        authError,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
