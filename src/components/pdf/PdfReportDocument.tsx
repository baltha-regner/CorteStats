import type { ReactNode } from 'react';
import type { MatchMetadata, MatchStats, ThemeMode } from '../../types';
import {
  computeHeatmapZones,
  hasHeatmapData,
  HEATMAP_CATEGORY_META,
} from '../../utils/heatmap';
import { PitchHeatmap } from '../PitchHeatmap';
import { getSlidePalette, type SlidePalette } from '../slides/slideTheme';

interface PdfPageProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  totalPages?: 2 | 3 | 4;
  pageNumber?: number;
  appAccent?: string;
}

const QUARTER_LABELS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
const QUARTER_RANGES = ["00'-15'", "15'-30'", "30'-45'", "45'-60'"] as const;

/** Fixed A4 page at 96dpi: 794px × 1123px (210 × 297 mm) */
function PdfPageShell({
  pageTag,
  metadata,
  theme,
  appAccent,
  children,
}: {
  pageTag: string;
  metadata: MatchMetadata;
  theme: ThemeMode;
  appAccent?: string;
  children: ReactNode;
}) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const headerMeta = [metadata.tournament.trim(), metadata.matchDate.trim()]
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
      className={`${palette.gridClass} relative flex h-[1123px] w-[794px] shrink-0 select-none flex-col overflow-hidden p-[24px]`}
      style={{
        fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
        backgroundColor: palette.exportBg,
        color: palette.textPrimary,
        ...inlineGridStyle,
      }}
    >
      <div
        className="relative flex min-h-0 flex-1 flex-col border-[1.5px] px-[24px] py-[16px]"
        style={{ borderColor: palette.borderMedium }}
      >
        {/* Page Header */}
        <header
          className="mb-[12px] flex shrink-0 items-center justify-between border-b-[1.5px] pb-[10px]"
          style={{ borderColor: palette.borderStrong }}
        >
          <div className="flex min-w-0 items-center gap-[10px]">
            <span
              className="inline-block h-[9px] w-[9px] shrink-0"
              style={{
                backgroundColor: palette.accent,
                boxShadow: `0 0 0 1.5px ${palette.borderStrong}`,
              }}
            />
            <span
              className="truncate text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {headerMeta || 'TORNEO OFICIAL · PARTIDO'}
            </span>
          </div>
          <span
            className="ml-[10px] shrink-0 border px-[10px] py-[3px] text-[10px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{
              borderColor: palette.borderStrong,
              backgroundColor: palette.badgeBg,
              color: palette.textPrimary,
            }}
          >
            {pageTag}
          </span>
        </header>

        {/* Body */}
        <main className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden">
          {children}
        </main>

        {/* Page Footer */}
        <footer
          className="mt-[12px] flex shrink-0 items-center justify-between border-t pt-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <span
            className="text-[11px] font-bold tracking-[0.06em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {metadata.footerHandle.trim() || '@corte.tactico'}
          </span>
          <span
            className="text-[10px] font-semibold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            CORTESTATS // REPORTE TÁCTICO A4
          </span>
        </footer>
      </div>
    </div>
  );
}

function PdfKpiRow({
  label,
  tag,
  valueA,
  valueB,
  displayA,
  displayB,
  badge,
  palette,
  isLast,
}: {
  label: string;
  tag: string;
  valueA: number;
  valueB: number;
  displayA?: string;
  displayB?: string;
  badge?: { label: string; color: string; textColor: string };
  palette: SlidePalette;
  isLast?: boolean;
}) {
  const total = valueA + valueB;
  const pctA = total > 0 ? Math.max(8, Math.min(92, (valueA / total) * 100)) : 50;
  const pctB = total > 0 ? 100 - pctA : 50;

  return (
    <div
      className="py-[6px]"
      style={{
        borderBottom: isLast ? 'none' : `1px solid ${palette.borderLight}`,
      }}
    >
      <div className="mb-[4px] grid grid-cols-[84px_1fr_84px] items-baseline gap-[10px]">
        <div
          className="text-left text-[19px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {displayA ?? valueA}
        </div>
        <div className="flex flex-col items-center gap-[1px] text-center">
          <div className="flex items-center gap-[7px]">
            <span
              className="text-[12px] font-extrabold uppercase tracking-[0.05em]"
              style={{ color: palette.textPrimary }}
            >
              {label}
            </span>
            {badge && (
              <span
                className="px-[5px] py-[1px] text-[8px] font-bold tracking-[0.1em] tabular-nums-mono"
                style={{ backgroundColor: badge.color, color: badge.textColor }}
              >
                {badge.label}
              </span>
            )}
          </div>
          <span
            className="text-[8.5px] font-medium tracking-[0.12em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            {tag}
          </span>
        </div>
        <div
          className="text-right text-[19px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {displayB ?? valueB}
        </div>
      </div>

      <div
        className="flex h-[6px] w-full overflow-hidden"
        style={{ backgroundColor: palette.trackBg }}
      >
        <div
          className="h-full"
          style={{
            width: `${total > 0 ? pctA : 50}%`,
            backgroundColor: palette.teamA,
            boxShadow:
              palette.teamAIsLight || palette.teamAIsVeryDark
                ? `inset 0 0 0 1px ${palette.teamABorder}`
                : undefined,
          }}
        />
        <div
          className="h-full w-[2px] shrink-0"
          style={{ backgroundColor: palette.dividerBg }}
        />
        <div
          className="h-full"
          style={{
            width: `${total > 0 ? pctB : 50}%`,
            backgroundColor: palette.teamB,
            boxShadow:
              palette.teamBIsLight || palette.teamBIsVeryDark
                ? `inset 0 0 0 1px ${palette.teamBBorder}`
                : undefined,
          }}
        />
      </div>
    </div>
  );
}

export function PdfReportPage1({
  metadata,
  stats,
  theme,
  totalPages = 2,
  appAccent,
}: PdfPageProps) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const { teamA, teamB, totalEvents, peakQuarter } = stats;
  const displayScoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : teamA.goals;
  const displayScoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : teamB.goals;

  const formatMinutes = (mins: number[]) =>
    mins.length > 0 ? mins.map((m) => `${m}'`).join(' · ') : 'SIN GOLES';

  const entryDiff = teamA.circleEntries - teamB.circleEntries;
  const effDiff =
    teamA.penaltyCornerEffectiveness - teamB.penaltyCornerEffectiveness;

  const areaDomLabel =
    entryDiff === 0
      ? 'PARIDAD'
      : entryDiff > 0
        ? `A +${entryDiff} ING.`
        : `B +${Math.abs(entryDiff)} ING.`;

  const pcAdvLabel =
    effDiff === 0
      ? 'IGUALDAD'
      : effDiff > 0
        ? `A +${effDiff}%`
        : `B +${Math.abs(effDiff)}%`;

  return (
    <PdfPageShell
      pageTag={`REPORTE TÁCTICO · PÁG 1/${totalPages}`}
      metadata={metadata}
      theme={theme}
      appAccent={appAccent}
    >
      {/* Title */}
      <div className="mb-[10px] shrink-0">
        <div
          className="text-[10px] font-bold tracking-[0.2em] tabular-nums-mono"
          style={{ color: palette.accentReadable }}
        >
          ANÁLISIS POST-PARTIDO // RESUMEN EJECUTIVO
        </div>
        <h1
          className="mt-[2px] text-[26px] font-extrabold uppercase leading-[1.05] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Informe Estadístico del Partido
        </h1>
      </div>

      {/* Full Scoreboard Card with Goal Minutes */}
      <section
        className="mb-[10px] shrink-0 border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="grid grid-cols-[1fr_96px_1fr] items-stretch">
          <div className="relative flex min-w-0 flex-col items-center justify-between px-[14px] py-[12px]">
            <div
              className="absolute left-0 right-0 top-0 h-[5px]"
              style={{
                backgroundColor: palette.teamA,
                borderBottom:
                  palette.teamAIsLight || palette.teamAIsVeryDark
                    ? `1px solid ${palette.teamABorder}`
                    : 'none',
              }}
            />
            <span
              className="text-[9px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              LOCAL · EQUIPO A
            </span>
            <h2
              className="mt-[4px] line-clamp-2 text-center text-[17px] font-extrabold uppercase leading-[1.1]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </h2>
            <div
              className="my-[4px] text-[46px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreA}
            </div>
            <div
              className="w-full border-t pt-[5px] text-center text-[10px] font-semibold tracking-[0.08em] tabular-nums-mono"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              {formatMinutes(teamA.goalMinutes)}
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center border-x px-[8px]"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.subCardBg,
            }}
          >
            <span
              className="border px-[8px] py-[3px] text-[9px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{
                borderColor: palette.borderStrong,
                backgroundColor: palette.badgeBg,
                color: palette.textPrimary,
              }}
            >
              FINAL
            </span>
            <span
              className="mt-[6px] text-[10px] font-bold tracking-[0.1em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              4×15&apos;
            </span>
          </div>

          <div className="relative flex min-w-0 flex-col items-center justify-between px-[14px] py-[12px]">
            <div
              className="absolute left-0 right-0 top-0 h-[5px]"
              style={{
                backgroundColor: palette.teamB,
                borderBottom:
                  palette.teamBIsLight || palette.teamBIsVeryDark
                    ? `1px solid ${palette.teamBBorder}`
                    : 'none',
              }}
            />
            <span
              className="text-[9px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              VISITANTE · EQUIPO B
            </span>
            <h2
              className="mt-[4px] line-clamp-2 text-center text-[17px] font-extrabold uppercase leading-[1.1]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </h2>
            <div
              className="my-[4px] text-[46px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreB}
            </div>
            <div
              className="w-full border-t pt-[5px] text-center text-[10px] font-semibold tracking-[0.08em] tabular-nums-mono"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              {formatMinutes(teamB.goalMinutes)}
            </div>
          </div>
        </div>
      </section>

      {/* Goals by Quarter Table */}
      <section
        className="mb-[10px] shrink-0 border-[1.5px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-[16px] py-[5px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.subCardBg,
          }}
        >
          <span
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            GOLES POR CUARTO
          </span>
          <span
            className="text-[9px] font-medium tracking-[0.12em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            PARCIALES 15 MIN
          </span>
        </div>

        <table className="w-full border-collapse text-center tabular-nums-mono">
          <thead>
            <tr
              className="border-b text-[9.5px] font-bold tracking-[0.12em]"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              <th className="py-[5px] pl-[16px] text-left">EQUIPO</th>
              <th className="w-[70px] py-[5px]">Q1</th>
              <th className="w-[70px] py-[5px]">Q2</th>
              <th className="w-[70px] py-[5px]">Q3</th>
              <th className="w-[70px] py-[5px]">Q4</th>
              <th
                className="w-[78px] border-l py-[5px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.subCardBg,
                  color: palette.textPrimary,
                }}
              >
                TOT
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              className="border-b text-[14px] font-bold"
              style={{
                borderColor: palette.borderLight,
                color: palette.textPrimary,
              }}
            >
              <td className="py-[6px] pl-[16px] text-left font-sans text-[12.5px] font-bold uppercase">
                <span
                  className="mr-[7px] inline-block h-[10px] w-[4px] border align-middle"
                  style={{
                    backgroundColor: palette.teamA,
                    borderColor: palette.teamABorder,
                  }}
                />
                {metadata.teamAName}
              </td>
              {teamA.goalsByQuarter.map((g, i) => (
                <td key={i} className="py-[6px]">
                  {g}
                </td>
              ))}
              <td
                className="border-l py-[6px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.teamATotalBg,
                }}
              >
                {teamA.goals}
              </td>
            </tr>
            <tr
              className="text-[14px] font-bold"
              style={{ color: palette.textPrimary }}
            >
              <td className="py-[6px] pl-[16px] text-left font-sans text-[12.5px] font-bold uppercase">
                <span
                  className="mr-[7px] inline-block h-[10px] w-[4px] border align-middle"
                  style={{
                    backgroundColor: palette.teamB,
                    borderColor: palette.teamBBorder,
                  }}
                />
                {metadata.teamBName}
              </td>
              {teamB.goalsByQuarter.map((g, i) => (
                <td key={i} className="py-[6px]">
                  {g}
                </td>
              ))}
              <td
                className="border-l py-[6px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.teamBTotalBg,
                }}
              >
                {teamB.goals}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Full 6-Row KPI Comparison Table */}
      <section
        className="mb-[10px] flex min-h-0 flex-1 flex-col justify-evenly border-[1.5px] px-[16px] py-[10px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="mb-[2px] flex shrink-0 items-center justify-between border-b-[1.5px] pb-[6px]"
          style={{ borderColor: palette.borderStrong }}
        >
          <span
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            COMPARATIVA COMPLETA DE KPIs
          </span>
          <div
            className="flex items-center gap-[14px] text-[10px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            <span className="flex items-center gap-[5px]">
              <span
                className="h-[8px] w-[8px] border"
                style={{
                  backgroundColor: palette.teamA,
                  borderColor: palette.teamABorder,
                }}
              />
              A
            </span>
            <span className="flex items-center gap-[5px]">
              <span
                className="h-[8px] w-[8px] border"
                style={{
                  backgroundColor: palette.teamB,
                  borderColor: palette.teamBBorder,
                }}
              />
              B
            </span>
          </div>
        </div>

        <PdfKpiRow
          label="Ingresos al Área"
          tag="PENETRACIONES AL CÍRCULO DE TIRO"
          valueA={teamA.circleEntries}
          valueB={teamB.circleEntries}
          palette={palette}
        />
        <PdfKpiRow
          label="Tiros al Arco"
          tag="REMATES EN ZONA DE DEFINICIÓN"
          valueA={teamA.shots}
          valueB={teamB.shots}
          palette={palette}
        />
        <PdfKpiRow
          label="Tasa Tiro / Ingreso"
          tag="CAPACIDAD DE FINALIZACIÓN POR ÁREA"
          valueA={teamA.shotPerEntryRate}
          valueB={teamB.shotPerEntryRate}
          displayA={`${teamA.shotPerEntryRate}%`}
          displayB={`${teamB.shotPerEntryRate}%`}
          badge={{ label: 'EFICACIA', color: '#22C55E', textColor: '#1A0B0D' }}
          palette={palette}
        />
        <PdfKpiRow
          label="Córners Cortos"
          tag="JUGADAS FIJAS FORZADAS"
          valueA={teamA.penaltyCorners}
          valueB={teamB.penaltyCorners}
          palette={palette}
        />
        <PdfKpiRow
          label="Efectividad CC"
          tag={`A: ${teamA.penaltyCornerGoals}/${teamA.penaltyCorners} CONV. · B: ${teamB.penaltyCornerGoals}/${teamB.penaltyCorners} CONV.`}
          valueA={teamA.penaltyCornerEffectiveness}
          valueB={teamB.penaltyCornerEffectiveness}
          displayA={`${teamA.penaltyCornerEffectiveness}%`}
          displayB={`${teamB.penaltyCornerEffectiveness}%`}
          badge={{ label: 'CONVERSIÓN', color: '#22C55E', textColor: '#1A0B0D' }}
          palette={palette}
        />
        <PdfKpiRow
          label="Tarjetas"
          tag={`V/A/R · A: ${teamA.cardBreakdown.green}/${teamA.cardBreakdown.yellow}/${teamA.cardBreakdown.red} · B: ${teamB.cardBreakdown.green}/${teamB.cardBreakdown.yellow}/${teamB.cardBreakdown.red}`}
          valueA={teamA.cards}
          valueB={teamB.cards}
          badge={{ label: 'DISCIPLINA', color: '#EF4444', textColor: '#FFFFFF' }}
          palette={palette}
          isLast
        />
      </section>

      {/* Bottom 4-Column Executive Summary Strip */}
      <section
        className="grid shrink-0 grid-cols-4 border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="border-r px-[12px] py-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            EVENTOS ANALIZADOS
          </div>
          <div
            className="mt-[2px] text-[16px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {totalEvents}
          </div>
        </div>
        <div
          className="border-r px-[12px] py-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            CUARTO PICO
          </div>
          <div
            className="mt-[2px] text-[16px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            Q{peakQuarter}
          </div>
        </div>
        <div
          className="border-r px-[12px] py-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            DOMINIO ÁREA
          </div>
          <div
            className="mt-[2px] truncate text-[14px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {areaDomLabel}
          </div>
        </div>
        <div
          className="px-[12px] py-[8px]"
          style={{ backgroundColor: palette.greenTintBg }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            VENTAJA EN CC
          </div>
          <div
            className="mt-[2px] truncate text-[14px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {pcAdvLabel}
          </div>
        </div>
      </section>
    </PdfPageShell>
  );
}

function PdfRadialGauge({
  percentage,
  palette,
}: {
  percentage: number;
  palette: SlidePalette;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const size = 80;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-[80px] w-[80px] shrink-0 items-center justify-center">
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
          stroke={clamped > 0 ? '#22C55E' : palette.pitchLine}
          strokeOpacity={clamped > 0 ? 1 : 0.25}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-[19px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {clamped}%
        </span>
      </div>
    </div>
  );
}

function PdfPcBlocks({
  total,
  converted,
  palette,
}: {
  total: number;
  converted: number;
  palette: SlidePalette;
}) {
  const displaySlots = Math.min(total, 12);
  const overflow = total - displaySlots;

  if (total === 0) {
    return (
      <div
        className="border border-dashed px-[8px] py-[4px] text-center text-[9px] font-semibold tracking-[0.1em] tabular-nums-mono"
        style={{ borderColor: palette.borderMedium, color: palette.textMuted }}
      >
        SIN CÓRNERS CORTOS
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-[4px]">
      {Array.from({ length: displaySlots }).map((_, idx) => {
        const hit = idx < converted;
        return (
          <div
            key={idx}
            className="flex h-[16px] w-[16px] items-center justify-center border text-[8px] font-bold tabular-nums-mono"
            style={{
              backgroundColor: hit ? '#22C55E' : palette.pcMissedBg,
              borderColor: hit ? palette.borderStrong : palette.pcMissedBorder,
              color: hit ? '#1A0B0D' : palette.pcMissedText,
            }}
          >
            {hit ? 'G' : idx + 1}
          </div>
        );
      })}
      {overflow > 0 && (
        <span
          className="text-[9px] font-bold tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}

export function PdfReportPage2({
  metadata,
  stats,
  theme,
  totalPages = 2,
  appAccent,
}: PdfPageProps) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const { teamA, teamB, peakQuarter } = stats;

  const isEntries = metadata.quartersMetric === 'entries';
  const seriesA = isEntries ? teamA.entriesByQuarter : teamA.actionsByQuarter;
  const seriesB = isEntries ? teamB.entriesByQuarter : teamB.actionsByQuarter;
  const metricLabel = isEntries ? 'INGRESOS AL ÁREA' : 'ACCIONES OFENSIVAS';

  const rawMax = Math.max(...seriesA, ...seriesB, 4);
  const niceStep = rawMax <= 8 ? 2 : rawMax <= 16 ? 4 : rawMax <= 28 ? 5 : 10;
  const chartMax = Math.ceil(rawMax / niceStep) * niceStep;
  const tickCount = Math.round(chartMax / niceStep);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * niceStep);

  const chartW = 640;
  const chartH = 156;
  const padL = 34;
  const padR = 16;
  const padT = 20;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const groupW = plotW / 4;
  const barW = 36;
  const barGap = 10;
  const yPos = (val: number) => padT + plotH - (val / chartMax) * plotH;

  return (
    <PdfPageShell
      pageTag={`DESGLOSE TÁCTICO · PÁG 2/${totalPages}`}
      metadata={metadata}
      theme={theme}
      appAccent={appAccent}
    >
      {/* Title */}
      <div className="mb-[10px] shrink-0">
        <div className="text-[10px] font-bold tracking-[0.2em] text-[#22C55E] tabular-nums-mono">
          ÁREAS, JUGADA FIJA Y RITMO // MATRIZ Q1–Q4
        </div>
        <h1
          className="mt-[2px] text-[25px] font-extrabold uppercase leading-[1.05] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Desglose por Área y Cuartos
        </h1>
      </div>

      {/* Striking Circle Schematic + Flanking Panels */}
      <section
        className="mb-[10px] shrink-0 border-2 p-[12px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="grid grid-cols-[1fr_196px_1fr] items-center gap-[12px]">
          <div
            className="min-w-0 border-l-4 p-[10px]"
            style={{
              backgroundColor: palette.subCardBg,
              borderLeftColor: palette.teamABorder,
            }}
          >
            <div
              className="truncate text-[12.5px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </div>
            <div className="mt-[6px] grid grid-cols-2 gap-[8px]">
              <div>
                <div
                  className="text-[8px] font-bold tracking-[0.12em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS
                </div>
                <div
                  className="text-[24px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.circleEntries}
                </div>
              </div>
              <div>
                <div
                  className="text-[8px] font-bold tracking-[0.12em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS
                </div>
                <div
                  className="text-[24px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.shots}
                </div>
              </div>
            </div>
            <div
              className="mt-[6px] flex items-center justify-between border border-[#22C55E] px-[8px] py-[3px] text-[9.5px] font-bold tabular-nums-mono"
              style={{
                backgroundColor: palette.greenTintBg,
                color: palette.textPrimary,
              }}
            >
              <span>TIRO / ÁREA</span>
              <span>{teamA.shotPerEntryRate}%</span>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <svg width="190" height="146" viewBox="0 0 310 245" fill="none">
              <rect
                x="10"
                y="16"
                width="290"
                height="213"
                fill={palette.pitchBg}
                stroke={palette.pitchLine}
                strokeWidth="2"
              />
              <line
                x1="155"
                y1="16"
                x2="155"
                y2="229"
                stroke={palette.pitchLine}
                strokeOpacity="0.2"
                strokeDasharray="6 6"
              />
              <path
                d="M 48 16 A 107 107 0 0 0 262 16"
                stroke={palette.pitchLine}
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <path
                d="M 74 16 A 81 81 0 0 0 236 16 Z"
                fill={palette.teamAReadable}
                fillOpacity={theme === 'dark' ? '0.2' : '0.12'}
                stroke={palette.pitchLine}
                strokeWidth="2.5"
              />
              <path
                d="M 155 16 L 155 97 A 81 81 0 0 0 236 16 Z"
                fill={palette.teamBReadable}
                fillOpacity={theme === 'dark' ? '0.22' : '0.12'}
              />
              <rect x="130" y="6" width="50" height="10" fill={palette.pitchLine} />
              <circle cx="155" cy="54" r="4.5" fill={palette.pitchLine} />
              <path d="M 40 160 L 106 84" stroke={palette.teamABorder} strokeWidth="4" />
              <polygon points="110,79 97,83 106,92" fill={palette.teamABorder} />
              <path d="M 270 160 L 204 84" stroke={palette.teamBBorder} strokeWidth="4" />
              <polygon points="200,79 213,83 204,92" fill={palette.teamBBorder} />
              <text
                x="155"
                y="194"
                textAnchor="middle"
                fill={palette.pitchLine}
                fillOpacity="0.55"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                CÍRCULO DE TIRO · 14.63m
              </text>
            </svg>
          </div>

          <div
            className="min-w-0 border-r-4 p-[10px] text-right"
            style={{
              backgroundColor: palette.subCardBg,
              borderRightColor: palette.teamBBorder,
            }}
          >
            <div
              className="truncate text-[12.5px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </div>
            <div className="mt-[6px] grid grid-cols-2 gap-[8px]">
              <div>
                <div
                  className="text-[8px] font-bold tracking-[0.12em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS
                </div>
                <div
                  className="text-[24px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.circleEntries}
                </div>
              </div>
              <div>
                <div
                  className="text-[8px] font-bold tracking-[0.12em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS
                </div>
                <div
                  className="text-[24px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.shots}
                </div>
              </div>
            </div>
            <div
              className="mt-[6px] flex items-center justify-between border border-[#22C55E] px-[8px] py-[3px] text-[9.5px] font-bold tabular-nums-mono"
              style={{
                backgroundColor: palette.greenTintBg,
                color: palette.textPrimary,
              }}
            >
              <span>{teamB.shotPerEntryRate}%</span>
              <span>TIRO / ÁREA</span>
            </div>
          </div>
        </div>
      </section>

      {/* Penalty Corner Cards */}
      <section className="mb-[10px] grid shrink-0 grid-cols-2 gap-[12px]">
        {[
          {
            name: metadata.teamAName,
            color: palette.teamA,
            readable: palette.teamAReadable,
            border: palette.teamABorder,
            data: teamA,
          },
          {
            name: metadata.teamBName,
            color: palette.teamB,
            readable: palette.teamBReadable,
            border: palette.teamBBorder,
            data: teamB,
          },
        ].map((team, tIdx) => (
          <div
            key={`${team.name}-${tIdx}`}
            className="border-[1.5px] p-[12px]"
            style={{
              borderColor: palette.borderStrong,
              backgroundColor: palette.cardBg,
            }}
          >
            <div
              className="mb-[8px] flex items-center justify-between border-b pb-[5px]"
              style={{ borderColor: palette.borderLight }}
            >
              <div className="min-w-0 pr-[8px]">
                <div
                  className="text-[8.5px] font-bold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: team.readable }}
                >
                  CÓRNER CORTO
                </div>
                <div
                  className="truncate text-[13.5px] font-extrabold uppercase"
                  style={{ color: palette.textPrimary }}
                >
                  {team.name}
                </div>
              </div>
              <span
                className="h-[10px] w-[10px] shrink-0"
                style={{
                  backgroundColor: team.color,
                  boxShadow: `0 0 0 1.5px ${team.border}`,
                }}
              />
            </div>

            <div className="mb-[8px] flex items-center gap-[12px]">
              <PdfRadialGauge
                percentage={team.data.penaltyCornerEffectiveness}
                palette={palette}
              />
              <div>
                <div
                  className="text-[8.5px] font-bold tracking-[0.12em] tabular-nums-mono"
                  style={{ color: palette.textSecondary }}
                >
                  CONV. / TOTALES
                </div>
                <div className="mt-[2px] flex items-baseline gap-[4px] tabular-nums-mono">
                  <span className="text-[28px] font-bold leading-none text-[#22C55E]">
                    {team.data.penaltyCornerGoals}
                  </span>
                  <span
                    className="text-[20px] font-semibold leading-none"
                    style={{ color: palette.textMuted }}
                  >
                    /
                  </span>
                  <span
                    className="text-[28px] font-bold leading-none"
                    style={{ color: palette.textPrimary }}
                  >
                    {team.data.penaltyCorners}
                  </span>
                </div>
                <div
                  className="mt-[3px] text-[8.5px] font-semibold tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  {Math.max(
                    0,
                    team.data.penaltyCorners - team.data.penaltyCornerGoals
                  )}{' '}
                  NO CONVERTIDOS
                </div>
              </div>
            </div>

            <PdfPcBlocks
              total={team.data.penaltyCorners}
              converted={team.data.penaltyCornerGoals}
              palette={palette}
            />
          </div>
        ))}
      </section>

      {/* Compact Quarter Grouped Bar Chart */}
      <section
        className="mb-[10px] shrink-0 border-[1.5px] px-[14px] py-[10px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="mb-[4px] flex items-center justify-between">
          <span
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            RITMO POR CUARTOS · {metricLabel}
          </span>
          <span className="bg-[#22C55E] px-[8px] py-[2px] text-[9px] font-bold tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono">
            ▲ PICO: Q{peakQuarter}
          </span>
        </div>

        <svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
          {ticks.map((tick) => {
            const y = yPos(tick);
            const isZero = tick === 0;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={chartW - padR}
                  y2={y}
                  stroke={palette.pitchLine}
                  strokeOpacity={isZero ? 0.85 : 0.14}
                  strokeWidth={isZero ? 1.5 : 1}
                  strokeDasharray={isZero ? undefined : '4 4'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill={palette.textSecondary}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {QUARTER_LABELS.map((qLabel, idx) => {
            const cx = padL + groupW * idx + groupW / 2;
            const valA = seriesA[idx];
            const valB = seriesB[idx];
            const xA = cx - barGap / 2 - barW;
            const xB = cx + barGap / 2;
            const hA = Math.max(0, (valA / chartMax) * plotH);
            const hB = Math.max(0, (valB / chartMax) * plotH);
            const isPeak = idx + 1 === peakQuarter;

            return (
              <g key={qLabel}>
                {isPeak && (
                  <rect
                    x={padL + groupW * idx + 12}
                    y={padT - 8}
                    width={groupW - 24}
                    height={plotH + 8}
                    fill="#22C55E"
                    fillOpacity={theme === 'dark' ? '0.1' : '0.06'}
                    stroke="#22C55E"
                    strokeOpacity="0.5"
                    strokeDasharray="3 3"
                  />
                )}
                <rect
                  x={xA}
                  y={yPos(valA)}
                  width={barW}
                  height={hA}
                  fill={palette.teamA}
                  stroke={palette.barStroke}
                  strokeWidth="1"
                />
                <text
                  x={xA + barW / 2}
                  y={yPos(valA) - 5}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valA}
                </text>

                <rect
                  x={xB}
                  y={yPos(valB)}
                  width={barW}
                  height={hB}
                  fill={palette.teamB}
                  stroke={palette.barStroke}
                  strokeWidth="1"
                />
                <text
                  x={xB + barW / 2}
                  y={yPos(valB) - 5}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valB}
                </text>

                <text
                  x={cx}
                  y={padT + plotH + 15}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="12.5"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {qLabel}
                </text>
                <text
                  x={cx}
                  y={padT + plotH + 26}
                  textAnchor="middle"
                  fill={palette.textMuted}
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {QUARTER_RANGES[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Complete Quarter-by-Quarter Matrix Table */}
      <section
        className="shrink-0 border-[1.5px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-[14px] py-[5px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.subCardBg,
          }}
        >
          <span
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            MATRIZ COMPLETA POR CUARTO (A – B)
          </span>
          <span
            className="text-[9px] font-semibold tracking-[0.1em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            {metadata.teamAName} vs {metadata.teamBName}
          </span>
        </div>

        <table className="w-full border-collapse text-center text-[10.5px] tabular-nums-mono">
          <thead>
            <tr
              className="border-b text-[9px] font-bold tracking-[0.1em]"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              <th className="py-[5px] pl-[14px] text-left">MÉTRICA</th>
              {QUARTER_LABELS.map((q) => (
                <th key={q} className="w-[82px] py-[5px]">
                  {q}
                </th>
              ))}
              <th
                className="w-[90px] border-l py-[5px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.subCardBg,
                  color: palette.textPrimary,
                }}
              >
                TOTAL
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              {
                label: 'Ingresos al Área',
                vals: QUARTER_LABELS.map(
                  (_, i) =>
                    `${teamA.entriesByQuarter[i]} – ${teamB.entriesByQuarter[i]}`
                ),
                tot: `${teamA.circleEntries} – ${teamB.circleEntries}`,
              },
              {
                label: 'Tiros al Arco',
                vals: QUARTER_LABELS.map(
                  (_, i) =>
                    `${teamA.shotsByQuarter[i]} – ${teamB.shotsByQuarter[i]}`
                ),
                tot: `${teamA.shots} – ${teamB.shots}`,
              },
              {
                label: 'Córners Cortos',
                vals: QUARTER_LABELS.map(
                  (_, i) => `${teamA.pcByQuarter[i]} – ${teamB.pcByQuarter[i]}`
                ),
                tot: `${teamA.penaltyCorners} – ${teamB.penaltyCorners}`,
              },
              {
                label: 'Acciones Ofensivas',
                vals: QUARTER_LABELS.map(
                  (_, i) =>
                    `${teamA.actionsByQuarter[i]} – ${teamB.actionsByQuarter[i]}`
                ),
                tot: `${teamA.actionsByQuarter.reduce((a, b) => a + b, 0)} – ${teamB.actionsByQuarter.reduce((a, b) => a + b, 0)}`,
              },
              {
                label: 'Goles',
                vals: QUARTER_LABELS.map(
                  (_, i) =>
                    `${teamA.goalsByQuarter[i]} – ${teamB.goalsByQuarter[i]}`
                ),
                tot: `${teamA.goals} – ${teamB.goals}`,
              },
              {
                label: 'Diferencial (Área)',
                vals: QUARTER_LABELS.map((_, i) => {
                  const d =
                    teamA.entriesByQuarter[i] - teamB.entriesByQuarter[i];
                  return d === 0 ? '=' : d > 0 ? `A +${d}` : `B +${Math.abs(d)}`;
                }),
                tot: (() => {
                  const d = teamA.circleEntries - teamB.circleEntries;
                  return d === 0 ? '=' : d > 0 ? `A +${d}` : `B +${Math.abs(d)}`;
                })(),
              },
            ].map((row, rIdx, arr) => (
              <tr
                key={row.label}
                style={{
                  borderBottom:
                    rIdx < arr.length - 1
                      ? `1px solid ${palette.borderLight}`
                      : 'none',
                  color: palette.textPrimary,
                }}
              >
                <td className="py-[5px] pl-[14px] text-left font-sans text-[10.5px] font-bold">
                  {row.label}
                </td>
                {row.vals.map((v, i) => (
                  <td key={i} className="py-[5px] font-semibold">
                    {v}
                  </td>
                ))}
                <td
                  className="border-l py-[5px] font-bold"
                  style={{
                    borderColor: palette.borderLight,
                    backgroundColor: palette.subCardBg,
                  }}
                >
                  {row.tot}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PdfPageShell>
  );
}

function TacticalBarSection({
  title,
  subtitle,
  accent,
  total,
  items,
  palette,
  maxRows = 6,
  compact = false,
  highlightColorFn,
}: {
  title: string;
  subtitle: string;
  accent: string;
  total: number;
  items: { label: string; count: number; pct: number; goals: number }[];
  palette: SlidePalette;
  maxRows?: number;
  compact?: boolean;
  highlightColorFn?: (label: string) => string;
}) {
  const topItems = items.slice(0, maxRows);
  const maxCount = Math.max(...topItems.map((i) => i.count), 1);

  return (
    <section
      className={`shrink-0 border-[1.5px] ${compact ? 'p-[11px]' : 'p-[14px]'}`}
      style={{
        borderColor: palette.borderMedium,
        backgroundColor: palette.cardBg,
      }}
    >
      <div
        className={`${compact ? 'mb-[7px] pb-[5px]' : 'mb-[10px] pb-[7px]'} flex items-center justify-between border-b`}
        style={{ borderColor: palette.borderLight }}
      >
        <div className="flex items-center gap-[8px]">
          <span
            className="inline-block h-[10px] w-[10px]"
            style={{ backgroundColor: accent }}
          />
          <span
            className="text-[11.5px] font-extrabold uppercase tracking-[0.08em]"
            style={{ color: palette.textPrimary }}
          >
            {title}
          </span>
          <span
            className="text-[8.5px] font-medium tracking-[0.12em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            {subtitle}
          </span>
        </div>
        <span
          className="text-[10px] font-bold tracking-[0.12em] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          {total} REG.
        </span>
      </div>

      {topItems.length === 0 ? (
        <div
          className="border border-dashed px-[12px] py-[10px] text-center text-[9.5px] font-semibold tracking-[0.12em] tabular-nums-mono"
          style={{ borderColor: palette.borderMedium, color: palette.textMuted }}
        >
          SIN DATOS EN ESTA COLUMNA
        </div>
      ) : (
        <div className={compact ? 'space-y-[6px]' : 'space-y-[8px]'}>
          {topItems.map((item) => {
            const barColor = highlightColorFn
              ? highlightColorFn(item.label)
              : accent;
            const widthPct = Math.max(4, Math.round((item.count / maxCount) * 100));

            return (
              <div
                key={item.label}
                className="grid grid-cols-[150px_1fr_92px] items-center gap-[10px]"
              >
                <div className="flex min-w-0 items-center justify-between gap-[6px]">
                  <span
                    className="truncate text-[10.5px] font-bold"
                    style={{ color: palette.textPrimary }}
                  >
                    {item.label}
                  </span>
                </div>

                <div
                  className={`${compact ? 'h-[11px]' : 'h-[14px]'} w-full overflow-hidden`}
                  style={{ backgroundColor: palette.trackBg }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <div className="flex items-center justify-end gap-[6px] tabular-nums-mono">
                  <span
                    className="text-[10.5px] font-bold"
                    style={{ color: palette.textPrimary }}
                  >
                    {item.count}
                  </span>
                  <span
                    className="text-[9px] font-semibold"
                    style={{ color: palette.textSecondary }}
                  >
                    ({item.pct}%)
                  </span>
                  {item.goals > 0 && (
                    <span className="bg-[#22C55E] px-[4px] py-[1px] text-[8px] font-extrabold text-[#1A0B0D]">
                      {item.goals}G
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function PdfReportPage3({
  metadata,
  stats,
  theme,
  totalPages = 3,
  appAccent,
}: PdfPageProps) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const tb = stats.tacticalBreakdown;
  const own = stats.teamA;
  const hasPossession = own.recoveries > 0 || own.turnovers > 0;

  const outcomeColor = (label: string) => {
    const lower = label.toLowerCase();
    if (lower.includes('gol') || lower.includes('convertid')) return '#22C55E';
    if (lower.includes('bloque') || lower.includes('desviad')) return '#EF4444';
    return palette.accentReadable;
  };

  const topExec = tb.executions[0]?.label ?? '—';
  const topOutcome = tb.outcomes[0]?.label ?? '—';
  const topBlock = tb.blockTypes[0]?.label ?? '—';

  const recTotal = own.recoveries + own.turnovers;
  const recPct = recTotal > 0 ? Math.round((own.recoveries / recTotal) * 100) : 50;
  const turnPct = 100 - recPct;
  const balLabel =
    own.possessionBalance > 0
      ? `+${own.possessionBalance}`
      : `${own.possessionBalance}`;

  return (
    <PdfPageShell
      pageTag={
        hasPossession
          ? `POSESIÓN, EJECUCIÓN Y BLOQUEO · PÁG 3/${totalPages}`
          : `EJECUCIÓN Y BLOQUEO · PÁG 3/${totalPages}`
      }
      metadata={metadata}
      theme={theme}
      appAccent={appAccent}
    >
      {/* Title */}
      <div className="mb-[10px] shrink-0">
        <div
          className="text-[10px] font-bold tracking-[0.2em] tabular-nums-mono"
          style={{ color: palette.accentReadable }}
        >
          ANÁLISIS DE PLANILLA // DETALLE TÁCTICO
        </div>
        <h1
          className="mt-[2px] text-[24px] font-extrabold uppercase leading-[1.05] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          {hasPossession
            ? 'Posesión, Ejecución y Bloqueo'
            : 'Ejecución, Resultado y Bloqueo'}
        </h1>
      </div>

      {/* Own Team Possession Balance (Recoveries vs Turnovers) */}
      {hasPossession && (
        <section
          className="mb-[10px] shrink-0 border-2 p-[12px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div
            className="mb-[8px] flex items-center justify-between border-b pb-[5px]"
            style={{ borderColor: palette.borderLight }}
          >
            <span
              className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              BALANCE DE POSESIÓN · EQUIPO PROPIO ({metadata.teamAName})
            </span>
            <span
              className="px-[7px] py-[2px] text-[9px] font-bold tracking-[0.1em] tabular-nums-mono"
              style={{
                backgroundColor:
                  own.possessionBalance >= 0 ? '#22C55E' : '#EF4444',
                color: own.possessionBalance >= 0 ? '#1A0B0D' : '#FFFFFF',
              }}
            >
              BAL. {balLabel} ({own.recoveryRate}%)
            </span>
          </div>

          <div className="grid grid-cols-[1.15fr_1fr] items-center gap-[14px]">
            <div>
              <div className="mb-[6px] flex items-end justify-between tabular-nums-mono">
                <div>
                  <div
                    className="text-[8px] font-bold tracking-[0.14em]"
                    style={{ color: palette.textMuted }}
                  >
                    RECUPERACIONES
                  </div>
                  <div className="text-[28px] font-bold leading-none text-[#22C55E]">
                    {own.recoveries}
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className="text-[8px] font-bold tracking-[0.14em]"
                    style={{ color: palette.textMuted }}
                  >
                    PÉRDIDAS
                  </div>
                  <div className="text-[28px] font-bold leading-none text-[#EF4444]">
                    {own.turnovers}
                  </div>
                </div>
              </div>

              <div
                className="flex h-[10px] w-full overflow-hidden"
                style={{ backgroundColor: palette.trackBg }}
              >
                <div
                  className="h-full bg-[#22C55E]"
                  style={{ width: `${recPct}%` }}
                />
                <div
                  className="h-full w-[2px] shrink-0"
                  style={{ backgroundColor: palette.dividerBg }}
                />
                <div
                  className="h-full bg-[#EF4444]"
                  style={{ width: `${turnPct}%` }}
                />
              </div>
            </div>

            <table className="w-full border-collapse text-center text-[9.5px] tabular-nums-mono">
              <thead>
                <tr
                  className="border-b font-bold"
                  style={{
                    borderColor: palette.borderLight,
                    color: palette.textSecondary,
                  }}
                >
                  <th className="py-[3px] text-left">CUARTO</th>
                  <th className="py-[3px]">Q1</th>
                  <th className="py-[3px]">Q2</th>
                  <th className="py-[3px]">Q3</th>
                  <th className="py-[3px]">Q4</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  className="border-b font-bold"
                  style={{ borderColor: palette.borderLight }}
                >
                  <td className="py-[3px] text-left text-[#22C55E]">REC.</td>
                  {own.recoveriesByQuarter.map((v, i) => (
                    <td
                      key={i}
                      className="py-[3px]"
                      style={{ color: palette.textPrimary }}
                    >
                      {v}
                    </td>
                  ))}
                </tr>
                <tr
                  className="border-b font-bold"
                  style={{ borderColor: palette.borderLight }}
                >
                  <td className="py-[3px] text-left text-[#EF4444]">PÉR.</td>
                  {own.turnoversByQuarter.map((v, i) => (
                    <td
                      key={i}
                      className="py-[3px]"
                      style={{ color: palette.textPrimary }}
                    >
                      {v}
                    </td>
                  ))}
                </tr>
                <tr className="font-bold">
                  <td
                    className="py-[3px] text-left"
                    style={{ color: palette.textMuted }}
                  >
                    BAL.
                  </td>
                  {own.recoveriesByQuarter.map((rec, i) => {
                    const b = rec - own.turnoversByQuarter[i];
                    return (
                      <td
                        key={i}
                        className="py-[3px]"
                        style={{
                          color:
                            b > 0
                              ? '#22C55E'
                              : b < 0
                                ? '#EF4444'
                                : palette.textSecondary,
                        }}
                      >
                        {b > 0 ? `+${b}` : b}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 3 Breakdown Sections */}
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-[10px]">
        <TacticalBarSection
          title="Ejecución"
          subtitle="CÓMO SE EJECUTÓ LA ACCIÓN"
          accent={palette.accentReadable}
          total={tb.totalWithExecution}
          items={tb.executions}
          palette={palette}
          maxRows={hasPossession ? 4 : 6}
          compact={hasPossession}
        />

        <TacticalBarSection
          title="Resultado"
          subtitle="DESENLACE DE CADA EVENTO"
          accent="#22C55E"
          total={tb.totalWithOutcome}
          items={tb.outcomes}
          palette={palette}
          maxRows={hasPossession ? 4 : 6}
          compact={hasPossession}
          highlightColorFn={outcomeColor}
        />

        <TacticalBarSection
          title="Tipo de Bloqueo"
          subtitle="RESPUESTA DEFENSIVA RIVAL"
          accent="#EF4444"
          total={tb.totalWithBlockType}
          items={tb.blockTypes}
          palette={palette}
          maxRows={hasPossession ? 4 : 6}
          compact={hasPossession}
        />
      </div>

      {/* Bottom Summary Insight Strip */}
      <section
        className="mt-[10px] grid shrink-0 grid-cols-3 border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="min-w-0 border-r px-[12px] py-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            EJECUCIÓN PRINCIPAL
          </div>
          <div
            className="mt-[2px] truncate text-[13px] font-bold uppercase tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {topExec}
          </div>
        </div>
        <div
          className="min-w-0 border-r px-[12px] py-[8px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            RESULTADO FRECUENTE
          </div>
          <div
            className="mt-[2px] truncate text-[13px] font-bold uppercase tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {topOutcome}
          </div>
        </div>
        <div
          className="min-w-0 px-[12px] py-[8px]"
          style={{ backgroundColor: palette.teamBTotalBg }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            BLOQUEO FRECUENTE
          </div>
          <div
            className="mt-[2px] truncate text-[13px] font-bold uppercase tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {topBlock}
          </div>
        </div>
      </section>
    </PdfPageShell>
  );
}

export function PdfReportPageHeatmap({
  metadata,
  theme,
  totalPages = 3,
  pageNumber = 3,
  appAccent,
}: PdfPageProps) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const heatmap = metadata.heatmap;
  const hasData = hasHeatmapData(heatmap);
  const points = heatmap?.points ?? [];
  const zones = computeHeatmapZones(points, heatmap?.attackDirection ?? 'right');

  const catCounts = HEATMAP_CATEGORY_META.map((cat) => ({
    ...cat,
    count: points.filter((p) => (p.category ?? 'general') === cat.key).length,
  })).filter((c) => c.count > 0);

  return (
    <PdfPageShell
      pageTag={`MAPA DE CALOR · PÁG ${pageNumber}/${totalPages}`}
      metadata={metadata}
      theme={theme}
      appAccent={appAccent}
    >
      {/* Title */}
      <div className="mb-[12px] shrink-0">
        <div
          className="text-[10px] font-bold tracking-[0.2em] tabular-nums-mono"
          style={{ color: palette.accentReadable }}
        >
          DISTRIBUCIÓN ESPACIAL // ZONAS DE ACCIÓN
        </div>
        <h1
          className="mt-[2px] text-[25px] font-extrabold uppercase leading-[1.05] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          {heatmap?.title || 'Mapa de Calor del Partido'}
        </h1>
      </div>

      {/* Main Pitch Heatmap Card */}
      <section
        className="mb-[14px] shrink-0 border-2 p-[16px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        {hasData ? (
          <PitchHeatmap
            heatmap={heatmap}
            theme={theme}
            teamAName={metadata.teamAName}
            teamBName={metadata.teamBName}
            teamAColor={metadata.teamAColor}
            teamBColor={metadata.teamBColor}
            appAccent={appAccent}
            showZones
          />
        ) : (
          <div
            className="border border-dashed py-[48px] text-center text-[12px] font-bold uppercase tracking-[0.12em] tabular-nums-mono"
            style={{
              borderColor: palette.borderMedium,
              color: palette.textMuted,
            }}
          >
            Sin datos de mapa de calor cargados
          </div>
        )}
      </section>

      {/* Breakdown by Event Category (when coordinate points exist) */}
      {points.length > 0 && (
        <section
          className="mb-[14px] shrink-0 border-[1.5px] p-[14px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.cardBg,
          }}
        >
          <div
            className="mb-[10px] flex items-center justify-between border-b pb-[6px]"
            style={{ borderColor: palette.borderLight }}
          >
            <span
              className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              DESGLOSE DE PUNTOS POR TIPO DE EVENTO
            </span>
            <span
              className="text-[10px] font-bold tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              {points.length} REG.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-[10px]">
            {catCounts.map((c) => (
              <div
                key={c.key}
                className="flex items-center justify-between border px-[10px] py-[8px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.subCardBg,
                }}
              >
                <span className="flex items-center gap-[6px] text-[10.5px] font-bold uppercase">
                  <span
                    className="inline-block h-[9px] w-[9px] rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  {c.label}
                </span>
                <span
                  className="text-[13px] font-bold tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {c.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Analyst Spatial Summary */}
      <section
        className="mt-auto grid shrink-0 grid-cols-3 border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="border-r px-[12px] py-[10px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            TERCIO DEFENSIVO
          </div>
          <div
            className="mt-[2px] text-[16px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {points.length > 0 ? `${zones.defensivePct}%` : '—'}
          </div>
        </div>
        <div
          className="border-r px-[12px] py-[10px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            MEDIOCAMPO
          </div>
          <div
            className="mt-[2px] text-[16px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {points.length > 0 ? `${zones.midfieldPct}%` : '—'}
          </div>
        </div>
        <div
          className="px-[12px] py-[10px]"
          style={{ backgroundColor: palette.teamATotalBg }}
        >
          <div
            className="text-[8px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            TERCIO OFENSIVO
          </div>
          <div
            className="mt-[2px] text-[16px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {points.length > 0 ? `${zones.attackingPct}%` : '—'}
          </div>
        </div>
      </section>
    </PdfPageShell>
  );
}
