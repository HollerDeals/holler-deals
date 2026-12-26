import { SiteFooter, TopNav } from '@/components/site';

export const metadata = { title: 'Privacy · Holler Deals' };

export default function Privacy() {
  return (
    <div className="site">
      <div className="page-hero slim"><TopNav /></div>
      <main className="wrap legal">
        <h1>Privacy</h1>
        <p className="updated">Last updated December 26, 2026</p>
        <p>Holler Deals (“Holler”, “we”) helps visitors find and use local deals in the Great Smoky Mountains. This page explains what we collect and why, in plain language.</p>
        <h2>If you’re a visitor</h2>
        <ul>
          <li>You don’t need an account to browse or claim deals.</li>
          <li>When you claim a deal, your phone keeps a random ID so we can show you your saved coupons. It isn’t linked to your name, email or phone number.</li>
          <li>We record which deals are claimed and redeemed, and, if you arrived by scanning a sign in a rental, which rental company’s sign it was. We use this to run Holler and to report totals to businesses and partners.</li>
          <li>We count how many times deals and place pages are seen or opened each day. These are totals only, not tied to you.</li>
          <li>Places you follow, your group plan and your share code are kept on your phone. When someone opens a link you shared, we count the visit and any coupons claimed, as totals for your code. We never see who you sent it to.</li>
          <li>If you rate a visit after using a coupon, the rating and any note you write are shared with that business, without your name.</li>
        </ul>
        <h2>If you run a business or partner with us</h2>
        <ul>
          <li>We collect the details you give us, such as your name, email, business name, address and phone number, to run your account.</li>
          <li>Photos you upload are shown publicly on your deals and place page.</li>
          <li>If you sign up from another owner’s invite link, we note which business invited you and show that owner your business name and whether you’ve posted a deal.</li>
          <li>Rental partners who send our interest form share their name and contact details so we can reply.</li>
        </ul>
        <h2>Who we share it with</h2>
        <p>We don’t sell personal information. We use trusted service providers to host the site and store data (currently Vercel and Supabase). Businesses see claim and redemption totals for their own deals, not who you are.</p>
        <h2>Your choices</h2>
        <p>You can clear your saved coupons at any time by clearing your browser’s site data. Business and partner contacts can ask us to update or delete their information by emailing support@hollerdeals.com.</p>
        <h2>Changes</h2>
        <p>If we change this policy, we’ll update the date above.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
