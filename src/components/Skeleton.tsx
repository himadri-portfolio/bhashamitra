import React from 'react';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  circle?: boolean;
  style?: React.CSSProperties;
}

export const BMSkeleton: React.FC<SkeletonProps> = ({ width = '100%', height = '1em', circle = false, style }) => {
  return (
    <div 
      className="skeleton-box" 
      style={{ 
        width, 
        height, 
        borderRadius: circle ? '50%' : '4px',
        ...style 
      }} 
    />
  );
};
