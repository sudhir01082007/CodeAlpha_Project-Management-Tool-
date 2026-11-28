import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Layers,
  Server,
  Database,
  Radio,
  KeyRound,
  Palette,
  CheckCircle2,
  FolderTree,
  Terminal,
} from 'lucide-react';
import { getHealthCheck } from '../services/api';
import { initSocket } from '../services/socket';
import HealthCheckCard from '../components/HealthCheckCard';

export const Dashboard = ({ onStatusChange }) => {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealthCheck();
      setHealthData(data);
      if (onStatusChange) onStatusChange(true);
    } catch (err) {
      console.error('Failed to load health check:', err);
      setError(err);
      if (onStatusChange) onStatusChange(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();

    // Initialize Socket.IO connection
    const socket = initSocket();
    socket.connect();

    socket.on('connect', () => {
      console.log('Socket.IO connected to backend:', socket.id);
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Socket.IO disconnected');
      setSocketConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const techStack = [
    { title: 'Frontend', name: 'React 18 + Vite', icon: Layers, desc: 'Ultra-fast HMR client' },
    { title: 'Backend', name: 'Node.js & Express', icon: Server, desc: 'REST API & Middleware' },
    { title: 'Database', name: 'MongoDB & Mongoose', icon: Database, desc: 'Atlas cloud database' },
    { title: 'Real-Time', name: 'Socket.IO', icon: Radio, desc: 'Bidirectional updates' },
    { title: 'Auth Security', name: 'JWT & Bcrypt.js', icon: KeyRound, desc: 'Stateless secure tokens' },
    { title: 'Icons & Style', name: 'Lucide & CSS3', icon: Palette, desc: 'Clean, modern UI' },
  ];

  const setupChecklist = [
    { text: 'Properly organized client & server folder structure', done: true },
    { text: 'Modular routes, controllers, models, and middleware', done: true },
    { text: 'Express server with CORS configuration for client origin', done: true },
    { text: 'MongoDB connection handler with graceful error handling', done: true },
    { text: 'Centralized global error and 404 middleware', done: true },
    { text: 'Environment variables configured (.env and .env.example)', done: true },
    { text: 'Socket.IO real-time websocket server configured', done: true },
    { text: 'Full verification of client & server health endpoint', done: true },
  ];

  return (
    <div>
      {/* Hero Banner */}
      <div className="hero-banner">
        <div className="hero-tag">
          <Sparkles size={14} />
          <span>CodeAlpha Internship • Milestone: Phase 1 Setup</span>
        </div>
        <h1 className="hero-title">Project Management Tool</h1>
        <p className="hero-desc">
          Foundation initialized with clean architecture, enterprise-grade separation of concerns,
          environment variable security, Mongoose database configuration, and real-time Socket.IO communication.
        </p>
      </div>

      {/* Tech Stack Grid */}
      <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.85rem', color: 'var(--text-muted)' }}>
        CORE TECHNOLOGY STACK
      </h3>
      <div className="stack-grid">
        {techStack.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="stack-card">
              <div className="stack-icon-wrap">
                <Icon size={20} />
              </div>
              <div>
                <div className="stack-label">{item.title}</div>
                <div className="stack-value">{item.name}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Health Monitor Card */}
      <HealthCheckCard
        healthData={healthData}
        loading={loading}
        error={error}
        onRefresh={fetchHealth}
        socketConnected={socketConnected}
      />

      {/* Setup Verification Checklist */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <div className="logo-icon">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h2 className="card-title">Phase 1 Architecture Checklist</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Required setup criteria from project specifications
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
          {setupChecklist.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                padding: '0.75rem 1rem',
                background: 'var(--bg-main)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.85rem',
              }}
            >
              <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0 }} />
              <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
