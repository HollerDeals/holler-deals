// A calendar reminder for a claimed coupon: an event in the hour before it expires, with an alert.
// Built from the query string the coupon page sends; nothing is looked up or stored.
export const dynamic = 'force-dynamic';

const clip = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, n);
const esc = (v) => v.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function GET(req) {
  const q = new URL(req.url).searchParams;
  const ends = new Date(q.get('e') || '');
  if (Number.isNaN(ends.getTime())) return new Response('Missing or bad end time', { status: 400 });
  const title = clip(q.get('t'), 80);
  const biz = clip(q.get('b'), 80);
  const code = clip(q.get('c'), 12).replace(/[^A-Za-z0-9]/g, '');
  const where = clip(q.get('a'), 160);
  const start = new Date(Math.max(Date.now(), ends.getTime() - 3600000));
  const link = `https://hollerdeals.com/coupon/${code}`;
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Holler Deals//Coupon reminder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:holler-${code}-${stamp(ends)}@hollerdeals.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(ends)}`,
    `SUMMARY:${esc(`Use your Holler coupon: ${title}`)}`,
    `DESCRIPTION:${esc(`${biz}. Show code ${code} at the counter before it expires. ${link}`)}`,
    where ? `LOCATION:${esc(where)}` : null,
    `URL:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT0M', `DESCRIPTION:${esc(`Your ${biz} coupon expires soon`)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="holler-coupon.ics"',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
