// src/components/SpotFilters.jsx
import { useState } from 'react';

export default function SpotFilters({ onFiltersChange, onSearch }) {
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    minRating: 0,
    maxDistance: 50, // in km
    hasWifi: false,
    hasOutlets: false,
    isQuiet: false,
    hasFood: false,
  });

  const styles = {
    container: {
      marginBottom: '20px',
    },
    searchBox: {
      display: 'flex',
      gap: '8px',
      marginBottom: '12px',
    },
    searchInput: {
      flex: 1,
      padding: '10px 12px',
      border: '1px solid #ccc',
      borderRadius: '8px',
      fontSize: '16px',
    },
    toggleButton: {
      padding: '10px 16px',
      backgroundColor: '#007bff',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
    },
    filterPanel: {
      backgroundColor: '#f9f9f9',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '12px',
    },
    filterSection: {
      marginBottom: '16px',
    },
    filterSectionLast: {
      marginBottom: '0',
    },
    label: {
      display: 'block',
      fontSize: '14px',
      fontWeight: '600',
      color: '#333',
      marginBottom: '8px',
    },
    slider: {
      width: '100%',
      height: '6px',
      borderRadius: '3px',
      background: '#ddd',
      outline: 'none',
      appearance: 'none',
    },
    rangeDisplay: {
      fontSize: '12px',
      color: '#666',
      marginTop: '4px',
    },
    checkboxGroup: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: '12px',
    },
    checkbox: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      cursor: 'pointer',
    },
    checkboxInput: {
      width: '18px',
      height: '18px',
      cursor: 'pointer',
    },
    checkboxLabel: {
      fontSize: '14px',
      color: '#333',
      cursor: 'pointer',
      userSelect: 'none',
    },
    buttonGroup: {
      display: 'flex',
      gap: '8px',
      marginTop: '16px',
    },
    applyButton: {
      flex: 1,
      padding: '10px 16px',
      backgroundColor: '#28a745',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
    },
    resetButton: {
      flex: 1,
      padding: '10px 16px',
      backgroundColor: '#6c757d',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
    },
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query);
    }
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
  };

  const handleApplyFilters = () => {
    if (onFiltersChange) {
      onFiltersChange(filters);
    }
  };

  const handleResetFilters = () => {
    const resetFilters = {
      minRating: 0,
      maxDistance: 50,
      hasWifi: false,
      hasOutlets: false,
      isQuiet: false,
      hasFood: false,
    };
    setFilters(resetFilters);
    setSearchQuery('');
    if (onFiltersChange) {
      onFiltersChange(resetFilters);
    }
    if (onSearch) {
      onSearch('');
    }
  };

  return (
    <div style={styles.container}>
      {/* Search Box */}
      <div style={styles.searchBox}>
        <input
          type="text"
          placeholder="Search study spots..."
          value={searchQuery}
          onChange={handleSearchChange}
          style={styles.searchInput}
        />
        <button
          style={styles.toggleButton}
          onClick={() => setShowFilters(!showFilters)}
          onMouseOver={(e) => (e.target.style.backgroundColor = '#0056b3')}
          onMouseOut={(e) => (e.target.style.backgroundColor = '#007bff')}
        >
          {showFilters ? '✕ Filters' : 'Filters'}
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div style={styles.filterPanel}>
          {/* Rating Filter */}
          <div style={styles.filterSection}>
            <label style={styles.label}>Minimum Rating: {filters.minRating.toFixed(1)}</label>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={filters.minRating}
              onChange={(e) => handleFilterChange('minRating', parseFloat(e.target.value))}
              style={{
                ...styles.slider,
                background: `linear-gradient(to right, #ffc107 0%, #ffc107 ${
                  (filters.minRating / 5) * 100
                }%, #ddd ${(filters.minRating / 5) * 100}%, #ddd 100%)`,
              }}
            />
          </div>

          {/* Distance Filter */}
          <div style={styles.filterSection}>
            <label style={styles.label}>Max Distance: {filters.maxDistance} km</label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={filters.maxDistance}
              onChange={(e) => handleFilterChange('maxDistance', parseFloat(e.target.value))}
              style={{
                ...styles.slider,
                background: `linear-gradient(to right, #007bff 0%, #007bff ${
                  (filters.maxDistance / 100) * 100
                }%, #ddd ${(filters.maxDistance / 100) * 100}%, #ddd 100%)`,
              }}
            />
          </div>

          {/* Amenities Filter */}
          <div style={styles.filterSection}>
            <label style={styles.label}>Amenities</label>
            <div style={styles.checkboxGroup}>
              <label style={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={filters.hasWifi}
                  onChange={(e) => handleFilterChange('hasWifi', e.target.checked)}
                  style={styles.checkboxInput}
                />
                <span style={styles.checkboxLabel}>WiFi</span>
              </label>

              <label style={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={filters.hasOutlets}
                  onChange={(e) => handleFilterChange('hasOutlets', e.target.checked)}
                  style={styles.checkboxInput}
                />
                <span style={styles.checkboxLabel}>Outlets</span>
              </label>

              <label style={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={filters.isQuiet}
                  onChange={(e) => handleFilterChange('isQuiet', e.target.checked)}
                  style={styles.checkboxInput}
                />
                <span style={styles.checkboxLabel}>Quiet</span>
              </label>

              <label style={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={filters.hasFood}
                  onChange={(e) => handleFilterChange('hasFood', e.target.checked)}
                  style={styles.checkboxInput}
                />
                <span style={styles.checkboxLabel}>Food</span>
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div style={styles.buttonGroup}>
            <button
              style={styles.applyButton}
              onClick={handleApplyFilters}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#218838')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#28a745')}
            >
              Apply Filters
            </button>
            <button
              style={styles.resetButton}
              onClick={handleResetFilters}
              onMouseOver={(e) => (e.target.style.backgroundColor = '#5a6268')}
              onMouseOut={(e) => (e.target.style.backgroundColor = '#6c757d')}
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
