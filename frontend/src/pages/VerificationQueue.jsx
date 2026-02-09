import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
// eslint-disable-next-line no-unused-vars
import axios from 'axios';
import {
  fetchVerificationRequests,
  approveVerification,
  rejectVerification,
  selectVerificationRequests,
  selectVerificationLoading,
  selectVerificationError,
  selectVerificationPagination,
  clearError
} from '../redux/verificationSlice';
import DataTable from '../components/DataTable';
import AdminModal from '../components/AdminModal';
import ExportButton from '../components/ExportButton';
import '../styles/VerificationQueue.css';

// eslint-disable-next-line no-unused-vars
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const VerificationQueue = () => {
  const dispatch = useDispatch();
  const requests = useSelector(selectVerificationRequests);
  const loading = useSelector(selectVerificationLoading);
  const error = useSelector(selectVerificationError);
  const pagination = useSelector(selectVerificationPagination);

  const [status, setStatus] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [comments, setComments] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchVerificationRequests({ status, page: 1, limit: 20 }));
  }, [dispatch, status]);

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
  };

  const handleOpenModal = (request, type) => {
    setSelectedRequest(request);
    setActionType(type);
    setComments('');
    setModalOpen(true);
  };

  const handleSubmitAction = async () => {
    if (!comments.trim() && actionType === 'reject') {
      alert('Please provide a reason for rejection');
      return;
    }

    setModalLoading(true);
    try {
      if (actionType === 'approve') {
        await dispatch(approveVerification({
          verificationId: selectedRequest.verification_id,
          comments
        }));
        alert('Merchant verification approved!');
      } else if (actionType === 'reject') {
        await dispatch(rejectVerification({
          verificationId: selectedRequest.verification_id,
          comments
        }));
        alert('Merchant verification rejected!');
      }
      setModalOpen(false);
      dispatch(fetchVerificationRequests({ status, page: pagination.page, limit: pagination.limit }));
    } catch (err) {
      alert('Error processing verification: ' + err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const columns = [
    {
      key: 'merchant_business_name',
      label: 'Business Name',
      width: '200px'
    },
    {
      key: 'user_email',
      label: 'Email',
      width: '200px'
    },
    {
      key: 'merchant_phone_number',
      label: 'Phone',
      width: '150px'
    },
    {
      key: 'merchant_business_registration',
      label: 'Registration Number',
      width: '150px'
    },
    {
      key: 'merchant_location',
      label: 'Location',
      width: '150px'
    },
    {
      key: 'verification_submitted_date',
      label: 'Submitted',
      width: '150px',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  const actions = [
    {
      type: 'approve',
      label: '✅',
      icon: '✅'
    },
    {
      type: 'view',
      label: '👁️',
      icon: '👁️'
    },
    {
      type: 'reject',
      label: '❌',
      icon: '❌'
    }
  ];

  const handleAction = (actionType, request) => {
    if (actionType === 'view') {
      setSelectedRequest(request);
      setModalOpen(true);
      setActionType('view');
    } else {
      handleOpenModal(request, actionType);
    }
  };

  const handlePageChange = (newPage) => {
    dispatch(fetchVerificationRequests({ status, page: newPage, limit: 20 }));
  };

  const exportData = requests.map(req => ({
    business_name: req.merchant_business_name,
    email: req.user_email,
    phone: req.merchant_phone_number,
    registration: req.merchant_business_registration,
    location: req.merchant_location,
    submitted_date: new Date(req.verification_submitted_date).toLocaleString(),
    status: req.verification_status
  }));

  return (
    <div className="verification-queue">
      <div className="vq-header">
        <div>
          <h1>Merchant Verification Queue</h1>
          <p>Review and approve merchant applications</p>
        </div>
        <ExportButton data={exportData} filename="verification_queue" />
      </div>

      {error && (
        <div className="vq-error">
          <span>{error}</span>
          <button onClick={() => dispatch(clearError())} className="error-close">×</button>
        </div>
      )}

      <div className="vq-filters">
        <div className="status-filter">
          {['pending', 'approved', 'rejected'].map(s => (
            <button
              key={s}
              className={`status-btn ${status === s ? 'active' : ''}`}
              onClick={() => handleStatusChange(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={requests}
        actions={actions}
        onAction={handleAction}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        searchable={false}
      />

      <AdminModal
        isOpen={modalOpen}
        title={actionType === 'view' ? 'Verification Details' : `${actionType?.toUpperCase()} Merchant`}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitAction}
        submitText={actionType === 'approve' ? 'Approve' : actionType === 'reject' ? 'Reject' : 'Close'}
        loading={modalLoading}
      >
        {selectedRequest && (
          <div className="modal-form">
            <div className="form-section">
              <h3>Merchant Information</h3>
              <div className="form-group">
                <label>Business Name</label>
                <p>{selectedRequest.merchant_business_name}</p>
              </div>
              <div className="form-group">
                <label>Email</label>
                <p>{selectedRequest.user_email}</p>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <p>{selectedRequest.merchant_phone_number}</p>
              </div>
              <div className="form-group">
                <label>Business Registration</label>
                <p>{selectedRequest.merchant_business_registration}</p>
              </div>
              <div className="form-group">
                <label>Location</label>
                <p>{selectedRequest.merchant_location}</p>
              </div>
              <div className="form-group">
                <label>Submitted Date</label>
                <p>{new Date(selectedRequest.verification_submitted_date).toLocaleString()}</p>
              </div>
            </div>

            {actionType !== 'view' && (
              <div className="form-section">
                <h3>{actionType === 'approve' ? 'Approval' : 'Rejection'} Comments</h3>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder={actionType === 'reject' ? 'Please provide reason for rejection (required)' : 'Optional comments...'}
                  required={actionType === 'reject'}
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

export default VerificationQueue;