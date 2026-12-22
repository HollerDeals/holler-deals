import { SiteFooter, TopNav } from '@/components/site';

export const metadata = { title: 'Terms · Holler Deals' };

export default function Terms() {
  return (
    <div className="site">
      <div className="page-hero slim"><TopNav /></div>
      <main className="wrap legal">
        <h1>Terms of use</h1>
        <p className="updated">Last updated December 20, 2026</p>
        <h2>Deals</h2>
        <p>Each deal is offered by the business that posts it, not by Holler. The business sets the price, terms, limits and fine print, and is responsible for honoring it. Deals can sell out or end early.</p>
        <h2>Coupons</h2>
        <p>A claimed coupon is free, works once, only at the business named on it, and only until it expires. Coupons have no cash value and can’t be resold. Businesses may refuse coupons that have already been used, have expired or appear to have been copied.</p>
        <h2>Businesses</h2>
        <p>Businesses must post accurate offers they’re able to honor. Holler may review, edit, pause or remove any deal or account. Fees, when they apply, are agreed with each business separately.</p>
        <h2>No warranties</h2>
        <p>Holler is provided as is. We do our best to keep deals accurate and the site running, but we can’t guarantee it. To the extent the law allows, Holler isn’t liable for a business’s products, services or failure to honor a deal.</p>
        <h2>Contact</h2>
        <p>Questions? Email support@hollerdeals.com.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
