// Help for visitors and businesses, plus how to reach us.
import Link from 'next/link';
import { SiteFooter, TopNav } from '@/components/site';
import { FAQ_VISITORS, FAQ_BUSINESS } from '@/lib/faq';

export const metadata = {
  title: 'Help and contact',
  description: 'How Holler works for visitors and businesses: claiming and using coupons, posting deals, plans and billing, and how to reach us.',
  alternates: { canonical: '/help' },
};

export default function Help() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [...FAQ_VISITORS, ...FAQ_BUSINESS].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  return (
    <div className="site">
      <div className="page-hero slim"><TopNav /></div>
      <main className="wrap help-main">
        <header className="help-head">
          <div className="eyebrow">Help center</div>
          <h1>How can we help?</h1>
          <p>Quick answers below. Still stuck? Email <a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a> and a real person will get back to you, usually the same day.</p>
          <nav className="help-jump"><a href="#visitors" className="btn btn-ghost btn-sm">For visitors</a><a href="#businesses" className="btn btn-ghost btn-sm">For businesses</a><a href="#contact" className="btn btn-ghost btn-sm">Contact</a></nav>
        </header>
        <section id="visitors" className="help-sec">
          <h2>For visitors</h2>
          {FAQ_VISITORS.map(([q, a]) => <details key={q} className="help-q"><summary>{q}</summary><p>{a}</p></details>)}
        </section>
        <section id="businesses" className="help-sec">
          <h2>For businesses</h2>
          {FAQ_BUSINESS.map(([q, a]) => <details key={q} className="help-q"><summary>{q}</summary><p>{a}</p></details>)}
          <p className="help-more">New here? <Link href="/for-business">See how Holler works for businesses</Link>.</p>
        </section>
        <section id="contact" className="help-contact">
          <div><b>Email</b><a href="mailto:support@hollerdeals.com">support@hollerdeals.com</a><span>Visitors, owners and partners</span></div>
          <div><b>Business owners</b><a href="mailto:jay@hollerdeals.com">jay@hollerdeals.com</a><span>Sign-ups, plans and visits</span></div>
          <div><b>Something wrong with a place?</b><Link href="/explore">Find it on Explore</Link><span>Tap “Closed or wrong info?” on its page</span></div>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </div>
  );
}
