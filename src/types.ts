export type Quarter = 1 | 2 | 3 | 4;

export type ThemeMode = 'light' | 'dark';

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
