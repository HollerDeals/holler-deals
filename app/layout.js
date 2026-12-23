import 'maplibre-gl/dist/maplibre-gl.css';
import './fonts.css';
import './globals.css';
import './theme.css';
import './site.css';
import './fresh.css';
import './print.css';
import './admin.css';
import './premium.css';
import Polish from '../components/polish';

export const metadata = {
  metadataBase: new URL('https://hollerdeals.com'),
  title: { default: 'Holler Deals: live deals in the Smokies', template: '%s · Holler Deals' },
  description: 'Live deals from the best attractions, restaurants and shows in Pigeon Forge, Gatlinburg and Sevierville. Claim on your phone, show it at the counter.',
  applicationName: 'Holler Deals',
  appleWebApp: { capable: true, title: 'Holler', statusBarStyle: 'black-translucent' },
  openGraph: {
    type: 'website', siteName: 'Holler Deals', url: 'https://hollerdeals.com',
    title: 'Holler Deals: the best of the Smokies, on sale right now',
    description: 'Live deals from attractions, restaurants and shows in Pigeon Forge, Gatlinburg and Sevierville.',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport = { themeColor: '#2B3650', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="golden" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "(function(){try{var p=new URLSearchParams(location.search).get('theme');var h=new Date().getHours();var t=(p==='morning'||p==='golden'||p==='night')?p:(h>=5&&h<11?'morning':h>=11&&h<19?'golden':'night');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();",
          }}
        />
        <link rel="preload" href="/fonts/bricolage.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}<Polish /></body>
    </html>
  );
}
