import Papa from 'papaparse';
import type {
  CardBreakdown,
  MatchStats,
  MetricKey,
  ParsedDataset,
  Quarter,
  RawEvent,
  TagMapping,
  TeamAssignment,
  TeamMetrics,
} from '../types';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function parseTimeToSeconds(value: string | number | undefined): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return 0;
    return value > 10000 ? value / 1000 : value;
  }

  const raw = value.trim();
  if (!raw) return 0;

  // Handle MM:SS(.ms) or HH:MM:SS(.ms)
  if (raw.includes(':')) {
    const parts = raw.split(':').map((p) => Number(p.replace(',', '.')));
    if (parts.every((n) => Number.isFinite(n) && n >= 0)) {
      if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
      }
      if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
    }
  }

  // Handle minute format like "12'" or "45m"
  const minuteMatch = raw.match(/^(\d+(?:[.,]\d+)?)\s*['m]$/i);
  if (minuteMatch) {
    const mins = Number(minuteMatch[1].replace(',', '.'));
    return Number.isFinite(mins) ? mins * 60 : 0;
  }

  const numeric = Number(raw.replace(',', '.'));
  if (!Number.isFinite(numeric) || numeric < 0) return 0;

  // Milliseconds normalization (e.g. LongoMatch millisecond exports > 10000)
  return numeric > 10000 ? numeric / 1000 : numeric;
}

export function inferQuarter(
  rawQuarter: string | undefined,
  timeSeconds: number
): Quarter {
  if (rawQuarter) {
    const norm = normalizeText(rawQuarter);
    if (
      norm === '1' ||
      norm === 'q1' ||
      norm === 'c1' ||
      norm.includes('1er') ||
      norm.includes('primer') ||
      norm.includes('1st') ||
      norm.includes('quarter 1') ||
      norm.includes('cuarto 1')
    ) {
      return 1;
    }
    if (
      norm === '2' ||
      norm === 'q2' ||
      norm === 'c2' ||
      norm.includes('2do') ||
      norm.includes('segun') ||
      norm.includes('2nd') ||
      norm.includes('quarter 2') ||
      norm.includes('cuarto 2')
    ) {
      return 2;
    }
    if (
      norm === '3' ||
      norm === 'q3' ||
      norm === 'c3' ||
      norm.includes('3er') ||
      norm.includes('tercer') ||
      norm.includes('3rd') ||
      norm.includes('quarter 3') ||
      norm.includes('cuarto 3')
    ) {
      return 3;
    }
    if (
      norm === '4' ||
      norm === 'q4' ||
      norm === 'c4' ||
      norm.includes('4to') ||
      norm.includes('cuart') ||
      norm.includes('4th') ||
      norm.includes('quarter 4') ||
      norm.includes('cuarto 4')
    ) {
      // Avoid matching generic word "cuarto" unless accompanied by 4
      if (norm !== 'cuarto') return 4;
    }
    const digit = norm.match(/\b([1-4])\b/);
    if (digit) return Number(digit[1]) as Quarter;
  }

  if (timeSeconds < 900) return 1;
  if (timeSeconds < 1800) return 2;
  if (timeSeconds < 2700) return 3;
  return 4;
}

function findColumnKey(
  headers: string[],
  candidates: string[]
): string | undefined {
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeText(h),
  }));

  for (const candidate of candidates) {
    const exact = normalizedHeaders.find((h) => h.norm === candidate);
    if (exact) return exact.raw;
  }
  for (const candidate of candidates) {
    const partial = normalizedHeaders.find((h) => h.norm.includes(candidate));
    if (partial) return partial.raw;
  }
  return undefined;
}

function extractTeamFromCategory(
  category: string
): { team: string; category: string } | null {
  const separators = [' - ', ' | ', ': ', ' :: '];
  for (const sep of separators) {
    const idx = category.indexOf(sep);
    if (idx > 1 && idx < category.length - sep.length - 1) {
      const left = category.slice(0, idx).trim();
      const right = category.slice(idx + sep.length).trim();
      if (left && right) {
        return { team: left, category: right };
      }
    }
  }
  return null;
}

function splitDescriptors(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[;|,/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function finalizeDataset(
  fileName: string,
  format: 'csv' | 'xml' | 'sample',
  events: RawEvent[]
): ParsedDataset {
  const categorySet = new Set<string>();
  const teamSet = new Set<string>();
  for (const ev of events) {
    if (ev.category) categorySet.add(ev.category);
    if (ev.team) teamSet.add(ev.team);
  }
  return {
    fileName,
    format,
    events,
    uniqueCategories: Array.from(categorySet).sort((a, b) =>
      a.localeCompare(b, 'es')
    ),
    uniqueTeams: Array.from(teamSet),
  };
}

export function parseCsvContent(
  csvText: string,
  fileName: string,
  format: 'csv' | 'sample' = 'csv'
): ParsedDataset {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const parsed = Papa.parse<Record<string, string>>(cleaned, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(
      `No se pudo leer el archivo CSV: ${parsed.errors[0].message}`
    );
  }

  const headers = parsed.meta.fields ?? [];
  if (headers.length === 0 || parsed.data.length === 0) {
    throw new Error('El archivo CSV está vacío o no contiene encabezados válidos.');
  }

  const categoryCol = findColumnKey(headers, [
    'category',
    'categoria',
    'event',
    'evento',
    'code',
    'codigo',
    'tag',
    'etiqueta',
    'accion',
    'action',
    'name',
    'nombre',
  ]);
  const teamCol = findColumnKey(headers, [
    'team',
    'equipo',
    'side',
    'club',
    'competitor',
    'local/visitante',
  ]);
  const timeCol = findColumnKey(headers, [
    'start',
    'start time',
    'start_time',
    'tiempo',
    'time',
    'timestamp',
    'inicio',
    'position',
    'minute',
    'minuto',
    'segundo',
  ]);
  const quarterCol = findColumnKey(headers, [
    'quarter',
    'cuarto',
    'period',
    'periodo',
    'q',
  ]);
  const descriptorCols = headers.filter((h) => {
    const n = normalizeText(h);
    return [
      'subcategor',
      'descriptor',
      'tags',
      'detalle',
      'detail',
      'notes',
      'notas',
      'outcome',
      'resultado',
      'tipo',
      'type',
      'label',
      'zone',
      'zona',
      'card',
      'tarjeta',
      'jugador',
      'player',
      'comment',
      'comentario',
    ].some((token) => n.includes(token));
  });

  const resolvedCategoryCol = categoryCol ?? headers[0];
  const events: RawEvent[] = [];

  parsed.data.forEach((row, index) => {
    const rawCategory = (row[resolvedCategoryCol] ?? '').trim();
    if (!rawCategory) return;

    let category = rawCategory;
    let team = teamCol ? (row[teamCol] ?? '').trim() : '';

    if (!team) {
      const split = extractTeamFromCategory(rawCategory);
      if (split) {
        team = split.team;
        category = split.category;
      } else {
        team = 'Equipo A';
      }
    }

    const timeSeconds = timeCol ? parseTimeToSeconds(row[timeCol]) : index * 30;
    const rawQuarter = quarterCol ? row[quarterCol] : undefined;
    const quarter = inferQuarter(rawQuarter, timeSeconds);

    const descriptors: string[] = [];
    for (const col of descriptorCols) {
      if (col === resolvedCategoryCol || col === teamCol) continue;
      descriptors.push(...splitDescriptors(row[col]));
    }

    events.push({
      id: `csv-${index + 1}`,
      category,
      team,
      timeSeconds,
      quarter,
      descriptors,
    });
  });

  if (events.length === 0) {
    throw new Error(
      'No se encontraron eventos válidos en el CSV. Verificá las columnas de categoría/evento.'
    );
  }

  return finalizeDataset(fileName, format, events);
}

function getChildText(el: Element, tagNames: string[]): string {
  for (const tag of tagNames) {
    const byTag = Array.from(el.children).find(
      (child) => normalizeText(child.tagName) === tag
    );
    if (byTag?.textContent?.trim()) return byTag.textContent.trim();
  }
  return '';
}

function getAttrValue(el: Element, attrNames: string[]): string {
  for (const attr of Array.from(el.attributes)) {
    if (attrNames.includes(normalizeText(attr.name)) && attr.value.trim()) {
      return attr.value.trim();
    }
  }
  return '';
}

export function parseXmlContent(
  xmlText: string,
  fileName: string
): ParsedDataset {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText.replace(/^\uFEFF/, ''), 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error(
      'El archivo XML no tiene un formato válido. Verificá que no esté truncado o corrupto.'
    );
  }

  const instances = Array.from(doc.getElementsByTagName('instance'));
  const events: RawEvent[] = [];

  if (instances.length > 0) {
    // LongoMatch / SportsCode / NacSport XML format
    instances.forEach((inst, index) => {
      const rawCode =
        getChildText(inst, ['code', 'category', 'name', 'event']) ||
        getAttrValue(inst, ['code', 'category', 'name']);
      if (!rawCode) return;

      const startRaw =
        getChildText(inst, ['start', 'time', 'inicio']) ||
        getAttrValue(inst, ['start', 'time']);
      const timeSeconds = parseTimeToSeconds(startRaw);

      let team =
        getChildText(inst, ['team', 'equipo']) ||
        getAttrValue(inst, ['team', 'equipo']);
      let rawQuarter =
        getChildText(inst, ['quarter', 'cuarto', 'period', 'periodo']) ||
        getAttrValue(inst, ['quarter', 'cuarto', 'period', 'periodo']);
      const descriptors: string[] = [];

      const labels = Array.from(inst.getElementsByTagName('label'));
      for (const label of labels) {
        const group = normalizeText(getChildText(label, ['group', 'grupo', 'key']));
        const text = getChildText(label, ['text', 'value', 'valor']);
        if (!text) continue;

        if (!team && ['team', 'equipo', 'side', 'club'].some((k) => group.includes(k))) {
          team = text;
        } else if (
          !rawQuarter &&
          ['quarter', 'cuarto', 'period', 'periodo', 'tiempo'].some((k) =>
            group.includes(k)
          )
        ) {
          rawQuarter = text;
        } else {
          descriptors.push(text);
        }
      }

      let category = rawCode;
      if (!team) {
        const split = extractTeamFromCategory(rawCode);
        if (split) {
          team = split.team;
          category = split.category;
        } else {
          team = 'Equipo A';
        }
      }

      const quarter = inferQuarter(rawQuarter || undefined, timeSeconds);

      events.push({
        id: `xml-${index + 1}`,
        category,
        team,
        timeSeconds,
        quarter,
        descriptors,
      });
    });
  } else {
    // Generic <event> / <action> / <row> XML format
    const genericNodes = Array.from(doc.querySelectorAll('event, action, accion, row'));
    genericNodes.forEach((node, index) => {
      const rawCategory =
        getAttrValue(node, ['category', 'event', 'evento', 'code', 'tag', 'name', 'type']) ||
        getChildText(node, ['category', 'categoria', 'event', 'evento', 'code', 'tag', 'name', 'type']);
      if (!rawCategory) return;

      let team =
        getAttrValue(node, ['team', 'equipo', 'side', 'club']) ||
        getChildText(node, ['team', 'equipo', 'side', 'club']);
      let category = rawCategory;
      if (!team) {
        const split = extractTeamFromCategory(rawCategory);
        if (split) {
          team = split.team;
          category = split.category;
        } else {
          team = 'Equipo A';
        }
      }

      const timeRaw =
        getAttrValue(node, ['start', 'time', 'timestamp', 'tiempo', 'minute', 'minuto']) ||
        getChildText(node, ['start', 'time', 'timestamp', 'tiempo', 'minute', 'minuto']);
      const timeSeconds = parseTimeToSeconds(timeRaw);

      const rawQuarter =
        getAttrValue(node, ['quarter', 'cuarto', 'period', 'periodo', 'q']) ||
        getChildText(node, ['quarter', 'cuarto', 'period', 'periodo', 'q']);
      const quarter = inferQuarter(rawQuarter || undefined, timeSeconds);

      const descRaw =
        getAttrValue(node, ['descriptors', 'tags', 'outcome', 'detail', 'detalle', 'notes']) ||
        getChildText(node, ['descriptors', 'tags', 'outcome', 'detail', 'detalle', 'notes']);

      events.push({
        id: `xml-${index + 1}`,
        category,
        team,
        timeSeconds,
        quarter,
        descriptors: splitDescriptors(descRaw),
      });
    });
  }

  if (events.length === 0) {
    throw new Error(
      'No se encontraron nodos <instance> ni <event> compatibles en el archivo XML.'
    );
  }

  return finalizeDataset(fileName, 'xml', events);
}

const MATCH_PATTERNS: Record<MetricKey, RegExp[]> = {
  goal: [/\bgol(es)?\b/, /\bgoal(s)?\b/, /\banotacion\b/, /\bscore(d)?\b/],
  penaltyCorner: [
    /corner\s*corto/,
    /\bcorto(s)?\b/,
    /\bpenalty\s*corner\b/,
    /\bshort\s*corner\b/,
    /\bpc\b/,
    /\bcc\b/,
  ],
  circleEntry: [
    /ingreso\s*(al)?\s*area/,
    /entrada\s*(al)?\s*area/,
    /\bcircle\s*entr/,
    /\bd\s*entr/,
    /\bentr(y|ies)\b/,
    /\barea\b/,
  ],
  shot: [
    /tiro\s*(al)?\s*arco/,
    /\btiro(s)?\b/,
    /\bremate(s)?\b/,
    /\bshot(s)?\b/,
    /\bdisparo(s)?\b/,
    /\bsog\b/,
  ],
  card: [
    /\btarjeta(s)?\b/,
    /\bcard(s)?\b/,
    /\bamarilla\b/,
    /\bverde\b/,
    /\broja\b/,
    /\bgreen\b/,
    /\byellow\b/,
    /\bred\b/,
    /\bexclusion\b/,
  ],
};

export function autoDetectMapping(uniqueCategories: string[]): TagMapping {
  const mapping: TagMapping = {
    goal: [],
    penaltyCorner: [],
    circleEntry: [],
    shot: [],
    card: [],
  };

  for (const rawCat of uniqueCategories) {
    const norm = normalizeText(rawCat);

    // Check shot before goal so "shot on goal" or "tiro al arco / gol" maps properly
    if (
      norm.includes('tiro') ||
      norm.includes('remate') ||
      norm.includes('shot on goal') ||
      norm.includes('disparo') ||
      /\bsog\b/.test(norm)
    ) {
      mapping.shot.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.penaltyCorner.some((re) => re.test(norm))) {
      mapping.penaltyCorner.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.card.some((re) => re.test(norm))) {
      mapping.card.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.goal.some((re) => re.test(norm))) {
      mapping.goal.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.circleEntry.some((re) => re.test(norm))) {
      mapping.circleEntry.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.shot.some((re) => re.test(norm))) {
      mapping.shot.push(rawCat);
    }
  }

  return mapping;
}

export function autoDetectTeams(uniqueTeams: string[]): TeamAssignment {
  return {
    teamA: uniqueTeams[0] ?? 'Equipo A',
    teamB: uniqueTeams[1] ?? 'Equipo B',
  };
}

function isGoalFromPcDescriptor(ev: RawEvent): boolean {
  const combined = normalizeText([ev.category, ...ev.descriptors].join(' '));
  return (
    combined.includes('corner corto') ||
    combined.includes('penalty corner') ||
    combined.includes('short corner') ||
    /\bpc\b/.test(combined) ||
    /\bcc\b/.test(combined) ||
    combined.includes('corto')
  );
}

function isPcConvertedDescriptor(ev: RawEvent): boolean {
  const combined = normalizeText(ev.descriptors.join(' '));
  return (
    /\bgol\b/.test(combined) ||
    /\bgoal\b/.test(combined) ||
    combined.includes('convertido') ||
    combined.includes('scored')
  );
}

function detectCardColor(ev: RawEvent): keyof CardBreakdown | null {
  const combined = normalizeText([ev.category, ...ev.descriptors].join(' '));
  if (combined.includes('roja') || /\bred\b/.test(combined)) return 'red';
  if (combined.includes('amarilla') || /\byellow\b/.test(combined)) return 'yellow';
  if (combined.includes('verde') || /\bgreen\b/.test(combined)) return 'green';
  return null;
}

function buildTeamMetrics(
  teamEvents: RawEvent[],
  mappingSets: Record<MetricKey, Set<string>>
): TeamMetrics {
  const goalsByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const entriesByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const shotsByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const pcByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const actionsByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const goalMinutes: number[] = [];
  const cardBreakdown: CardBreakdown = { green: 0, yellow: 0, red: 0 };

  const goalEvents: RawEvent[] = [];
  const pcEvents: RawEvent[] = [];

  let goals = 0;
  let penaltyCorners = 0;
  let circleEntries = 0;
  let shots = 0;
  let cards = 0;

  for (const ev of teamEvents) {
    const qIdx = (ev.quarter - 1) as 0 | 1 | 2 | 3;
    let countedAsAction = false;

    if (mappingSets.goal.has(ev.category)) {
      goals += 1;
      goalsByQuarter[qIdx] += 1;
      goalMinutes.push(Math.max(1, Math.min(60, Math.ceil(ev.timeSeconds / 60))));
      goalEvents.push(ev);
      countedAsAction = true;
    }

    if (mappingSets.penaltyCorner.has(ev.category)) {
      penaltyCorners += 1;
      pcByQuarter[qIdx] += 1;
      pcEvents.push(ev);
      countedAsAction = true;
    }

    if (mappingSets.circleEntry.has(ev.category)) {
      circleEntries += 1;
      entriesByQuarter[qIdx] += 1;
      countedAsAction = true;
    }

    if (mappingSets.shot.has(ev.category)) {
      shots += 1;
      shotsByQuarter[qIdx] += 1;
      countedAsAction = true;
    }

    if (mappingSets.card.has(ev.category)) {
      cards += 1;
      const color = detectCardColor(ev);
      if (color) cardBreakdown[color] += 1;
    }

    if (countedAsAction) {
      actionsByQuarter[qIdx] += 1;
    }
  }

  // Compute Penalty Corner conversions without double counting
  const matchedGoalTimestamps: number[] = [];
  let pcGoals = 0;

  for (const goalEv of goalEvents) {
    const nearPc = pcEvents.some(
      (pc) =>
        goalEv.timeSeconds >= pc.timeSeconds - 2 &&
        goalEv.timeSeconds <= pc.timeSeconds + 20
    );
    if (isGoalFromPcDescriptor(goalEv) || nearPc) {
      pcGoals += 1;
      matchedGoalTimestamps.push(goalEv.timeSeconds);
    }
  }

  for (const pcEv of pcEvents) {
    if (isPcConvertedDescriptor(pcEv)) {
      const alreadyMatched = matchedGoalTimestamps.some(
        (t) => Math.abs(t - pcEv.timeSeconds) <= 20
      );
      if (!alreadyMatched) {
        pcGoals += 1;
      }
    }
  }

  const penaltyCornerGoals = Math.min(pcGoals, penaltyCorners);
  const penaltyCornerEffectiveness =
    penaltyCorners > 0
      ? Math.round((penaltyCornerGoals / penaltyCorners) * 100)
      : 0;
  const shotPerEntryRate =
    circleEntries > 0 ? Math.round((shots / circleEntries) * 100) : 0;

  goalMinutes.sort((a, b) => a - b);

  return {
    goals,
    goalsByQuarter,
    goalMinutes,
    penaltyCorners,
    penaltyCornerGoals,
    penaltyCornerEffectiveness,
    circleEntries,
    shots,
    shotPerEntryRate,
    cards,
    cardBreakdown,
    entriesByQuarter,
    actionsByQuarter,
    shotsByQuarter,
    pcByQuarter,
  };
}

export function computeMatchStats(
  events: RawEvent[],
  mapping: TagMapping,
  teamAssignment: TeamAssignment
): MatchStats {
  const mappingSets: Record<MetricKey, Set<string>> = {
    goal: new Set(mapping.goal),
    penaltyCorner: new Set(mapping.penaltyCorner),
    circleEntry: new Set(mapping.circleEntry),
    shot: new Set(mapping.shot),
    card: new Set(mapping.card),
  };

  const teamAEvents = events.filter((ev) => ev.team === teamAssignment.teamA);
  const teamBEvents = events.filter((ev) => ev.team === teamAssignment.teamB);

  const teamA = buildTeamMetrics(teamAEvents, mappingSets);
  const teamB = buildTeamMetrics(teamBEvents, mappingSets);

  let peakQuarter: Quarter = 1;
  let maxCombined = -1;
  const quarterLeader: Array<'A' | 'B' | 'TIE'> = [];

  for (let i = 0; i < 4; i++) {
    const combined = teamA.actionsByQuarter[i] + teamB.actionsByQuarter[i];
    if (combined > maxCombined) {
      maxCombined = combined;
      peakQuarter = (i + 1) as Quarter;
    }

    if (teamA.entriesByQuarter[i] > teamB.entriesByQuarter[i]) {
      quarterLeader.push('A');
    } else if (teamB.entriesByQuarter[i] > teamA.entriesByQuarter[i]) {
      quarterLeader.push('B');
    } else {
      quarterLeader.push('TIE');
    }
  }

  return {
    teamA,
    teamB,
    totalEvents: events.length,
    peakQuarter,
    quarterLeader,
  };
}

export function formatSecondsToClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
