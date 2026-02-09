import React from 'react';
import '../styles/StatCard.css';

const StatCard = ({ title, value, icon, color = '#4CAF50', trend, onClick }) => {
  return (
    <div className="stat-card" style={{ borderLeft: `4px solid ${color}` }} onClick={onClick}>
      <div className="stat-card-header">
        <h3 className="stat-card-title">{title}</h3>
        {icon && <span className="stat-card-icon">{icon}</span>}
      </div>
      <div className="stat-card-value">{value || 0}</div>
      {trend && (
        <div className={`stat-card-trend ${trend.isPositive ? 'positive' : 'negative'}`}>
          {trend.isPositive ? '↑' : '↓'} {trend.percentage}% from last period
        </div>
      )}
    </div>
  );
};

export default StatCard;
