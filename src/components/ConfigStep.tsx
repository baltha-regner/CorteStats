import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Columns3,
  Flame,
  Palette,
  RotateCcw,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  METRIC_DEFINITIONS,
  type ColumnMapping,
  type MatchMetadata,
  type MatchStats,
  type MetricKey,
  type ParsedDataset,
  type TacticalCountItem,
  type TagMapping,
  type TeamAssignment,
  type ThemeMode,
} from '../types';
import { hasHeatmapData } from '../utils/heatmap';
import {
  DEFAULT_CLUB_COLORS,
  isLightColor,
  normalizeHex,
  type ClubColorConfig,
  type ClubColorPreset,
} from '../utils/themePalette';
import { ClubColorsPanel } from './ClubColorsPanel';
import { HeatmapEditor } from './HeatmapEditor';

interface ConfigStepProps {
  dataset: ParsedDataset;
  metadata: MatchMetadata;
  mapping: TagMapping;
  teamAssignment: TeamAssignment;
  stats: MatchStats;
  theme: ThemeMode;
  appAccent: string;
  defaultColors: ClubColorConfig;
  fileCoordsCount: number;
  onMetadataChange: (patch: Partial<MatchMetadata>) => void;
  onToggleTag: (metric: MetricKey, category: string) => void;
  onAutoMap: () => void;
  onTeamAssignmentChange: (patch: Partial<TeamAssignment>) => void;
  onSwapTeams: () => void;
  onColumnMappingChange: (patch: Partial<ColumnMapping>) => void;
  onChangeAppAccent: (hex: string) => void;
  onApplyColorPreset: (preset: ClubColorPreset) => void;
  onSaveColorsAsDefault: () => void;
  onResetColorsToCat: () => void;
  onImportHeatmapFromFileCoords: () => void;
}

const COLUMN_FIELDS: Array<{
  key: keyof ColumnMapping;
  label: string;
  accent: string;
  allowEmpty: boolean;
}> = [
  { key: 'category', label: 'Evento / Categoría', accent: '#1A0B0D', allowEmpty: false },
  { key: 'team', label: 'Equipo', accent: '#E11D2E', allowEmpty: true },
  { key: 'time', label: 'Tiempo / Minuto', accent: '#1A0B0D', allowEmpty: true },
  { key: 'quarter', label: 'Cuarto (Q1–Q4)', accent: '#1A0B0D', allowEmpty: true },
  { key: 'execution', label: 'Ejecución', accent: '#E11D2E', allowEmpty: true },
  { key: 'outcome', label: 'Resultado', accent: '#22C55E', allowEmpty: true },
  { key: 'blockType', label: 'Tipo de Bloqueo', accent: '#EF4444', allowEmpty: true },
  { key: 'posX', label: 'Coordenada X (opc.)', accent: '#F97316', allowEmpty: true },
  { key: 'posY', label: 'Coordenada Y (opc.)', accent: '#F97316', allowEmpty: true },
];

function BreakdownPreviewCard({
  title,
  accent,
  total,
  items,
}: {
  title: string;
  accent: string;
  total: number;
  items: TacticalCountItem[];
}) {
  return (
    <div className="border border-[#1A0B0D]/20 bg-[#F8FAFC] p-3 dark:border-[#3D2227] dark:bg-[#14090B]">
      <div className="mb-2 flex items-center justify-between border-b border-[#1A0B0D]/12 pb-1.5 dark:border-[#3D2227]">
        <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1A0B0D] dark:text-[#F8FAFC]">
          <span
            className="inline-block h-2.5 w-2.5"
            style={{ backgroundColor: accent }}
          />
          {title}
        </span>
        <span className="text-[10px] font-bold text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
          {total} reg.
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-[11px] text-[#2A1518]/50 dark:text-slate-400/75">
          Sin datos detectados. Elegí la columna arriba si tu planilla lo
          incluye.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.slice(0, 6).map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
            >
              <span>{item.label}</span>
              <strong style={{ color: 'var(--cs-accent)' }}>{item.count}</strong>
              <span className="opacity-60">({item.pct}%)</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ConfigStep({
  dataset,
  metadata,
  mapping,
  teamAssignment,
  stats,
  theme,
  appAccent,
  defaultColors,
  fileCoordsCount,
  onMetadataChange,
  onToggleTag,
  onAutoMap,
  onTeamAssignmentChange,
  onSwapTeams,
  onColumnMappingChange,
  onChangeAppAccent,
  onApplyColorPreset,
  onSaveColorsAsDefault,
  onResetColorsToCat,
  onImportHeatmapFromFileCoords,
}: ConfigStepProps) {
  const [colorsExpanded, setColorsExpanded] = useState(false);
  const [heatmapExpanded, setHeatmapExpanded] = useState(false);

  const heatmapHasData = hasHeatmapData(metadata.heatmap);
  const heatmapPointsCount = metadata.heatmap?.points?.length ?? 0;
  const heatmapHasImage = Boolean(
    metadata.heatmap?.imageDataUrl || metadata.heatmap?.imageUrl
  );

  const teamAColor = normalizeHex(
    metadata.teamAColor,
    defaultColors.teamAColor ?? DEFAULT_CLUB_COLORS.teamAColor
  );
  const teamBColor = normalizeHex(
    metadata.teamBColor,
    defaultColors.teamBColor ?? DEFAULT_CLUB_COLORS.teamBColor
  );

  const countEventsForMetric = (metric: MetricKey) => {
    const set = new Set(mapping[metric]);
    return dataset.events.filter((ev) => set.has(ev.category)).length;
  };

  const hasTabularColumns = Boolean(
    dataset.columns && dataset.columns.length > 0 && dataset.columnMapping
  );

  return (
    <section
      id="paso-2"
      className="border-2 border-[#1A0B0D] bg-[#FFFFFF] shadow-[4px_4px_0px_#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F] dark:shadow-[4px_4px_0px_#080304]"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] px-6 py-4 dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#1A0B0D] text-xs font-bold tabular-nums-mono dark:border-white/40"
            style={{
              backgroundColor: 'var(--cs-accent)',
              color: 'var(--cs-accent-text)',
            }}
          >
            02
          </span>
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
              Configuración y mapeo rápido
            </h2>
            <p className="text-xs font-medium text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
              DATOS DEL PARTIDO · COLORES DEL CLUB · COLUMNAS · ETIQUETAS
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAutoMap}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[var(--cs-accent)] hover:text-[var(--cs-accent-text)] dark:border-[#55343A] dark:bg-[#1C0D10] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Auto-detectar etiquetas
        </button>
      </div>

      <div className="space-y-6 p-6">
        {/* Editable Match Fields */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Team A Name + Quick Color Swatch */}
          <div>
            <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
              <span
                className="inline-block h-2.5 w-2.5 border"
                style={{
                  backgroundColor: teamAColor,
                  borderColor: isLightColor(teamAColor) ? '#1A0B0D' : teamAColor,
                }}
              />
              Equipo A (Propio / Local)
            </span>
            <div className="flex items-stretch gap-1.5">
              <input
                type="text"
                value={metadata.teamAName}
                onChange={(e) => onMetadataChange({ teamAName: e.target.value })}
                placeholder="Ej: CAT"
                className="min-w-0 flex-1 border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-sm font-semibold text-[#1A0B0D] outline-none transition focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC] dark:placeholder:text-slate-500"
              />
              <label
                title={`Color de ${metadata.teamAName} (${teamAColor})`}
                className="relative inline-flex w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden border-[1.5px] border-[#1A0B0D] dark:border-slate-300"
                style={{ backgroundColor: teamAColor }}
              >
                <input
                  type="color"
                  value={teamAColor}
                  onChange={(e) =>
                    onMetadataChange({
                      teamAColor: e.target.value.toUpperCase(),
                    })
                  }
                  aria-label="Color Equipo A"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          {/* Team B Name + Quick Color Swatch */}
          <div>
            <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
              <span
                className="inline-block h-2.5 w-2.5 border"
                style={{
                  backgroundColor: teamBColor,
                  borderColor: isLightColor(teamBColor) ? '#1A0B0D' : teamBColor,
                }}
              />
              Equipo B (Visitante)
            </span>
            <div className="flex items-stretch gap-1.5">
              <input
                type="text"
                value={metadata.teamBName}
                onChange={(e) => onMetadataChange({ teamBName: e.target.value })}
                placeholder="Ej: Rival"
                className="min-w-0 flex-1 border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-sm font-semibold text-[#1A0B0D] outline-none transition focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC] dark:placeholder:text-slate-500"
              />
              <label
                title={`Color de ${metadata.teamBName} (${teamBColor})`}
                className="relative inline-flex w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden border-[1.5px] border-[#1A0B0D] dark:border-slate-300"
                style={{ backgroundColor: teamBColor }}
              >
                <input
                  type="color"
                  value={teamBColor}
                  onChange={(e) =>
                    onMetadataChange({
                      teamBColor: e.target.value.toUpperCase(),
                    })
                  }
                  aria-label="Color Equipo B"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          {/* Score Override */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
                Resultado final
              </span>
              {metadata.manualScoreOverride && (
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({
                      manualScoreOverride: false,
                      scoreA: stats.teamA.goals,
                      scoreB: stats.teamB.goals,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold uppercase tracking-wider hover:underline tabular-nums-mono"
                  style={{ color: 'var(--cs-accent)' }}
                >
                  <RotateCcw className="h-3 w-3" />
                  Auto ({stats.teamA.goals}–{stats.teamB.goals})
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={
                  metadata.manualScoreOverride
                    ? metadata.scoreA
                    : stats.teamA.goals
                }
                onChange={(e) =>
                  onMetadataChange({
                    manualScoreOverride: true,
                    scoreA: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-center text-sm font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
              />
              <span className="font-bold text-[#1A0B0D]/40 tabular-nums-mono dark:text-slate-500">
                –
              </span>
              <input
                type="number"
                min={0}
                value={
                  metadata.manualScoreOverride
                    ? metadata.scoreB
                    : stats.teamB.goals
                }
                onChange={(e) =>
                  onMetadataChange({
                    manualScoreOverride: true,
                    scoreB: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-center text-sm font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          {/* Tournament */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
              Torneo / Fecha
            </span>
            <input
              type="text"
              value={metadata.tournament}
              onChange={(e) => onMetadataChange({ tournament: e.target.value })}
              placeholder="Ej: METROPOLITANO A · FECHA 12"
              className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-sm font-semibold text-[#1A0B0D] outline-none transition focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
            />
          </label>

          {/* Match Date */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
              Fecha del partido
            </span>
            <input
              type="text"
              value={metadata.matchDate}
              onChange={(e) => onMetadataChange({ matchDate: e.target.value })}
              placeholder="Ej: 18 OCT 2026"
              className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-sm font-semibold text-[#1A0B0D] outline-none transition focus:border-[var(--cs-accent)] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
            />
          </label>

          {/* Footer Handle */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-slate-200">
              Handle de footer
            </span>
            <input
              type="text"
              value={metadata.footerHandle}
              onChange={(e) => onMetadataChange({ footerHandle: e.target.value })}
              placeholder="@corte.tactico"
              className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-sm font-semibold text-[#1A0B0D] outline-none transition focus:border-[var(--cs-accent)] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
            />
          </label>
        </div>

        {/* Collapsible Club & Team Colors Panel */}
        <div className="border-[1.5px] border-[#1A0B0D]/20 bg-[#F4F6F8] dark:border-[#3D2227] dark:bg-[#14090B]">
          <button
            type="button"
            onClick={() => setColorsExpanded((v) => !v)}
            aria-expanded={colorsExpanded}
            className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Palette
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--cs-accent)' }}
              />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-[#F8FAFC]">
                Colores del club y equipos
              </span>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-[#1A0B0D]/40"
                    style={{ backgroundColor: appAccent }}
                  />
                  APP
                </span>
                <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-[#1A0B0D]/40"
                    style={{ backgroundColor: teamAColor }}
                  />
                  A
                </span>
                <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-[#1A0B0D]/40"
                    style={{ backgroundColor: teamBColor }}
                  />
                  B
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
              {colorsExpanded ? 'Ocultar' : 'Cambiar colores / presets'}
              {colorsExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {colorsExpanded && (
            <div className="border-t border-[#1A0B0D]/15 p-4 dark:border-[#3D2227]">
              <ClubColorsPanel
                appAccent={appAccent}
                teamAColor={teamAColor}
                teamBColor={teamBColor}
                teamAName={metadata.teamAName}
                teamBName={metadata.teamBName}
                defaultColors={defaultColors}
                onChangeAppAccent={onChangeAppAccent}
                onChangeTeamAColor={(hex) =>
                  onMetadataChange({ teamAColor: hex })
                }
                onChangeTeamBColor={(hex) =>
                  onMetadataChange({ teamBColor: hex })
                }
                onApplyPreset={onApplyColorPreset}
                onSaveAsDefault={onSaveColorsAsDefault}
                onResetToCat={onResetColorsToCat}
              />
            </div>
          )}
        </div>

        {/* Collapsible Optional Heatmap Editor */}
        <div className="border-[1.5px] border-[#1A0B0D]/20 bg-[#F4F6F8] dark:border-[#3D2227] dark:bg-[#14090B]">
          <button
            type="button"
            onClick={() => setHeatmapExpanded((v) => !v)}
            aria-expanded={heatmapExpanded}
            className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Flame
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--cs-accent)' }}
              />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-[#F8FAFC]">
                Mapa de calor (opcional)
              </span>
              <span
                className={`border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider tabular-nums-mono ${
                  heatmapHasData
                    ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#15803D] dark:text-[#22C55E]'
                    : 'border-[#1A0B0D]/20 bg-white text-[#2A1518]/65 dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-300'
                }`}
              >
                {heatmapHasImage && heatmapPointsCount > 0
                  ? `Imagen + ${heatmapPointsCount} puntos`
                  : heatmapHasImage
                    ? 'Imagen lista'
                    : heatmapPointsCount > 0
                      ? `${heatmapPointsCount} puntos`
                      : fileCoordsCount > 0
                        ? `${fileCoordsCount} coord. X/Y detectadas`
                        : 'Sin cargar · listo para usar'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
              {heatmapExpanded ? 'Ocultar' : 'Subir imagen o marcar cancha'}
              {heatmapExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {heatmapExpanded && (
            <div className="border-t border-[#1A0B0D]/15 p-4 dark:border-[#3D2227]">
              <HeatmapEditor
                heatmap={metadata.heatmap}
                theme={theme}
                teamAName={metadata.teamAName}
                teamBName={metadata.teamBName}
                teamAColor={teamAColor}
                teamBColor={teamBColor}
                appAccent={appAccent}
                fileCoordsCount={fileCoordsCount}
                onChange={(next) => onMetadataChange({ heatmap: next })}
                onImportFromFileCoords={onImportHeatmapFromFileCoords}
              />
            </div>
          )}
        </div>

        {/* Manual Quarter-by-Quarter Goals Editor */}
        <div className="border-[1.5px] border-[#1A0B0D]/20 bg-[#F4F6F8] p-4 dark:border-[#3D2227] dark:bg-[#14090B]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#1A0B0D] tabular-nums-mono dark:text-[#F8FAFC]">
                Goles por cuarto (Q1–Q4)
              </span>
              <span className="text-[11px] text-[#2A1518]/65 dark:text-slate-400">
                Si tu planilla no trae minuto o cuarto, corregí los parciales
                acá (se reflejan en placas, PDF y VideoCAT).
              </span>
            </div>
            {metadata.manualGoalsByQuarter && (
              <button
                type="button"
                onClick={() =>
                  onMetadataChange({
                    manualGoalsByQuarter: undefined,
                    manualScoreOverride: false,
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1 border border-[var(--cs-accent)] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--cs-accent)] transition hover:bg-[var(--cs-accent)] hover:text-[var(--cs-accent-text)] tabular-nums-mono dark:bg-[#241216]"
              >
                <RotateCcw className="h-3 w-3" />
                Restaurar auto
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((qLabel, idx) => {
              const currA =
                metadata.manualGoalsByQuarter?.teamA ??
                stats.teamA.goalsByQuarter;
              const currB =
                metadata.manualGoalsByQuarter?.teamB ??
                stats.teamB.goalsByQuarter;

              const updateQuarterGoal = (side: 'teamA' | 'teamB', val: number) => {
                const nextA: [number, number, number, number] = [...currA];
                const nextB: [number, number, number, number] = [...currB];
                const safe = Math.max(0, Math.floor(Number.isFinite(val) ? val : 0));
                if (side === 'teamA') nextA[idx] = safe;
                else nextB[idx] = safe;
                onMetadataChange({
                  manualGoalsByQuarter: { teamA: nextA, teamB: nextB },
                  manualScoreOverride: true,
                  scoreA: nextA[0] + nextA[1] + nextA[2] + nextA[3],
                  scoreB: nextB[0] + nextB[1] + nextB[2] + nextB[3],
                });
              };

              return (
                <div
                  key={qLabel}
                  className="border border-[#1A0B0D]/20 bg-white p-2.5 dark:border-[#3D2227] dark:bg-[#241216]"
                >
                  <div className="mb-1.5 text-center text-[10px] font-extrabold tracking-[0.16em] text-[#2A1518]/70 tabular-nums-mono dark:text-slate-300">
                    {qLabel}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      aria-label={`Goles ${metadata.teamAName} en ${qLabel}`}
                      value={currA[idx]}
                      onChange={(e) =>
                        updateQuarterGoal('teamA', Number(e.target.value))
                      }
                      style={{
                        borderColor: isLightColor(teamAColor)
                          ? '#1A0B0D'
                          : teamAColor,
                      }}
                      className="w-full border-[1.5px] bg-[#F8FAFC] px-1.5 py-1 text-center text-xs font-bold text-[#1A0B0D] outline-none tabular-nums-mono dark:bg-[#14090B] dark:text-[#F8FAFC]"
                    />
                    <span className="text-xs font-bold text-[#1A0B0D]/35 dark:text-slate-500">
                      –
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      aria-label={`Goles ${metadata.teamBName} en ${qLabel}`}
                      value={currB[idx]}
                      onChange={(e) =>
                        updateQuarterGoal('teamB', Number(e.target.value))
                      }
                      style={{
                        borderColor: isLightColor(teamBColor)
                          ? '#1A0B0D'
                          : teamBColor,
                      }}
                      className="w-full border-[1.5px] bg-[#F8FAFC] px-1.5 py-1 text-center text-xs font-bold text-[#1A0B0D] outline-none tabular-nums-mono dark:bg-[#14090B] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column Mapping for Excel / CSV spreadsheets */}
        {hasTabularColumns && dataset.columns && dataset.columnMapping && (
          <div className="border-t-[1.5px] border-[#1A0B0D]/15 pt-5 dark:border-[#3D2227]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Columns3
                  className="h-4 w-4"
                  style={{ color: 'var(--cs-accent)' }}
                />
                <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#1A0B0D] dark:text-[#F8FAFC]">
                  Mapeo de columnas de tu planilla
                </h3>
              </div>
              <span className="text-[11px] text-[#2A1518]/65 dark:text-slate-400">
                Ajustá qué columna corresponde a <strong>Ejecución</strong>,{' '}
                <strong>Resultado</strong> y <strong>Tipo de Bloqueo</strong>.
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COLUMN_FIELDS.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#2A1518]/75 tabular-nums-mono dark:text-slate-300">
                    <span
                      className="inline-block h-2 w-2"
                      style={{ backgroundColor: field.accent }}
                    />
                    {field.label}
                  </span>
                  <select
                    value={dataset.columnMapping?.[field.key] ?? ''}
                    onChange={(e) =>
                      onColumnMappingChange({ [field.key]: e.target.value })
                    }
                    className="w-full border-[1.5px] border-[#1A0B0D]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
                  >
                    {field.allowEmpty && <option value="">(No usar)</option>}
                    {dataset.columns?.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            {/* Live Preview of how CorteStats reads Execution, Outcome & Block Type */}
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <BreakdownPreviewCard
                title="Ejecución"
                accent={appAccent}
                total={stats.tacticalBreakdown.totalWithExecution}
                items={stats.tacticalBreakdown.executions}
              />
              <BreakdownPreviewCard
                title="Resultado"
                accent="#22C55E"
                total={stats.tacticalBreakdown.totalWithOutcome}
                items={stats.tacticalBreakdown.outcomes}
              />
              <BreakdownPreviewCard
                title="Tipo de Bloqueo"
                accent="#EF4444"
                total={stats.tacticalBreakdown.totalWithBlockType}
                items={stats.tacticalBreakdown.blockTypes}
              />
            </div>

            {stats.teamA.recoveries + stats.teamA.turnovers > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#1A0B0D]/20 bg-[#F4F6F8] px-3.5 py-2.5 text-[11px] font-bold tabular-nums-mono dark:border-[#3D2227] dark:bg-[#14090B]">
                <span className="uppercase tracking-wider text-[#1A0B0D] dark:text-[#F8FAFC]">
                  Posesión · Equipo propio ({metadata.teamAName})
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#16A34A] dark:text-[#22C55E]">
                    RECUP: {stats.teamA.recoveries}
                  </span>
                  <span className="text-[#DC2626] dark:text-[#EF4444]">
                    PÉRD: {stats.teamA.turnovers}
                  </span>
                  <span className="border border-[#1A0B0D]/25 bg-white px-2 py-0.5 text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]">
                    BAL:{' '}
                    {stats.teamA.possessionBalance > 0
                      ? `+${stats.teamA.possessionBalance}`
                      : stats.teamA.possessionBalance}{' '}
                    ({stats.teamA.recoveryRate}%)
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Team Assignment Bar (when CSV/XML/XLSX contains team values) */}
        {dataset.uniqueTeams.length > 0 && (
          <div className="flex flex-wrap items-end gap-3 border-[1.5px] border-[#1A0B0D]/20 bg-[#F4F6F8] p-4 dark:border-[#3D2227] dark:bg-[#14090B]">
            <div className="min-w-[200px] flex-1">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.14em] text-[#2A1518]/65 tabular-nums-mono dark:text-slate-400">
                Valor en archivo → Equipo A
              </span>
              <select
                value={teamAssignment.teamA}
                onChange={(e) =>
                  onTeamAssignmentChange({ teamA: e.target.value })
                }
                className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
              >
                {dataset.uniqueTeams.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onSwapTeams}
              title="Intercambiar equipos y colores"
              className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)] dark:hover:bg-[var(--cs-accent)] dark:hover:text-[var(--cs-accent-text)]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Invertir
            </button>

            <div className="min-w-[200px] flex-1">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.14em] text-[#2A1518]/65 tabular-nums-mono dark:text-slate-400">
                Valor en archivo → Equipo B
              </span>
              <select
                value={teamAssignment.teamB}
                onChange={(e) =>
                  onTeamAssignmentChange({ teamB: e.target.value })
                }
                className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
              >
                <option value="">(Sin asignar)</option>
                {dataset.uniqueTeams.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Metric Mapping Grid */}
        <div className="border-t-[1.5px] border-[#1A0B0D]/15 pt-5 dark:border-[#3D2227]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Tag
                className="h-4 w-4 text-[#1A0B0D] dark:text-slate-200"
                style={{ color: 'var(--cs-accent)' }}
              />
              <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#1A0B0D] dark:text-[#F8FAFC]">
                Mapeo de etiquetas del archivo
              </h3>
            </div>

            {/* Quarter Chart Series Selector */}
            <div className="flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5 text-[#2A1518]/60 dark:text-slate-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                Placa 3:
              </span>
              <div className="inline-flex border-[1.5px] border-[#1A0B0D] bg-white dark:border-[#55343A] dark:bg-[#14090B]">
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'entries' })
                  }
                  className={`cursor-pointer px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                    metadata.quartersMetric === 'entries'
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                      : 'text-[#1A0B0D] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
                  }`}
                >
                  Ingresos al Área
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'actions' })
                  }
                  className={`cursor-pointer border-l border-[#1A0B0D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-[#55343A] ${
                    metadata.quartersMetric === 'actions'
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                      : 'text-[#1A0B0D] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
                  }`}
                >
                  Acciones Totales
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'possession' })
                  }
                  className={`cursor-pointer border-l border-[#1A0B0D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-[#55343A] ${
                    metadata.quartersMetric === 'possession'
                      ? 'bg-[#22C55E] text-[#1A0B0D]'
                      : 'text-[#1A0B0D] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
                  }`}
                >
                  Recup. vs Pérd.
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {METRIC_DEFINITIONS.map((metric) => {
              const selected = mapping[metric.key];
              const count = countEventsForMetric(metric.key);

              return (
                <div
                  key={metric.key}
                  className="grid gap-3 border-[1.5px] border-[#1A0B0D]/20 bg-white p-3.5 dark:border-[#3D2227] dark:bg-[#241216] lg:grid-cols-[230px_1fr_92px] lg:items-center"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-1 inline-block h-3 w-3 shrink-0 border border-[#1A0B0D] dark:border-slate-300"
                      style={{ backgroundColor: metric.accent }}
                    />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
                        {metric.label}
                      </div>
                      <div className="text-[11px] leading-snug text-[#2A1518]/60 dark:text-slate-400">
                        {metric.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {dataset.uniqueCategories.map((category) => {
                      const isActive = selected.includes(category);
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => onToggleTag(metric.key, category)}
                          className={`cursor-pointer border px-2.5 py-1 text-[11px] font-semibold transition tabular-nums-mono ${
                            isActive
                              ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-white/50'
                              : 'border-[#1A0B0D]/25 bg-[#F4F6F8] text-[#2A1518]/75 hover:border-[#1A0B0D] hover:text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-300 dark:hover:border-[var(--cs-accent)] dark:hover:text-white'
                          }`}
                        >
                          {isActive ? '✓ ' : '+ '}
                          {category}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1A0B0D]/10 pt-2 dark:border-[#3D2227] lg:justify-end lg:border-t-0 lg:pt-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/50 dark:text-slate-400 lg:hidden">
                      Coincidencias
                    </span>
                    <span className="border border-[#1A0B0D]/20 bg-[#F4F6F8] px-2 py-1 text-xs font-bold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]">
                      {count} ev.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
