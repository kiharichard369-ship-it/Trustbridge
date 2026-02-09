import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
// eslint-disable-next-line no-unused-vars
import { registerUser, selectAuthLoading, selectAuthError, selectAuthSuccess, clearError, clearSuccess } from '../redux/authSlice';
import '../styles/RegisterPage.css';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    user_email: '',
    user_password: '',
    user_password_confirm: '',
    user_name: '',
    user_role: 'consumer'
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);
  const success = useSelector(selectAuthSuccess);

  // Redirect to login on success
  useEffect(() => {
    if (success) {
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    }
  }, [success, navigate]);

  const calculatePasswordStrength = (password) => {
    if (!password) return '';
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) strength++;

    if (strength < 2) return 'weak';
    if (strength < 4) return 'medium';
    return 'strong';
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.user_name) {
      errors.user_name = 'Name is required';
    } else if (formData.user_name.length > 255) {
      errors.user_name = 'Name is too long (max 255 characters)';
    }

    if (!formData.user_email) {
      errors.user_email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.user_email)) {
      errors.user_email = 'Invalid email format';
    }

    if (!formData.user_password) {
      errors.user_password = 'Password is required';
    } else if (formData.user_password.length < 8) {
      errors.user_password = 'Password must be at least 8 characters';
    }

    if (formData.user_password !== formData.user_password_confirm) {
      errors.user_password_confirm = 'Passwords do not match';
    }

    if (!formData.user_role) {
      errors.user_role = 'Please select a role';
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'user_password') {
      setPasswordStrength(calculatePasswordStrength(value));
    }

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
    
    // Send registration without confirm password
    const { user_password_confirm, ...registrationData } = formData;
    dispatch(registerUser(registrationData));
  };

  return (
    <div className="register-container">
      <div className="register-card">
        <h1>Create TrustBridge Account</h1>
        <p className="register-subtitle">Join our e-commerce trust platform</p>

        {success && (
          <div className="alert alert-success">
            <span className="alert-icon">✓</span>
            Registration successful! Redirecting to login...
          </div>
        )}

        <form onSubmit={handleSubmit} className="register-form">
          {error && (
            <div className="alert alert-error">
              <span className="alert-icon">❌</span>
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="user_name">Full Name</label>
            <input
              type="text"
              id="user_name"
              name="user_name"
              value={formData.user_name}
              onChange={handleChange}
              placeholder="John Doe"
              className={validationErrors.user_name ? 'input-error' : ''}
              disabled={loading}
            />
            {validationErrors.user_name && (
              <span className="error-message">{validationErrors.user_name}</span>
            )}
          </div>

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
            {formData.user_password && (
              <div className={`password-strength strength-${passwordStrength}`}>
                Strength: <strong>{passwordStrength}</strong>
              </div>
            )}
            {validationErrors.user_password && (
              <span className="error-message">{validationErrors.user_password}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="user_password_confirm">Confirm Password</label>
            <input
              type="password"
              id="user_password_confirm"
              name="user_password_confirm"
              value={formData.user_password_confirm}
              onChange={handleChange}
              placeholder="••••••••"
              className={validationErrors.user_password_confirm ? 'input-error' : ''}
              disabled={loading}
            />
            {validationErrors.user_password_confirm && (
              <span className="error-message">{validationErrors.user_password_confirm}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="user_role">I want to register as:</label>
            <select
              id="user_role"
              name="user_role"
              value={formData.user_role}
              onChange={handleChange}
              className={validationErrors.user_role ? 'input-error' : ''}
              disabled={loading}
            >
              <option value="consumer">Consumer (Buyer)</option>
              <option value="merchant">Merchant (Seller)</option>
              <option value="admin">Administrator</option>
            </select>
            {validationErrors.user_role && (
              <span className="error-message">{validationErrors.user_role}</span>
            )}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-full"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span> Creating account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="register-footer">
          <p>Already have an account? <Link to="/login">Login here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
