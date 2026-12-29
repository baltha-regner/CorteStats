export type Quarter = 1 | 2 | 3 | 4;

export type ThemeMode = 'light' | 'dark';

export type ExportFormat = 'whatsapp' | 'ig-feed' | 'ig-story';

export interface FormatSpec {
  id: ExportFormat;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  aspectCss: string;
  width: number;
  height: number;
  outerPadding: string;
  innerPadX: number;
  innerPadY: number;
  safeTopPx?: number;
  safeBottomPx?: number;
  safeSidePx?: number;
  frameTag: string;
  footerTag: string;
  fileSlug: string;
}

export const FORMAT_SPECS: Record<ExportFormat, FormatSpec> = {
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WhatsApp 3:4',
    ratioLabel: '3:4',
    aspectCss: '3 / 4',
    width: 1080,
    height: 1440,
    outerPadding: '40px',
    innerPadX: 32,
    innerPadY: 26,
    frameTag: 'FMT 3:4 // 1080×1440PX',
    footerTag: 'CORTESTATS // WHATSAPP',
    fileSlug: 'whatsapp',
  },
  'ig-feed': {
    id: 'ig-feed',
    label: 'IG Feed',
    shortLabel: 'IG Feed 4:5',
    ratioLabel: '4:5',
    aspectCss: '4 / 5',
    width: 1080,
    height: 1350,
    outerPadding: '34px',
    innerPadX: 30,
    innerPadY: 22,
    safeTopPx: 34,
    safeBottomPx: 34,
    safeSidePx: 34,
    frameTag: 'FMT 4:5 // 1080×1350PX',
    footerTag: 'CORTESTATS // IG FEED',
    fileSlug: 'ig-feed',
  },
  'ig-story': {
    id: 'ig-story',
    label: 'IG Historia',
    shortLabel: 'IG Historia 9:16',
    ratioLabel: '9:16',
    aspectCss: '9 / 16',
    width: 1080,
    height: 1920,
    outerPadding: '160px 44px 180px 44px',
    innerPadX: 34,
    innerPadY: 32,
    safeTopPx: 160,
    safeBottomPx: 180,
    safeSidePx: 44,
    frameTag: 'FMT 9:16 // 1080×1920PX',
    footerTag: 'CORTESTATS // IG STORY',
    fileSlug: 'ig-historia',
  },
};

export const FORMAT_LIST: FormatSpec[] = [
  FORMAT_SPECS.whatsapp,
  FORMAT_SPECS['ig-feed'],
  FORMAT_SPECS['ig-story'],
];

export type MetricKey =
  | 'goal'
  | 'penaltyCorner'
  | 'circleEntry'
  | 'shot'
  | 'card';

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
}

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'goal',
    label: 'Gol',
    shortLabel: 'GOL',
    description: 'Goles convertidos (jugada, córner corto o penal).',
    accent: '#22C55E',
  },
  {
    key: 'penaltyCorner',
    label: 'Córner Corto',
    shortLabel: 'CC',
    description: 'Córners cortos ejecutados / forzados.',
    accent: '#38BDF8',
  },
  {
    key: 'circleEntry',
    label: 'Ingreso al Área',
    shortLabel: 'ÁREA',
    description: 'Penetraciones controladas al círculo de tiro.',
    accent: '#0A192F',
  },
  {
    key: 'shot',
    label: 'Tiro al Arco',
    shortLabel: 'TIRO',
    description: 'Remates y disparos dirigidos al arco rival.',
    accent: '#38BDF8',
  },
  {
    key: 'card',
    label: 'Tarjeta',
    shortLabel: 'TARJ',
    description: 'Sanciones disciplinarias (verde, amarilla o roja).',
    accent: '#EF4444',
  },
];

export interface RawEvent {
  id: string;
  category: string;
  team: string;
  timeSeconds: number;
  quarter: Quarter;
  descriptors: string[];
}

export interface ParsedDataset {
  fileName: string;
  format: 'csv' | 'xml' | 'sample';
  events: RawEvent[];
  uniqueCategories: string[];
  uniqueTeams: string[];
}

export type TagMapping = Record<MetricKey, string[]>;

export interface TeamAssignment {
  teamA: string;
  teamB: string;
}

export interface MatchMetadata {
  teamAName: string;
  teamBName: string;
  scoreA: number;
  scoreB: number;
  manualScoreOverride: boolean;
  tournament: string;
  matchDate: string;
  footerHandle: string;
  quartersMetric: 'entries' | 'actions';
}

export interface CardBreakdown {
  green: number;
  yellow: number;
  red: number;
}

export interface TeamMetrics {
  goals: number;
  goalsByQuarter: [number, number, number, number];
  goalMinutes: number[];
  penaltyCorners: number;
  penaltyCornerGoals: number;
  penaltyCornerEffectiveness: number;
  circleEntries: number;
  shots: number;
  shotPerEntryRate: number;
  cards: number;
  cardBreakdown: CardBreakdown;
  entriesByQuarter: [number, number, number, number];
  actionsByQuarter: [number, number, number, number];
  shotsByQuarter: [number, number, number, number];
  pcByQuarter: [number, number, number, number];
}

export interface MatchStats {
  teamA: TeamMetrics;
  teamB: TeamMetrics;
  totalEvents: number;
  peakQuarter: Quarter;
  quarterLeader: Array<'A' | 'B' | 'TIE'>;
}
