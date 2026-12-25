'use client';
// Real-time deal alerts for admins: when a business posts a deal, admins hear a chime, see a card, and
// (if allowed) get a browser notification. Instant deals from trusted businesses land in "Needs a look".
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Icon } from '@/components/ui';

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.35);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.16); o.stop(ctx.currentTime + i * 0.16 + 0.4);
    });
  } catch { /* sound blocked until the page is clicked once */ }
}

export function useNeedsLookCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => supabase.from('deals').select('id', { count: 'exact', head: true })
      .eq('auto_approved', true).is('admin_checked_at', null)
      .then(({ count }) => { if (alive) setN(count || 0); });
    load();
    const t = setInterval(load, 60000);
    window.addEventListener('holler:needs-look', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('holler:needs-look', load); };
  }, []);
  return n;
}

export function AdminAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [perm, setPerm] = useState('default');
  const seen = useRef(new Set());

  useEffect(() => {
    try { setPerm(window.Notification ? Notification.permission : 'unsupported'); } catch { setPerm('unsupported'); }
    const channel = supabase
      .channel('admin-deal-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'deals' }, (payload) => {
        const id = payload.new?.id;
        if (!id || seen.current.has(id) || payload.new.status !== 'pending_review') return;
        seen.current.add(id);
        // A repeating deal arrives as several copies at once: alert once for the series.
        const sid = payload.new.series_id;
        if (sid) { if (seen.current.has(sid)) return; seen.current.add(sid); }
        // Give the instant-approval check a moment, then read where the deal landed.
        setTimeout(async () => {
          const { data: d } = await supabase.from('deals').select('id,title,status,auto_approved,series_id,businesses(name)').eq('id', id).maybeSingle();
          if (!d) return;
          const instant = d.status === 'live' && d.auto_approved;
          const alert = {
            id: d.id,
            instant,
            title: d.series_id ? `${d.title} (repeating)` : d.title,
            biz: d.businesses?.name || 'A business',
            href: instant ? `/admin/deals?status=needs_look&edit=${d.id}` : `/admin/deals?status=pending_review&edit=${d.id}`,
          };
          setAlerts((a) => [alert, ...a].slice(0, 4));
          chime();
          window.dispatchEvent(new Event('holler:needs-look'));
          try {
            if (window.Notification && Notification.permission === 'granted') {
              const n = new Notification(instant ? `Live now: ${alert.biz}` : `New deal to approve: ${alert.biz}`, {
                body: `${alert.title}${instant ? ' · went live instantly, give it a look' : ''}`,
                icon: '/icon-192.png',
                tag: d.id,
              });
              n.onclick = () => { window.focus(); window.location.href = alert.href; };
            }
          } catch { /* notifications unavailable */ }
        }, 1800);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function askPermission() {
    try { setPerm(await Notification.requestPermission()); } catch { /* ignore */ }
  }

  const dismiss = (id) => setAlerts((a) => a.filter((x) => x.id !== id));

  return (
    <>
      {perm === 'default' ? (
        <button type="button" className="alerts-enable" onClick={askPermission}>
          <Icon name="bolt" size={15} width={2.4} />Turn on deal alerts for this device
        </button>
      ) : null}
      <div className="deal-alerts" aria-live="polite">
        {alerts.map((a) => (
          <div key={a.id} className={`deal-alert ${a.instant ? 'instant' : 'review'}`}>
            <span className="da-dot" />
            <div className="da-text">
              <small>{a.instant ? 'Went live instantly' : 'Waiting for approval'}</small>
              <b>{a.biz}</b>
              <span>{a.title}</span>
            </div>
            <Link href={a.href} className="da-go" onClick={() => dismiss(a.id)}>{a.instant ? 'Review' : 'Approve'}</Link>
            <button type="button" className="da-x" onClick={() => dismiss(a.id)} aria-label="Dismiss">×</button>
          </div>
        ))}
      </div>
    </>
  );
}

// Red count beside "Deals" in the admin menu: deals waiting for approval plus instant deals not yet looked over.
export function DealsBadge() {
  const look = useNeedsLookCount();
  const [pending, setPending] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => supabase.from('deals').select('id', { count: 'exact', head: true }).eq('status', 'pending_review')
      .then(({ count }) => { if (alive) setPending(count || 0); });
    load();
    const t = setInterval(load, 60000);
    window.addEventListener('holler:needs-look', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('holler:needs-look', load); };
  }, []);
  const n = look + pending;
  return n ? <span className="nav-badge" aria-label={`${n} to review`}>{n > 99 ? '99+' : n}</span> : null;
}
