// The picture a shared group plan shows in the group chat.
import { ogCard, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Our Smokies plan on Holler';

export default async function Image() {
  return ogCard({ eyebrow: 'Our plan', title: 'Here’s the plan for today', sub: 'Tap to grab your own coupons. Free, no app.' });
}
