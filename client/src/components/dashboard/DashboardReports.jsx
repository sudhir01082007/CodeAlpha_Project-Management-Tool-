import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Loader2,
  Table,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  Users,
} from 'lucide-react';
import { getAnalyticsReport, downloadReportCsvBlob } from '../../services/api';

export const DashboardReports = ({ selectedProjectId = '' }) => {
  const [reportType, setReportType] = useState('projects');
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);

  const fetchReport = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getAnalyticsReport({
        reportType,
        projectId: selectedProjectId || undefined,
        format: 'json',
      });
      if (res && res.success) {
        setReportData(res);
      }
    } catch (err) {
      console.error('Failed to load report data:', err);
      setError('Unable to load report data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, selectedProjectId]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await downloadReportCsvBlob({
        reportType,
        projectId: selectedProjectId || undefined,
      });

      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `codealpha-report-${reportType}-${Date.now()}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV report:', err);
      alert('Failed to export CSV report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const reportTabs = [
    { id: 'projects', label: 'Project Progress', icon: FolderKanban },
    { id: 'tasks', label: 'Task Completion', icon: CheckCircle2 },
    { id: 'overdue', label: 'Overdue Tasks', icon: AlertTriangle },
    { id: 'team', label: 'Team Productivity', icon: Users },
  ];

  const headers = reportData?.headers || [];
  const rows = reportData?.data || [];

  return (
    <div className="dashboard-card" style={{ marginTop: '1.5rem' }}>
      <div className="dashboard-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 className="dashboard-card-title">
            <FileText size={18} color="var(--primary, #6366f1)" />
            <span>Workspace Reports & Export Center</span>
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
            Generate and export real-time audit and performance logs as CSV
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleExportCsv}
          disabled={isExporting || rows.length === 0}
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem' }}
        >
          {isExporting ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Download size={15} />
          )}
          <span>{isExporting ? 'Exporting...' : 'Export as CSV'}</span>
        </button>
      </div>

      {/* Report Type Selector Pills */}
      <div className="report-type-pills">
        {reportTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`report-pill ${reportType === tab.id ? 'active' : ''}`}
              onClick={() => setReportType(tab.id)}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Report Table Preview */}
      {isLoading ? (
        <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem' }} />
          <p>Generating {reportType} report...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '2rem 1.5rem', textAlign: 'center', color: '#ef4444' }}>
          <p>{error}</p>
        </div>
      ) : rows.length === 0 ? (
        <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Table size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
          <p>No records found for the selected report filters.</p>
        </div>
      ) : (
        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                {headers.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 15).map((row, idx) => (
                <tr key={idx}>
                  {headers.map((h, i) => (
                    <td key={i}>{row[h] !== undefined ? String(row[h]) : '-'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 15 && (
            <div style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', borderTop: '1px solid var(--border-color)' }}>
              Showing first 15 of {rows.length} rows. Export as CSV to view complete dataset.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DashboardReports;
