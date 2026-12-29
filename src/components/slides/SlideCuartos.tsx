import type {
  ExportFormat,
  MatchMetadata,
  MatchStats,
  ThemeMode,
} from '../../types';
import { SlideFrame } from './SlideFrame';
import { getSlidePalette } from './slideTheme';

interface SlideCuartosProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
}

const QUARTER_LABELS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
const QUARTER_RANGES = ["00'-15'", "15'-30'", "30'-45'", "45'-60'"] as const;

export function SlideCuartos({
  metadata,
  stats,
  theme,
  format,
}: SlideCuartosProps) {
  const palette = getSlidePalette(theme);
  const { teamA, teamB, peakQuarter } = stats;
  const isEntriesMode = metadata.quartersMetric === 'entries';

  const seriesA = isEntriesMode
    ? teamA.entriesByQuarter
    : teamA.actionsByQuarter;
  const seriesB = isEntriesMode
    ? teamB.entriesByQuarter
    : teamB.actionsByQuarter;

  const metricLabel = isEntriesMode
    ? 'INGRESOS AL ÁREA'
    : 'ACCIONES OFENSIVAS';

  const rawMax = Math.max(...seriesA, ...seriesB, 4);
  const niceStep = rawMax <= 8 ? 2 : rawMax <= 16 ? 4 : rawMax <= 28 ? 5 : 10;
  const chartMax = Math.ceil(rawMax / niceStep) * niceStep;

  // SVG Chart dimensions
  const chartWidth = 860;
  const chartHeight = 360;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 36;
  const padBottom = 60;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const tickCount = Math.round(chartMax / niceStep);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * niceStep);

  const groupW = plotW / 4;
  const barW = 54;
  const barGap = 14;

  const yPos = (val: number) => padTop + plotH - (val / chartMax) * plotH;

  return (
    <SlideFrame
      slideCode="PLACA 03/03 · RITMO Q1–Q4"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Header Title */}
      <div className="mb-[14px]">
        <div className="mb-[4px] text-[12px] font-semibold tracking-[0.2em] text-[#38BDF8] tabular-nums-mono">
          INTENSIDAD Y MOMENTUM // EVOLUCIÓN TEMPORAL
        </div>
        <h1
          className="text-[44px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Ritmo por Cuartos
        </h1>
        <p
          className="mt-[6px] text-[14px] font-semibold tracking-[0.1em] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          {metricLabel} · COMPARATIVA Q1, Q2, Q3 Y Q4
        </p>
      </div>

      {/* Legend + Peak Quarter Pill */}
      <div
        className="mb-[14px] flex items-center justify-between border-[1.5px] px-[20px] py-[11px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="flex min-w-0 items-center gap-[22px]">
          <div className="flex min-w-0 items-center gap-[9px]">
            <span
              className="inline-block h-[13px] w-[13px] shrink-0 border bg-[#38BDF8]"
              style={{ borderColor: palette.barStroke }}
            />
            <span
              className="truncate text-[15px] font-bold uppercase tracking-[0.04em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-[9px]">
            <span
              className="inline-block h-[13px] w-[13px] shrink-0 border bg-[#EF4444]"
              style={{ borderColor: palette.barStroke }}
            />
            <span
              className="truncate text-[15px] font-bold uppercase tracking-[0.04em]"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </span>
          </div>
        </div>

        <div
          className="ml-[12px] flex shrink-0 items-center gap-[8px] border-[1.5px] bg-[#22C55E] px-[12px] py-[5px] text-[12px] font-bold tracking-[0.12em] text-[#0A192F] tabular-nums-mono"
          style={{ borderColor: palette.barStroke }}
        >
          <span>▲</span>
          <span>PICO DE RITMO: Q{peakQuarter}</span>
        </div>
      </div>

      {/* Main Grouped Bar Chart (Architectural SVG) */}
      <section
        className="mb-[16px] border-2 px-[20px] py-[16px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="mb-[8px] flex items-center justify-between">
          <span
            className="text-[11px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            GRÁFICO DE BARRAS · {metricLabel}
          </span>
          <span
            className="text-[11px] font-semibold tracking-[0.12em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            ESCALA 0 – {chartMax}
          </span>
        </div>

        <svg
          width="100%"
          height={chartHeight}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="overflow-visible"
          aria-label={`Gráfico comparativo de ${metricLabel} por cuartos`}
        >
          {/* Horizontal blueprint gridlines & Y-axis labels */}
          {ticks.map((tick) => {
            const y = yPos(tick);
            const isZero = tick === 0;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke={palette.pitchLine}
                  strokeOpacity={isZero ? 0.85 : 0.16}
                  strokeWidth={isZero ? 2 : 1}
                  strokeDasharray={isZero ? undefined : '5 5'}
                />
                <text
                  x={padLeft - 14}
                  y={y + 5}
                  textAnchor="end"
                  fill={palette.textSecondary}
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Quarter Column Highlights + Paired Bars */}
          {QUARTER_LABELS.map((qLabel, idx) => {
            const cx = padLeft + groupW * idx + groupW / 2;
            const valA = seriesA[idx];
            const valB = seriesB[idx];
            const xA = cx - barGap / 2 - barW;
            const xB = cx + barGap / 2;
            const hA = Math.max(0, (valA / chartMax) * plotH);
            const hB = Math.max(0, (valB / chartMax) * plotH);
            const isPeak = idx + 1 === peakQuarter;

            return (
              <g key={qLabel}>
                {/* Subtle peak quarter column frame */}
                {isPeak && (
                  <rect
                    x={padLeft + groupW * idx + 12}
                    y={padTop - 16}
                    width={groupW - 24}
                    height={plotH + 16}
                    fill="#22C55E"
                    fillOpacity={theme === 'dark' ? '0.1' : '0.06'}
                    stroke="#22C55E"
                    strokeOpacity={theme === 'dark' ? '0.6' : '0.45'}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                )}

                {/* Team A Bar */}
                <rect
                  x={xA}
                  y={yPos(valA)}
                  width={barW}
                  height={hA}
                  fill="#38BDF8"
                  stroke={palette.barStroke}
                  strokeWidth="1.5"
                />
                <text
                  x={xA + barW / 2}
                  y={yPos(valA) - 10}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="18"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valA}
                </text>

                {/* Team B Bar */}
                <rect
                  x={xB}
                  y={yPos(valB)}
                  width={barW}
                  height={hB}
                  fill="#EF4444"
                  stroke={palette.barStroke}
                  strokeWidth="1.5"
                />
                <text
                  x={xB + barW / 2}
                  y={yPos(valB) - 10}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="18"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valB}
                </text>

                {/* Quarter X-axis Label */}
                <text
                  x={cx}
                  y={padTop + plotH + 28}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="20"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {qLabel}
                </text>
                <text
                  x={cx}
                  y={padTop + plotH + 47}
                  textAnchor="middle"
                  fill={palette.textSecondary}
                  fontSize="12"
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

      {/* 4 Quarter Breakdown Cards */}
      <section className="grid grid-cols-4 gap-[14px]">
        {QUARTER_LABELS.map((qLabel, idx) => {
          const vA = seriesA[idx];
          const vB = seriesB[idx];
          const diff = vA - vB;
          const isPeak = idx + 1 === peakQuarter;

          const deltaBadge =
            diff === 0
              ? {
                  text: '= PARIDAD',
                  bg: palette.parityBg,
                  color: palette.parityText,
                }
              : diff > 0
                ? { text: `A +${diff}`, bg: '#38BDF8', color: '#0A192F' }
                : {
                    text: `B +${Math.abs(diff)}`,
                    bg: '#EF4444',
                    color: '#FFFFFF',
                  };

          return (
            <div
              key={qLabel}
              className="flex flex-col justify-between p-[16px]"
              style={{
                backgroundColor: palette.cardBg,
                borderStyle: 'solid',
                borderColor: isPeak ? '#22C55E' : palette.borderStrong,
                borderWidth: isPeak ? '2px' : '1.5px',
              }}
            >
              <div>
                <div
                  className="mb-[10px] flex items-center justify-between border-b pb-[7px]"
                  style={{ borderColor: palette.borderLight }}
                >
                  <span
                    className="text-[20px] font-extrabold tabular-nums-mono"
                    style={{ color: palette.textPrimary }}
                  >
                    {qLabel}
                  </span>
                  <span
                    className="text-[11px] font-semibold tabular-nums-mono"
                    style={{ color: palette.textSecondary }}
                  >
                    {QUARTER_RANGES[idx]}
                  </span>
                </div>

                {/* Primary Delta */}
                <div
                  className="mb-[11px] px-[8px] py-[4px] text-center text-[11px] font-bold tracking-[0.1em] tabular-nums-mono"
                  style={{
                    backgroundColor: deltaBadge.bg,
                    color: deltaBadge.color,
                  }}
                >
                  {deltaBadge.text}
                </div>

                {/* Mini Stat Matrix */}
                <div className="space-y-[7px] text-[13px] tabular-nums-mono">
                  <div className="flex items-center justify-between">
                    <span
                      className="font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      ÁREA
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: palette.textPrimary }}
                    >
                      {teamA.entriesByQuarter[idx]} -{' '}
                      {teamB.entriesByQuarter[idx]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      ACC.
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: palette.textPrimary }}
                    >
                      {teamA.actionsByQuarter[idx]} -{' '}
                      {teamB.actionsByQuarter[idx]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      TIROS
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: palette.textPrimary }}
                    >
                      {teamA.shotsByQuarter[idx]} - {teamB.shotsByQuarter[idx]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      CC
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: palette.textPrimary }}
                    >
                      {teamA.pcByQuarter[idx]} - {teamB.pcByQuarter[idx]}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="mt-[12px] flex items-center justify-between border-t pt-[8px] text-[11px] font-bold tracking-[0.1em] tabular-nums-mono"
                style={{ borderColor: palette.borderLight }}
              >
                <span style={{ color: palette.textSecondary }}>GOLES</span>
                <span style={{ color: palette.textPrimary }}>
                  {teamA.goalsByQuarter[idx]} — {teamB.goalsByQuarter[idx]}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Bottom Total Actions Summary Bar */}
      <section
        className="mt-[16px] flex items-center justify-between border-[1.5px] px-[20px] py-[13px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="flex items-center gap-[12px]">
          <span
            className="inline-block h-[10px] w-[10px]"
            style={{ backgroundColor: palette.textPrimary }}
          />
          <span
            className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            VOLUMEN TOTAL DE ACCIONES OFENSIVAS
          </span>
        </div>
        <div className="flex items-center gap-[22px] text-[21px] font-bold tabular-nums-mono">
          <span style={{ color: palette.textPrimary }}>
            <span className="mr-[8px] inline-block h-[12px] w-[12px] bg-[#38BDF8]" />
            {teamA.actionsByQuarter.reduce((a, b) => a + b, 0)}
          </span>
          <span style={{ color: palette.textMuted }}>/</span>
          <span style={{ color: palette.textPrimary }}>
            {teamB.actionsByQuarter.reduce((a, b) => a + b, 0)}
            <span className="ml-[8px] inline-block h-[12px] w-[12px] bg-[#EF4444]" />
          </span>
        </div>
      </section>
    </SlideFrame>
  );
}
