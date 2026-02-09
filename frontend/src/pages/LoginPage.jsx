import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, selectAuthLoading, selectAuthError, selectAuthUser, clearError } from '../redux/authSlice';
import '../styles/LoginPage.css';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    user_email: '',
    user_password: ''
  });
  const [validationErrors, setValidationErrors] = useState({});

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);
  const user = useSelector(selectAuthUser);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      // Redirect based on role
      const dashboards = {
        consumer: '/consumer/dashboard',
        merchant: '/merchant/dashboard',
        admin: '/admin/dashboard'
      };
      navigate(dashboards[user.user_role] || '/');
    }
  }, [user, navigate]);

  const validateForm = () => {
    const errors = {};

    if (!formData.user_email) {
      errors.user_email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.user_email)) {
      errors.user_email = 'Invalid email format';
    }

    if (!formData.user_password) {
      errors.user_password = 'Password is required';
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    dispatch(clearError());
    dispatch(loginUser(formData));
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Login to TrustBridge</h1>
        <p className="login-subtitle">Access your account</p>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="alert alert-error">
              <span className="alert-icon">❌</span>
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="user_email">Email Address</label>
            <input
              type="email"
              id="user_email"
              name="user_email"
              value={formData.user_email}
              onChange={handleChange}
              placeholder="your@email.com"
              className={validationErrors.user_email ? 'input-error' : ''}
              disabled={loading}
            />
            {validationErrors.user_email && (
              <span className="error-message">{validationErrors.user_email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="user_password">Password</label>
            <input
              type="password"
              id="user_password"
              name="user_password"
              value={formData.user_password}
              onChange={handleChange}
              placeholder="••••••••"
              className={validationErrors.user_password ? 'input-error' : ''}
              disabled={loading}
            />
            {validationErrors.user_password && (
              <span className="error-message">{validationErrors.user_password}</span>
            )}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-full"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span> Logging in...
              </>
            ) : (
              'Login'
            )}
          </button>
        </form>

        <div className="login-footer">
          <p>Don't have an account? <Link to="/register">Register here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
