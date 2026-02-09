import React from 'react';
import '../styles/FilterPanel.css';

const FilterPanel = ({ filters, onFilterChange, onApply, loading = false }) => {
  return (
    <div className="filter-panel">
      <h3>Filters</h3>
      <div className="filter-group">
        {Object.entries(filters).map(([key, filter]) => (
          <div key={key} className="filter-item">
            <label htmlFor={key}>{filter.label}</label>
            {filter.type === 'select' ? (
              <select
                id={key}
                value={filter.value || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                className="filter-select"
              >
                <option value="">All</option>
                {filter.options && filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : filter.type === 'date' ? (
              <input
                id={key}
                type="date"
                value={filter.value || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                className="filter-input"
              />
            ) : (
              <input
                id={key}
                type={filter.type || 'text'}
                placeholder={filter.label}
                value={filter.value || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                className="filter-input"
              />
            )}
          </div>
        ))}
      </div>
      <button 
        className="filter-apply-btn" 
        onClick={onApply}
        disabled={loading}
      >
        {loading ? 'Applying...' : 'Apply Filters'}
      </button>
    </div>
  );
};

export default FilterPanel;