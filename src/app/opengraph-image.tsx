import { ImageResponse } from 'next/og';

export const alt = 'FACEIT Wrapped — CS2 Season Recap & Playstyle Card';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B0C0F',
          backgroundImage:
            'radial-gradient(circle at 84% 16%, rgba(255, 85, 0, 0.28), transparent 52%)',
          padding: '56px 64px',
          color: '#F3F5F8',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '12px',
                height: '36px',
                borderRadius: '3px',
                backgroundColor: '#FF5500',
              }}
            />
            <span
              style={{
                fontSize: '30px',
                fontWeight: 800,
                letterSpacing: '0.08em',
              }}
            >
              FACEIT WRAPPED
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid rgba(184, 255, 59, 0.35)',
              backgroundColor: 'rgba(184, 255, 59, 0.12)',
              color: '#B8FF3B',
              borderRadius: '999px',
              padding: '8px 18px',
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            CS2 EDITION
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              fontSize: '74px',
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
            }}
          >
            YOUR FACEIT SEASON, UNWRAPPED.
          </div>
          <div
            style={{
              fontSize: '28px',
              color: '#CBD5E1',
              lineHeight: 1.35,
            }}
          >
            Map dominance, peak hard-carries, tilt windows, squad chemistry, and a shareable PNG flex card.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '18px' }}>
          {[
            { label: '16 Playstyle Archetypes', accent: '#FF5500' },
            { label: 'Map Kingdom & Tilt Clock', accent: '#B8FF3B' },
            { label: 'High-DPI PNG Flex Card', accent: '#FFB800' },
          ].map((pill) => (
            <div
              key={pill.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                backgroundColor: '#13161F',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '14px',
                padding: '14px 22px',
                fontSize: '20px',
                fontWeight: 600,
                color: '#F3F5F8',
              }}
            >
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: pill.accent,
                }}
              />
              <span>{pill.label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
