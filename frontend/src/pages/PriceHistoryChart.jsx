import React from 'react';
import '../styles/PriceHistoryChart.css';

const PriceHistoryChart = ({ priceHistory }) => {
  if (!priceHistory || priceHistory.length === 0) {
    return <div className="price-chart-empty">No price history available</div>;
  }

  // Calculate statistics
  const prices = priceHistory.map(h => parseFloat(h.price_amount));
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const currentPrice = prices[prices.length - 1];

  // Determine trend
  let trend = 'stable';
  let trendIcon = '→';
  let trendColor = '#6c757d';

  if (currentPrice > avgPrice * 1.02) {
    trend = 'ascending';
    trendIcon = '↑';
    trendColor = '#dc3545'; // Red for rising
  } else if (currentPrice < avgPrice * 0.98) {
    trend = 'descending';
    trendIcon = '↓';
    trendColor = '#28a745'; // Green for falling
  }

  // eslint-disable-next-line no-unused-vars
  const trendPercentage = ((currentPrice - minPrice) / minPrice) * 100;

  // Create chart data (simplified SVG)
  const width = 800;
  const height = 300;
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // Normalize prices to chart coordinates
  const minVal = Math.min(...prices) * 0.95;
  const maxVal = Math.max(...prices) * 1.05;
  const range = maxVal - minVal;

  const points = prices.map((price, idx) => {
    const x = padding + (idx / (prices.length - 1 || 1)) * chartWidth;
    const y = padding + chartHeight - ((price - minVal) / range) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="price-history-chart">
      <div className="chart-container">
        <svg width={width} height={height} className="chart-svg">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = padding + (ratio * chartHeight);
            const price = maxVal - (ratio * range);
            return (
              <g key={`grid-${idx}`}>
                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#e0e0e0" />
                <text x={padding - 10} y={y} textAnchor="end" fontSize="12" fill="#999">
                  KES {Math.round(price).toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Y-axis */}
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#333" />

          {/* X-axis */}
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#333" />

          {/* Price line chart */}
          {prices.length > 1 && (
            <polyline
              points={points}
              fill="none"
              stroke="#007bff"
              strokeWidth="2"
              className="price-line"
            />
          )}

          {/* Price points */}
          {prices.map((price, idx) => {
            const x = padding + (idx / (prices.length - 1 || 1)) * chartWidth;
            const y = padding + chartHeight - ((price - minVal) / range) * chartHeight;
            return (
              <circle
                key={`point-${idx}`}
                cx={x}
                cy={y}
                r="4"
                fill={idx === prices.length - 1 ? '#28a745' : '#007bff'}
                className="price-point"
              />
            );
          })}
        </svg>
      </div>

      {/* Statistics Box */}
      <div className="statistics-box">
        <div className="stat-item">
          <span className="stat-label">Current Price</span>
          <span className="stat-value">KES {currentPrice.toLocaleString()}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">30-Day Average</span>
          <span className="stat-value">KES {Math.round(avgPrice).toLocaleString()}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Lowest Price</span>
          <span className="stat-value">KES {minPrice.toLocaleString()}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Highest Price</span>
          <span className="stat-value">KES {maxPrice.toLocaleString()}</span>
        </div>

        <div className="stat-item trend">
          <span className="stat-label">Trend</span>
          <span className="stat-value" style={{ color: trendColor }}>
            {trendIcon} {trend.charAt(0).toUpperCase() + trend.slice(1)}
          </span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Recommendation</span>
          <span className="stat-value recommendation">
            {currentPrice < avgPrice * 0.95
              ? '✓ Good time to buy'
              : currentPrice > avgPrice * 1.05
              ? '⚠ Price is high'
              : '→ Average price'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PriceHistoryChart;