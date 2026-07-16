import React, { useState } from 'react';
import { useAIHints, useAIEditorial, useAIRoadmap } from '../../hooks/useAICoach';
import { useAuth } from '../../context/AuthContext';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { motion, AnimatePresence } from 'framer-motion';
import './AICoach.css';

const AICoach = () => {
  const { user } = useAuth();
  
  // Tab states: 'console' (Hints/Editorial) or 'roadmap'
  const [activeTab, setActiveTab] = useState('console');
  
  // Console state
  const [contestId, setContestId] = useState('');
  const [problemIndex, setProblemIndex] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [aiData, setAIData] = useState(null);
  const [aiType, setAIType] = useState(''); // 'hints' or 'editorial'
  const [errorMsg, setErrorMsg] = useState('');

  // Roadmap trigger state
  const [roadmapTriggered, setRoadmapTriggered] = useState(false);

  // Hints Accordion reveals
  const [visibleHints, setVisibleHints] = useState({
    hint1: false,
    hint2: false,
    hint3: false,
  });

  // Queries & Mutations
  const hintsMutation = useAIHints();
  const editorialMutation = useAIEditorial();
  const { data: roadmap, isLoading: roadmapLoading, error: roadmapError, refetch: fetchRoadmap } = useAIRoadmap(roadmapTriggered);

  const handleConsoleSubmit = async (e, type) => {
    e.preventDefault();
    if (!contestId || !problemIndex) {
      setErrorMsg('Please enter both Contest ID and Problem Index.');
      return;
    }

    setErrorMsg('');
    setAIData(null);
    setAIType(type);
    
    // Reset hints accordion states
    setVisibleHints({ hint1: false, hint2: false, hint3: false });

    try {
      let data;
      if (type === 'hints') {
        data = await hintsMutation.mutateAsync({
          contestId: Number(contestId),
          problemIndex: problemIndex.trim(),
          problemStatement: problemStatement.trim() || null,
        });
      } else {
        data = await editorialMutation.mutateAsync({
          contestId: Number(contestId),
          problemIndex: problemIndex.trim(),
          problemStatement: problemStatement.trim() || null,
        });
      }
      setAIData(data);
    } catch (err) {
      setErrorMsg(err.message || 'AI request failed. Verify problem credentials.');
    }
  };

  const handleTriggerRoadmap = () => {
    setRoadmapTriggered(true);
    fetchRoadmap();
  };

  const toggleHint = (key) => {
    setVisibleHints((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isPending = hintsMutation.isPending || editorialMutation.isPending;

  return (
    <div className="ai-coach-container">
      <div className="flex justify-between align-center flex-wrap gap-2">
        <div>
          <h1>🤖 AI CP Coach</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Get editorial simplifications, sequential hints, and custom learning roadmaps.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="tabs-bar">
          <button
            className={`tab-btn ${activeTab === 'console' ? 'active' : ''}`}
            onClick={() => setActiveTab('console')}
          >
            Hints & Editorials
          </button>
          <button
            className={`tab-btn ${activeTab === 'roadmap' ? 'active' : ''}`}
            onClick={() => setActiveTab('roadmap')}
          >
            Weakness Roadmap
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: CONSOLE */}
        {activeTab === 'console' && (
          <motion.div
            key="console-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-3"
          >
            <div className="glass-card flex flex-col gap-2">
              <h3>Problem Details Input</h3>
              {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
              
              <form className="console-form">
                <div className="console-form-row">
                  <div className="form-group">
                    <label className="form-label">Contest ID</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 1800"
                      value={contestId}
                      onChange={(e) => setContestId(e.target.value)}
                      disabled={isPending}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Problem Index</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. B"
                      value={problemIndex}
                      onChange={(e) => setProblemIndex(e.target.value)}
                      disabled={isPending}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Problem Statement
                    <span className="stmt-hint">Paste from Codeforces · improves accuracy</span>
                  </label>
                  <textarea
                    className="form-input stmt-textarea"
                    placeholder={`Paste the full problem statement here for accurate hints and editorials.\n\nExample:\n"Given a watermelon of weight w, split into two parts both divisible by 2..."`}
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    disabled={isPending}
                    rows={6}
                  />
                </div>

                <div className="btn-actions flex align-end gap-1">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={(e) => handleConsoleSubmit(e, 'hints')}
                    disabled={isPending}
                  >
                    {hintsMutation.isPending && aiType === 'hints' ? 'Generating Hints...' : 'Get Hints'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={(e) => handleConsoleSubmit(e, 'editorial')}
                    disabled={isPending}
                  >
                    {editorialMutation.isPending && aiType === 'editorial' ? 'Simplifying...' : 'Simplify Editorial'}
                  </button>
                </div>
              </form>
            </div>

            {/* Loading / Results Panels */}
            {isPending && (
              <div className="glass-card">
                <LoadingSkeleton type="title" />
                <LoadingSkeleton type="text" count={4} />
              </div>
            )}

            {!isPending && aiData && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="ai-response-panel flex flex-col gap-3"
              >
                {/* 1. Core Observation */}
                <div className="glass-card border-glow-observation">
                  <h3 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }}>💡 Key Observation</h3>
                  <p className="observation-text">{aiData.keyObservation}</p>
                </div>

                {/* 2. Content Specific to HINTS */}
                {aiType === 'hints' && (
                  <div className="two-column-layout">
                    {/* Hints Section */}
                    <div className="glass-card flex flex-col gap-2">
                      <h3>Sequential Hints</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Click to expand each hint sequentially. Avoid spoiling yourself!
                      </p>

                      <div className="accordion-list mt-1">
                        {/* Hint 1 */}
                        <div className="accordion-item">
                          <button className="accordion-header" onClick={() => toggleHint('hint1')}>
                            <span>Hint 1</span>
                            <span>{visibleHints.hint1 ? '▼' : '▶'}</span>
                          </button>
                          <AnimatePresence>
                            {visibleHints.hint1 && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="accordion-content"
                              >
                                {aiData.hint1}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Hint 2 */}
                        <div className="accordion-item">
                          <button className="accordion-header" onClick={() => toggleHint('hint2')}>
                            <span>Hint 2</span>
                            <span>{visibleHints.hint2 ? '▼' : '▶'}</span>
                          </button>
                          <AnimatePresence>
                            {visibleHints.hint2 && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="accordion-content"
                              >
                                {aiData.hint2}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Hint 3 */}
                        <div className="accordion-item">
                          <button className="accordion-header" onClick={() => toggleHint('hint3')}>
                            <span>Hint 3</span>
                            <span>{visibleHints.hint3 ? '▼' : '▶'}</span>
                          </button>
                          <AnimatePresence>
                            {visibleHints.hint3 && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="accordion-content"
                              >
                                {aiData.hint3}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* Metadata Section */}
                    <div className="flex flex-col gap-2">
                      <div className="glass-card">
                        <h4 style={{ color: 'var(--color-secondary)', marginBottom: '0.75rem' }}>Prerequisites</h4>
                        <div className="flex flex-wrap gap-1">
                          {aiData.prerequisites?.map((prereq) => (
                            <span key={prereq} className="tag-chip font-bold">{prereq}</span>
                          ))}
                        </div>
                      </div>

                      <div className="glass-card">
                        <h4 style={{ color: 'var(--color-danger)', marginBottom: '0.75rem' }}>Common Mistakes</h4>
                        <ul className="text-list">
                          {aiData.commonMistakes?.map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Content Specific to EDITORIAL */}
                {aiType === 'editorial' && (
                  <div className="two-column-layout">
                    {/* Simplified steps */}
                    <div className="glass-card">
                      <h3>Conceptual Solution Steps</h3>
                      <ol className="editorial-steps mt-1">
                        {aiData.simplifiedApproach?.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    {/* Complexity & Cases */}
                    <div className="flex flex-col gap-2">
                      <div className="glass-card">
                        <h4 style={{ color: 'var(--color-secondary)', marginBottom: '0.5rem' }}>Complexity bounds</h4>
                        <code style={{ fontSize: '0.95rem' }}>{aiData.complexityAnalysis}</code>
                      </div>

                      <div className="glass-card">
                        <h4 style={{ color: 'var(--color-warning)', marginBottom: '0.75rem' }}>Corner Cases to Watch</h4>
                        <ul className="text-list">
                          {aiData.testCasesToWatch?.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* TAB 2: ROADMAP */}
        {activeTab === 'roadmap' && (
          <motion.div
            key="roadmap-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {!roadmapTriggered ? (
              <EmptyState
                icon="🗺️"
                title="Generate Personalized Roadmap"
                message="CP Coach will scan your weak topics from Codeforces submissions history and combine them with your mistake log patterns to map out custom learning roadmap phases."
                actionText="Generate Analysis"
                onAction={handleTriggerRoadmap}
              />
            ) : roadmapLoading ? (
              <div className="glass-card">
                <LoadingSkeleton type="title" />
                <LoadingSkeleton type="text" count={5} />
              </div>
            ) : roadmapError ? (
              <ErrorState
                title="Failed to generate roadmap"
                message={roadmapError.message}
                onRetry={handleTriggerRoadmap}
              />
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-3"
              >
                {/* Summary Evaluation */}
                <div className="glass-card">
                  <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-primary)' }}>📊 Coach Evaluation Summary</h3>
                  <p style={{ lineHeight: '1.6', fontSize: '0.95rem' }}>{roadmap.summary}</p>
                </div>

                <div className="two-column-layout">
                  {/* Recommended Stages */}
                  <div className="glass-card">
                    <h3 style={{ marginBottom: '1.25rem' }}>Stage-by-Stage Roadmap</h3>
                    <div className="roadmap-stages-list">
                      {roadmap.recommendedRoadmap?.map((stage, idx) => (
                        <div key={idx} className="roadmap-stage-item flex gap-2">
                          <span className="stage-index">{idx + 1}</span>
                          <p style={{ fontSize: '0.92rem', lineHeight: '1.5' }}>{stage}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tips & Topics */}
                  <div className="flex flex-col gap-2">
                    <div className="glass-card">
                      <h4 style={{ color: 'var(--color-secondary)', marginBottom: '0.75rem' }}>Target Weaknesses</h4>
                      <div className="flex flex-wrap gap-1">
                        {roadmap.weakTopics?.map((topic) => (
                          <span key={topic} className="tag-chip font-bold">{topic}</span>
                        ))}
                      </div>
                    </div>

                    <div className="glass-card">
                      <h4 style={{ color: 'var(--color-warning)', marginBottom: '0.75rem' }}>Practice Tips</h4>
                      <ul className="text-list">
                        {roadmap.practiceTips?.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AICoach;
