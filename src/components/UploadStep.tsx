import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  FileJson2,
  FileSpreadsheet,
  Layers,
  Play,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { SAMPLE_MATCH_CSV, SAMPLE_MATCH_XML } from '../data/sampleMatch';
import type { ParsedDataset } from '../types';
import { exportSampleXlsx } from '../utils/parser';

interface UploadStepProps {
  dataset: ParsedDataset | null;
  error: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onSheetChange: (sheetName: string) => void;
  onReset: () => void;
}

function downloadTextFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function UploadStep({
  dataset,
  error,
  onFileSelected,
  onLoadSample,
  onSheetChange,
  onReset,
}: UploadStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  return (
    <section
      id="paso-1"
      className="border-2 border-[#1A0B0D] bg-[#FFFFFF] shadow-[4px_4px_0px_#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F] dark:shadow-[4px_4px_0px_#080304]"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] px-6 py-4 dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent)] text-xs font-bold text-[var(--cs-accent-text)] tabular-nums-mono dark:border-[var(--cs-accent)] dark:bg-[var(--cs-accent)] dark:text-[var(--cs-accent-text)]">
            01
          </span>
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
              Carga de datos
            </h2>
            <p className="text-xs font-medium text-[#2A1518]/65 tabular-nums-mono dark:text-slate-300">
              EXCEL (.XLSX / .XLS) · CSV · XML (LONGOMATCH) · JSON (CORTESTATS)
            </p>
          </div>
        </div>
        {dataset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D]/35 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] hover:bg-[#F4F6F8] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)] dark:hover:bg-[#311A1F]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Cambiar archivo
          </button>
        )}
      </div>

      <div className="p-6">
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`group flex min-h-[180px] cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-8 text-center transition ${
              isDragging
                ? 'border-[var(--cs-accent)] bg-[var(--cs-accent-soft)] dark:bg-[var(--cs-accent-soft-strong)]'
                : 'border-[#1A0B0D]/35 bg-[#F4F6F8]/70 hover:border-[var(--cs-accent)] hover:bg-[var(--cs-accent-soft)] dark:border-[#4B2B31] dark:bg-[#14090B]/80 dark:hover:border-[var(--cs-accent)] dark:hover:bg-[var(--cs-accent-soft)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.xml,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/xml,application/xml,application/json"
              onChange={handleInputChange}
              className="hidden"
            />
            <div
              className={`mb-3 flex h-12 w-12 items-center justify-center border-[1.5px] transition ${
                isDragging
                  ? 'border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                  : 'border-[#1A0B0D]/40 bg-white text-[#1A0B0D] group-hover:border-[#1A0B0D] group-hover:bg-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[var(--cs-accent)] dark:group-hover:border-[var(--cs-accent)] dark:group-hover:bg-[var(--cs-accent)] dark:group-hover:text-[var(--cs-accent-text)]'
              }`}
            >
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-[#1A0B0D] dark:text-[#F8FAFC]">
              Arrastrá tu archivo{' '}
              <span className="tabular-nums-mono">.xlsx</span>,{' '}
              <span className="tabular-nums-mono">.csv</span>,{' '}
              <span className="tabular-nums-mono">.xml</span> o{' '}
              <span className="tabular-nums-mono">.json</span> acá
            </p>
            <p className="mt-1 text-xs text-[#2A1518]/65 dark:text-slate-300">
              o hacé clic para seleccionar desde tu equipo · procesamiento 100%
              local
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold tracking-wider text-[#1A0B0D]/60 tabular-nums-mono dark:text-slate-300">
              <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-2 py-0.5 dark:border-[#4B2B31] dark:bg-[#241216]">
                <FileSpreadsheet className="h-3 w-3 text-[#22C55E]" />
                Excel .xlsx / .xls
              </span>
              <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-2 py-0.5 dark:border-[#4B2B31] dark:bg-[#241216]">
                <FileSpreadsheet className="h-3 w-3 text-[var(--cs-accent)]" />
                CSV
              </span>
              <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-2 py-0.5 dark:border-[#4B2B31] dark:bg-[#241216]">
                <FileCode2 className="h-3 w-3 text-[var(--cs-accent)]" />
                XML / LongoMatch
              </span>
              <span className="inline-flex items-center gap-1 border border-[#1A0B0D]/20 bg-white px-2 py-0.5 dark:border-[#4B2B31] dark:bg-[#241216]">
                <FileJson2 className="h-3 w-3 text-[#22C55E]" />
                JSON (VideoCat)
              </span>
            </div>
          </div>

          {/* Instant Demo Panel */}
          <div className="flex flex-col justify-between border-[1.5px] border-[#1A0B0D]/25 bg-white p-5 dark:border-[#4B2B31] dark:bg-[#241216]">
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--cs-accent)] tabular-nums-mono">
                PRUEBA INSTANTÁNEA
              </div>
              <h3 className="text-sm font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                Partido de ejemplo
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#2A1518]/70 dark:text-slate-300">
                Cargá un partido realista de 4×15 min (
                <strong>Lomas Athletic 3–2 GEBA</strong>) con columnas de{' '}
                <strong>Ejecución</strong>, <strong>Resultado</strong> y{' '}
                <strong>Bloqueo</strong>.
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={onLoadSample}
                className="flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#1A0B0D] bg-[var(--cs-accent)] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[var(--cs-accent)] dark:hover:bg-white dark:hover:text-[#1A0B0D]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Cargar partido de ejemplo
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    exportSampleXlsx(SAMPLE_MATCH_CSV, 'cortestats-ejemplo.xlsx')
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[#22C55E]"
                >
                  <Download className="h-3 w-3 text-[#22C55E]" />
                  XLSX
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      SAMPLE_MATCH_CSV,
                      'cortestats-ejemplo.csv',
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
                >
                  <Download className="h-3 w-3" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      SAMPLE_MATCH_XML,
                      'cortestats-ejemplo.xml',
                      'application/xml;charset=utf-8'
                    )
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D]/25 bg-[#F4F6F8] px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
                >
                  <Download className="h-3 w-3" />
                  XML
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-4 flex items-start gap-2.5 border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 px-4 py-3 text-xs font-semibold text-[#1A0B0D] dark:bg-[#EF4444]/15 dark:text-red-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
            <span>{error}</span>
          </div>
        )}

        {/* Loaded Dataset Summary Strip */}
        {dataset && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/10 px-4 py-3 dark:bg-[#22C55E]/15">
            <div className="flex flex-wrap items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
              <span className="text-xs font-bold text-[#1A0B0D] dark:text-[#F8FAFC]">
                {dataset.fileName}
              </span>
              <span className="border border-[#1A0B0D] bg-[#1A0B0D] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white tabular-nums-mono dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#1A0B0D]">
                {dataset.format === 'sample'
                  ? 'DEMO'
                  : dataset.format.toUpperCase()}
              </span>

              {/* Multi-sheet Excel selector */}
              {dataset.sheetNames && dataset.sheetNames.length > 1 && (
                <label className="ml-1 inline-flex items-center gap-1.5 border border-[#1A0B0D]/30 bg-white px-2 py-0.5 text-[11px] font-bold text-[#1A0B0D] dark:border-[#55343A] dark:bg-[#241216] dark:text-[#F8FAFC]">
                  <Layers className="h-3 w-3 text-[var(--cs-accent)]" />
                  <span className="uppercase tracking-wider opacity-70">
                    Hoja:
                  </span>
                  <select
                    value={dataset.activeSheet}
                    onChange={(e) => onSheetChange(e.target.value)}
                    className="cursor-pointer bg-transparent font-bold outline-none dark:bg-[#241216]"
                  >
                    {dataset.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-[#2A1518]/80 tabular-nums-mono dark:text-slate-200">
              <span>{dataset.events.length} EVENTOS</span>
              <span>{dataset.uniqueCategories.length} ETIQUETAS</span>
              <span>{dataset.uniqueTeams.length} EQUIPOS</span>
              {dataset.columns && <span>{dataset.columns.length} COLUMNAS</span>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
