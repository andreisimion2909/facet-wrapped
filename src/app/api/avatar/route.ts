import { NextRequest, NextResponse } from 'next/server';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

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
    const res = await fetch(targetUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return NextResponse.json({ error: 'Avatar fetch failed' }, { status: 404 });
    }

    const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/') || contentType === 'image/svg+xml') {
      return NextResponse.json({ error: 'Unsupported avatar media type' }, { status: 415 });
    }

    const contentLength = Number(res.headers.get('content-length') ?? '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_AVATAR_BYTES) {
      return NextResponse.json({ error: 'Avatar too large' }, { status: 413 });
    }

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > MAX_AVATAR_BYTES) {
      return NextResponse.json({ error: 'Avatar too large' }, { status: 413 });
    }

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Avatar proxy error' }, { status: 502 });
  }
}
