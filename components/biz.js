'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Icon, LogoMark } from '@/components/ui';
import { DealsBadge } from '@/components/admin-alerts';

// Loads the signed-in user, their profile and business. Sends signed-out users to the login page.
export function useAccount({ requireBusiness = true } = {}) {
  const router = useRouter();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.replace('/business/login'); return; }

      // Two-step sign-in: accounts with an authenticator app must enter a code before anything loads.
      let mfaOn = false;
      try {
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') { router.replace('/business/login?step=code'); return; }
        mfaOn = aal?.nextLevel === 'aal2';
      } catch { /* if the check itself fails, the database rules still protect business data */ }

      let { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();

      // Finish a sign-up that had to wait for email confirmation.
      if (profile && !profile.business_id && profile.role !== 'admin') {
        const pending = readPending() || session.user.user_metadata?.business || null;
        if (pending) {
          const { error } = await supabase.rpc('create_my_business', pending);
          if (!error) {
            localStorage.removeItem('holler_pending_business');
            ({ data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle());
          }
        }
      }

      let business = null;
      if (profile?.business_id) {
        ({ data: business } = await supabase.from('businesses').select('*').eq('id', profile.business_id).maybeSingle());
      }
      // Signed up from a place page: ask to be linked to that listing (an admin confirms).
      if (business) {
        let claim = null;
        try { claim = localStorage.getItem('holler_claim_place'); } catch { /* storage off */ }
        if (claim) {
          const { error } = await supabase.rpc('request_listing_claim', { p_slug: claim });
          if (!error) { try { localStorage.removeItem('holler_claim_place'); } catch { /* storage off */ } }
        }
        // Came from another owner's invite link: remember who brought them in.
        let invite = null;
        try { invite = localStorage.getItem('holler_invite'); } catch { /* storage off */ }
        if (invite) {
          const { error } = await supabase.rpc('set_my_referrer', { p_business: invite });
          if (!error) { try { localStorage.removeItem('holler_invite'); } catch { /* storage off */ } }
        }
      }
      if (cancelled) return;
      // Admins must turn on two-step sign-in before using the console.
      if (profile?.role === 'admin' && !mfaOn && !window.location.pathname.startsWith('/business/security')) {
        router.replace('/business/security?required=1'); return;
      }
      if (requireBusiness && !business && profile?.role !== 'admin') { router.replace('/business/signup?step=business'); return; }
      setState({ loading: false, user: session.user, profile, business, mfaOn });
    }
    load();
    return () => { cancelled = true; };
  }, [router, requireBusiness]);

  return state;
}

function readPending() {
  try { return JSON.parse(localStorage.getItem('holler_pending_business') || 'null'); } catch { return null; }
}

export function BizShell({ children, business, admin = false }) {
  const path = usePathname();
  const router = useRouter();
  const links = admin
    ? [
        ['/admin', 'grid', 'Overview'],
        ['/admin/deals', 'bolt', 'Deals'],
        ['/admin/businesses', 'tag', 'Businesses'],
        ['/admin/pipeline', 'arrow', 'Sign-up pipeline'],
        ['/admin/directory', 'search', 'Directory'],
        ['/admin/partners', 'pin', 'Rental partners'],
        ['/admin/coupons', 'scan', 'Coupons'],
        ['/admin/accounts', 'users', 'Accounts'],
        ['/business/security', 'shield', 'Sign-in security'],
      ]
    : [
        ['/business', 'grid', 'Dashboard'],
        ['/business/deals/new', 'bolt', 'New flash deal'],
        ['/business/redeem', 'scan', 'Redeem coupons'],
        ['/business/results', 'check', 'Your results'],
        ['/business/redemptions', 'clock', 'Redemptions'],
        ['/business/staff', 'users', 'Staff'],
        ['/business/profile', 'pin', 'Business profile'],
        ['/business/invite', 'users', 'Invite a business'],
        ['/business/plan', 'dollar', 'Your plan'],
        ['/business/security', 'shield', 'Sign-in security'],
      ];

  async function signOut() {
    await supabase.auth.signOut();
    router.replace('/business/login');
  }

  return (
    <div className="shell">
      <nav className="side" aria-label="Business">
        <Link href={admin ? '/admin' : '/business'} className="logo" style={{ color: '#fff' }}>
          <LogoMark size={30} />Holler <small>{admin ? 'Admin' : 'Business'}</small>
        </Link>
        {links.map(([href, icon, label]) => (
          <Link key={href} href={href} className={`nav ${path === href || (href.split('/').length > 2 && path.startsWith(href + '/')) ? 'on' : ''}`}><Icon name={icon} size={18} />{label}{admin && href === '/admin/deals' ? <DealsBadge /> : null}</Link>
        ))}
        <button className="nav" onClick={signOut}><Icon name="out" size={18} />Sign out</button>
        <div className="spacer" style={{ flex: 1 }} />
        {business?.plan === 'founding' ? (
          <div className="note" style={{ padding: '14px 12px', borderRadius: 14, background: 'rgba(255,255,255,.08)', fontSize: 13, lineHeight: 1.4, color: '#C9D3CD' }}>
            <b style={{ color: '#fff' }}>Founding member</b><br />No Holler fees during the founding period
          </div>
        ) : null}
      </nav>
      <main className="main">{children}</main>
    </div>
  );
}

export function Loading() {
  return <div className="empty" style={{ paddingTop: 80 }}>Loading…</div>;
}
