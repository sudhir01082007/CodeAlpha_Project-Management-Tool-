import React, { useState } from 'react';
import {
  PieChart,
  BarChart3,
  TrendingUp,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';

/**
 * Interactive SVG Donut Chart Component
 */
export const DonutChart = ({
  data = [],
  total = 0,
  centerLabel = 'Tasks',
  size = 200,
  strokeWidth = 32,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0 || total === 0) {
    return (
      <div className="chart-empty-state">
        <PieChart size={32} color="var(--text-muted)" />
        <p>No task distribution data</p>
      </div>
    );
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let accumulatedAngle = 0;

  return (
    <div className="donut-chart-container">
      <div className="donut-svg-wrap" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Base Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--bg-main, #f1f5f9)"
            strokeWidth={strokeWidth}
          />
          {/* Donut Segments */}
          {data.map((item, idx) => {
            const ratio = item.count / total;
            const strokeDasharray = `${ratio * circumference} ${circumference}`;
            const strokeDashoffset = -accumulatedAngle * circumference;
            accumulatedAngle += ratio;
            const isHovered = hoveredIndex === idx;

            return (
              <circle
                key={item.status || item.label || idx}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={item.color || '#6366f1'}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                style={{
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  opacity: hoveredIndex !== null && !isHovered ? 0.6 : 1,
                }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>

        {/* Center Text */}
        <div className="donut-center-text">
          <span className="donut-center-val">
            {hoveredIndex !== null ? data[hoveredIndex]?.count : total}
          </span>
          <span className="donut-center-sub">
            {hoveredIndex !== null ? data[hoveredIndex]?.label : centerLabel}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="donut-legend">
        {data.map((item, idx) => (
          <div
            key={item.status || item.label || idx}
            className={`donut-legend-item ${hoveredIndex === idx ? 'hovered' : ''}`}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <span
              className="donut-legend-dot"
              style={{ backgroundColor: item.color }}
            />
            <span className="donut-legend-label">{item.label}</span>
            <span className="donut-legend-count">{item.count}</span>
            <span className="donut-legend-pct">({item.percentage}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Priority Distribution Horizontal Bar Chart
 */
export const PriorityBarChart = ({ data = [], total = 0 }) => {
  if (!data || data.length === 0 || total === 0) {
    return (
      <div className="chart-empty-state">
        <BarChart3 size={32} color="var(--text-muted)" />
        <p>No priority distribution data</p>
      </div>
    );
  }

  return (
    <div className="priority-bars-container">
      {data.map((item) => (
        <div key={item.priority} className="priority-bar-row">
          <div className="priority-bar-meta">
            <span className="priority-bar-label">{item.label}</span>
            <span className="priority-bar-nums">
              <strong>{item.count}</strong> tasks ({item.percentage}%)
            </span>
          </div>
          <div className="priority-bar-track">
            <div
              className="priority-bar-fill"
              style={{
                width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Productivity Area / Line Chart
 */
export const CompletionTrendChart = ({ trends = [] }) => {
  if (!trends || trends.length === 0) {
    return (
      <div className="chart-empty-state">
        <TrendingUp size={32} color="var(--text-muted)" />
        <p>No completion trends recorded yet</p>
      </div>
    );
  }

  const width = 500;
  const height = 180;
  const padding = 30;

  const maxVal = Math.max(
    ...trends.map((t) => Math.max(t.completed || 0, t.created || 0)),
    5
  );

  const getX = (index) =>
    padding + (index / (trends.length - 1 || 1)) * (width - 2 * padding);
  const getY = (val) =>
    height - padding - (val / maxVal) * (height - 2 * padding);

  // Generate SVG path points
  const pointsCompleted = trends.map((t, i) => `${getX(i)},${getY(t.completed || 0)}`);
  const pointsCreated = trends.map((t, i) => `${getX(i)},${getY(t.created || 0)}`);

  const pathCompleted = pointsCompleted.join(' L ');
  const areaCompleted = `${pointsCompleted.join(' L ')} L ${getX(trends.length - 1)},${height - padding} L ${getX(0)},${height - padding} Z`;

  return (
    <div className="trend-chart-container">
      <div className="trend-chart-legend">
        <span className="trend-legend-tag">
          <span className="trend-dot-completed" />
          <span>Completed Tasks</span>
        </span>
        <span className="trend-legend-tag">
          <span className="trend-dot-created" />
          <span>Created Tasks</span>
        </span>
      </div>

      <div className="trend-svg-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="trend-svg"
          preserveAspectRatio="none"
        >
          {/* Subtle Grid Lines */}
          <line
            x1={padding}
            y1={getY(0)}
            x2={width - padding}
            y2={getY(0)}
            stroke="var(--border-color, #e2e8f0)"
            strokeWidth="1"
          />
          <line
            x1={padding}
            y1={getY(maxVal / 2)}
            x2={width - padding}
            y2={getY(maxVal / 2)}
            stroke="var(--border-color, #e2e8f0)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <line
            x1={padding}
            y1={getY(maxVal)}
            x2={width - padding}
            y2={getY(maxVal)}
            stroke="var(--border-color, #e2e8f0)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {/* Area Fill for Completed */}
          <path d={`M ${areaCompleted}`} fill="rgba(16, 185, 129, 0.12)" />

          {/* Line for Created */}
          <path
            d={`M ${pointsCreated.join(' L ')}`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Line for Completed */}
          <path
            d={`M ${pathCompleted}`}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Points */}
          {trends.map((t, i) => (
            <circle
              key={i}
              cx={getX(i)}
              cy={getY(t.completed || 0)}
              r="4"
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth="2"
            />
          ))}
        </svg>

        {/* X-Axis Labels */}
        <div className="trend-x-axis">
          {trends.map((t, idx) => (
            <span key={idx} className="trend-axis-label">
              {t.label?.slice(-5) || t.date}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default {
  DonutChart,
  PriorityBarChart,
  CompletionTrendChart,
};
