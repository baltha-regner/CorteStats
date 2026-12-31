import { useMemo, type MouseEvent } from 'react';
import type {
  HeatmapPointCategory,
  HeatmapTeamSide,
  MatchHeatmap,
  ThemeMode,
} from '../types';
import {
  computeHeatmapZones,
  filterHeatmapPoints,
  HEATMAP_CATEGORY_MAP,
  isValidHttpImageUrl,
  isValidImageDataUrl,
  renderHeatmapOverlayDataUrl,
} from '../utils/heatmap';
import { getSlidePalette } from './slides/slideTheme';

interface PitchHeatmapProps {
  heatmap?: MatchHeatmap | null;
  theme: ThemeMode;
  teamAName: string;
  teamBName: string;
  teamAColor?: string;
  teamBColor?: string;
  appAccent?: string;
  teamFilter?: 'all' | HeatmapTeamSide;
  categoryFilter?: 'all' | HeatmapPointCategory;
  showPoints?: boolean;
  interactive?: boolean;
  onPitchClick?: (x: number, y: number) => void;
  compact?: boolean;
  showZones?: boolean;
  forceMode?: 'auto' | 'points' | 'image';
}

export function PitchHeatmap({
  heatmap,
  theme,
  teamAName,
  teamBName,
  teamAColor,
  teamBColor,
  appAccent,
  teamFilter = 'all',
  categoryFilter = 'all',
  showPoints = true,
  interactive = false,
  onPitchClick,
  compact = false,
  showZones = true,
  forceMode = 'auto',
}: PitchHeatmapProps) {
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor,
    teamBColor,
  });

  const externalImageSrc =
    heatmap?.imageDataUrl && isValidImageDataUrl(heatmap.imageDataUrl)
      ? heatmap.imageDataUrl
      : heatmap?.imageUrl && isValidHttpImageUrl(heatmap.imageUrl)
        ? heatmap.imageUrl
        : null;

  const filteredPoints = useMemo(
    () => filterHeatmapPoints(heatmap?.points, teamFilter, categoryFilter),
    [heatmap?.points, teamFilter, categoryFilter]
  );

  const hasPoints = Boolean(heatmap?.points && heatmap.points.length > 0);
  const renderAsImage =
    !interactive &&
    Boolean(externalImageSrc) &&
    (forceMode === 'image' || (forceMode === 'auto' && !hasPoints));

  const overlayDataUrl = useMemo(() => {
    if (renderAsImage || filteredPoints.length === 0) return null;
    return renderHeatmapOverlayDataUrl(filteredPoints, 140, 74);
  }, [renderAsImage, filteredPoints]);

  const attackDirection = heatmap?.attackDirection === 'left' ? 'left' : 'right';
  const zones = useMemo(
    () => computeHeatmapZones(filteredPoints, attackDirection),
    [filteredPoints, attackDirection]
  );

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onPitchClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Account for viewBox 0..420 x 0..220 with pitch rect x=14..406 y=12..208
    const vx = ((e.clientX - rect.left) / rect.width) * 420;
    const vy = ((e.clientY - rect.top) / rect.height) * 220;

    const px = Math.max(0, Math.min(100, ((vx - 14) / 392) * 100));
    const py = Math.max(0, Math.min(100, ((vy - 12) / 196) * 100));
    onPitchClick(Math.round(px * 10) / 10, Math.round(py * 10) / 10);
  };

  if (renderAsImage && externalImageSrc) {
    return (
      <div className="flex w-full flex-col gap-[10px]">
        <div
          className="relative flex w-full items-center justify-center overflow-hidden border-[1.5px] p-[8px]"
          style={{
            borderColor: palette.borderStrong,
            backgroundColor: palette.pitchBg,
          }}
        >
          <img
            src={externalImageSrc}
            alt={heatmap?.title || 'Mapa de calor'}
            className={`w-full object-contain ${
              compact ? 'max-h-[280px]' : 'max-h-[420px]'
            }`}
            crossOrigin="anonymous"
          />
        </div>
        {heatmap?.note && (
          <p
            className="text-center text-[11px] font-medium"
            style={{ color: palette.textSecondary }}
          >
            {heatmap.note}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-[10px]">
      <div
        className="relative w-full overflow-hidden border-[1.5px] p-[6px]"
        style={{
          borderColor: palette.borderStrong,
          backgroundColor: palette.pitchBg,
        }}
      >
        <svg
          viewBox="0 0 420 220"
          className={`block h-auto w-full ${interactive ? 'cursor-crosshair' : ''}`}
          role={interactive ? 'button' : 'img'}
          aria-label={heatmap?.title || 'Mapa de calor en cancha de hockey'}
          onClick={handleSvgClick}
        >
          {/* Pitch surface */}
          <rect
            x="14"
            y="12"
            width="392"
            height="196"
            fill={theme === 'dark' ? '#170B0E' : '#F8FAFC'}
          />

          {/* Subtle turf stripe grid */}
          {Array.from({ length: 8 }).map((_, i) => (
            <rect
              key={i}
              x={14 + i * 49}
              y="12"
              width="49"
              height="196"
              fill={
                i % 2 === 0
                  ? theme === 'dark'
                    ? 'rgba(255,255,255,0.015)'
                    : 'rgba(26,11,13,0.022)'
                  : 'transparent'
              }
            />
          ))}

          {/* Third divider guides */}
          <line
            x1={14 + 392 / 3}
            y1="12"
            x2={14 + 392 / 3}
            y2="208"
            stroke={palette.pitchLine}
            strokeOpacity="0.1"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <line
            x1={14 + (392 * 2) / 3}
            y1="12"
            x2={14 + (392 * 2) / 3}
            y2="208"
            stroke={palette.pitchLine}
            strokeOpacity="0.1"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {/* Thermal density PNG overlay */}
          {overlayDataUrl && (
            <image
              href={overlayDataUrl}
              x="14"
              y="12"
              width="392"
              height="196"
              preserveAspectRatio="none"
              style={{ imageRendering: 'auto', opacity: 0.9 }}
            />
          )}

          {/* Field hockey boundary & official lines (drawn crisp ABOVE thermal overlay) */}
          <rect
            x="14"
            y="12"
            width="392"
            height="196"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1.8"
            strokeOpacity="0.9"
          />
          {/* Goals */}
          <rect
            x="6"
            y="95"
            width="8"
            height="30"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1.4"
          />
          <rect
            x="406"
            y="95"
            width="8"
            height="30"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1.4"
          />
          {/* Center line */}
          <line
            x1="210"
            y1="12"
            x2="210"
            y2="208"
            stroke={palette.pitchLine}
            strokeWidth="1.3"
            strokeOpacity="0.82"
          />
          {/* 23m dashed lines */}
          <line
            x1="112"
            y1="12"
            x2="112"
            y2="208"
            stroke={palette.pitchLine}
            strokeWidth="1.1"
            strokeOpacity="0.65"
            strokeDasharray="5 4"
          />
          <line
            x1="308"
            y1="12"
            x2="308"
            y2="208"
            stroke={palette.pitchLine}
            strokeWidth="1.1"
            strokeOpacity="0.65"
            strokeDasharray="5 4"
          />
          {/* Left shooting circle (D) + 5m dotted arc */}
          <path
            d="M 14 58 A 52 52 0 0 1 14 162"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1.5"
            strokeOpacity="0.9"
          />
          <path
            d="M 14 42 A 68 68 0 0 1 14 178"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="3 4"
          />
          {/* Right shooting circle (D) + 5m dotted arc */}
          <path
            d="M 406 58 A 52 52 0 0 0 406 162"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1.5"
            strokeOpacity="0.9"
          />
          <path
            d="M 406 42 A 68 68 0 0 0 406 178"
            fill="none"
            stroke={palette.pitchLine}
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="3 4"
          />
          {/* Penalty spots & center mark */}
          <circle cx="42" cy="110" r="2.2" fill={palette.pitchLine} />
          <circle cx="378" cy="110" r="2.2" fill={palette.pitchLine} />
          <circle cx="210" cy="110" r="2.6" fill={palette.pitchLine} />

          {/* Optional individual plotted points */}
          {showPoints &&
            filteredPoints.map((pt, idx) => {
              const cx = 14 + (pt.x / 100) * 392;
              const cy = 12 + (pt.y / 100) * 196;
              const isRival = pt.team === 'rival';
              const catMeta =
                HEATMAP_CATEGORY_MAP[pt.category ?? 'general'];
              const fill = isRival ? palette.teamB : catMeta.color;
              const isGoal = pt.category === 'goal';
              return (
                <g key={`${idx}-${pt.x}-${pt.y}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isGoal ? 4.8 : 3.2}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={isGoal ? 1.5 : 1}
                    fillOpacity={isGoal ? 0.98 : 0.88}
                  />
                </g>
              );
            })}

          {/* Attack direction indicator */}
          <g opacity="0.72">
            {attackDirection === 'right' ? (
              <>
                <line
                  x1="176"
                  y1="215"
                  x2="244"
                  y2="215"
                  stroke={palette.accentReadable}
                  strokeWidth="1.4"
                />
                <polygon
                  points="248,215 241,212 241,218"
                  fill={palette.accentReadable}
                />
              </>
            ) : (
              <>
                <line
                  x1="176"
                  y1="215"
                  x2="244"
                  y2="215"
                  stroke={palette.accentReadable}
                  strokeWidth="1.4"
                />
                <polygon
                  points="172,215 179,212 179,218"
                  fill={palette.accentReadable}
                />
              </>
            )}
          </g>
        </svg>

        {interactive && filteredPoints.length === 0 && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-xs font-bold uppercase tracking-wider"
            style={{ color: palette.textMuted }}
          >
            Hacé clic en cualquier sector de la cancha para marcar puntos
          </div>
        )}
      </div>

      {/* Thermal legend + Team pill summary */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold tracking-[0.08em] tabular-nums-mono"
        style={{ color: palette.textSecondary }}
      >
        <div className="flex items-center gap-[8px]">
          <span>BAJA</span>
          <span
            className="inline-block h-[7px] w-[72px] border"
            style={{
              borderColor: palette.borderMedium,
              background:
                'linear-gradient(90deg, #0EA5E9 0%, #22C55E 32%, #FACC15 58%, #F97316 80%, #E11D2E 100%)',
            }}
          />
          <span>ALTA</span>
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <span>
            {filteredPoints.length}{' '}
            {filteredPoints.length === 1 ? 'PUNTO' : 'PUNTOS'}
          </span>
          <span>
            {teamFilter === 'cat'
              ? teamAName.toUpperCase()
              : teamFilter === 'rival'
                ? teamBName.toUpperCase()
                : `${teamAName} / ${teamBName}`.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Territorial 3-Zone Breakdown Strip */}
      {showZones && zones.total > 0 && (
        <div
          className="grid grid-cols-3 border-[1.5px]"
          style={{
            borderColor: palette.borderMedium,
            backgroundColor: palette.subCardBg,
          }}
        >
          {[
            {
              label: 'DEFENSIVA',
              pct: zones.defensivePct,
              count: zones.defensiveCount,
            },
            {
              label: 'MEDIOCAMPO',
              pct: zones.midfieldPct,
              count: zones.midfieldCount,
            },
            {
              label: 'OFENSIVA',
              pct: zones.attackingPct,
              count: zones.attackingCount,
              highlight: true,
            },
          ].map((z, idx) => (
            <div
              key={z.label}
              className={`flex flex-col items-center justify-center ${
                compact ? 'py-[6px]' : 'py-[9px]'
              }`}
              style={{
                borderLeft: idx > 0 ? `1px solid ${palette.borderLight}` : 'none',
                backgroundColor: z.highlight ? palette.teamATotalBg : undefined,
              }}
            >
              <span
                className="text-[9px] font-bold tracking-[0.14em] tabular-nums-mono"
                style={{ color: palette.textMuted }}
              >
                {z.label}
              </span>
              <span
                className={`mt-[2px] font-bold leading-none tabular-nums-mono ${
                  compact ? 'text-[16px]' : 'text-[20px]'
                }`}
                style={{ color: palette.textPrimary }}
              >
                {z.pct}%{' '}
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: palette.textSecondary }}
                >
                  ({z.count})
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      {heatmap?.note && !interactive && (
        <p
          className="text-center text-[11px] font-medium"
          style={{ color: palette.textSecondary }}
        >
          {heatmap.note}
        </p>
      )}
    </div>
  );
}
