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
  const size = 132;
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center">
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
          className="text-[31px] font-bold leading-none tabular-nums-mono"
          style={{ color: palette.textPrimary }}
        >
          {clamped}%
        </span>
        <span
          className="mt-[4px] text-[10px] font-bold tracking-[0.14em] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          EFECT.
        </span>
      </div>
    </div>
  );
}

interface PcBreakdownBlocksProps {
  total: number;
  converted: number;
  palette: SlidePalette;
}

function PcBreakdownBlocks({
  total,
  converted,
  palette,
}: PcBreakdownBlocksProps) {
  const displaySlots = Math.min(total, 14);
  const overflow = total - displaySlots;

  if (total === 0) {
    return (
      <div
        className="border border-dashed px-[12px] py-[9px] text-center text-[11px] font-semibold tracking-[0.12em] tabular-nums-mono"
        style={{
          borderColor: palette.borderMedium,
          color: palette.textMuted,
        }}
      >
        SIN CÓRNERS CORTOS REGISTRADOS
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-[7px]">
        {Array.from({ length: displaySlots }).map((_, idx) => {
          const isConverted = idx < converted;
          return (
            <div
              key={idx}
              className="flex h-[24px] w-[24px] items-center justify-center border-[1.5px] text-[10px] font-bold tabular-nums-mono"
              style={{
                backgroundColor: isConverted ? '#22C55E' : palette.pcMissedBg,
                borderColor: isConverted
                  ? palette.borderStrong
                  : palette.pcMissedBorder,
                color: isConverted ? '#0A192F' : palette.pcMissedText,
              }}
            >
              {isConverted ? 'G' : idx + 1}
            </div>
          );
        })}
        {overflow > 0 && (
          <div
            className="flex h-[24px] items-center border px-[7px] text-[10px] font-bold tabular-nums-mono"
            style={{
              borderColor: palette.borderMedium,
              backgroundColor: palette.pcMissedBg,
              color: palette.textPrimary,
            }}
          >
            +{overflow}
          </div>
        )}
      </div>
      <div
        className="mt-[9px] flex items-center gap-[14px] text-[10px] font-semibold tracking-[0.1em] tabular-nums-mono"
        style={{ color: palette.textSecondary }}
      >
        <span className="flex items-center gap-[6px]">
          <span
            className="inline-block h-[9px] w-[9px] border bg-[#22C55E]"
            style={{ borderColor: palette.borderStrong }}
          />
          CONVERTIDO ({converted})
        </span>
        <span className="flex items-center gap-[6px]">
          <span
            className="inline-block h-[9px] w-[9px] border"
            style={{
              borderColor: palette.pcMissedBorder,
              backgroundColor: palette.pcMissedBg,
            }}
          />
          FALLADO ({Math.max(0, total - converted)})
        </span>
      </div>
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
  const totalPcs = teamA.penaltyCorners + teamB.penaltyCorners;
  const entryDiff = teamA.circleEntries - teamB.circleEntries;
  const effDiff =
    teamA.penaltyCornerEffectiveness - teamB.penaltyCornerEffectiveness;

  const dominanceText =
    entryDiff === 0
      ? 'PARIDAD EN ÁREA'
      : entryDiff > 0
        ? `+${entryDiff} ING. · ${metadata.teamAName}`
        : `+${Math.abs(entryDiff)} ING. · ${metadata.teamBName}`;

  const pcDiffText =
    effDiff === 0
      ? 'MISMA EFECTIVIDAD'
      : effDiff > 0
        ? `+${effDiff}% CC · ${metadata.teamAName}`
        : `+${Math.abs(effDiff)}% CC · ${metadata.teamBName}`;

  return (
    <SlideFrame
      slideCode="PLACA 02/03 · ÁREA & CC"
      tournament={metadata.tournament}
      matchDate={metadata.matchDate}
      footerHandle={metadata.footerHandle}
      theme={theme}
      format={format}
    >
      {/* Header Title */}
      <div className="mb-[14px]">
        <div className="mb-[4px] text-[12px] font-semibold tracking-[0.2em] text-[#22C55E] tabular-nums-mono">
          EFECTIVIDAD OFENSIVA // JUGADA FIJA
        </div>
        <h1
          className="text-[44px] font-extrabold uppercase leading-[1.02] tracking-[-0.02em]"
          style={{ color: palette.textPrimary }}
        >
          Áreas y Córner Corto
        </h1>
        <p
          className="mt-[6px] text-[14px] font-semibold tracking-[0.1em] tabular-nums-mono"
          style={{ color: palette.textSecondary }}
        >
          PRESIÓN EN EL CÍRCULO Y CONVERSIÓN DE CÓRNERS CORTOS
        </p>
      </div>

      {/* Striking Circle SVG Schematic + Flanking Team Panels */}
      <section
        className="mb-[16px] border-2 p-[18px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="mb-[12px] flex items-center justify-between border-b pb-[8px]"
          style={{ borderColor: palette.borderLight }}
        >
          <span
            className="text-[12px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            DIAGRAMA TÁCTICO · INGRESOS AL ÁREA Y TIROS
          </span>
          <span
            className="text-[11px] font-semibold tracking-[0.12em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            RADIO 14.63m // D-ZONE
          </span>
        </div>

        <div className="grid grid-cols-[1fr_296px_1fr] items-center gap-[16px]">
          {/* Team A Panel */}
          <div
            className="min-w-0 border-l-4 border-[#38BDF8] p-[16px]"
            style={{ backgroundColor: palette.subCardBg }}
          >
            <div
              className="mb-[6px] text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              LOCAL · EQUIPO A
            </div>
            <div
              className="mb-[12px] truncate text-[19px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamAName}
            </div>

            <div className="space-y-[10px]">
              <div>
                <div
                  className="text-[10px] font-semibold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS AL ÁREA
                </div>
                <div
                  className="text-[42px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.circleEntries}
                </div>
              </div>
              <div
                className="border-t pt-[9px]"
                style={{ borderColor: palette.borderLight }}
              >
                <div
                  className="text-[10px] font-semibold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS AL ARCO
                </div>
                <div
                  className="text-[34px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.shots}
                </div>
              </div>
              <div
                className="flex items-center justify-between border border-[#22C55E] px-[10px] py-[7px]"
                style={{ backgroundColor: palette.greenTintBg }}
              >
                <span
                  className="text-[10px] font-bold tracking-[0.1em] tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  TIRO / ÁREA
                </span>
                <span
                  className="text-[18px] font-bold tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.shotPerEntryRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Minimalist Architectural Hockey Striking Circle SVG */}
          <div className="flex flex-col items-center justify-center">
            <svg
              width="292"
              height="248"
              viewBox="0 0 310 270"
              fill="none"
              aria-label="Esquema del área de hockey sobre césped"
            >
              {/* Pitch frame */}
              <rect
                x="10"
                y="18"
                width="290"
                height="236"
                fill={palette.pitchBg}
                stroke={palette.pitchLine}
                strokeWidth="2"
              />
              {/* Subtle center axis */}
              <line
                x1="155"
                y1="18"
                x2="155"
                y2="254"
                stroke={palette.pitchLine}
                strokeOpacity="0.2"
                strokeDasharray="6 6"
              />
              {/* 23m zone hint line */}
              <line
                x1="10"
                y1="210"
                x2="300"
                y2="210"
                stroke={palette.pitchLine}
                strokeOpacity="0.38"
                strokeWidth="1.5"
              />
              <text
                x="18"
                y="228"
                fill={palette.pitchLine}
                fillOpacity="0.55"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                LÍNEA 23M
              </text>

              {/* Dashed 5m outer circle */}
              <path
                d="M 48 18 A 107 107 0 0 0 262 18"
                stroke={palette.pitchLine}
                strokeOpacity="0.4"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />

              {/* Main striking circle (D) */}
              <path
                d="M 74 18 A 81 81 0 0 0 236 18 Z"
                fill="#38BDF8"
                fillOpacity={theme === 'dark' ? '0.2' : '0.12'}
                stroke={palette.pitchLine}
                strokeWidth="2.5"
              />

              {/* Split tactical zone shading */}
              <path
                d="M 155 18 L 155 99 A 81 81 0 0 0 236 18 Z"
                fill="#EF4444"
                fillOpacity={theme === 'dark' ? '0.22' : '0.12'}
              />

              {/* Goal mouth */}
              <rect
                x="130"
                y="8"
                width="50"
                height="10"
                fill={palette.pitchLine}
                stroke={palette.pitchLine}
                strokeWidth="1.5"
              />

              {/* Penalty spot */}
              <circle cx="155" cy="56" r="4.5" fill={palette.pitchLine} />
              <circle
                cx="155"
                cy="56"
                r="10"
                stroke={palette.pitchLine}
                strokeOpacity="0.3"
                strokeDasharray="3 3"
              />

              {/* Entry arrows Left (Team A) */}
              <path
                d="M 40 162 L 106 86"
                stroke="#38BDF8"
                strokeWidth="3.5"
                strokeLinecap="square"
              />
              <polygon points="110,81 97,85 106,94" fill="#38BDF8" />
              <text
                x="22"
                y="182"
                fill={palette.textPrimary}
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                {teamA.circleEntries} ING.
              </text>

              {/* Entry arrows Right (Team B) */}
              <path
                d="M 270 162 L 204 86"
                stroke="#EF4444"
                strokeWidth="3.5"
                strokeLinecap="square"
              />
              <polygon points="200,81 213,85 204,94" fill="#EF4444" />
              <text
                x="232"
                y="182"
                fill={palette.textPrimary}
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                {teamB.circleEntries} ING.
              </text>

              {/* Dimension annotation */}
              <text
                x="155"
                y="162"
                textAnchor="middle"
                fill={palette.pitchLine}
                fillOpacity="0.65"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                CÍRCULO DE TIRO
              </text>
              <text
                x="155"
                y="177"
                textAnchor="middle"
                fill={palette.pitchLine}
                fillOpacity="0.45"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                PS: 6.40m · 5M SEGURIDAD
              </text>
            </svg>
          </div>

          {/* Team B Panel */}
          <div
            className="min-w-0 border-r-4 border-[#EF4444] p-[16px] text-right"
            style={{ backgroundColor: palette.subCardBg }}
          >
            <div
              className="mb-[6px] text-[11px] font-bold tracking-[0.14em] tabular-nums-mono"
              style={{ color: palette.textSecondary }}
            >
              VISITANTE · EQUIPO B
            </div>
            <div
              className="mb-[12px] truncate text-[19px] font-extrabold uppercase"
              style={{ color: palette.textPrimary }}
            >
              {metadata.teamBName}
            </div>

            <div className="space-y-[10px]">
              <div>
                <div
                  className="text-[10px] font-semibold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  INGRESOS AL ÁREA
                </div>
                <div
                  className="text-[42px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.circleEntries}
                </div>
              </div>
              <div
                className="border-t pt-[9px]"
                style={{ borderColor: palette.borderLight }}
              >
                <div
                  className="text-[10px] font-semibold tracking-[0.14em] tabular-nums-mono"
                  style={{ color: palette.textMuted }}
                >
                  TIROS AL ARCO
                </div>
                <div
                  className="text-[34px] font-bold leading-none tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.shots}
                </div>
              </div>
              <div
                className="flex items-center justify-between border border-[#22C55E] px-[10px] py-[7px]"
                style={{ backgroundColor: palette.greenTintBg }}
              >
                <span
                  className="text-[18px] font-bold tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.shotPerEntryRate}%
                </span>
                <span
                  className="text-[10px] font-bold tracking-[0.1em] tabular-nums-mono"
                  style={{ color: palette.textPrimary }}
                >
                  TIRO / ÁREA
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Penalty Corner Conversion Cards */}
      <section className="mb-[16px] grid grid-cols-2 gap-[18px]">
        {/* Team A PC Card */}
        <div
          className="flex min-w-0 flex-col justify-between border-[1.5px] p-[20px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div
            className="mb-[14px] flex items-center justify-between border-b pb-[10px]"
            style={{ borderColor: palette.borderLight }}
          >
            <div className="min-w-0 pr-[8px]">
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#38BDF8] tabular-nums-mono">
                CÓRNER CORTO · EQUIPO A
              </div>
              <div
                className="truncate text-[20px] font-extrabold uppercase"
                style={{ color: palette.textPrimary }}
              >
                {metadata.teamAName}
              </div>
            </div>
            <span
              className="h-[13px] w-[13px] shrink-0 bg-[#38BDF8]"
              style={{ boxShadow: `0 0 0 2px ${palette.borderStrong}` }}
            />
          </div>

          <div className="mb-[16px] flex items-center gap-[18px]">
            <RadialGauge
              percentage={teamA.penaltyCornerEffectiveness}
              accentColor="#22C55E"
              palette={palette}
            />
            <div>
              <div
                className="text-[10px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                CONVERTIDOS / TOTALES
              </div>
              <div className="mt-[4px] flex items-baseline gap-[6px] tabular-nums-mono">
                <span className="text-[48px] font-bold leading-none text-[#22C55E]">
                  {teamA.penaltyCornerGoals}
                </span>
                <span
                  className="text-[32px] font-semibold leading-none"
                  style={{ color: palette.textMuted }}
                >
                  /
                </span>
                <span
                  className="text-[48px] font-bold leading-none"
                  style={{ color: palette.textPrimary }}
                >
                  {teamA.penaltyCorners}
                </span>
              </div>
              <div
                className="mt-[6px] text-[11px] font-semibold tracking-[0.08em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                {teamA.penaltyCorners > 0
                  ? `${teamA.penaltyCorners - teamA.penaltyCornerGoals} NO CONVERTIDOS`
                  : 'SIN EJECUCIONES'}
              </div>
            </div>
          </div>

          <div
            className="border-t pt-[12px]"
            style={{ borderColor: palette.borderLight }}
          >
            <div
              className="mb-[8px] text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              REGISTRO DE EJECUCIONES
            </div>
            <PcBreakdownBlocks
              total={teamA.penaltyCorners}
              converted={teamA.penaltyCornerGoals}
              palette={palette}
            />
          </div>
        </div>

        {/* Team B PC Card */}
        <div
          className="flex min-w-0 flex-col justify-between border-[1.5px] p-[20px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.cardBg,
          }}
        >
          <div
            className="mb-[14px] flex items-center justify-between border-b pb-[10px]"
            style={{ borderColor: palette.borderLight }}
          >
            <div className="min-w-0 pr-[8px]">
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#EF4444] tabular-nums-mono">
                CÓRNER CORTO · EQUIPO B
              </div>
              <div
                className="truncate text-[20px] font-extrabold uppercase"
                style={{ color: palette.textPrimary }}
              >
                {metadata.teamBName}
              </div>
            </div>
            <span
              className="h-[13px] w-[13px] shrink-0 bg-[#EF4444]"
              style={{ boxShadow: `0 0 0 2px ${palette.borderStrong}` }}
            />
          </div>

          <div className="mb-[16px] flex items-center gap-[18px]">
            <RadialGauge
              percentage={teamB.penaltyCornerEffectiveness}
              accentColor="#22C55E"
              palette={palette}
            />
            <div>
              <div
                className="text-[10px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                CONVERTIDOS / TOTALES
              </div>
              <div className="mt-[4px] flex items-baseline gap-[6px] tabular-nums-mono">
                <span className="text-[48px] font-bold leading-none text-[#22C55E]">
                  {teamB.penaltyCornerGoals}
                </span>
                <span
                  className="text-[32px] font-semibold leading-none"
                  style={{ color: palette.textMuted }}
                >
                  /
                </span>
                <span
                  className="text-[48px] font-bold leading-none"
                  style={{ color: palette.textPrimary }}
                >
                  {teamB.penaltyCorners}
                </span>
              </div>
              <div
                className="mt-[6px] text-[11px] font-semibold tracking-[0.08em] tabular-nums-mono"
                style={{ color: palette.textSecondary }}
              >
                {teamB.penaltyCorners > 0
                  ? `${teamB.penaltyCorners - teamB.penaltyCornerGoals} NO CONVERTIDOS`
                  : 'SIN EJECUCIONES'}
              </div>
            </div>
          </div>

          <div
            className="border-t pt-[12px]"
            style={{ borderColor: palette.borderLight }}
          >
            <div
              className="mb-[8px] text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
              style={{ color: palette.textMuted }}
            >
              REGISTRO DE EJECUCIONES
            </div>
            <PcBreakdownBlocks
              total={teamB.penaltyCorners}
              converted={teamB.penaltyCornerGoals}
              palette={palette}
            />
          </div>
        </div>
      </section>

      {/* Bottom Comparative Callout Strip */}
      <section
        className="grid grid-cols-3 border-2"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.cardBg,
        }}
      >
        <div
          className="border-r-[1.5px] px-[18px] py-[14px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            TOTAL CC DEL PARTIDO
          </div>
          <div
            className="mt-[4px] text-[24px] font-bold tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {totalPcs} EJECUCIONES
          </div>
        </div>
        <div
          className="min-w-0 border-r-[1.5px] px-[18px] py-[14px]"
          style={{ borderColor: palette.borderMedium }}
        >
          <div
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textMuted }}
          >
            DIFERENCIAL DE ÁREA
          </div>
          <div
            className="mt-[4px] truncate text-[17px] font-bold uppercase tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {dominanceText}
          </div>
        </div>
        <div
          className="min-w-0 px-[18px] py-[14px]"
          style={{ backgroundColor: palette.greenTintBg }}
        >
          <div
            className="text-[10px] font-bold tracking-[0.16em] tabular-nums-mono"
            style={{ color: palette.textSecondary }}
          >
            VENTAJA EN CC
          </div>
          <div
            className="mt-[4px] truncate text-[17px] font-bold uppercase tabular-nums-mono"
            style={{ color: palette.textPrimary }}
          >
            {pcDiffText}
          </div>
        </div>
      </section>
    </SlideFrame>
  );
}
