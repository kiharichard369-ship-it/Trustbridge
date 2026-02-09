import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthToken } from '../redux/authSlice';
import '../styles/EditProduct.css';

const EditProduct = () => {
  const { product_id } = useParams();
  const navigate = useNavigate();
  const token = useSelector(selectAuthToken);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    product_name: '',
    product_description: '',
    product_category: '',
    product_price: '',
    product_stock_quantity: '',
    product_status: 'active'
  });

  useEffect(() => {
    if (token && product_id) {
      fetchProduct();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product_id, token]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`http://localhost:5000/api/products/${product_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch product');
      }

      const data = await response.json();
      const product = data.product;

      setFormData({
        product_name: product.product_name || '',
        product_description: product.product_description || '',
        product_category: product.product_category || '',
        product_price: product.product_price || '',
        product_stock_quantity: product.product_stock_quantity || '',
        product_status: product.product_status || 'active'
      });
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || 'Failed to fetch product');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      // Validate required fields
      if (!formData.product_name || !formData.product_category || !formData.product_price) {
        throw new Error('Please fill in all required fields');
      }

      const response = await fetch(`http://localhost:5000/api/products/${product_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_name: formData.product_name,
          product_description: formData.product_description,
          product_category: formData.product_category,
          product_price: parseFloat(formData.product_price),
          product_stock_quantity: parseInt(formData.product_stock_quantity),
          product_status: formData.product_status
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update product');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/merchant/products');
      }, 1500);
    } catch (err) {
      console.error('Submit error:', err);
      setError(err.message || 'Failed to update product');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="edit-product loading">Loading product...</div>;
  }

  return (
    <div className="edit-product">
      <div className="page-header">
        <h1>Edit Product</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate('/merchant/products')}
        >
          Back to Products
        </button>
      </div>

      {error && (
        <div className="error-message">
          <span>❌</span> {error}
        </div>
      )}
      {success && (
        <div className="success-message">
          <span>✅</span> Product updated successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="edit-product-form">
        <div className="form-group">
          <label htmlFor="product_name">Product Name *</label>
          <input
            type="text"
            id="product_name"
            name="product_name"
            value={formData.product_name}
            onChange={handleChange}
            required
            placeholder="Enter product name"
            maxLength="255"
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="product_description">Description</label>
          <textarea
            id="product_description"
            name="product_description"
            value={formData.product_description}
            onChange={handleChange}
            placeholder="Describe your product"
            rows="5"
            disabled={submitting}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="product_category">Category *</label>
            <select
              id="product_category"
              name="product_category"
              value={formData.product_category}
              onChange={handleChange}
              required
              disabled={submitting}
            >
              <option value="">Select a category</option>
              <option value="electronics">Electronics</option>
              <option value="fashion">Fashion</option>
              <option value="home_garden">Home & Garden</option>
              <option value="books_media">Books & Media</option>
              <option value="health_beauty">Health & Beauty</option>
              <option value="automotive">Automotive</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="product_price">Price (KES) *</label>
            <input
              type="number"
              id="product_price"
              name="product_price"
              value={formData.product_price}
              onChange={handleChange}
              required
              placeholder="0.00"
              step="0.01"
              min="0"
              disabled={submitting}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="product_stock_quantity">Stock Quantity *</label>
            <input
              type="number"
              id="product_stock_quantity"
              name="product_stock_quantity"
              value={formData.product_stock_quantity}
              onChange={handleChange}
              required
              placeholder="0"
              min="0"
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="product_status">Status *</label>
            <select
              id="product_status"
              name="product_status"
              value={formData.product_status}
              onChange={handleChange}
              required
              disabled={submitting}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/merchant/products')}
            disabled={submitting}
          >
            Cancel
          </button>
          <button 
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? '⏳ Updating...' : '✅ Update Product'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;