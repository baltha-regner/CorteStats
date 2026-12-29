import type { ReactNode } from 'react';
import type { ThemeMode } from '../../types';
import { getSlidePalette } from './slideTheme';

interface SlideFrameProps {
  slideCode: string;
  tournament: string;
  matchDate: string;
  footerHandle: string;
  theme: ThemeMode;
  children: ReactNode;
}

function Crosshair({ className, color }: { className: string; color: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 0V16M0 8H16" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

export function SlideFrame({
  slideCode,
  tournament,
  matchDate,
  footerHandle,
  theme,
  children,
}: SlideFrameProps) {
  const palette = getSlidePalette(theme);
  const headerMeta = [tournament.trim(), matchDate.trim()]
    .filter(Boolean)
    .join(' · ')
    .toUpperCase();

  return (
    <div
      className={`${palette.gridClass} relative flex h-[1350px] w-[1080px] shrink-0 select-none flex-col overflow-hidden p-[48px]`}
      style={{
        fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
        backgroundColor: palette.exportBg,
        color: palette.textPrimary,
      }}
    >
      {/* Subtle outer registration marks */}
      <div
        className="pointer-events-none absolute top-[22px] left-[48px] right-[48px] flex items-center justify-between text-[11px] font-medium tracking-[0.22em] tabular-nums-mono"
        style={{ color: palette.textMuted }}
      >
        <span>FMT 4:5 // 1080×1350PX</span>
        <span>CORTESTATS BLUEPRINT v1.0</span>
      </div>

      {/* Main technical frame */}
      <div
        className="relative flex flex-1 flex-col border-[1.5px] bg-transparent px-[36px] py-[30px]"
        style={{ borderColor: palette.borderMedium }}
      >
        {/* Corner crosshairs */}
        <Crosshair
          className="pointer-events-none absolute -left-[8px] -top-[8px]"
          color={palette.borderStrong}
        />
        <Crosshair
          className="pointer-events-none absolute -right-[8px] -top-[8px]"
          color={palette.borderStrong}
        />
        <Crosshair
          className="pointer-events-none absolute -bottom-[8px] -left-[8px]"
          color={palette.borderStrong}
        />
        <Crosshair
          className="pointer-events-none absolute -bottom-[8px] -right-[8px]"
          color={palette.borderStrong}
        />

        {/* Top Bar */}
        <header
          className="mb-[26px] flex items-center justify-between border-b-[1.5px] pb-[18px]"
          style={{ borderColor: palette.borderStrong }}
        >
          <div className="flex items-center gap-[12px]">
            <span
              className="inline-block h-[10px] w-[10px] bg-[#38BDF8]"
              style={{ boxShadow: `0 0 0 2px ${palette.borderStrong}` }}
            />
            <span
              className="text-[16px] font-semibold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {headerMeta || 'TORNEO OFICIAL · PARTIDO'}
            </span>
          </div>
          <div
            className="border-[1.5px] px-[16px] py-[6px] text-[14px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{
              borderColor: palette.borderStrong,
              backgroundColor: palette.badgeBg,
              color: palette.textPrimary,
            }}
          >
            {slideCode}
          </div>
        </header>

        {/* Body Content */}
        <main className="flex flex-1 flex-col justify-between">{children}</main>

        {/* Bottom Footer Bar */}
        <footer
          className="mt-[26px] flex items-center justify-between border-t-[1.5px] pt-[18px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <span
            className="text-[17px] font-bold tracking-[0.06em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {footerHandle.trim() || '@corte.tactico'}
          </span>

          {/* Minimalist ruler ticks */}
          <svg
            width="240"
            height="14"
            viewBox="0 0 240 14"
            fill="none"
            aria-hidden="true"
            className="opacity-50"
          >
            <line
              x1="0"
              y1="12"
              x2="240"
              y2="12"
              stroke={palette.textPrimary}
              strokeWidth="1"
            />
            {Array.from({ length: 25 }).map((_, idx) => {
              const x = idx * 10;
              const isMajor = idx % 5 === 0;
              return (
                <line
                  key={idx}
                  x1={x}
                  y1={isMajor ? 2 : 7}
                  x2={x}
                  y2={12}
                  stroke={palette.textPrimary}
                  strokeWidth={isMajor ? 1.5 : 1}
                />
              );
            })}
          </svg>

          <span
            className="text-[14px] font-semibold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            CORTESTATS // HOCKEY 4:5
          </span>
        </footer>
      </div>
    </div>
  );
}
