import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchMarketStats,
  fetchAnalyticsTrends,
  selectMarketStats,
  selectTrends,
  selectAdminLoading,
  selectAdminError,
  clearError
} from '../redux/adminSlice';
import StatCard from '../components/StatCard';
import ExportButton from '../components/ExportButton';
import '../styles/MarketIntelligence.css';

const MarketIntelligence = () => {
  const dispatch = useDispatch();
  const marketStats = useSelector(selectMarketStats);
  const trends = useSelector(selectTrends);
  const loading = useSelector(selectAdminLoading);
  const error = useSelector(selectAdminError);

  const [selectedTrendType, setSelectedTrendType] = useState('merchant');
  const [days, setDays] = useState(30);

  useEffect(() => {
    dispatch(fetchMarketStats());
    dispatch(fetchAnalyticsTrends({ type: selectedTrendType, days }));
  }, [dispatch, selectedTrendType, days]);

  const handleTrendChange = (type) => {
    setSelectedTrendType(type);
  };

  const handleDaysChange = (e) => {
    setDays(parseInt(e.target.value));
  };

  const prepareExportData = () => {
    if (!marketStats) return [];

    const data = [];

    // Add category stats
    if (marketStats.product_count_by_category) {
      marketStats.product_count_by_category.forEach(cat => {
        data.push({
          type: 'Product Category',
          category: cat.product_category,
          count: cat.count,
          avg_price: (typeof cat.avg_price === 'number' ? cat.avg_price : 0).toFixed(2),
          min_price: (typeof cat.min_price === 'number' ? cat.min_price : 0).toFixed(2),
          max_price: (typeof cat.max_price === 'number' ? cat.max_price : 0).toFixed(2)
        });
      });
    }

    return data;
  };

  const exportData = prepareExportData();

  return (
    <div className="market-intelligence">
      <div className="mi-header">
        <div>
          <h1>Market Intelligence</h1>
          <p>Comprehensive market analytics and insights</p>
        </div>
        <ExportButton data={exportData} filename="market_intelligence" />
      </div>

      {error && (
        <div className="mi-error">
          <span>{error}</span>
          <button onClick={() => dispatch(clearError())} className="error-close">×</button>
        </div>
      )}

      {loading ? (
        <div className="mi-loading">Loading market intelligence...</div>
      ) : marketStats ? (
        <>
          {/* Overview Stats */}
          <section className="mi-section">
            <h2>Market Overview</h2>
            <div className="stats-grid">
              <StatCard
                title="Total Products"
                value={marketStats.product_count_by_category?.reduce((sum, cat) => sum + cat.count, 0) || 0}
                icon="📦"
                color="#9C27B0"
              />
              <StatCard
                title="Product Categories"
                value={marketStats.product_count_by_category?.length || 0}
                icon="📂"
                color="#00BCD4"
              />
              <StatCard
                title="Verified Merchants"
                value={marketStats.merchant_overview?.verified || 0}
                icon="✅"
                color="#4CAF50"
              />
              <StatCard
                title="Average Merchant Score"
                value={(typeof marketStats.merchant_overview?.avg_credibility === 'number' ? marketStats.merchant_overview.avg_credibility : 0).toFixed(2)}
                icon="⭐"
                color="#FFC107"
              />
              <StatCard
                title="Fraud Detection Rate"
                value={`${(typeof marketStats.fraud_detection_rate?.fraud_rate_percentage === 'number' ? marketStats.fraud_detection_rate.fraud_rate_percentage : 0).toFixed(2)}%`}
                icon="🚨"
                color="#F44336"
              />
              <StatCard
                title="Total Consumers"
                value={marketStats.consumer_count || 0}
                icon="👥"
                color="#2196F3"
              />
            </div>
          </section>

          {/* Category Performance */}
          <section className="mi-section">
            <h2>Category Performance</h2>
            <div className="category-table-container">
              <table className="category-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Products</th>
                    <th>Avg Price</th>
                    <th>Min Price</th>
                    <th>Max Price</th>
                    <th>Merchants</th>
                  </tr>
                </thead>
                <tbody>
                  {marketStats.product_count_by_category && marketStats.product_count_by_category.map((cat, idx) => (
                    <tr key={idx}>
                      <td><strong>{cat.product_category}</strong></td>
                      <td>{cat.count}</td>
                      <td>${(typeof cat.avg_price === 'number' ? cat.avg_price : 0).toFixed(2)}</td>
                      <td>${(typeof cat.min_price === 'number' ? cat.min_price : 0).toFixed(2)}</td>
                      <td>${(typeof cat.max_price === 'number' ? cat.max_price : 0).toFixed(2)}</td>
                      <td>{cat.merchant_count || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Merchant Distribution */}
          <section className="mi-section">
            <h2>Merchant Distribution</h2>
            <div className="merchant-distribution">
              <div className="distribution-card">
                <h3>Total Merchants</h3>
                <p className="large-number">{marketStats.merchant_overview?.total || 0}</p>
              </div>
              <div className="distribution-card">
                <h3>Verified</h3>
                <p className="number verified">{marketStats.merchant_overview?.verified || 0}</p>
              </div>
              <div className="distribution-card">
                <h3>Suspended</h3>
                <p className="number suspended">{marketStats.merchant_overview?.suspended || 0}</p>
              </div>
              <div className="distribution-card">
                <h3>Avg Credibility Score</h3>
                <p className="number score">{(typeof marketStats.merchant_overview?.avg_credibility === 'number' ? marketStats.merchant_overview.avg_credibility : 0).toFixed(2)}/5.0</p>
              </div>
            </div>
          </section>

          {/* Fraud Analytics */}
          <section className="mi-section">
            <h2>Fraud Analytics</h2>
            <div className="fraud-analytics">
              <div className="fraud-card">
                <h3>Total Flagged</h3>
                <p className="large-number fraud">{marketStats.fraud_overview?.total_flagged || 0}</p>
              </div>
              <div className="fraud-card">
                <h3>High Risk</h3>
                <p className="number high-risk">{marketStats.fraud_overview?.high_risk || 0}</p>
              </div>
              <div className="fraud-card">
                <h3>Medium Risk</h3>
                <p className="number medium-risk">{marketStats.fraud_overview?.medium_risk || 0}</p>
              </div>
              <div className="fraud-card">
                <h3>Low Risk</h3>
                <p className="number low-risk">{marketStats.fraud_overview?.low_risk || 0}</p>
              </div>
              <div className="fraud-card">
                <h3>Detection Rate</h3>
                <p className="number">{(typeof marketStats.fraud_detection_rate?.fraud_rate_percentage === 'number' ? marketStats.fraud_detection_rate.fraud_rate_percentage : 0).toFixed(2)}%</p>
              </div>
              <div className="fraud-card">
                <h3>Avg Fraud Score</h3>
                <p className="number">{(typeof marketStats.fraud_overview?.avg_score === 'number' ? marketStats.fraud_overview.avg_score : 0).toFixed(2)}/100</p>
              </div>
            </div>
          </section>

          {/* Trend Analysis */}
          <section className="mi-section">
            <h2>Trend Analysis</h2>
            <div className="trend-controls">
              <div className="trend-type-selector">
                {['merchant', 'fraud', 'price', 'consumer', 'growth'].map(type => (
                  <button
                    key={type}
                    className={`trend-btn ${selectedTrendType === type ? 'active' : ''}`}
                    onClick={() => handleTrendChange(type)}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
              <div className="days-selector">
                <label>Days:</label>
                <select value={days} onChange={handleDaysChange}>
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                  <option value={365}>Last 365 days</option>
                </select>
              </div>
            </div>

            <div className="trend-data">
              {trends[selectedTrendType] && Array.isArray(trends[selectedTrendType]) && (
                <div className="trend-table-container">
                  <table className="trend-table">
                    <thead>
                      <tr>
                        {selectedTrendType === 'merchant' && (
                          <>
                            <th>Date</th>
                            <th>New Merchants</th>
                            <th>Verified</th>
                            <th>Pending</th>
                            <th>Rejected</th>
                          </>
                        )}
                        {selectedTrendType === 'fraud' && (
                          <>
                            <th>Date</th>
                            <th>Flags</th>
                            <th>Avg Score</th>
                            <th>High Risk</th>
                            <th>Medium Risk</th>
                            <th>Low Risk</th>
                          </>
                        )}
                        {selectedTrendType === 'price' && (
                          <>
                            <th>Date</th>
                            <th>Category</th>
                            <th>Avg Price</th>
                            <th>Min Price</th>
                            <th>Max Price</th>
                          </>
                        )}
                        {selectedTrendType === 'consumer' && (
                          <>
                            <th>Date</th>
                            <th>Active Shoppers</th>
                            <th>Items Browsed</th>
                            <th>Cart Value</th>
                          </>
                        )}
                        {selectedTrendType === 'growth' && (
                          <>
                            <th>Metric</th>
                            <th>Value</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedTrendType === 'growth' ? (
                        <>
                          <tr>
                            <td>Total Users</td>
                            <td>{trends.growth?.total_users}</td>
                          </tr>
                          <tr>
                            <td>Total Merchants</td>
                            <td>{trends.growth?.total_merchants}</td>
                          </tr>
                          <tr>
                            <td>Verified Merchants</td>
                            <td>{trends.growth?.verified}</td>
                          </tr>
                          <tr>
                            <td>Verification Rate</td>
                            <td>{(typeof trends.growth?.verification_rate === 'number' ? trends.growth.verification_rate : 0).toFixed(2)}%</td>
                          </tr>
                          <tr>
                            <td>Total Products</td>
                            <td>{trends.growth?.total_products}</td>
                          </tr>
                          <tr>
                            <td>Active Products</td>
                            <td>{trends.growth?.active_products}</td>
                          </tr>
                          <tr>
                            <td>Categories</td>
                            <td>{trends.growth?.categories}</td>
                          </tr>
                        </>
                      ) : (
                        trends[selectedTrendType].map((item, idx) => (
                          <tr key={idx}>
                            {selectedTrendType === 'merchant' && (
                              <>
                                <td>{item.date}</td>
                                <td>{item.new_merchants}</td>
                                <td>{item.verified}</td>
                                <td>{item.pending}</td>
                                <td>{item.rejected}</td>
                              </>
                            )}
                            {selectedTrendType === 'fraud' && (
                              <>
                                <td>{item.date}</td>
                                <td>{item.flags_detected}</td>
                                <td>{(typeof item.avg_score === 'number' ? item.avg_score : 0).toFixed(2)}</td>
                                <td>{item.high_risk}</td>
                                <td>{item.medium_risk}</td>
                                <td>{item.low_risk}</td>
                              </>
                            )}
                            {selectedTrendType === 'price' && (
                              <>
                                <td>{item.date}</td>
                                <td>{item.product_category}</td>
                                <td>${(typeof item.avg_price === 'number' ? item.avg_price : 0).toFixed(2)}</td>
                                <td>${(typeof item.min_price === 'number' ? item.min_price : 0).toFixed(2)}</td>
                                <td>${(typeof item.max_price === 'number' ? item.max_price : 0).toFixed(2)}</td>
                              </>
                            )}
                            {selectedTrendType === 'consumer' && (
                              <>
                                <td>{item.date}</td>
                                <td>{item.active_shoppers}</td>
                                <td>{item.unique_products_browsed}</td>
                                <td>${(typeof item.total_cart_value === 'number' ? item.total_cart_value : 0).toFixed(2)}</td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="mi-empty">No data available</div>
      )}
    </div>
  );
};

export default MarketIntelligence;