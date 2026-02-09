import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchFraudAlerts,
  flagMerchant,
  selectFraudAlerts,
  selectFraudLoading,
  selectFraudError,
  selectFraudPagination,
  clearError
} from '../redux/fraudSlice';
import DataTable from '../components/DataTable';
import AdminModal from '../components/AdminModal';
import ExportButton from '../components/ExportButton';
import '../styles/FraudAlertsManagement.css';

const FraudAlertsManagement = () => {
  const dispatch = useDispatch();
  const alerts = useSelector(selectFraudAlerts);
  const loading = useSelector(selectFraudLoading);
  const error = useSelector(selectFraudError);
  const pagination = useSelector(selectFraudPagination);

  const [minScore, setMinScore] = useState(0);
  const [filterStatus, setFilterStatus] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [actionComment, setActionComment] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    loadAlerts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAlerts = () => {
    dispatch(fetchFraudAlerts({
      status: filterStatus,
      minScore,
      page: 1,
      limit: 20
    }));
  };

  const handleMinScoreChange = (e) => {
    setMinScore(parseInt(e.target.value) || 0);
  };

  const handleApplyFilters = () => {
    loadAlerts();
  };

  const handleOpenModal = (alert, type) => {
    setSelectedAlert(alert);
    setActionType(type);
    setActionComment('');
    setModalOpen(true);
  };

  const handleSubmitAction = async () => {
    setModalLoading(true);
    try {
      await dispatch(flagMerchant({
        merchantId: selectedAlert.fraud_merchant_id,
        action: actionType,
        comment: actionComment
      }));
      alert(`Merchant flagged with action: ${actionType}`);
      setModalOpen(false);
      loadAlerts();
    } catch (err) {
      alert('Error flagging merchant: ' + err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 70) return '#F44336'; // Red
    if (score >= 30) return '#FF9800'; // Orange
    return '#4CAF50'; // Green
  };

  const columns = [
    {
      key: 'merchant_business_name',
      label: 'Business Name',
      width: '200px'
    },
    {
      key: 'fraud_score',
      label: 'Fraud Score',
      width: '100px',
      render: (value) => (
        <span
          style={{
            backgroundColor: getScoreColor(value),
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontWeight: 'bold'
          }}
        >
          {value}/100
        </span>
      )
    },
    {
      key: 'merchant_credibility_score',
      label: 'Credibility',
      width: '100px',
      render: (value) => `${value.toFixed(2)}/5.0`
    },
    {
      key: 'fraud_action_taken',
      label: 'Action',
      width: '100px',
      render: (value) => (
        <span className={`action-badge action-${value}`}>{value || 'none'}</span>
      )
    },
    {
      key: 'fraud_detection_date',
      label: 'Detected',
      width: '150px',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  const actions = [
    { type: 'view', label: '👁️', icon: '👁️' },
    { type: 'warning', label: '⚠️', icon: '⚠️' },
    { type: 'suspended', label: '🚫', icon: '🚫' },
    { type: 'reviewed', label: '✓', icon: '✓' }
  ];

  const handleAction = (type, alert) => {
    if (type === 'view') {
      setSelectedAlert(alert);
      setActionType('view');
      setModalOpen(true);
    } else {
      handleOpenModal(alert, type);
    }
  };

  const handlePageChange = (newPage) => {
    dispatch(fetchFraudAlerts({
      status: filterStatus,
      minScore,
      page: newPage,
      limit: 20
    }));
  };

  const getRiskLevel = (score) => {
    if (score >= 70) return 'HIGH RISK';
    if (score >= 30) return 'MEDIUM RISK';
    return 'LOW RISK';
  };

  const exportData = alerts.map(alert => ({
    business_name: alert.merchant_business_name,
    fraud_score: alert.fraud_score,
    credibility_score: alert.merchant_credibility_score,
    risk_level: getRiskLevel(alert.fraud_score),
    action_taken: alert.fraud_action_taken || 'none',
    detection_date: new Date(alert.fraud_detection_date).toLocaleString(),
    reason: alert.fraud_reason
  }));

  return (
    <div className="fraud-alerts-management">
      <div className="fam-header">
        <div>
          <h1>Fraud Alerts Management</h1>
          <p>Review and manage flagged merchants</p>
        </div>
        <ExportButton data={exportData} filename="fraud_alerts" />
      </div>

      {error && (
        <div className="fam-error">
          <span>{error}</span>
          <button onClick={() => dispatch(clearError())} className="error-close">×</button>
        </div>
      )}

      <div className="fam-filters">
        <div className="filter-group">
          <label>Minimum Fraud Score:</label>
          <input
            type="range"
            min="0"
            max="100"
            value={minScore}
            onChange={handleMinScoreChange}
            className="score-slider"
          />
          <span className="score-display">{minScore}</span>
        </div>

        <div className="filter-group">
          <label>Filter by Action:</label>
          <select
            value={filterStatus || ''}
            onChange={(e) => setFilterStatus(e.target.value || null)}
            className="filter-select"
          >
            <option value="">All</option>
            <option value="none">None</option>
            <option value="warning">Warning</option>
            <option value="suspended">Suspended</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>

        <button className="filter-apply-btn" onClick={handleApplyFilters} disabled={loading}>
          {loading ? 'Loading...' : 'Apply Filters'}
        </button>
      </div>

      <DataTable
        columns={columns}
        data={alerts}
        actions={actions}
        onAction={handleAction}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        searchable={false}
      />

      <AdminModal
        isOpen={modalOpen}
        title={actionType === 'view' ? 'Fraud Alert Details' : `Mark as ${actionType?.toUpperCase()}`}
        onClose={() => setModalOpen(false)}
        onSubmit={actionType === 'view' ? () => setModalOpen(false) : handleSubmitAction}
        submitText={actionType === 'view' ? 'Close' : `Mark as ${actionType}`}
        loading={modalLoading}
      >
        {selectedAlert && (
          <div className="modal-form">
            <div className="form-section">
              <h3>Merchant Information</h3>
              <div className="form-group">
                <label>Business Name</label>
                <p>{selectedAlert.merchant_business_name}</p>
              </div>
              <div className="form-group">
                <label>Credibility Score</label>
                <p>{selectedAlert.merchant_credibility_score.toFixed(2)}/5.0</p>
              </div>
              <div className="form-group">
                <label>Detection Date</label>
                <p>{new Date(selectedAlert.fraud_detection_date).toLocaleString()}</p>
              </div>
            </div>

            <div className="form-section">
              <h3>Fraud Analysis</h3>
              <div className="form-group">
                <label>Fraud Score</label>
                <div
                  style={{
                    fontSize: '24px',
                    fontWeight: 'bold',
                    color: getScoreColor(selectedAlert.fraud_score)
                  }}
                >
                  {selectedAlert.fraud_score}/100 - {getRiskLevel(selectedAlert.fraud_score)}
                </div>
              </div>
              <div className="form-group">
                <label>Fraud Reason</label>
                <p>{selectedAlert.fraud_reason}</p>
              </div>
              <div className="form-group">
                <label>Current Action</label>
                <p className={`action-badge action-${selectedAlert.fraud_action_taken}`}>
                  {selectedAlert.fraud_action_taken || 'none'}
                </p>
              </div>
            </div>

            {actionType !== 'view' && (
              <div className="form-section">
                <h3>Action Comments</h3>
                <textarea
                  value={actionComment}
                  onChange={(e) => setActionComment(e.target.value)}
                  placeholder="Add notes about this action (optional)..."
                  rows="4"
                  className="form-textarea"
                />
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
};

export default FraudAlertsManagement;