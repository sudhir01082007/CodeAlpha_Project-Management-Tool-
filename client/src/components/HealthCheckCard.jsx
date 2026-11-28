import React, { useState } from 'react';
import {
  Activity,
  Server,
  Database,
  Wifi,
  RefreshCw,
  Cpu,
  CheckCircle,
  AlertTriangle,
  Code2,
} from 'lucide-react';
import StatusBadge from './common/StatusBadge';

export const HealthCheckCard = ({ healthData, loading, error, onRefresh, socketConnected }) => {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <div className="logo-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
            <Activity size={20} />
          </div>
          <div>
            <h2 className="card-title">Backend & Database Health Monitor</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Verifies Express server, CORS connectivity, MongoDB configuration, and Socket.IO
            </p>
          </div>
        </div>

        <button
          className="refresh-btn"
          onClick={onRefresh}
          disabled={loading}
          title="Refresh Health Status"
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>{loading ? 'Checking...' : 'Re-check Health'}</span>
        </button>
      </div>

      {error ? (
        <div style={{
          background: 'var(--danger-light)',
          border: '1px solid var(--danger)',
          borderRadius: 'var(--radius-md)',
          padding: '1.25rem',
          display: 'flex',
          gap: '0.75rem',
          color: '#991b1b',
        }}>
          <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
              Connection Error
            </strong>
            <p style={{ fontSize: '0.85rem' }}>
              {error.message || 'Unable to connect to Express backend. Please ensure the backend server is running on port 5000.'}
            </p>
          </div>
        </div>
      ) : healthData ? (
        <>
          <div className="metrics-grid">
            {/* Express Server Box */}
            <div className="metric-box">
              <div className="metric-head">
                <span className="metric-title">EXPRESS API</span>
                <Server size={18} color="var(--primary)" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="metric-value">{healthData.status?.toUpperCase() || 'OK'}</span>
                <StatusBadge status={healthData.status || 'healthy'} />
              </div>
              <div className="metric-extra">
                Uptime: {healthData.uptime?.formatted || 'Just started'}
              </div>
            </div>

            {/* MongoDB Box */}
            <div className="metric-box">
              <div className="metric-head">
                <span className="metric-title">MONGODB ATLAS</span>
                <Database size={18} color="#10b981" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="metric-value" style={{ fontSize: '1rem', textTransform: 'capitalize' }}>
                  {healthData.database?.status || 'Configured'}
                </span>
                <StatusBadge status={healthData.database?.status || 'unknown'} />
              </div>
              <div className="metric-extra">
                {healthData.database?.name ? `DB: ${healthData.database.name}` : 'Mongoose client configured'}
              </div>
            </div>

            {/* Socket.IO Box */}
            <div className="metric-box">
              <div className="metric-head">
                <span className="metric-title">SOCKET.IO REAL-TIME</span>
                <Wifi size={18} color="#f59e0b" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="metric-value">
                  {socketConnected ? 'CONNECTED' : 'STANDBY'}
                </span>
                <StatusBadge status={socketConnected ? 'connected' : 'connecting'} />
              </div>
              <div className="metric-extra">
                WebSocket transport ready
              </div>
            </div>

            {/* Node System Box */}
            <div className="metric-box">
              <div className="metric-head">
                <span className="metric-title">NODE RUNTIME</span>
                <Cpu size={18} color="#6366f1" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="metric-value">{healthData.system?.nodeVersion || 'v20+'}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {healthData.environment}
                </span>
              </div>
              <div className="metric-extra">
                Heap: {healthData.system?.memory?.heapUsed || 'N/A'}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <button
              onClick={() => setShowRaw(!showRaw)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.8rem',
                color: 'var(--primary)',
                background: 'transparent',
                fontWeight: 600,
              }}
            >
              <Code2 size={14} />
              <span>{showRaw ? 'Hide Raw API Response' : 'Inspect Health JSON Payload'}</span>
            </button>

            {showRaw && (
              <pre className="payload-viewer">
                {JSON.stringify(healthData, null, 2)}
              </pre>
            )}
          </div>
        </>
      ) : (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Checking health status...</p>
      )}
    </div>
  );
};

export default HealthCheckCard;
