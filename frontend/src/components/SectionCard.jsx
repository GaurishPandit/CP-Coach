import React from 'react';
import { motion } from 'framer-motion';
import './SectionCard.css';

const SectionCard = ({ title, subtitle, children, delay = 0, style }) => (
  <motion.div
    className="section-card glass-card"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    style={style}
  >
    {title && (
      <div className="section-card-header">
        <h3 className="section-card-title">{title}</h3>
        {subtitle && <span className="section-card-subtitle">{subtitle}</span>}
      </div>
    )}
    {children}
  </motion.div>
);

export default SectionCard;
