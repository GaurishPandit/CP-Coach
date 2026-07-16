import React from 'react';
import { motion } from 'framer-motion';
import './StatCard.css';

const StatCard = ({ icon, label, value, sub, accent, delay = 0 }) => (
  <motion.div
    className="stat-card glass-card glass-card-interactive"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
  >
    <div className="stat-card-header">
      <span className="stat-card-icon">{icon}</span>
      <span className="stat-card-label">{label}</span>
    </div>
    <div className="stat-card-value" style={accent ? { color: accent } : {}}>
      {value ?? '—'}
    </div>
    {sub && <div className="stat-card-sub">{sub}</div>}
  </motion.div>
);

export default StatCard;
