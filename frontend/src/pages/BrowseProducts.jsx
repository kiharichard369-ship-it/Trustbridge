import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import '../styles/BrowseProducts.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const BrowseProducts = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [priceRange, setPriceRange] = useState([0, 100000]);
  const [credibilityFilter, setCredibilityFilter] = useState('any');
  const [sortBy, setSortBy] = useState('price-asc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const categories = [
    'electronics',
    'fashion',
    'home_garden',
    'books_media',
    'health_beauty',
    'automotive'
  ];

  useEffect(() => {
    fetchProducts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, priceRange, credibilityFilter, sortBy, page]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let url = `${API_URL}/products?page=${page}&limit=12`;

      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (category) url += `&category=${category}`;

      console.log('📡 Fetching from:', url);
      
      const response = await axios.get(url);
      
      console.log('✅ Products response:', response.data);
     
      
      // The backend returns 'products'
      const data = response.data.products || [];

      // Apply filtering and sorting on frontend (simplified)
      let filtered = data
        .filter((p) => p.product_price >= priceRange[0] && p.product_price <= priceRange[1])
        .filter((p) => {
          if (credibilityFilter === 'any') return true;
          if (credibilityFilter === '4+') return p.merchant_credibility_score >= 4;
          if (credibilityFilter === '3+') return p.merchant_credibility_score >= 3;
          return true;
        });

      // Apply sorting
      if (sortBy === 'price-asc') {
        filtered.sort((a, b) => a.product_price - b.product_price);
      } else if (sortBy === 'price-desc') {
        filtered.sort((a, b) => b.product_price - a.product_price);
      } else if (sortBy === 'credibility') {
        filtered.sort((a, b) => b.merchant_credibility_score - a.merchant_credibility_score);
      }

      setProducts(filtered);
      setTotalPages(response.data.pagination?.pages || 1);
      
      console.log(`✅ Loaded ${filtered.length} products`);
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setError('Failed to load products. Please try again.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, priceRange, credibilityFilter, sortBy, page]);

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
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Product name..."
            />
          </div>

          {/* Category */}
          <div className="filter-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace(/_/g, ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="filter-group">
            <label>Price Range: KES {priceRange[0].toLocaleString()} - KES {priceRange[1].toLocaleString()}</label>
            <input
              type="range"
              min="0"
              max="100000"
              value={priceRange[1]}
              onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
            />
          </div>

          {/* Credibility */}
          <div className="filter-group">
            <label>Merchant Credibility</label>
            <select
              value={credibilityFilter}
              onChange={(e) => setCredibilityFilter(e.target.value)}
            >
              <option value="any">Any</option>
              <option value="4+">4.0+ Stars</option>
              <option value="3+">3.0+ Stars</option>
            </select>
          </div>

          {/* Sort */}
          <div className="filter-group">
            <label>Sort By</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="credibility">Credibility</option>
            </select>
          </div>
        </aside>

        {/* Products Grid */}
        <main className="products-main">
          <div className="results-header">
            <h2>Products</h2>
            <p>{products.length} results found</p>
          </div>

          {error && (
            <div className="error-message">
              <span>❌</span> {error}
            </div>
          )}

          {loading ? (
            <div className="loading">Loading products...</div>
          ) : products.length > 0 ? (
            <>
              <div className="products-grid">
                {products.map((product) => (
                  <div
                    key={product.product_id}
                    className="product-card"
                    onClick={() => navigate(`/product/${product.product_id}`)}
                  >
                    <div className="product-image">
                      {product.product_image_url && (
                        <img src={product.product_image_url} alt={product.product_name} />
                      )}
                    </div>
                    <div className="product-info">
                      <h3>{product.product_name.substring(0, 50)}</h3>
                      <p className="price">KES {(typeof product.product_price === 'number' ? product.product_price : 0).toLocaleString()}</p>
                      <div className="merchant-row">
                        <span className="merchant">{product.merchant_business_name}</span>
                        <span className="rating">⭐ {(typeof product.merchant_credibility_score === 'number' ? product.merchant_credibility_score : 0).toFixed(1)}</span>
                      </div>
                      <button
                        className="btn-add-cart"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/product/${product.product_id}`);
                        }}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {page} of {totalPages}</span>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="no-results">
              <p>No products found. Try adjusting your filters.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default BrowseProducts;