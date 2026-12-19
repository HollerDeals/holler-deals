import './globals.css';

export const metadata = {
  title: 'Holler Deals: live deals in the Smokies',
  description: 'Today\u2019s best deals from attractions, restaurants and shows in Pigeon Forge, Gatlinburg and Sevierville.',
};

export const viewport = { themeColor: '#1E4D35', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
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
