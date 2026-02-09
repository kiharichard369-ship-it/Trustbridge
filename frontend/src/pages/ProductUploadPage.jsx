import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthToken } from '../redux/authSlice';
import axios from 'axios';
import '../styles/ProductUpload.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const categories = ['electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive'];

const ProductUploadPage = () => {
  const token = useSelector(selectAuthToken);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    product_name: '',
    product_description: '',
    product_category: 'electronics',
    product_price: '',
    product_stock_quantity: ''
  });

  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate files
    const validFiles = [];
    const newPreviews = [];

    files.forEach(file => {
      if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
        setError('Only JPEG, PNG, GIF, and WebP images are allowed');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError('Each image must be less than 5MB');
        return;
      }

      validFiles.push(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        newPreviews.push(e.target.result);
        if (newPreviews.length === validFiles.length) {
          setImagePreviews(prev => [...prev, ...newPreviews]);
        }
      };
      reader.readAsDataURL(file);
    });

    setImages(prev => [...prev, ...validFiles]);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.product_name) {
      errors.product_name = 'Product name is required';
    } else if (formData.product_name.length > 255) {
      errors.product_name = 'Name too long (max 255 characters)';
    }

    if (formData.product_price === '') {
      errors.product_price = 'Price is required';
    } else if (parseFloat(formData.product_price) <= 0) {
      errors.product_price = 'Price must be greater than 0';
    }

    if (formData.product_stock_quantity === '') {
      errors.product_stock_quantity = 'Stock quantity is required';
    } else if (parseInt(formData.product_stock_quantity) < 0) {
      errors.product_stock_quantity = 'Stock quantity cannot be negative';
    }

    if (images.length === 0) {
      errors.images = 'At least one image is required';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create product
      const productResponse = await axios.post(`${API_URL}/products`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const productId = productResponse.data.product.product_id;

      // Upload images
      for (let i = 0; i < images.length; i++) {
        const imageFormData = new FormData();
        imageFormData.append('image', images[i]);
        imageFormData.append('image_is_primary', i === 0 ? 'true' : 'false');
        imageFormData.append('image_alt_text', formData.product_name);

        await axios.post(`${API_URL}/products/${productId}/images`, imageFormData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/merchant/products');
      }, 2000);

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create product');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="product-upload">
        <div className="success-message">
          <h2>âœ“ Product Created Successfully!</h2>
          <p>Redirecting to products list...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="product-upload">
      <div className="upload-container">
        <h1>Add New Product</h1>

        {error && (
          <div className="alert alert-error">
            <span>âŒ</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="product-form">
          {/* Product Name */}
          <div className="form-group">
            <label>Product Name *</label>
            <input
              type="text"
              name="product_name"
              value={formData.product_name}
              onChange={handleInputChange}
              placeholder="Enter product name"
              className={validationErrors.product_name ? 'input-error' : ''}
              disabled={loading}
            />
            {validationErrors.product_name && (
              <span className="error-message">{validationErrors.product_name}</span>
            )}
          </div>

          {/* Description */}
          <div className="form-group">
            <label>Description</label>
            <textarea
              name="product_description"
              value={formData.product_description}
              onChange={handleInputChange}
              placeholder="Enter product description"
              rows="4"
              disabled={loading}
            />
          </div>

          {/* Category */}
          <div className="form-row">
            <div className="form-group">
              <label>Category *</label>
              <select
                name="product_category"
                value={formData.product_category}
                onChange={handleInputChange}
                disabled={loading}
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Price */}
            <div className="form-group">
              <label>Price (KES) *</label>
              <input
                type="number"
                name="product_price"
                value={formData.product_price}
                onChange={handleInputChange}
                placeholder="0"
                step="0.01"
                className={validationErrors.product_price ? 'input-error' : ''}
                disabled={loading}
              />
              {validationErrors.product_price && (
                <span className="error-message">{validationErrors.product_price}</span>
              )}
            </div>

            {/* Stock */}
            <div className="form-group">
              <label>Stock Quantity *</label>
              <input
                type="number"
                name="product_stock_quantity"
                value={formData.product_stock_quantity}
                onChange={handleInputChange}
                placeholder="0"
                className={validationErrors.product_stock_quantity ? 'input-error' : ''}
                disabled={loading}
              />
              {validationErrors.product_stock_quantity && (
                <span className="error-message">{validationErrors.product_stock_quantity}</span>
              )}
            </div>
          </div>

          {/* Images */}
          <div className="form-group">
            <label>Product Images * (at least 1 required)</label>
            <div className="image-upload">
              <input
                type="file"
                id="images"
                multiple
                accept="image/*"
                onChange={handleImageSelect}
                disabled={loading}
              />
              <label htmlFor="images" className="upload-label">
                <span className="upload-icon">ðŸ“¸</span>
                <span>Click to select images or drag and drop</span>
              </label>
            </div>

            {validationErrors.images && (
              <span className="error-message">{validationErrors.images}</span>
            )}

            {imagePreviews.length > 0 && (
              <div className="image-previews">
                <h4>Selected Images ({imagePreviews.length})</h4>
                <div className="preview-grid">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="preview-item">
                      <img src={preview} alt={`Preview ${index + 1}`} />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="remove-btn"
                        disabled={loading}
                      >
                        âœ•
                      </button>
                      {index === 0 && <span className="primary-badge">Primary</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner"></span> Creating Product...
              </>
            ) : (
              'Create Product'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProductUploadPage;