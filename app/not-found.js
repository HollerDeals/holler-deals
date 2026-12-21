import Link from 'next/link';
import { SiteFooter, TopNav } from '@/components/site';
import { Mascot } from '@/components/mascot';


export default function NotFound() {
  return (
    <div className="site">
      <div className="page-hero slim"><TopNav /></div>
      <main className="wrap ended lost">
        <Mascot pose="sneak" size={190} eager />
        <h1>Well, this trail goes nowhere.</h1>
        <p>Looks like a bear ran off with this page. Let’s get you back to the good stuff.</p>
        <div className="lost-actions">
          <Link href="/" className="btn btn-hot">See today’s deals</Link>
          <Link href="/explore" className="btn btn-ghost">Explore the Smokies</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
