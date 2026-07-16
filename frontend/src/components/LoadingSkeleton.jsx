import React from 'react';

const LoadingSkeleton = ({ type = 'text', count = 1, height, width, style }) => {
  const items = Array.from({ length: count });

  const getClassName = () => {
    switch (type) {
      case 'circle':
        return 'skeleton skeleton-circle';
      case 'title':
        return 'skeleton skeleton-title';
      case 'card':
        return 'skeleton glass-card';
      case 'text':
      default:
        return 'skeleton skeleton-text';
    }
  };

  const itemStyle = {
    height: height || undefined,
    width: width || undefined,
    ...style,
  };

  return (
    <>
      {items.map((_, index) => (
        <div
          key={index}
          className={getClassName()}
          style={itemStyle}
        />
      ))}
    </>
  );
};

export default LoadingSkeleton;
