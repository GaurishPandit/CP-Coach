import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useRevisionToday,
  useRevisionAll,
  usePracticeQueue,
  useAddRevisionCard,
  useSubmitReview,
  useDeleteRevisionCard,
  useAutoImport,
} from '../../hooks/useRevision';
import SectionCard from '../../components/SectionCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import './RevisionPlanner.css';

// ─── Sub-components ──────────────────────────────────────────────────────────

const QUALITY_LABELS = [
  { q: 0, label: 'Blackout', color: '#dc2626', desc: 'Complete blank' },
  { q: 1, label: 'Wrong', color: '#ef4444', desc: 'Serious mistakes' },
  { q: 2, label: 'Almost', color: '#f97316', desc: 'Barely recalled' },
  { q: 3, label: 'Correct', color: '#eab308', desc: 'With difficulty' },
  { q: 4, label: 'Good', color: '#22c55e', desc: 'After hesitation' },
  { q: 5, label: 'Perfect', color: '#10b981', desc: 'Instant recall' },
];

const PRIORITY_COLOR = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };
const PRIORITY_BG = {
  high: 'rgba(239,68,68,0.08)',
  medium: 'rgba(245,158,11,0.08)',
  low: 'rgba(16,185,129,0.08)',
};

const getDaysUntil = (date) => {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return Math.round((d - now) / (1000 * 60 * 60 * 24));
};

const ReviewCard = ({ card, onReview, isReviewing }) => {
  const [revealed, setRevealed] = useState(false);
  const daysAgo = getDaysUntil(card.nextRevisionDate);

  return (
    <motion.div
      className="review-card glass-card"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      layout
    >
      <div className="review-card-header">
        <div className="review-card-meta">
          <a
            href={`https://codeforces.com/contest/${card.contestId}/problem/${card.problemIndex}`}
            target="_blank"
            rel="noopener noreferrer"
            className="review-card-title"
          >
            {card.contestId}{card.problemIndex}. {card.problemName}
          </a>
          <div className="review-card-badges">
            {card.rating && <span className="badge-rating">⭐ {card.rating}</span>}
            <span
              className="badge-priority"
              style={{ color: PRIORITY_COLOR[card.priority], background: PRIORITY_BG[card.priority] }}
            >
              {card.priority} priority
            </span>
            {daysAgo < 0 && (
              <span className="badge-overdue">{Math.abs(daysAgo)}d overdue</span>
            )}
          </div>
          {card.tags.length > 0 && (
            <div className="review-card-tags">
              {card.tags.slice(0, 4).map((t) => (
                <span key={t} className="tag-chip">{t}</span>
              ))}
            </div>
          )}
        </div>
        <div className="review-card-sm2">
          <span className="sm2-stat">Rep #{card.repetitions}</span>
          <span className="sm2-stat">EF {card.easeFactor.toFixed(2)}</span>
          <span className="sm2-stat">I={card.interval}d</span>
        </div>
      </div>

      {!revealed ? (
        <button className="btn btn-secondary reveal-btn" onClick={() => setRevealed(true)}>
          Review Problem →
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="quality-grid"
        >
          <p className="quality-prompt">How well did you recall the solution?</p>
          <div className="quality-buttons">
            {QUALITY_LABELS.map(({ q, label, color, desc }) => (
              <button
                key={q}
                className="quality-btn"
                style={{ '--btn-color': color }}
                onClick={() => onReview(card._id, q)}
                disabled={isReviewing}
                title={desc}
              >
                <span className="quality-score">{q}</span>
                <span className="quality-label">{label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

const RevisionPlanner = () => {
  const [activeTab, setActiveTab] = useState('today');
  const [addContestId, setAddContestId] = useState('');
  const [addProblemIndex, setAddProblemIndex] = useState('');
  const [addMsg, setAddMsg] = useState('');
  const [importMsg, setImportMsg] = useState('');

  const { data: todayCards = [], isLoading: todayLoading } = useRevisionToday();
  const { data: allCards = [], isLoading: allLoading } = useRevisionAll();
  const { data: practiceData, isLoading: practiceLoading } = usePracticeQueue();

  const addMutation = useAddRevisionCard();
  const reviewMutation = useSubmitReview();
  const deleteMutation = useDeleteRevisionCard();
  const importMutation = useAutoImport();

  const handleReview = async (id, quality) => {
    try {
      await reviewMutation.mutateAsync({ id, quality });
    } catch (err) {
      alert(`Review failed: ${err.message}`);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddMsg('');
    if (!addContestId || !addProblemIndex) return;
    try {
      await addMutation.mutateAsync({
        contestId: Number(addContestId),
        problemIndex: addProblemIndex.trim(),
      });
      setAddMsg('✅ Problem added to revision queue!');
      setAddContestId('');
      setAddProblemIndex('');
    } catch (err) {
      setAddMsg(`❌ ${err.message}`);
    }
  };

  const handleImport = async () => {
    setImportMsg('');
    try {
      const result = await importMutation.mutateAsync(20);
      setImportMsg(`✅ ${result.message}`);
    } catch (err) {
      setImportMsg(`❌ ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Remove this card from revision queue?')) {
      await deleteMutation.mutateAsync(id).catch((e) => alert(e.message));
    }
  };

  const dueCount = todayCards.length;
  const upcomingCount = allCards.filter((c) => getDaysUntil(c.nextRevisionDate) > 0).length;

  return (
    <div className="revision-planner">
      {/* Header */}
      <div className="rp-header">
        <div>
          <h1>🔁 Revision Planner</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Spaced repetition (SM-2) scheduler — review problems at scientifically optimized intervals.
          </p>
        </div>
        <div className="tabs-bar">
          <button className={`tab-btn ${activeTab === 'today' ? 'active' : ''}`} onClick={() => setActiveTab('today')}>
            Today {dueCount > 0 && <span className="tab-badge">{dueCount}</span>}
          </button>
          <button className={`tab-btn ${activeTab === 'schedule' ? 'active' : ''}`} onClick={() => setActiveTab('schedule')}>
            All Cards
          </button>
          <button className={`tab-btn ${activeTab === 'practice' ? 'active' : ''}`} onClick={() => setActiveTab('practice')}>
            Practice Queue
          </button>
        </div>
      </div>

      {/* Summary row */}
      <div className="rp-summary-row">
        <div className="glass-card rp-stat-tile">
          <span className="rp-stat-icon">📅</span>
          <div>
            <div className="rp-stat-val">{dueCount}</div>
            <div className="rp-stat-label">Due Today</div>
          </div>
        </div>
        <div className="glass-card rp-stat-tile">
          <span className="rp-stat-icon">📦</span>
          <div>
            <div className="rp-stat-val">{allCards.length}</div>
            <div className="rp-stat-label">Total Cards</div>
          </div>
        </div>
        <div className="glass-card rp-stat-tile">
          <span className="rp-stat-icon">⏳</span>
          <div>
            <div className="rp-stat-val">{upcomingCount}</div>
            <div className="rp-stat-label">Upcoming</div>
          </div>
        </div>
        <div className="glass-card rp-stat-tile rp-import-tile">
          <div className="flex flex-col gap-1">
            <button
              className="btn btn-secondary"
              onClick={handleImport}
              disabled={importMutation.isPending}
              style={{ fontSize: '0.85rem' }}
            >
              {importMutation.isPending ? '⏳ Importing…' : '⬇️ Auto-Import Solved'}
            </button>
            {importMsg && <span style={{ fontSize: '0.8rem', color: importMsg.includes('✅') ? 'var(--color-success)' : 'var(--color-danger)' }}>{importMsg}</span>}
          </div>
        </div>
      </div>

      {/* Add Card Form */}
      <SectionCard title="Add Problem to Queue" delay={0.1}>
        <form className="add-card-form" onSubmit={handleAdd}>
          <div className="form-group">
            <label className="form-label">Contest ID</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g. 1800"
              value={addContestId}
              onChange={(e) => setAddContestId(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Problem Index</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. C"
              value={addProblemIndex}
              onChange={(e) => setAddProblemIndex(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ alignSelf: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Adding…' : '+ Add Card'}
            </button>
          </div>
        </form>
        {addMsg && (
          <p style={{ fontSize: '0.85rem', color: addMsg.includes('✅') ? 'var(--color-success)' : 'var(--color-danger)', marginTop: '0.5rem' }}>
            {addMsg}
          </p>
        )}
      </SectionCard>

      <AnimatePresence mode="wait">
        {/* ── TAB: Today ─────────────────────────────────────── */}
        {activeTab === 'today' && (
          <motion.div key="today" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {todayLoading ? (
              <LoadingSkeleton type="card" height="150px" />
            ) : todayCards.length === 0 ? (
              <EmptyState
                icon="🎉"
                title="All caught up!"
                message="No revisions due today. Check back tomorrow or add new problems to your queue."
              />
            ) : (
              <div className="review-cards-list">
                <p className="review-intro">
                  <strong style={{ color: 'var(--color-primary)' }}>{dueCount}</strong> problem{dueCount !== 1 ? 's' : ''} due — rate your recall to schedule the next review.
                </p>
                <AnimatePresence>
                  {todayCards.map((card) => (
                    <ReviewCard
                      key={card._id}
                      card={card}
                      onReview={handleReview}
                      isReviewing={reviewMutation.isPending}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}

        {/* ── TAB: All Cards ─────────────────────────────────── */}
        {activeTab === 'schedule' && (
          <motion.div key="schedule" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {allLoading ? (
              <LoadingSkeleton type="card" height="120px" />
            ) : allCards.length === 0 ? (
              <EmptyState
                icon="📋"
                title="No revision cards yet"
                message="Add problems manually above or use Auto-Import to pull from your solved submissions."
              />
            ) : (
              <div className="all-cards-table-wrap glass-card">
                <table className="all-cards-table">
                  <thead>
                    <tr>
                      <th>Problem</th>
                      <th>Rating</th>
                      <th>Priority</th>
                      <th>Next Review</th>
                      <th>Interval</th>
                      <th>Reps</th>
                      <th>EF</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {allCards.map((card) => {
                      const days = getDaysUntil(card.nextRevisionDate);
                      return (
                        <tr key={card._id}>
                          <td>
                            <a
                              href={`https://codeforces.com/contest/${card.contestId}/problem/${card.problemIndex}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="problem-link"
                            >
                              {card.contestId}{card.problemIndex}. {card.problemName}
                            </a>
                          </td>
                          <td>{card.rating || '—'}</td>
                          <td>
                            <span
                              className="badge-priority"
                              style={{
                                color: PRIORITY_COLOR[card.priority],
                                background: PRIORITY_BG[card.priority],
                              }}
                            >
                              {card.priority}
                            </span>
                          </td>
                          <td>
                            {days < 0
                              ? <span style={{ color: 'var(--color-danger)' }}>{Math.abs(days)}d ago</span>
                              : days === 0
                              ? <span style={{ color: 'var(--color-warning)' }}>Today</span>
                              : <span style={{ color: 'var(--text-secondary)' }}>in {days}d</span>
                            }
                          </td>
                          <td>{card.interval}d</td>
                          <td>{card.repetitions}</td>
                          <td>{card.easeFactor.toFixed(2)}</td>
                          <td>
                            <button
                              className="delete-log-btn"
                              onClick={() => handleDelete(card._id)}
                              disabled={deleteMutation.isPending}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

        {/* ── TAB: Practice Queue ────────────────────────────── */}
        {activeTab === 'practice' && (
          <motion.div key="practice" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {practiceLoading ? (
              <LoadingSkeleton type="card" height="120px" />
            ) : (
              <>
                {practiceData?.weakTopics?.length > 0 && (
                  <div className="glass-card weak-topics-banner">
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Based on your weak topics:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {practiceData.weakTopics.map((t) => (
                        <span key={t} className="tag-chip tag-chip-accent">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
                {!practiceData?.data?.length ? (
                  <EmptyState
                    icon="🎯"
                    title="No practice suggestions"
                    message="Sync your Codeforces submissions so we can analyze your weak topics and generate a practice queue."
                  />
                ) : (
                  <div className="practice-grid">
                    {practiceData.data.map((p) => (
                      <motion.a
                        key={`${p.contestId}-${p.index}`}
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-card glass-card-interactive practice-problem-card"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <div className="practice-problem-header">
                          <span className="practice-problem-id">{p.contestId}{p.index}</span>
                          <span className="practice-rating">⭐ {p.rating}</span>
                        </div>
                        <p className="practice-problem-name">{p.name}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {p.tags.slice(0, 3).map((t) => (
                            <span key={t} className="tag-chip">{t}</span>
                          ))}
                        </div>
                      </motion.a>
                    ))}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RevisionPlanner;
