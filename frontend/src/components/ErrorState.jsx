import React from 'react';
import './States.css';

const ErrorState = ({ title = 'Something went wrong', message, onRetry }) => {
  return (
    <div className="state-container error-state-container glass-card">
      <div className="state-icon error-icon">⚠️</div>
      <h3 className="state-title">{title}</h3>
      {message && <p className="state-message">{message}</p>}
      {onRetry && (
        <button className="btn btn-secondary mt-2" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorState;
