import React from 'react';

/**
 * Reusable Avatar component with image error fallback to colored initials
 */
export const Avatar = ({ src, name = 'User', size = 'md', className = '' }) => {
  const [imgError, setImgError] = React.useState(false);

  const getInitials = (str) => {
    if (!str) return 'U';
    const parts = str.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return str.substring(0, 2).toUpperCase();
  };

  const getGradient = (str) => {
    const gradients = [
      'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      'linear-gradient(135deg, #10b981 0%, #047857 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % gradients.length;
    return gradients[index];
  };

  const sizeStyles = {
    xs: { width: '24px', height: '24px', fontSize: '0.65rem' },
    sm: { width: '30px', height: '30px', fontSize: '0.75rem' },
    md: { width: '38px', height: '38px', fontSize: '0.85rem' },
    lg: { width: '48px', height: '48px', fontSize: '1rem' },
    xl: { width: '90px', height: '90px', fontSize: '1.75rem' },
  };

  const dimension = sizeStyles[size] || sizeStyles.md;

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImgError(true)}
        className={`avatar-img ${className}`}
        style={{
          width: dimension.width,
          height: dimension.height,
          borderRadius: '50%',
          objectFit: 'cover',
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      className={`avatar-fallback ${className}`}
      title={name}
      style={{
        width: dimension.width,
        height: dimension.height,
        borderRadius: '50%',
        background: getGradient(name),
        color: '#ffffff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: dimension.fontSize,
        flexShrink: 0,
        letterSpacing: '0.02em',
        userSelect: 'none',
      }}
    >
      {getInitials(name)}
    </div>
  );
};

export default Avatar;
