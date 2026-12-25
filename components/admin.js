'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';
import { AdminAlerts } from '@/components/admin-alerts';

export const CATEGORIES = ['Attraction', 'Restaurant', 'Show', 'Outdoors', 'Shop'];
export const DEAL_STATUSES = [['live', 'Live'], ['pending_review', 'In review'], ['draft', 'Draft'], ['ended', 'Ended'], ['rejected', 'Needs changes']];
export const STATUS_LABEL = Object.fromEntries(DEAL_STATUSES);

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

// Wraps every admin page: checks admin access, draws the shell, and provides toasts.
export function AdminPage({ children, title, sub, actions }) {
  const acct = useAccount({ requireBusiness: false });
  const [toast, setToast] = useState(null);
  const show = useCallback((text, kind = 'success') => {
    setToast({ text, kind, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  if (acct.loading) return <BizShell admin><Loading /></BizShell>;
  if (acct.profile?.role !== 'admin') {
    return (
      <BizShell admin>
        <h1>Admins only</h1>
        <p className="sub">This account isn’t an admin. Ask the Holler owner to grant access.</p>
      </BizShell>
    );
  }
  return (
    <ToastCtx.Provider value={show}>
      <BizShell admin>
        <div className="page-head">
          <div>
            {sub ? <div className="eyebrow">{sub}</div> : null}
            <h1>{title}</h1>
          </div>
          {actions ? <div className="page-actions">{actions}</div> : null}
        </div>
        {children(acct)}
        <AdminAlerts />
        {toast ? <div key={toast.id} className={`toast toast-${toast.kind}`} role="status">{toast.kind === 'error' ? <Icon name="shield" size={18} /> : <Icon name="check" size={18} width={2.6} />}{toast.text}</div> : null}
      </BizShell>
    </ToastCtx.Provider>
  );
}

// A panel that slides in from the right for editing a record.
export function Drawer({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="drawer-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer">
        <header className="drawer-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><span aria-hidden="true">×</span></button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer ? <footer className="drawer-foot">{footer}</footer> : null}
      </aside>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="admin-search">
      <Icon name="search" size={16} color="#5B655F" />
      <span className="sr-only">{placeholder}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Filters({ options, value, onChange }) {
  return (
    <div className="filter-pills" role="tablist">
      {options.map(([k, label, count]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
          {label}{count !== undefined ? <span>{count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, children }) {
  return <div className="admin-empty"><b>{title}</b>{children}</div>;
}

// Dollars typed by a person → cents. Returns null for blank.
export function toCents(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Math.round(parseFloat(String(v).replace(/[$,]/g, '')) * 100);
  return Number.isFinite(n) ? n : null;
}
export const fromCents = (c) => (c === null || c === undefined ? '' : (c / 100).toFixed(2).replace(/\.00$/, ''));

// datetime-local input value from an ISO timestamp, in the viewer's time zone.
export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);

export function slugify(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

export function shortDate(ts) {
  return ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
}
