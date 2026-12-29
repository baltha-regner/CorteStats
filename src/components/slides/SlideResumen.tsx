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
  tag: string;
  valueA: number;
  valueB: number;
  displayA?: string;
  displayB?: string;
  accentBadge?: { label: string; color: string; textColor: string };
  palette: SlidePalette;
  isLast?: boolean;
}

function KpiRow({
  label,
  tag,
  valueA,
  valueB,
  displayA,
  displayB,
  accentBadge,
  palette,
  isLast,
}: KpiRowProps) {
  const total = valueA + valueB;
  const pctA = total > 0 ? Math.max(8, Math.min(92, (valueA / total) * 100)) : 50;
  const pctB = total > 0 ? 100 - pctA : 50;

  return (
    <div
      className="py-[11px]"
      style={{
        borderBottom: isLast ? 'none' : `1px solid ${palette.borderLight}`,
      }}
    >
      <div className="mb-[8px] grid grid-cols-[110px_1fr_110px] items-baseline gap-[14px]">
        <div
          className="text-left text-[30px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {displayA ?? valueA}
        </div>
        <div className="flex flex-col items-center gap-[3px] text-center">
          <div className="flex items-center gap-[8px]">
            <span
              className="text-[17px] font-bold uppercase tracking-[0.06em]"
              style={{ color: palette.textPrimary }}
            >
              {label}
            </span>
            {accentBadge && (
              <span
                className="px-[7px] py-[2px] text-[10px] font-bold tracking-[0.1em] tabular-nums-mono"
                style={{
                  backgroundColor: accentBadge.color,
                  color: accentBadge.textColor,
                }}
              >
                {accentBadge.label}
              </span>
            )}
          </div>
          <span
            className="text-[10px] font-medium tracking-[0.15em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            {tag}
          </span>
        </div>
        <div
          className="text-right text-[30px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {displayB ?? valueB}
        </div>
      </div>

      {/* Split comparative bar */}
      <div
        className="flex h-[9px] w-full overflow-hidden"
        style={{ backgroundColor: palette.trackBg }}
      >
        <div
          className="h-full bg-[#38BDF8]"
          style={{ width: `${total > 0 ? pctA : 50}%` }}
        />
        <div
          className="h-full w-[3px] shrink-0"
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

export function SlideResumen({
  metadata,
  stats,
  theme,
  format,
}: SlideResumenProps) {
  const palette = getSlidePalette(theme);
  const isStory = format === 'ig-story';
  const { teamA, teamB } = stats;
  const displayScoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : teamA.goals;
  const displayScoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : teamB.goals;

  const formatGoalMinutes = (mins: number[]) =>
    mins.length > 0 ? mins.map((m) => `${m}'`).join(' · ') : 'SIN GOLES';

  return (
    <SlideFrame
      slideCode="PLACA 01/03 · RESUMEN"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Title Block */}
      <div className="mb-[14px]">
        <div className="mb-[4px] text-[12px] font-semibold tracking-[0.2em] text-[#38BDF8] tabular-nums-mono">
          ANÁLISIS POST-PARTIDO // REPORTE TÉCNICO
        </div>
        <h1
          className="text-[44px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Resumen del Partido
        </h1>
      </div>

      {/* Main Scoreboard Card */}
      <section
        className="mb-[16px] border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="grid grid-cols-[1fr_132px_1fr] items-stretch">
          {/* Team A */}
          <div className="relative flex min-w-0 flex-col items-center justify-between px-[20px] py-[20px]">
            <div className="absolute left-0 right-0 top-0 h-[7px] bg-[#38BDF8]" />
            <div className="mb-[8px] flex items-center gap-[8px]">
              <span className="h-[8px] w-[8px] bg-[#38BDF8]" />
              <span
                className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                LOCAL · EQUIPO A
              </span>
            </div>
            <h2
              className="mb-[10px] line-clamp-2 text-center text-[26px] font-extrabold uppercase leading-[1.08] tracking-[-0.01em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </h2>
            <div
              className="text-[82px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreA}
            </div>
            <div
              className="mt-[10px] border-t pt-[8px] text-center text-[12px] font-semibold tracking-[0.1em] tabular-nums-mono"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              {formatGoalMinutes(teamA.goalMinutes)}
            </div>
          </div>

          {/* Center Final Divider */}
          <div
            className="flex flex-col items-center justify-center border-x-[1.5px] px-[8px] py-[16px]"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.subCardBg,
            }}
          >
            <div
              className="border-[1.5px] px-[10px] py-[5px] text-center text-[11px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{
                borderColor: palette.borderStrong,
                backgroundColor: palette.badgeBg,
                color: palette.textPrimary,
              }}
            >
              FINAL
            </div>
            <div
              className="my-[12px] h-[2px] w-[28px]"
              style={{ backgroundColor: palette.borderMedium }}
            />
            <div
              className="text-center text-[13px] font-bold tracking-[0.12em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              4×15&apos;
            </div>
            <div
              className="mt-[6px] text-center text-[11px] font-medium tracking-[0.12em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              VS
            </div>
          </div>

          {/* Team B */}
          <div className="relative flex min-w-0 flex-col items-center justify-between px-[20px] py-[20px]">
            <div className="absolute left-0 right-0 top-0 h-[7px] bg-[#EF4444]" />
            <div className="mb-[8px] flex items-center gap-[8px]">
              <span
                className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                VISITANTE · EQUIPO B
              </span>
              <span className="h-[8px] w-[8px] bg-[#EF4444]" />
            </div>
            <h2
              className="mb-[10px] line-clamp-2 text-center text-[26px] font-extrabold uppercase leading-[1.08] tracking-[-0.01em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </h2>
            <div
              className="text-[82px] font-bold leading-none tabular-nums-mono"
              style={{ color: palette.textPrimary }}
            >
              {displayScoreB}
            </div>
            <div
              className="mt-[10px] border-t pt-[8px] text-center text-[12px] font-semibold tracking-[0.1em] tabular-nums-mono"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              {formatGoalMinutes(teamB.goalMinutes)}
            </div>
          </div>
        </div>
      </section>

      {/* Goals by Quarter Table */}
      <section
        className="mb-[16px] border-[1.5px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-[22px] py-[8px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.subCardBg,
          }}
        >
          <span
            className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            GOLES POR CUARTO
          </span>
          <span
            className="text-[11px] font-medium tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            PARCIALES 15 MIN
          </span>
        </div>

        <table className="w-full border-collapse text-center tabular-nums-mono">
          <thead>
            <tr
              className="border-b text-[12px] font-bold tracking-[0.12em]"
              style={{
                borderColor: palette.borderLight,
                color: palette.textSecondary,
              }}
            >
              <th className="py-[9px] pl-[22px] text-left">EQUIPO</th>
              <th className="w-[96px] py-[9px]">Q1</th>
              <th className="w-[96px] py-[9px]">Q2</th>
              <th className="w-[96px] py-[9px]">Q3</th>
              <th className="w-[96px] py-[9px]">Q4</th>
              <th
                className="w-[104px] border-l py-[9px]"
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
              className="border-b text-[22px] font-bold"
              style={{
                borderColor: palette.borderLight,
                color: palette.textPrimary,
              }}
            >
              <td className="truncate py-[10px] pl-[22px] text-left font-sans text-[18px] font-bold uppercase tracking-[0.02em]">
                <span className="mr-[10px] inline-block h-[13px] w-[4px] bg-[#38BDF8] align-middle" />
                {metadata.teamAName}
              </td>
              {teamA.goalsByQuarter.map((g, i) => (
                <td key={i} className="py-[10px]">
                  {g}
                </td>
              ))}
              <td
                className="border-l py-[10px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.teamATotalBg,
                  color: palette.textPrimary,
                }}
              >
                {teamA.goals}
              </td>
            </tr>
            <tr
              className="text-[22px] font-bold"
              style={{ color: palette.textPrimary }}
            >
              <td className="truncate py-[10px] pl-[22px] text-left font-sans text-[18px] font-bold uppercase tracking-[0.02em]">
                <span className="mr-[10px] inline-block h-[13px] w-[4px] bg-[#EF4444] align-middle" />
                {metadata.teamBName}
              </td>
              {teamB.goalsByQuarter.map((g, i) => (
                <td key={i} className="py-[10px]">
                  {g}
                </td>
              ))}
              <td
                className="border-l py-[10px]"
                style={{
                  borderColor: palette.borderLight,
                  backgroundColor: palette.teamBTotalBg,
                  color: palette.textPrimary,
                }}
              >
                {teamB.goals}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Comparative KPI Table */}
      <section
        className={`flex flex-col border-[1.5px] px-[24px] py-[14px] ${
          isStory ? 'justify-between py-[20px]' : 'flex-1 justify-evenly'
        }`}
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="mb-[4px] flex items-center justify-between border-b-[1.5px] pb-[10px]"
          style={{ borderColor: palette.borderStrong }}
        >
          <span
            className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            COMPARATIVA DE KPIs CLAVE
          </span>
          <div
            className="flex items-center gap-[18px] text-[12px] font-bold tracking-[0.1em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            <span className="flex items-center gap-[6px]">
              <span className="h-[10px] w-[10px] bg-[#38BDF8]" />A
            </span>
            <span className="flex items-center gap-[6px]">
              <span className="h-[10px] w-[10px] bg-[#EF4444]" />B
            </span>
          </div>
        </div>

        <KpiRow
          label="Ingresos al Área"
          tag="PENETRACIONES AL CÍRCULO"
          valueA={teamA.circleEntries}
          valueB={teamB.circleEntries}
          palette={palette}
        />
        <KpiRow
          label="Tiros al Arco"
          tag="REMATE EN ZONA DE DEFINICIÓN"
          valueA={teamA.shots}
          valueB={teamB.shots}
          palette={palette}
        />
        <KpiRow
          label="Córners Cortos"
          tag="JUGADAS FIJAS FORZADAS"
          valueA={teamA.penaltyCorners}
          valueB={teamB.penaltyCorners}
          palette={palette}
        />
        <KpiRow
          label="Efectividad CC"
          tag={`A: ${teamA.penaltyCornerGoals}/${teamA.penaltyCorners} · B: ${teamB.penaltyCornerGoals}/${teamB.penaltyCorners}`}
          valueA={teamA.penaltyCornerEffectiveness}
          valueB={teamB.penaltyCornerEffectiveness}
          displayA={`${teamA.penaltyCornerEffectiveness}%`}
          displayB={`${teamB.penaltyCornerEffectiveness}%`}
          accentBadge={{
            label: 'CONVERSIÓN',
            color: '#22C55E',
            textColor: '#0A192F',
          }}
          palette={palette}
        />
        <KpiRow
          label="Tarjetas"
          tag={`V/A/R · A: ${teamA.cardBreakdown.green}/${teamA.cardBreakdown.yellow}/${teamA.cardBreakdown.red} · B: ${teamB.cardBreakdown.green}/${teamB.cardBreakdown.yellow}/${teamB.cardBreakdown.red}`}
          valueA={teamA.cards}
          valueB={teamB.cards}
          accentBadge={{
            label: 'DISCIPLINA',
            color: '#EF4444',
            textColor: '#FFFFFF',
          }}
          palette={palette}
          isLast
        />
      </section>
    </SlideFrame>
  );
}
