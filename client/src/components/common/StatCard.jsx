import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * Reusable StatCard component for KPI metrics and summary cards
 */
export const StatCard = ({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel = 'vs last sprint',
  color = '#4f46e5',
  bgLight = '#eef2ff',
}) => {
  const isPositive = trend && !trend.startsWith('-');
  const isNegative = trend && trend.startsWith('-');

  return (
    <div className="stat-card">
      <div className="stat-head">
        <span className="stat-title">{title}</span>
        {Icon && (
          <div
            className="stat-icon-wrapper"
            style={{ backgroundColor: bgLight, color: color }}
          >
            <Icon size={18} />
          </div>
        )}
      </div>

      <div className="stat-value">{value}</div>

      <div className="stat-footer">
        {trend && (
          <span
            className={`stat-trend ${
              isPositive ? 'positive' : isNegative ? 'negative' : 'neutral'
            }`}
          >
            {isPositive ? (
              <TrendingUp size={13} />
            ) : isNegative ? (
              <TrendingDown size={13} />
            ) : (
              <Minus size={13} />
            )}
            <span>{trend}</span>
          </span>
        )}
        <span className="stat-subtitle">{trendLabel}</span>
      </div>
    </div>
  );
};

export default StatCard;
