import React from 'react';
import { useOutletContext } from 'react-router-dom';
import Dashboard from '../components/dashboard/Dashboard';

export const DashboardPage = () => {
  const { onOpenCreateProject, onOpenCreateTask } = useOutletContext() || {};

  return (
    <Dashboard
      onOpenCreateProject={onOpenCreateProject}
      onOpenCreateTask={onOpenCreateTask}
    />
  );
};

export default DashboardPage;
