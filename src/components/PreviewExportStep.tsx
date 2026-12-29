import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toBlob } from 'html-to-image';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Instagram,
  Loader2,
  MessageCircle,
  Moon,
  Smartphone,
  Sun,
} from 'lucide-react';
import {
  FORMAT_LIST,
  FORMAT_SPECS,
  type ExportFormat,
  type MatchMetadata,
  type MatchStats,
  type ThemeMode,
} from '../types';
import { SlideCornerCorto } from './slides/SlideCornerCorto';
import { SlideCuartos } from './slides/SlideCuartos';
import { SlideResumen } from './slides/SlideResumen';
import { getSlidePalette } from './slides/slideTheme';

interface PreviewExportStepProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
  onToggleTheme: () => void;
  onFormatChange: (format: ExportFormat) => void;
}

type SlideId = 'resumen' | 'corner-corto' | 'cuartos';

interface SlideDescriptor {
  id: SlideId;
  code: string;
  title: string;
  subtitle: string;
  fileSuffix: string;
}

const SLIDE_LIST: SlideDescriptor[] = [
  {
    id: 'resumen',
    code: '01/03',
    title: 'Placa 1 · Resumen',
    subtitle: 'Marcador principal, tabla comparativa de KPIs y goles por cuarto.',
    fileSuffix: '01-resumen',
  },
  {
    id: 'corner-corto',
    code: '02/03',
    title: 'Placa 2 · Áreas y Córner Corto',
    subtitle: 'Ingresos al área, tiros al arco y efectividad de córner corto.',
    fileSuffix: '02-area-corner-corto',
  },
  {
    id: 'cuartos',
    code: '03/03',
    title: 'Placa 3 · Ritmo por Cuartos',
    subtitle: 'Comparativa de intensidad Q1, Q2, Q3 y Q4 en gráfico de barras.',
    fileSuffix: '03-ritmo-cuartos',
  },
];

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildWhatsAppCaption(
  metadata: MatchMetadata,
  stats: MatchStats
): string {
  const scoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : stats.teamA.goals;
  const scoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : stats.teamB.goals;
  const header = [metadata.tournament, metadata.matchDate]
    .filter(Boolean)
    .join(' · ');

  const lines = [
    `*${metadata.teamAName} ${scoreA} – ${scoreB} ${metadata.teamBName}*`,
    header ? `_${header}_` : null,
    `Ingresos al área: ${stats.teamA.circleEntries} vs ${stats.teamB.circleEntries}`,
    `Tiros al arco: ${stats.teamA.shots} vs ${stats.teamB.shots}`,
    `Córners cortos: ${stats.teamA.penaltyCornerGoals}/${stats.teamA.penaltyCorners} (${stats.teamA.penaltyCornerEffectiveness}%) vs ${stats.teamB.penaltyCornerGoals}/${stats.teamB.penaltyCorners} (${stats.teamB.penaltyCornerEffectiveness}%)`,
    metadata.footerHandle ? `\n${metadata.footerHandle}` : null,
  ].filter(Boolean);

  return lines.join('\n');
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyBlobToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': blob }),
    ]);
    return true;
  } catch {
    return false;
  }
}

interface ScaledSlidePreviewProps {
  showSafeZone: boolean;
  theme: ThemeMode;
  format: ExportFormat;
  children: ReactNode;
}

function ScaledSlidePreview({
  showSafeZone,
  theme,
  format,
  children,
}: ScaledSlidePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spec = FORMAT_SPECS[format];
  const [scale, setScale] = useState(0.32);
  const palette = getSlidePalette(theme);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / spec.width);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [spec.width, spec.height]);

  const isIg = format === 'ig-feed' || format === 'ig-story';
  const safeTop = spec.safeTopPx ?? 40;
  const safeBottom = spec.safeBottomPx ?? 40;
  const safeSide = spec.safeSidePx ?? 40;

  return (
    <div className="w-full border-[1.5px] border-[#0A192F] dark:border-[#38BDF8]/50">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: spec.aspectCss,
          backgroundColor: palette.exportBg,
        }}
      >
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{
            width: `${spec.width}px`,
            height: `${spec.height}px`,
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>

        {/* Optional Instagram safe-margin guide (preview only, never exported) */}
        {showSafeZone && isIg && (
          <div
            className="pointer-events-none absolute border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/5"
            style={{
              top: `${(safeTop / spec.height) * 100}%`,
              bottom: `${(safeBottom / spec.height) * 100}%`,
              left: `${(safeSide / spec.width) * 100}%`,
              right: `${(safeSide / spec.width) * 100}%`,
            }}
          >
            <span className="absolute right-1.5 top-1 bg-[#38BDF8] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0A192F] tabular-nums-mono">
              {format === 'ig-story' ? 'Zona segura Historia' : 'Margen IG Feed'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

type ActionKind = 'download' | 'copy' | 'share';

export function PreviewExportStep({
  metadata,
  stats,
  theme,
  format,
  onToggleTheme,
  onFormatChange,
}: PreviewExportStepProps) {
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const spec = FORMAT_SPECS[format];
  const isIgFormat = format === 'ig-feed' || format === 'ig-story';
  const whatsappText = buildWhatsAppCaption(metadata, stats);
  const whatsappWebUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const exportRefs: Record<SlideId, React.RefObject<HTMLDivElement | null>> = {
    resumen: useRef<HTMLDivElement>(null),
    'corner-corto': useRef<HTMLDivElement>(null),
    cuartos: useRef<HTMLDivElement>(null),
  };

  const renderSlide = (id: SlideId) => {
    if (id === 'resumen') {
      return (
        <SlideResumen
          metadata={metadata}
          stats={stats}
          theme={theme}
          format={format}
        />
      );
    }
    if (id === 'corner-corto') {
      return (
        <SlideCornerCorto
          metadata={metadata}
          stats={stats}
          theme={theme}
          format={format}
        />
      );
    }
    return (
      <SlideCuartos
        metadata={metadata}
        stats={stats}
        theme={theme}
        format={format}
      />
    );
  };

  const getFileName = (slide: SlideDescriptor) => {
    const baseName =
      slugify(`${metadata.teamAName}-vs-${metadata.teamBName}`) || 'partido';
    const modeTag = theme === 'dark' ? 'oscuro' : 'claro';
    return `cortestats-${baseName}-${slide.fileSuffix}-${spec.fileSlug}-${modeTag}.png`;
  };

  const renderSlideBlob = async (slide: SlideDescriptor): Promise<Blob> => {
    const node = exportRefs[slide.id].current;
    if (!node) {
      throw new Error('No se encontró el nodo de exportación.');
    }

    await document.fonts.ready;

    const palette = getSlidePalette(theme);
    const options = {
      width: spec.width,
      height: spec.height,
      canvasWidth: spec.width,
      canvasHeight: spec.height,
      pixelRatio: 1,
      cacheBust: true,
      backgroundColor: palette.exportBg,
    };

    let blob: Blob | null;
    try {
      blob = await toBlob(node, options);
    } catch {
      blob = await toBlob(node, { ...options, skipFonts: true });
    }

    if (!blob) {
      throw new Error('No se pudo generar la imagen PNG.');
    }
    return blob;
  };

  const markDone = (key: string) => {
    setDoneMap((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setDoneMap((prev) => ({ ...prev, [key]: false }));
    }, 2400);
  };

  const handleSlideAction = async (
    slide: SlideDescriptor,
    action: ActionKind
  ) => {
    const key = `${slide.id}:${action}`;
    setExportError(null);
    setStatusMessage(null);
    setBusyKey(key);

    try {
      const blob = await renderSlideBlob(slide);
      const fileName = getFileName(slide);

      if (action === 'download') {
        triggerBlobDownload(blob, fileName);
        markDone(key);
        return;
      }

      if (action === 'copy') {
        const copied = await copyBlobToClipboard(blob);
        if (copied) {
          markDone(key);
          setStatusMessage(
            `${slide.title} copiada al portapapeles · Pegala en WhatsApp o donde quieras (Ctrl+V).`
          );
        } else {
          triggerBlobDownload(blob, fileName);
          markDone(key);
          setStatusMessage(
            `Tu navegador no permitió copiar imágenes directo: se descargó ${fileName}.`
          );
        }
        return;
      }

      // action === 'share' (WhatsApp / native share sheet)
      const file = new File([blob], fileName, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        try {
          await nav.share({
            files: [file],
            title: `${metadata.teamAName} vs ${metadata.teamBName} · CorteStats`,
            text: whatsappText,
          });
          markDone(key);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          throw err;
        }
        return;
      }

      // Desktop fallback: copy PNG for instant Ctrl+V inside WhatsApp Web/Desktop
      const copied = await copyBlobToClipboard(blob);
      if (copied) {
        markDone(key);
        setStatusMessage(
          `Placa copiada al portapapeles · Abrí WhatsApp y pegala con Ctrl+V.`
        );
      } else {
        triggerBlobDownload(blob, fileName);
        markDone(key);
        setStatusMessage(
          `Se descargó ${fileName} lista para adjuntar en tu chat de WhatsApp.`
        );
      }
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Error al procesar ${slide.title}: ${err.message}`
          : `No se pudo procesar ${slide.title}.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkAction = async (action: 'download-all' | 'share-all') => {
    setExportError(null);
    setStatusMessage(null);
    setBusyKey(action);

    try {
      const files: { blob: Blob; fileName: string; file: File }[] = [];
      for (const slide of SLIDE_LIST) {
        const blob = await renderSlideBlob(slide);
        const fileName = getFileName(slide);
        files.push({
          blob,
          fileName,
          file: new File([blob], fileName, { type: 'image/png' }),
        });
      }

      if (action === 'download-all') {
        for (const item of files) {
          triggerBlobDownload(item.blob, item.fileName);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
        setStatusMessage(
          `Se descargaron las 3 placas en formato ${spec.shortLabel} (${spec.width}×${spec.height}px).`
        );
        markDone(action);
        return;
      }

      // share-all
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      const shareFiles = files.map((f) => f.file);
      if (
        typeof nav.share === 'function' &&
        nav.canShare?.({ files: shareFiles })
      ) {
        try {
          await nav.share({
            files: shareFiles,
            title: `${metadata.teamAName} vs ${metadata.teamBName} · CorteStats`,
            text: whatsappText,
          });
          markDone(action);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          throw err;
        }
        return;
      }

      // Desktop fallback: download all 3 + copy caption text
      for (const item of files) {
        triggerBlobDownload(item.blob, item.fileName);
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
      try {
        await navigator.clipboard?.writeText(whatsappText);
      } catch {
        // Ignore clipboard text error
      }
      setStatusMessage(
        `Se descargaron las 3 placas (${spec.shortLabel}) y se copió el resumen del partido para pegar en WhatsApp.`
      );
      markDone(action);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Error al exportar las placas: ${err.message}`
          : 'No se pudieron exportar las placas.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section
      id="paso-3"
      className="border-2 border-[#0A192F] bg-[#F8FAFC] shadow-[4px_4px_0px_#0A192F] dark:border-[#38BDF8]/45 dark:bg-[#0A192F] dark:shadow-[4px_4px_0px_#020617]"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#0A192F] bg-[#F4F6F8] px-6 py-4 dark:border-[#38BDF8]/35 dark:bg-[#0D203B]">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#0A192F] bg-[#0A192F] text-xs font-bold text-white tabular-nums-mono dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F]">
            03
          </span>
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-[#0A192F] dark:text-[#F8FAFC]">
              Vista previa y exportación
            </h2>
            <p className="text-xs font-medium text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
              {spec.shortLabel.toUpperCase()} · {spec.width}×{spec.height}PX PNG
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0A192F] transition hover:border-[#0A192F] dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8]"
          >
            {theme === 'dark' ? (
              <>
                <Moon className="h-3.5 w-3.5 text-[#38BDF8]" />
                Placa: Oscura
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[#0A192F]" />
                Placa: Clara
              </>
            )}
          </button>

          {isIgFormat && (
            <button
              type="button"
              onClick={() => setShowSafeZone((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                showSafeZone
                  ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#0A192F] dark:text-[#F8FAFC]'
                  : 'border-[#0A192F]/35 bg-white text-[#0A192F] hover:border-[#0A192F] dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Guía margen IG
            </button>
          )}

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => handleBulkAction('download-all')}
            className="inline-flex cursor-pointer items-center gap-2 border-[1.5px] border-[#0A192F] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0A192F]"
          >
            {busyKey === 'download-all' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Descargar 3 (PNG)
          </button>

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => handleBulkAction('share-all')}
            className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#0A192F] bg-[#22C55E] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#0A192F]"
          >
            {busyKey === 'share-all' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Preparando 3 placas...
              </>
            ) : (
              <>
                <MessageCircle className="h-3.5 w-3.5" />
                Enviar 3 por WhatsApp
              </>
            )}
          </button>
        </div>
      </div>

      {/* Format Selector Bar (WhatsApp vs IG Feed vs IG Story) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0A192F]/15 bg-white px-6 py-3.5 dark:border-slate-700/80 dark:bg-[#091426]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
            Formato de salida:
          </span>
          <div
            role="group"
            aria-label="Formato de placa"
            className="inline-flex flex-wrap border-[1.5px] border-[#0A192F] bg-[#F4F6F8] dark:border-[#38BDF8]/50 dark:bg-[#0F1E36]"
          >
            {FORMAT_LIST.map((item, idx) => {
              const isActive = format === item.id;
              const Icon =
                item.id === 'whatsapp'
                  ? MessageCircle
                  : item.id === 'ig-feed'
                    ? Instagram
                    : Smartphone;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onFormatChange(item.id)}
                  aria-pressed={isActive}
                  className={`inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition tabular-nums-mono ${
                    idx > 0
                      ? 'border-l-[1.5px] border-[#0A192F] dark:border-[#38BDF8]/40'
                      : ''
                  } ${
                    isActive
                      ? item.id === 'whatsapp'
                        ? 'bg-[#22C55E] text-[#0A192F]'
                        : 'bg-[#38BDF8] text-[#0A192F]'
                      : 'text-[#0A192F]/75 hover:bg-white dark:text-slate-300 dark:hover:bg-[#172B4D] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  <span className="opacity-70">({item.ratioLabel})</span>
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-[11px] font-semibold tracking-wider text-[#0F172A]/60 tabular-nums-mono dark:text-slate-400">
          {format === 'whatsapp'
            ? 'Optimizado para chats y grupos de WhatsApp'
            : format === 'ig-feed'
              ? 'Proporción 4:5 vertical para el Feed de Instagram'
              : 'Proporción 9:16 con márgenes seguros para Historias / Estados'}
        </span>
      </div>

      <div className="p-6">
        {exportError && (
          <div className="mb-4 border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 px-4 py-2.5 text-xs font-semibold text-[#0A192F] dark:bg-[#EF4444]/15 dark:text-red-100">
            {exportError}
          </div>
        )}

        {statusMessage && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/12 px-4 py-3 text-xs font-semibold text-[#0A192F] dark:bg-[#22C55E]/18 dark:text-emerald-100">
            <span>{statusMessage}</span>
            <a
              href={whatsappWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#0A192F] bg-[#22C55E] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white dark:border-[#22C55E]"
            >
              Abrir WhatsApp
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Responsive 3-column Live Scaled Preview Grid */}
        <div
          className={`grid gap-6 md:grid-cols-2 ${
            format === 'ig-story' ? 'xl:grid-cols-3' : 'xl:grid-cols-3'
          }`}
        >
          {SLIDE_LIST.map((slide) => {
            const shareKey = `${slide.id}:share`;
            const copyKey = `${slide.id}:copy`;
            const downloadKey = `${slide.id}:download`;
            const isSharing = busyKey === shareKey;
            const isCopying = busyKey === copyKey;
            const isDownloading = busyKey === downloadKey;

            return (
              <article
                key={slide.id}
                className="flex min-w-0 flex-col border-[1.5px] border-[#0A192F]/25 bg-white p-4 dark:border-slate-700 dark:bg-[#0F1E36]"
              >
                <ScaledSlidePreview
                  showSafeZone={showSafeZone}
                  theme={theme}
                  format={format}
                >
                  {renderSlide(slide.id)}
                </ScaledSlidePreview>

                <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold uppercase text-[#0A192F] dark:text-[#F8FAFC]">
                        {slide.title}
                      </h3>
                      <span className="shrink-0 border border-[#0A192F]/20 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]/75 tabular-nums-mono dark:border-slate-600 dark:bg-[#091426] dark:text-slate-300">
                        {spec.width}×{spec.height}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#0F172A]/65 dark:text-slate-300">
                      {slide.subtitle}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleSlideAction(slide, 'share')}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#0A192F] bg-[#22C55E] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#0A192F]"
                    >
                      {isSharing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Preparando...
                        </>
                      ) : doneMap[shareKey] ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Lista para WhatsApp
                        </>
                      ) : (
                        <>
                          <MessageCircle className="h-3.5 w-3.5" />
                          Enviar por WhatsApp
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => handleSlideAction(slide, 'copy')}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-[1.5px] border-[#0A192F]/35 bg-[#F4F6F8] px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#0A192F] transition hover:border-[#0A192F] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-[#091426] dark:text-slate-200 dark:hover:border-[#38BDF8]"
                      >
                        {isCopying ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : doneMap[copyKey] ? (
                          <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {doneMap[copyKey] ? 'Copiada' : 'Copiar'}
                      </button>

                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => handleSlideAction(slide, 'download')}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-[1.5px] border-[#0A192F] bg-[#0A192F] px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#38BDF8] hover:text-[#0A192F] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F] dark:hover:bg-white"
                      >
                        {isDownloading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : doneMap[downloadKey] ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        {doneMap[downloadKey] ? 'Descargada' : 'PNG'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Off-screen unscaled export stage matching active format dimensions */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 -z-10 flex flex-col gap-6"
      >
        <div
          ref={exportRefs.resumen}
          style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
        >
          <SlideResumen
            metadata={metadata}
            stats={stats}
            theme={theme}
            format={format}
          />
        </div>
        <div
          ref={exportRefs['corner-corto']}
          style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
        >
          <SlideCornerCorto
            metadata={metadata}
            stats={stats}
            theme={theme}
            format={format}
          />
        </div>
        <div
          ref={exportRefs.cuartos}
          style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
        >
          <SlideCuartos
            metadata={metadata}
            stats={stats}
            theme={theme}
            format={format}
          />
        </div>
      </div>
    </section>
  );
}
