// Branded 1200x630 preview cards for shared links (texts, group chats, Facebook), drawn with next/og.
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const OG_SIZE = { width: 1200, height: 630 };
const dir = join(process.cwd(), 'assets/og');
let cache = null;
async function assets() {
  if (!cache) {
    const [display, body, bodyBold, bear] = await Promise.all([
      readFile(join(dir, 'bricolage-800.ttf')), readFile(join(dir, 'inter-500.ttf')), readFile(join(dir, 'inter-700.ttf')), readFile(join(dir, 'bear.png')),
    ]);
    cache = { display, body, bodyBold, bear: `data:image/png;base64,${bear.toString('base64')}` };
  }
  return cache;
}

const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s || '');

// eyebrow: small line on top; badge: big number like "40%"; badgeSub: "OFF"; title; sub: business or place; foot: bottom line.
export async function ogCard({ eyebrow, badge, badgeSub, title, sub, foot = 'hollerdeals.com · Free on your phone, no app' }) {
  const a = await assets();
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 64px', fontFamily: 'Inter', color: '#fff',
        background: 'linear-gradient(135deg, #1B1233 0%, #3A1D5C 45%, #8A2B6B 80%, #E8590C 120%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, display: 'flex', background: 'linear-gradient(135deg, #FF9A3C, #F03E5E 52%, #8B3FE0)' }}>
              <svg width="52" height="52" viewBox="0 0 34 34"><circle cx="26.2" cy="9.4" r="2.6" fill="#FFE6A6" /><path d="M15.5 28 L23.2 17.6 L31 28 Z" fill="#fff" fillOpacity=".55" /><path d="M3 28 L13 12.6 L23 28 Z" fill="#fff" /></svg>
            </div>
            <span style={{ fontFamily: 'Bricolage', fontSize: 40, letterSpacing: -1 }}>Holler</span>
          </div>
          {eyebrow ? <span style={{ fontSize: 24, fontWeight: 700, color: '#FFC9A8', textTransform: 'uppercase', letterSpacing: 2 }}>{clip(eyebrow, 40)}</span> : null}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
          {badge ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 260, height: 260, borderRadius: 48, flexShrink: 0,
              background: 'linear-gradient(140deg, #FF7A45, #E8326A)', boxShadow: '0 30px 60px rgba(0,0,0,.35)' }}>
              <span style={{ fontFamily: 'Bricolage', fontSize: badge.length > 4 ? 76 : 104, lineHeight: 1, letterSpacing: -3 }}>{clip(badge, 8)}</span>
              {badgeSub ? <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4, marginTop: 8 }}>{clip(badgeSub.toUpperCase(), 12)}</span> : null}
            </div>
          ) : null}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
            <span style={{ fontFamily: 'Bricolage', fontSize: title && title.length > 42 ? 58 : 70, lineHeight: 1.02, letterSpacing: -2.5 }}>{clip(title, 70)}</span>
            {sub ? <span style={{ fontSize: 32, color: '#E9DDF7' }}>{clip(sub, 60)}</span> : null}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: '#F7D9C6' }}>{foot}</span>
          <img src={a.bear} width={122} height={160} style={{ marginBottom: -20 }} />
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [
      { name: 'Bricolage', data: a.display, weight: 800, style: 'normal' },
      { name: 'Inter', data: a.body, weight: 500, style: 'normal' },
      { name: 'Inter', data: a.bodyBold, weight: 700, style: 'normal' },
    ] },
  );
}
