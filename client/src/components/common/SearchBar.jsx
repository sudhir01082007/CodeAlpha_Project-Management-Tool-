import React from 'react';
import { Search, X } from 'lucide-react';

/**
 * Reusable SearchBar component with clear action
 */
export const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  style = {},
}) => {
  return (
    <div
      className={`search-bar-wrap ${className}`}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        maxWidth: '320px',
        ...style,
      }}
    >
      <Search
        size={16}
        style={{
          position: 'absolute',
          left: '0.85rem',
          color: '#94a3b8',
          pointerEvents: 'none',
        }}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '0.5rem 2.2rem 0.5rem 2.4rem',
          fontSize: '0.85rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          outline: 'none',
        }}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          style={{
            position: 'absolute',
            right: '0.65rem',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="Clear search"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
