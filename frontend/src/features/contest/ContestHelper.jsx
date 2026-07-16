import React, { useState } from 'react';
import { useContestList, useContestAnalysis } from '../../hooks/useContest';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';
import { motion, AnimatePresence } from 'framer-motion';
import './ContestHelper.css';

const ContestHelper = () => {
  const [selectedContestId, setSelectedContestId] = useState('');
  
  // Queries
  const { data: contests, isLoading: listLoading, error: listError } = useContestList();
  const { data: analysis, isLoading: analysisLoading, error: analysisError, refetch } = useContestAnalysis(selectedContestId);

  const handleContestChange = (e) => {
    setSelectedContestId(e.target.value);
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'solved_during':
        return 'Solved In Contest';
      case 'solved_after':
        return 'Upsolved (After)';
      case 'unsolved':
      default:
        return 'Unsolved';
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'solved_during':
        return 'status-during';
      case 'solved_after':
        return 'status-after';
      case 'unsolved':
      default:
        return 'status-unsolved';
    }
  };

  if (listLoading) {
    return (
      <div className="contest-helper-container">
        <h1>Contest Helper</h1>
        <div className="glass-card mt-2">
          <LoadingSkeleton type="text" count={2} />
        </div>
      </div>
    );
  }

  if (listError) {
    return (
      <ErrorState 
        title="Failed to Load Contests" 
        message={listError.message} 
      />
    );
  }

  return (
    <div className="contest-helper-container">
      <div className="flex justify-between align-center flex-wrap gap-2">
        <div>
          <h1>🏆 Contest Helper</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Select a Codeforces round to see solved problems, upsolve recommendations, and similar practice queues.
          </p>
        </div>

        {/* Contest Selector */}
        <div className="selector-group">
          <select 
            className="form-input selector-dropdown" 
            value={selectedContestId} 
            onChange={handleContestChange}
          >
            <option value="">-- Choose a Contest --</option>
            {contests.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (CF-{c.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!selectedContestId ? (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="glass-card text-center mt-3"
            style={{ padding: '3.5rem' }}
          >
            <span style={{ fontSize: '3rem' }}>🎯</span>
            <h2 className="mt-1">No Contest Selected</h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '450px', margin: '0.5rem auto 0' }}>
              Please select a Codeforces round from the dropdown menu above to analyze your performance and get recommended upsolve tasks.
            </p>
          </motion.div>
        ) : analysisLoading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex flex-col gap-2"
          >
            <LoadingSkeleton type="card" height="120px" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
              <LoadingSkeleton type="card" height="300px" />
              <LoadingSkeleton type="card" height="300px" />
            </div>
          </motion.div>
        ) : analysisError ? (
          <motion.div key="error" className="mt-3">
            <ErrorState 
              title="Contest Analysis Error" 
              message={analysisError.message} 
              onRetry={refetch}
            />
          </motion.div>
        ) : (
          <motion.div
            key="analysis"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex flex-col gap-3"
          >
            {/* Contest Header Details */}
            <div className="glass-card contest-info-card flex justify-between align-center flex-wrap gap-2">
              <div>
                <h2>{analysis.contest.name}</h2>
                <div className="flex gap-2 mt-1" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <span>Contest ID: <strong>{analysis.contest.id}</strong></span>
                  <span>•</span>
                  <span>Duration: <strong>{(analysis.contest.durationSeconds / 3600).toFixed(1)} hrs</strong></span>
                  <span>•</span>
                  <span>Format: <strong>{analysis.contest.type}</strong></span>
                </div>
              </div>
              <a 
                href={`https://codeforces.com/contest/${analysis.contest.id}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="btn btn-primary"
              >
                Go to Contest Page ↗
              </a>
            </div>

            {/* Performance Summary Cards */}
            <div className="contest-stats-grid">
              <div className="glass-card flex flex-col align-center text-center gap-1">
                <span className="form-label" style={{ fontSize: '0.7rem' }}>Total Problems</span>
                <span className="stats-number">{analysis.summary.total}</span>
              </div>
              
              <div className="glass-card flex flex-col align-center text-center gap-1">
                <span className="form-label" style={{ fontSize: '0.7rem' }}>Solved in Contest</span>
                <span className="stats-number color-during">{analysis.summary.solvedDuring}</span>
              </div>

              <div className="glass-card flex flex-col align-center text-center gap-1">
                <span className="form-label" style={{ fontSize: '0.7rem' }}>Upsolved After</span>
                <span className="stats-number color-after">{analysis.summary.solvedAfter}</span>
              </div>

              <div className="glass-card flex flex-col align-center text-center gap-1">
                <span className="form-label" style={{ fontSize: '0.7rem' }}>Still Unsolved</span>
                <span className="stats-number color-unsolved">{analysis.summary.unsolved}</span>
              </div>
            </div>

            {/* Problems Grid & Upsolving Orders */}
            <div className="contest-details-layout">
              {/* Left Column: Problem Grid */}
              <div className="glass-card contest-problems-panel">
                <h3 style={{ marginBottom: '1.25rem' }}>Problem List</h3>
                <div className="table-responsive">
                  <table className="contest-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Problem Name</th>
                        <th>Rating</th>
                        <th>Status</th>
                        <th>Attempts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.problems.map((p) => (
                        <tr key={p.index}>
                          <td style={{ fontWeight: 600 }}>{p.index}</td>
                          <td>
                            <div className="flex flex-col">
                              <a 
                                href={`https://codeforces.com/contest/${analysis.contest.id}/problem/${p.index}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="problem-link"
                              >
                                {p.name}
                              </a>
                              <div className="problem-tags-row">
                                {p.tags.map((t) => (
                                  <span key={t} className="tag-chip">{t}</span>
                                ))}
                              </div>
                            </div>
                          </td>
                          <td>{p.rating ? <strong>{p.rating}</strong> : '—'}</td>
                          <td>
                            <span className={`status-badge ${getStatusClass(p.status)}`}>
                              {getStatusLabel(p.status)}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {p.attempts > 0 ? (
                              <span className={p.status === 'unsolved' ? 'color-unsolved' : ''}>
                                {p.attempts}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>0</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right Column: Upsolve Order & Practice */}
              <div className="flex flex-col gap-3 contest-sidebar-panel">
                {/* Recommended Upsolve Order */}
                <div className="glass-card">
                  <h3 style={{ marginBottom: '1rem', color: 'var(--color-primary)' }}>💡 Recommended Upsolve Order</h3>
                  {analysis.upsolveOrder.length === 0 ? (
                    <div className="text-center" style={{ padding: '1rem 0' }}>
                      <span style={{ fontSize: '2rem' }}>🎉</span>
                      <p className="mt-1" style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                        All Problems Solved!
                      </p>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        Excellent job! You have completely solved this contest.
                      </p>
                    </div>
                  ) : (
                    <div className="upsolve-list">
                      {analysis.upsolveOrder.map((p, index) => (
                        <div key={p.index} className="upsolve-item flex align-center gap-2">
                          <span className="upsolve-index">{index + 1}</span>
                          <div className="flex-1">
                            <a 
                              href={`https://codeforces.com/contest/${analysis.contest.id}/problem/${p.index}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontWeight: 600 }}
                            >
                              Problem {p.index}: {p.name}
                            </a>
                            <div className="flex gap-1 mt-1" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              <span>Rating: <strong>{p.rating || 'N/A'}</strong></span>
                              <span>•</span>
                              <span>Attempts: {p.attempts}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Similar Practice recommendations */}
                <div className="glass-card">
                  <h3 style={{ marginBottom: '1rem', color: 'var(--color-secondary)' }}>🎯 Similar Practice Problems</h3>
                  {analysis.practiceRecommendations.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      No practice recommendations available. Upsolve your current contest problems to trigger suggestions.
                    </p>
                  ) : (
                    <div className="practice-list">
                      {analysis.practiceRecommendations.map((p) => (
                        <div key={`${p.contestId}-${p.index}`} className="practice-item">
                          <a 
                            href={p.url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="practice-name"
                          >
                            {p.contestId}{p.index}. {p.name}
                          </a>
                          <div className="flex justify-between align-center mt-1" style={{ fontSize: '0.75rem' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Rating: <strong>{p.rating}</strong></span>
                            <span className="practice-tag-badge">{p.tags[0] || 'CP'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContestHelper;
