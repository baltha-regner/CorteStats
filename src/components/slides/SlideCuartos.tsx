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

  const metricLabel = isEntriesMode ? 'INGRESOS AL ÁREA' : 'ACCIONES';

  const rawMax = Math.max(...seriesA, ...seriesB, 4);
  const niceStep = rawMax <= 8 ? 2 : rawMax <= 16 ? 4 : rawMax <= 28 ? 5 : 10;
  const chartMax = Math.ceil(rawMax / niceStep) * niceStep;

  // Big mobile-friendly SVG bar chart
  const chartWidth = 860;
  const chartHeight = 460;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 52;
  const padBottom = 64;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const tickCount = Math.round(chartMax / niceStep);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * niceStep);

  const groupW = plotW / 4;
  const barW = 62;
  const barGap = 16;

  const yPos = (val: number) => padTop + plotH - (val / chartMax) * plotH;

  return (
    <SlideFrame
      slideCode="03/03 · CUARTOS"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Clean Mobile Title + Metric Pill */}
      <div className="mb-[18px] flex items-end justify-between gap-[16px]">
        <h1
          className="text-[48px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Ritmo por Cuartos
        </h1>
        <span
          className="mb-[4px] shrink-0 border-[1.5px] px-[14px] py-[6px] text-[13px] font-bold tracking-[0.12em] tabular-nums-mono"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
            color: palette.textPrimary,
          }}
        >
          {metricLabel}
        </span>
      </div>

      {/* Compact Legend + Peak Badge */}
      <div
        className="mb-[20px] flex items-center justify-between border-[1.5px] px-[22px] py-[14px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="flex min-w-0 items-center gap-[26px]">
          <div className="flex min-w-0 items-center gap-[10px]">
            <span
              className="inline-block h-[16px] w-[16px] shrink-0 border bg-[#38BDF8]"
              style={{ borderColor: palette.barStroke }}
            />
            <span
              className="truncate text-[18px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-[10px]">
            <span
              className="inline-block h-[16px] w-[16px] shrink-0 border bg-[#EF4444]"
              style={{ borderColor: palette.barStroke }}
            />
            <span
              className="truncate text-[18px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </span>
          </div>
        </div>

        <div
          className="ml-[12px] shrink-0 border-[1.5px] bg-[#22C55E] px-[14px] py-[6px] text-[14px] font-bold tracking-[0.12em] text-[#0A192F] tabular-nums-mono"
          style={{ borderColor: palette.barStroke }}
        >
          ▲ PICO: Q{peakQuarter}
        </div>
      </div>

      {/* Large Mobile-Friendly Grouped Bar Chart */}
      <section
        className="mb-[22px] border-2 px-[22px] py-[24px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <svg
          width="100%"
          height={chartHeight}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="overflow-visible"
          aria-label={`Gráfico comparativo de ${metricLabel} por cuartos`}
        >
          {/* Minimal horizontal gridlines */}
          {ticks.map((tick) => {
            const y = yPos(tick);
            const isZero = tick === 0;
            return (
              <line
                key={tick}
                x1={padLeft}
                y1={y}
                x2={chartWidth - padRight}
                y2={y}
                stroke={palette.pitchLine}
                strokeOpacity={isZero ? 0.85 : 0.14}
                strokeWidth={isZero ? 2.5 : 1}
                strokeDasharray={isZero ? undefined : '6 6'}
              />
            );
          })}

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
                {isPeak && (
                  <rect
                    x={padLeft + groupW * idx + 12}
                    y={padTop - 26}
                    width={groupW - 24}
                    height={plotH + 26}
                    fill="#22C55E"
                    fillOpacity={theme === 'dark' ? '0.1' : '0.06'}
                    stroke="#22C55E"
                    strokeOpacity={theme === 'dark' ? '0.6' : '0.45'}
                    strokeWidth="2"
                    strokeDasharray="5 5"
                  />
                )}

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
                  y={yPos(valA) - 12}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="24"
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
                  fill="#EF4444"
                  stroke={palette.barStroke}
                  strokeWidth="1.5"
                />
                <text
                  x={xB + barW / 2}
                  y={yPos(valB) - 12}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="24"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valB}
                </text>

                <text
                  x={cx}
                  y={padTop + plotH + 42}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="24"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {qLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Simple 4-Quarter Delta Strip */}
      <section className="grid grid-cols-4 gap-[16px]">
        {QUARTER_LABELS.map((qLabel, idx) => {
          const diff = seriesA[idx] - seriesB[idx];
          const isPeak = idx + 1 === peakQuarter;
          const badge =
            diff === 0
              ? { text: '=', bg: palette.parityBg, color: palette.parityText }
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
              className="flex flex-col items-center justify-center gap-[12px] py-[22px] px-[14px]"
              style={{
                backgroundColor: palette.cardBg,
                borderStyle: 'solid',
                borderColor: isPeak ? '#22C55E' : palette.borderStrong,
                borderWidth: isPeak ? '2.5px' : '1.5px',
              }}
            >
              <span
                className="text-[28px] font-extrabold leading-none tabular-nums-mono"
                style={{ color: palette.textPrimary }}
              >
                {qLabel}
              </span>
              <span
                className="w-full py-[8px] text-center text-[19px] font-bold tracking-[0.06em] tabular-nums-mono"
                style={{
                  backgroundColor: badge.bg,
                  color: badge.color,
                }}
              >
                {badge.text}
              </span>
            </div>
          );
        })}
      </section>
    </SlideFrame>
  );
}
