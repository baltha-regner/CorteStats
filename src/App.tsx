import { useEffect, useMemo, useState } from 'react';
import { Check, Layers3, Moon, Sun } from 'lucide-react';
import { ConfigStep } from './components/ConfigStep';
import { PreviewExportStep } from './components/PreviewExportStep';
import { UploadStep } from './components/UploadStep';
import { SAMPLE_MATCH_CSV } from './data/sampleMatch';
import {
  FORMAT_SPECS,
  type ExportFormat,
  type MatchMetadata,
  type MetricKey,
  type ParsedDataset,
  type TagMapping,
  type TeamAssignment,
  type ThemeMode,
} from './types';
import {
  autoDetectMapping,
  autoDetectTeams,
  computeMatchStats,
  parseCsvContent,
  parseXmlContent,
} from './utils/parser';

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
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<TagMapping>(EMPTY_MAPPING);
  const [teamAssignment, setTeamAssignment] = useState<TeamAssignment>({
    teamA: 'Lomas Athletic',
    teamB: 'GEBA',
  });
  const [metadata, setMetadata] = useState<MatchMetadata>(DEFAULT_METADATA);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors (private browsing / restricted context)
    }
  }, [theme]);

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

    setDataset(parsed);
    setParseError(null);
    setMapping(detectedMapping);
    setTeamAssignment(detectedTeams);
    setMetadata((prev) => ({
      ...prev,
      teamAName: metaOverrides?.teamAName ?? detectedTeams.teamA,
      teamBName: metaOverrides?.teamBName ?? detectedTeams.teamB,
      tournament: metaOverrides?.tournament ?? prev.tournament,
      matchDate: metaOverrides?.matchDate ?? prev.matchDate,
      manualScoreOverride: false,
    }));
  };

  const handleFileSelected = async (file: File) => {
    setParseError(null);
    const lowerName = file.name.toLowerCase();
    try {
      const text = await file.text();
      if (lowerName.endsWith('.xml')) {
        const parsed = parseXmlContent(text, file.name);
        applyDataset(parsed, {
          tournament: 'TORNEO OFICIAL · ANÁLISIS TÁCTICO',
        });
      } else if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
        const parsed = parseCsvContent(text, file.name, 'csv');
        applyDataset(parsed, {
          tournament: 'TORNEO OFICIAL · ANÁLISIS TÁCTICO',
        });
      } else {
        setParseError(
          'Formato no soportado. Subí un archivo .csv o .xml exportado desde tu software de videoanálisis.'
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
      scoreA: prev.scoreB,
      scoreB: prev.scoreA,
    }));
  };

  const stats = useMemo(() => {
    if (!dataset) return null;
    return computeMatchStats(dataset.events, mapping, teamAssignment);
  }, [dataset, mapping, teamAssignment]);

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
    <div className="blueprint-grid-subtle min-h-screen bg-[#F8FAFC] text-[#0A192F] transition-colors dark:bg-[#06101F] dark:text-[#F8FAFC]">
      {/* Sticky Blueprint Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#0A192F] bg-[#F8FAFC]/95 backdrop-blur dark:border-[#38BDF8]/40 dark:bg-[#0A192F]/95">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border-2 border-[#0A192F] bg-[#0A192F] text-[#38BDF8] dark:border-[#38BDF8]/60 dark:bg-[#0F1E36]">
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
                  stroke="#F8FAFC"
                  strokeWidth="1.6"
                />
                <path
                  d="M2.5 17C8.5 17 12.5 13 12.5 7.5V2.5"
                  stroke="#38BDF8"
                  strokeWidth="2"
                />
                <circle cx="8" cy="12" r="2" fill="#22C55E" />
                <line
                  x1="15.5"
                  y1="15.5"
                  x2="21.5"
                  y2="15.5"
                  stroke="#EF4444"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-[#0A192F] dark:text-[#F8FAFC]">
                  CorteStats
                </h1>
                <span className="border border-[#0A192F]/30 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#0F172A]/75 tabular-nums-mono dark:border-slate-600 dark:bg-[#0F1E36] dark:text-slate-200">
                  {FORMAT_SPECS[exportFormat].ratioLabel}
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F172A]/60 tabular-nums-mono dark:text-slate-400">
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
                        ? 'border-[#0A192F] bg-white text-[#0A192F] hover:bg-[#38BDF8]/20 dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#38BDF8]/15'
                        : idx === 0
                          ? 'border-[#0A192F] bg-[#38BDF8] text-[#0A192F] dark:border-[#38BDF8]'
                          : 'border-[#0A192F]/25 bg-white text-[#0F172A]/60 dark:border-slate-700 dark:bg-[#0F1E36]/60 dark:text-slate-400'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center text-[10px] tabular-nums-mono ${
                        step.done
                          ? 'bg-[#22C55E] text-[#0A192F]'
                          : 'bg-[#0A192F] text-white dark:bg-[#38BDF8] dark:text-[#0A192F]'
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
                    <span className="hidden h-[1.5px] w-4 bg-[#0A192F]/25 dark:bg-slate-600 md:inline-block" />
                  )}
                </div>
              ))}
            </nav>

            {/* Light / Dark Segmented Toggle */}
            <div
              role="group"
              aria-label="Selector de tema"
              className="inline-flex border-[1.5px] border-[#0A192F] bg-white dark:border-[#38BDF8]/55 dark:bg-[#091426]"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                  theme === 'light'
                    ? 'bg-[#0A192F] text-white'
                    : 'text-[#0A192F]/70 hover:bg-[#F4F6F8] dark:text-slate-400 dark:hover:bg-[#0F1E36] dark:hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Claro</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-l-[1.5px] border-[#0A192F] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-[#38BDF8]/55 ${
                  theme === 'dark'
                    ? 'bg-[#38BDF8] text-[#0A192F]'
                    : 'text-[#0A192F]/70 hover:bg-[#F4F6F8] dark:text-slate-400 dark:hover:bg-[#0F1E36]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Oscuro</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-8 px-5 py-8 sm:px-8">
        {/* Step 1: Upload / Load Demo */}
        <UploadStep
          dataset={dataset}
          error={parseError}
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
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
              onMetadataChange={(patch) =>
                setMetadata((prev) => ({ ...prev, ...patch }))
              }
              onToggleTag={handleToggleTag}
              onAutoMap={handleAutoMap}
              onTeamAssignmentChange={handleTeamAssignmentChange}
              onSwapTeams={handleSwapTeams}
            />

            <PreviewExportStep
              metadata={metadata}
              stats={stats}
              theme={theme}
              format={exportFormat}
              onToggleTheme={toggleTheme}
              onFormatChange={setExportFormat}
            />
          </>
        ) : (
          <section className="flex flex-col items-center justify-center border-2 border-dashed border-[#0A192F]/25 bg-white/75 px-6 py-14 text-center dark:border-slate-700 dark:bg-[#0A192F]/70">
            <div className="mb-3 flex h-12 w-12 items-center justify-center border-[1.5px] border-[#0A192F]/25 bg-[#F4F6F8] text-[#0A192F] dark:border-slate-600 dark:bg-[#0F1E36] dark:text-[#38BDF8]">
              <Layers3 className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#0A192F] dark:text-[#F8FAFC]">
              Esperando datos del partido
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#0F172A]/65 dark:text-slate-300">
              Subí un archivo{' '}
              <span className="font-bold tabular-nums-mono">.csv</span> o{' '}
              <span className="font-bold tabular-nums-mono">.xml</span> en el
              Paso 1, o presioná{' '}
              <strong>&ldquo;Cargar partido de ejemplo&rdquo;</strong> para
              habilitar el mapeo y generar el reporte completo en PDF (A4) y las
              3 placas PNG livianas para celular.
            </p>
          </section>
        )}
      </main>

      {/* Minimal App Footer */}
      <footer className="mt-6 border-t border-[#0A192F]/15 bg-[#F4F6F8] py-5 dark:border-slate-800 dark:bg-[#0A192F]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 text-[11px] font-semibold tracking-[0.1em] text-[#0F172A]/60 sm:px-8 tabular-nums-mono dark:text-slate-400">
          <span>CORTESTATS // GENERADOR CLIENT-SIDE (SIN BACKEND)</span>
          <span>PDF A4 COMPLETO · PNG WHATSAPP 3:4 / IG FEED 4:5 / HISTORIA 9:16</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
