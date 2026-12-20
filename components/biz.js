'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Icon, LogoMark } from '@/components/ui';

// Loads the signed-in user, their profile and business. Sends signed-out users to the login page.
export function useAccount({ requireBusiness = true } = {}) {
  const router = useRouter();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.replace('/business/login'); return; }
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
      if (cancelled) return;
      if (requireBusiness && !business && profile?.role !== 'admin') { router.replace('/business/signup?step=business'); return; }
      setState({ loading: false, user: session.user, profile, business });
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
        ['/admin/directory', 'search', 'Directory'],
        ['/admin/partners', 'pin', 'Rental partners'],
        ['/admin/coupons', 'scan', 'Coupons'],
        ['/admin/accounts', 'users', 'Accounts'],
      ]
    : [
        ['/business', 'grid', 'Dashboard'],
        ['/business/deals/new', 'bolt', 'New flash deal'],
        ['/business/redeem', 'scan', 'Redeem coupons'],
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
          <Link key={href} href={href} className={`nav ${path === href || (href.split('/').length > 2 && path.startsWith(href + '/')) ? 'on' : ''}`}><Icon name={icon} size={18} />{label}</Link>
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
