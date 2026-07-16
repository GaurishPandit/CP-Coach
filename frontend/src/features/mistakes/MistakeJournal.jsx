import React, { useState } from 'react';
import {
  useMistakesList,
  useMistakeStats,
  useCreateMistake,
  useDeleteMistake,
} from '../../hooks/useMistakes';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { motion, AnimatePresence } from 'framer-motion';
import './MistakeJournal.css';

const CATEGORIES = [
  'Incorrect Algorithm',
  'Implementation Error',
  'Corner Case Missed',
  'Time Limit Exceeded',
  'Memory Limit Exceeded',
  'Precision/Overflow Error',
  'Misread Problem',
];

const MistakeJournal = () => {
  const [filterCategory, setFilterCategory] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    contestId: '',
    problemIndex: '',
    category: CATEGORIES[0],
    notes: '',
    confidence: '3',
    timeTaken: '',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Queries & Mutations
  const { data: mistakes, isLoading: listLoading, error: listError } = useMistakesList(filterCategory);
  const { data: stats, isLoading: statsLoading } = useMistakeStats();
  const createMutation = useCreateMistake();
  const deleteMutation = useDeleteMistake();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg('');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const { contestId, problemIndex, category, notes, confidence, timeTaken } = formData;

    if (!contestId || !problemIndex || !category || !confidence || !timeTaken) {
      setErrorMsg('Please enter all required fields.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');

    try {
      await createMutation.mutateAsync({
        contestId: Number(contestId),
        problemIndex: problemIndex.trim(),
        category,
        notes,
        confidence: Number(confidence),
        timeTaken: Number(timeTaken),
      });

      setSuccessMsg(`Mistake logged successfully for problem ${contestId}${problemIndex.toUpperCase()}!`);
      // Reset form
      setFormData({
        contestId: '',
        problemIndex: '',
        category: CATEGORIES[0],
        notes: '',
        confidence: '3',
        timeTaken: '',
      });
      setShowAddForm(false);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to log mistake. Verify problem coordinates.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this mistake log?')) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (err) {
        alert(`Failed to delete: ${err.message}`);
      }
    }
  };

  const renderConfidenceStars = (val) => {
    return '★'.repeat(val) + '☆'.repeat(5 - val);
  };

  if (listError) {
    return (
      <div className="alert alert-danger">
        Error loading Mistake Journal: {listError.message}
      </div>
    );
  }

  return (
    <div className="mistake-journal-container">
      <div className="flex justify-between align-center flex-wrap gap-2">
        <div>
          <h1>📝 Mistake Journal</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Log and review conceptual errors to avoid repeating them in future contests.
          </p>
        </div>

        <button 
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? 'Cancel Logging' : 'Log A New Mistake'}
        </button>
      </div>

      {successMsg && (
        <div className="alert alert-success mt-2">
          {successMsg}
        </div>
      )}

      {/* Logging Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card mt-2 logging-form-panel"
          >
            <h3 style={{ marginBottom: '1.25rem' }}>Log New Concept Error</h3>
            {errorMsg && (
              <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
                {errorMsg}
              </div>
            )}
            <form onSubmit={handleFormSubmit} className="mistake-form-grid">
              <div className="form-group">
                <label className="form-label">Contest ID *</label>
                <input
                  type="number"
                  name="contestId"
                  className="form-input"
                  placeholder="e.g. 1800"
                  value={formData.contestId}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Problem Index *</label>
                <input
                  type="text"
                  name="problemIndex"
                  className="form-input"
                  placeholder="e.g. B"
                  value={formData.problemIndex}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mistake Category *</label>
                <select
                  name="category"
                  className="form-input"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Confidence (1-5) *</label>
                <select
                  name="confidence"
                  className="form-input"
                  value={formData.confidence}
                  onChange={handleInputChange}
                  required
                >
                  <option value="1">1 - Extremely Confused</option>
                  <option value="2">2 - Weak Understanding</option>
                  <option value="3">3 - Decent Grip</option>
                  <option value="4">4 - Very Confident</option>
                  <option value="5">5 - Fully Mastered</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Time Spent (minutes) *</label>
                <input
                  type="number"
                  name="timeTaken"
                  className="form-input"
                  placeholder="e.g. 45"
                  value={formData.timeTaken}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label">Notes & Analysis</label>
                <textarea
                  name="notes"
                  className="form-input text-area-input"
                  placeholder="Describe what went wrong, corner cases you missed, or complexity boundaries..."
                  rows="4"
                  value={formData.notes}
                  onChange={handleInputChange}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary full-width"
                disabled={createMutation.isPending}
                style={{ gridColumn: '1 / -1', marginTop: '0.5rem' }}
              >
                {createMutation.isPending ? 'Resolving problem & logging...' : 'Confirm Log Entry'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Aggregate Stats Cards */}
      {!statsLoading && stats && (
        <div className="stats-header-grid mt-3">
          <div className="glass-card flex justify-between align-center">
            <div>
              <span className="form-label" style={{ fontSize: '0.7rem' }}>Total Logged</span>
              <h2>{stats.summary.totalLogged} mistakes</h2>
            </div>
            <span style={{ fontSize: '1.75rem' }}>🗃️</span>
          </div>

          <div className="glass-card flex justify-between align-center">
            <div>
              <span className="form-label" style={{ fontSize: '0.7rem' }}>Avg Confidence</span>
              <h2 className="color-during">
                {stats.summary.avgConfidence ? stats.summary.avgConfidence.toFixed(1) : '—'} / 5.0
              </h2>
            </div>
            <span style={{ fontSize: '1.75rem' }}>🎯</span>
          </div>

          <div className="glass-card flex justify-between align-center">
            <div>
              <span className="form-label" style={{ fontSize: '0.7rem' }}>Avg Resolution Time</span>
              <h2 className="color-after">
                {stats.summary.avgTimeTaken ? Math.round(stats.summary.avgTimeTaken) : '—'} mins
              </h2>
            </div>
            <span style={{ fontSize: '1.75rem' }}>⏳</span>
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="filters-bar mt-3 flex justify-between align-center flex-wrap gap-2">
        <h3 style={{ fontSize: '1.1rem' }}>Log Archives</h3>
        <select
          className="form-input category-filter"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Mistakes List */}
      {listLoading ? (
        <div className="flex flex-col gap-2 mt-2">
          <LoadingSkeleton type="card" height="150px" count={3} />
        </div>
      ) : mistakes.length === 0 ? (
        <div className="mt-2">
          <EmptyState
            icon="📖"
            title="No mistake logs found"
            message={filterCategory ? `No logged errors matching "${filterCategory}".` : "You haven't logged any concept errors yet. Tap Log Mistake to document your first error."}
          />
        </div>
      ) : (
        <div className="mistakes-feed-list mt-2">
          {mistakes.map((m) => (
            <div key={m._id} className="glass-card mistake-feed-card flex flex-col gap-2">
              <div className="flex justify-between align-start">
                <div>
                  <h3 className="problem-title-link">
                    Problem {m.contestId}{m.problemIndex}: {m.problemName}
                  </h3>
                  <div className="flex gap-2 align-center mt-1 flex-wrap">
                    <span className="category-tag">{m.category}</span>
                    {m.rating && <span className="difficulty-tag">Rating: {m.rating}</span>}
                    <span className="time-tag">⏱️ {m.timeTaken}m</span>
                  </div>
                </div>

                <div className="flex flex-col align-end gap-1">
                  <span className="confidence-label">Confidence</span>
                  <span className="stars-indicator" title={`Level ${m.confidence}`}>
                    {renderConfidenceStars(m.confidence)}
                  </span>
                  <button 
                    className="delete-log-btn"
                    onClick={() => handleDelete(m._id)}
                  >
                    Remove Log
                  </button>
                </div>
              </div>

              {m.notes && (
                <div className="mistake-notes-block">
                  <strong>Analysis Notes:</strong>
                  <p>{m.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MistakeJournal;
