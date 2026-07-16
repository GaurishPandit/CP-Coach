import React from 'react';
import './States.css';

const EmptyState = ({ title = 'No data available', message, icon = '📭', actionText, onAction }) => {
  return (
    <div className="state-container empty-state-container glass-card">
      <div className="state-icon">{icon}</div>
      <h3 className="state-title">{title}</h3>
      {message && <p className="state-message">{message}</p>}
      {actionText && onAction && (
        <button className="btn btn-primary mt-2" onClick={onAction}>
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
