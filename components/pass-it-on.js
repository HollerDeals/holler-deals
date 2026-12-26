'use client';
// "Pass it on": friends and family are where most people get trip ideas, so make it easy to send Holler
// to someone planning a Smokies trip. Shows how many visitors and coupons this visitor's link has brought.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { myRef, shareLink } from '@/lib/growth';
import { Mascot } from '@/components/mascot';

export function PassItOn({ saved = 0 }) {
  const [stats, setStats] = useState(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const r = myRef();
    if (r) supabase.rpc('ref_stats', { p_ref: r }).then(({ data }) => setStats(data?.[0] || null));
  }, []);

  async function send() {
    const url = shareLink('/');
    const text = saved > 0
      ? `Heading to the Smokies? I saved $${Math.round(saved / 100)} with Holler, live deals from places in Pigeon Forge and Gatlinburg. Free, no app:`
      : 'Heading to the Smokies? Holler has live deals from places in Pigeon Forge and Gatlinburg. Free, no app:';
    try {
      if (navigator.share) { await navigator.share({ title: 'Holler Deals', text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 2200);
    } catch { /* cancelled */ }
  }

  return (
    <section className="pass-on">
      <Mascot pose="wave" size={72} decorative />
      <div className="po-text">
        <b>Know someone planning a Smokies trip?</b>
        <span>Send them Holler before they go. It works best when they arrive knowing where the deals are.</span>
        {stats && (stats.visits > 0 || stats.claims > 0) ? <span className="po-stats">Your link has brought <b>{stats.visits}</b> {stats.visits === 1 ? 'visitor' : 'visitors'}{stats.claims ? <> and <b>{stats.claims}</b> {stats.claims === 1 ? 'coupon' : 'coupons'}</> : null}. Thank you!</span> : null}
      </div>
      <button type="button" className="btn btn-orange" onClick={send}>{copied ? 'Copied, paste it anywhere' : 'Send Holler to a friend'}</button>
    </section>
  );
}
