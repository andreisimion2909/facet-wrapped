import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FACEIT Wrapped — CS2 Season Recap & Playstyle Card',
  description:
    'Turn your FACEIT CS2 match history into an interactive Spotify Wrapped-style story, playstyle archetype, and downloadable PNG summary card.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#0B0C0F] text-[#F3F5F8] antialiased selection:bg-[#FF5500]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
