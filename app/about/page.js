// Who's behind Holler and why it exists.
import Link from 'next/link';
import { SiteFooter, TopNav } from '@/components/site';
import { SkyScene } from '@/components/scene';
import { Mascot } from '@/components/mascot';

export const metadata = {
  title: 'About Holler',
  description: 'Holler is a local, Smokies-made way to find live deals in Pigeon Forge, Gatlinburg and Sevierville, and for local businesses to fill their slow hours.',
  alternates: { canonical: '/about' },
};

export default function About() {
  return (
    <div className="site">
      <header className="page-hero town-hero">
        <SkyScene height={200} />
        <TopNav />
        <div className="wrap town-hero-inner">
          <div className="eyebrow light">About Holler</div>
          <h1>Made in the Smokies, for the Smokies.</h1>
          <p>Holler connects visitors who are already in town with local businesses that have room right now. No coupon books, no apps to download, no printing.</p>
        </div>
      </header>
      <main className="wrap about-main">
        <section className="about-grid">
          <div>
            <h2>Why we built it</h2>
            <p>Every day in Pigeon Forge, Gatlinburg and Sevierville, a go-kart track has an empty afternoon, a dinner show has open seats, and a restaurant is quiet before the rush. At the same time, thousands of visitors are deciding what to do next.</p>
            <p>Coupon books are printed months ahead and can’t react to a rainy Tuesday. Holler can. A business posts a deal from its phone in about 30 seconds, visitors nearby see it right away, and the coupon is claimed and redeemed on a phone.</p>
          </div>
          <div className="about-card">
            <Mascot pose="wave" size={120} decorative />
            <b>Local, not a national chain</b>
            <span>Holler is run from Pigeon Forge by Jay, a local who wanted visitors to find the places locals love, and local owners to have a simple way to fill slow hours.</span>
          </div>
        </section>
        <section className="about-values">
          <div><b>Fair to visitors</b><span>Every deal is real, from a real business, and free to claim. No account, no spam.</span></div>
          <div><b>Fair to businesses</b><span>Owners only pay a flat monthly plan. No commission on sales and no long contract.</span></div>
          <div><b>Counted, not guessed</b><span>Every coupon is one-time and digital, so owners see exactly how many people Holler brought in.</span></div>
        </section>
        <section className="about-cta">
          <div><h2>Visiting?</h2><p>See what’s live right now near you.</p><Link href="/" className="btn btn-orange">See today’s deals</Link></div>
          <div><h2>Run a local business?</h2><p>Founding members use Holler free until May 2027.</p><Link href="/for-business" className="btn btn-ghost">How it works for businesses</Link></div>
          <div><h2>Questions?</h2><p>Read the help page or email us. A real person answers.</p><Link href="/help" className="btn btn-ghost">Help and contact</Link></div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
