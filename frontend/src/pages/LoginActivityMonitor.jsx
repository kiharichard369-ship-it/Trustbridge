// frontend/src/pages/LoginActivityMonitor.jsx
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchLoginActivity,
  selectLoginActivities,
  selectLoginActivityLoading,
  selectLoginActivityError,
  selectLoginActivityPagination,
  clearError
} from '../redux/loginActivitySlice';
import DataTable from '../components/DataTable';
import FilterPanel from '../components/FilterPanel';
import ExportButton from '../components/ExportButton';
import '../styles/LoginActivityMonitor.css';

const LoginActivityMonitor = () => {
  const dispatch = useDispatch();
  const activities = useSelector(selectLoginActivities);
  const loading = useSelector(selectLoginActivityLoading);
  const error = useSelector(selectLoginActivityError);
  const pagination = useSelector(selectLoginActivityPagination);

  const [filters, setFilters] = useState({
    status: { label: 'Login Status', type: 'select', value: '', options: [
      { value: 'success', label: 'Success' },
      { value: 'failed', label: 'Failed' }
    ]},
    date: { label: 'Date', type: 'date', value: '' }
  });

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [stats, setStats] = useState({
    totalLogins: 0,
    failedLogins: 0,
    uniqueUsers: 0,
    failureRate: 0
  });

  useEffect(() => {
    loadActivities();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let intervalId;
    if (autoRefresh) {
      intervalId = setInterval(() => {
        loadActivities();
      }, 30000); // Refresh every 30 seconds
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, filters]);

  const loadActivities = () => {
    dispatch(fetchLoginActivity({
      status: filters.status.value || undefined,
      date: filters.date.value || undefined,
      page: 1,
      limit: 50
    }));
  };

  useEffect(() => {
    if (activities && activities.length > 0) {
      const failed = activities.filter(a => a.login_status === 'failed').length;
      const unique = new Set(activities.map(a => a.login_user_id)).size;
      const failureRate = ((failed / activities.length) * 100).toFixed(2);

      setStats({
        totalLogins: activities.length,
        failedLogins: failed,
        uniqueUsers: unique,
        failureRate
      });
    }
  }, [activities]);

  const handleFilterChange = (key, value) => {
    setFilters({
      ...filters,
      [key]: { ...filters[key], value }
    });
  };

  const handleApplyFilters = () => {
    loadActivities();
  };

  const handlePageChange = (newPage) => {
    dispatch(fetchLoginActivity({
      status: filters.status.value || undefined,
      date: filters.date.value || undefined,
      page: newPage,
      limit: 50
    }));
  };

  const columns = [
    {
      key: 'user_email',
      label: 'User Email',
      width: '200px'
    },
    {
      key: 'user_name',
      label: 'Name',
      width: '150px'
    },
    {
      key: 'login_status',
      label: 'Status',
      width: '100px',
      render: (value) => (
        <span className={`status-badge login-${value}`}>
          {value === 'success' ? '✓' : '✗'} {value}
        </span>
      )
    },
    {
      key: 'login_timestamp',
      label: 'Timestamp',
      width: '180px',
      render: (value) => new Date(value).toLocaleString()
    },
    {
      key: 'login_ip_address',
      label: 'IP Address',
      width: '150px'
    },
    {
      key: 'login_failure_reason',
      label: 'Reason (if failed)',
      width: '200px',
      render: (value) => value || 'N/A'
    }
  ];

  const exportData = activities.map(activity => ({
    user_email: activity.user_email,
    user_name: activity.user_name,
    status: activity.login_status,
    timestamp: new Date(activity.login_timestamp).toLocaleString(),
    ip_address: activity.login_ip_address,
    failure_reason: activity.login_failure_reason || 'N/A'
  }));

  // Detect suspicious patterns
  const getSuspiciousPatterns = () => {
    const patterns = [];
    
    // Check for multiple failed attempts from same user
    const userFailures = {};
    activities.forEach(a => {
      if (a.login_status === 'failed') {
        userFailures[a.user_email] = (userFailures[a.user_email] || 0) + 1;
      }
    });

    Object.entries(userFailures).forEach(([email, count]) => {
      if (count >= 3) {
        patterns.push({
          type: 'multiple_failed_attempts',
          user: email,
          count
        });
      }
    });

    // Check for unusual access times (outside business hours)
    const unusualTimes = activities.filter(a => {
      const hour = new Date(a.login_timestamp).getHours();
      return hour < 6 || hour > 22;
    });

    if (unusualTimes.length > 0) {
      patterns.push({
        type: 'unusual_access_time',
        count: unusualTimes.length
      });
    }

    return patterns;
  };

  const suspiciousPatterns = getSuspiciousPatterns();

  return (
    <div className="login-activity-monitor">
      <div className="lam-header">
        <div>
          <h1>Login Activity Monitor</h1>
          <p>Track user access and security patterns</p>
        </div>
        <div className="lam-header-actions">
          <label className="auto-refresh">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-Refresh (30s)
          </label>
          <ExportButton data={exportData} filename="login_activity" />
        </div>
      </div>

      {error && (
        <div className="lam-error">
          <span>{error}</span>
          <button onClick={() => dispatch(clearError())} className="error-close">×</button>
        </div>
      )}

      {/* Statistics */}
      <div className="lam-statistics">
        <div className="stat-box">
          <h3>Total Logins</h3>
          <p className="stat-value">{stats.totalLogins}</p>
        </div>
        <div className="stat-box">
          <h3>Failed Logins</h3>
          <p className="stat-value failed">{stats.failedLogins}</p>
        </div>
        <div className="stat-box">
          <h3>Unique Users</h3>
          <p className="stat-value">{stats.uniqueUsers}</p>
        </div>
        <div className="stat-box">
          <h3>Failure Rate</h3>
          <p className="stat-value">{stats.failureRate}%</p>
        </div>
      </div>

      {/* Suspicious Patterns */}
      {suspiciousPatterns.length > 0 && (
        <div className="lam-alerts">
          <h3>🚨 Suspicious Patterns Detected</h3>
          {suspiciousPatterns.map((pattern, idx) => (
            <div key={idx} className="alert-item">
              {pattern.type === 'multiple_failed_attempts' && (
                <p>User <strong>{pattern.user}</strong> has <strong>{pattern.count}</strong> failed login attempts</p>
              )}
              {pattern.type === 'unusual_access_time' && (
                <p><strong>{pattern.count}</strong> logins detected outside business hours (6 AM - 10 PM)</p>
              )}
            </div>
          ))}
        </div>
      )}

      <FilterPanel
        filters={filters}
        onFilterChange={handleFilterChange}
        onApply={handleApplyFilters}
        loading={loading}
      />

      <DataTable
        columns={columns}
        data={activities}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        searchable={false}
      />

      {autoRefresh && (
        <div className="lam-footer">
          <p>Auto-refreshing every 30 seconds...</p>
        </div>
      )}
    </div>
  );
};

export default LoginActivityMonitor;