import {
  ArrowLeftRight,
  BarChart3,
  Columns3,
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
} from '../types';

interface ConfigStepProps {
  dataset: ParsedDataset;
  metadata: MatchMetadata;
  mapping: TagMapping;
  teamAssignment: TeamAssignment;
  stats: MatchStats;
  onMetadataChange: (patch: Partial<MatchMetadata>) => void;
  onToggleTag: (metric: MetricKey, category: string) => void;
  onAutoMap: () => void;
  onTeamAssignmentChange: (patch: Partial<TeamAssignment>) => void;
  onSwapTeams: () => void;
  onColumnMappingChange: (patch: Partial<ColumnMapping>) => void;
}

const COLUMN_FIELDS: Array<{
  key: keyof ColumnMapping;
  label: string;
  accent: string;
  allowEmpty: boolean;
}> = [
  { key: 'category', label: 'Evento / Categoría', accent: '#0A192F', allowEmpty: false },
  { key: 'team', label: 'Equipo', accent: '#38BDF8', allowEmpty: true },
  { key: 'time', label: 'Tiempo / Minuto', accent: '#0A192F', allowEmpty: true },
  { key: 'quarter', label: 'Cuarto (Q1–Q4)', accent: '#0A192F', allowEmpty: true },
  { key: 'execution', label: 'Ejecución', accent: '#38BDF8', allowEmpty: true },
  { key: 'outcome', label: 'Resultado', accent: '#22C55E', allowEmpty: true },
  { key: 'blockType', label: 'Tipo de Bloqueo', accent: '#EF4444', allowEmpty: true },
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
    <div className="border border-[#0A192F]/20 bg-[#F8FAFC] p-3 dark:border-slate-700 dark:bg-[#091426]">
      <div className="mb-2 flex items-center justify-between border-b border-[#0A192F]/12 pb-1.5 dark:border-slate-700">
        <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0A192F] dark:text-[#F8FAFC]">
          <span
            className="inline-block h-2.5 w-2.5"
            style={{ backgroundColor: accent }}
          />
          {title}
        </span>
        <span className="text-[10px] font-bold text-[#0F172A]/60 tabular-nums-mono dark:text-slate-400">
          {total} reg.
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-[11px] text-[#0F172A]/50 dark:text-slate-500">
          Sin datos detectados. Elegí la columna arriba si tu planilla lo
          incluye.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.slice(0, 6).map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 border border-[#0A192F]/20 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0A192F] tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-slate-200"
            >
              <span>{item.label}</span>
              <strong className="text-[#38BDF8]">{item.count}</strong>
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
  onMetadataChange,
  onToggleTag,
  onAutoMap,
  onTeamAssignmentChange,
  onSwapTeams,
  onColumnMappingChange,
}: ConfigStepProps) {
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
      className="border-2 border-[#0A192F] bg-[#F8FAFC] shadow-[4px_4px_0px_#0A192F] dark:border-[#38BDF8]/45 dark:bg-[#0A192F] dark:shadow-[4px_4px_0px_#020617]"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#0A192F] bg-[#F4F6F8] px-6 py-4 dark:border-[#38BDF8]/35 dark:bg-[#0D203B]">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#0A192F] bg-[#0A192F] text-xs font-bold text-white tabular-nums-mono dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F]">
            02
          </span>
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-[#0A192F] dark:text-[#F8FAFC]">
              Configuración y mapeo rápido
            </h2>
            <p className="text-xs font-medium text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
              DATOS DEL PARTIDO · COLUMNAS EXCEL/CSV · ETIQUETAS
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAutoMap}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#0A192F] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#38BDF8] dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0A192F]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Auto-detectar etiquetas
        </button>
      </div>

      <div className="space-y-6 p-6">
        {/* Editable Match Fields */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Team A Name */}
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
              <span className="inline-block h-2.5 w-2.5 bg-[#38BDF8]" />
              Equipo A (Propio / Local)
            </span>
            <input
              type="text"
              value={metadata.teamAName}
              onChange={(e) => onMetadataChange({ teamAName: e.target.value })}
              placeholder="Ej: Lomas Athletic"
              className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-sm font-semibold text-[#0A192F] outline-none transition focus:border-[#38BDF8] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:placeholder:text-slate-500"
            />
          </label>

          {/* Team B Name */}
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
              <span className="inline-block h-2.5 w-2.5 bg-[#EF4444]" />
              Equipo B (Visitante)
            </span>
            <input
              type="text"
              value={metadata.teamBName}
              onChange={(e) => onMetadataChange({ teamBName: e.target.value })}
              placeholder="Ej: GEBA"
              className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-sm font-semibold text-[#0A192F] outline-none transition focus:border-[#EF4444] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:placeholder:text-slate-500"
            />
          </label>

          {/* Score Override */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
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
                  className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] hover:underline tabular-nums-mono"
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
                className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-center text-sm font-bold text-[#0A192F] outline-none focus:border-[#38BDF8] tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
              />
              <span className="font-bold text-[#0A192F]/40 tabular-nums-mono dark:text-slate-500">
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
                className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-center text-sm font-bold text-[#0A192F] outline-none focus:border-[#EF4444] tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          {/* Tournament */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
              Torneo / Fecha
            </span>
            <input
              type="text"
              value={metadata.tournament}
              onChange={(e) => onMetadataChange({ tournament: e.target.value })}
              placeholder="Ej: METROPOLITANO A · FECHA 12"
              className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-sm font-semibold text-[#0A192F] outline-none transition focus:border-[#0A192F] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:focus:border-[#38BDF8]"
            />
          </label>

          {/* Match Date */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
              Fecha del partido
            </span>
            <input
              type="text"
              value={metadata.matchDate}
              onChange={(e) => onMetadataChange({ matchDate: e.target.value })}
              placeholder="Ej: 18 OCT 2026"
              className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-sm font-semibold text-[#0A192F] outline-none transition focus:border-[#0A192F] tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:focus:border-[#38BDF8]"
            />
          </label>

          {/* Footer Handle */}
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-slate-200">
              Handle de footer
            </span>
            <input
              type="text"
              value={metadata.footerHandle}
              onChange={(e) => onMetadataChange({ footerHandle: e.target.value })}
              placeholder="@corte.tactico"
              className="w-full border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-2 text-sm font-semibold text-[#0A192F] outline-none transition focus:border-[#0A192F] tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:focus:border-[#38BDF8]"
            />
          </label>
        </div>

        {/* Manual Quarter-by-Quarter Goals Editor */}
        <div className="border-[1.5px] border-[#0A192F]/20 bg-[#F4F6F8] p-4 dark:border-slate-700 dark:bg-[#091426]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0A192F] tabular-nums-mono dark:text-[#F8FAFC]">
                Goles por cuarto (Q1–Q4)
              </span>
              <span className="text-[11px] text-[#0F172A]/60 dark:text-slate-400">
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
                className="inline-flex cursor-pointer items-center gap-1 border border-[#38BDF8] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] transition hover:bg-[#38BDF8] hover:text-[#0A192F] tabular-nums-mono dark:bg-[#0F1E36]"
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
                  className="border border-[#0A192F]/20 bg-white p-2.5 dark:border-slate-700 dark:bg-[#0F1E36]"
                >
                  <div className="mb-1.5 text-center text-[10px] font-extrabold tracking-[0.16em] text-[#0F172A]/70 tabular-nums-mono dark:text-slate-300">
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
                      className="w-full border border-[#38BDF8]/70 bg-[#F8FAFC] px-1.5 py-1 text-center text-xs font-bold text-[#0A192F] outline-none focus:border-[#38BDF8] tabular-nums-mono dark:bg-[#091426] dark:text-[#F8FAFC]"
                    />
                    <span className="text-xs font-bold text-[#0A192F]/35 dark:text-slate-500">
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
                      className="w-full border border-[#EF4444]/70 bg-[#F8FAFC] px-1.5 py-1 text-center text-xs font-bold text-[#0A192F] outline-none focus:border-[#EF4444] tabular-nums-mono dark:bg-[#091426] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column Mapping for Excel / CSV spreadsheets */}
        {hasTabularColumns && dataset.columns && dataset.columnMapping && (
          <div className="border-t-[1.5px] border-[#0A192F]/15 pt-5 dark:border-slate-700">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Columns3 className="h-4 w-4 text-[#38BDF8]" />
                <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0A192F] dark:text-[#F8FAFC]">
                  Mapeo de columnas de tu planilla
                </h3>
              </div>
              <span className="text-[11px] text-[#0F172A]/60 dark:text-slate-400">
                Ajustá qué columna corresponde a <strong>Ejecución</strong>,{' '}
                <strong>Resultado</strong> y <strong>Tipo de Bloqueo</strong>.
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COLUMN_FIELDS.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0F172A]/75 tabular-nums-mono dark:text-slate-300">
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
                    className="w-full border-[1.5px] border-[#0A192F]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A192F] outline-none focus:border-[#38BDF8] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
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
                accent="#38BDF8"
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#0A192F]/20 bg-[#F4F6F8] px-3.5 py-2.5 text-[11px] font-bold tabular-nums-mono dark:border-slate-700 dark:bg-[#091426]">
                <span className="uppercase tracking-wider text-[#0A192F] dark:text-[#F8FAFC]">
                  Posesión · Equipo propio ({metadata.teamAName})
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#16A34A] dark:text-[#22C55E]">
                    RECUP: {stats.teamA.recoveries}
                  </span>
                  <span className="text-[#DC2626] dark:text-[#EF4444]">
                    PÉRD: {stats.teamA.turnovers}
                  </span>
                  <span
                    className="border border-[#0A192F]/25 bg-white px-2 py-0.5 text-[#0A192F] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
                  >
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
          <div className="flex flex-wrap items-end gap-3 border-[1.5px] border-[#0A192F]/20 bg-[#F4F6F8] p-4 dark:border-slate-700 dark:bg-[#091426]">
            <div className="min-w-[200px] flex-1">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F172A]/65 tabular-nums-mono dark:text-slate-400">
                Valor en archivo → Equipo A
              </span>
              <select
                value={teamAssignment.teamA}
                onChange={(e) =>
                  onTeamAssignmentChange({ teamA: e.target.value })
                }
                className="w-full border-[1.5px] border-[#0A192F]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A192F] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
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
              title="Intercambiar equipos"
              className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 border-[1.5px] border-[#0A192F] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0A192F]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Invertir
            </button>

            <div className="min-w-[200px] flex-1">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F172A]/65 tabular-nums-mono dark:text-slate-400">
                Valor en archivo → Equipo B
              </span>
              <select
                value={teamAssignment.teamB}
                onChange={(e) =>
                  onTeamAssignmentChange({ teamB: e.target.value })
                }
                className="w-full border-[1.5px] border-[#0A192F]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A192F] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#F8FAFC]"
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
        <div className="border-t-[1.5px] border-[#0A192F]/15 pt-5 dark:border-slate-700">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#0A192F] dark:text-[#38BDF8]" />
              <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0A192F] dark:text-[#F8FAFC]">
                Mapeo de etiquetas del archivo
              </h3>
            </div>

            {/* Quarter Chart Series Selector */}
            <div className="flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5 text-[#0F172A]/60 dark:text-slate-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
                Placa 3:
              </span>
              <div className="inline-flex border-[1.5px] border-[#0A192F] bg-white dark:border-slate-500 dark:bg-[#091426]">
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'entries' })
                  }
                  className={`cursor-pointer px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                    metadata.quartersMetric === 'entries'
                      ? 'bg-[#0A192F] text-white dark:bg-[#38BDF8] dark:text-[#0A192F]'
                      : 'text-[#0A192F] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#0F1E36]'
                  }`}
                >
                  Ingresos al Área
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'actions' })
                  }
                  className={`cursor-pointer border-l border-[#0A192F] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-slate-500 ${
                    metadata.quartersMetric === 'actions'
                      ? 'bg-[#0A192F] text-white dark:bg-[#38BDF8] dark:text-[#0A192F]'
                      : 'text-[#0A192F] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#0F1E36]'
                  }`}
                >
                  Acciones Totales
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onMetadataChange({ quartersMetric: 'possession' })
                  }
                  className={`cursor-pointer border-l border-[#0A192F] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-slate-500 ${
                    metadata.quartersMetric === 'possession'
                      ? 'bg-[#0A192F] text-white dark:bg-[#22C55E] dark:text-[#0A192F]'
                      : 'text-[#0A192F] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#0F1E36]'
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
                  className="grid gap-3 border-[1.5px] border-[#0A192F]/20 bg-white p-3.5 dark:border-slate-700 dark:bg-[#0F1E36] lg:grid-cols-[230px_1fr_92px] lg:items-center"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-1 inline-block h-3 w-3 shrink-0 border border-[#0A192F] dark:border-slate-300"
                      style={{ backgroundColor: metric.accent }}
                    />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#0A192F] dark:text-[#F8FAFC]">
                        {metric.label}
                      </div>
                      <div className="text-[11px] leading-snug text-[#0F172A]/60 dark:text-slate-400">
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
                              ? 'border-[#0A192F] bg-[#0A192F] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F]'
                              : 'border-[#0A192F]/25 bg-[#F4F6F8] text-[#0F172A]/75 hover:border-[#0A192F] hover:text-[#0A192F] dark:border-slate-600 dark:bg-[#091426] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-white'
                          }`}
                        >
                          {isActive ? '✓ ' : '+ '}
                          {category}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#0A192F]/10 pt-2 dark:border-slate-700 lg:justify-end lg:border-t-0 lg:pt-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F172A]/50 dark:text-slate-400 lg:hidden">
                      Coincidencias
                    </span>
                    <span className="border border-[#0A192F]/20 bg-[#F4F6F8] px-2 py-1 text-xs font-bold text-[#0A192F] tabular-nums-mono dark:border-slate-600 dark:bg-[#091426] dark:text-[#F8FAFC]">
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
