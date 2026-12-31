import type { ReactNode } from 'react';
import { FORMAT_SPECS, type ExportFormat, type ThemeMode } from '../../types';
import type { ClubColorConfig } from '../../utils/themePalette';
import { getSlidePalette } from './slideTheme';

interface SlideFrameProps {
  slideCode: string;
  tournament: string;
  matchDate: string;
  footerHandle: string;
  theme: ThemeMode;
  format: ExportFormat;
  colors?: Partial<ClubColorConfig>;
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
  format,
  colors,
  children,
}: SlideFrameProps) {
  const palette = getSlidePalette(theme, colors);
  const spec = FORMAT_SPECS[format];
  const isStory = format === 'ig-story';
  const headerMeta = [tournament.trim(), matchDate.trim()]
    .filter(Boolean)
    .join(' · ')
    .toUpperCase();

  const inlineGridStyle =
    theme === 'dark'
      ? {
          backgroundImage: `linear-gradient(to right, ${palette.accentGridLine} 1px, transparent 1px), linear-gradient(to bottom, ${palette.accentGridLine} 1px, transparent 1px), linear-gradient(to right, rgba(248, 250, 252, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(248, 250, 252, 0.04) 1px, transparent 1px)`,
          backgroundSize: '100px 100px, 100px 100px, 20px 20px, 20px 20px',
        }
      : undefined;

  return (
    <div
      className={`${palette.gridClass} relative flex shrink-0 select-none flex-col overflow-hidden`}
      style={{
        width: `${spec.width}px`,
        height: `${spec.height}px`,
        padding: spec.outerPadding,
        fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
        backgroundColor: palette.exportBg,
        color: palette.textPrimary,
        ...inlineGridStyle,
      }}
    >
      {/* Subtle outer registration marks */}
      <div
        className="pointer-events-none absolute flex items-center justify-between text-[11px] font-medium tracking-[0.22em] tabular-nums-mono"
        style={{
          top: isStory ? '132px' : '12px',
          left: `${spec.safeSidePx ?? 40}px`,
          right: `${spec.safeSidePx ?? 40}px`,
          color: palette.textMuted,
        }}
      >
        <span>{spec.frameTag}</span>
        <span>CORTESTATS BLUEPRINT v1.1</span>
      </div>

      {/* Main technical frame */}
      <div
        className="relative flex min-h-0 flex-1 flex-col border-[1.5px] bg-transparent"
        style={{
          borderColor: palette.borderMedium,
          paddingLeft: `${spec.innerPadX}px`,
          paddingRight: `${spec.innerPadX}px`,
          paddingTop: `${spec.innerPadY}px`,
          paddingBottom: `${spec.innerPadY}px`,
        }}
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
          className="mb-[18px] flex shrink-0 items-center justify-between border-b-[1.5px] pb-[14px]"
          style={{ borderColor: palette.borderStrong }}
        >
          <div className="flex min-w-0 items-center gap-[12px]">
            <span
              className="inline-block h-[10px] w-[10px] shrink-0"
              style={{
                backgroundColor: palette.accent,
                boxShadow: `0 0 0 2px ${palette.borderStrong}`,
              }}
            />
            <span
              className="truncate text-[15px] font-semibold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {headerMeta || 'TORNEO OFICIAL · PARTIDO'}
            </span>
          </div>
          <div
            className="ml-[12px] shrink-0 border-[1.5px] px-[14px] py-[5px] text-[13px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{
              borderColor: palette.borderStrong,
              backgroundColor: palette.badgeBg,
              color: palette.textPrimary,
            }}
          >
            {slideCode}
          </div>
        </header>

        {/* Body Content (guaranteed min-h-0 so footer is never clipped) */}
        <main
          className={`flex min-h-0 flex-1 flex-col ${
            isStory ? 'justify-evenly' : 'justify-between'
          }`}
        >
          {children}
        </main>

        {/* Bottom Footer Bar */}
        <footer
          className="mt-[18px] flex shrink-0 items-center justify-between border-t-[1.5px] pt-[14px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <span
            className="text-[16px] font-bold tracking-[0.06em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {footerHandle.trim() || '@corte.tactico'}
          </span>

          {/* Minimalist ruler ticks */}
          <svg
            width="220"
            height="14"
            viewBox="0 0 220 14"
            fill="none"
            aria-hidden="true"
            className="opacity-50"
          >
            <line
              x1="0"
              y1="12"
              x2="220"
              y2="12"
              stroke={palette.textPrimary}
              strokeWidth="1"
            />
            {Array.from({ length: 23 }).map((_, idx) => {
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
            className="text-[13px] font-semibold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            {spec.footerTag}
          </span>
        </footer>
      </div>

      {/* Story bottom safe zone subtle hint line */}
      {isStory && (
        <div
          className="pointer-events-none absolute flex items-center justify-center text-[10px] font-semibold tracking-[0.22em] tabular-nums-mono"
          style={{
            bottom: '132px',
            left: '44px',
            right: '44px',
            color: palette.textMuted,
          }}
        >
          <span>▲ ÁREA SEGURA · HISTORIAS 9:16 ▲</span>
        </div>
      )}
    </div>
  );
}
