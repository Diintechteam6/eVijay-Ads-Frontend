import { useEffect, useRef, useState } from 'react';
import { LATEST_LIMIT } from '../lib/adminHelpers';

export function AdminLoader({ label = 'Fetching live data from server...', compact = false }) {
  if (compact) {
    return (
      <div className="admin-loader-inline" role="status" aria-live="polite">
        <div className="admin-loader-shimmer-track">
          <div className="admin-loader-shimmer-bar" />
        </div>
        <div className="admin-loader-inline-pill">
          <span className="admin-mini-spinner" />
          <span>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-loader-stage" role="status" aria-live="polite">
      <div className="admin-orbit-wrap">
        <div className="admin-orbit-outer" />
        <div className="admin-orbit-inner" />
        <div className="admin-orbit-core">eV</div>
      </div>
      <div className="admin-wave-bars" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="admin-loader-title">Loading Workspace</div>
      <div className="admin-loader-sub">{label}</div>
      <div className="admin-loader-shimmer-track" style={{ maxWidth: 220, marginTop: 10 }}>
        <div className="admin-loader-shimmer-bar" />
      </div>
    </div>
  );
}

export function AdminLatestFooter({ total, limit = LATEST_LIMIT, showAll = false, onToggle, noun = 'records' }) {
  if (total <= limit) return null;
  const hiddenCount = Math.max(0, total - limit);
  return (
    <div className="admin-latest-bar">
      <div className="admin-latest-info">
        <span className="admin-latest-pill">Latest {showAll ? total : limit}</span>
        <span>
          {showAll
            ? `Showing all ${total} ${noun}`
            : `Showing latest ${limit} of ${total} ${noun} (${hiddenCount} older hidden)`}
        </span>
      </div>
      <button type="button" className="btn btn-sm admin-latest-toggle" onClick={onToggle}>
        {showAll ? `Show Latest ${limit} Only` : `Show All (${total})`}
      </button>
    </div>
  );
}

export function AdminSubPageHeader({ eyebrow = 'Detail Page', title, subtitle, backLabel = '← Back', onBack, badge, actions }) {
  return (
    <div className="card admin-subpage-header">
      <div className="admin-subpage-top">
        <button type="button" className="btn btn-sm admin-back-btn" onClick={onBack}>
          {backLabel}
        </button>
        <div className="admin-subpage-actions">
          {badge}
          {actions}
        </div>
      </div>
      <div className="admin-subpage-eyebrow">{eyebrow}</div>
      <h2 className="admin-subpage-title">{title}</h2>
      {subtitle && <div className="admin-subpage-subtitle">{subtitle}</div>}
    </div>
  );
}

export function AdminConfirmPage({
  eyebrow = 'Action Page',
  title,
  subtitle,
  backLabel = '← Back',
  onBack,
  badge,
  details = [],
  notice,
  noticeTone = 'warn',
  reasonLabel,
  reasonRequired = false,
  reasonPlaceholder = 'Enter reason or notes...',
  confirmLabel = 'Confirm Action',
  confirmTone = 'primary',
  onConfirm
}) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm?.(reason.trim());
    } finally {
      setSubmitting(false);
    }
  }

  const btnClass =
    confirmTone === 'danger'
      ? 'btn-danger'
      : confirmTone === 'success'
        ? 'btn-success'
        : 'btn-primary';

  return (
    <div className="admin-subpage-stack">
      <AdminSubPageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        backLabel={backLabel}
        onBack={onBack}
        badge={badge}
      />

      <div className="card">
        {notice && (
          <div
            className={`alert-banner ${
              noticeTone === 'danger'
                ? 'alert-error'
                : noticeTone === 'success'
                  ? 'alert-success'
                  : 'alert-info'
            }`}
            style={{ marginBottom: 16 }}
          >
            {notice}
          </div>
        )}

        {details.length > 0 && (
          <div className="mini-stat-grid" style={{ marginBottom: 16 }}>
            {details.map((d) => (
              <div key={d.label} className="mini-stat-tile">
                <div className="stat-label">{d.label}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4, color: 'var(--text-strong)' }}>
                  {d.value || '—'}
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {reasonLabel && (
            <div className="field">
              <label>{reasonLabel} {reasonRequired ? '*' : '(Optional)'}</label>
              <textarea
                className="textarea"
                rows={3}
                required={reasonRequired}
                placeholder={reasonPlaceholder}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={onBack} disabled={submitting}>
              Cancel & Go Back
            </button>
            <button type="submit" className={`btn ${btnClass}`} disabled={submitting}>
              {submitting ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function resolveItemTone(item) {
  if (item.danger || item.tone === 'danger') return 'danger';
  if (item.tone) return item.tone;
  const lbl = String(item.label || '').toLowerCase();
  if (lbl.includes('approve') || lbl.includes('activate') || lbl.includes('resume') || lbl.includes('complete') || lbl.includes('enable') || lbl.includes('verify') || lbl.includes('paid') || lbl.includes('pay')) {
    return 'success';
  }
  if (lbl.includes('suspend') || lbl.includes('pause') || lbl.includes('disable') || lbl.includes('reject') || lbl.includes('stop')) {
    return 'warning';
  }
  if (lbl.includes('edit') || lbl.includes('update') || lbl.includes('pricing') || lbl.includes('spaces') || lbl.includes('receipt')) {
    return 'coral';
  }
  if (lbl.includes('map') || lbl.includes('history') || lbl.includes('view') || lbl.includes('detail') || lbl.includes('manage')) {
    return 'purple';
  }
  return 'info';
}

export function ActionMenu({ items = [], label = 'Actions' }) {
  const validItems = items.filter(Boolean);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 16, openUp: false });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handleOutside(e) {
      if (
        btnRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleEsc(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    function handleScroll() {
      setOpen(false);
    }

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const approxHeight = validItems.length * 44 + 44;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < approxHeight && rect.top > approxHeight;
      setCoords({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        right: Math.max(8, window.innerWidth - rect.right),
        openUp
      });
    }
    setOpen(true);
  }

  if (validItems.length === 0) return null;

  return (
    <div className="admin-dot-wrap">
      <button
        ref={btnRef}
        type="button"
        className={`admin-dot-trigger ${open ? 'open' : ''}`}
        onClick={toggleMenu}
        aria-label={label}
        aria-expanded={open}
        title={label}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="admin-dot-c1" cx="12" cy="5.2" r="2.3" />
          <circle className="admin-dot-c2" cx="12" cy="12" r="2.3" />
          <circle className="admin-dot-c3" cx="12" cy="18.8" r="2.3" />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          className={`admin-dot-menu ${coords.openUp ? 'open-up' : ''}`}
          style={{
            top: coords.top,
            right: coords.right
          }}
          role="menu"
        >
          <div className="admin-dot-menu-head">
            <span className="admin-dot-menu-spark" />
            <span>Quick Actions</span>
          </div>
          {validItems.map((item, idx) => {
            const prevNonDanger = idx > 0 && !validItems[idx - 1].danger && item.danger;
            const tone = resolveItemTone(item);
            return (
              <div key={item.key || item.label}>
                {prevNonDanger && <div className="admin-dot-divider" />}
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={`admin-dot-item tone-${tone} ${item.danger ? 'danger' : ''}`}
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                >
                  {item.icon && <span className={`admin-dot-icon tone-${tone}`}>{item.icon}</span>}
                  <span className="admin-dot-label">{item.label}</span>
                  <span className="admin-dot-chevron" aria-hidden="true">›</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
