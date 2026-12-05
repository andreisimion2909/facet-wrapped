import type { WrappedData } from '@/types/wrapped';

export type CardFormat = 'story' | 'wide';
export type CardTheme = 'signal' | 'acid' | 'gold';

export interface CardExportOptions {
  format: CardFormat;
  theme: CardTheme;
  showRoast: boolean;
  showTopMap: boolean;
}

interface ThemePalette {
  accent: string;
  secondary: string;
  glow: string;
  surface: string;
}

const THEMES: Record<CardTheme, ThemePalette> = {
  signal: {
    accent: '#FF5500',
    secondary: '#FF8A33',
    glow: 'rgba(255, 85, 0, 0.24)',
    surface: '#13161F',
  },
  acid: {
    accent: '#B8FF3B',
    secondary: '#3FE08C',
    glow: 'rgba(184, 255, 59, 0.20)',
    surface: '#111819',
  },
  gold: {
    accent: '#FFB800',
    secondary: '#FF7A00',
    glow: 'rgba(255, 184, 0, 0.24)',
    surface: '#171510',
  },
};

function getLevelColor(level: number): string {
  if (level <= 1) return '#94A3B8';
  if (level <= 3) return '#22C55E';
  if (level <= 7) return '#FACC15';
  if (level <= 9) return '#FF7A00';
  return '#FF3B30';
}

function formatRangeBadge(range: WrappedData['range']): string {
  if (range === '50') return 'LAST 50 MATCHES';
  if (range === '100') return 'LAST 100 MATCHES';
  if (range === 'year') return `${new Date().getUTCFullYear()} SEASON`;
  return 'ALL-TIME ARCHIVE';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawLevelRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  level: number
) {
  const color = getLevelColor(level);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0B0C0F';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();

  const progress = Math.max(0.1, Math.min(1, level / 10));
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '800 28px "Barlow Condensed", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(level), cx, cy + 2);
  ctx.restore();
}

function drawStatTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accent: string,
  surface: string
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.56)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label.toUpperCase(), x + 24, y + 20);

  ctx.fillStyle = accent;
  ctx.font = '700 50px "JetBrains Mono", monospace';
  ctx.fillText(value, x + 24, y + 54);
  ctx.restore();
}

/**
 * Renders the FACEIT Wrapped shareable card onto an offscreen HTML5 Canvas and returns a PNG Blob.
 */
export async function renderWrappedCardToBlob(
  data: WrappedData,
  options: CardExportOptions
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas export requires a browser environment.');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const isStory = options.format === 'story';
  const width = isStory ? 1080 : 1600;
  const height = isStory ? 1920 : 900;
  const palette = THEMES[options.theme];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  // Background base
  ctx.fillStyle = '#0B0C0F';
  ctx.fillRect(0, 0, width, height);

  // Subtle tactical grid
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let gx = 0; gx < width; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy < height; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Radial accent glow
  const grad = ctx.createRadialGradient(
    width * 0.78,
    height * 0.16,
    40,
    width * 0.78,
    height * 0.16,
    width * 0.65
  );
  grad.addColorStop(0, palette.glow);
  grad.addColorStop(1, 'rgba(11, 12, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Outer frame border
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 24);
  ctx.stroke();

  // Top bar: brand + range badge
  ctx.fillStyle = palette.accent;
  ctx.fillRect(68, 74, 14, 34);
  ctx.fillStyle = '#F3F5F8';
  ctx.font = '800 34px "Barlow Condensed", "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('FACEIT WRAPPED', 96, 73);

  const badgeText = formatRangeBadge(data.range);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  const badgeW = ctx.measureText(badgeText).width + 36;
  drawRoundedRect(ctx, width - 68 - badgeW, 70, badgeW, 42, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, width - 68 - badgeW / 2, 91);

  // Avatar loading via safe local proxy when present
  let avatarImg: HTMLImageElement | null = null;
  if (data.profile.avatar) {
    avatarImg = await loadImage(`/api/avatar?url=${encodeURIComponent(data.profile.avatar)}`);
  }

  const drawAvatar = (ax: number, ay: number, size: number) => {
    ctx.save();
    drawRoundedRect(ctx, ax, ay, size, size, 22);
    ctx.clip();
    if (avatarImg) {
      ctx.drawImage(avatarImg, ax, ay, size, size);
    } else {
      ctx.fillStyle = '#1B202C';
      ctx.fillRect(ax, ay, size, size);
      ctx.fillStyle = palette.accent;
      ctx.font = `800 ${Math.round(size * 0.44)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(data.profile.nickname.slice(0, 2).toUpperCase(), ax + size / 2, ay + size / 2);
    }
    ctx.restore();

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, ax, ay, size, size, 22);
    ctx.stroke();
  };

  const traitsList: Array<[string, number]> = [
    ['FIREPOWER', data.archetype.traits.firepower],
    ['PRECISION', data.archetype.traits.precision],
    ['CONSISTENCY', data.archetype.traits.consistency],
    ['IMPACT', data.archetype.traits.impact],
    ['VERSATILITY', data.archetype.traits.versatility],
  ];

  if (isStory) {
    // Player identity block
    drawAvatar(68, 168, 132);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 72px "Barlow Condensed", "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(data.profile.nickname, 228, 166);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(`${data.profile.country} • ${data.profile.region} • ${data.profile.elo.toLocaleString()} ELO`, 230, 248);

    drawLevelRing(ctx, width - 110, 226, 42, data.profile.skillLevel);

    // Archetype hero banner
    drawRoundedRect(ctx, 68, 354, width - 136, 286, 22);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`ARCHETYPE // ${data.archetype.badge}`, 102, 390);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 84px "Barlow Condensed", "Inter", sans-serif';
    ctx.fillText(data.archetype.title, 102, 426);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 26px "Inter", sans-serif';
    const descLines = wrapText(ctx, data.archetype.description, width - 210);
    descLines.slice(0, 3).forEach((line, i) => {
      ctx.fillText(line, 102, 524 + i * 34);
    });

    // 6-stat grid (2x3)
    const tileW = (width - 136 - 24) / 2;
    const tileH = 140;
    const startY = 678;
    const stats: Array<[string, string, string]> = [
      ['MATCHES', String(data.overview.matches), '#FFFFFF'],
      ['WIN RATE', `${data.overview.winRate}%`, palette.accent],
      ['K/D RATIO', data.overview.kd.toFixed(2), '#FFFFFF'],
      ['AVG ADR', data.overview.hasAdrData ? String(data.overview.adr) : 'N/A', palette.secondary],
      ['HEADSHOT %', `${data.overview.hsPercent}%`, '#FFFFFF'],
      ['WIN STREAK', `${data.streaks.longestWin}W`, palette.accent],
    ];

    stats.forEach(([label, val, color], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      drawStatTile(
        ctx,
        68 + col * (tileW + 24),
        startY + row * (tileH + 20),
        tileW,
        tileH,
        label,
        val,
        color,
        palette.surface
      );
    });

    // Trait bars
    const traitBoxY = 1168;
    drawRoundedRect(ctx, 68, traitBoxY, width - 136, 300, 20);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('PERFORMANCE DNA', 100, traitBoxY + 24);

    traitsList.forEach(([label, val], idx) => {
      const ry = traitBoxY + 68 + idx * 44;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 19px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, 100, ry);

      const barX = 285;
      const barW = width - 455;
      drawRoundedRect(ctx, barX, ry + 4, barW, 14, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();

      drawRoundedRect(ctx, barX, ry + 4, Math.max(16, (barW * val) / 100), 14, 7);
      ctx.fillStyle = palette.accent;
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.fillText(String(val), width - 100, ry);
    });

    // Optional Best Map + Roast quote
    let footerOffsetY = 1500;
    if (options.showTopMap && data.maps.bestMap) {
      drawRoundedRect(ctx, 68, footerOffsetY, width - 136, 112, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SIGNATURE PLAYGROUND', 100, footerOffsetY + 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px "Barlow Condensed", sans-serif';
      ctx.fillText(
        `${data.maps.bestMap.map.toUpperCase()} — ${data.maps.bestMap.winRate}% WR (${data.maps.bestMap.matches} MATCHES)`,
        100,
        footerOffsetY + 54
      );
      footerOffsetY += 134;
    }

    if (options.showRoast && data.archetype.highlights[0]) {
      drawRoundedRect(ctx, 68, footerOffsetY, width - 136, 140, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(68, footerOffsetY, 6, 140);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 25px "Inter", sans-serif';
      ctx.textAlign = 'left';
      const quoteLines = wrapText(ctx, `"${data.archetype.highlights[0]}"`, width - 210);
      quoteLines.slice(0, 3).forEach((line, i) => {
        ctx.fillText(line, 102, footerOffsetY + 28 + i * 34);
      });
    }

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GENERATED WITH FACEIT WRAPPED', 68, height - 80);
    ctx.textAlign = 'right';
    ctx.fillText(`${data.overview.estimatedHours} HRS IN SERVER`, width - 68, height - 80);
  } else {
    // Wide 16:9 layout (1600x900)
    drawAvatar(68, 152, 128);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 68px "Barlow Condensed", "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(data.profile.nickname, 222, 148);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`${data.profile.country} • ${data.profile.region} • ${data.profile.elo.toLocaleString()} ELO`, 224, 224);

    drawLevelRing(ctx, 880, 214, 40, data.profile.skillLevel);

    // Left column: Archetype + Quote
    drawRoundedRect(ctx, 68, 314, 860, 272, 20);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`ARCHETYPE // ${data.archetype.badge}`, 100, 344);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 74px "Barlow Condensed", "Inter", sans-serif';
    ctx.fillText(data.archetype.title, 100, 376);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 23px "Inter", sans-serif';
    const descLines = wrapText(ctx, data.archetype.description, 790);
    descLines.slice(0, 3).forEach((line, i) => {
      ctx.fillText(line, 100, 464 + i * 32);
    });

    // Bottom left: 4 primary stat tiles
    const wTileW = 200;
    const wTileGap = 20;
    const wStats: Array<[string, string, string]> = [
      ['MATCHES', String(data.overview.matches), '#FFFFFF'],
      ['WIN RATE', `${data.overview.winRate}%`, palette.accent],
      ['K/D RATIO', data.overview.kd.toFixed(2), '#FFFFFF'],
      ['HEADSHOT %', `${data.overview.hsPercent}%`, palette.secondary],
    ];
    wStats.forEach(([label, val, color], i) => {
      drawStatTile(
        ctx,
        68 + i * (wTileW + wTileGap),
        616,
        wTileW,
        136,
        label,
        val,
        color,
        palette.surface
      );
    });

    // Right column: DNA + Top Map + Quote
    drawRoundedRect(ctx, 964, 152, 568, 336, 20);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('PERFORMANCE DNA', 996, 178);

    traitsList.forEach(([label, val], idx) => {
      const ry = 224 + idx * 50;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, 996, ry);

      const barX = 1170;
      const barW = 264;
      drawRoundedRect(ctx, barX, ry + 4, barW, 14, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();

      drawRoundedRect(ctx, barX, ry + 4, Math.max(14, (barW * val) / 100), 14, 7);
      ctx.fillStyle = palette.accent;
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.fillText(String(val), 1496, ry);
    });

    if (options.showTopMap && data.maps.bestMap) {
      drawRoundedRect(ctx, 964, 514, 568, 108, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText('SIGNATURE MAP', 996, 534);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 32px "Barlow Condensed", sans-serif';
      ctx.fillText(
        `${data.maps.bestMap.map.toUpperCase()} • ${data.maps.bestMap.winRate}% WR (${data.maps.bestMap.matches}G)`,
        996,
        566
      );
    }

    if (options.showRoast && data.archetype.highlights[0]) {
      drawRoundedRect(ctx, 964, 644, 568, 108, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(964, 644, 6, 108);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 20px "Inter", sans-serif';
      ctx.textAlign = 'left';
      const quoteLines = wrapText(ctx, `"${data.archetype.highlights[0]}"`, 510);
      quoteLines.slice(0, 2).forEach((line, i) => {
        ctx.fillText(line, 994, 666 + i * 30);
      });
    }

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GENERATED WITH FACEIT WRAPPED', 68, height - 80);
    ctx.textAlign = 'right';
    ctx.fillText(
      `STREAK ${data.streaks.longestWin}W • ${data.overview.estimatedHours} HRS`,
      width - 68,
      height - 80
    );
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG card.'));
    }, 'image/png');
  });
}

/**
 * Generates and downloads a high-DPI PNG FACEIT Wrapped summary card.
 */
export async function downloadWrappedCard(
  data: WrappedData,
  options: CardExportOptions
): Promise<void> {
  const blob = await renderWrappedCardToBlob(data, options);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = data.profile.nickname.replace(/[^a-zA-Z0-9_-]/g, '_');
  anchor.href = url;
  anchor.download = `faceit-wrapped-${safeName}-${options.format}.png`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}
