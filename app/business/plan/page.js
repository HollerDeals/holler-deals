'use client';
// Your plan: founding status, what happens when, and picking the plan you'll keep after the free period.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';
import { PLANS, BILLING_STARTS, FOUNDING_FREE_UNTIL, foundingPrice, planByKey } from '@/lib/plans';

export default function PlanPage() {
  const acct = useAccount();
  const [tier, setTier] = useState(null);
  const [liveNow, setLiveNow] = useState(0);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (!acct.business) return;
    setTier(acct.business.tier || null);
    supabase.from('deals').select('id', { count: 'exact', head: true }).eq('business_id', acct.business.id).eq('status', 'live')
      .gt('ends_at', new Date().toISOString()).then(({ count }) => setLiveNow(count || 0));
  }, [acct.business]);

  if (acct.loading) return <BizShell><Loading /></BizShell>;

  const founding = acct.business?.founding_member !== false;
  const current = planByKey(tier);

  async function choose(key) {
    setBusy(key); setMsg(null);
    const { error } = await supabase.rpc('choose_tier', { p_tier: key });
    setBusy('');
    if (error) {
      setMsg({ type: 'error', text: /function|schema cache/i.test(error.message) ? 'Plan choice opens in the next day or two. Nothing is charged before May 1 either way.' : error.message });
      return;
    }
    setTier(key);
    setMsg({ type: 'success', text: `You’re set for ${planByKey(key).name}. Nothing is charged before ${BILLING_STARTS}, and you can switch any time.` });
  }

  return (
    <BizShell business={acct.business}>
      <div className="plan-page">
        <div>
          <h1>Your plan</h1>
          <p className="sub">Pick the plan you’ll keep after the free founding period. You can switch any time, and nothing is charged before {BILLING_STARTS}.</p>
        </div>

        {founding ? (
          <section className="founding-card">
            <div className="fc-badge"><Icon name="bolt" size={16} color="#2A1E4A" width={2.4} />Founding member</div>
            <h2>Free through {FOUNDING_FREE_UNTIL}</h2>
            <p>Then 40% off your first year on the plan you pick. Thanks for being one of the first businesses on Holler.</p>
            <ol className="fc-steps">
              <li className="done"><b>Today</b><span>Everything is free while we grow together</span></li>
              <li><b>By April 1</b><span>Pick your plan and add a card. We’ll email a reminder first.</span></li>
              <li><b>{BILLING_STARTS}</b><span>Founding price starts{current ? `: $${foundingPrice(current)}/month for ${current.name}` : ''}</span></li>
              <li><b>May 2028</b><span>Regular price{current ? `: $${current.price}/month` : ''}, with 60 days’ notice</span></li>
            </ol>
          </section>
        ) : null}

        {msg ? <div className={msg.type}>{msg.text}</div> : null}

        <div className="plan-choices">
          {PLANS.map((p) => {
            const on = tier === p.key;
            const over = Number.isFinite(p.liveLimit) && liveNow > p.liveLimit;
            return (
              <section key={p.key} className={`plan-choice ${on ? 'on' : ''} ${p.popular ? 'popular' : ''}`}>
                {p.popular ? <span className="pc-flag">Most popular</span> : null}
                <h3>{p.name}</h3>
                <p className="pc-for">{p.for}</p>
                <div className="pc-price">
                  {founding ? <><b>${foundingPrice(p)}</b><span>/mo your first year</span><s>${p.price}</s></> : <><b>${p.price}</b><span>/mo</span></>}
                </div>
                <ul>{p.features.map((f) => <li key={f}><Icon name="check" size={15} width={2.6} />{f}</li>)}</ul>
                {over ? <small className="pc-warn">You have {liveNow} deals live now. {p.name} runs {p.liveLimit} at a time.</small> : null}
                {on ? (
                  <div className="pc-current"><Icon name="check" size={16} width={2.6} />Your plan</div>
                ) : (
                  <button type="button" className={`btn ${p.popular ? 'btn-orange' : 'btn-ghost'} btn-sm`} onClick={() => choose(p.key)} disabled={!!busy}>
                    {busy === p.key ? 'Saving…' : tier ? `Switch to ${p.name}` : `Choose ${p.name}`}
                  </button>
                )}
              </section>
            );
          })}
        </div>

        <section className="card plan-billing">
          <div>
            <h2>Billing</h2>
            <p className="sub">Card payments open in March, before the free period ends. We’ll email you first, and nothing is charged before {BILLING_STARTS}.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" disabled>Add a card (opens in March)</button>
        </section>

        <p className="plan-help">Questions about plans? Email <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a> or see the <Link href="/for-business#pricing">full plan details</Link>.</p>
      </div>
    </BizShell>
  );
}
