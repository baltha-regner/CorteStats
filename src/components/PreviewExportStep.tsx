import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toPng } from 'html-to-image';
import { Check, Download, Eye, Loader2, Moon, Sun } from 'lucide-react';
import type { MatchMetadata, MatchStats, ThemeMode } from '../types';
import { SlideCornerCorto } from './slides/SlideCornerCorto';
import { SlideCuartos } from './slides/SlideCuartos';
import { SlideResumen } from './slides/SlideResumen';
import { getSlidePalette } from './slides/slideTheme';

interface PreviewExportStepProps {
  metadata: MatchMetadata;
  stats: MatchStats;
  theme: ThemeMode;
  onToggleTheme: () => void;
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

interface ScaledSlidePreviewProps {
  showSafeZone: boolean;
  theme: ThemeMode;
  children: ReactNode;
}

function ScaledSlidePreview({
  showSafeZone,
  theme,
  children,
}: ScaledSlidePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);
  const palette = getSlidePalette(theme);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / 1080);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scaledHeight = Math.round(1350 * scale);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden border-[1.5px] border-[#0A192F] dark:border-[#38BDF8]/50"
      style={{
        height: `${scaledHeight}px`,
        backgroundColor: palette.exportBg,
      }}
    >
      <div
        className="pointer-events-none origin-top-left"
        style={{
          width: '1080px',
          height: '1350px',
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>

      {/* Optional Instagram safe-margin guide (preview only, never exported) */}
      {showSafeZone && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/5"
          style={{
            top: `${(48 / 1350) * 100}%`,
            bottom: `${(48 / 1350) * 100}%`,
            left: `${(48 / 1080) * 100}%`,
            right: `${(48 / 1080) * 100}%`,
          }}
        >
          <span className="absolute right-1.5 top-1 bg-[#38BDF8] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0A192F] tabular-nums-mono">
            Margen IG 48px
          </span>
        </div>
      )}
    </div>
  );
}

export function PreviewExportStep({
  metadata,
  stats,
  theme,
  onToggleTheme,
}: PreviewExportStepProps) {
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [exportingId, setExportingId] = useState<SlideId | 'all' | null>(null);
  const [exportedMap, setExportedMap] = useState<
    Partial<Record<SlideId, boolean>>
  >({});
  const [exportError, setExportError] = useState<string | null>(null);

  const exportRefs: Record<SlideId, React.RefObject<HTMLDivElement | null>> = {
    resumen: useRef<HTMLDivElement>(null),
    'corner-corto': useRef<HTMLDivElement>(null),
    cuartos: useRef<HTMLDivElement>(null),
  };

  const renderSlide = (id: SlideId) => {
    if (id === 'resumen') {
      return <SlideResumen metadata={metadata} stats={stats} theme={theme} />;
    }
    if (id === 'corner-corto') {
      return (
        <SlideCornerCorto metadata={metadata} stats={stats} theme={theme} />
      );
    }
    return <SlideCuartos metadata={metadata} stats={stats} theme={theme} />;
  };

  const exportSingleSlide = async (slide: SlideDescriptor): Promise<void> => {
    const node = exportRefs[slide.id].current;
    if (!node) return;

    await document.fonts.ready;

    const palette = getSlidePalette(theme);
    const options = {
      width: 1080,
      height: 1350,
      canvasWidth: 1080,
      canvasHeight: 1350,
      pixelRatio: 1,
      cacheBust: true,
      backgroundColor: palette.exportBg,
    };

    let dataUrl: string;
    try {
      dataUrl = await toPng(node, options);
    } catch {
      // Fallback if external font stylesheets block inlining (offline / strict CORS)
      dataUrl = await toPng(node, { ...options, skipFonts: true });
    }

    const baseName =
      slugify(`${metadata.teamAName}-vs-${metadata.teamBName}`) || 'partido';
    const modeTag = theme === 'dark' ? 'oscuro' : 'claro';
    const fileName = `cortestats-${baseName}-${slide.fileSuffix}-${modeTag}.png`;

    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportedMap((prev) => ({ ...prev, [slide.id]: true }));
    window.setTimeout(() => {
      setExportedMap((prev) => ({ ...prev, [slide.id]: false }));
    }, 2200);
  };

  const handleExportOne = async (slide: SlideDescriptor) => {
    setExportError(null);
    setExportingId(slide.id);
    try {
      await exportSingleSlide(slide);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Error al exportar ${slide.title}: ${err.message}`
          : `No se pudo exportar ${slide.title}.`
      );
    } finally {
      setExportingId(null);
    }
  };

  const handleExportAll = async () => {
    setExportError(null);
    setExportingId('all');
    try {
      for (const slide of SLIDE_LIST) {
        await exportSingleSlide(slide);
        // Small breathing room between sequential browser downloads
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Error al exportar las placas: ${err.message}`
          : 'No se pudieron exportar las placas.'
      );
    } finally {
      setExportingId(null);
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
              Vista previa en vivo y exportación
            </h2>
            <p className="text-xs font-medium text-[#0F172A]/65 tabular-nums-mono dark:text-slate-300">
              3 PLACAS INSTAGRAM 4:5 · PNG 1080×1350PX ALTA RESOLUCIÓN
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
            Guía margen seguro IG
          </button>

          <button
            type="button"
            disabled={exportingId !== null}
            onClick={handleExportAll}
            className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#0A192F] bg-[#22C55E] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A192F] transition hover:bg-[#0A192F] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E] dark:hover:bg-white dark:hover:text-[#0A192F]"
          >
            {exportingId === 'all' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Exportando 3 placas...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Exportar las 3 placas (PNG)
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-6">
        {exportError && (
          <div className="mb-4 border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 px-4 py-2.5 text-xs font-semibold text-[#0A192F] dark:bg-[#EF4444]/15 dark:text-red-100">
            {exportError}
          </div>
        )}

        {/* Responsive 3-column Live Scaled Preview Grid */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {SLIDE_LIST.map((slide) => {
            const isExporting = exportingId === slide.id;
            const isExported = Boolean(exportedMap[slide.id]);

            return (
              <article
                key={slide.id}
                className="flex flex-col border-[1.5px] border-[#0A192F]/25 bg-white p-4 dark:border-slate-700 dark:bg-[#0F1E36]"
              >
                <ScaledSlidePreview showSafeZone={showSafeZone} theme={theme}>
                  {renderSlide(slide.id)}
                </ScaledSlidePreview>

                <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold uppercase text-[#0A192F] dark:text-[#F8FAFC]">
                        {slide.title}
                      </h3>
                      <span className="border border-[#0A192F]/20 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]/75 tabular-nums-mono dark:border-slate-600 dark:bg-[#091426] dark:text-slate-300">
                        1080×1350
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#0F172A]/65 dark:text-slate-300">
                      {slide.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={exportingId !== null}
                    onClick={() => handleExportOne(slide)}
                    className={`flex w-full cursor-pointer items-center justify-center gap-2 border-2 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      isExported
                        ? 'border-[#0A192F] bg-[#22C55E] text-[#0A192F] dark:border-[#22C55E]'
                        : 'border-[#0A192F] bg-[#0A192F] text-white hover:bg-[#38BDF8] hover:text-[#0A192F] dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0A192F] dark:hover:bg-white dark:hover:text-[#0A192F]'
                    }`}
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Generando PNG...
                      </>
                    ) : isExported ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        PNG descargado
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        Exportar PNG
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Off-screen unscaled 1080x1350 export stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 -z-10 flex flex-col gap-6"
      >
        <div ref={exportRefs.resumen} className="h-[1350px] w-[1080px]">
          <SlideResumen metadata={metadata} stats={stats} theme={theme} />
        </div>
        <div ref={exportRefs['corner-corto']} className="h-[1350px] w-[1080px]">
          <SlideCornerCorto metadata={metadata} stats={stats} theme={theme} />
        </div>
        <div ref={exportRefs.cuartos} className="h-[1350px] w-[1080px]">
          <SlideCuartos metadata={metadata} stats={stats} theme={theme} />
        </div>
      </div>
    </section>
  );
}
