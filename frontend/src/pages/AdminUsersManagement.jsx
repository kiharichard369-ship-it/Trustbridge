import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchAllUsers,
  grantAdminPrivileges,
  selectUsers,
  selectAdminLoading,
  selectAdminError,
  selectUsersPagination,
  clearError
} from '../redux/adminSlice';
import DataTable from '../components/DataTable';
import AdminModal from '../components/AdminModal';
import FilterPanel from '../components/FilterPanel';
import ExportButton from '../components/ExportButton';
import '../styles/AdminUsersManagement.css';

const AdminUsersManagement = () => {
  const dispatch = useDispatch();
  const users = useSelector(selectUsers);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);
  const pagination = useSelector(selectUsersPagination);

  const [filters, setFilters] = useState({
    role: { label: 'Role', type: 'select', value: '', options: [
      { value: 'consumer', label: 'Consumer' },
      { value: 'merchant', label: 'Merchant' },
      { value: 'admin', label: 'Admin' }
    ]},
    status: { label: 'Status', type: 'select', value: '', options: [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
      { value: 'suspended', label: 'Suspended' }
    ]},
    search: { label: 'Search Email/Name', type: 'text', value: '' }
  });

  const [selectedUser, setSelectedUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadUsers = () => {
    dispatch(fetchAllUsers({
      role: filters.role.value || undefined,
      status: filters.status.value || undefined,
      search: filters.search.value || undefined,
      page: 1,
      limit: 20
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters({
      ...filters,
      [key]: { ...filters[key], value }
    });
  };

  const handleApplyFilters = () => {
    loadUsers();
  };

  const handleOpenModal = (user, type) => {
    setSelectedUser(user);
    setModalType(type);
    setModalOpen(true);
  };

  const handleGrantAdmin = async () => {
    setModalLoading(true);
    try {
      await dispatch(grantAdminPrivileges(selectedUser.user_id));
      alert(`Admin privileges granted to ${selectedUser.user_email}`);
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      alert('Error granting admin privileges: ' + err.message);
    } finally {
      setModalLoading(false);
    }
  };

  const columns = [
    {
      key: 'user_email',
      label: 'Email',
      width: '200px'
    },
    {
      key: 'user_name',
      label: 'Name',
      width: '150px'
    },
    {
      key: 'user_role',
      label: 'Role',
      width: '100px',
      render: (value) => (
        <span className={`role-badge role-${value}`}>{value}</span>
      )
    },
    {
      key: 'user_status',
      label: 'Status',
      width: '100px',
      render: (value) => (
        <span className={`status-badge status-${value}`}>{value}</span>
      )
    },
    {
      key: 'user_created_at',
      label: 'Created',
      width: '150px',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  const actions = [
    {
      type: 'view',
      label: '👁️',
      icon: '👁️'
    },
    {
      type: 'grant-admin',
      label: '⭐',
      icon: '⭐'
    }
  ];

  const handleAction = (actionType, user) => {
    if (actionType === 'view') {
      handleOpenModal(user, 'view');
    } else if (actionType === 'grant-admin') {
      if (user.user_role === 'admin') {
        alert('User is already an admin');
      } else {
        handleOpenModal(user, 'grant-admin');
      }
    }
  };

  const handlePageChange = (newPage) => {
    dispatch(fetchAllUsers({
      role: filters.role.value || undefined,
      status: filters.status.value || undefined,
      search: filters.search.value || undefined,
      page: newPage,
      limit: 20
    }));
  };

  const exportData = users.map(user => ({
    email: user.user_email,
    name: user.user_name,
    role: user.user_role,
    status: user.user_status,
    created_date: new Date(user.user_created_at).toLocaleString()
  }));

  return (
    <div className="admin-users-management">
      <div className="aum-header">
        <div>
          <h1>User Management</h1>
          <p>Manage user accounts and permissions</p>
        </div>
        <ExportButton data={exportData} filename="users_list" />
      </div>

      {error && (
        <div className="aum-error">
          <span>{error}</span>
          <button onClick={() => dispatch(clearError())} className="error-close">×</button>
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
        data={users}
        actions={actions}
        onAction={handleAction}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        searchable={false}
      />

      <AdminModal
        isOpen={modalOpen}
        title={modalType === 'view' ? 'User Details' : 'Grant Admin Privileges'}
        onClose={() => setModalOpen(false)}
        onSubmit={modalType === 'grant-admin' ? handleGrantAdmin : () => setModalOpen(false)}
        submitText={modalType === 'grant-admin' ? 'Grant Admin' : 'Close'}
        loading={modalLoading}
      >
        {selectedUser && (
          <div className="modal-form">
            <div className="form-group">
              <label>Email</label>
              <p>{selectedUser.user_email}</p>
            </div>
            <div className="form-group">
              <label>Name</label>
              <p>{selectedUser.user_name}</p>
            </div>
            <div className="form-group">
              <label>Current Role</label>
              <p><span className={`role-badge role-${selectedUser.user_role}`}>{selectedUser.user_role}</span></p>
            </div>
            <div className="form-group">
              <label>Status</label>
              <p><span className={`status-badge status-${selectedUser.user_status}`}>{selectedUser.user_status}</span></p>
            </div>
            <div className="form-group">
              <label>Joined</label>
              <p>{new Date(selectedUser.user_created_at).toLocaleString()}</p>
            </div>

            {modalType === 'grant-admin' && (
              <div className="form-warning">
                ⚠️ This will grant full admin privileges to this user. This action cannot be undone.
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
};

export default AdminUsersManagement;