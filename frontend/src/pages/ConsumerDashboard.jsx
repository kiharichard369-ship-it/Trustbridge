import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import '../styles/ConsumerDashboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ConsumerDashboard = () => {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const categories = [
    { id: 'electronics', label: 'Electronics', icon: '📱' },
    { id: 'fashion', label: 'Fashion', icon: '👔' },
    { id: 'home_garden', label: 'Home & Garden', icon: '🏠' },
    { id: 'books_media', label: 'Books & Media', icon: '📚' },
    { id: 'health_beauty', label: 'Health & Beauty', icon: '💄' },
    { id: 'automotive', label: 'Automotive', icon: '🚗' }
  ];

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  const fetchFeaturedProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('📡 Fetching featured products from:', `${API_URL}/products?limit=6`);
      
      const response = await axios.get(`${API_URL}/products?limit=6`);
      
      console.log('✅ Response received:', response.data);
      
      // The backend returns 'products', not 'data'
      const products = response.data.products || [];
      setFeaturedProducts(products);
    } catch (error) {
      console.error('❌ Error fetching featured products:', error);
      setError('Failed to load featured products');
      setFeaturedProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (categoryId) => {
    navigate(`/products?category=${categoryId}`);
  };

  return (
    <div className="consumer-dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.user_name}!</h1>
        <p>Find great deals on verified products from trusted merchants</p>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <input
          type="text"
          placeholder="Search for products..."
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              navigate(`/products?search=${e.target.value}`);
            }
          }}
          className="search-input"
        />
      </div>

      {/* Categories */}
      <section className="categories-section">
        <h2>Browse Categories</h2>
        <div className="categories-grid">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className="category-card"
              onClick={() => handleCategoryClick(cat.id)}
            >
              <span className="category-icon">{cat.icon}</span>
              <span className="category-label">{cat.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="featured-section">
        <h2>Featured Products</h2>
        {error && (
          <div className="error-message">
            <span>❌</span> {error}
          </div>
        )}
        {loading ? (
          <div className="loading">Loading products...</div>
        ) : featuredProducts.length > 0 ? (
          <div className="products-grid">
            {featuredProducts.map((product) => (
              <div key={product.product_id} className="product-card">
                {product.product_image_url && (
                  <img src={product.product_image_url} alt={product.product_name} />
                )}
                <h3>{product.product_name}</h3>
                <p className="price">KES {(typeof product.product_price === 'number' ? product.product_price : 0).toLocaleString()}</p>
                <div className="merchant-info">
                  <span className="merchant-name">{product.merchant_business_name}</span>
                  <span className="credibility">⭐ {(typeof product.merchant_credibility_score === 'number' ? product.merchant_credibility_score : 0).toFixed(1)}</span>
                </div>
                <button
                  className="btn-view"
                  onClick={() => navigate(`/product/${product.product_id}`)}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-products">
            <p>No products available yet. Check back soon!</p>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="quick-actions">
        <button onClick={() => navigate('/products')} className="btn-action">
          Browse All Products
        </button>
        <button onClick={() => navigate('/price-comparison')} className="btn-action">
          Price Comparison
        </button>
        <button onClick={() => navigate('/cart')} className="btn-action">
          Shopping Cart
        </button>
      </section>
    </div>
  );
};

export default ConsumerDashboard;