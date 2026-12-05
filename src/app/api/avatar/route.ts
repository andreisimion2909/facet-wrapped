import { NextRequest, NextResponse } from 'next/server';

function isAllowedAvatarUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'faceit-cdn.net' || host.endsWith('.faceit-cdn.net');
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url') ?? '';

  if (!isAllowedAvatarUrl(targetUrl)) {
    return NextResponse.json({ error: 'Invalid avatar host' }, { status: 400 });
  }

  try {
    const res = await fetch(targetUrl);
    if (!res.ok) {
      return NextResponse.json({ error: 'Avatar fetch failed' }, { status: 404 });
    }
    const contentType = res.headers.get('content-type') ?? 'image/jpeg';
    const bytes = await res.arrayBuffer();

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Avatar proxy error' }, { status: 502 });
  }
}

