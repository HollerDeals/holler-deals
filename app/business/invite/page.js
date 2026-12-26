'use client';
// Owners invite other owners: a personal link to the for-business page, and who has joined from it.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BizShell, Loading, useAccount } from '@/components/biz';
import { Icon } from '@/components/ui';

export default function InvitePage() {
  const acct = useAccount();
  const [list, setList] = useState(null);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!acct.business) return;
    supabase.rpc('my_referrals').then(({ data }) => setList(data || []));
  }, [acct.business]);
  if (acct.loading || !acct.business) return <BizShell><Loading /></BizShell>;

  const link = `https://hollerdeals.com/for-business?invite=${acct.business.id}`;
  const note = `Hey, I’ve been using Holler to fill slow hours at ${acct.business.name}. You post a deal from your phone and visitors in town claim it. Founding businesses are free until May. Take a look: ${link}`;
  async function copy(text, which) {
    try { await navigator.clipboard.writeText(text); setCopied(which); setTimeout(() => setCopied(''), 1800); } catch { /* blocked */ }
  }
  async function share() {
    try { if (navigator.share) { await navigator.share({ title: 'Holler for businesses', text: note.replace(link, '').trim(), url: link }); return; } } catch { return; }
    copy(note, 'note');
  }

  return (
    <BizShell business={acct.business}>
      <div className="page-head"><div><div className="eyebrow">Grow the network</div><h1>Invite another business</h1></div></div>
      <section className="card invite-card">
        <p>Every business on Holler brings more visitors to the site, and more visitors means more people seeing your deals. Know an owner nearby who has slow hours? Send them your link.</p>
        <div className="sk-link">
          <input readOnly value={link} aria-label="Your invite link" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn btn-orange btn-sm" onClick={() => copy(link, 'link')}>{copied === 'link' ? 'Copied' : 'Copy link'}</button>
        </div>
        <div className="sk-post">
          <div className="sk-post-head"><b>A message you can send</b><button type="button" onClick={() => copy(note, 'note')}>{copied === 'note' ? 'Copied' : 'Copy'}</button></div>
          <p>{note}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={share}><Icon name="users" size={16} />Text it to someone</button>
      </section>
      <section className="card">
        <div className="card-head"><h2>Businesses you’ve brought in</h2></div>
        {list === null ? <div className="skeleton-block" /> : list.length === 0 ? <p className="sub" style={{ margin: 0 }}>No one yet. When an owner signs up from your link, they’ll show up here.</p> : (
          <ul className="invite-list">
            {list.map((r) => <li key={r.name + r.joined_at}><b>{r.name}</b><span className={`status ${r.has_posted ? 's-live' : 's-draft'}`}>{r.has_posted ? 'Posting deals' : 'Getting set up'}</span></li>)}
          </ul>
        )}
      </section>
    </BizShell>
  );
}
