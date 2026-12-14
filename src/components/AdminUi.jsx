import { useEffect, useRef, useState } from 'react';
import { LATEST_LIMIT } from '../lib/adminHelpers';

function SkeletonKpiRow({ count = 4 }) {
  return (
    <div className="sk-kpi-grid">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sk-kpi-card">
          <div className="sk-kpi-head">
            <div className="sk-line sk-shimmer" style={{ width: '58%' }} />
            <div className="sk-icon-box sk-shimmer" />
          </div>
          <div className="sk-line-xl sk-shimmer" style={{ width: '46%' }} />
          <div className="sk-line sk-shimmer" style={{ width: '72%', height: 10 }} />
        </div>
      ))}
    </div>
  );
}

function SkeletonTableBlock({ rows = 6 }) {
  return (
    <div className="sk-table-card">
      <div className="sk-table-head">
        <div className="sk-line sk-shimmer" style={{ width: '70%' }} />
        <div className="sk-line sk-shimmer" style={{ width: '65%' }} />
        <div className="sk-line sk-shimmer" style={{ width: '60%' }} />
        <div className="sk-line sk-shimmer" style={{ width: '55%' }} />
        <div className="sk-line sk-shimmer" style={{ width: '50%' }} />
        <div className="sk-line sk-shimmer" style={{ width: '60%', justifySelf: 'end' }} />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="sk-table-row">
          <div className="sk-line sk-shimmer" style={{ width: '74%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="sk-line sk-shimmer" style={{ width: '78%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '52%', height: 9 }} />
          </div>
          <div className="sk-line sk-shimmer" style={{ width: '72%' }} />
          <div className="sk-line sk-shimmer" style={{ width: '68%' }} />
          <div className="sk-pill sk-shimmer" />
          <div className="sk-icon-box sk-shimmer" style={{ justifySelf: 'end', borderRadius: 9 }} />
        </div>
      ))}
    </div>
  );
}

export function ClientHomeSkeleton() {
  return (
    <div className="sk-wrap" role="status" aria-live="polite" aria-label="Loading workspace">
      <div className="sk-banner">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
          <div className="sk-line-lg sk-shimmer" style={{ width: '42%', maxWidth: 260 }} />
          <div className="sk-line sk-shimmer" style={{ width: '28%', maxWidth: 160 }} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="sk-btn sk-shimmer" style={{ width: 96 }} />
          <div className="sk-btn sk-shimmer" style={{ width: 112 }} />
        </div>
      </div>

      <SkeletonKpiRow count={4} />

      <div className="sk-split-grid">
        {[0, 1].map((cardIdx) => (
          <div key={cardIdx} className="sk-card">
            <div className="sk-kpi-head">
              <div className="sk-line-lg sk-shimmer" style={{ width: '48%' }} />
              <div className="sk-pill sk-shimmer" style={{ width: 64 }} />
            </div>
            {[0, 1, 2, 3].map((rowIdx) => (
              <div key={rowIdx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <div className="sk-line sk-shimmer" style={{ width: '62%' }} />
                  <div className="sk-line sk-shimmer" style={{ width: '44%', height: 9 }} />
                </div>
                <div className="sk-pill sk-shimmer" style={{ width: 70 }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminLoader({ label = 'Fetching live data from server...', compact = false, variant = 'table' }) {
  if (compact) {
    return (
      <div className="admin-loader-inline" role="status" aria-live="polite" aria-label={label}>
        <div className="admin-loader-shimmer-track">
          <div className="admin-loader-shimmer-bar" />
        </div>
      </div>
    );
  }

  if (variant === 'overview') {
    return (
      <div className="sk-wrap" role="status" aria-live="polite" aria-label={label}>
        <SkeletonKpiRow count={4} />
        <div className="sk-card">
          <div className="sk-kpi-head">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <div className="sk-line-lg sk-shimmer" style={{ width: '38%', maxWidth: 240 }} />
              <div className="sk-line sk-shimmer" style={{ width: '52%', maxWidth: 340 }} />
            </div>
            <div className="sk-btn sk-shimmer" style={{ width: 110 }} />
          </div>
          <div className="sk-map-box sk-shimmer" />
        </div>
        <div className="sk-split-grid">
          <div className="sk-card">
            <div className="sk-line-lg sk-shimmer" style={{ width: '46%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '88%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '74%' }} />
          </div>
          <div className="sk-card">
            <div className="sk-line-lg sk-shimmer" style={{ width: '42%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '82%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '68%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'map') {
    return (
      <div className="sk-wrap" role="status" aria-live="polite" aria-label={label}>
        <div className="sk-card">
          <div className="sk-kpi-head">
            <div className="sk-line-lg sk-shimmer" style={{ width: '42%', maxWidth: 260 }} />
            <div className="sk-btn sk-shimmer" style={{ width: 110 }} />
          </div>
          <div className="sk-map-box sk-shimmer" style={{ height: 340 }} />
        </div>
        <SkeletonTableBlock rows={5} />
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="sk-wrap" role="status" aria-live="polite" aria-label={label}>
        <div className="sk-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="sk-avatar sk-shimmer" style={{ width: 64, height: 64, borderRadius: 16 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <div className="sk-line-lg sk-shimmer" style={{ width: '44%', maxWidth: 260 }} />
              <div className="sk-line sk-shimmer" style={{ width: '32%', maxWidth: 190 }} />
            </div>
            <div className="sk-pill sk-shimmer" />
          </div>
        </div>
        <div className="sk-split-grid">
          <div className="sk-card">
            <div className="sk-line-lg sk-shimmer" style={{ width: '48%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '84%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '70%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '62%' }} />
          </div>
          <div className="sk-card">
            <div className="sk-line-lg sk-shimmer" style={{ width: '44%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '78%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '66%' }} />
            <div className="sk-line sk-shimmer" style={{ width: '58%' }} />
          </div>
        </div>
        <SkeletonTableBlock rows={4} />
      </div>
    );
  }

  if (variant === 'finance' || variant === 'settings') {
    return (
      <div className="sk-wrap" role="status" aria-live="polite" aria-label={label}>
        <SkeletonKpiRow count={variant === 'finance' ? 4 : 3} />
        <div className="sk-toolbar">
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="sk-btn sk-shimmer" style={{ width: 118 }} />
            <div className="sk-btn sk-shimmer" style={{ width: 118 }} />
            <div className="sk-btn sk-shimmer" style={{ width: 118 }} />
          </div>
          <div className="sk-btn sk-shimmer" style={{ width: 136 }} />
        </div>
        <SkeletonTableBlock rows={5} />
      </div>
    );
  }

  return (
    <div className="sk-wrap" role="status" aria-live="polite" aria-label={label}>
      <SkeletonTableBlock rows={6} />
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
            data-static-banner="1"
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
