import React from 'react';
import { AlertCircle, ArrowUp, ArrowRight, ArrowDown } from 'lucide-react';

/**
 * Reusable PriorityBadge component for tasks
 */
export const PriorityBadge = ({ priority = 'medium' }) => {
  const normalized = (priority || 'medium').toLowerCase();

  const getPriorityConfig = () => {
    switch (normalized) {
      case 'urgent':
        return {
          icon: <AlertCircle size={12} />,
          text: 'Urgent',
          className: 'urgent',
        };
      case 'high':
        return {
          icon: <ArrowUp size={12} />,
          text: 'High',
          className: 'high',
        };
      case 'low':
        return {
          icon: <ArrowDown size={12} />,
          text: 'Low',
          className: 'low',
        };
      case 'medium':
      default:
        return {
          icon: <ArrowRight size={12} />,
          text: 'Medium',
          className: 'medium',
        };
    }
  };

  const config = getPriorityConfig();

  return (
    <span className={`priority-badge ${config.className}`}>
      {config.icon}
      <span>{config.text}</span>
    </span>
  );
};

export default PriorityBadge;
