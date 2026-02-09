import React from 'react';

const PriceHistoryChart = ({ priceHistory }) => {
  if (!priceHistory || !priceHistory.history) {
    return null;
  }

  return (
    <div className="price-history-chart">
      <h3>Price History (30 days)</h3>
      <div className="chart-placeholder">
        <p>Chart visualization coming soon</p>
        <ul>
          {priceHistory.history.map((entry, idx) => (
            <li key={idx}>
              {entry.price_recorded_at}: KES {entry.price_amount}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default PriceHistoryChart;