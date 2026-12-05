'use client';

import { Suspense, use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft, KeyRound, Play, RefreshCw } from 'lucide-react';
import { ApiKeyModal, FACEIT_KEY_STORAGE } from '@/components/ApiKeyModal';
import { WrappedStory } from '@/components/WrappedStory';
import type { TimeRange, WrappedData } from '@/types/wrapped';

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

function LoadingSkeleton({ nickname }: { nickname: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0C0F] bg-tactical-grid px-4 text-center">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#13161F] p-8">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-[#FF5500]" />
        <h1 className="mt-5 font-display text-3xl font-extrabold uppercase text-white">
          Scouting {nickname}
        </h1>
        <p className="mt-2 font-mono-num text-xs text-slate-400">
          Crunching CS2 matches, map win rates, and tilt windows...
        </p>
        <div className="mt-6 space-y-2.5">
          <div className="h-3 w-full animate-pulse rounded-full bg-white/8" />
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-white/8" />
          <div className="h-3 w-3/5 animate-pulse rounded-full bg-white/8" />
        </div>
      </div>
    </div>
  );
}

function WrappedPlayerContent({ decodedNickname }: { decodedNickname: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const range = (searchParams.get('range') as TimeRange) || '100';
  const forceDemo = searchParams.get('demo') === '1';
  const initialSlide = searchParams.get('view') === 'summary' ? 8 : 0;

  const [data, setData] = useState<WrappedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadWrapped = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const headers: Record<string, string> = {};
      if (typeof window !== 'undefined') {
        const storedKey = window.sessionStorage.getItem(FACEIT_KEY_STORAGE);
        if (storedKey) {
          headers['x-faceit-api-key'] = storedKey;
        }
      }

      const query = new URLSearchParams({
        nickname: decodedNickname,
        range,
        ...(forceDemo ? { demo: '1' } : {}),
      });

      const res = await fetch(`/api/wrapped?${query.toString()}`, { headers });
      const body = (await res.json()) as WrappedData & ApiErrorPayload;

      if (!res.ok || body.error) {
        setError({
          code: body.error?.code ?? 'FETCH_ERROR',
          message: body.error?.message ?? 'Could not load FACEIT Wrapped data.',
        });
        setData(null);
      } else {
        setData(body);
      }
    } catch {
      setError({
        code: 'NETWORK_ERROR',
        message: 'Network error while fetching player statistics.',
      });
    } finally {
      setLoading(false);
    }
  }, [decodedNickname, range, forceDemo]);

  useEffect(() => {
    loadWrapped();
  }, [loadWrapped]);

  if (loading) {
    return <LoadingSkeleton nickname={decodedNickname} />;
  }

  if (error || !data) {
    const isMissingKey = error?.code === 'MISSING_API_KEY' || error?.code === 'INVALID_API_KEY';

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0C0F] bg-tactical-grid px-4">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#13161F] p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF3B5C]/15 text-[#FF3B5C]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-white">
            {isMissingKey ? 'FACEIT API Key Needed for Live Lookup' : 'Could Not Load Player'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {error?.message ?? 'Unknown error.'}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {isMissingKey && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5500] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e24b00]"
              >
                <KeyRound className="h-4 w-4" /> Enter FACEIT API Key
              </button>
            )}

            <button
              type="button"
              onClick={() => router.push(`/wrapped/s1mple_demo?range=${range}&demo=1`)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#B8FF3B]/35 bg-[#B8FF3B]/10 px-4 py-2.5 text-sm font-semibold text-[#B8FF3B] transition hover:bg-[#B8FF3B]/20"
            >
              <Play className="h-4 w-4" /> Try Demo (s1mple_demo)
            </button>

            <button
              type="button"
              onClick={loadWrapped}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Search
            </Link>
          </div>
        </div>

        <ApiKeyModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSaved={(key) => {
            if (key) {
              loadWrapped();
            }
          }}
        />
      </div>
    );
  }

  return <WrappedStory data={data} initialSlide={initialSlide} />;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function WrappedPlayerPage({
  params,
}: {
  params: Promise<{ nickname: string }>;
}) {
  const { nickname } = use(params);
  const decodedNickname = safeDecode(nickname);

  return (
    <Suspense fallback={<LoadingSkeleton nickname={decodedNickname} />}>
      <WrappedPlayerContent decodedNickname={decodedNickname} />
    </Suspense>
  );
}
