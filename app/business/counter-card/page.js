'use client';
// A printable counter card for each business: visitors scan it to get this shop's next deal and find more to do nearby.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { LogoMark } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { Mascot } from '@/components/mascot';
import { useAccount } from '@/components/biz';
import { COUNTER_CARD_KEY } from '@/components/setup-checklist';

export default function CounterCard() {
  const acct = useAccount();
  const [qr, setQr] = useState('');
  const name = acct.business?.name || 'our shop';
  const tag = (acct.business?.name || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const url = `https://hollerdeals.com/?utm_source=counter&utm_campaign=${tag}`;

  useEffect(() => {
    if (!acct.business) return;
    QRCode.toDataURL(url, { margin: 1, width: 900, errorCorrectionLevel: 'M', color: { dark: '#15231B', light: '#ffffff' } }).then(setQr);
  }, [acct.business, url]);

  if (acct.loading) return null;

  return (
    <div className="print-root print-tent" data-theme="golden">
      <div className="print-bar no-print">
        <div><Link href="/business">← Dashboard</Link> · <b>Counter card</b> · Print on letter paper, cut along the edge, fold on the middle line, and stand it by your register.</div>
        <button className="btn btn-orange btn-sm" onClick={() => { try { localStorage.setItem(COUNTER_CARD_KEY, '1'); } catch { /* storage off */ } window.print(); }}>Print</button>
      </div>
      <div className="sheet">
        <Card qr={qr} name={name} flipped />
        <div className="fold-line" />
        <Card qr={qr} name={name} />
      </div>
    </div>
  );
}

function Card({ qr, name, flipped }) {
  return (
    <section className={`sign ${flipped ? 'flipped' : ''}`}>
      <div className="sign-top">
        <SkyScene height={90} />
        <div className="sign-logo"><LogoMark size={30} />Holler</div>
        <h1>Here for a few days?</h1>
        <p className="sign-sub">Scan for {name}’s next deal, and more fun nearby</p>
        <div className="sign-bear"><Mascot pose="wave" size={84} eager /></div>
      </div>
      <div className="sign-bottom">
        <div className="sign-qr">{qr ? <img src={qr} alt="QR code for Holler deals" /> : null}</div>
        <ul className="sign-points">
          <li><i>✓</i>Live deals posted all day</li>
          <li><i>✓</i>Free, with no app to download</li>
          <li><i>✓</i>Show your phone at the counter</li>
        </ul>
        <div className="sign-url">hollerdeals.com</div>
      </div>
    </section>
  );
}
