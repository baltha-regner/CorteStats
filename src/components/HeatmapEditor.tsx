import { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Crosshair,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import type {
  HeatmapPoint,
  HeatmapPointCategory,
  HeatmapTeamSide,
  MatchHeatmap,
  ThemeMode,
} from '../types';
import {
  compressHeatmapImageFile,
  createSampleHeatmapPoints,
  estimateDataUrlKb,
  HEATMAP_CATEGORY_META,
  MAX_HEATMAP_POINTS,
} from '../utils/heatmap';
import { PitchHeatmap } from './PitchHeatmap';

interface HeatmapEditorProps {
  heatmap?: MatchHeatmap;
  theme: ThemeMode;
  teamAName: string;
  teamBName: string;
  teamAColor?: string;
  teamBColor?: string;
  appAccent?: string;
  fileCoordsCount: number;
  onChange: (next: MatchHeatmap | undefined) => void;
  onImportFromFileCoords: () => void;
}

export function HeatmapEditor({
  heatmap,
  theme,
  teamAName,
  teamBName,
  teamAColor,
  teamBColor,
  appAccent,
  fileCoordsCount,
  onChange,
  onImportFromFileCoords,
}: HeatmapEditorProps) {
  const hasImage = Boolean(heatmap?.imageDataUrl || heatmap?.imageUrl);
  const hasPoints = Boolean(heatmap?.points && heatmap.points.length > 0);

  const [mode, setMode] = useState<'points' | 'image'>(
    hasImage && !hasPoints ? 'image' : 'points'
  );
  const [brushTeam, setBrushTeam] = useState<HeatmapTeamSide>('cat');
  const [brushCategory, setBrushCategory] =
    useState<HeatmapPointCategory>('entry');
  const [showPoints, setShowPoints] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentPoints = heatmap?.points ?? [];
  const attackDirection = heatmap?.attackDirection ?? 'right';

  const patchHeatmap = (patch: Partial<MatchHeatmap>) => {
    const next: MatchHeatmap = {
      ...(heatmap ?? {}),
      ...patch,
    };
    const empty =
      (!next.points || next.points.length === 0) &&
      !next.imageDataUrl &&
      !next.imageUrl?.trim();
    onChange(empty ? undefined : next);
  };

  const handlePitchClick = (x: number, y: number) => {
    if (currentPoints.length >= MAX_HEATMAP_POINTS) return;
    const newPoint: HeatmapPoint = {
      x,
      y,
      team: brushTeam,
      category: brushCategory,
    };
    patchHeatmap({ points: [...currentPoints, newPoint] });
  };

  const handleUndoPoint = () => {
    if (currentPoints.length === 0) return;
    patchHeatmap({ points: currentPoints.slice(0, -1) });
  };

  const handleClearPoints = () => {
    patchHeatmap({ points: undefined });
  };

  const handleLoadSample = () => {
    patchHeatmap({
      title: heatmap?.title || 'Mapa de calor · Distribución ofensiva',
      points: createSampleHeatmapPoints(),
      attackDirection: 'right',
    });
    setMode('points');
  };

  const handleImageFile = async (file: File) => {
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await compressHeatmapImageFile(file);
      patchHeatmap({
        title: heatmap?.title || 'Mapa de calor exportado',
        imageDataUrl: dataUrl,
        imageUrl: undefined,
      });
      setMode('image');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudo cargar la imagen.'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex border-[1.5px] border-[#1A0B0D] bg-white dark:border-[#55343A] dark:bg-[#14090B]">
          <button
            type="button"
            onClick={() => setMode('points')}
            className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
              mode === 'points'
                ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                : 'text-[#1A0B0D] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            Cancha interactiva ({currentPoints.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('image')}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-l-[1.5px] border-[#1A0B0D] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition tabular-nums-mono dark:border-[#55343A] ${
              mode === 'image'
                ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                : 'text-[#1A0B0D] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#241216]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Imagen externa {hasImage ? '✓' : '(PNG/JPG)'}
          </button>
        </div>

        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
          Opcional · Se sincroniza con VideoCAT y PDF
        </span>
      </div>

      {/* Optional Title & Note */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#2A1518]/75 tabular-nums-mono dark:text-slate-300">
            Título del mapa
          </span>
          <input
            type="text"
            maxLength={120}
            value={heatmap?.title ?? ''}
            onChange={(e) =>
              onChange({ ...(heatmap ?? {}), title: e.target.value })
            }
            placeholder="Ej: Mapa de calor · Ingresos y tiros"
            className="w-full border-[1.5px] border-[#1A0B0D]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#2A1518]/75 tabular-nums-mono dark:text-slate-300">
            Nota breve (opcional)
          </span>
          <input
            type="text"
            maxLength={240}
            value={heatmap?.note ?? ''}
            onChange={(e) =>
              onChange({ ...(heatmap ?? {}), note: e.target.value })
            }
            placeholder="Ej: Mayor presencia por banda derecha en Q3-Q4"
            className="w-full border-[1.5px] border-[#1A0B0D]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
          />
        </label>
      </div>

      {mode === 'points' ? (
        <div className="space-y-3">
          {/* Brush Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#1A0B0D]/15 bg-white p-2.5 dark:border-[#3D2227] dark:bg-[#1C0D10]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                Equipo:
              </span>
              <button
                type="button"
                onClick={() => setBrushTeam('cat')}
                className={`cursor-pointer border px-2 py-0.5 text-[10px] font-bold uppercase tabular-nums-mono transition ${
                  brushTeam === 'cat'
                    ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-white/50'
                    : 'border-[#1A0B0D]/25 bg-[#F4F6F8] text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-300'
                }`}
              >
                {teamAName}
              </button>
              <button
                type="button"
                onClick={() => setBrushTeam('rival')}
                className={`cursor-pointer border px-2 py-0.5 text-[10px] font-bold uppercase tabular-nums-mono transition ${
                  brushTeam === 'rival'
                    ? 'border-[#1A0B0D] bg-[#0284C7] text-white dark:border-white/50'
                    : 'border-[#1A0B0D]/25 bg-[#F4F6F8] text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-300'
                }`}
              >
                {teamBName}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {HEATMAP_CATEGORY_META.map((cat) => {
                const active = brushCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setBrushCategory(cat.key)}
                    className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                      active
                        ? 'border-[#1A0B0D] bg-[#1A0B0D] text-white dark:border-white/60 dark:bg-white dark:text-[#1A0B0D]'
                        : 'border-[#1A0B0D]/20 bg-[#F4F6F8] text-[#2A1518]/75 hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <PitchHeatmap
            heatmap={heatmap}
            theme={theme}
            teamAName={teamAName}
            teamBName={teamBName}
            teamAColor={teamAColor}
            teamBColor={teamBColor}
            appAccent={appAccent}
            showPoints={showPoints}
            interactive
            onPitchClick={handlePitchClick}
            showZones
            forceMode="points"
          />

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {fileCoordsCount > 0 && (
              <button
                type="button"
                onClick={onImportFromFileCoords}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#22C55E] bg-[#22C55E]/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#22C55E] dark:text-emerald-100 dark:hover:text-[#1A0B0D]"
              >
                <Crosshair className="h-3 w-3" />
                Cargar {fileCoordsCount} coord. X/Y del archivo
              </button>
            )}

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D]/30 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
            >
              <Sparkles className="h-3 w-3" style={{ color: 'var(--cs-accent)' }} />
              Cargar ejemplo
            </button>

            <button
              type="button"
              onClick={() =>
                patchHeatmap({
                  attackDirection: attackDirection === 'right' ? 'left' : 'right',
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D]/30 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Ataque: {attackDirection === 'right' ? '→ Der.' : '← Izq.'}
            </button>

            <button
              type="button"
              onClick={() => setShowPoints((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D]/30 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
            >
              {showPoints ? (
                <Eye className="h-3 w-3" />
              ) : (
                <EyeOff className="h-3 w-3" />
              )}
              {showPoints ? 'Ocultar puntos' : 'Mostrar puntos'}
            </button>

            <button
              type="button"
              disabled={currentPoints.length === 0}
              onClick={handleUndoPoint}
              className="inline-flex cursor-pointer items-center gap-1 border border-[#1A0B0D]/30 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
            >
              <Undo2 className="h-3 w-3" />
              Deshacer
            </button>

            <button
              type="button"
              disabled={currentPoints.length === 0}
              onClick={handleClearPoints}
              className="inline-flex cursor-pointer items-center gap-1 border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3 w-3" />
              Limpiar
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-[#1A0B0D]/30 bg-white px-4 py-6 text-center transition hover:border-[var(--cs-accent)] hover:bg-[var(--cs-accent-soft)] dark:border-[#4B2B31] dark:bg-[#1C0D10]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageFile(file);
                e.target.value = '';
              }}
            />
            {uploading ? (
              <div className="flex items-center gap-2 text-xs font-bold text-[#1A0B0D] dark:text-slate-200">
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--cs-accent)' }} />
                Optimizando imagen para Firestore...
              </div>
            ) : (
              <>
                <Upload className="mb-2 h-5 w-5" style={{ color: 'var(--cs-accent)' }} />
                <p className="text-xs font-bold text-[#1A0B0D] dark:text-[#F8FAFC]">
                  Subí el mapa de calor exportado (.png, .jpg o .webp)
                </p>
                <p className="mt-1 text-[11px] text-[#2A1518]/60 dark:text-slate-400">
                  Se comprime automáticamente (&lt;260 KB) para guardarse en VideoCAT y exportarse en PNG/PDF.
                </p>
              </>
            )}
          </div>

          <label className="block">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#2A1518]/75 tabular-nums-mono dark:text-slate-300">
              O pegá una URL externa (https://...)
            </span>
            <input
              type="url"
              value={heatmap?.imageUrl ?? ''}
              onChange={(e) =>
                patchHeatmap({
                  imageUrl: e.target.value,
                  imageDataUrl: e.target.value.trim()
                    ? undefined
                    : heatmap?.imageDataUrl,
                })
              }
              placeholder="https://..."
              className="w-full border-[1.5px] border-[#1A0B0D]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
            />
          </label>

          {uploadError && (
            <div className="border border-[#EF4444] bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#EF4444]">
              {uploadError}
            </div>
          )}

          {hasImage && (
            <div className="space-y-2">
              <PitchHeatmap
                heatmap={heatmap}
                theme={theme}
                teamAName={teamAName}
                teamBName={teamBName}
                teamAColor={teamAColor}
                teamBColor={teamBColor}
                appAccent={appAccent}
                forceMode="image"
                compact
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold tabular-nums-mono">
                <span className="text-[#22C55E]">
                  {heatmap?.imageDataUrl
                    ? `Imagen lista · ~${estimateDataUrlKb(heatmap.imageDataUrl)} KB (guardada en el partido)`
                    : 'Imagen externa vinculada'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    patchHeatmap({ imageDataUrl: undefined, imageUrl: undefined })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                  Quitar imagen
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
