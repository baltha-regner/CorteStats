import {
  FORMAT_SPECS,
  type ChartSeriesKey,
  type ExportFormat,
  type HeatmapPointCategory,
  type HeatmapTeamSide,
  type KpiItemKey,
  type SlideBlockConfig,
  type SlideBlockType,
  type SlideLayoutConfig,
  type TacticalFieldKey,
} from '../types';

export const SLIDE_LAYOUTS_STORAGE_KEY = 'cortestats-slide-layouts-v1';

export interface OptionMeta<T extends string> {
  key: T;
  label: string;
  shortLabel: string;
}

export const KPI_OPTIONS: OptionMeta<KpiItemKey>[] = [
  { key: 'circleEntries', label: 'Ingresos al Área', shortLabel: 'Áreas' },
  { key: 'shots', label: 'Tiros al Arco', shortLabel: 'Tiros' },
  { key: 'penaltyCorners', label: 'Córners Cortos', shortLabel: 'CC' },
  {
    key: 'penaltyCornerEffectiveness',
    label: 'Efectividad CC',
    shortLabel: 'Efec. CC',
  },
  { key: 'cards', label: 'Tarjetas', shortLabel: 'Tarjetas' },
  {
    key: 'shotPerEntryRate',
    label: 'Tiros / Ingreso',
    shortLabel: 'Tiro/Ár.',
  },
];

export const CHART_SERIES_OPTIONS: OptionMeta<ChartSeriesKey>[] = [
  { key: 'entries', label: 'Ingresos al Área', shortLabel: 'Ingresos' },
  { key: 'actions', label: 'Acciones Totales', shortLabel: 'Acciones' },
  { key: 'shots', label: 'Tiros al Arco', shortLabel: 'Tiros' },
  { key: 'penaltyCorners', label: 'Córners Cortos', shortLabel: 'CC' },
  {
    key: 'possession',
    label: 'Recup. vs Pérd. (Propio)',
    shortLabel: 'Rec./Pér.',
  },
];

export const TACTICAL_FIELD_OPTIONS: OptionMeta<TacticalFieldKey>[] = [
  { key: 'executions', label: 'Ejecución', shortLabel: 'Ejecución' },
  { key: 'outcomes', label: 'Resultado', shortLabel: 'Resultado' },
  { key: 'blockTypes', label: 'Tipo de Bloqueo', shortLabel: 'Bloqueo' },
];

export interface BlockCatalogItem {
  type: SlideBlockType;
  label: string;
  shortLabel: string;
  description: string;
  estimatedHeightPx: number;
  createDefaultConfig: () => Omit<SlideBlockConfig, 'id' | 'type'>;
}

export const BLOCK_CATALOG: BlockCatalogItem[] = [
  {
    type: 'scoreboard',
    label: 'Marcador final',
    shortLabel: 'Marcador',
    description: 'Nombres de ambos equipos y resultado grande.',
    estimatedHeightPx: 260,
    createDefaultConfig: () => ({}),
  },
  {
    type: 'quarterGoals',
    label: 'Parciales Q1–Q4',
    shortLabel: 'Parciales',
    description: 'Tira compacta con los goles de cada cuarto.',
    estimatedHeightPx: 108,
    createDefaultConfig: () => ({}),
  },
  {
    type: 'kpis',
    label: 'Comparativa KPIs',
    shortLabel: 'KPIs',
    description: 'Barras comparativas seleccionables (áreas, tiros, CC, etc.).',
    estimatedHeightPx: 380,
    createDefaultConfig: () => ({
      kpiKeys: [
        'circleEntries',
        'shots',
        'penaltyCorners',
        'penaltyCornerEffectiveness',
      ],
    }),
  },
  {
    type: 'areaSchematic',
    label: 'Esquema de área',
    shortLabel: 'Área SVG',
    description: 'Círculo de tiro con ingresos y tiros de ambos equipos.',
    estimatedHeightPx: 325,
    createDefaultConfig: () => ({}),
  },
  {
    type: 'penaltyCorners',
    label: 'Efectividad CC',
    shortLabel: 'Córner Corto',
    description: 'Tarjetas radiales de convertidos vs. totales por equipo.',
    estimatedHeightPx: 410,
    createDefaultConfig: () => ({}),
  },
  {
    type: 'quartersChart',
    label: 'Gráfico por cuartos',
    shortLabel: 'Gráfico Q1–Q4',
    description: 'Barras Q1–Q4 con serie elegible y parciales opcionales.',
    estimatedHeightPx: 540,
    createDefaultConfig: () => ({
      chartSeries: 'entries',
      showQuarterDeltas: true,
    }),
  },
  {
    type: 'possession',
    label: 'Recup. vs Pérd. (Propio)',
    shortLabel: 'Posesión',
    description: 'Balance de recuperaciones y pérdidas del equipo propio.',
    estimatedHeightPx: 215,
    createDefaultConfig: () => ({}),
  },
  {
    type: 'tacticalList',
    label: 'Desglose táctico',
    shortLabel: 'Desglose',
    description: 'Top 5 de Ejecución, Resultado o Tipo de Bloqueo.',
    estimatedHeightPx: 310,
    createDefaultConfig: () => ({
      tacticalField: 'executions',
    }),
  },
  {
    type: 'heatmap',
    label: 'Mapa de calor',
    shortLabel: 'Mapa Calor',
    description: 'Cancha con densidad térmica o imagen externa del partido.',
    estimatedHeightPx: 410,
    createDefaultConfig: () => ({
      heatmapTeamFilter: 'all',
      heatmapCategoryFilter: 'all',
    }),
  },
];

export const BLOCK_CATALOG_MAP: Record<SlideBlockType, BlockCatalogItem> =
  BLOCK_CATALOG.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<SlideBlockType, BlockCatalogItem>
  );

let blockIdCounter = 1;

function nextId(prefix: string): string {
  blockIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${blockIdCounter.toString(36)}`;
}

export function createBlock(type: SlideBlockType): SlideBlockConfig {
  const item = BLOCK_CATALOG_MAP[type];
  return {
    id: nextId('blk'),
    type,
    ...item.createDefaultConfig(),
  };
}

export const DEFAULT_SLIDE_LAYOUTS: SlideLayoutConfig[] = [
  {
    id: 'slide-resumen',
    title: 'Resumen',
    shortCode: 'RESUMEN',
    subtitle: 'Marcador grande, parciales y 4 KPIs clave para leer rápido.',
    blocks: [
      { id: 'def-res-score', type: 'scoreboard' },
      { id: 'def-res-qgoals', type: 'quarterGoals' },
      {
        id: 'def-res-kpis',
        type: 'kpis',
        kpiKeys: [
          'circleEntries',
          'shots',
          'penaltyCorners',
          'penaltyCornerEffectiveness',
        ],
      },
    ],
  },
  {
    id: 'slide-corner-corto',
    title: 'Áreas y Córner Corto',
    shortCode: 'ÁREA & CC',
    subtitle: 'Ingresos, tiros y efectividad de córner corto de un vistazo.',
    blocks: [
      { id: 'def-cc-area', type: 'areaSchematic' },
      { id: 'def-cc-pcs', type: 'penaltyCorners' },
    ],
  },
  {
    id: 'slide-cuartos',
    title: 'Ritmo por Cuartos',
    shortCode: 'CUARTOS',
    subtitle: 'Gráfico amplio Q1–Q4 y ventaja por cuarto.',
    blocks: [
      {
        id: 'def-cuartos-chart',
        type: 'quartersChart',
        chartSeries: 'entries',
        showQuarterDeltas: true,
      },
    ],
  },
];

export function cloneSlideLayouts(
  layouts: SlideLayoutConfig[]
): SlideLayoutConfig[] {
  return layouts.map((slide) => ({
    ...slide,
    blocks: slide.blocks.map((block) => ({
      ...block,
      kpiKeys: block.kpiKeys ? [...block.kpiKeys] : undefined,
    })),
  }));
}

export function createBlankSlide(index: number): SlideLayoutConfig {
  return {
    id: nextId('slide'),
    title: `Placa ${index}`,
    shortCode: `PLACA ${index}`,
    subtitle: 'Placa personalizada · agregá y reordená bloques.',
    blocks: [],
  };
}

export function duplicateSlideLayout(
  slide: SlideLayoutConfig
): SlideLayoutConfig {
  return {
    ...slide,
    id: nextId('slide'),
    title: `${slide.title} (Copia)`,
    shortCode: slide.shortCode,
    blocks: slide.blocks.map((block) => ({
      ...block,
      id: nextId('blk'),
      kpiKeys: block.kpiKeys ? [...block.kpiKeys] : undefined,
    })),
  };
}

export function estimateBlockHeightPx(block: SlideBlockConfig): number {
  switch (block.type) {
    case 'kpis': {
      const count = block.kpiKeys?.length ?? 4;
      if (count <= 0) return 96;
      return Math.min(count, 6) * 92 + 32;
    }
    case 'quartersChart': {
      return block.showQuarterDeltas === false ? 420 : 540;
    }
    default:
      return BLOCK_CATALOG_MAP[block.type].estimatedHeightPx;
  }
}

export function estimateSlideUsagePct(
  blocks: SlideBlockConfig[],
  format: ExportFormat
): number {
  if (blocks.length === 0) return 0;

  const spec = FORMAT_SPECS[format];
  const verticalPad =
    format === 'ig-story'
      ? (spec.safeTopPx ?? 160) + (spec.safeBottomPx ?? 180)
      : format === 'ig-feed'
        ? 68
        : 80;
  // Frame padding + header + title + footer overhead
  const availablePx = Math.max(400, spec.height - verticalPad - 220);

  const isCompact = blocks.length >= 3;
  const compactFactor = isCompact ? 0.84 : 1;
  const gapPx = blocks.length > 1 ? (blocks.length - 1) * (isCompact ? 14 : 20) : 0;

  const totalEstimated =
    blocks.reduce((sum, block) => sum + estimateBlockHeightPx(block), 0) *
      compactFactor +
    gapPx;

  return Math.round((totalEstimated / availablePx) * 100);
}

const VALID_BLOCK_TYPES = new Set<string>(BLOCK_CATALOG.map((b) => b.type));
const VALID_KPI_KEYS = new Set<string>(KPI_OPTIONS.map((k) => k.key));
const VALID_CHART_SERIES = new Set<string>(
  CHART_SERIES_OPTIONS.map((s) => s.key)
);
const VALID_TACTICAL_FIELDS = new Set<string>(
  TACTICAL_FIELD_OPTIONS.map((f) => f.key)
);

function sanitizeBlock(raw: unknown): SlideBlockConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.type !== 'string' || !VALID_BLOCK_TYPES.has(candidate.type)) {
    return null;
  }
  const type = candidate.type as SlideBlockType;
  const id =
    typeof candidate.id === 'string' && candidate.id.trim()
      ? candidate.id
      : nextId('blk');

  const block: SlideBlockConfig = { id, type };

  if (type === 'kpis') {
    const keys = Array.isArray(candidate.kpiKeys)
      ? candidate.kpiKeys.filter(
          (k): k is KpiItemKey =>
            typeof k === 'string' && VALID_KPI_KEYS.has(k)
        )
      : [];
    block.kpiKeys =
      keys.length > 0
        ? keys
        : [
            'circleEntries',
            'shots',
            'penaltyCorners',
            'penaltyCornerEffectiveness',
          ];
  } else if (type === 'quartersChart') {
    block.chartSeries =
      typeof candidate.chartSeries === 'string' &&
      VALID_CHART_SERIES.has(candidate.chartSeries)
        ? (candidate.chartSeries as ChartSeriesKey)
        : 'entries';
    block.showQuarterDeltas =
      typeof candidate.showQuarterDeltas === 'boolean'
        ? candidate.showQuarterDeltas
        : true;
  } else if (type === 'tacticalList') {
    block.tacticalField =
      typeof candidate.tacticalField === 'string' &&
      VALID_TACTICAL_FIELDS.has(candidate.tacticalField)
        ? (candidate.tacticalField as TacticalFieldKey)
        : 'executions';
  } else if (type === 'heatmap') {
    block.heatmapTeamFilter =
      candidate.heatmapTeamFilter === 'cat' ||
      candidate.heatmapTeamFilter === 'rival'
        ? (candidate.heatmapTeamFilter as HeatmapTeamSide)
        : 'all';
    const validCats = new Set([
      'general',
      'entry',
      'shot',
      'goal',
      'recovery',
      'turnover',
    ]);
    block.heatmapCategoryFilter =
      typeof candidate.heatmapCategoryFilter === 'string' &&
      validCats.has(candidate.heatmapCategoryFilter)
        ? (candidate.heatmapCategoryFilter as HeatmapPointCategory)
        : 'all';
  }

  return block;
}

export function loadSlideLayouts(): SlideLayoutConfig[] {
  try {
    const raw = localStorage.getItem(SLIDE_LAYOUTS_STORAGE_KEY);
    if (!raw) return cloneSlideLayouts(DEFAULT_SLIDE_LAYOUTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneSlideLayouts(DEFAULT_SLIDE_LAYOUTS);
    }

    const sanitized: SlideLayoutConfig[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const slide = item as Record<string, unknown>;
      if (typeof slide.title !== 'string' || !Array.isArray(slide.blocks)) {
        continue;
      }
      const blocks = slide.blocks
        .map(sanitizeBlock)
        .filter((b): b is SlideBlockConfig => b !== null);
      sanitized.push({
        id:
          typeof slide.id === 'string' && slide.id.trim()
            ? slide.id
            : nextId('slide'),
        title: slide.title.trim() || 'Placa',
        shortCode:
          typeof slide.shortCode === 'string' && slide.shortCode.trim()
            ? slide.shortCode
            : slide.title.trim().toUpperCase().slice(0, 12) || 'PLACA',
        subtitle:
          typeof slide.subtitle === 'string' ? slide.subtitle : undefined,
        blocks,
      });
    }

    return sanitized.length > 0
      ? sanitized
      : cloneSlideLayouts(DEFAULT_SLIDE_LAYOUTS);
  } catch {
    return cloneSlideLayouts(DEFAULT_SLIDE_LAYOUTS);
  }
}

export function saveSlideLayouts(layouts: SlideLayoutConfig[]): void {
  try {
    localStorage.setItem(SLIDE_LAYOUTS_STORAGE_KEY, JSON.stringify(layouts));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
