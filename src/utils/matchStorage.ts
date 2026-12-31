import type {
  ColumnMapping,
  MatchMetadata,
  ParsedDataset,
  Quarter,
  RawEvent,
  SavedMatchRecord,
  TagMapping,
  TeamAssignment,
} from '../types';
import { sanitizeHeatmap } from './heatmap';

export const MATCHES_STORAGE_KEY = 'cortestats-matches-v1';
export const MATCH_SCHEMA_VERSION = 'cortestats.match.v1' as const;

function slugifyFilePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sortByNewest(records: SavedMatchRecord[]): SavedMatchRecord[] {
  return [...records].sort((a, b) => {
    const timeA = Date.parse(a.savedAt) || 0;
    const timeB = Date.parse(b.savedAt) || 0;
    return timeB - timeA;
  });
}

export function loadSavedMatches(): SavedMatchRecord[] {
  try {
    const raw = localStorage.getItem(MATCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (item): item is SavedMatchRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item as SavedMatchRecord).schema === MATCH_SCHEMA_VERSION &&
        typeof (item as SavedMatchRecord).id === 'string' &&
        Array.isArray((item as SavedMatchRecord).events)
    );
    return sortByNewest(valid);
  } catch {
    return [];
  }
}

export function saveMatchRecord(record: SavedMatchRecord): SavedMatchRecord[] {
  const existing = loadSavedMatches();
  const next = sortByNewest([
    record,
    ...existing.filter((item) => item.id !== record.id),
  ]);
  try {
    localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private mode errors
  }
  return next;
}

export function deleteMatchRecord(id: string): SavedMatchRecord[] {
  const existing = loadSavedMatches();
  const next = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private mode errors
  }
  return next;
}

export function buildMatchFileName(record: SavedMatchRecord): string {
  const slug =
    slugifyFilePart(
      `${record.metadata.teamAName}-vs-${record.metadata.teamBName}`
    ) || 'partido';
  return `cortestats-${slug}.json`;
}

export function exportMatchJson(record: SavedMatchRecord): void {
  const fileName = buildMatchFileName(record);
  const blob = new Blob([JSON.stringify(record, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isValidQuarter(val: unknown): val is Quarter {
  return val === 1 || val === 2 || val === 3 || val === 4;
}

function sanitizeEvent(raw: unknown, idx: number): RawEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  const category = typeof e.category === 'string' ? e.category.trim() : '';
  if (!category) return null;
  const team = typeof e.team === 'string' ? e.team.trim() : '';
  const timeSeconds =
    typeof e.timeSeconds === 'number' && Number.isFinite(e.timeSeconds)
      ? Math.max(0, e.timeSeconds)
      : 0;
  const quarter: Quarter = isValidQuarter(e.quarter) ? e.quarter : 1;
  const descriptors = Array.isArray(e.descriptors)
    ? e.descriptors.filter((d): d is string => typeof d === 'string')
    : [];

  return {
    id: typeof e.id === 'string' && e.id.trim() ? e.id : `ev-${idx + 1}`,
    category,
    team,
    timeSeconds,
    quarter,
    descriptors,
    execution: typeof e.execution === 'string' ? e.execution : undefined,
    outcome: typeof e.outcome === 'string' ? e.outcome : undefined,
    blockType: typeof e.blockType === 'string' ? e.blockType : undefined,
    x:
      typeof e.x === 'number' && Number.isFinite(e.x)
        ? e.x
        : undefined,
    y:
      typeof e.y === 'number' && Number.isFinite(e.y)
        ? e.y
        : undefined,
  };
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === 'string');
}

function sanitizeMapping(raw: unknown): TagMapping {
  const m = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    goal: sanitizeStringArray(m.goal),
    penaltyCorner: sanitizeStringArray(m.penaltyCorner),
    circleEntry: sanitizeStringArray(m.circleEntry),
    shot: sanitizeStringArray(m.shot),
    card: sanitizeStringArray(m.card),
    recovery: sanitizeStringArray(m.recovery),
    turnover: sanitizeStringArray(m.turnover),
  };
}

function sanitizeColumnMapping(raw: unknown): ColumnMapping | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const c = raw as Record<string, unknown>;
  return {
    category: typeof c.category === 'string' ? c.category : '',
    team: typeof c.team === 'string' ? c.team : '',
    time: typeof c.time === 'string' ? c.time : '',
    quarter: typeof c.quarter === 'string' ? c.quarter : '',
    execution: typeof c.execution === 'string' ? c.execution : '',
    outcome: typeof c.outcome === 'string' ? c.outcome : '',
    blockType: typeof c.blockType === 'string' ? c.blockType : '',
    posX: typeof c.posX === 'string' ? c.posX : '',
    posY: typeof c.posY === 'string' ? c.posY : '',
  };
}

export function parseMatchJson(jsonText: string): SavedMatchRecord {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('El archivo .json no tiene un formato JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo JSON no contiene un objeto de partido válido.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schema !== MATCH_SCHEMA_VERSION) {
    throw new Error(
      `Esquema JSON no compatible. Se esperaba "${MATCH_SCHEMA_VERSION}".`
    );
  }

  if (!Array.isArray(obj.events)) {
    throw new Error(
      'El archivo JSON no contiene la lista de eventos ("events").'
    );
  }

  const events = obj.events
    .map((item, idx) => sanitizeEvent(item, idx))
    .filter((item): item is RawEvent => item !== null);

  if (events.length === 0) {
    throw new Error('El archivo JSON no contiene eventos válidos.');
  }

  const rawMeta =
    obj.metadata && typeof obj.metadata === 'object'
      ? (obj.metadata as Record<string, unknown>)
      : {};
  const quartersMetric =
    rawMeta.quartersMetric === 'actions' ||
    rawMeta.quartersMetric === 'possession'
      ? rawMeta.quartersMetric
      : 'entries';

  const rawManualQ = rawMeta.manualGoalsByQuarter;
  let manualGoalsByQuarter: MatchMetadata['manualGoalsByQuarter'];
  if (rawManualQ && typeof rawManualQ === 'object') {
    const mq = rawManualQ as Record<string, unknown>;
    const toTuple = (val: unknown): [number, number, number, number] | null => {
      if (!Array.isArray(val) || val.length !== 4) return null;
      const nums = val.map((n) =>
        typeof n === 'number' && Number.isFinite(n)
          ? Math.max(0, Math.floor(n))
          : 0
      );
      return [nums[0], nums[1], nums[2], nums[3]];
    };
    const qA = toTuple(mq.teamA);
    const qB = toTuple(mq.teamB);
    if (qA && qB) {
      manualGoalsByQuarter = { teamA: qA, teamB: qB };
    }
  }

  const sanitizeOptionalHex = (val: unknown): string | undefined => {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim();
    return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : undefined;
  };

  const metadata: MatchMetadata = {
    teamAName:
      typeof rawMeta.teamAName === 'string' && rawMeta.teamAName.trim()
        ? rawMeta.teamAName.trim()
        : 'Equipo A',
    teamBName:
      typeof rawMeta.teamBName === 'string' && rawMeta.teamBName.trim()
        ? rawMeta.teamBName.trim()
        : 'Equipo B',
    teamAColor: sanitizeOptionalHex(rawMeta.teamAColor),
    teamBColor: sanitizeOptionalHex(rawMeta.teamBColor),
    scoreA:
      typeof rawMeta.scoreA === 'number' && Number.isFinite(rawMeta.scoreA)
        ? rawMeta.scoreA
        : 0,
    scoreB:
      typeof rawMeta.scoreB === 'number' && Number.isFinite(rawMeta.scoreB)
        ? rawMeta.scoreB
        : 0,
    manualScoreOverride: Boolean(rawMeta.manualScoreOverride),
    manualGoalsByQuarter,
    tournament:
      typeof rawMeta.tournament === 'string'
        ? rawMeta.tournament
        : 'TORNEO OFICIAL',
    matchDate: typeof rawMeta.matchDate === 'string' ? rawMeta.matchDate : '',
    footerHandle:
      typeof rawMeta.footerHandle === 'string'
        ? rawMeta.footerHandle
        : '@corte.tactico',
    quartersMetric,
    heatmap: sanitizeHeatmap(rawMeta.heatmap),
  };

  const rawTeam =
    obj.teamAssignment && typeof obj.teamAssignment === 'object'
      ? (obj.teamAssignment as Record<string, unknown>)
      : {};
  const teamAssignment: TeamAssignment = {
    teamA:
      typeof rawTeam.teamA === 'string' ? rawTeam.teamA : metadata.teamAName,
    teamB:
      typeof rawTeam.teamB === 'string' ? rawTeam.teamB : metadata.teamBName,
  };

  const rawSummary =
    obj.summary && typeof obj.summary === 'object'
      ? (obj.summary as Record<string, unknown>)
      : {};
  const scoreA =
    typeof rawSummary.scoreA === 'number' && Number.isFinite(rawSummary.scoreA)
      ? rawSummary.scoreA
      : metadata.scoreA;
  const scoreB =
    typeof rawSummary.scoreB === 'number' && Number.isFinite(rawSummary.scoreB)
      ? rawSummary.scoreB
      : metadata.scoreB;

  const allowedFormats = new Set<ParsedDataset['format']>([
    'csv',
    'xml',
    'xlsx',
    'sample',
    'json',
    'videocat',
  ]);
  const format =
    typeof obj.format === 'string' &&
    allowedFormats.has(obj.format as ParsedDataset['format'])
      ? (obj.format as ParsedDataset['format'])
      : 'json';

  return {
    schema: MATCH_SCHEMA_VERSION,
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id
        : `match-${Date.now().toString(36)}`,
    savedAt:
      typeof obj.savedAt === 'string' && obj.savedAt.trim()
        ? obj.savedAt
        : new Date().toISOString(),
    fileName:
      typeof obj.fileName === 'string' && obj.fileName.trim()
        ? obj.fileName
        : 'partido-cortestats.json',
    format,
    metadata,
    mapping: sanitizeMapping(obj.mapping),
    teamAssignment,
    columnMapping: sanitizeColumnMapping(obj.columnMapping),
    events,
    videoCatMatchId:
      typeof obj.videoCatMatchId === 'string' && obj.videoCatMatchId.trim()
        ? obj.videoCatMatchId.trim()
        : undefined,
    summary: {
      scoreA,
      scoreB,
      totalEvents: events.length,
    },
  };
}

export function datasetFromSavedRecord(record: SavedMatchRecord): ParsedDataset {
  const uniqueCategories: string[] = [];
  const categorySeen = new Set<string>();
  const uniqueTeams: string[] = [];
  const teamSeen = new Set<string>();

  for (const ev of record.events) {
    if (ev.category && !categorySeen.has(ev.category)) {
      categorySeen.add(ev.category);
      uniqueCategories.push(ev.category);
    }
    if (ev.team && !teamSeen.has(ev.team)) {
      teamSeen.add(ev.team);
      uniqueTeams.push(ev.team);
    }
  }

  return {
    fileName: record.fileName,
    format: record.format,
    events: record.events,
    uniqueCategories,
    uniqueTeams,
    columnMapping: record.columnMapping,
  };
}
