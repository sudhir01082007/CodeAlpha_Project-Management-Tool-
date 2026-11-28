import React, { useState, useEffect } from 'react';
import { getHealthCheck } from '../services/api';
import { initSocket } from '../services/socket';
import HealthCheckCard from '../components/HealthCheckCard';
import { Activity, ShieldCheck, Server, Database } from 'lucide-react';

export const SystemHealthPage = () => {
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
    } catch (err) {
      console.error('Failed to load health check:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();

    const socket = initSocket();
    socket.connect();

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">System & Backend Health</h1>
          <p className="page-subtitle">
            Live diagnostic telemetry for Express REST API, MongoDB connection, and Socket.IO
          </p>
        </div>
      </div>

      <HealthCheckCard
        healthData={healthData}
        loading={loading}
        error={error}
        onRefresh={fetchHealth}
        socketConnected={socketConnected}
      />
    </div>
  );
};

export default SystemHealthPage;
