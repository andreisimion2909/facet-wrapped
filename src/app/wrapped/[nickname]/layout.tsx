import type { Metadata } from 'next';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ nickname: string }>;
}): Promise<Metadata> {
  const { nickname } = await params;
  const decoded = safeDecode(nickname);
  const title = `${decoded} — FACEIT Wrapped CS2 Recap`;
  const description = `Explore ${decoded}'s FACEIT CS2 Wrapped: win rate, K/D, map dominance, peak carry, tilt clock, and playstyle archetype.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'FACEIT Wrapped',
      images: ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
  };
}

export default function WrappedPlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
