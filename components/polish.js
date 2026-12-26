'use client';
// Site-wide finishing touches: sections ease in as you scroll, and cards catch a soft light under the cursor.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { captureRef } from '@/lib/growth';

const REVEAL = [
  '.shead', '.section-head', '.how2-grid > li', '.steps3 > *', '.features > *', '.plan', '.faq-item',
  '.final-cta', '.biz-band', '.slow-timeline > li', '.moment', '.proof-band > div', '.compare', '.stat-band > *', '.founding-banner', '.paw-trail',
].join(',');

const SPOT = '.how2-grid > li, .feature, .step3, .plan, .final-cta, .stat-band > div, .fcard';

export default function Polish() {
  const path = usePathname();
  useEffect(() => { captureRef(); }, [path]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('rv-in');
        io.unobserve(el);
        // once it has settled, hand the element back to its own hover effects
        setTimeout(() => { el.classList.remove('rv', 'rv-in'); el.style.removeProperty('--rv-d'); }, 1400);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    const scan = () => {
      document.querySelectorAll(REVEAL).forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = '1';
        const top = el.getBoundingClientRect().top;
        if (top < window.innerHeight * 0.92) return; // already on screen: leave it alone
        const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(REVEAL)) : [];
        el.style.setProperty('--rv-d', `${Math.min(sibs.indexOf(el), 5) * 70}ms`);
        el.classList.add('rv');
        io.observe(el);
      });
    };
    const t = setTimeout(scan, 60);
    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { clearTimeout(t); mo.disconnect(); io.disconnect(); };
  }, [path]);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return undefined;
    const move = (e) => {
      const card = e.target.closest?.(SPOT);
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => document.removeEventListener('pointermove', move);
  }, []);

  return null;
}
