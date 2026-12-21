import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import './theme.css';
import './site.css';
import './fresh.css';
import './print.css';
import './admin.css';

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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
