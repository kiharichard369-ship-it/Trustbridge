import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/PriceComparison.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const PriceComparisonPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [results, setResults] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('price');

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchTerm.trim()) {
      setError('Please enter a product name');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(`${API_URL}/prices/compare`, {
        params: { product_name: searchTerm }
      });

      let products = response.data.products || [];

      // Sort
      if (sortBy === 'price') {
        products.sort((a, b) => a.product_price - b.product_price);
      } else if (sortBy === 'rating') {
        products.sort((a, b) => b.merchant_credibility_score - a.merchant_credibility_score);
      }

      setResults(products);
      setComparison(response.data.comparison);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="price-comparison">
      <div className="comparison-container">
        <h1>📊 Price Comparison Tool</h1>
        <p>Find the best prices across verified merchants</p>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for a product..."
            className="search-input"
          />
          <button type="submit" className="btn btn-primary">
            Compare Prices
          </button>
        </form>

        {error && (
          <div className="alert alert-error">
            <span>❌</span> {error}
          </div>
        )}

        {/* Comparison Stats */}
        {comparison && (
          <div className="comparison-stats">
            <div className="stat">
              <strong>Lowest Price</strong>
              <span>KES {comparison.lowest_price?.toLocaleString()}</span>
            </div>
            <div className="stat">
              <strong>Highest Price</strong>
              <span>KES {comparison.highest_price?.toLocaleString()}</span>
            </div>
            <div className="stat">
              <strong>Average Price</strong>
              <span>KES {comparison.average_price?.toLocaleString()}</span>
            </div>
            <div className="stat">
              <strong>Merchants</strong>
              <span>{comparison.merchants_count} found</span>
            </div>
          </div>
        )}

        {/* Sort Options */}
        {results.length > 0 && (
          <div className="sort-options">
            <label>Sort by:</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="price">Price (Low to High)</option>
              <option value="rating">Merchant Rating</option>
            </select>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="loading">Searching...</div>
        ) : results.length > 0 ? (
          <div className="results-grid">
            {results.map(product => (
              <div key={product.product_id} className="result-card">
                {product.product_image_url && (
                  <img src={product.product_image_url} alt={product.product_name} />
                )}
                <div className="result-info">
                  <h3>{product.merchant_business_name}</h3>
                  <p className="price">
                    KES {product.product_price.toLocaleString()}
                    {product.is_lowest_price && <span className="badge">Lowest</span>}
                  </p>
                  <p className="rating">⭐ {product.merchant_credibility_score.toFixed(1)}</p>
                  {product.price_saved > 0 && (
                    <p className="savings">Save KES {product.price_saved.toLocaleString()}</p>
                  )}
                  <button onClick={() => navigate(`/consumer/product/${product.product_id}`)} className="btn btn-secondary btn-sm">
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : searchTerm && !loading ? (
          <p className="no-results">No products found</p>
        ) : null}
      </div>
    </div>
  );
};

export default PriceComparisonPage;