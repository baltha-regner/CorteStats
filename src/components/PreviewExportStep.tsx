import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GripVertical,
  Instagram,
  Loader2,
  MessageCircle,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  FORMAT_LIST,
  FORMAT_SPECS,
  type ChartSeriesKey,
  type ExportFormat,
  type HeatmapPointCategory,
  type HeatmapTeamSide,
  type KpiItemKey,
  type MatchMetadata,
  type MatchStats,
  type SlideBlockConfig,
  type SlideBlockType,
  type SlideLayoutConfig,
  type TacticalFieldKey,
  type ThemeMode,
} from '../types';
import { hasHeatmapData, HEATMAP_CATEGORY_META } from '../utils/heatmap';
import {
  BLOCK_CATALOG,
  BLOCK_CATALOG_MAP,
  CHART_SERIES_OPTIONS,
  cloneSlideLayouts,
  createBlankSlide,
  createBlock,
  DEFAULT_SLIDE_LAYOUTS,
  duplicateSlideLayout,
  estimateSlideUsagePct,
  KPI_OPTIONS,
  loadSlideLayouts,
  saveSlideLayouts,
  TACTICAL_FIELD_OPTIONS,
} from '../utils/slideDefaults';
import {
  PdfReportPage1,
  PdfReportPage2,
  PdfReportPage3,
  PdfReportPageHeatmap,
} from './pdf/PdfReportDocument';
import { DynamicSlide } from './slides/DynamicSlide';
import { getSlidePalette } from './slides/slideTheme';

interface PreviewExportStepProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  format: ExportFormat;
  appAccent: string;
  onToggleTheme: () => void;
  onFormatChange: (format: ExportFormat) => void;
}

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
    stats.teamA.recoveries + stats.teamA.turnovers > 0
      ? `Recup./Pérd. (${metadata.teamAName}): ${stats.teamA.recoveries} / ${stats.teamA.turnovers} (Bal. ${stats.teamA.possessionBalance > 0 ? `+${stats.teamA.possessionBalance}` : stats.teamA.possessionBalance})`
      : null,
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

interface ScaledBoxProps {
  width: number;
  height: number;
  aspectCss: string;
  bgColor: string;
  overlay?: ReactNode;
  children: ReactNode;
}

function ScaledBox({
  width,
  height,
  aspectCss,
  bgColor,
  overlay,
  children,
}: ScaledBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const clientWidth = el.clientWidth;
      if (clientWidth > 0) {
        setScale(clientWidth / width);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width, height]);

  return (
    <div className="w-full border-[1.5px] border-[#1A0B0D] dark:border-[var(--cs-accent-border)]">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: aspectCss,
          backgroundColor: bgColor,
        }}
      >
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>
        {overlay}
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
  appAccent,
  onToggleTheme,
  onFormatChange,
}: PreviewExportStepProps) {
  const [slideLayouts, setSlideLayouts] = useState<SlideLayoutConfig[]>(() =>
    loadSlideLayouts()
  );
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    slideId: string;
    fromIndex: number;
  } | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    saveSlideLayouts(slideLayouts);
  }, [slideLayouts]);

  const spec = FORMAT_SPECS[format];
  const palette = getSlidePalette(theme, {
    appAccent,
    teamAColor: metadata.teamAColor,
    teamBColor: metadata.teamBColor,
  });
  const isIgFormat = format === 'ig-feed' || format === 'ig-story';
  const whatsappText = buildWhatsAppCaption(metadata, stats);
  const whatsappWebUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const pdfPage1Ref = useRef<HTMLDivElement>(null);
  const pdfPage2Ref = useRef<HTMLDivElement>(null);
  const pdfPage3Ref = useRef<HTMLDivElement>(null);
  const pdfPageHeatmapRef = useRef<HTMLDivElement>(null);
  const slideExportNodesRef = useRef<Map<string, HTMLDivElement | null>>(
    new Map()
  );

  const hasPossession = stats.teamA.recoveries > 0 || stats.teamA.turnovers > 0;
  const hasTacticalBreakdown =
    stats.tacticalBreakdown.totalWithExecution > 0 ||
    stats.tacticalBreakdown.totalWithOutcome > 0 ||
    stats.tacticalBreakdown.totalWithBlockType > 0 ||
    hasPossession;
  const hasHeatmap = hasHeatmapData(metadata.heatmap);
  const totalPdfPages = (2 + (hasTacticalBreakdown ? 1 : 0) + (hasHeatmap ? 1 : 0)) as
    | 2
    | 3
    | 4;
  const heatmapPageNumber = hasTacticalBreakdown ? 4 : 3;
  const totalSlides = slideLayouts.length;

  const updateSlide = (
    slideId: string,
    updater: (slide: SlideLayoutConfig) => SlideLayoutConfig
  ) => {
    setSlideLayouts((prev) =>
      prev.map((slide) => (slide.id === slideId ? updater(slide) : slide))
    );
  };

  const handleAddSlide = () => {
    const newSlide = createBlankSlide(slideLayouts.length + 1);
    setSlideLayouts((prev) => [...prev, newSlide]);
    setEditingSlideId(newSlide.id);
    setStatusMessage(`Se creó "${newSlide.title}". Agregale bloques para armarla.`);
  };

  const handleDuplicateSlide = (slide: SlideLayoutConfig) => {
    const copy = duplicateSlideLayout(slide);
    setSlideLayouts((prev) => {
      const idx = prev.findIndex((s) => s.id === slide.id);
      if (idx === -1) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setEditingSlideId(copy.id);
  };

  const handleDeleteSlide = (slideId: string) => {
    setSlideLayouts((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((s) => s.id !== slideId);
    });
    if (editingSlideId === slideId) setEditingSlideId(null);
  };

  const handleRestoreDefaults = () => {
    const fresh = cloneSlideLayouts(DEFAULT_SLIDE_LAYOUTS);
    setSlideLayouts(fresh);
    setEditingSlideId(null);
    setStatusMessage('Se restauraron las 3 placas base de CorteStats.');
  };

  const handleAddBlock = (slideId: string, type: SlideBlockType) => {
    const newBlock = createBlock(type);
    updateSlide(slideId, (slide) => ({
      ...slide,
      blocks: [...slide.blocks, newBlock],
    }));
  };

  const handleRemoveBlock = (slideId: string, blockId: string) => {
    updateSlide(slideId, (slide) => ({
      ...slide,
      blocks: slide.blocks.filter((b) => b.id !== blockId),
    }));
  };

  const handleMoveBlock = (
    slideId: string,
    fromIndex: number,
    toIndex: number
  ) => {
    updateSlide(slideId, (slide) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= slide.blocks.length ||
        toIndex >= slide.blocks.length
      ) {
        return slide;
      }
      const nextBlocks = [...slide.blocks];
      const [moved] = nextBlocks.splice(fromIndex, 1);
      nextBlocks.splice(toIndex, 0, moved);
      return { ...slide, blocks: nextBlocks };
    });
  };

  const handleUpdateBlock = (
    slideId: string,
    blockId: string,
    patch: Partial<SlideBlockConfig>
  ) => {
    updateSlide(slideId, (slide) => ({
      ...slide,
      blocks: slide.blocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    }));
  };

  const handleToggleKpiKey = (
    slideId: string,
    block: SlideBlockConfig,
    key: KpiItemKey
  ) => {
    const current =
      block.kpiKeys && block.kpiKeys.length > 0
        ? block.kpiKeys
        : [
            'circleEntries',
            'shots',
            'penaltyCorners',
            'penaltyCornerEffectiveness',
          ];
    const exists = current.includes(key);
    const next = exists
      ? current.filter((k) => k !== key)
      : [...current, key];
    if (next.length === 0) return;
    handleUpdateBlock(slideId, block.id, { kpiKeys: next as KpiItemKey[] });
  };

  const getBaseSlug = () =>
    slugify(`${metadata.teamAName}-vs-${metadata.teamBName}`) || 'partido';

  const getModeTag = () => (theme === 'dark' ? 'oscuro' : 'claro');

  const getSlideFileName = (slide: SlideLayoutConfig, index: number) =>
    `cortestats-${getBaseSlug()}-${String(index + 1).padStart(2, '0')}-${
      slugify(slide.title) || 'placa'
    }-${spec.fileSlug}-${getModeTag()}.png`;

  const getPdfFileName = () =>
    `cortestats-${getBaseSlug()}-reporte-${getModeTag()}.pdf`;

  const renderSlideBlob = async (slide: SlideLayoutConfig): Promise<Blob> => {
    const node = slideExportNodesRef.current.get(slide.id);
    if (!node) throw new Error('No se encontró el nodo de exportación.');

    await document.fonts.ready;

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

    if (!blob) throw new Error('No se pudo generar la imagen PNG.');
    return blob;
  };

  const buildPdfBlob = async (): Promise<Blob> => {
    const p1 = pdfPage1Ref.current;
    const p2 = pdfPage2Ref.current;
    const p3 = pdfPage3Ref.current;
    if (!p1 || !p2) {
      throw new Error('No se encontraron las páginas del reporte PDF.');
    }

    await document.fonts.ready;

    const capturePage = async (node: HTMLElement): Promise<string> => {
      const options = {
        width: 794,
        height: 1123,
        canvasWidth: 1588,
        canvasHeight: 2246,
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: palette.exportBg,
      };
      try {
        return await toPng(node, options);
      } catch {
        return await toPng(node, { ...options, skipFonts: true });
      }
    };

    const [img1, img2, img3, imgHeatmap] = await Promise.all([
      capturePage(p1),
      capturePage(p2),
      hasTacticalBreakdown && p3 ? capturePage(p3) : Promise.resolve(null),
      hasHeatmap && pdfPageHeatmapRef.current
        ? capturePage(pdfPageHeatmapRef.current)
        : Promise.resolve(null),
    ]);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    pdf.addImage(img1, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    pdf.addPage('a4', 'portrait');
    pdf.addImage(img2, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    if (img3) {
      pdf.addPage('a4', 'portrait');
      pdf.addImage(img3, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    }
    if (imgHeatmap) {
      pdf.addPage('a4', 'portrait');
      pdf.addImage(imgHeatmap, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    }

    return pdf.output('blob');
  };

  const markDone = (key: string) => {
    setDoneMap((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setDoneMap((prev) => ({ ...prev, [key]: false }));
    }, 2400);
  };

  const handlePdfAction = async (action: 'download' | 'share') => {
    const key = `pdf:${action}`;
    setExportError(null);
    setStatusMessage(null);
    setBusyKey(key);

    try {
      const pdfBlob = await buildPdfBlob();
      const fileName = getPdfFileName();

      if (action === 'download') {
        triggerBlobDownload(pdfBlob, fileName);
        markDone(key);
        setStatusMessage(
          `Reporte PDF descargado (${fileName}) · ${totalPdfPages} páginas A4 con el análisis completo.`
        );
        return;
      }

      const pdfFile = new File([pdfBlob], fileName, {
        type: 'application/pdf',
      });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (
        typeof nav.share === 'function' &&
        nav.canShare?.({ files: [pdfFile] })
      ) {
        try {
          await nav.share({
            files: [pdfFile],
            title: `${metadata.teamAName} vs ${metadata.teamBName} · Reporte Táctico`,
            text: whatsappText,
          });
          markDone(key);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          throw err;
        }
        return;
      }

      triggerBlobDownload(pdfBlob, fileName);
      try {
        await navigator.clipboard?.writeText(whatsappText);
      } catch {
        // Ignore clipboard errors
      }
      markDone(key);
      setStatusMessage(
        `Se descargó ${fileName} y se copió el resumen del partido. Adjuntá el PDF en tu chat de WhatsApp.`
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Error al generar el PDF: ${err.message}`
          : 'No se pudo generar el reporte PDF.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleSlideAction = async (
    slide: SlideLayoutConfig,
    index: number,
    action: ActionKind
  ) => {
    const key = `${slide.id}:${action}`;
    setExportError(null);
    setStatusMessage(null);
    setBusyKey(key);

    try {
      const blob = await renderSlideBlob(slide);
      const fileName = getSlideFileName(slide, index);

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
            `"${slide.title}" copiada al portapapeles · Pegala en WhatsApp o donde quieras (Ctrl+V).`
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

      const file = new File([blob], fileName, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (
        typeof nav.share === 'function' &&
        nav.canShare?.({ files: [file] })
      ) {
        try {
          await nav.share({
            files: [file],
            title: `${metadata.teamAName} vs ${metadata.teamBName} · CorteStats`,
            text: whatsappText,
          });
          markDone(key);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          throw err;
        }
        return;
      }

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
          ? `Error al procesar "${slide.title}": ${err.message}`
          : `No se pudo procesar "${slide.title}".`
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
      for (let i = 0; i < slideLayouts.length; i++) {
        const slide = slideLayouts[i];
        const blob = await renderSlideBlob(slide);
        const fileName = getSlideFileName(slide, i);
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
          `Se descargaron las ${totalSlides} placas PNG (${spec.shortLabel} · ${spec.width}×${spec.height}px).`
        );
        markDone(action);
        return;
      }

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
          if (err instanceof DOMException && err.name === 'AbortError') return;
          throw err;
        }
        return;
      }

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
        `Se descargaron las ${totalSlides} placas PNG (${spec.shortLabel}) y se copió el resumen del partido para WhatsApp.`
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

  const safeOverlay =
    showSafeZone && isIgFormat ? (
      <div
        className="pointer-events-none absolute border-2 border-dashed border-[var(--cs-accent)] bg-[var(--cs-accent-soft)]"
        style={{
          top: `${((spec.safeTopPx ?? 40) / spec.height) * 100}%`,
          bottom: `${((spec.safeBottomPx ?? 40) / spec.height) * 100}%`,
          left: `${((spec.safeSidePx ?? 40) / spec.width) * 100}%`,
          right: `${((spec.safeSidePx ?? 40) / spec.width) * 100}%`,
        }}
      >
        <span className="absolute right-1.5 top-1 bg-[var(--cs-accent)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1A0B0D] tabular-nums-mono">
          {format === 'ig-story' ? 'Zona segura Historia' : 'Margen IG Feed'}
        </span>
      </div>
    ) : null;

  return (
    <section
      id="paso-3"
      className="border-2 border-[#1A0B0D] bg-[#FFFFFF] shadow-[4px_4px_0px_#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F] dark:shadow-[4px_4px_0px_#080304]"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] px-6 py-4 dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent)] text-xs font-bold text-[var(--cs-accent-text)] tabular-nums-mono dark:border-[var(--cs-accent)] dark:bg-[var(--cs-accent)] dark:text-[var(--cs-accent-text)]">
            03
          </span>
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
              Vista previa y exportación
            </h2>
            <p className="text-xs font-medium text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
              REPORTE PDF COMPLETO (A4) · PLACAS PNG DINÁMICAS PARA CELULAR
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)]"
        >
          {theme === 'dark' ? (
            <>
              <Moon className="h-3.5 w-3.5 text-[var(--cs-accent)]" />
              Tema salida: Oscuro
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[#1A0B0D]" />
              Tema salida: Claro
            </>
          )}
        </button>
      </div>

      <div className="space-y-8 p-6">
        {/* Status / Error Alerts */}
        {exportError && (
          <div className="border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 px-4 py-2.5 text-xs font-semibold text-[#1A0B0D] dark:bg-[#EF4444]/15 dark:text-red-100">
            {exportError}
          </div>
        )}

        {statusMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/12 px-4 py-3 text-xs font-semibold text-[#1A0B0D] dark:bg-[#22C55E]/18 dark:text-emerald-100">
            <span>{statusMessage}</span>
            <a
              href={whatsappWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#1A0B0D] bg-[#22C55E] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[#22C55E]"
            >
              Abrir WhatsApp
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* PRIMARY: Full A4 PDF Report */}
        <div className="border-2 border-[#1A0B0D] bg-white p-5 dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-[var(--cs-accent)]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
                    Reporte Táctico Completo (PDF · {totalPdfPages} págs A4)
                  </h3>
                  <span className="border border-[#1A0B0D] bg-[#22C55E] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1A0B0D] tabular-nums-mono">
                    Recomendado
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#2A1518]/70 dark:text-slate-300">
                  Incluye todos los datos del partido: minutos de gol, goles por
                  cuarto, 6 KPIs completos, tarjetas V/A/R, esquema de área,
                  ejecuciones de córner corto, gráfico y matriz completa Q1–Q4.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPdfPreview((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  showPdfPreview
                    ? 'border-[var(--cs-accent)] bg-[var(--cs-accent-soft-strong)] text-[#1A0B0D] dark:text-[#F8FAFC]'
                    : 'border-[#1A0B0D]/35 bg-[#F4F6F8] text-[#1A0B0D] hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {showPdfPreview ? 'Ocultar vista previa' : 'Vista previa PDF'}
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handlePdfAction('share')}
                className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#1A0B0D] bg-[#22C55E] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#1A0B0D]"
              >
                {busyKey === 'pdf:share' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generando PDF...
                  </>
                ) : doneMap['pdf:share'] ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    PDF listo
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-3.5 w-3.5" />
                    Enviar PDF por WhatsApp
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handlePdfAction('download')}
                className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#1A0B0D] bg-[#1A0B0D] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[var(--cs-accent)] hover:text-[var(--cs-accent-text)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[var(--cs-accent)] dark:bg-[var(--cs-accent)] dark:text-[var(--cs-accent-text)] dark:hover:bg-white"
              >
                {busyKey === 'pdf:download' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generando PDF...
                  </>
                ) : doneMap['pdf:download'] ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    PDF descargado
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Descargar PDF
                  </>
                )}
              </button>
            </div>
          </div>

          {showPdfPreview && (
            <div
              className={`mt-5 grid gap-5 border-t border-[#1A0B0D]/15 pt-5 dark:border-[#3D2227] ${
                totalPdfPages >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                  <span>Página 1 · Resumen y KPIs</span>
                  <span>A4</span>
                </div>
                <ScaledBox
                  width={794}
                  height={1123}
                  aspectCss="210 / 297"
                  bgColor={palette.exportBg}
                >
                  <PdfReportPage1
                    metadata={metadata}
                    stats={stats}
                    theme={theme}
                    totalPages={totalPdfPages}
                    appAccent={appAccent}
                  />
                </ScaledBox>
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                  <span>Página 2 · Área, CC y Matriz</span>
                  <span>A4</span>
                </div>
                <ScaledBox
                  width={794}
                  height={1123}
                  aspectCss="210 / 297"
                  bgColor={palette.exportBg}
                >
                  <PdfReportPage2
                    metadata={metadata}
                    stats={stats}
                    theme={theme}
                    totalPages={totalPdfPages}
                    appAccent={appAccent}
                  />
                </ScaledBox>
              </div>

              {hasTacticalBreakdown && (
                <div className="min-w-0">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                    <span>
                      {hasPossession
                        ? 'Página 3 · Posesión, Ejecución y Bloqueo'
                        : 'Página 3 · Ejecución y Bloqueo'}
                    </span>
                    <span>A4</span>
                  </div>
                  <ScaledBox
                    width={794}
                    height={1123}
                    aspectCss="210 / 297"
                    bgColor={palette.exportBg}
                  >
                    <PdfReportPage3
                      metadata={metadata}
                      stats={stats}
                      theme={theme}
                      totalPages={totalPdfPages}
                      appAccent={appAccent}
                    />
                  </ScaledBox>
                </div>
              )}

              {hasHeatmap && (
                <div className="min-w-0">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                    <span>Página {heatmapPageNumber} · Mapa de Calor</span>
                    <span>A4</span>
                  </div>
                  <ScaledBox
                    width={794}
                    height={1123}
                    aspectCss="210 / 297"
                    bgColor={palette.exportBg}
                  >
                    <PdfReportPageHeatmap
                      metadata={metadata}
                      stats={stats}
                      theme={theme}
                      totalPages={totalPdfPages}
                      pageNumber={heatmapPageNumber}
                      appAccent={appAccent}
                    />
                  </ScaledBox>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECONDARY: Dynamic Mobile-First PNG Slide Builder */}
        <div className="border-t-2 border-[#1A0B0D]/20 pt-6 dark:border-[#3D2227]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
                Placas Dinámicas en PNG · Armá cada placa a tu gusto
              </h3>
              <p className="mt-0.5 text-xs text-[#2A1518]/65 dark:text-slate-300">
                Tocá <strong>&ldquo;Personalizar&rdquo;</strong> en cualquier
                placa para elegir bloques, cambiar títulos y reordenar por
                arrastre ({spec.width}×{spec.height}px). Se guarda
                automáticamente en este navegador.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddSlide}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent)] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[var(--cs-accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva placa
              </button>

              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar 3 base
              </button>

              {isIgFormat && (
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                    showSafeZone
                      ? 'border-[var(--cs-accent)] bg-[var(--cs-accent-soft-strong)] text-[#1A0B0D] dark:text-[#F8FAFC]'
                      : 'border-[#1A0B0D]/35 bg-white text-[#1A0B0D] hover:border-[#1A0B0D] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)]'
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
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)] dark:hover:bg-[var(--cs-accent)] dark:hover:text-[var(--cs-accent-text)]"
              >
                {busyKey === 'download-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Descargar {totalSlides} PNG
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleBulkAction('share-all')}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-[#22C55E] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E]"
              >
                {busyKey === 'share-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageCircle className="h-3.5 w-3.5" />
                )}
                Enviar {totalSlides} por WhatsApp
              </button>
            </div>
          </div>

          {/* Format Selector Bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#1A0B0D]/20 bg-white px-4 py-3 dark:border-[#3D2227] dark:bg-[#14090B]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
                Formato PNG:
              </span>
              <div
                role="group"
                aria-label="Formato de placa PNG"
                className="inline-flex flex-wrap border-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] dark:border-[var(--cs-accent-border)] dark:bg-[#241216]"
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition tabular-nums-mono ${
                        idx > 0
                          ? 'border-l-[1.5px] border-[#1A0B0D] dark:border-[var(--cs-accent-border)]'
                          : ''
                      } ${
                        isActive
                          ? item.id === 'whatsapp'
                            ? 'bg-[#22C55E] text-[#1A0B0D]'
                            : 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                          : 'text-[#1A0B0D]/75 hover:bg-white dark:text-slate-300 dark:hover:bg-[#311A1F] dark:hover:text-white'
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

            <span className="text-[11px] font-semibold tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
              {format === 'whatsapp'
                ? 'Ideal para chats y grupos de WhatsApp'
                : format === 'ig-feed'
                  ? 'Proporción 4:5 para el Feed de Instagram'
                  : 'Proporción 9:16 con zona segura para Historias'}
            </span>
          </div>

          {/* Dynamic Preview Grid */}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {slideLayouts.map((slide, slideIdx) => {
              const shareKey = `${slide.id}:share`;
              const copyKey = `${slide.id}:copy`;
              const downloadKey = `${slide.id}:download`;
              const isSharing = busyKey === shareKey;
              const isCopying = busyKey === copyKey;
              const isDownloading = busyKey === downloadKey;
              const isEditing = editingSlideId === slide.id;
              const usagePct = estimateSlideUsagePct(slide.blocks, format);
              const isOver = usagePct > 90;

              return (
                <article
                  key={slide.id}
                  className={`flex min-w-0 flex-col border-[1.5px] bg-white p-4 dark:bg-[#241216] ${
                    isEditing
                      ? 'border-[var(--cs-accent)] ring-2 ring-[var(--cs-accent-border)]'
                      : 'border-[#1A0B0D]/25 dark:border-[#3D2227]'
                  }`}
                >
                  <ScaledBox
                    width={spec.width}
                    height={spec.height}
                    aspectCss={spec.aspectCss}
                    bgColor={palette.exportBg}
                    overlay={safeOverlay}
                  >
                    <DynamicSlide
                      layout={slide}
                      slideIndex={slideIdx}
                      totalSlides={totalSlides}
                      metadata={metadata}
                      stats={stats}
                      theme={theme}
                      format={format}
                      appAccent={appAccent}
                    />
                  </ScaledBox>

                  <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="truncate text-sm font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                          Placa {slideIdx + 1} · {slide.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSlideId(isEditing ? null : slide.id)
                          }
                          className={`inline-flex shrink-0 cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider transition tabular-nums-mono ${
                            isEditing
                              ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-[var(--cs-accent)]'
                              : 'border-[#1A0B0D]/30 bg-[#F4F6F8] text-[#1A0B0D] hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]'
                          }`}
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          {isEditing ? 'Cerrar' : 'Personalizar'}
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider tabular-nums-mono">
                        <span className="text-[#2A1518]/60 dark:text-slate-400">
                          {slide.blocks.length}{' '}
                          {slide.blocks.length === 1 ? 'BLOQUE' : 'BLOQUES'} ·{' '}
                          {spec.width}×{spec.height}
                        </span>
                        <span
                          className={
                            isOver
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[#22C55E]'
                          }
                        >
                          Espacio: {usagePct}%
                        </span>
                      </div>
                    </div>

                    {/* Inline Dynamic Slide Editor */}
                    {isEditing && (
                      <div className="space-y-3 border-[1.5px] border-[var(--cs-accent-border)] bg-[#F4F6F8] p-3 dark:bg-[#14090B]">
                        {/* Title + Duplicate/Delete */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) => {
                                const title = e.target.value;
                                updateSlide(slide.id, (s) => ({
                                  ...s,
                                  title,
                                  shortCode:
                                    title.trim().toUpperCase().slice(0, 12) ||
                                    'PLACA',
                                }));
                              }}
                              placeholder="Título de la placa"
                              className="min-w-0 flex-1 border border-[#1A0B0D]/30 bg-white px-2.5 py-1.5 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
                            />
                            <button
                              type="button"
                              onClick={() => handleDuplicateSlide(slide)}
                              title="Duplicar placa"
                              className="inline-flex cursor-pointer items-center justify-center border border-[#1A0B0D]/30 bg-white p-1.5 text-[#1A0B0D] transition hover:border-[var(--cs-accent)] hover:text-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={slideLayouts.length <= 1}
                              onClick={() => handleDeleteSlide(slide.id)}
                              title="Eliminar placa"
                              className="inline-flex cursor-pointer items-center justify-center border border-[#EF4444]/40 bg-[#EF4444]/10 p-1.5 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Vertical Capacity Bar */}
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider tabular-nums-mono">
                              <span className="text-[#2A1518]/65 dark:text-slate-400">
                                Espacio vertical ({spec.ratioLabel})
                              </span>
                              <span
                                className={
                                  isOver
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-[#22C55E]'
                                }
                              >
                                {usagePct}% {isOver ? '· Ajustado' : '· OK'}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden border border-[#1A0B0D]/20 bg-white dark:border-[#3D2227] dark:bg-[#241216]">
                              <div
                                className={`h-full transition-all ${
                                  isOver ? 'bg-amber-500' : 'bg-[#22C55E]'
                                }`}
                                style={{
                                  width: `${Math.min(100, usagePct)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Active Blocks List (Drag & Drop + Up/Down) */}
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                            Bloques activos (arrastrá para reordenar)
                          </div>

                          {slide.blocks.length === 0 ? (
                            <p className="border border-dashed border-[#1A0B0D]/25 py-2.5 text-center text-[11px] font-medium text-[#2A1518]/55 dark:border-[#3D2227] dark:text-slate-400">
                              Agregá uno o más bloques abajo.
                            </p>
                          ) : (
                            slide.blocks.map((block, bIdx) => {
                              const meta = BLOCK_CATALOG_MAP[block.type];
                              const isDropTarget =
                                dragState?.slideId === slide.id &&
                                dragOverIndex === bIdx &&
                                dragState.fromIndex !== bIdx;

                              return (
                                <div
                                  key={block.id}
                                  draggable
                                  onDragStart={() => {
                                    setDragState({
                                      slideId: slide.id,
                                      fromIndex: bIdx,
                                    });
                                    setDragOverIndex(bIdx);
                                  }}
                                  onDragOver={(e) => {
                                    if (dragState?.slideId !== slide.id) return;
                                    e.preventDefault();
                                    setDragOverIndex(bIdx);
                                  }}
                                  onDrop={(e) => {
                                    if (dragState?.slideId !== slide.id) return;
                                    e.preventDefault();
                                    handleMoveBlock(
                                      slide.id,
                                      dragState.fromIndex,
                                      bIdx
                                    );
                                    setDragState(null);
                                    setDragOverIndex(null);
                                  }}
                                  onDragEnd={() => {
                                    setDragState(null);
                                    setDragOverIndex(null);
                                  }}
                                  className={`border bg-white p-2 dark:bg-[#241216] ${
                                    isDropTarget
                                      ? 'border-[var(--cs-accent)] ring-1 ring-[var(--cs-accent)]'
                                      : 'border-[#1A0B0D]/25 dark:border-[#3D2227]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex min-w-0 cursor-grab items-center gap-1.5 active:cursor-grabbing">
                                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#1A0B0D]/45 dark:text-slate-400" />
                                      <span className="truncate text-[11px] font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                                        {meta.label}
                                      </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-0.5">
                                      <button
                                        type="button"
                                        disabled={bIdx === 0}
                                        onClick={() =>
                                          handleMoveBlock(
                                            slide.id,
                                            bIdx,
                                            bIdx - 1
                                          )
                                        }
                                        title="Subir bloque"
                                        className="cursor-pointer p-1 text-[#1A0B0D]/70 hover:text-[var(--cs-accent)] disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-300"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          bIdx === slide.blocks.length - 1
                                        }
                                        onClick={() =>
                                          handleMoveBlock(
                                            slide.id,
                                            bIdx,
                                            bIdx + 1
                                          )
                                        }
                                        title="Bajar bloque"
                                        className="cursor-pointer p-1 text-[#1A0B0D]/70 hover:text-[var(--cs-accent)] disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-300"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveBlock(slide.id, block.id)
                                        }
                                        title="Quitar bloque"
                                        className="cursor-pointer p-1 text-[#EF4444]/80 hover:text-[#EF4444]"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Per-block inline options */}
                                  {block.type === 'kpis' && (
                                    <div className="mt-2 flex flex-wrap gap-1 border-t border-[#1A0B0D]/10 pt-2 dark:border-[#3D2227]">
                                      {KPI_OPTIONS.map((opt) => {
                                        const active = (
                                          block.kpiKeys ?? []
                                        ).includes(opt.key);
                                        return (
                                          <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() =>
                                              handleToggleKpiKey(
                                                slide.id,
                                                block,
                                                opt.key
                                              )
                                            }
                                            className={`cursor-pointer border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                                              active
                                                ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-[var(--cs-accent)]'
                                                : 'border-[#1A0B0D]/20 bg-[#F4F6F8] text-[#2A1518]/60 hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-400'
                                            }`}
                                          >
                                            {opt.shortLabel}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {block.type === 'quartersChart' && (
                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#1A0B0D]/10 pt-2 dark:border-[#3D2227]">
                                      <select
                                        value={block.chartSeries ?? 'entries'}
                                        onChange={(e) =>
                                          handleUpdateBlock(slide.id, block.id, {
                                            chartSeries: e.target
                                              .value as ChartSeriesKey,
                                          })
                                        }
                                        className="min-w-0 flex-1 cursor-pointer border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1 text-[10px] font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                                      >
                                        {CHART_SERIES_OPTIONS.map((opt) => (
                                          <option key={opt.key} value={opt.key}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                      <label className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold text-[#2A1518]/75 dark:text-slate-300">
                                        <input
                                          type="checkbox"
                                          checked={
                                            block.showQuarterDeltas !== false
                                          }
                                          onChange={(e) =>
                                            handleUpdateBlock(
                                              slide.id,
                                              block.id,
                                              {
                                                showQuarterDeltas:
                                                  e.target.checked,
                                              }
                                            )
                                          }
                                          className="accent-[var(--cs-accent)]"
                                        />
                                        Parciales
                                      </label>
                                    </div>
                                  )}

                                  {block.type === 'tacticalList' && (
                                    <div className="mt-2 border-t border-[#1A0B0D]/10 pt-2 dark:border-[#3D2227]">
                                      <select
                                        value={
                                          block.tacticalField ?? 'executions'
                                        }
                                        onChange={(e) =>
                                          handleUpdateBlock(slide.id, block.id, {
                                            tacticalField: e.target
                                              .value as TacticalFieldKey,
                                          })
                                        }
                                        className="w-full cursor-pointer border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1 text-[10px] font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                                      >
                                        {TACTICAL_FIELD_OPTIONS.map((opt) => (
                                          <option key={opt.key} value={opt.key}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}

                                  {block.type === 'heatmap' && (
                                    <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-[#1A0B0D]/10 pt-2 dark:border-[#3D2227]">
                                      <select
                                        value={block.heatmapTeamFilter ?? 'all'}
                                        onChange={(e) =>
                                          handleUpdateBlock(slide.id, block.id, {
                                            heatmapTeamFilter: e.target.value as
                                              | 'all'
                                              | HeatmapTeamSide,
                                          })
                                        }
                                        className="w-full cursor-pointer border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1 text-[10px] font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                                      >
                                        <option value="all">Ambos equipos</option>
                                        <option value="cat">{metadata.teamAName}</option>
                                        <option value="rival">{metadata.teamBName}</option>
                                      </select>
                                      <select
                                        value={block.heatmapCategoryFilter ?? 'all'}
                                        onChange={(e) =>
                                          handleUpdateBlock(slide.id, block.id, {
                                            heatmapCategoryFilter: e.target.value as
                                              | 'all'
                                              | HeatmapPointCategory,
                                          })
                                        }
                                        className="w-full cursor-pointer border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1 text-[10px] font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                                      >
                                        <option value="all">Todos los eventos</option>
                                        {HEATMAP_CATEGORY_META.map((cat) => (
                                          <option key={cat.key} value={cat.key}>
                                            {cat.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Add Block Chips */}
                        <div>
                          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                            + Agregar bloque
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {BLOCK_CATALOG.map((item) => (
                              <button
                                key={item.type}
                                type="button"
                                onClick={() =>
                                  handleAddBlock(slide.id, item.type)
                                }
                                title={item.description}
                                className="inline-flex cursor-pointer items-center gap-1 border border-[#1A0B0D]/25 bg-white px-2 py-1 text-[10px] font-bold text-[#1A0B0D] transition hover:border-[var(--cs-accent)] hover:bg-[var(--cs-accent-soft-strong)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
                              >
                                <Plus className="h-2.5 w-2.5 text-[var(--cs-accent)]" />
                                {item.shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          handleSlideAction(slide, slideIdx, 'share')
                        }
                        className="flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#1A0B0D] bg-[#22C55E] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#1A0B0D]"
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
                          onClick={() =>
                            handleSlideAction(slide, slideIdx, 'copy')
                          }
                          className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-[1.5px] border-[#1A0B0D]/35 bg-[#F4F6F8] px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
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
                          onClick={() =>
                            handleSlideAction(slide, slideIdx, 'download')
                          }
                          className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-[#1A0B0D] px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[var(--cs-accent)] hover:text-[var(--cs-accent-text)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[var(--cs-accent)] dark:bg-[var(--cs-accent)] dark:text-[var(--cs-accent-text)] dark:hover:bg-white"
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
      </div>

      {/* Off-screen unscaled export stage (A4 PDF pages + Dynamic PNG slides) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 -z-10 flex flex-col gap-6"
      >
        <div ref={pdfPage1Ref} className="h-[1123px] w-[794px]">
          <PdfReportPage1
            metadata={metadata}
            stats={stats}
            theme={theme}
            totalPages={totalPdfPages}
            appAccent={appAccent}
          />
        </div>
        <div ref={pdfPage2Ref} className="h-[1123px] w-[794px]">
          <PdfReportPage2
            metadata={metadata}
            stats={stats}
            theme={theme}
            totalPages={totalPdfPages}
            appAccent={appAccent}
          />
        </div>
        {hasTacticalBreakdown && (
          <div ref={pdfPage3Ref} className="h-[1123px] w-[794px]">
            <PdfReportPage3
              metadata={metadata}
              stats={stats}
              theme={theme}
              totalPages={totalPdfPages}
              appAccent={appAccent}
            />
          </div>
        )}
        {hasHeatmap && (
          <div ref={pdfPageHeatmapRef} className="h-[1123px] w-[794px]">
            <PdfReportPageHeatmap
              metadata={metadata}
              stats={stats}
              theme={theme}
              totalPages={totalPdfPages}
              pageNumber={heatmapPageNumber}
              appAccent={appAccent}
            />
          </div>
        )}

        {slideLayouts.map((slide, idx) => (
          <div
            key={slide.id}
            ref={(el) => {
              if (el) {
                slideExportNodesRef.current.set(slide.id, el);
              } else {
                slideExportNodesRef.current.delete(slide.id);
              }
            }}
            style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
          >
            <DynamicSlide
              layout={slide}
              slideIndex={idx}
              totalSlides={totalSlides}
              metadata={metadata}
              stats={stats}
              theme={theme}
              format={format}
              appAccent={appAccent}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
