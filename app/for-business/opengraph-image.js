// The picture a shared for-business link shows.
import { ogCard, OG_SIZE } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Holler for Smoky Mountain businesses';

export default async function Image() {
  return ogCard({ eyebrow: 'For businesses', title: 'Fill your slow hours with visitors already in town', sub: 'Post a deal from your phone in 30 seconds', foot: 'hollerdeals.com/for-business · Founding members free until May' });
}
