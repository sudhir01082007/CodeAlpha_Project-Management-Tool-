import React from 'react';
import { KanbanSquare, ShieldCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';

export const Header = ({ isOnline = false }) => {
  return (
    <header className="header-container">
      <div className="header-content">
        <div className="logo-section">
          <div className="logo-icon">
            <KanbanSquare size={24} />
          </div>
          <div>
            <h1 className="logo-title">CodeAlpha Project Management</h1>
            <p className="logo-subtitle">Full Stack Development Internship • Phase 1</p>
          </div>
        </div>

        <div className="header-meta">
          <StatusBadge
            status={isOnline ? 'online' : 'disconnected'}
            label={isOnline ? 'API Connected' : 'API Offline'}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <ShieldCheck size={16} />
            <span>Setup Verified</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
