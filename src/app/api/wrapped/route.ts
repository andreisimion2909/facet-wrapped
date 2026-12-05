import { NextRequest, NextResponse } from 'next/server';
import { getDemoWrappedData, isDemoNickname } from '@/lib/demo-data';
import { FaceitApiError, fetchFaceitWrapped } from '@/lib/faceit-api';
import type { TimeRange } from '@/types/wrapped';

const VALID_RANGES = new Set<TimeRange>(['50', '100', 'year', 'all']);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const nickname = searchParams.get('nickname')?.trim() ?? '';
  const rawRange = (searchParams.get('range') ?? '100') as TimeRange;
  const range: TimeRange = VALID_RANGES.has(rawRange) ? rawRange : '100';
  const forceDemo = searchParams.get('demo') === '1';

  if (!nickname || nickname.length > 32) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'Please enter a valid FACEIT nickname (1–32 characters).' } },
      { status: 400 }
    );
  }

  if (forceDemo || isDemoNickname(nickname)) {
    const data = getDemoWrappedData(nickname, range);
    return NextResponse.json(data);
  }

  const serverKey = process.env.FACEIT_API_KEY?.trim() ?? '';
  const headerKey = req.headers.get('x-faceit-api-key')?.trim() ?? '';
  const apiKey = serverKey || headerKey;
  const usingServerKey = Boolean(serverKey);

  if (!apiKey) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_API_KEY',
          message:
            'No FACEIT API key is configured. Add FACEIT_API_KEY to your server environment or enter a key for this session.',
        },
      },
      { status: 401 }
    );
  }

  try {
    const data = await fetchFaceitWrapped(nickname, range, apiKey);
    const headers: Record<string, string> = {};
    if (usingServerKey) {
      headers['Cache-Control'] = 'public, s-maxage=300, stale-while-revalidate=600';
    }
    return NextResponse.json(data, { headers });
  } catch (err) {
    if (err instanceof FaceitApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'UPSTREAM_ERROR',
          message: 'Unable to reach FACEIT Data API right now. Please try again.',
        },
      },
      { status: 502 }
    );
  }
}
