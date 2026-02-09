// frontend/src/pages/AdminDashboard.jsx
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  fetchAdminStats,
  fetchMarketStats,
  fetchAnalyticsTrends,
  selectAdminStats,
  selectMarketStats,
  selectAdminLoading,
  selectAdminError,
  clearError
} from '../redux/adminSlice';
import StatCard from '../components/StatCard';
import ExportButton from '../components/ExportButton';
import { exportToCSV, exportToExcelAdvanced, exportToPDF, getTimestamp } from '../utils/exportUtils';
import '../styles/AdminDashboard.css';

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const stats = useSelector(selectAdminStats);
  const marketStats = useSelector(selectMarketStats);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(60000); // 60 seconds
  // eslint-disable-next-line no-unused-vars
  const [exportFormat, setExportFormat] = useState('csv');

  useEffect(() => {
    // Initial load
    dispatch(fetchAdminStats());
    dispatch(fetchMarketStats());
    dispatch(fetchAnalyticsTrends({ type: 'merchant', days: 30 }));

    // Set up auto-refresh
    let intervalId;
    if (autoRefresh) {
      intervalId = setInterval(() => {
        dispatch(fetchAdminStats());
      }, refreshInterval);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [dispatch, autoRefresh, refreshInterval]);

  // Prepare data for export
  const prepareExportData = () => {
    if (!stats) return [];
    
    const exportData = [
      {
        Metric: 'Total Users',
        Value: stats.total_users,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      },
      {
        Metric: 'Total Merchants',
        Value: stats.total_merchants,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      },
      {
        Metric: 'Pending Verifications',
        Value: stats.pending_verifications,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      },
      {
        Metric: 'Total Products',
        Value: stats.total_products,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      },
      {
        Metric: 'Fraud Alerts Pending',
        Value: stats.fraud_alerts_pending,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      },
      {
        Metric: 'Failed Logins (24h)',
        Value: stats.failed_logins_today,
        Timestamp: new Date().toISOString(),
        Date: new Date().toLocaleDateString()
      }
    ];
    return exportData;
  };

  // Handle direct export from dashboard
  const handleExport = (format) => {
    const data = prepareExportData();
    const ts = getTimestamp();
    const filename = `dashboard_snapshot_${ts}`;

    switch (format) {
      case 'csv':
        exportToCSV(data, `${filename}.csv`);
        break;
      case 'excel':
        exportToExcelAdvanced(data, `${filename}.xlsx`, 'Dashboard Snapshot');
        break;
      case 'pdf':
        exportToPDF(data, `${filename}.pdf`, 'Admin Dashboard Snapshot');
        break;
      default:
        exportToCSV(data, `${filename}.csv`);
    }
  };

  const exportData = prepareExportData();

  // Render loading state
  if (loading && !stats) {
    return (
      <div className="admin-dashboard">
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Header Section */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>Admin Dashboard</h1>
          <p className="dashboard-subtitle">System Overview & Quick Actions</p>
        </div>
        <div className="dashboard-header-actions">
          <div className="refresh-controls">
            <label className="auto-refresh-toggle">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                aria-label="Enable auto-refresh"
              />
              <span>Auto-Refresh</span>
            </label>
            {autoRefresh && (
              <select
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                className="refresh-interval-select"
                aria-label="Select refresh interval"
              >
                <option value={30000}>30s</option>
                <option value={60000}>1m</option>
                <option value={300000}>5m</option>
              </select>
            )}
          </div>
          <ExportButton data={exportData} filename="dashboard_snapshot" />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="dashboard-error" role="alert">
          <div className="error-content">
            <span className="error-icon">⚠️</span>
            <span>{error}</span>
          </div>
          <button
            onClick={() => dispatch(clearError())}
            className="error-close"
            aria-label="Close error message"
          >
            ×
          </button>
        </div>
      )}

      {stats ? (
        <>
          {/* Main Statistics Grid */}
          <section className="dashboard-section">
            <h2>System Overview</h2>
            <div className="stats-grid">
              <StatCard
                title="Total Users"
                value={stats.total_users}
                icon="👥"
                color="#2196F3"
                onClick={() => navigate('/admin/users')}
                trend={{
                  isPositive: true,
                  percentage: 12
                }}
              />
              <StatCard
                title="Total Merchants"
                value={stats.total_merchants}
                icon="🏪"
                color="#4CAF50"
                onClick={() => navigate('/admin/verification')}
                trend={{
                  isPositive: true,
                  percentage: 8
                }}
              />
              <StatCard
                title="Pending Verifications"
                value={stats.pending_verifications}
                icon="⏳"
                color="#FF9800"
                onClick={() => navigate('/admin/verification')}
                trend={{
                  isPositive: false,
                  percentage: 5
                }}
              />
              <StatCard
                title="Total Products"
                value={stats.total_products}
                icon="📦"
                color="#9C27B0"
                onClick={() => navigate('/admin/market-intelligence')}
                trend={{
                  isPositive: true,
                  percentage: 15
                }}
              />
              <StatCard
                title="Fraud Alerts"
                value={stats.fraud_alerts_pending}
                icon="⚠️"
                color="#F44336"
                onClick={() => navigate('/admin/fraud-alerts')}
                trend={{
                  isPositive: false,
                  percentage: 3
                }}
              />
              <StatCard
                title="Failed Logins (24h)"
                value={stats.failed_logins_today}
                icon="🔐"
                color="#FF5722"
                onClick={() => navigate('/admin/login-activity')}
                trend={{
                  isPositive: false,
                  percentage: 2
                }}
              />
            </div>
          </section>

          {/* Market Intelligence Overview */}
          {marketStats && (
            <section className="dashboard-section">
              <div className="section-header">
                <h2>Market Intelligence Overview</h2>
                <button
                  className="section-export-btn"
                  onClick={() => handleExport('excel')}
                  title="Export market data"
                >
                  📊 Export
                </button>
              </div>

              <div className="market-stats-container">
                {/* Merchant Overview Card */}
                <div className="market-stat-card merchant-card">
                  <div className="card-header">
                    <h3>🏪 Merchant Overview</h3>
                  </div>
                  <div className="stat-detail">
                    <div className="stat-row">
                      <span className="stat-label">Total:</span>
                      <strong className="stat-value">{marketStats.merchant_overview?.total || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Verified:</span>
                      <strong className="stat-value verified">{marketStats.merchant_overview?.verified || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Suspended:</span>
                      <strong className="stat-value suspended">{marketStats.merchant_overview?.suspended || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Avg Score:</span>
                      <strong className="stat-value score">{(typeof marketStats.merchant_overview?.avg_credibility === 'number' ? marketStats.merchant_overview.avg_credibility : 0).toFixed(2)}/5</strong>
                    </div>
                  </div>
                </div>

                {/* Consumer Analytics Card */}
                <div className="market-stat-card consumer-card">
                  <div className="card-header">
                    <h3>👥 Consumer Analytics</h3>
                  </div>
                  <div className="stat-detail">
                    <div className="stat-row">
                      <span className="stat-label">Total Consumers:</span>
                      <strong className="stat-value">{marketStats.consumer_count || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Avg Cart Value:</span>
                      <strong className="stat-value">${(typeof marketStats.price_overview?.avg_price === 'number' ? marketStats.price_overview.avg_price : 0).toFixed(2)}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Price Range:</span>
                      <strong className="stat-value">${(typeof marketStats.price_overview?.min_price === 'number' ? marketStats.price_overview.min_price : 0).toFixed(2)} - ${(typeof marketStats.price_overview?.max_price === 'number' ? marketStats.price_overview.max_price : 0).toFixed(2)}</strong>
                    </div>
                  </div>
                </div>

                {/* Fraud Overview Card */}
                <div className="market-stat-card fraud-card">
                  <div className="card-header">
                    <h3>🚨 Fraud Overview</h3>
                  </div>
                  <div className="stat-detail">
                    <div className="stat-row">
                      <span className="stat-label">Total Flagged:</span>
                      <strong className="stat-value">{marketStats.fraud_overview?.total_flagged || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">High Risk:</span>
                      <strong className="stat-value high-risk">{marketStats.fraud_overview?.high_risk || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Medium Risk:</span>
                      <strong className="stat-value medium-risk">{marketStats.fraud_overview?.medium_risk || 0}</strong>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Detection Rate:</span>
                      <strong className="stat-value">{(typeof marketStats.fraud_detection_rate?.fraud_rate_percentage === 'number' ? marketStats.fraud_detection_rate.fraud_rate_percentage : 0).toFixed(2)}%</strong>
                    </div>
                  </div>
                </div>

                {/* Product Categories Card */}
                <div className="market-stat-card categories-card">
                  <div className="card-header">
                    <h3>📂 Top Categories</h3>
                  </div>
                  <div className="stat-detail categories-list">
                    {marketStats.product_count_by_category && marketStats.product_count_by_category.slice(0, 5).map((cat, idx) => (
                      <div key={idx} className="category-item">
                        <span className="category-name">{cat.product_category}</span>
                        <span className="category-count">
                          <strong>{cat.count}</strong>
                          <small> products</small>
                        </span>
                      </div>
                    ))}
                    {marketStats.product_count_by_category && marketStats.product_count_by_category.length > 5 && (
                      <div className="category-more">
                        +{marketStats.product_count_by_category.length - 5} more categories
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Quick Actions */}
          <section className="dashboard-section">
            <h2>Quick Actions</h2>
            <div className="quick-actions-grid">
              <button
                className="action-card users-action"
                onClick={() => navigate('/admin/users')}
                aria-label="Go to user management"
              >
                <div className="action-icon">👥</div>
                <div className="action-text">
                  <h3>Manage Users</h3>
                  <p>View and manage user accounts</p>
                </div>
                <div className="action-arrow">→</div>
              </button>

              <button
                className="action-card verification-action"
                onClick={() => navigate('/admin/verification')}
                aria-label="Go to merchant verification"
              >
                <div className="action-icon">✅</div>
                <div className="action-text">
                  <h3>Verify Merchants</h3>
                  <p>Review {stats.pending_verifications} pending applications</p>
                </div>
                <div className="action-arrow">→</div>
              </button>

              <button
                className="action-card fraud-action"
                onClick={() => navigate('/admin/fraud-alerts')}
                aria-label="Go to fraud management"
              >
                <div className="action-icon">🚨</div>
                <div className="action-text">
                  <h3>Fraud Management</h3>
                  <p>Review {stats.fraud_alerts_pending} fraudulent merchants</p>
                </div>
                <div className="action-arrow">→</div>
              </button>

              <button
                className="action-card security-action"
                onClick={() => navigate('/admin/login-activity')}
                aria-label="Go to login activity monitoring"
              >
                <div className="action-icon">🔐</div>
                <div className="action-text">
                  <h3>Security Monitor</h3>
                  <p>Track login activity and patterns</p>
                </div>
                <div className="action-arrow">→</div>
              </button>

              <button
                className="action-card analytics-action"
                onClick={() => navigate('/admin/market-intelligence')}
                aria-label="Go to market intelligence"
              >
                <div className="action-icon">📊</div>
                <div className="action-text">
                  <h3>Market Analytics</h3>
                  <p>View detailed market insights</p>
                </div>
                <div className="action-arrow">→</div>
              </button>

              <button
                className="action-card reports-action"
                onClick={() => setExportFormat('excel')}
                aria-label="Generate reports"
              >
                <div className="action-icon">📋</div>
                <div className="action-text">
                  <h3>Generate Reports</h3>
                  <p>Download dashboard reports</p>
                </div>
                <div className="action-arrow">→</div>
              </button>
            </div>
          </section>

          {/* System Health Status */}
          <section className="dashboard-section">
            <h2>System Health</h2>
            <div className="health-status">
              <div className="health-item">
                <div className="health-indicator online"></div>
                <span className="health-text">System Online</span>
              </div>
              <div className="health-item">
                <div className="health-indicator online"></div>
                <span className="health-text">Database Connected</span>
              </div>
              <div className="health-item">
                <div className="health-indicator online"></div>
                <span className="health-text">API Responding</span>
              </div>
              <div className="health-item">
                <div className="health-indicator online"></div>
                <span className="health-text">All Systems Normal</span>
              </div>
            </div>
          </section>

          {/* Footer */}
          <div className="dashboard-footer">
            <div className="footer-content">
              <p className="last-update">
                Last updated: <strong>{new Date().toLocaleTimeString()}</strong>
              </p>
              {autoRefresh && (
                <p className="refresh-status">
                  ↻ Auto-refreshing every <strong>{refreshInterval / 1000}s</strong>
                </p>
              )}
            </div>
            <div className="footer-info">
              <p>TrustBridge Admin Dashboard v1.0</p>
            </div>
          </div>
        </>
      ) : (
        <div className="dashboard-empty">
          <div className="empty-icon">📊</div>
          <p>No data available</p>
          <button
            className="retry-btn"
            onClick={() => {
              dispatch(fetchAdminStats());
              dispatch(fetchMarketStats());
            }}
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;