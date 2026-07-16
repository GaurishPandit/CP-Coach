import React, { useState } from 'react';
import { Navigate, Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import './DashboardLayout.css';

const DashboardLayout = () => {
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();

  // Route protection
  if (!loading && !user) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return (
      <div className="layout-loading-screen">
        <div className="layout-spinner"></div>
        <p>Loading Workspace...</p>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/contest-helper', label: 'Contest Helper', icon: '🏆' },
    { path: '/revision-planner', label: 'Revision Planner', icon: '🔁' },
    { path: '/mistake-journal', label: 'Mistake Journal', icon: '📝' },
    { path: '/ai-coach', label: 'AI Coach', icon: '🤖' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  return (
    <div className="dashboard-layout-container">
      {/* Sidebar Navigation */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-brand-section">
          <div className="sidebar-logo">
            CP <span className="logo-accent">{sidebarOpen ? 'COACH' : ''}</span>
          </div>
          <button 
            className="sidebar-toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              title={item.label}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {sidebarOpen && (
            <div className="sidebar-user-info">
              <span className="user-email" title={user.email}>{user.email}</span>
              {user.cfHandle ? (
                <span className="user-handle badge-specialist">@{user.cfHandle}</span>
              ) : (
                <span className="user-no-handle" onClick={() => navigate('/profile')}>
                  ⚠️ Bind Handle
                </span>
              )}
            </div>
          )}
          <button className="btn btn-secondary btn-block logout-btn" onClick={handleLogout}>
            <span>🚪</span>
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="dashboard-main">
        {/* Banner if user has no CF handle */}
        {!user.cfHandle && (
          <div className="no-handle-banner">
            <span className="banner-icon">⚠️</span>
            <div className="banner-content">
              <h4>Codeforces Handle Not Bound</h4>
              <p>Bind your Codeforces handle on the profile page to sync your rating, contests, and analysis data.</p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/profile')}>
              Bind Now
            </button>
          </div>
        )}

        <header className="dashboard-header">
          <div className="header-breadcrumbs">
            {/* Breadcrumb can be updated based on route if necessary */}
            <span className="breadcrumb-current">CP Coach Portal</span>
          </div>
          <div className="header-user-status">
            {user.cfHandle && (
              <span className="header-cf-badge">
                Codeforces: <strong>{user.cfHandle}</strong>
              </span>
            )}
          </div>
        </header>

        <div className="dashboard-content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
