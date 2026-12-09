import React, { useState, useRef, useEffect } from 'react';
import { Plus } from 'lucide-react';

export const SkillCombobox = ({
  skills = [],
  value,
  onChange,
  placeholder = 'Type or select a skill...',
  ariaLabel = 'Skill input',
  inputStyle = {}
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const query = (value || '').trim().toLowerCase();
  const filtered = skills.filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query) ||
      (s.category && s.category.toLowerCase().includes(query))
  );

  const exactMatch = skills.some((s) => s.name.toLowerCase() === query);

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1, minWidth: 160 }}>
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className="input-field"
        style={inputStyle}
        aria-label={ariaLabel}
        autoComplete="off"
      />

      {open && (filtered.length > 0 || (query && !exactMatch)) && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            maxHeight: 220,
            overflowY: 'auto',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 120,
            padding: 4
          }}
        >
          {filtered.slice(0, 8).map((skill) => (
            <button
              key={skill.id}
              type="button"
              role="option"
              onClick={() => {
                onChange(skill.name);
                setOpen(false);
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '7px 10px',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: '0.84rem',
                color: 'var(--text-primary)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <span style={{ fontWeight: 600 }}>{skill.name}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{skill.category}</span>
            </button>
          ))}

          {query && !exactMatch && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '7px 10px',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--accent-primary)',
                borderTop: filtered.length > 0 ? '1px solid var(--border-color)' : 'none',
                marginTop: filtered.length > 0 ? 4 : 0
              }}
            >
              <Plus size={14} /> Use custom skill "{value.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};
