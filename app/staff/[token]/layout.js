// Staff redeem links are private to each shop: keep them out of search results and link previews.
export const metadata = { title: 'Staff redeem', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default function StaffLayout({ children }) {
  return children;
}
