import type {
  ExportFormat,
  MatchMetadata,
  MatchStats,
  ThemeMode,
} from '../../types';
import { SlideFrame } from './SlideFrame';
import { getSlidePalette, type SlidePalette } from './slideTheme';

interface SlideCornerCortoProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
}

interface RadialGaugeProps {
  percentage: number;
  accentColor: string;
  palette: SlidePalette;
}

function RadialGauge({ percentage, accentColor, palette }: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const size = 156;
  const strokeWidth = 15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-[156px] w-[156px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={palette.pitchLine}
          strokeOpacity="0.14"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={clamped > 0 ? accentColor : palette.pitchLine}
          strokeOpacity={clamped > 0 ? 1 : 0.25}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="text-[38px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {clamped}%
        </span>
      </div>
    </div>
  );
}

function PcDots({
  total,
  converted,
  palette,
}: {
  total: number;
  converted: number;
  palette: SlidePalette;
}) {
  const slots = Math.min(total, 12);
  const overflow = total - slots;

  if (total === 0) {
    return (
      <div
        className="text-center text-[13px] font-bold tracking-[0.12em] tabular-nums-mono"
        style={{ color: palette.textMuted }}
      >
        SIN CC
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-[9px]">
      {Array.from({ length: slots }).map((_, idx) => {
        const hit = idx < converted;
        return (
          <div
            key={idx}
            className="h-[22px] w-[22px] border-[1.5px]"
            style={{
              backgroundColor: hit ? '#22C55E' : palette.pcMissedBg,
              borderColor: hit ? palette.borderStrong : palette.pcMissedBorder,
            }}
          />
        );
      })}
      {overflow > 0 && (
        <span
          className="text-[13px] font-bold leading-[22px] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}

export function SlideCornerCorto({
  metadata,
  stats,
  theme,
  format,
}: SlideCornerCortoProps) {
  const palette = getSlidePalette(theme);
  const { teamA, teamB } = stats;

  return (
    <SlideFrame
      slideCode="02/03 · ÁREA & CC"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Clean Mobile Title */}
      <div className="mb-[20px]">
        <h1
          className="text-[48px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Áreas y Córner Corto
        </h1>
      </div>

      {/* Simplified Area & Shots Card */}
      <section
        className="mb-[22px] border-2 p-[24px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="grid grid-cols-[1fr_296px_1fr] items-center gap-[18px]">
          {/* Team A */}
          <div
            className="min-w-0 border-l-4 border-[#38BDF8] px-[18px] py-[20px]"
            style={{ backgroundColor: palette.subCardBg }}
          >
            <div
              className="mb-[14px] truncate text-[22px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </div>
            <div className="space-y-[16px]">
              <div>
                <div
                  className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS
                </div>
                <div
                  className="text-[54px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.circleEntries}
                </div>
              </div>
              <div
                className="border-t pt-[12px]"
                style={{ borderColor: palette.borderLight }}
              >
                <div
                  className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS
                </div>
                <div
                  className="text-[40px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.shots}
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Bold Hockey Striking Circle SVG */}
          <div className="flex items-center justify-center">
            <svg
              width="292"
              height="244"
              viewBox="0 0 310 260"
              fill="none"
              aria-label="Círculo de tiro de hockey"
            >
              <rect
                x="10"
                y="18"
                width="290"
                height="226"
                fill={palette.pitchBg}
                stroke={palette.pitchLine}
                strokeWidth="2.5"
              />
              <line
                x1="155"
                y1="18"
                x2="155"
                y2="244"
                stroke={palette.pitchLine}
                strokeOpacity="0.18"
                strokeDasharray="6 6"
              />
              <path
                d="M 70 18 A 85 85 0 0 0 240 18 Z"
                fill="#38BDF8"
                fillOpacity={theme === 'dark' ? '0.22' : '0.14'}
                stroke={palette.pitchLine}
                strokeWidth="3"
              />
              <path
                d="M 155 18 L 155 103 A 85 85 0 0 0 240 18 Z"
                fill="#EF4444"
                fillOpacity={theme === 'dark' ? '0.24' : '0.14'}
              />
              <rect
                x="128"
                y="8"
                width="54"
                height="10"
                fill={palette.pitchLine}
              />
              <circle cx="155" cy="58" r="5" fill={palette.pitchLine} />

              <path
                d="M 38 178 L 106 94"
                stroke="#38BDF8"
                strokeWidth="5"
                strokeLinecap="square"
              />
              <polygon points="111,88 96,93 107,104" fill="#38BDF8" />

              <path
                d="M 272 178 L 204 94"
                stroke="#EF4444"
                strokeWidth="5"
                strokeLinecap="square"
              />
              <polygon points="199,88 214,93 203,104" fill="#EF4444" />
            </svg>
          </div>

          {/* Team B */}
          <div
            className="min-w-0 border-r-4 border-[#EF4444] px-[18px] py-[20px] text-right"
            style={{ backgroundColor: palette.subCardBg }}
          >
            <div
              className="mb-[14px] truncate text-[22px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </div>
            <div className="space-y-[16px]">
              <div>
                <div
                  className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS
                </div>
                <div
                  className="text-[54px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.circleEntries}
                </div>
              </div>
              <div
                className="border-t pt-[12px]"
                style={{ borderColor: palette.borderLight }}
              >
                <div
                  className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS
                </div>
                <div
                  className="text-[40px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.shots}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2 Big Penalty Corner Cards */}
      <section className="grid flex-1 grid-cols-2 gap-[22px]">
        {/* Team A PC */}
        <div
          className="flex min-w-0 flex-col items-center justify-between border-[1.5px] px-[24px] py-[28px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div className="flex w-full items-center justify-center gap-[10px]">
            <span className="h-[12px] w-[12px] shrink-0 bg-[#38BDF8]" />
            <span
              className="truncate text-[24px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </span>
          </div>

          <RadialGauge
            percentage={teamA.penaltyCornerEffectiveness}
            accentColor="#22C55E"
            palette={palette}
          />

          <div className="text-center">
            <div className="flex items-baseline justify-center gap-[8px] tabular-nums-mono">
              <span className="text-[58px] font-bold leading-none text-[#22C55E]">
                {teamA.penaltyCornerGoals}
              </span>
              <span
                className="text-[36px] font-semibold leading-none"
                style={{ color: palette.textMuted }}
              >
                /
              </span>
              <span
                className="text-[58px] font-bold leading-none"
                style={{ color: palette.textPrimary }}
              >
                {teamA.penaltyCorners}
              </span>
            </div>
            <div
              className="mt-[8px] text-[13px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              CÓRNERS CORTOS
            </div>
          </div>

          <div className="w-full pt-[6px]">
            <PcDots
              total={teamA.penaltyCorners}
              converted={teamA.penaltyCornerGoals}
              palette={palette}
            />
          </div>
        </div>

        {/* Team B PC */}
        <div
          className="flex min-w-0 flex-col items-center justify-between border-[1.5px] px-[24px] py-[28px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div className="flex w-full items-center justify-center gap-[10px]">
            <span className="h-[12px] w-[12px] shrink-0 bg-[#EF4444]" />
            <span
              className="truncate text-[24px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </span>
          </div>

          <RadialGauge
            percentage={teamB.penaltyCornerEffectiveness}
            accentColor="#22C55E"
            palette={palette}
          />

          <div className="text-center">
            <div className="flex items-baseline justify-center gap-[8px] tabular-nums-mono">
              <span className="text-[58px] font-bold leading-none text-[#22C55E]">
                {teamB.penaltyCornerGoals}
              </span>
              <span
                className="text-[36px] font-semibold leading-none"
                style={{ color: palette.textMuted }}
              >
                /
              </span>
              <span
                className="text-[58px] font-bold leading-none"
                style={{ color: palette.textPrimary }}
              >
                {teamB.penaltyCorners}
              </span>
            </div>
            <div
              className="mt-[8px] text-[13px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              CÓRNERS CORTOS
            </div>
          </div>

          <div className="w-full pt-[6px]">
            <PcDots
              total={teamB.penaltyCorners}
              converted={teamB.penaltyCornerGoals}
              palette={palette}
            />
          </div>
        </div>
      </section>
    </SlideFrame>
  );
}
