import type {
  ExportFormat,
  MatchMetadata,
  MatchStats,
  ThemeMode,
} from '../../types';
import { SlideFrame } from './SlideFrame';
import { getSlidePalette, type SlidePalette } from './slideTheme';

interface SlideResumenProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
}

interface KpiRowProps {
  label: string;
  valueA: number;
  valueB: number;
  displayA?: string;
  displayB?: string;
  highlightColor?: string;
  palette: SlidePalette;
  isLast?: boolean;
}

function KpiRow({
  label,
  valueA,
  valueB,
  displayA,
  displayB,
  highlightColor,
  palette,
  isLast,
}: KpiRowProps) {
  const total = valueA + valueB;
  const pctA = total > 0 ? Math.max(8, Math.min(92, (valueA / total) * 100)) : 50;
  const pctB = total > 0 ? 100 - pctA : 50;

  return (
    <div
      className="py-[18px]"
      style={{
        borderBottom: isLast ? 'none' : `1.5px solid ${palette.borderLight}`,
      }}
    >
      <div className="mb-[12px] grid grid-cols-[120px_1fr_120px] items-center gap-[16px]">
        <div
          className="text-left text-[42px] font-bold leading-none tabular-nums-mono"
          style={{ color: highlightColor ?? palette.textPrimary }}
        >
          {displayA ?? valueA}
        </div>
        <div
          className="text-center text-[22px] font-extrabold uppercase tracking-[0.06em]"
          style={{ color: palette.textPrimary }}
        >
          {label}
        </div>
        <div
          className="text-right text-[42px] font-bold leading-none tabular-nums-mono"
          style={{ color: highlightColor ?? palette.textPrimary }}
        >
          {displayB ?? valueB}
        </div>
      </div>

      {/* Thick mobile-friendly split bar */}
      <div
        className="flex h-[14px] w-full overflow-hidden"
        style={{ backgroundColor: palette.trackBg }}
      >
        <div
          className="h-full bg-[#38BDF8]"
          style={{ width: `${total > 0 ? pctA : 50}%` }}
        />
        <div
          className="h-full w-[4px] shrink-0"
          style={{ backgroundColor: palette.dividerBg }}
        />
        <div
          className="h-full bg-[#EF4444]"
          style={{ width: `${total > 0 ? pctB : 50}%` }}
        />
      </div>
    </div>
  );
}

const QUARTER_LABELS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export function SlideResumen({
  metadata,
  stats,
  theme,
  format,
}: SlideResumenProps) {
  const palette = getSlidePalette(theme);
  const { teamA, teamB } = stats;
  const displayScoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : teamA.goals;
  const displayScoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : teamB.goals;

  return (
    <SlideFrame
      slideCode="01/03 · RESUMEN"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Clean Mobile Title */}
      <div className="mb-[18px]">
        <h1
          className="text-[48px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Resumen
        </h1>
      </div>

      {/* Main Scoreboard Card (clean, oversized scores, no minute clutter) */}
      <section
        className="mb-[20px] border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="grid grid-cols-[1fr_118px_1fr] items-stretch">
          {/* Team A */}
          <div className="relative flex min-w-0 flex-col items-center justify-center px-[22px] py-[28px]">
            <div className="absolute left-0 right-0 top-0 h-[8px] bg-[#38BDF8]" />
            <h2
              className="mb-[14px] line-clamp-2 text-center text-[28px] font-extrabold uppercase leading-[1.08] tracking-[-0.01em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </h2>
            <div
              className="text-[96px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreA}
            </div>
          </div>

          {/* Center Final Divider */}
          <div
            className="flex flex-col items-center justify-center border-x-[1.5px] px-[8px]"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.subCardBg,
            }}
          >
            <div
              className="border-[1.5px] px-[12px] py-[6px] text-center text-[13px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{
                borderColor: palette.borderStrong,
                backgroundColor: palette.badgeBg,
                color: palette.textPrimary,
              }}
            >
              FINAL
            </div>
            <div
              className="mt-[10px] text-[13px] font-bold tracking-[0.1em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              4×15&apos;
            </div>
          </div>

          {/* Team B */}
          <div className="relative flex min-w-0 flex-col items-center justify-center px-[22px] py-[28px]">
            <div className="absolute left-0 right-0 top-0 h-[8px] bg-[#EF4444]" />
            <h2
              className="mb-[14px] line-clamp-2 text-center text-[28px] font-extrabold uppercase leading-[1.08] tracking-[-0.01em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </h2>
            <div
              className="text-[96px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreB}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Quarter Partial Strip */}
      <section
        className="mb-[20px] grid grid-cols-4 border-[1.5px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        {QUARTER_LABELS.map((qLabel, idx) => (
          <div
            key={qLabel}
            className="flex flex-col items-center justify-center py-[14px]"
            style={{
              borderLeft: idx > 0 ? `1px solid ${palette.borderLight}` : 'none',
            }}
          >
            <span
              className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              {qLabel}
            </span>
            <span
              className="mt-[4px] text-[26px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {teamA.goalsByQuarter[idx]}–{teamB.goalsByQuarter[idx]}
            </span>
          </div>
        ))}
      </section>

      {/* 4 Big Mobile-Friendly KPI Rows */}
      <section
        className="flex flex-1 flex-col justify-center border-[1.5px] px-[28px] py-[16px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <KpiRow
          label="Ingresos al Área"
          valueA={teamA.circleEntries}
          valueB={teamB.circleEntries}
          palette={palette}
        />
        <KpiRow
          label="Tiros al Arco"
          valueA={teamA.shots}
          valueB={teamB.shots}
          palette={palette}
        />
        <KpiRow
          label="Córners Cortos"
          valueA={teamA.penaltyCorners}
          valueB={teamB.penaltyCorners}
          palette={palette}
        />
        <KpiRow
          label="Efectividad CC"
          valueA={teamA.penaltyCornerEffectiveness}
          valueB={teamB.penaltyCornerEffectiveness}
          displayA={`${teamA.penaltyCornerEffectiveness}%`}
          displayB={`${teamB.penaltyCornerEffectiveness}%`}
          highlightColor="#22C55E"
          palette={palette}
          isLast
        />
      </section>
    </SlideFrame>
  );
}
