import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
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
import {
  PdfReportPage1,
  PdfReportPage2,
} from './pdf/PdfReportDocument';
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
    subtitle: 'Marcador grande, parciales y 4 KPIs clave para leer rápido.',
    fileSuffix: '01-resumen',
  },
  {
    id: 'corner-corto',
    code: '02/03',
    title: 'Placa 2 · Áreas y Córner Corto',
    subtitle: 'Ingresos, tiros y efectividad de córner corto de un vistazo.',
    fileSuffix: '02-area-corner-corto',
  },
  {
    id: 'cuartos',
    code: '03/03',
    title: 'Placa 3 · Ritmo por Cuartos',
    subtitle: 'Gráfico amplio Q1–Q4 y ventaja por cuarto.',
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
    <div className="w-full border-[1.5px] border-[#0A192F] dark:border-[#38BDF8]/50">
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
  onToggleTheme,
  onFormatChange,
}: PreviewExportStepProps) {
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const spec = FORMAT_SPECS[format];
  const palette = getSlidePalette(theme);
  const isIgFormat = format === 'ig-feed' || format === 'ig-story';
  const whatsappText = buildWhatsAppCaption(metadata, stats);
  const whatsappWebUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const pdfPage1Ref = useRef<HTMLDivElement>(null);
  const pdfPage2Ref = useRef<HTMLDivElement>(null);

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

  const getBaseSlug = () =>
    slugify(`${metadata.teamAName}-vs-${metadata.teamBName}`) || 'partido';

  const getModeTag = () => (theme === 'dark' ? 'oscuro' : 'claro');

  const getSlideFileName = (slide: SlideDescriptor) =>
    `cortestats-${getBaseSlug()}-${slide.fileSuffix}-${spec.fileSlug}-${getModeTag()}.png`;

  const getPdfFileName = () =>
    `cortestats-${getBaseSlug()}-reporte-${getModeTag()}.pdf`;

  const renderSlideBlob = async (slide: SlideDescriptor): Promise<Blob> => {
    const node = exportRefs[slide.id].current;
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

    const [img1, img2] = await Promise.all([capturePage(p1), capturePage(p2)]);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    pdf.addImage(img1, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    pdf.addPage('a4', 'portrait');
    pdf.addImage(img2, 'PNG', 0, 0, 210, 297, undefined, 'FAST');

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
          `Reporte PDF descargado (${fileName}) · 2 páginas A4 con el análisis completo.`
        );
        return;
      }

      // action === 'share'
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

      // Desktop fallback: download PDF + copy WhatsApp summary text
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
    slide: SlideDescriptor,
    action: ActionKind
  ) => {
    const key = `${slide.id}:${action}`;
    setExportError(null);
    setStatusMessage(null);
    setBusyKey(key);

    try {
      const blob = await renderSlideBlob(slide);
      const fileName = getSlideFileName(slide);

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
        const fileName = getSlideFileName(slide);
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
          `Se descargaron las 3 placas PNG (${spec.shortLabel} · ${spec.width}×${spec.height}px).`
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
        `Se descargaron las 3 placas PNG (${spec.shortLabel}) y se copió el resumen del partido para WhatsApp.`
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
        className="pointer-events-none absolute border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/5"
        style={{
          top: `${((spec.safeTopPx ?? 40) / spec.height) * 100}%`,
          bottom: `${((spec.safeBottomPx ?? 40) / spec.height) * 100}%`,
          left: `${((spec.safeSidePx ?? 40) / spec.width) * 100}%`,
          right: `${((spec.safeSidePx ?? 40) / spec.width) * 100}%`,
        }}
      >
        <span className="absolute right-1.5 top-1 bg-[#38BDF8] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0A192F] tabular-nums-mono">
          {format === 'ig-story' ? 'Zona segura Historia' : 'Margen IG Feed'}
        </span>
      </div>
    ) : null;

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
              REPORTE PDF COMPLETO (A4) · PLACAS PNG LIVIANAS PARA CELULAR
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#0A192F]/35 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0A192F] transition hover:border-[#0A192F] dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8]"
        >
          {theme === 'dark' ? (
            <>
              <Moon className="h-3.5 w-3.5 text-[#38BDF8]" />
              Tema salida: Oscuro
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[#0A192F]" />
              Tema salida: Claro
            </>
          )}
        </button>
      </div>

      <div className="space-y-8 p-6">
        {/* Status / Error Alerts */}
        {exportError && (
          <div className="border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 px-4 py-2.5 text-xs font-semibold text-[#0A192F] dark:bg-[#EF4444]/15 dark:text-red-100">
            {exportError}
          </div>
        )}

        {statusMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/12 px-4 py-3 text-xs font-semibold text-[#0A192F] dark:bg-[#22C55E]/18 dark:text-emerald-100">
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

        {/* PRIMARY: Full 2-Page A4 PDF Report */}
        <div className="border-2 border-[#0A192F] bg-white p-5 dark:border-[#38BDF8]/60 dark:bg-[#0F1E36]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#0A192F] bg-[#38BDF8] text-[#0A192F] dark:border-[#38BDF8]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#0A192F] dark:text-[#F8FAFC]">
                    Reporte Táctico Completo (PDF · 2 págs A4)
                  </h3>
                  <span className="border border-[#0A192F] bg-[#22C55E] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0A192F] tabular-nums-mono">
                    Recomendado
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#0F172A]/70 dark:text-slate-300">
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
                    ? 'border-[#38BDF8] bg-[#38BDF8]/18 text-[#0A192F] dark:text-[#F8FAFC]'
                    : 'border-[#0A192F]/35 bg-[#F4F6F8] text-[#0A192F] hover:border-[#0A192F] dark:border-slate-600 dark:bg-[#091426] dark:text-slate-200 dark:hover:border-[#38BDF8]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {showPdfPreview ? 'Ocultar vista previa' : 'Vista previa PDF'}
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handlePdfAction('share')}
                className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#0A192F] bg-[#22C55E] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#0A192F]"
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
                className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#0A192F] bg-[#0A192F] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#38BDF8] hover:text-[#0A192F] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F] dark:hover:bg-white"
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
            <div className="mt-5 grid gap-5 border-t border-[#0A192F]/15 pt-5 dark:border-slate-700 md:grid-cols-2">
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
                  <span>Página 1 · Resumen y KPIs</span>
                  <span>A4 · 210×297mm</span>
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
                  />
                </ScaledBox>
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
                  <span>Página 2 · Área, CC y Matriz Q1–Q4</span>
                  <span>A4 · 210×297mm</span>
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
                  />
                </ScaledBox>
              </div>
            </div>
          )}
        </div>

        {/* SECONDARY: Simplified Mobile-First PNG Slides */}
        <div className="border-t-2 border-[#0A192F]/20 pt-6 dark:border-slate-700">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#0A192F] dark:text-[#F8FAFC]">
                Placas Rápidas en PNG · Versión liviana para celular
              </h3>
              <p className="mt-0.5 text-xs text-[#0F172A]/65 dark:text-slate-300">
                Menos texto y números más grandes para leer de un vistazo en el
                teléfono ({spec.width}×{spec.height}px).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#0A192F] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-500 dark:bg-[#0F1E36] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0A192F]"
              >
                {busyKey === 'download-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Descargar 3 PNG
              </button>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleBulkAction('share-all')}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#0A192F] bg-[#22C55E] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E]"
              >
                {busyKey === 'share-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageCircle className="h-3.5 w-3.5" />
                )}
                Enviar 3 por WhatsApp
              </button>
            </div>
          </div>

          {/* Format Selector Bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#0A192F]/20 bg-white px-4 py-3 dark:border-slate-700/80 dark:bg-[#091426]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
                Formato PNG:
              </span>
              <div
                role="group"
                aria-label="Formato de placa PNG"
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition tabular-nums-mono ${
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
                ? 'Ideal para chats y grupos de WhatsApp'
                : format === 'ig-feed'
                  ? 'Proporción 4:5 para el Feed de Instagram'
                  : 'Proporción 9:16 con zona segura para Historias'}
            </span>
          </div>

          {/* 3-Column Live Scaled Preview Grid */}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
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
                  <ScaledBox
                    width={spec.width}
                    height={spec.height}
                    aspectCss={spec.aspectCss}
                    bgColor={palette.exportBg}
                    overlay={safeOverlay}
                  >
                    {renderSlide(slide.id)}
                  </ScaledBox>

                  <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold uppercase text-[#0A192F] dark:text-[#F8FAFC]">
                          {slide.title}
                        </h4>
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
                        className="flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#0A192F] bg-[#22C55E] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#0A192F]"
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
      </div>

      {/* Off-screen unscaled export stage (PNG slides + A4 PDF pages) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 -z-10 flex flex-col gap-6"
      >
        <div ref={pdfPage1Ref} className="h-[1123px] w-[794px]">
          <PdfReportPage1 metadata={metadata} stats={stats} theme={theme} />
        </div>
        <div ref={pdfPage2Ref} className="h-[1123px] w-[794px]">
          <PdfReportPage2 metadata={metadata} stats={stats} theme={theme} />
        </div>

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
