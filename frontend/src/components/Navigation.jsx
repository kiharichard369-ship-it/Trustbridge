import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectAuthUser, logout } from '../redux/authSlice';
import '../styles/Navigation.css';

const Navigation = () => {
  const user = useSelector(selectAuthUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // Memoize admin menu items for performance
  const adminMenuItems = useMemo(
    () => [
      { label: 'Dashboard', path: '/admin/dashboard' },
      { label: 'Verifications', path: '/admin/verification' },
      { label: 'Users', path: '/admin/users' },
      { label: 'Fraud Alerts', path: '/admin/fraud-alerts' },
      { label: 'Login Activity', path: '/admin/login-activity' },
      { label: 'Market Intelligence', path: '/admin/market-intelligence' }
    ],
    []
  );

  return (
    <nav className="navigation">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <span className="logo-icon">🛒</span> TrustBridge
        </Link>

        <div className="nav-menu">
          {!user ? (
            // Not logged in
            <>
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/register" className="nav-link nav-link-register">Register</Link>
            </>
          ) : (
            // Logged in
            <>
              <div className="nav-user-info">
                <span className="user-name">{user.user_name}</span>
                <span className="user-role">{user.user_role}</span>
              </div>

              {user.user_role === 'consumer' && (
                <Link to="/consumer/dashboard" className="nav-link">Dashboard</Link>
              )}

              {user.user_role === 'merchant' && (
                <Link to="/merchant/dashboard" className="nav-link">Dashboard</Link>
              )}

              {user.user_role === 'admin' && (
                <div className="nav-admin-dropdown">
                  <Link to="/admin/dashboard" className="nav-link nav-link-admin">Admin Panel</Link>
                  <div className="admin-menu">
                    {adminMenuItems.map((item) => (
                      <Link key={item.path} to={item.path} className="admin-menu-item">
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={handleLogout} className="nav-link nav-logout">Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;