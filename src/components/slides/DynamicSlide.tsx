import type {
  ChartSeriesKey,
  ExportFormat,
  KpiItemKey,
  MatchMetadata,
  MatchStats,
  SlideBlockConfig,
  SlideLayoutConfig,
  TacticalFieldKey,
  ThemeMode,
} from '../../types';
import { hasHeatmapData } from '../../utils/heatmap';
import { estimateSlideUsagePct } from '../../utils/slideDefaults';
import { PitchHeatmap } from '../PitchHeatmap';
import { SlideFrame } from './SlideFrame';
import { getSlidePalette, type SlidePalette } from './slideTheme';

interface DynamicSlideProps {
  layout: SlideLayoutConfig;
  slideIndex: number;
  totalSlides: number;
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
  appAccent?: string;
}

const QUARTER_LABELS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

function ScoreboardBlock({
  metadata,
  stats,
  palette,
  compact,
}: {
  metadata: MatchMetadata;
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  const displayScoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : stats.teamA.goals;
  const displayScoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : stats.teamB.goals;

  return (
    <section
      className="shrink-0 border-2"
      style={{
        borderColor: palette.borderStrong,
        backgroundColor: palette.cardBg,
      }}
    >
      <div className="grid grid-cols-[1fr_114px_1fr] items-stretch">
        <div
          className={`relative flex min-w-0 flex-col items-center justify-center px-[20px] ${
            compact ? 'py-[18px]' : 'py-[26px]'
          }`}
        >
          <div
            className="absolute left-0 right-0 top-0 h-[8px]"
            style={{
              backgroundColor: palette.teamA,
              borderBottom: palette.teamAIsLight
                ? `1.5px solid ${palette.teamABorder}`
                : palette.teamAIsVeryDark
                  ? `1.5px solid ${palette.teamABorder}`
                  : 'none',
            }}
          />
          <h2
            className={`mb-[10px] line-clamp-2 text-center font-extrabold uppercase leading-[1.08] tracking-[-0.01em] ${
              compact ? 'text-[23px]' : 'text-[27px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {metadata.teamAName}
          </h2>
          <div
            className={`font-bold leading-none tabular-nums-mono ${
              compact ? 'text-[76px]' : 'text-[94px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {displayScoreA}
          </div>
        </div>

        <div
          className="flex flex-col items-center justify-center border-x-[1.5px] px-[8px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.subCardBg,
          }}
        >
          <div
            className="border-[1.5px] px-[10px] py-[5px] text-center text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{
              borderColor: palette.borderStrong,
              backgroundColor: palette.badgeBg,
              color: palette.textPrimary,
            }}
          >
            FINAL
          </div>
          <div
            className="mt-[8px] text-[12px] font-bold tracking-[0.1em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            4×15&apos;
          </div>
        </div>

        <div
          className={`relative flex min-w-0 flex-col items-center justify-center px-[20px] ${
            compact ? 'py-[18px]' : 'py-[26px]'
          }`}
        >
          <div
            className="absolute left-0 right-0 top-0 h-[8px]"
            style={{
              backgroundColor: palette.teamB,
              borderBottom: palette.teamBIsLight
                ? `1.5px solid ${palette.teamBBorder}`
                : palette.teamBIsVeryDark
                  ? `1.5px solid ${palette.teamBBorder}`
                  : 'none',
            }}
          />
          <h2
            className={`mb-[10px] line-clamp-2 text-center font-extrabold uppercase leading-[1.08] tracking-[-0.01em] ${
              compact ? 'text-[23px]' : 'text-[27px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {metadata.teamBName}
          </h2>
          <div
            className={`font-bold leading-none tabular-nums-mono ${
              compact ? 'text-[76px]' : 'text-[94px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {displayScoreB}
          </div>
        </div>
      </div>
    </section>
  );
}

function QuarterGoalsBlock({
  stats,
  palette,
  compact,
}: {
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  return (
    <section
      className="grid shrink-0 grid-cols-4 border-[1.5px]"
      style={{
        borderColor: palette.borderMedium,
        backgroundColor: palette.cardBg,
      }}
    >
      {QUARTER_LABELS.map((qLabel, idx) => (
        <div
          key={qLabel}
          className={`flex flex-col items-center justify-center ${
            compact ? 'py-[10px]' : 'py-[14px]'
          }`}
          style={{
            borderLeft: idx > 0 ? `1px solid ${palette.borderLight}` : 'none',
          }}
        >
          <span
            className="text-[11px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            {qLabel}
          </span>
          <span
            className={`mt-[4px] font-bold leading-none tabular-nums-mono ${
              compact ? 'text-[23px]' : 'text-[26px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {stats.teamA.goalsByQuarter[idx]}–{stats.teamB.goalsByQuarter[idx]}
          </span>
        </div>
      ))}
    </section>
  );
}

function getKpiRowData(key: KpiItemKey, stats: MatchStats) {
  const { teamA, teamB } = stats;
  switch (key) {
    case 'circleEntries':
      return {
        label: 'Ingresos al Área',
        valueA: teamA.circleEntries,
        valueB: teamB.circleEntries,
      };
    case 'shots':
      return {
        label: 'Tiros al Arco',
        valueA: teamA.shots,
        valueB: teamB.shots,
      };
    case 'penaltyCorners':
      return {
        label: 'Córners Cortos',
        valueA: teamA.penaltyCorners,
        valueB: teamB.penaltyCorners,
      };
    case 'penaltyCornerEffectiveness':
      return {
        label: 'Efectividad CC',
        valueA: teamA.penaltyCornerEffectiveness,
        valueB: teamB.penaltyCornerEffectiveness,
        displayA: `${teamA.penaltyCornerEffectiveness}%`,
        displayB: `${teamB.penaltyCornerEffectiveness}%`,
        highlightColor: '#22C55E',
      };
    case 'cards':
      return {
        label: 'Tarjetas',
        valueA: teamA.cards,
        valueB: teamB.cards,
        highlightColor: '#EF4444',
      };
    case 'shotPerEntryRate':
      return {
        label: 'Tiros / Ingreso',
        valueA: teamA.shotPerEntryRate,
        valueB: teamB.shotPerEntryRate,
        displayA: `${teamA.shotPerEntryRate}%`,
        displayB: `${teamB.shotPerEntryRate}%`,
      };
  }
}

function KpisBlock({
  block,
  stats,
  palette,
  compact,
}: {
  block: SlideBlockConfig;
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  const keys: KpiItemKey[] =
    block.kpiKeys && block.kpiKeys.length > 0
      ? block.kpiKeys
      : [
          'circleEntries',
          'shots',
          'penaltyCorners',
          'penaltyCornerEffectiveness',
        ];
  const dense = compact || keys.length >= 5;

  return (
    <section
      className={`shrink-0 border-[1.5px] px-[26px] ${
        dense ? 'py-[10px]' : 'py-[16px]'
      }`}
      style={{
        borderColor: palette.borderMedium,
        backgroundColor: palette.cardBg,
      }}
    >
      {keys.map((key, idx) => {
        const row = getKpiRowData(key, stats);
        const total = row.valueA + row.valueB;
        const pctA =
          total > 0 ? Math.max(8, Math.min(92, (row.valueA / total) * 100)) : 50;
        const pctB = total > 0 ? 100 - pctA : 50;
        const isLast = idx === keys.length - 1;

        return (
          <div
            key={key}
            className={dense ? 'py-[10px]' : 'py-[15px]'}
            style={{
              borderBottom: isLast
                ? 'none'
                : `1.5px solid ${palette.borderLight}`,
            }}
          >
            <div
              className={`grid grid-cols-[120px_1fr_120px] items-center gap-[14px] ${
                dense ? 'mb-[8px]' : 'mb-[11px]'
              }`}
            >
              <div
                className={`text-left font-bold leading-none tabular-nums-mono ${
                  dense ? 'text-[34px]' : 'text-[40px]'
                }`}
                style={{ color: row.highlightColor ?? palette.textPrimary }}
              >
                {row.displayA ?? row.valueA}
              </div>
              <div
                className={`text-center font-extrabold uppercase tracking-[0.06em] ${
                  dense ? 'text-[19px]' : 'text-[21px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {row.label}
              </div>
              <div
                className={`text-right font-bold leading-none tabular-nums-mono ${
                  dense ? 'text-[34px]' : 'text-[40px]'
                }`}
                style={{ color: row.highlightColor ?? palette.textPrimary }}
              >
                {row.displayB ?? row.valueB}
              </div>
            </div>

            <div
              className={`flex w-full overflow-hidden ${
                dense ? 'h-[11px]' : 'h-[13px]'
              }`}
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
                className="h-full w-[4px] shrink-0"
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
      })}
    </section>
  );
}

function AreaSchematicBlock({
  metadata,
  stats,
  theme,
  palette,
  compact,
}: {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  palette: SlidePalette;
  compact: boolean;
}) {
  const { teamA, teamB } = stats;

  return (
    <section
      className={`shrink-0 border-2 ${compact ? 'p-[18px]' : 'p-[22px]'}`}
      style={{
        borderColor: palette.borderStrong,
        backgroundColor: palette.cardBg,
      }}
    >
      <div className="grid grid-cols-[1fr_276px_1fr] items-center gap-[16px]">
        <div
          className={`min-w-0 border-l-[5px] px-[16px] ${
            compact ? 'py-[14px]' : 'py-[18px]'
          }`}
          style={{
            backgroundColor: palette.subCardBg,
            borderLeftColor: palette.teamABorder,
          }}
        >
          <div
            className="mb-[12px] truncate text-[20px] font-extrabold uppercase"
            style={{ color: palette.textPrimary }}
          >
            {metadata.teamAName}
          </div>
          <div className="space-y-[12px]">
            <div>
              <div
                className="text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                INGRESOS
              </div>
              <div
                className={`font-bold leading-none tabular-nums-mono ${
                  compact ? 'text-[44px]' : 'text-[52px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {teamA.circleEntries}
              </div>
            </div>
            <div
              className="border-t pt-[10px]"
              style={{ borderColor: palette.borderLight }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                TIROS
              </div>
              <div
                className={`font-bold leading-none tabular-nums-mono ${
                  compact ? 'text-[34px]' : 'text-[38px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {teamA.shots}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <svg
            width={compact ? 252 : 272}
            height={compact ? 206 : 226}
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
              fill={palette.teamAReadable}
              fillOpacity={theme === 'dark' ? '0.22' : '0.14'}
              stroke={palette.pitchLine}
              strokeWidth="3"
            />
            <path
              d="M 155 18 L 155 103 A 85 85 0 0 0 240 18 Z"
              fill={palette.teamBReadable}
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
              stroke={palette.teamABorder}
              strokeWidth="5"
              strokeLinecap="square"
            />
            <polygon points="111,88 96,93 107,104" fill={palette.teamABorder} />

            <path
              d="M 272 178 L 204 94"
              stroke={palette.teamBBorder}
              strokeWidth="5"
              strokeLinecap="square"
            />
            <polygon points="199,88 214,93 203,104" fill={palette.teamBBorder} />
          </svg>
        </div>

        <div
          className={`min-w-0 border-r-[5px] px-[16px] text-right ${
            compact ? 'py-[14px]' : 'py-[18px]'
          }`}
          style={{
            backgroundColor: palette.subCardBg,
            borderRightColor: palette.teamBBorder,
          }}
        >
          <div
            className="mb-[12px] truncate text-[20px] font-extrabold uppercase"
            style={{ color: palette.textPrimary }}
          >
            {metadata.teamBName}
          </div>
          <div className="space-y-[12px]">
            <div>
              <div
                className="text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                INGRESOS
              </div>
              <div
                className={`font-bold leading-none tabular-nums-mono ${
                  compact ? 'text-[44px]' : 'text-[52px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {teamB.circleEntries}
              </div>
            </div>
            <div
              className="border-t pt-[10px]"
              style={{ borderColor: palette.borderLight }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                TIROS
              </div>
              <div
                className={`font-bold leading-none tabular-nums-mono ${
                  compact ? 'text-[34px]' : 'text-[38px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {teamB.shots}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RadialGauge({
  percentage,
  size,
  palette,
}: {
  percentage: number;
  size: number;
  palette: SlidePalette;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeWidth = size < 140 ? 13 : 15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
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
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={`font-bold leading-none tabular-nums-mono ${
            size < 140 ? 'text-[30px]' : 'text-[36px]'
          }`}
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
        className="text-center text-[12px] font-bold tracking-[0.12em] tabular-nums-mono"
        style={{ color: palette.textMuted }}
      >
        SIN CC
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-[8px]">
      {Array.from({ length: slots }).map((_, idx) => {
        const hit = idx < converted;
        return (
          <div
            key={idx}
            className="h-[20px] w-[20px] border-[1.5px]"
            style={{
              backgroundColor: hit ? '#22C55E' : palette.pcMissedBg,
              borderColor: hit ? palette.borderStrong : palette.pcMissedBorder,
            }}
          />
        );
      })}
      {overflow > 0 && (
        <span
          className="text-[12px] font-bold leading-[20px] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}

function PenaltyCornersBlock({
  metadata,
  stats,
  palette,
  compact,
}: {
  metadata: MatchMetadata;
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  const items = [
    {
      name: metadata.teamAName,
      accent: palette.teamA,
      border: palette.teamABorder,
      eff: stats.teamA.penaltyCornerEffectiveness,
      goals: stats.teamA.penaltyCornerGoals,
      total: stats.teamA.penaltyCorners,
    },
    {
      name: metadata.teamBName,
      accent: palette.teamB,
      border: palette.teamBBorder,
      eff: stats.teamB.penaltyCornerEffectiveness,
      goals: stats.teamB.penaltyCornerGoals,
      total: stats.teamB.penaltyCorners,
    },
  ];

  return (
    <section className="grid shrink-0 grid-cols-2 gap-[20px]">
      {items.map((team, idx) => (
        <div
          key={`${team.name}-${idx}`}
          className={`flex min-w-0 flex-col items-center justify-between gap-[14px] border-[1.5px] px-[22px] ${
            compact ? 'py-[18px]' : 'py-[26px]'
          }`}
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div className="flex w-full items-center justify-center gap-[10px]">
            <span
              className="h-[12px] w-[12px] shrink-0 border-[1.5px]"
              style={{
                backgroundColor: team.accent,
                borderColor: team.border,
              }}
            />
            <span
              className={`truncate font-extrabold uppercase ${
                compact ? 'text-[20px]' : 'text-[23px]'
              }`}
              style={{ color: palette.textPrimary }}
            >
              {team.name}
            </span>
          </div>

          <RadialGauge
            percentage={team.eff}
            size={compact ? 126 : 152}
            palette={palette}
          />

          <div className="text-center">
            <div className="flex items-baseline justify-center gap-[8px] tabular-nums-mono">
              <span
                className={`font-bold leading-none text-[#22C55E] ${
                  compact ? 'text-[44px]' : 'text-[54px]'
                }`}
              >
                {team.goals}
              </span>
              <span
                className={`font-semibold leading-none ${
                  compact ? 'text-[28px]' : 'text-[34px]'
                }`}
                style={{ color: palette.textMuted }}
              >
                /
              </span>
              <span
                className={`font-bold leading-none ${
                  compact ? 'text-[44px]' : 'text-[54px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {team.total}
              </span>
            </div>
            <div
              className="mt-[6px] text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              CÓRNERS CORTOS
            </div>
          </div>

          <PcDots
            total={team.total}
            converted={team.goals}
            palette={palette}
          />
        </div>
      ))}
    </section>
  );
}

function QuartersChartBlock({
  block,
  metadata,
  stats,
  theme,
  palette,
  compact,
}: {
  block: SlideBlockConfig;
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  palette: SlidePalette;
  compact: boolean;
}) {
  const { teamA, teamB, peakQuarter } = stats;
  const seriesKey: ChartSeriesKey = block.chartSeries ?? 'entries';
  const showDeltas = block.showQuarterDeltas !== false;
  const isPossession = seriesKey === 'possession';

  let seriesA: [number, number, number, number];
  let seriesB: [number, number, number, number];
  let metricLabel: string;

  switch (seriesKey) {
    case 'actions':
      seriesA = teamA.actionsByQuarter;
      seriesB = teamB.actionsByQuarter;
      metricLabel = 'ACCIONES';
      break;
    case 'shots':
      seriesA = teamA.shotsByQuarter;
      seriesB = teamB.shotsByQuarter;
      metricLabel = 'TIROS AL ARCO';
      break;
    case 'penaltyCorners':
      seriesA = teamA.pcByQuarter;
      seriesB = teamB.pcByQuarter;
      metricLabel = 'CÓRNERS CORTOS';
      break;
    case 'possession':
      seriesA = teamA.recoveriesByQuarter;
      seriesB = teamA.turnoversByQuarter;
      metricLabel = 'RECUP. VS PÉRD.';
      break;
    case 'entries':
    default:
      seriesA = teamA.entriesByQuarter;
      seriesB = teamB.entriesByQuarter;
      metricLabel = 'INGRESOS AL ÁREA';
      break;
  }

  const totalA = seriesA.reduce((acc, v) => acc + v, 0);
  const totalB = seriesB.reduce((acc, v) => acc + v, 0);
  const dynamicPeakIdx = [0, 1, 2, 3].reduce((bestIdx, idx) => {
    const sumCurr = seriesA[idx] + seriesB[idx];
    const sumBest = seriesA[bestIdx] + seriesB[bestIdx];
    return sumCurr > sumBest ? idx : bestIdx;
  }, 0);
  const effectivePeakQuarter =
    seriesKey === 'entries' ? peakQuarter : dynamicPeakIdx + 1;

  const colorA = isPossession ? '#22C55E' : palette.teamA;
  const colorB = isPossession ? '#EF4444' : palette.teamB;
  const legendA = isPossession
    ? `RECUPERACIONES (${metadata.teamAName})`
    : metadata.teamAName;
  const legendB = isPossession
    ? `PÉRDIDAS (${metadata.teamAName})`
    : metadata.teamBName;

  const balanceVal = totalA - totalB;
  const badgeText = isPossession
    ? `BAL: ${balanceVal > 0 ? `+${balanceVal}` : balanceVal}`
    : `▲ PICO: Q${effectivePeakQuarter}`;
  const badgeBg = isPossession
    ? balanceVal >= 0
      ? '#22C55E'
      : '#EF4444'
    : '#22C55E';
  const badgeColor = isPossession && balanceVal < 0 ? '#FFFFFF' : '#1A0B0D';

  const rawMax = Math.max(...seriesA, ...seriesB, 4);
  const niceStep = rawMax <= 8 ? 2 : rawMax <= 16 ? 4 : rawMax <= 28 ? 5 : 10;
  const chartMax = Math.ceil(rawMax / niceStep) * niceStep;

  const chartWidth = 860;
  const chartHeight = compact ? 300 : showDeltas ? 400 : 450;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 44;
  const padBottom = 52;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const tickCount = Math.round(chartMax / niceStep);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * niceStep);

  const groupW = plotW / 4;
  const barW = 58;
  const barGap = 14;
  const yPos = (val: number) => padTop + plotH - (val / chartMax) * plotH;

  return (
    <div className="flex shrink-0 flex-col gap-[14px]">
      <div
        className="flex items-center justify-between border-[1.5px] px-[20px] py-[12px]"
        style={{
          borderColor: palette.borderMedium,
          backgroundColor: palette.cardBg,
        }}
      >
        <div className="flex min-w-0 items-center gap-[18px]">
          <div className="flex min-w-0 items-center gap-[8px]">
            <span
              className="inline-block h-[14px] w-[14px] shrink-0 border"
              style={{
                backgroundColor: colorA,
                borderColor: palette.barStroke,
              }}
            />
            <span
              className="truncate text-[14px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {legendA}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-[8px]">
            <span
              className="inline-block h-[14px] w-[14px] shrink-0 border"
              style={{
                backgroundColor: colorB,
                borderColor: palette.barStroke,
              }}
            />
            <span
              className="truncate text-[14px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {legendB}
            </span>
          </div>
        </div>

        <div className="ml-[10px] flex shrink-0 items-center gap-[10px]">
          <span
            className="border px-[10px] py-[4px] text-[12px] font-bold tracking-[0.1em] tabular-nums-mono"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.subCardBg,
              color: palette.textSecondary,
            }}
          >
            {metricLabel}
          </span>
          <div
            className="border-[1.5px] px-[12px] py-[4px] text-[13px] font-bold tracking-[0.1em] tabular-nums-mono"
            style={{
              borderColor: palette.barStroke,
              backgroundColor: badgeBg,
              color: badgeColor,
            }}
          >
            {badgeText}
          </div>
        </div>
      </div>

      <section
        className="border-2 px-[20px] py-[18px]"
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
            const isPeak = !isPossession && idx + 1 === effectivePeakQuarter;

            return (
              <g key={qLabel}>
                {isPeak && (
                  <rect
                    x={padLeft + groupW * idx + 12}
                    y={padTop - 20}
                    width={groupW - 24}
                    height={plotH + 20}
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
                  fill={colorA}
                  stroke={palette.barStroke}
                  strokeWidth="1.5"
                />
                <text
                  x={xA + barW / 2}
                  y={yPos(valA) - 10}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="23"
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
                  fill={colorB}
                  stroke={palette.barStroke}
                  strokeWidth="1.5"
                />
                <text
                  x={xB + barW / 2}
                  y={yPos(valB) - 10}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="23"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valB}
                </text>

                <text
                  x={cx}
                  y={padTop + plotH + 36}
                  textAnchor="middle"
                  fill={palette.textPrimary}
                  fontSize="23"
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

      {showDeltas && (
        <section className="grid grid-cols-4 gap-[14px]">
          {QUARTER_LABELS.map((qLabel, idx) => {
            const diff = seriesA[idx] - seriesB[idx];
            const isHighlight = isPossession
              ? diff > 0
              : idx + 1 === effectivePeakQuarter;
            const badge = isPossession
              ? diff === 0
                ? {
                    text: '=',
                    bg: palette.parityBg,
                    color: palette.parityText,
                    border: palette.borderMedium,
                  }
                : diff > 0
                  ? {
                      text: `+${diff}`,
                      bg: '#22C55E',
                      color: '#1A0B0D',
                      border: '#22C55E',
                    }
                  : {
                      text: `${diff}`,
                      bg: '#EF4444',
                      color: '#FFFFFF',
                      border: '#EF4444',
                    }
              : diff === 0
                ? {
                    text: '=',
                    bg: palette.parityBg,
                    color: palette.parityText,
                    border: palette.borderMedium,
                  }
                : diff > 0
                  ? {
                      text: `A +${diff}`,
                      bg: palette.teamA,
                      color: palette.teamATextOnFill,
                      border: palette.teamABorder,
                    }
                  : {
                      text: `B +${Math.abs(diff)}`,
                      bg: palette.teamB,
                      color: palette.teamBTextOnFill,
                      border: palette.teamBBorder,
                    };

            return (
              <div
                key={qLabel}
                className={`flex flex-col items-center justify-center gap-[10px] px-[12px] ${
                  compact ? 'py-[12px]' : 'py-[18px]'
                }`}
                style={{
                  backgroundColor: palette.cardBg,
                  borderStyle: 'solid',
                  borderColor: isHighlight ? '#22C55E' : palette.borderStrong,
                  borderWidth: isHighlight ? '2.5px' : '1.5px',
                }}
              >
                <span
                  className={`font-extrabold leading-none tabular-nums-mono ${
                    compact ? 'text-[22px]' : 'text-[26px]'
                  }`}
                  style={{ color: palette.textPrimary }}
                >
                  {qLabel}
                </span>
                <span
                  className="w-full border-[1.5px] py-[6px] text-center text-[17px] font-bold tracking-[0.06em] tabular-nums-mono"
                  style={{
                    backgroundColor: badge.bg,
                    color: badge.color,
                    borderColor: badge.border,
                  }}
                >
                  {badge.text}
                </span>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

function PossessionBlock({
  metadata,
  stats,
  palette,
  compact,
}: {
  metadata: MatchMetadata;
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  const { teamA } = stats;
  const hasData = teamA.recoveries + teamA.turnovers > 0;
  const balText =
    teamA.possessionBalance > 0
      ? `+${teamA.possessionBalance}`
      : `${teamA.possessionBalance}`;

  return (
    <section
      className={`shrink-0 border-2 ${compact ? 'p-[18px]' : 'p-[22px]'}`}
      style={{
        borderColor: palette.borderStrong,
        backgroundColor: palette.cardBg,
      }}
    >
      <div className="mb-[14px] flex items-center justify-between gap-[12px]">
        <div className="flex min-w-0 items-center gap-[10px]">
          <span className="h-[10px] w-[10px] shrink-0 bg-[#22C55E]" />
          <span
            className="truncate text-[18px] font-extrabold uppercase tracking-[0.04em]"
            style={{ color: palette.textPrimary }}
          >
            Posesión · {metadata.teamAName}
          </span>
        </div>
        <span
          className="shrink-0 text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
          style={{ color: palette.textMuted }}
        >
          EQUIPO PROPIO
        </span>
      </div>

      {!hasData ? (
        <div
          className="border border-dashed py-[22px] text-center text-[14px] font-bold uppercase tracking-[0.1em] tabular-nums-mono"
          style={{
            borderColor: palette.borderMedium,
            color: palette.textMuted,
          }}
        >
          Sin datos de recuperaciones o pérdidas
        </div>
      ) : (
        <>
          <div className="mb-[14px] grid grid-cols-4 gap-[12px]">
            <div
              className="border-t-4 border-[#22C55E] px-[14px] py-[12px] text-center"
              style={{ backgroundColor: palette.subCardBg }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.12em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                RECUP.
              </div>
              <div className="mt-[4px] text-[38px] font-bold leading-none text-[#22C55E] tabular-nums-mono">
                {teamA.recoveries}
              </div>
            </div>

            <div
              className="border-t-4 border-[#EF4444] px-[14px] py-[12px] text-center"
              style={{ backgroundColor: palette.subCardBg }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.12em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                PÉRDIDAS
              </div>
              <div className="mt-[4px] text-[38px] font-bold leading-none text-[#EF4444] tabular-nums-mono">
                {teamA.turnovers}
              </div>
            </div>

            <div
              className="border-t-4 px-[14px] py-[12px] text-center"
              style={{
                borderColor:
                  teamA.possessionBalance >= 0 ? '#22C55E' : '#EF4444',
                backgroundColor:
                  teamA.possessionBalance >= 0
                    ? palette.greenTintBg
                    : palette.teamBTotalBg,
              }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.12em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                BALANCE
              </div>
              <div
                className="mt-[4px] text-[38px] font-bold leading-none tabular-nums-mono"
                style={{ color: palette.textPrimary }}
              >
                {balText}
              </div>
            </div>

            <div
              className="border-t-4 px-[14px] py-[12px] text-center"
              style={{
                backgroundColor: palette.subCardBg,
                borderTopColor: palette.accentReadable,
              }}
            >
              <div
                className="text-[11px] font-bold tracking-[0.12em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                TASA REC.
              </div>
              <div
                className="mt-[4px] text-[38px] font-bold leading-none tabular-nums-mono"
                style={{ color: palette.textPrimary }}
              >
                {teamA.recoveryRate}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-[10px]">
            {QUARTER_LABELS.map((qLabel, idx) => {
              const r = teamA.recoveriesByQuarter[idx];
              const t = teamA.turnoversByQuarter[idx];
              const d = r - t;
              return (
                <div
                  key={qLabel}
                  className="flex items-center justify-between border px-[12px] py-[8px] text-[13px] font-bold tabular-nums-mono"
                  style={{
                    borderColor: palette.borderLight,
                    backgroundColor: palette.subCardBg,
                    color: palette.textPrimary,
                  }}
                >
                  <span style={{ color: palette.textMuted }}>{qLabel}</span>
                  <span>
                    <span className="text-[#22C55E]">{r}</span>/
                    <span className="text-[#EF4444]">{t}</span>
                  </span>
                  <span
                    style={{
                      color:
                        d > 0
                          ? '#22C55E'
                          : d < 0
                            ? '#EF4444'
                            : palette.textMuted,
                    }}
                  >
                    {d > 0 ? `+${d}` : d}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

const TACTICAL_LABELS: Record<
  TacticalFieldKey,
  { title: string; colorKey: 'accent' | 'green' | 'red' }
> = {
  executions: { title: 'Ejecución', colorKey: 'accent' },
  outcomes: { title: 'Resultado', colorKey: 'green' },
  blockTypes: { title: 'Tipo de Bloqueo', colorKey: 'red' },
};

function TacticalListBlock({
  block,
  stats,
  palette,
  compact,
}: {
  block: SlideBlockConfig;
  stats: MatchStats;
  palette: SlidePalette;
  compact: boolean;
}) {
  const field: TacticalFieldKey = block.tacticalField ?? 'executions';
  const meta = TACTICAL_LABELS[field];
  const metaAccent =
    meta.colorKey === 'accent'
      ? palette.accentReadable
      : meta.colorKey === 'green'
        ? '#22C55E'
        : '#EF4444';
  const items = stats.tacticalBreakdown[field].slice(0, 5);
  const maxCount = Math.max(...items.map((i) => i.count), 1);

  return (
    <section
      className={`shrink-0 border-[1.5px] ${compact ? 'p-[18px]' : 'p-[22px]'}`}
      style={{
        borderColor: palette.borderStrong,
        backgroundColor: palette.cardBg,
      }}
    >
      <div className="mb-[14px] flex items-center justify-between border-b pb-[10px]" style={{ borderColor: palette.borderLight }}>
        <div className="flex items-center gap-[10px]">
          <span
            className="h-[10px] w-[10px] shrink-0"
            style={{ backgroundColor: metaAccent }}
          />
          <h3
            className="text-[20px] font-extrabold uppercase tracking-[0.04em]"
            style={{ color: palette.textPrimary }}
          >
            {meta.title}
          </h3>
        </div>
        <span
          className="text-[12px] font-bold tracking-[0.14em] tabular-nums-mono"
          style={{ color: palette.textMuted }}
        >
          TOP 5
        </span>
      </div>

      {items.length === 0 ? (
        <div
          className="border border-dashed py-[20px] text-center text-[13px] font-bold uppercase tracking-[0.1em] tabular-nums-mono"
          style={{
            borderColor: palette.borderMedium,
            color: palette.textMuted,
          }}
        >
          Sin registros de {meta.title.toLowerCase()}
        </div>
      ) : (
        <div className={compact ? 'space-y-[10px]' : 'space-y-[13px]'}>
          {items.map((item) => {
            const fillPct = Math.max(6, Math.round((item.count / maxCount) * 100));
            return (
              <div key={item.label}>
                <div className="mb-[6px] flex items-center justify-between gap-[12px]">
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span
                      className="truncate text-[18px] font-extrabold uppercase"
                      style={{ color: palette.textPrimary }}
                    >
                      {item.label}
                    </span>
                    {item.goals > 0 && (
                      <span className="shrink-0 bg-[#22C55E] px-[8px] py-[2px] text-[12px] font-extrabold text-[#1A0B0D] tabular-nums-mono">
                        {item.goals}G
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-baseline gap-[10px] tabular-nums-mono">
                    <span
                      className="text-[20px] font-bold"
                      style={{ color: palette.textPrimary }}
                    >
                      {item.count}
                    </span>
                    <span
                      className="w-[46px] text-right text-[14px] font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      {item.pct}%
                    </span>
                  </div>
                </div>
                <div
                  className="h-[10px] w-full overflow-hidden"
                  style={{ backgroundColor: palette.trackBg }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: metaAccent,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function HeatmapBlock({
  block,
  metadata,
  theme,
  palette,
  compact,
  appAccent,
}: {
  block: SlideBlockConfig;
  metadata: MatchMetadata;
  theme: ThemeMode;
  palette: SlidePalette;
  compact: boolean;
  appAccent?: string;
}) {
  const heatmap = metadata.heatmap;
  const hasData = hasHeatmapData(heatmap);

  return (
    <section
      className={`shrink-0 border-2 ${compact ? 'p-[16px]' : 'p-[22px]'}`}
      style={{
        borderColor: palette.borderStrong,
        backgroundColor: palette.cardBg,
      }}
    >
      <div
        className="mb-[12px] flex items-center justify-between border-b pb-[8px]"
        style={{ borderColor: palette.borderLight }}
      >
        <div className="flex min-w-0 items-center gap-[10px]">
          <span
            className="h-[10px] w-[10px] shrink-0"
            style={{ backgroundColor: palette.accentReadable }}
          />
          <h3
            className="truncate text-[18px] font-extrabold uppercase tracking-[0.04em]"
            style={{ color: palette.textPrimary }}
          >
            {heatmap?.title || 'Mapa de calor'}
          </h3>
        </div>
        <span
          className="shrink-0 text-[11px] font-bold uppercase tracking-[0.14em] tabular-nums-mono"
          style={{ color: palette.textMuted }}
        >
          {block.heatmapTeamFilter === 'cat'
            ? metadata.teamAName
            : block.heatmapTeamFilter === 'rival'
              ? metadata.teamBName
              : 'DENSIDAD EN CANCHA'}
        </span>
      </div>

      {hasData ? (
        <PitchHeatmap
          heatmap={heatmap}
          theme={theme}
          teamAName={metadata.teamAName}
          teamBName={metadata.teamBName}
          teamAColor={metadata.teamAColor}
          teamBColor={metadata.teamBColor}
          appAccent={appAccent}
          teamFilter={block.heatmapTeamFilter ?? 'all'}
          categoryFilter={block.heatmapCategoryFilter ?? 'all'}
          compact={compact}
          showZones
        />
      ) : (
        <div
          className="border border-dashed py-[34px] text-center text-[14px] font-bold uppercase tracking-[0.1em] tabular-nums-mono"
          style={{
            borderColor: palette.borderMedium,
            color: palette.textMuted,
          }}
        >
          Cargá una imagen o puntos en Paso 2 → Mapa de calor
        </div>
      )}
    </section>
  );
}

export function DynamicSlide({
  layout,
  slideIndex,
  totalSlides,
  metadata,
  stats,
  theme,
  format,
  appAccent,
}: DynamicSlideProps) {
  const colors = {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  };
  const palette = getSlidePalette(theme, colors);
  const usagePct = estimateSlideUsagePct(layout.blocks, format);
  const isCompact = layout.blocks.length >= 3 || usagePct > 82;

  const slideCode = `${String(slideIndex + 1).padStart(2, '0')}/${String(
    totalSlides
  ).padStart(2, '0')} · ${layout.shortCode.toUpperCase()}`;

  const renderBlock = (block: SlideBlockConfig) => {
    switch (block.type) {
      case 'scoreboard':
        return (
          <ScoreboardBlock
            key={block.id}
            metadata={metadata}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'quarterGoals':
        return (
          <QuarterGoalsBlock
            key={block.id}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'kpis':
        return (
          <KpisBlock
            key={block.id}
            block={block}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'areaSchematic':
        return (
          <AreaSchematicBlock
            key={block.id}
            metadata={metadata}
            stats={stats}
            theme={theme}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'penaltyCorners':
        return (
          <PenaltyCornersBlock
            key={block.id}
            metadata={metadata}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'quartersChart':
        return (
          <QuartersChartBlock
            key={block.id}
            block={block}
            metadata={metadata}
            stats={stats}
            theme={theme}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'possession':
        return (
          <PossessionBlock
            key={block.id}
            metadata={metadata}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'tacticalList':
        return (
          <TacticalListBlock
            key={block.id}
            block={block}
            stats={stats}
            palette={palette}
            compact={isCompact}
          />
        );
      case 'heatmap':
        return (
          <HeatmapBlock
            key={block.id}
            block={block}
            metadata={metadata}
            theme={theme}
            palette={palette}
            compact={isCompact}
            appAccent={appAccent}
          />
        );
    }
  };

  return (
    <SlideFrame
      slideCode={slideCode}
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
      colors={colors}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className={isCompact ? 'mb-[12px] shrink-0' : 'mb-[18px] shrink-0'}>
          <h1
            className={`truncate font-extrabold uppercase leading-[1.02] tracking-[-0.02em] ${
              isCompact ? 'text-[40px]' : 'text-[46px]'
            }`}
            style={{ color: palette.textPrimary }}
          >
            {layout.title || 'Placa'}
          </h1>
        </div>

        {layout.blocks.length === 0 ? (
          <div
            className="flex flex-1 flex-col items-center justify-center border-2 border-dashed px-[40px] text-center"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.cardBg,
            }}
          >
            <span
              className="text-[28px] font-extrabold uppercase tracking-[0.06em]"
              style={{ color: palette.textPrimary }}
            >
              Placa sin bloques
            </span>
            <span
              className="mt-[10px] text-[16px] font-semibold tracking-[0.08em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              ABRÍ &ldquo;PERSONALIZAR&rdquo; PARA AGREGAR ESTADÍSTICAS
            </span>
          </div>
        ) : (
          <div
            className={`flex min-h-0 flex-1 flex-col overflow-hidden ${
              isCompact ? 'justify-between gap-[14px]' : 'justify-center gap-[20px]'
            }`}
          >
            {layout.blocks.map(renderBlock)}
          </div>
        )}
      </div>
    </SlideFrame>
  );
}
