import React, { createContext, useState, useEffect, useContext } from 'react';
import API from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load user profile on initial mount
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await API.get('/auth/profile');
        if (response.data?.success) {
          setUser(response.data.data);
        } else {
          // If response not successful, clear token
          localStorage.removeItem('token');
        }
      } catch (err) {
        console.error('Failed to load user profile on mount:', err.message);
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // Login handler
  const login = async (email, password) => {
    setError(null);
    try {
      const response = await API.post('/auth/login', { email, password });
      if (response.data?.success) {
        const { token, ...userData } = response.data.data;
        localStorage.setItem('token', token);
        setUser(userData);
        return response.data.data;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Register handler
  const register = async (email, password, cfHandle) => {
    setError(null);
    try {
      const payload = { email, password };
      if (cfHandle && cfHandle.trim()) {
        payload.cfHandle = cfHandle.trim();
      }
      
      const response = await API.post('/auth/register', payload);
      if (response.data?.success) {
        const { token, ...userData } = response.data.data;
        localStorage.setItem('token', token);
        setUser(userData);
        return response.data.data;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setError(null);
  };

  // Update profile handler (CF handle update)
  const updateProfile = async (cfHandle) => {
    setError(null);
    try {
      const response = await API.put('/auth/profile', { cfHandle });
      if (response.data?.success) {
        const { token, ...userData } = response.data.data;
        if (token) {
          localStorage.setItem('token', token);
        }
        setUser(userData);
        return response.data.data;
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    updateProfile,
    setError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use Auth
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
