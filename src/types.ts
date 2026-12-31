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
  | 'card'
  | 'recovery'
  | 'turnover';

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
    accent: '#E11D2E',
  },
  {
    key: 'circleEntry',
    label: 'Ingreso al Área',
    shortLabel: 'ÁREA',
    description: 'Penetraciones controladas al círculo de tiro.',
    accent: '#1A0B0D',
  },
  {
    key: 'shot',
    label: 'Tiro al Arco',
    shortLabel: 'TIRO',
    description: 'Remates y disparos dirigidos al arco rival.',
    accent: '#E11D2E',
  },
  {
    key: 'card',
    label: 'Tarjeta',
    shortLabel: 'TARJ',
    description: 'Sanciones disciplinarias (verde, amarilla o roja).',
    accent: '#EF4444',
  },
  {
    key: 'recovery',
    label: 'Recuperación',
    shortLabel: 'REC',
    description: 'Recuperaciones de pelota del equipo propio.',
    accent: '#22C55E',
  },
  {
    key: 'turnover',
    label: 'Pérdida',
    shortLabel: 'PÉR',
    description: 'Pérdidas de posesión del equipo propio.',
    accent: '#EF4444',
  },
];

export interface ColumnMapping {
  category: string;
  team: string;
  time: string;
  quarter: string;
  execution: string;
  outcome: string;
  blockType: string;
  posX?: string;
  posY?: string;
}

export interface RawEvent {
  id: string;
  category: string;
  team: string;
  timeSeconds: number;
  quarter: Quarter;
  descriptors: string[];
  execution?: string;
  outcome?: string;
  blockType?: string;
  x?: number;
  y?: number;
}

export interface ParsedDataset {
  fileName: string;
  format: 'csv' | 'xml' | 'xlsx' | 'sample' | 'json' | 'videocat';
  events: RawEvent[];
  uniqueCategories: string[];
  uniqueTeams: string[];
  columns?: string[];
  sheetNames?: string[];
  activeSheet?: string;
  rawRows?: Record<string, string>[];
  columnMapping?: ColumnMapping;
  workbookData?: ArrayBuffer;
}

export type TagMapping = Record<MetricKey, string[]>;

export interface TeamAssignment {
  teamA: string;
  teamB: string;
}

export type HeatmapPointCategory =
  | 'general'
  | 'entry'
  | 'shot'
  | 'goal'
  | 'recovery'
  | 'turnover';

export type HeatmapTeamSide = 'cat' | 'rival';

export interface HeatmapPoint {
  x: number; // 0..100 normalized pitch length (left -> right)
  y: number; // 0..100 normalized pitch width (top -> bottom)
  team?: HeatmapTeamSide;
  category?: HeatmapPointCategory;
  weight?: number; // 0.25..5 (default 1)
}

export interface MatchHeatmap {
  title?: string; // <= 120 chars
  imageDataUrl?: string; // <= 300000 chars, data:image/(png|jpeg|webp);base64,...
  imageUrl?: string; // <= 500 chars, https://...
  points?: HeatmapPoint[]; // <= 500 items
  attackDirection?: 'right' | 'left';
  note?: string; // <= 240 chars
}

export interface MatchMetadata {
  teamAName: string;
  teamBName: string;
  teamAColor?: string;
  teamBColor?: string;
  scoreA: number;
  scoreB: number;
  manualScoreOverride: boolean;
  manualGoalsByQuarter?: {
    teamA: [number, number, number, number];
    teamB: [number, number, number, number];
  };
  tournament: string;
  matchDate: string;
  footerHandle: string;
  quartersMetric: 'entries' | 'actions' | 'possession';
  heatmap?: MatchHeatmap;
}

export interface CardBreakdown {
  green: number;
  yellow: number;
  red: number;
}

export interface TacticalCountItem {
  label: string;
  count: number;
  pct: number;
  goals: number;
}

export interface TacticalBreakdown {
  executions: TacticalCountItem[];
  outcomes: TacticalCountItem[];
  blockTypes: TacticalCountItem[];
  totalWithExecution: number;
  totalWithOutcome: number;
  totalWithBlockType: number;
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
  recoveries: number;
  turnovers: number;
  possessionBalance: number;
  recoveryRate: number;
  recoveriesByQuarter: [number, number, number, number];
  turnoversByQuarter: [number, number, number, number];
  tacticalBreakdown: TacticalBreakdown;
}

export interface MatchStats {
  teamA: TeamMetrics;
  teamB: TeamMetrics;
  totalEvents: number;
  peakQuarter: Quarter;
  quarterLeader: Array<'A' | 'B' | 'TIE'>;
  tacticalBreakdown: TacticalBreakdown;
}

export type KpiItemKey =
  | 'circleEntries'
  | 'shots'
  | 'penaltyCorners'
  | 'penaltyCornerEffectiveness'
  | 'cards'
  | 'shotPerEntryRate';

export type ChartSeriesKey =
  | 'entries'
  | 'actions'
  | 'shots'
  | 'penaltyCorners'
  | 'possession';

export type TacticalFieldKey = 'executions' | 'outcomes' | 'blockTypes';

export type SlideBlockType =
  | 'scoreboard'
  | 'quarterGoals'
  | 'kpis'
  | 'areaSchematic'
  | 'penaltyCorners'
  | 'quartersChart'
  | 'possession'
  | 'tacticalList'
  | 'heatmap';

export interface SlideBlockConfig {
  id: string;
  type: SlideBlockType;
  kpiKeys?: KpiItemKey[];
  chartSeries?: ChartSeriesKey;
  showQuarterDeltas?: boolean;
  tacticalField?: TacticalFieldKey;
  heatmapTeamFilter?: 'all' | HeatmapTeamSide;
  heatmapCategoryFilter?: 'all' | HeatmapPointCategory;
}

export interface SlideLayoutConfig {
  id: string;
  title: string;
  shortCode: string;
  subtitle?: string;
  blocks: SlideBlockConfig[];
}

export interface SavedMatchRecord {
  schema: 'cortestats.match.v1';
  id: string;
  savedAt: string;
  fileName: string;
  format: ParsedDataset['format'];
  metadata: MatchMetadata;
  mapping: TagMapping;
  teamAssignment: TeamAssignment;
  columnMapping?: ColumnMapping;
  events: RawEvent[];
  videoCatMatchId?: string;
  summary: {
    scoreA: number;
    scoreB: number;
    totalEvents: number;
  };
}

export type VideoCatVenueType = 'Local' | 'Visitante' | 'Neutral';

export interface VideoCatTeam {
  id: string;
  code: string;
  name: string;
  shortName: string;
  division: string;
  branch: 'Damas' | 'Caballeros' | 'Formativas' | 'Mixto';
  coach?: string;
  tournamentDefault: string;
  order?: number;
}

export interface VideoCatQuarterScore {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'SO';
  cat: number;
  rival: number;
}

export interface VideoCatTeamMatchStats {
  circleEntries: number;
  shotsOnGoal: number;
  penaltyCorners: {
    converted: number;
    total: number;
  };
  possessionPct?: number;
  recoveries?: number;
  cards?: CardBreakdown;
}

export interface VideoCatMatch {
  id: string;
  teamId: string;
  date: string; // ISO YYYY-MM-DD
  tournament: string;
  round: string;
  opponent: string;
  opponentShort?: string;
  venueType: VideoCatVenueType;
  venue?: string;
  score: {
    cat: number;
    rival: number;
  };
  quarters: VideoCatQuarterScore[];
  stats: {
    cat: VideoCatTeamMatchStats;
    rival: VideoCatTeamMatchStats;
  };
  video: {
    youtubeUrl?: string;
    youtubePlaylistUrl?: string;
    driveFolderUrl?: string;
    label?: string;
  };
  clips: Array<Record<string, unknown>>;
  analystNotes: Array<Record<string, unknown>>;
  analyst?: string;
  season?: string;
  cortestatsVersion?: string;
  heatmap?: MatchHeatmap;
}
