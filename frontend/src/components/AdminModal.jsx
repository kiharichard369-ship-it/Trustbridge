import React from 'react';
import '../styles/AdminModal.css';

const AdminModal = ({ isOpen, title, children, onClose, onSubmit, submitText = 'Submit', loading = false }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {children}
        </div>
        <div className="modal-footer">
          <button className="modal-btn-cancel" onClick={onClose}>Cancel</button>
          <button 
            className="modal-btn-submit" 
            onClick={onSubmit}
            disabled={loading}
          >
            {loading ? 'Processing...' : submitText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminModal;