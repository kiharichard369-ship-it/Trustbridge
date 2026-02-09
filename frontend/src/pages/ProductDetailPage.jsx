import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { useSelector, useDispatch } from 'react-redux';
import { selectAuthToken, selectAuthUser } from '../redux/authSlice';
import axios from 'axios';
import '../styles/ProductDetail.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ProductDetailPage = () => {
  const { product_id } = useParams();
  const navigate = useNavigate();
  const token = useSelector(selectAuthToken);
  // eslint-disable-next-line no-unused-vars
  const user = useSelector(selectAuthUser);

  const [product, setProduct] = useState(null);
  const [priceHistory, setPriceHistory] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchProductDetails();
    fetchPriceHistory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product_id]);

  const fetchProductDetails = async () => {
    try {
      const response = await axios.get(`${API_URL}/products/${product_id}`);
      setProduct(response.data.product);
    } catch (err) {
      setError(err.response?.data?.message || 'Product not found');
    } finally {
      setLoading(false);
    }
  };

  const fetchPriceHistory = async () => {
    try {
      const response = await axios.get(`${API_URL}/prices/${product_id}/history`);
      setPriceHistory(response.data.statistics);
    } catch (err) {
      console.error('Failed to fetch price history');
    }
  };

  const handleAddToCart = async () => {
    if (!token) {
      navigate('/login');
      return;
    }

    setAddingToCart(true);
    try {
      await axios.post(
        `${API_URL}/cart/items`,
        { product_id: parseInt(product_id), item_quantity: quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(true);
      setTimeout(() => navigate('/consumer/cart'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return <div className="product-detail loading">Loading...</div>;
  }

  if (error) {
    return <div className="product-detail error"><h2>❌ {error}</h2></div>;
  }

  if (!product) {
    return <div className="product-detail error"><h2>Product not found</h2></div>;
  }

  return (
    <div className="product-detail">
      <div className="detail-container">
        {success && (
          <div className="alert alert-success">
            <span>✓</span> Added to cart! Redirecting...
          </div>
        )}

        <div className="detail-grid">
          {/* Images */}
          <div className="images-section">
            {product.product_image_url && (
              <img src={product.product_image_url} alt={product.product_name} className="main-image" />
            )}
            {product.product_images && product.product_images.length > 1 && (
              <div className="image-thumbnails">
                {product.product_images.map(img => (
                  <img key={img.image_id} src={img.image_url} alt="" />
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="details-section">
            <div className="product-header">
              <h1>{product.product_name}</h1>
              <p className="category">{product.product_category}</p>
            </div>

            {/* Merchant Info */}
            <div className="merchant-card">
              <h3>{product.merchant_business_name}</h3>
              <p>{product.merchant_location}</p>
              <div className="rating">⭐ {product.merchant_credibility_score.toFixed(1)}/5.0</div>
            </div>

            {/* Price Section */}
            <div className="price-section">
              <div className="current-price">
                <span className="label">Price</span>
                <span className="price">KES {product.product_price.toLocaleString()}</span>
              </div>

              {priceHistory && (
                <div className="price-history">
                  <div className="history-stat">
                    <span>30-day avg</span>
                    <strong>KES {priceHistory.average_price.toLocaleString()}</strong>
                  </div>
                  <div className="history-stat">
                    <span>Min price</span>
                    <strong>KES {priceHistory.min_price.toLocaleString()}</strong>
                  </div>
                  <div className="history-stat">
                    <span>Trend</span>
                    <strong>{priceHistory.price_trend}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            {product.product_description && (
              <div className="description">
                <h3>Description</h3>
                <p>{product.product_description}</p>
              </div>
            )}

            {/* Stock & Quantity */}
            <div className="purchase-section">
              <div className="stock-info">
                <span>Stock Available:</span>
                <strong>{product.product_stock_quantity} units</strong>
              </div>

              <div className="quantity-selector">
                <label>Quantity:</label>
                <div className="quantity-control">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
                  <input type="number" value={quantity} onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} min="1" max={product.product_stock_quantity} />
                  <button onClick={() => setQuantity(Math.min(product.product_stock_quantity, quantity + 1))}>+</button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={addingToCart || product.product_stock_quantity === 0}
                className="btn btn-primary btn-large"
              >
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;