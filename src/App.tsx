import { useEffect, useMemo, useState } from 'react';
import { Check, Layers3, Moon, Palette, Sun, X } from 'lucide-react';
import { ClubColorsPanel } from './components/ClubColorsPanel';
import { ConfigStep } from './components/ConfigStep';
import { MatchArchiveBar } from './components/MatchArchiveBar';
import { PreviewExportStep } from './components/PreviewExportStep';
import { UploadStep } from './components/UploadStep';
import { VideoCatPublishModal } from './components/VideoCatPublishModal';
import { SAMPLE_MATCH_CSV } from './data/sampleMatch';
import { isFirebaseConfigured } from './lib/firebase';
import {
  DEFAULT_VIDEOCAT_TEAMS,
  deleteVideoCatMatch,
  restoreCorteStatsFromVideoCat,
  subscribeVideoCatAuth,
  subscribeVideoCatMatches,
  subscribeVideoCatTeams,
  type VideoCatAuthState,
} from './services/videocatService';
import {
  FORMAT_SPECS,
  type ColumnMapping,
  type ExportFormat,
  type MatchMetadata,
  type MetricKey,
  type ParsedDataset,
  type SavedMatchRecord,
  type TagMapping,
  type TeamAssignment,
  type ThemeMode,
  type VideoCatMatch,
  type VideoCatTeam,
} from './types';
import {
  datasetFromSavedRecord,
  deleteMatchRecord,
  exportMatchJson,
  loadSavedMatches,
  MATCH_SCHEMA_VERSION,
  parseMatchJson,
  saveMatchRecord,
} from './utils/matchStorage';
import {
  autoDetectMapping,
  autoDetectTeams,
  computeMatchStats,
  extractHeatmapPointsFromEvents,
  parseCsvContent,
  parseExcelArrayBuffer,
  parseXmlContent,
  reparseTabularDataset,
} from './utils/parser';
import {
  applyAppColorCssVars,
  loadDefaultClubColors,
  resetDefaultClubColors,
  saveDefaultClubColors,
  type ClubColorConfig,
  type ClubColorPreset,
} from './utils/themePalette';

const DEFAULT_METADATA: MatchMetadata = {
  teamAName: 'Lomas Athletic',
  teamBName: 'GEBA',
  scoreA: 0,
  scoreB: 0,
  manualScoreOverride: false,
  tournament: 'METROPOLITANO A · FECHA 12',
  matchDate: '18 OCT 2026',
  footerHandle: '@corte.tactico',
  quartersMetric: 'entries',
};

const EMPTY_MAPPING: TagMapping = {
  goal: [],
  penaltyCorner: [],
  circleEntry: [],
  shot: [],
  card: [],
  recovery: [],
  turnover: [],
};

const THEME_STORAGE_KEY = 'cortestats-theme';

function getInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('whatsapp');
  const [defaultColors, setDefaultColors] = useState<ClubColorConfig>(() =>
    loadDefaultClubColors()
  );
  const [appAccent, setAppAccent] = useState<string>(
    () => loadDefaultClubColors().appAccent
  );
  const [colorsOpen, setColorsOpen] = useState(false);
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<TagMapping>(EMPTY_MAPPING);
  const [teamAssignment, setTeamAssignment] = useState<TeamAssignment>({
    teamA: 'Lomas Athletic',
    teamB: 'GEBA',
  });
  const [metadata, setMetadata] = useState<MatchMetadata>(() => {
    const initial = loadDefaultClubColors();
    return {
      ...DEFAULT_METADATA,
      teamAColor: initial.teamAColor,
      teamBColor: initial.teamBColor,
    };
  });
  const [savedMatches, setSavedMatches] = useState<SavedMatchRecord[]>(() =>
    loadSavedMatches()
  );
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [archiveNotice, setArchiveNotice] = useState<string | null>(null);
  const [archiveExpandTick, setArchiveExpandTick] = useState(0);

  // Shared VideoCAT cloud archive state
  const [videoCatMatches, setVideoCatMatches] = useState<VideoCatMatch[]>([]);
  const [videoCatTeams, setVideoCatTeams] = useState<VideoCatTeam[]>(
    DEFAULT_VIDEOCAT_TEAMS
  );
  const [videoCatAuth, setVideoCatAuth] = useState<VideoCatAuthState>({
    user: null,
    isAdmin: false,
    loading: isFirebaseConfigured,
  });
  const [activeVideoCatMatchId, setActiveVideoCatMatchId] = useState<
    string | null
  >(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [publishModalState, setPublishModalState] = useState<{
    open: boolean;
    mode: 'publish' | 'auth';
  }>({ open: false, mode: 'publish' });

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubAuth = subscribeVideoCatAuth(setVideoCatAuth);
    const unsubTeams = subscribeVideoCatTeams(
      (teams) => setVideoCatTeams(teams),
      () => {
        // Keep DEFAULT_VIDEOCAT_TEAMS fallback silently
      }
    );
    const unsubMatches = subscribeVideoCatMatches(
      (matches) => {
        setCloudError(null);
        setVideoCatMatches(matches);
      },
      (err) => setCloudError(err.message)
    );

    return () => {
      unsubAuth();
      unsubTeams();
      unsubMatches();
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors (private browsing / restricted context)
    }
  }, [theme]);

  useEffect(() => {
    applyAppColorCssVars({
      appAccent,
      teamAColor: metadata.teamAColor ?? defaultColors.teamAColor,
      teamBColor: metadata.teamBColor ?? defaultColors.teamBColor,
    });
  }, [appAccent, metadata.teamAColor, metadata.teamBColor, defaultColors]);

  const effectiveTeamAColor = metadata.teamAColor ?? defaultColors.teamAColor;
  const effectiveTeamBColor = metadata.teamBColor ?? defaultColors.teamBColor;

  const handleApplyColorPreset = (preset: ClubColorPreset) => {
    setAppAccent(preset.colors.appAccent);
    setMetadata((prev) => ({
      ...prev,
      teamAColor: preset.colors.teamAColor,
      teamBColor: preset.colors.teamBColor,
    }));
  };

  const handleSaveColorsAsDefault = () => {
    const saved = saveDefaultClubColors({
      appAccent,
      teamAColor: effectiveTeamAColor,
      teamBColor: effectiveTeamBColor,
    });
    setDefaultColors(saved);
    showArchiveNotice(
      `Colores guardados como predeterminados (${saved.appAccent} / ${saved.teamAColor} / ${saved.teamBColor}).`
    );
  };

  const handleResetColorsToCat = () => {
    const restored = resetDefaultClubColors();
    setDefaultColors(restored);
    setAppAccent(restored.appAccent);
    setMetadata((prev) => ({
      ...prev,
      teamAColor: restored.teamAColor,
      teamBColor: restored.teamBColor,
    }));
    showArchiveNotice('Colores restaurados a CAT · Rojo y Blanco.');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const applyDataset = (
    parsed: ParsedDataset,
    metaOverrides?: Partial<MatchMetadata>,
    teamOverrides?: TeamAssignment
  ) => {
    const detectedMapping = autoDetectMapping(parsed.uniqueCategories);
    const detectedTeams = teamOverrides ?? autoDetectTeams(parsed.uniqueTeams);
    const autoHeatmapPoints = extractHeatmapPointsFromEvents(
      parsed.events,
      detectedMapping,
      detectedTeams
    );

    setDataset(parsed);
    setParseError(null);
    setMapping(detectedMapping);
    setTeamAssignment(detectedTeams);
    setActiveMatchId(null);
    setActiveVideoCatMatchId(null);
    setMetadata((prev) => ({
      ...prev,
      teamAName: metaOverrides?.teamAName ?? detectedTeams.teamA,
      teamBName: metaOverrides?.teamBName ?? detectedTeams.teamB,
      teamAColor: metaOverrides?.teamAColor ?? defaultColors.teamAColor,
      teamBColor: metaOverrides?.teamBColor ?? defaultColors.teamBColor,
      tournament: metaOverrides?.tournament ?? prev.tournament,
      matchDate: metaOverrides?.matchDate ?? prev.matchDate,
      manualScoreOverride: false,
      manualGoalsByQuarter: undefined,
      heatmap:
        autoHeatmapPoints.length > 0
          ? {
              title: 'Mapa de calor · Coordenadas del archivo',
              points: autoHeatmapPoints,
              attackDirection: 'right',
            }
          : metaOverrides?.heatmap,
    }));
  };

  const handleFileSelected = async (file: File) => {
    setParseError(null);
    const lowerName = file.name.toLowerCase();
    try {
      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const parsed = parseExcelArrayBuffer(buffer, file.name);
        applyDataset(parsed, {
          tournament: 'TORNEO OFICIAL · ANÁLISIS TÁCTICO',
        });
      } else if (lowerName.endsWith('.json')) {
        const text = await file.text();
        const record = parseMatchJson(text);
        handleLoadSavedMatch(record);
        setArchiveNotice(
          `Partido importado desde JSON (${record.metadata.teamAName} vs ${record.metadata.teamBName}).`
        );
      } else if (lowerName.endsWith('.xml')) {
        const text = await file.text();
        const parsed = parseXmlContent(text, file.name);
        applyDataset(parsed, {
          tournament: 'TORNEO OFICIAL · ANÁLISIS TÁCTICO',
        });
      } else if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
        const text = await file.text();
        const parsed = parseCsvContent(text, file.name, 'csv');
        applyDataset(parsed, {
          tournament: 'TORNEO OFICIAL · ANÁLISIS TÁCTICO',
        });
      } else {
        setParseError(
          'Formato no soportado. Subí un archivo .xlsx, .xls, .csv, .xml o .json.'
        );
      }
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error inesperado al procesar el archivo.'
      );
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!dataset?.workbookData) return;
    try {
      const parsed = parseExcelArrayBuffer(
        dataset.workbookData,
        dataset.fileName,
        sheetName
      );
      applyDataset(parsed);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'No se pudo leer la hoja seleccionada.'
      );
    }
  };

  const handleColumnMappingChange = (patch: Partial<ColumnMapping>) => {
    if (!dataset?.columnMapping) return;
    try {
      const nextColumns: ColumnMapping = {
        ...dataset.columnMapping,
        ...patch,
      };
      const reparsed = reparseTabularDataset(dataset, nextColumns);
      applyDataset(reparsed);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el mapeo de columnas.'
      );
    }
  };

  const handleLoadSample = () => {
    try {
      const parsed = parseCsvContent(
        SAMPLE_MATCH_CSV,
        'lomas-vs-geba-ejemplo.csv',
        'sample'
      );
      applyDataset(
        parsed,
        {
          teamAName: 'Lomas Athletic',
          teamBName: 'GEBA',
          tournament: 'METROPOLITANO A · FECHA 12',
          matchDate: '18 OCT 2026',
          footerHandle: '@corte.tactico',
        },
        {
          teamA: 'Lomas Athletic',
          teamB: 'GEBA',
        }
      );
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el partido de ejemplo.'
      );
    }
  };

  const handleReset = () => {
    setDataset(null);
    setParseError(null);
    setMapping(EMPTY_MAPPING);
    setActiveMatchId(null);
    setActiveVideoCatMatchId(null);
  };

  const buildCurrentMatchRecord = (
    overrideVideoCatId?: string | null
  ): SavedMatchRecord | null => {
    if (!dataset || !stats) return null;
    const scoreA = metadata.manualScoreOverride
      ? metadata.scoreA
      : stats.teamA.goals;
    const scoreB = metadata.manualScoreOverride
      ? metadata.scoreB
      : stats.teamB.goals;
    const linkedVcId =
      overrideVideoCatId !== undefined
        ? overrideVideoCatId ?? undefined
        : activeVideoCatMatchId ?? undefined;

    return {
      schema: MATCH_SCHEMA_VERSION,
      id: activeMatchId ?? `match-${Date.now().toString(36)}`,
      savedAt: new Date().toISOString(),
      fileName: dataset.fileName,
      format: dataset.format,
      metadata: { ...metadata },
      mapping: {
        goal: [...mapping.goal],
        penaltyCorner: [...mapping.penaltyCorner],
        circleEntry: [...mapping.circleEntry],
        shot: [...mapping.shot],
        card: [...mapping.card],
        recovery: [...mapping.recovery],
        turnover: [...mapping.turnover],
      },
      teamAssignment: { ...teamAssignment },
      columnMapping: dataset.columnMapping
        ? { ...dataset.columnMapping }
        : undefined,
      events: dataset.events,
      videoCatMatchId: linkedVcId,
      summary: {
        scoreA,
        scoreB,
        totalEvents: stats.totalEvents,
      },
    };
  };

  const showArchiveNotice = (msg: string) => {
    setArchiveNotice(msg);
    window.setTimeout(() => {
      setArchiveNotice((prev) => (prev === msg ? null : prev));
    }, 8000);
  };

  const handleSaveCurrentMatch = () => {
    const record = buildCurrentMatchRecord();
    if (!record) return;
    const next = saveMatchRecord(record);
    setSavedMatches(next);
    setActiveMatchId(record.id);
    showArchiveNotice(
      `Guardado en el historial local: ${record.metadata.teamAName} ${record.summary.scoreA}–${record.summary.scoreB} ${record.metadata.teamBName}.`
    );
  };

  const handleExportCurrentMatchJson = () => {
    const record = buildCurrentMatchRecord();
    if (!record) return;
    exportMatchJson(record);
    showArchiveNotice(
      `JSON exportado (schema ${MATCH_SCHEMA_VERSION}) listo para VideoCat.`
    );
  };

  const handleLoadSavedMatch = (record: SavedMatchRecord) => {
    const restoredDataset = datasetFromSavedRecord(record);
    setDataset(restoredDataset);
    setParseError(null);
    setMapping(record.mapping);
    setTeamAssignment(record.teamAssignment);
    setMetadata({
      ...record.metadata,
      teamAColor: record.metadata.teamAColor ?? defaultColors.teamAColor,
      teamBColor: record.metadata.teamBColor ?? defaultColors.teamBColor,
    });
    setActiveMatchId(record.id);
    setActiveVideoCatMatchId(record.videoCatMatchId ?? null);
    showArchiveNotice(
      `Partido abierto: ${record.metadata.teamAName} vs ${record.metadata.teamBName}.`
    );
  };

  const handleDeleteSavedMatch = (id: string) => {
    const next = deleteMatchRecord(id);
    setSavedMatches(next);
    if (activeMatchId === id) {
      setActiveMatchId(null);
    }
  };

  const handleOpenVideoCatMatch = (match: VideoCatMatch) => {
    const restored = restoreCorteStatsFromVideoCat(
      match,
      videoCatTeams,
      savedMatches
    );
    setDataset(restored.dataset);
    setParseError(null);
    setMapping(restored.mapping);
    setTeamAssignment(restored.teamAssignment);
    setMetadata({
      ...restored.metadata,
      teamAColor: restored.metadata.teamAColor ?? defaultColors.teamAColor,
      teamBColor: restored.metadata.teamBColor ?? defaultColors.teamBColor,
    });
    setActiveMatchId(restored.localRecordId);
    setActiveVideoCatMatchId(match.id);
    showArchiveNotice(
      restored.fromLocalFullCopy
        ? `Abierto desde copia local vinculada (+eventos completos): ${restored.metadata.teamAName} vs ${match.opponent}.`
        : `Abierto desde VideoCAT (nube): ${restored.metadata.teamAName} ${match.score.cat}–${match.score.rival} ${match.opponent}.`
    );
  };

  const handlePublishedToVideoCat = (publishedMatch: VideoCatMatch) => {
    setActiveVideoCatMatchId(publishedMatch.id);
    setPublishModalState({ open: false, mode: 'publish' });
    setArchiveExpandTick((n) => n + 1);

    const localRecord = buildCurrentMatchRecord(publishedMatch.id);
    if (localRecord) {
      const next = saveMatchRecord(localRecord);
      setSavedMatches(next);
      setActiveMatchId(localRecord.id);
    }

    showArchiveNotice(
      `Sincronizado con VideoCAT: ${publishedMatch.opponent} (${publishedMatch.score.cat}–${publishedMatch.score.rival}) · ${publishedMatch.date}.`
    );
  };

  const handleDeleteVideoCatMatch = async (matchId: string) => {
    try {
      await deleteVideoCatMatch(matchId);
      if (activeVideoCatMatchId === matchId) {
        setActiveVideoCatMatchId(null);
      }
      showArchiveNotice('Partido eliminado de la base compartida de VideoCAT.');
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el partido de Firestore.'
      );
    }
  };

  const handleToggleTag = (metric: MetricKey, category: string) => {
    setMapping((prev) => {
      const exists = prev[metric].includes(category);
      const nextTags = exists
        ? prev[metric].filter((c) => c !== category)
        : [...prev[metric], category];
      return { ...prev, [metric]: nextTags };
    });
  };

  const handleAutoMap = () => {
    if (!dataset) return;
    setMapping(autoDetectMapping(dataset.uniqueCategories));
  };

  const handleTeamAssignmentChange = (patch: Partial<TeamAssignment>) => {
    setTeamAssignment((prev) => {
      const next = { ...prev, ...patch };
      setMetadata((m) => ({
        ...m,
        teamAName: patch.teamA ? patch.teamA : m.teamAName,
        teamBName: patch.teamB ? patch.teamB : m.teamBName,
      }));
      return next;
    });
  };

  const handleSwapTeams = () => {
    setTeamAssignment((prev) => ({
      teamA: prev.teamB,
      teamB: prev.teamA,
    }));
    setMetadata((prev) => ({
      ...prev,
      teamAName: prev.teamBName,
      teamBName: prev.teamAName,
      teamAColor: prev.teamBColor ?? defaultColors.teamBColor,
      teamBColor: prev.teamAColor ?? defaultColors.teamAColor,
      scoreA: prev.scoreB,
      scoreB: prev.scoreA,
      manualGoalsByQuarter: prev.manualGoalsByQuarter
        ? {
            teamA: prev.manualGoalsByQuarter.teamB,
            teamB: prev.manualGoalsByQuarter.teamA,
          }
        : undefined,
      heatmap: prev.heatmap?.points
        ? {
            ...prev.heatmap,
            points: prev.heatmap.points.map((pt) => ({
              ...pt,
              team: pt.team === 'rival' ? 'cat' : 'rival',
            })),
          }
        : prev.heatmap,
    }));
  };

  const fileCoordsCount = useMemo(() => {
    if (!dataset) return 0;
    return dataset.events.filter(
      (ev) =>
        typeof ev.x === 'number' &&
        Number.isFinite(ev.x) &&
        typeof ev.y === 'number' &&
        Number.isFinite(ev.y)
    ).length;
  }, [dataset]);

  const handleImportHeatmapFromFileCoords = () => {
    if (!dataset) return;
    const pts = extractHeatmapPointsFromEvents(
      dataset.events,
      mapping,
      teamAssignment
    );
    if (pts.length === 0) return;
    setMetadata((prev) => ({
      ...prev,
      heatmap: {
        ...(prev.heatmap ?? {}),
        title: prev.heatmap?.title || 'Mapa de calor · Coordenadas del archivo',
        points: pts,
        attackDirection: prev.heatmap?.attackDirection ?? 'right',
      },
    }));
    showArchiveNotice(`Se cargaron ${pts.length} puntos X/Y al mapa de calor.`);
  };

  const stats = useMemo(() => {
    if (!dataset) return null;
    const computed = computeMatchStats(dataset.events, mapping, teamAssignment);
    if (!metadata.manualGoalsByQuarter) return computed;
    return {
      ...computed,
      teamA: {
        ...computed.teamA,
        goalsByQuarter: [...metadata.manualGoalsByQuarter.teamA] as [
          number,
          number,
          number,
          number,
        ],
      },
      teamB: {
        ...computed.teamB,
        goalsByQuarter: [...metadata.manualGoalsByQuarter.teamB] as [
          number,
          number,
          number,
          number,
        ],
      },
    };
  }, [dataset, mapping, teamAssignment, metadata.manualGoalsByQuarter]);

  const scrollToStep = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const steps = [
    { id: 'paso-1', num: '01', label: 'Carga de datos', done: Boolean(dataset) },
    {
      id: 'paso-2',
      num: '02',
      label: 'Configuración y mapeo',
      done: Boolean(dataset),
    },
    {
      id: 'paso-3',
      num: '03',
      label: 'Vista previa y exportación',
      done: Boolean(dataset),
    },
  ];

  return (
    <div className="blueprint-grid-subtle min-h-screen bg-[#F8FAFC] text-[#1A0B0D] transition-colors dark:bg-[#120709] dark:text-[#F8FAFC]">
      {/* Sticky Blueprint Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#1A0B0D] bg-[#FFFFFF]/95 backdrop-blur dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F]/95">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center border-2 border-[#1A0B0D] dark:border-white/40"
              style={{ backgroundColor: 'var(--cs-accent)' }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="2.5"
                  y="2.5"
                  width="19"
                  height="19"
                  stroke="var(--cs-accent-text)"
                  strokeWidth="1.6"
                />
                <path
                  d="M2.5 17C8.5 17 12.5 13 12.5 7.5V2.5"
                  stroke="var(--cs-accent-text)"
                  strokeWidth="2"
                />
                <circle cx="8" cy="12" r="2" fill="#22C55E" />
                <line
                  x1="15.5"
                  y1="15.5"
                  x2="21.5"
                  y2="15.5"
                  stroke="var(--cs-accent-text)"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-[#1A0B0D] dark:text-[#F8FAFC]">
                  CorteStats
                </h1>
                <span className="border border-[#1A0B0D]/30 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#1A0B0D]/80 tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#261317] dark:text-slate-200">
                  {FORMAT_SPECS[exportFormat].ratioLabel}
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300/75">
                PLACAS TÁCTICAS · HOCKEY SOBRE CÉSPED
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* 3-Step Navigation Indicator */}
            <nav className="flex flex-wrap items-center gap-2" aria-label="Pasos">
              {steps.map((step, idx) => (
                <div key={step.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!dataset && idx > 0}
                    onClick={() => scrollToStep(step.id)}
                    className={`inline-flex cursor-pointer items-center gap-2 border-[1.5px] px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      step.done
                        ? 'border-[#1A0B0D] bg-white text-[#1A0B0D] hover:bg-[var(--cs-accent-soft)] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)] dark:hover:bg-[var(--cs-accent-soft)]'
                        : idx === 0
                          ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-white/50'
                          : 'border-[#1A0B0D]/25 bg-white text-[#2A1518]/60 dark:border-[#3D2227] dark:bg-[#241216]/60 dark:text-slate-400'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center text-[10px] tabular-nums-mono ${
                        step.done
                          ? 'bg-[#22C55E] text-[#1A0B0D]'
                          : 'bg-[#1A0B0D] text-white dark:bg-white/20 dark:text-white'
                      }`}
                    >
                      {step.done ? (
                        <Check className="h-3 w-3 stroke-[3]" />
                      ) : (
                        step.num
                      )}
                    </span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </button>
                  {idx < steps.length - 1 && (
                    <span className="hidden h-[1.5px] w-4 bg-[#1A0B0D]/25 dark:bg-[#4B2B31] md:inline-block" />
                  )}
                </div>
              ))}
            </nav>

            {/* Quick Club Colors Button */}
            <button
              type="button"
              onClick={() => setColorsOpen((v) => !v)}
              aria-expanded={colorsOpen}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                colorsOpen
                  ? 'border-[var(--cs-accent)] bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                  : 'border-[#1A0B0D] bg-white text-[#1A0B0D] hover:bg-[var(--cs-accent-soft)] dark:border-[var(--cs-accent-border)] dark:bg-[#241216] dark:text-[#F8FAFC]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Colores</span>
              <span className="flex overflow-hidden border border-[#1A0B0D]/50 dark:border-white/50">
                <span
                  className="h-3 w-2"
                  style={{ backgroundColor: effectiveTeamAColor }}
                />
                <span
                  className="h-3 w-2 border-l border-[#1A0B0D]/30"
                  style={{ backgroundColor: effectiveTeamBColor }}
                />
              </span>
            </button>

            {/* Light / Dark Segmented Toggle */}
            <div
              role="group"
              aria-label="Selector de tema"
              className="inline-flex border-[1.5px] border-[#1A0B0D] bg-white dark:border-[var(--cs-accent-border)] dark:bg-[#14090B]"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                  theme === 'light'
                    ? 'bg-[#1A0B0D] text-white'
                    : 'text-[#1A0B0D]/70 hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216] dark:hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Claro</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-l-[1.5px] border-[#1A0B0D] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-[var(--cs-accent-border)] ${
                  theme === 'dark'
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                    : 'text-[#1A0B0D]/70 hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Oscuro</span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Header Color Customizer Drawer */}
        {colorsOpen && (
          <div className="border-t-[1.5px] border-[#1A0B0D]/20 bg-[#F4F6F8] dark:border-[#3D2227] dark:bg-[#14090B]">
            <div className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#1A0B0D] dark:text-[#F8FAFC]">
                  Personalizar colores de la app y equipos
                </h2>
                <button
                  type="button"
                  onClick={() => setColorsOpen(false)}
                  aria-label="Cerrar selector de colores"
                  className="inline-flex cursor-pointer items-center gap-1 border border-[#1A0B0D]/25 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
                >
                  <X className="h-3 w-3" />
                  Cerrar
                </button>
              </div>
              <ClubColorsPanel
                appAccent={appAccent}
                teamAColor={effectiveTeamAColor}
                teamBColor={effectiveTeamBColor}
                teamAName={dataset ? metadata.teamAName : undefined}
                teamBName={dataset ? metadata.teamBName : undefined}
                defaultColors={defaultColors}
                onChangeAppAccent={setAppAccent}
                onChangeTeamAColor={(hex) =>
                  setMetadata((prev) => ({ ...prev, teamAColor: hex }))
                }
                onChangeTeamBColor={(hex) =>
                  setMetadata((prev) => ({ ...prev, teamBColor: hex }))
                }
                onApplyPreset={handleApplyColorPreset}
                onSaveAsDefault={handleSaveColorsAsDefault}
                onResetToCat={handleResetColorsToCat}
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-8 px-5 py-8 sm:px-8">
        {/* Shared VideoCAT + Local Match Archive Bar */}
        <MatchArchiveBar
          matches={savedMatches}
          activeMatchId={activeMatchId}
          canSave={Boolean(dataset && stats)}
          onSaveCurrent={handleSaveCurrentMatch}
          onExportCurrentJson={handleExportCurrentMatchJson}
          onLoadMatch={handleLoadSavedMatch}
          onExportMatchJson={exportMatchJson}
          onDeleteMatch={handleDeleteSavedMatch}
          videoCatMatches={videoCatMatches}
          videoCatTeams={videoCatTeams}
          videoCatAuth={videoCatAuth}
          activeVideoCatMatchId={activeVideoCatMatchId}
          cloudError={cloudError}
          onOpenPublishModal={() =>
            setPublishModalState({ open: true, mode: 'publish' })
          }
          onOpenAuthModal={() =>
            setPublishModalState({ open: true, mode: 'auth' })
          }
          onLoadVideoCatMatch={handleOpenVideoCatMatch}
          onDeleteVideoCatMatch={handleDeleteVideoCatMatch}
          forceExpandTick={archiveExpandTick}
        />

        <VideoCatPublishModal
          open={publishModalState.open}
          mode={publishModalState.mode}
          authState={videoCatAuth}
          teams={videoCatTeams}
          existingMatches={videoCatMatches}
          activeVideoCatMatchId={activeVideoCatMatchId}
          metadata={metadata}
          stats={stats}
          onClose={() =>
            setPublishModalState((prev) => ({ ...prev, open: false }))
          }
          onPublished={handlePublishedToVideoCat}
        />

        {archiveNotice && (
          <div className="flex items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/12 px-4 py-2.5 text-xs font-bold text-[#1A0B0D] dark:bg-[#22C55E]/18 dark:text-emerald-100">
            <span>{archiveNotice}</span>
            <button
              type="button"
              onClick={() => setArchiveNotice(null)}
              aria-label="Cerrar aviso"
              className="shrink-0 cursor-pointer p-0.5 text-[#1A0B0D]/70 hover:text-[#1A0B0D] dark:text-emerald-100/70 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Step 1: Upload / Load Demo */}
        <UploadStep
          dataset={dataset}
          error={parseError}
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          onSheetChange={handleSheetChange}
          onReset={handleReset}
        />

        {/* Steps 2 & 3 */}
        {dataset && stats ? (
          <>
            <ConfigStep
              dataset={dataset}
              metadata={metadata}
              mapping={mapping}
              teamAssignment={teamAssignment}
              stats={stats}
              theme={theme}
              appAccent={appAccent}
              defaultColors={defaultColors}
              fileCoordsCount={fileCoordsCount}
              onMetadataChange={(patch) =>
                setMetadata((prev) => ({ ...prev, ...patch }))
              }
              onToggleTag={handleToggleTag}
              onAutoMap={handleAutoMap}
              onTeamAssignmentChange={handleTeamAssignmentChange}
              onSwapTeams={handleSwapTeams}
              onColumnMappingChange={handleColumnMappingChange}
              onChangeAppAccent={setAppAccent}
              onApplyColorPreset={handleApplyColorPreset}
              onSaveColorsAsDefault={handleSaveColorsAsDefault}
              onResetColorsToCat={handleResetColorsToCat}
              onImportHeatmapFromFileCoords={handleImportHeatmapFromFileCoords}
            />

            <PreviewExportStep
              metadata={metadata}
              stats={stats}
              theme={theme}
              format={exportFormat}
              appAccent={appAccent}
              onToggleTheme={toggleTheme}
              onFormatChange={setExportFormat}
            />
          </>
        ) : (
          <section className="flex flex-col items-center justify-center border-2 border-dashed border-[#1A0B0D]/25 bg-white/80 px-6 py-14 text-center dark:border-[#4B2B31] dark:bg-[#1B0C0F]/80">
            <div
              className="mb-3 flex h-12 w-12 items-center justify-center border-[1.5px] border-[#1A0B0D]/25 bg-[#F4F6F8] dark:border-[#4B2B31] dark:bg-[#241216]"
              style={{ color: 'var(--cs-accent)' }}
            >
              <Layers3 className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1A0B0D] dark:text-[#F8FAFC]">
              Esperando datos del partido
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#2A1518]/70 dark:text-slate-300">
              Subí un archivo{' '}
              <span className="font-bold tabular-nums-mono">.xlsx</span>,{' '}
              <span className="font-bold tabular-nums-mono">.csv</span>,{' '}
              <span className="font-bold tabular-nums-mono">.xml</span> o{' '}
              <span className="font-bold tabular-nums-mono">.json</span> en el
              Paso 1, o presioná{' '}
              <strong>&ldquo;Cargar partido de ejemplo&rdquo;</strong> para
              habilitar el mapeo, armar tus placas PNG dinámicas y generar el
              reporte completo en PDF (A4).
            </p>
          </section>
        )}
      </main>

      {/* Minimal App Footer */}
      <footer className="mt-6 border-t border-[#1A0B0D]/15 bg-[#F4F6F8] py-5 dark:border-[#3D2227] dark:bg-[#1B0C0F]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 text-[11px] font-semibold tracking-[0.1em] text-[#2A1518]/65 sm:px-8 tabular-nums-mono dark:text-slate-400">
          <span>CORTESTATS // CONECTADO CON VIDEOCAT (FIREBASE FIRESTORE)</span>
          <span>EXCEL .XLSX · CSV · XML · JSON · PDF A4 · PNG DINÁMICAS</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
