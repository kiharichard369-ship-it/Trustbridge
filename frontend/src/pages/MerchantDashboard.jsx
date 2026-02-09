import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthUser, selectAuthToken } from '../redux/authSlice';
import axios from 'axios';
import '../styles/MerchantDashboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const MerchantDashboard = () => {
  const user = useSelector(selectAuthUser);
  const token = useSelector(selectAuthToken);
  // eslint-disable-next-line no-unused-vars
  const navigate = useNavigate();

  const [merchant, setMerchant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    total_products: 0,
    active_products: 0
  });
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [formData, setFormData] = useState({
    merchant_business_name: '',
    merchant_business_registration: '',
    merchant_phone_number: '',
    merchant_location: '',
    merchant_description: ''
  });
  const [formError, setFormError] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('No authentication token available. Please login again.');
      setLoading(false);
      return;
    }

    if (!user) {
      setError('User data not found. Please login again.');
      setLoading(false);
      return;
    }

    fetchMerchantData();
    fetchProducts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  const fetchMerchantData = async () => {
    try {
      const response = await axios.get(`${API_URL}/merchant/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setMerchant(response.data.merchant);
      setError(null);
      setShowProfileForm(false);
    } catch (err) {
      if (err.response?.status === 404) {
        // Merchant profile doesn't exist yet - show form
        setMerchant(null);
        setShowProfileForm(true);
        setError(null);
      } else {
        setError(err.response?.data?.message || 'Failed to load profile');
        setMerchant(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products?limit=5`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setProducts(response.data.products || []);
      setStats({
        total_products: response.data.pagination.total,
        active_products: response.data.products.length
      });
    } catch (err) {
      console.error('Products fetch error:', err);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);

    try {
      const response = await axios.post(`${API_URL}/merchant/register`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ Merchant profile created:', response.data);
      setFormData({
        merchant_business_name: '',
        merchant_business_registration: '',
        merchant_phone_number: '',
        merchant_location: '',
        merchant_description: ''
      });
      setShowProfileForm(false);
      
      // Refresh merchant data
      fetchMerchantData();
    } catch (err) {
      console.error('Profile creation error:', err);
      setFormError(err.response?.data?.message || 'Failed to create merchant profile');
    } finally {
      setFormLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'pending': '#f39c12',
      'verified': '#27ae60',
      'rejected': '#e74c3c',
      'suspended': '#95a5a6'
    };
    return <span className="status-badge" style={{ backgroundColor: colors[status] }}>{status}</span>;
  };

  if (loading) {
    return <div className="merchant-dashboard loading">Loading...</div>;
  }

  return (
    <div className="merchant-dashboard">
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <h1>🏪 Merchant Dashboard</h1>
          <p className="welcome-text">Welcome back, {user?.user_name}!</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert alert-error">
            <span>❌</span> {error}
          </div>
        )}

        {/* Create Merchant Profile Form */}
        {showProfileForm && (
          <div className="merchant-card">
            <div className="card-header">
              <h2>Complete Your Merchant Profile</h2>
              <p>Please provide your business details to get started</p>
            </div>
            <div className="card-body">
              {formError && (
                <div className="alert alert-error">
                  <span>❌</span> {formError}
                </div>
              )}

              <form onSubmit={handleCreateProfile} className="merchant-form">
                <div className="form-group">
                  <label htmlFor="merchant_business_name">Business Name *</label>
                  <input
                    type="text"
                    id="merchant_business_name"
                    name="merchant_business_name"
                    value={formData.merchant_business_name}
                    onChange={handleFormChange}
                    placeholder="Your business name"
                    required
                    maxLength="255"
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="merchant_business_registration">Business Registration Number *</label>
                  <input
                    type="text"
                    id="merchant_business_registration"
                    name="merchant_business_registration"
                    value={formData.merchant_business_registration}
                    onChange={handleFormChange}
                    placeholder="e.g., KRA PIN or Registration Number"
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="merchant_phone_number">Phone Number *</label>
                  <input
                    type="tel"
                    id="merchant_phone_number"
                    name="merchant_phone_number"
                    value={formData.merchant_phone_number}
                    onChange={handleFormChange}
                    placeholder="+254XXXXXXXXX or 0XXXXXXXXX"
                    required
                    pattern="^(\+254|0)[0-9]{9}$"
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="merchant_location">Location</label>
                  <input
                    type="text"
                    id="merchant_location"
                    name="merchant_location"
                    value={formData.merchant_location}
                    onChange={handleFormChange}
                    placeholder="City, Region, Country"
                    disabled={formLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="merchant_description">Business Description</label>
                  <textarea
                    id="merchant_description"
                    name="merchant_description"
                    value={formData.merchant_description}
                    onChange={handleFormChange}
                    placeholder="Tell us about your business..."
                    maxLength="1000"
                    rows="4"
                    disabled={formLoading}
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={formLoading}
                  >
                    {formLoading ? '⏳ Creating Profile...' : '✓ Create Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Merchant Info Card */}
        {merchant && (
          <div className="merchant-card">
            <div className="card-header">
              <h2>Business Profile</h2>
            </div>
            <div className="card-body">
              <div className="info-grid">
                <div className="info-item">
                  <label>Business Name</label>
                  <p>{merchant.merchant_business_name}</p>
                </div>
                <div className="info-item">
                  <label>Phone</label>
                  <p>{merchant.merchant_phone_number}</p>
                </div>
                <div className="info-item">
                  <label>Location</label>
                  <p>{merchant.merchant_location || 'Not specified'}</p>
                </div>
                <div className="info-item">
                  <label>Verification Status</label>
                  {getStatusBadge(merchant.merchant_verification_status)}
                </div>
                <div className="info-item">
                  <label>Credibility Score</label>
                  <p className="score">{(typeof merchant.merchant_credibility_score === 'number' ? merchant.merchant_credibility_score : 0).toFixed(1)}/5.0 ⭐</p>
                </div>
              </div>
              <Link to="/merchant/profile/edit" className="btn btn-secondary">
                Edit Profile
              </Link>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        {merchant && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>Total Products</h3>
                <p className="stat-number">{stats.total_products}</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>Active Products</h3>
                <p className="stat-number">{stats.active_products}</p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        {merchant && (
          <div className="quick-actions">
            <h3>Quick Actions</h3>
            <div className="action-buttons">
              <Link to="/merchant/product/new" className="btn btn-primary">
                + Add New Product
              </Link>
              <Link to="/merchant/products" className="btn btn-secondary">
                View All Products
              </Link>
            </div>
          </div>
        )}

        {/* Recent Products */}
        {merchant && products.length > 0 && (
          <div className="recent-products">
            <h3>Recent Products</h3>
            <div className="products-list">
              {products.map(product => (
                <div key={product.product_id} className="product-row">
                  {product.product_image_url && (
                    <img src={product.product_image_url} alt={product.product_name} className="product-thumb" />
                  )}
                  <div className="product-info">
                    <h4>{product.product_name}</h4>
                    <p className="category">{product.product_category}</p>
                  </div>
                  <div className="product-price">KES {(typeof product.product_price === 'number' ? product.product_price : 0).toLocaleString()}</div>
                  <div className="product-stock">{product.product_stock_quantity} in stock</div>
                  <Link to={`/merchant/product/${product.product_id}/edit`} className="btn btn-sm">
                    Edit
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MerchantDashboard;