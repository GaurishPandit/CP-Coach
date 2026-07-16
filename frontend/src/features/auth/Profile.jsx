import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [cfHandle, setCfHandle] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (user && user.cfHandle) {
      setCfHandle(user.cfHandle);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await updateProfile(cfHandle.trim());
      setSuccessMsg('Profile updated successfully!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile handle.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ maxWidth: '600px', margin: '0 auto' }}
    >
      <h2 style={{ marginBottom: '1.5rem', fontWeight: 700 }}>Profile Settings</h2>

      {errorMsg && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem' }}>
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <span>{successMsg}</span>
        </div>
      )}

      <div className="glass-card flex flex-col gap-3">
        <div className="form-group">
          <label className="form-label">Email Account</label>
          <input
            type="email"
            className="form-input"
            value={user ? user.email : ''}
            disabled
            style={{ opacity: 0.7 }}
          />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Account email cannot be modified.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <div className="form-group">
            <label className="form-label" htmlFor="cf-handle">Codeforces Handle</label>
            <input
              id="cf-handle"
              type="text"
              className="form-input"
              value={cfHandle}
              onChange={(e) => {
                setCfHandle(e.target.value);
                if (errorMsg) setErrorMsg('');
                if (successMsg) setSuccessMsg('');
              }}
              placeholder="e.g. Tourist"
              disabled={loading}
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Entering a handle binds your Codeforces profile and fetches your ratings and submissions.
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ alignSelf: 'flex-start', minWidth: '150px' }}
            disabled={loading || (user && user.cfHandle === cfHandle.trim())}
          >
            {loading ? 'Verifying Handle...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="glass-card mt-3">
        <h3 style={{ marginBottom: '1rem', color: 'var(--color-secondary)' }}>How Handle Sync Works</h3>
        <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
          Once your Codeforces handle is saved, CP Coach caches your submission history locally. 
          The dashboard compiles your solved streak, topic strengths, and weak concepts. 
          The revision scheduler scans your unsolved and solved contest history to prompt upsolving orders 
          and schedules timed reviews using the SM-2 spaced repetition algorithm.
        </p>
      </div>
    </motion.div>
  );
};

export default Profile;
