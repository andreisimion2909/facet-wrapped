'use client';

interface LevelBadgeProps {
  level: number;
  elo?: number;
  size?: 'sm' | 'md' | 'lg';
  showElo?: boolean;
}

export function getLevelColor(level: number): string {
  if (level <= 1) return '#94A3B8';
  if (level <= 3) return '#22C55E';
  if (level <= 7) return '#FACC15';
  if (level <= 9) return '#FF7A00';
  return '#FF3B30';
}

export function LevelBadge({ level, elo, size = 'md', showElo = true }: LevelBadgeProps) {
  const safeLevel = Math.min(10, Math.max(1, Math.round(level)));
  const color = getLevelColor(safeLevel);
  const progress = (safeLevel / 10) * 100;

  const dims =
    size === 'sm'
      ? { box: 36, r: 14, stroke: 3, text: 'text-sm' }
      : size === 'lg'
        ? { box: 64, r: 26, stroke: 4.5, text: 'text-2xl' }
        : { box: 46, r: 18, stroke: 3.5, text: 'text-lg' };

  const circumference = 2 * Math.PI * dims.r;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: dims.box, height: dims.box }}
        aria-label={`FACEIT Skill Level ${safeLevel}`}
      >
        <svg
          width={dims.box}
          height={dims.box}
          viewBox={`0 0 ${dims.box} ${dims.box}`}
          className="-rotate-90"
        >
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={dims.r}
            fill="#0B0C0F"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={dims.stroke}
          />
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={dims.r}
            fill="none"
            stroke={color}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span
          className={`absolute font-display font-extrabold leading-none ${dims.text}`}
          style={{ color }}
        >
          {safeLevel}
        </span>
      </div>
      {showElo && typeof elo === 'number' && (
        <div className="flex flex-col leading-tight">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono-num">
            LVL {safeLevel}
          </span>
          <span className="text-sm font-semibold text-white font-mono-num">
            {elo.toLocaleString()} ELO
          </span>
        </div>
      )}
    </div>
  );
}
