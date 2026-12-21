'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';
import { LogoMark } from '@/components/ui';
import { SkyScene } from '@/components/scene';
import { Mascot } from '@/components/mascot';

export default function PrintPage() {
  return <Suspense><Print /></Suspense>;
}

function Print() {
  const params = useSearchParams();
  const slug = params.get('p') || '';
  const style = params.get('style') || 'tent';
  const url = `https://hollerdeals.com/welcome${slug ? `?p=${encodeURIComponent(slug)}` : ''}`;
  const [qr, setQr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 900, errorCorrectionLevel: 'M', color: { dark: '#15231B', light: '#ffffff' } }).then(setQr);
  }, [url]);

  return (
    <div className={`print-root print-${style}`} data-theme="golden">
      <div className="print-bar no-print">
        <div><b>Print preview</b> · {style === 'tent' ? 'Tabletop tent card: print on letter paper, cut along the edge, fold on the middle line' : style === 'card' ? 'Two half-page cards: print on letter paper (landscape), cut down the middle' : 'Welcome poster: print on letter paper, fits an 8.5×11 frame'}</div>
        <button className="btn btn-orange btn-sm" onClick={() => window.print()}>Print</button>
      </div>
      <div className="sheet">
        {style === 'tent' ? (<><Sign qr={qr} flipped /><div className="fold-line" /><Sign qr={qr} /></>) : null}
        {style === 'card' ? (<><Sign qr={qr} /><Sign qr={qr} /></>) : null}
        {style === 'poster' ? <Sign qr={qr} poster /> : null}
      </div>
    </div>
  );
}

function Sign({ qr, flipped, poster }) {
  return (
    <section className={`sign ${flipped ? 'flipped' : ''} ${poster ? 'poster' : ''}`}>
      <div className="sign-top">
        <SkyScene height={poster ? 150 : 90} />
        <div className="sign-logo"><LogoMark size={poster ? 44 : 30} />Holler</div>
        <h1>Welcome to the Smokies!</h1>
        <p className="sign-sub">Scan for today’s best local deals</p>
        <div className="sign-bear"><Mascot pose="wave" size={poster ? 130 : 84} eager /></div>
      </div>
      <div className="sign-bottom">
        <div className="sign-qr">{qr ? <img src={qr} alt="QR code for Holler deals" /> : null}</div>
        <ul className="sign-points">
          <li><i>✓</i>Live deals on attractions, food &amp; shows</li>
          <li><i>✓</i>Free, with no app to download</li>
          <li><i>✓</i>Show your phone at the counter</li>
        </ul>
        <div className="sign-url">hollerdeals.com</div>
      </div>
    </section>
  );
}
