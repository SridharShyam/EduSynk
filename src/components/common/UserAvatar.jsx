import React from 'react';

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const UserAvatar = ({ name, size = 40, style = {} }) => {
  const initials = getInitials(name);
  const fontSize = Math.max(11, Math.round(size * 0.36));

  return (
    <div
      aria-label={name ? `${name} initials` : 'User avatar'}
      style={{
        width: size,
        height: size,
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        color: 'var(--accent-primary)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-heading)',
        fontWeight: 700,
        fontSize,
        letterSpacing: '0.02em',
        flexShrink: 0,
        userSelect: 'none',
        ...style
      }}
    >
      {initials}
    </div>
  );
};
