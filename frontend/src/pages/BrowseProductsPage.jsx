import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuthToken } from '../redux/authSlice';
import axios from 'axios';
import '../styles/BrowseProducts.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const categories = ['electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive'];

const BrowseProductsPage = () => {
  const token = useSelector(selectAuthToken);
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    page: 1,
    limit: 12
  });

  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
    current_page: 1
  });

  useEffect(() => {
    fetchProducts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: filters.page,
        limit: filters.limit
      });

      if (filters.search) params.append('search', filters.search);
      if (filters.category) params.append('category', filters.category);

      const response = await axios.get(`${API_URL}/products?${params}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      setProducts(response.data.products || []);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };

  return (
    <div className="browse-products">
      <div className="browse-container">
        {/* Filters Sidebar */}
        <aside className="filters-sidebar">
          <h3>Filters</h3>

          {/* Search */}
          <div className="filter-group">
            <label>Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search products..."
              className="filter-input"
            />
          </div>

          {/* Category */}
          <div className="filter-group">
            <label>Category</label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="filter-select"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat.replace(/_/g, ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Clear Filters */}
          <button
            onClick={() => {
              setFilters({ search: '', category: '', page: 1, limit: 12 });
              setSearchParams({});
            }}
            className="btn btn-secondary"
          >
            Clear Filters
          </button>
        </aside>

        {/* Products Section */}
        <main className="products-section">
          {error && (
            <div className="alert alert-error">
              <span>❌</span> {error}
            </div>
          )}

          {loading ? (
            <div className="loading">Loading products...</div>
          ) : products.length > 0 ? (
            <>
              <div className="results-info">
                Showing {products.length} of {pagination.total} products
              </div>

              <div className="products-grid">
                {products.map(product => (
                  <div key={product.product_id} className="product-card">
                    {product.product_image_url && (
                      <div className="product-image">
                        <img src={product.product_image_url} alt={product.product_name} />
                      </div>
                    )}
                    <div className="product-details">
                      <h3>{product.product_name}</h3>
                      <p className="category">{product.product_category}</p>
                      <p className="merchant">
                        {product.merchant_business_name}
                        <span className="rating">⭐ {product.merchant_credibility_score.toFixed(1)}</span>
                      </p>
                      <div className="price-section">
                        <div className="price">KES {product.product_price.toLocaleString()}</div>
                        <div className="stock">Stock: {product.product_stock_quantity}</div>
                      </div>
                      <div className="actions">
                        <Link to={`/consumer/product/${product.product_id}`} className="btn btn-secondary">
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => handleFilterChange('page', Math.max(1, filters.page - 1))}
                    disabled={filters.page === 1}
                    className="btn"
                  >
                    Previous
                  </button>
                  <span className="page-info">
                    Page {pagination.current_page} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => handleFilterChange('page', Math.min(pagination.pages, filters.page + 1))}
                    disabled={filters.page === pagination.pages}
                    className="btn"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="no-results">
              <p>No products found matching your criteria</p>
              <Link to="/consumer/browse" className="btn btn-primary">
                Clear Filters
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default BrowseProductsPage;