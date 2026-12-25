'use client';
// "Get set up": the few steps that take a new business from sign-up to its first visitor through the door.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Icon } from '@/components/ui';

export const COUNTER_CARD_KEY = 'holler_counter_card_printed';
const HIDE_KEY = 'holler_setup_hidden';

export function SetupChecklist({ business, deals, totalClaims, mfaOn }) {
  const [staffCount, setStaffCount] = useState(null);
  const [printed, setPrinted] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    supabase.rpc('my_staff').then(({ data }) => setStaffCount((data || []).length));
    try {
      setPrinted(localStorage.getItem(COUNTER_CARD_KEY) === '1');
      setHidden(localStorage.getItem(HIDE_KEY) === '1');
    } catch { /* storage off */ }
  }, []);

  const steps = [
    { done: Boolean(business?.description && business?.phone), label: 'Add your description and phone', why: 'Visitors trust a listing that tells them what to expect.', href: '/business/profile' },
    { done: Boolean(business?.photo_path), label: 'Add a photo', why: 'Deals with a real photo stand out from the rest of the page.', href: '/business/profile' },
    { done: deals.length > 0, label: 'Post your first deal', why: 'Takes about 30 seconds. Start with your slowest hour.', href: '/business/deals/new' },
    { done: totalClaims > 0, label: 'Get your first claim', why: 'Share your deal link or put a counter card out to speed this up.', href: deals[0] ? `/deal/${deals[0].id}` : '/business/deals/new' },
    { done: (staffCount || 0) > 0, label: 'Add your staff', why: 'Each employee gets a PIN to redeem coupons without your login.', href: '/business/staff' },
    { done: printed, label: 'Print your counter card', why: 'Your own customers find more reasons to come back.', href: '/business/counter-card' },
    { done: Boolean(mfaOn), label: 'Turn on two-step sign-in', why: 'Keeps your account safe if your password ever leaks.', href: '/business/security' },
    { done: Boolean(business?.tier), label: 'Pick your plan', why: 'Free until April 30 either way. You can switch any time.', href: '/business/plan' },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (staffCount === null || hidden || doneCount === steps.length) return null;
  const next = steps.find((s) => !s.done);
  const pct = Math.round((doneCount / steps.length) * 100);

  function hide() {
    setHidden(true);
    try { localStorage.setItem(HIDE_KEY, '1'); } catch { /* storage off */ }
  }

  return (
    <section className="setup">
      <div className="setup-head">
        <div className="setup-ring" style={{ '--p': `${pct}%` }}><span>{doneCount}/{steps.length}</span></div>
        <div className="setup-title">
          <h2>Get set up</h2>
          <p>Next: <b>{next.label}</b>. {next.why}</p>
        </div>
        <Link href={next.href} className="btn btn-orange btn-sm">Do it now</Link>
        <button type="button" className="setup-x" onClick={hide} aria-label="Hide checklist">×</button>
      </div>
      <ol className="setup-steps">
        {steps.map((s) => (
          <li key={s.label} className={s.done ? 'done' : ''}>
            <Link href={s.href}>
              <span className="ss-check">{s.done ? <Icon name="check" size={14} color="#fff" width={3} /> : null}</span>
              <span>{s.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
