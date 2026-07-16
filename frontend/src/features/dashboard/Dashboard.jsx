import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useCFProfile, useCFSync } from '../../hooks/useCodeforces';
import { useAnalytics } from '../../hooks/useAnalytics';
import StatCard from '../../components/StatCard';
import SectionCard from '../../components/SectionCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import RatingChart from './RatingChart';
import TopicChart from './TopicChart';
import MonthlyActivityChart from './MonthlyActivityChart';
import DifficultyChart from './DifficultyChart';
import './Dashboard.css';

const getRankColor = (rank) => {
  if (!rank) return 'var(--text-muted)';
  const r = rank.toLowerCase();
  if (r.includes('legendary') || r.includes('international grandmaster')) return '#ff0000';
  if (r.includes('grandmaster')) return '#ff0000';
  if (r.includes('master')) return '#ff8c00';
  if (r.includes('candidate')) return '#aa00aa';
  if (r.includes('expert')) return '#0000ff';
  if (r.includes('specialist')) return '#03a89e';
  if (r.includes('pupil')) return '#008000';
  return 'var(--cf-newbie)';
};

const SkeletonDashboard = () => (
  <div className="dashboard-grid">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="glass-card stat-skeleton">
        <LoadingSkeleton type="text" style={{ width: '40%', height: '0.75rem' }} />
        <LoadingSkeleton type="title" style={{ width: '60%', height: '2rem', marginTop: '0.5rem' }} />
        <LoadingSkeleton type="text" style={{ width: '50%', height: '0.75rem', marginTop: '0.4rem' }} />
      </div>
    ))}
    <div className="glass-card chart-skeleton" style={{ gridColumn: '1 / -1' }}>
      <LoadingSkeleton type="title" style={{ width: '200px' }} />
      <LoadingSkeleton type="card" height="260px" style={{ marginTop: '1rem' }} />
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [syncMsg, setSyncMsg] = useState('');

  const { data: cfData } = useCFProfile(!!user?.cfHandle);
  const { data: analytics, isLoading, error, refetch } = useAnalytics();
  const syncMutation = useCFSync();

  const handleSync = async () => {
    setSyncMsg('');
    try {
      const result = await syncMutation.mutateAsync();
      setSyncMsg(result.message);
      refetch();
    } catch (err) {
      setSyncMsg(`Sync failed: ${err.message}`);
    }
  };

  // No handle bound
  if (!user?.cfHandle) {
    return (
      <div className="dashboard-no-handle">
        <EmptyState
          icon="🏆"
          title="Connect Your Codeforces Profile"
          message="Bind your Codeforces handle to unlock rating charts, topic analysis, streak tracking, and personalized practice queues."
          actionText="Go to Profile Settings"
          onAction={() => navigate('/profile')}
        />
      </div>
    );
  }

  const info = cfData?.userInfo;
  const ratingHistory = analytics?.ratingHistory || [];

  return (
    <motion.div className="dashboard-root" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* Header */}
      <div className="dashboard-header-row">
        <div>
          <h1 className="dashboard-title">
            {info?.handle
              ? <><span style={{ color: getRankColor(info.rank) }}>@{info.handle}</span></>
              : 'Dashboard'}
          </h1>
          <p className="dashboard-subtitle">
            {info?.rank
              ? <span style={{ color: getRankColor(info.rank), fontWeight: 600 }}>{info.rank}</span>
              : 'Sync to load your stats'}
          </p>
        </div>
        <button
          className="btn btn-secondary sync-btn"
          onClick={handleSync}
          disabled={syncMutation.isPending}
        >
          <span>{syncMutation.isPending ? '⏳' : '🔄'}</span>
          {syncMutation.isPending ? 'Syncing…' : 'Sync'}
        </button>
      </div>

      {syncMsg && (
        <div className={`alert ${syncMsg.includes('fail') ? 'alert-danger' : 'alert-success'}`}>
          {syncMsg}
        </div>
      )}

      {error && (
        <div className="alert alert-danger">
          Analytics error: {error.message}
          <button className="btn btn-secondary btn-sm" style={{ marginLeft: '1rem' }} onClick={refetch}>Retry</button>
        </div>
      )}

      {isLoading ? (
        <SkeletonDashboard />
      ) : (
        <>
          {/* ── Stat Cards ─────────────────────────────────────── */}
          <div className="dashboard-grid">
            <StatCard
              icon="⚡" label="Current Rating"
              value={info?.rating ?? '—'}
              sub={info?.rank || 'Unrated'}
              accent={getRankColor(info?.rank)}
              delay={0}
            />
            <StatCard
              icon="🏅" label="Max Rating"
              value={info?.maxRating ?? '—'}
              sub={`Peak: ${info?.maxRank || 'Unrated'}`}
              accent={getRankColor(info?.maxRank)}
              delay={0.05}
            />
            <StatCard
              icon="✅" label="Problems Solved"
              value={analytics?.solvedStats?.totalSolved ?? '—'}
              sub={`Avg rating: ${analytics?.solvedStats?.avgRating ?? '—'}`}
              accent="var(--color-success)"
              delay={0.1}
            />
            <StatCard
              icon="🔥" label="Current Streak"
              value={analytics?.streaks?.currentStreak != null ? `${analytics.streaks.currentStreak}d` : '—'}
              sub={`Longest: ${analytics?.streaks?.longestStreak ?? '—'} days`}
              accent="var(--color-warning)"
              delay={0.15}
            />
            <StatCard
              icon="🎯" label="Avg Contest Rank"
              value={analytics?.avgContestRank ?? '—'}
              sub={`Over ${ratingHistory.length} contests`}
              delay={0.2}
            />
            <StatCard
              icon="📚" label="Most Practiced"
              value={analytics?.mostPracticedTopic?.tag ?? '—'}
              sub={analytics?.mostPracticedTopic ? `${analytics.mostPracticedTopic.attempts} attempts` : ''}
              accent="var(--color-secondary)"
              delay={0.25}
            />
          </div>

          {/* ── Rating Chart ────────────────────────────────────── */}
          <SectionCard
            title="Rating Progression"
            subtitle={`${ratingHistory.length} contests`}
            delay={0.3}
          >
            <RatingChart data={ratingHistory} />
          </SectionCard>

          {/* ── Two-column charts ───────────────────────────────── */}
          <div className="dashboard-two-col">
            <SectionCard
              title="Monthly Activity"
              subtitle="Problems solved per month (last 12)"
              delay={0.35}
            >
              <MonthlyActivityChart data={analytics?.solvedByMonth} />
            </SectionCard>

            <SectionCard
              title="Difficulty Distribution"
              subtitle="Unique solved problems by rating bucket"
              delay={0.4}
            >
              <DifficultyChart data={analytics?.difficultyDistribution} />
            </SectionCard>
          </div>

          {/* ── Topic analysis ──────────────────────────────────── */}
          <SectionCard
            title="Topic Mastery — Fail Rate"
            subtitle="Higher % = needs more practice"
            delay={0.45}
          >
            <TopicChart data={analytics?.topicStats} />
          </SectionCard>

          {/* ── Weak Topics ─────────────────────────────────────── */}
          {analytics?.weakTopics?.length > 0 && (
            <SectionCard title="⚠️ Weak Topics" subtitle="Fail rate > 30%" delay={0.5}>
              <div className="weak-topic-grid">
                {analytics.weakTopics.map((t, i) => (
                  <motion.div
                    key={t.tag}
                    className="weak-topic-chip"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + i * 0.04 }}
                  >
                    <span className="chip-tag">{t.tag}</span>
                    <span className="chip-rate" style={{
                      color: t.failRatio > 60 ? 'var(--color-danger)' : 'var(--color-warning)'
                    }}>
                      {t.failRatio}% fail
                    </span>
                    <span className="chip-attempts">{t.attempts} attempts</span>
                  </motion.div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* ── Strong Topics ───────────────────────────────────── */}
          {analytics?.strongTopics?.length > 0 && (
            <SectionCard title="💪 Strong Topics" subtitle="Fail rate ≤ 20%" delay={0.55}>
              <div className="weak-topic-grid">
                {analytics.strongTopics.map((t, i) => (
                  <motion.div
                    key={t.tag}
                    className="weak-topic-chip strong"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.55 + i * 0.04 }}
                  >
                    <span className="chip-tag">{t.tag}</span>
                    <span className="chip-rate" style={{ color: 'var(--color-success)' }}>
                      {t.failRatio}% fail
                    </span>
                    <span className="chip-attempts">{t.solved}/{t.attempts} solved</span>
                  </motion.div>
                ))}
              </div>
            </SectionCard>
          )}
        </>
      )}
    </motion.div>
  );
};

export default Dashboard;
