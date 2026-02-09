import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/PriceComparison.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const PriceComparison = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState('price');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const handleSearch = async (searchText = searchTerm, pageNum = 1) => {
    if (!searchText.trim()) {
      alert('Please enter a product name');
      return;
    }

    try {
      setLoading(true);
      setSearched(true);

      const response = await axios.get(
        `${API_URL}/prices/compare?product_name=${encodeURIComponent(searchText)}&page=${pageNum}&limit=10`
      );

      if (response.data.success) {
        let sortedResults = [...response.data.data];

        // Apply sorting
        if (sortBy === 'price') {
          sortedResults.sort((a, b) => a.lowest_price - b.lowest_price);
        } else if (sortBy === 'credibility') {
          sortedResults.sort((a, b) => b.merchant_credibility_score - a.merchant_credibility_score);
        } else if (sortBy === 'savings') {
          sortedResults.sort((a, b) => b.price_saved_potential - a.price_saved_potential);
        }

        setResults(sortedResults);
        setTotalPages(response.data.pagination?.pages || 1);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Search error:', error);
      alert('Failed to search products');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch(searchTerm, 1);
    }
  };

  // 🔧 NEW: Handle View button click - navigate to product detail
  const handleViewProduct = (product_id) => {
    console.log('👁️ Viewing product:', product_id);
    navigate(`/product/${product_id}`);
  };

  const calculateStats = () => {
    if (results.length === 0) return null;

    const prices = results.map(r => r.lowest_price);
    const lowestPrice = Math.min(...prices);
    const highestPrice = Math.max(...prices);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;

    return {
      lowestPrice: Math.round(lowestPrice),
      highestPrice: Math.round(highestPrice),
      avgPrice: Math.round(avgPrice),
      merchantCount: results.length
    };
  };

  const stats = calculateStats();

  return (
    <div className="price-comparison">
      <div className="comparison-header">
        <h1>Price Comparison Tool</h1>
        <p>Find the best deals from verified merchants</p>
      </div>

      {/* Search Section */}
      <section className="search-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search for a product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            className="search-input"
          />
          <button
            onClick={() => handleSearch(searchTerm, 1)}
            disabled={loading}
            className="btn-search"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </section>

      {searched && (
        <>
          {/* Statistics Box */}
          {stats && results.length > 0 && (
            <section className="statistics-section">
              <div className="stat-card">
                <span className="stat-label">Lowest Price</span>
                <span className="stat-value">KES {stats.lowestPrice.toLocaleString()}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Highest Price</span>
                <span className="stat-value">KES {stats.highestPrice.toLocaleString()}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Average Price</span>
                <span className="stat-value">KES {stats.avgPrice.toLocaleString()}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Merchants</span>
                <span className="stat-value">{stats.merchantCount}</span>
              </div>
            </section>
          )}

          {/* Sorting Options */}
          {results.length > 0 && (
            <section className="sorting-section">
              <label>Sort by:</label>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  handleSearch(searchTerm, 1);
                }}
                className="sort-select"
              >
                <option value="price">Price (Low to High)</option>
                <option value="credibility">Credibility (High to Low)</option>
                <option value="savings">Savings Potential</option>
              </select>
            </section>
          )}

          {/* Results Table */}
          {loading ? (
            <div className="loading-state">Searching for best prices...</div>
          ) : results.length > 0 ? (
            <>
              <section className="results-section">
                <table className="comparison-results-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Merchant</th>
                      <th>Credibility</th>
                      <th>Price</th>
                      <th>Savings</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result, idx) => (
                      <tr key={idx} className={result.lowest_price === result.product_price ? 'lowest' : ''}>
                        <td>
                          <div className="product-cell">
                            <img src={result.product_image_url} alt={result.product_name} />
                            <span>{result.product_name}</span>
                          </div>
                        </td>
                        <td>{result.merchant_business_name}</td>
                        <td className="credibility">⭐ {result.merchant_credibility_score}</td>
                        <td className="price">
                          <span>KES {result.product_price.toLocaleString()}</span>
                          {result.lowest_price === result.product_price && (
                            <span className="badge">Lowest</span>
                          )}
                        </td>
                        <td className="savings">
                          KES {result.price_saved_potential.toLocaleString()}
                        </td>
                        <td>
                          <button 
                            className="btn-view-product"
                            onClick={() => handleViewProduct(result.product_id)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => handleSearch(searchTerm, page - 1)}
                    disabled={page === 1}
                  >
                    Previous
                  </button>
                  <span>Page {page} of {totalPages}</span>
                  <button
                    onClick={() => handleSearch(searchTerm, page + 1)}
                    disabled={page === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="no-results">
              <p>No products found. Try searching for something else.</p>
            </div>
          )}
        </>
      )}

      {!searched && (
        <div className="initial-state">
          <p>Enter a product name above to compare prices from verified merchants</p>
        </div>
      )}
    </div>
  );
};

export default PriceComparison;