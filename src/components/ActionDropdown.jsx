import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Polished portal-rendered Actions dropdown menu for dashboard tables and cards.
 * Never clips inside overflow containers and flips upward near viewport bottom.
 */
export default function ActionDropdown({ label = 'Actions', items = [] }) {
  const visibleItems = items.filter((it) => it && !it.hidden);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: 'bottom' });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  if (visibleItems.length === 0) {
    return <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>;
  }

  function handleToggle(e) {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuWidth = 200;
      const estHeight = visibleItems.length * 38 + 16;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < estHeight + 14 && rect.top > estHeight;

      const left = Math.max(10, Math.min(window.innerWidth - menuWidth - 10, rect.right - menuWidth));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;
      setCoords({ top, left, placement: openUp ? 'top' : 'bottom' });
    }
    setOpen(true);
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`action-dd-trigger ${open ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleToggle}
      >
        <span>{label}</span>
        <svg
          className="action-dd-chevron"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className={`action-dd-menu ${coords.placement === 'top' ? 'place-top' : 'place-bottom'}`}
            style={{ top: coords.top, left: coords.left }}
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.map((item, idx) => (
              <div key={item.key || item.label || idx}>
                {item.divider && idx > 0 && <div className="action-dd-divider" />}
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={`action-dd-item ${item.tone ? `tone-${item.tone}` : ''}`}
                  onClick={() => {
                    setOpen(false);
                    if (item.onClick) item.onClick();
                  }}
                >
                  {item.icon && <span className="action-dd-icon">{item.icon}</span>}
                  <span className="action-dd-label">{item.label}</span>
                </button>
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
