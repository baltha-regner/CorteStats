import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CardBreakdown,
  ColumnMapping,
  HeatmapPoint,
  HeatmapPointCategory,
  MatchStats,
  MetricKey,
  ParsedDataset,
  Quarter,
  RawEvent,
  TacticalBreakdown,
  TacticalCountItem,
  TagMapping,
  TeamAssignment,
  TeamMetrics,
} from '../types';
import { normalizeCoordinatesToPoints } from './heatmap';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function parseTimeToSeconds(
  value: string | number | undefined,
  options?: { assumeMinutes?: boolean }
): number {
  if (value === undefined || value === null) return 0;
  const assumeMinutes = Boolean(options?.assumeMinutes);

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return 0;
    if (!assumeMinutes && value > 0 && value < 1) {
      const asSeconds = value * 86400;
      if (asSeconds <= 7200) return asSeconds;
    }
    if (assumeMinutes && value <= 120) return value * 60;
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
        // Spanish Excel often converts "24:30" (MM:SS) into "24:30:00" (HH:MM:00)
        if (parts[0] >= 2 && parts[0] <= 75 && parts[2] === 0) {
          return parts[0] * 60 + parts[1];
        }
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

  // Excel fractional day time (e.g. 0.020833 -> 30:00)
  if (!assumeMinutes && numeric > 0 && numeric < 1) {
    const asSeconds = numeric * 86400;
    if (asSeconds <= 7200) return asSeconds;
  }

  if (assumeMinutes && numeric <= 120) {
    return numeric * 60;
  }

  // Milliseconds normalization (e.g. LongoMatch millisecond exports > 10000)
  return numeric > 10000 ? numeric / 1000 : numeric;
}

function extractQuarterFromText(
  text: string | undefined,
  allowLooseSingleDigit: boolean
): Quarter | null {
  if (!text) return null;
  const norm = normalizeText(text);
  if (!norm) return null;

  if (allowLooseSingleDigit) {
    if (norm === '1' || norm === 'i') return 1;
    if (norm === '2' || norm === 'ii') return 2;
    if (norm === '3' || norm === 'iii') return 3;
    if (norm === '4' || norm === 'iv') return 4;
  }

  // Compact tokens: q1..q4, 1q..4q, c1..c4, 1c..4c, p1..p4, 1p..4p, t1..t4, 1t..4t
  const compactMatch = norm.match(
    /\b(?:([qcpt])\s*([1-4])|([1-4])\s*([qcpt]))\b/
  );
  if (compactMatch) {
    const num = compactMatch[2] ?? compactMatch[3];
    return Number(num) as Quarter;
  }

  // Explicit labeled phrases: cuarto 2, quarter 3, periodo 4, period 1
  const phraseMatch = norm.match(
    /\b(?:cuarto|quarter|periodo|period|parte)\s*([1-4])\b/
  );
  if (phraseMatch) {
    return Number(phraseMatch[1]) as Quarter;
  }

  // Ordinals: 1er/1ro/primer/1st/1°, 2do/segun/2nd/2°, 3er/3ro/tercer/3rd/3°, 4to/4th/4°
  if (
    /\b(?:1er|1ro|primer(?:o)?|1st)\b/.test(norm) ||
    /(?:^|\s)1\s*[°º]/.test(norm)
  ) {
    return 1;
  }
  if (
    /\b(?:2do|segun(?:do)?|2nd)\b/.test(norm) ||
    /(?:^|\s)2\s*[°º]/.test(norm)
  ) {
    return 2;
  }
  if (
    /\b(?:3er|3ro|tercer(?:o)?|3rd)\b/.test(norm) ||
    /(?:^|\s)3\s*[°º]/.test(norm)
  ) {
    return 3;
  }
  if (
    /\b(?:4to|4th)\b/.test(norm) ||
    /(?:^|\s)4\s*[°º]/.test(norm) ||
    (allowLooseSingleDigit && norm.includes('cuart') && norm !== 'cuarto')
  ) {
    return 4;
  }

  if (allowLooseSingleDigit) {
    const digit = norm.match(/\b([1-4])\b/);
    if (digit) return Number(digit[1]) as Quarter;
  }

  return null;
}

export function inferQuarter(
  rawQuarter: string | undefined,
  timeSeconds: number,
  fallbackTexts?: string[]
): Quarter {
  const fromCol = extractQuarterFromText(rawQuarter, true);
  if (fromCol) return fromCol;

  if (fallbackTexts && fallbackTexts.length > 0) {
    for (const txt of fallbackTexts) {
      const fromText = extractQuarterFromText(txt, false);
      if (fromText) return fromText;
    }
  }

  if (timeSeconds < 900) return 1;
  if (timeSeconds < 1800) return 2;
  if (timeSeconds < 2700) return 3;
  return 4;
}

function findColumnKey(
  headers: string[],
  candidates: string[],
  exclude: Set<string> = new Set()
): string | undefined {
  const normalizedHeaders = headers
    .filter((h) => !exclude.has(h))
    .map((h) => ({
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

export function autoDetectColumns(headers: string[]): ColumnMapping {
  const used = new Set<string>();

  const execution =
    findColumnKey(
      headers,
      [
        'forma de ejecucion',
        'tipo de ejecucion',
        'ejecucion',
        'execution',
        'jugada',
        'variante',
        'tecnica',
        'metodo',
        'definicion',
      ],
      used
    ) ?? '';
  if (execution) used.add(execution);

  const outcome =
    findColumnKey(
      headers,
      [
        'resultado',
        'result',
        'outcome',
        'desenlace',
        'finalizacion',
        'consecuencia',
      ],
      used
    ) ?? '';
  if (outcome) used.add(outcome);

  const blockType =
    findColumnKey(
      headers,
      [
        'tipo de bloqueo',
        'tipo bloqueo',
        'bloqueo',
        'block type',
        'block',
        'defensa',
        'primer salidor',
        'salidor',
        'corredor',
      ],
      used
    ) ?? '';
  if (blockType) used.add(blockType);

  const category =
    findColumnKey(
      headers,
      [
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
      ],
      used
    ) ??
    headers.find((h) => !used.has(h)) ??
    headers[0] ??
    '';
  if (category) used.add(category);

  const team =
    findColumnKey(
      headers,
      ['team', 'equipo', 'side', 'club', 'competitor', 'local/visitante'],
      used
    ) ?? '';
  if (team) used.add(team);

  const time =
    findColumnKey(
      headers,
      [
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
        'mins',
        'min',
        'reloj',
        'clock',
        'segundo',
      ],
      used
    ) ?? '';
  if (time) used.add(time);

  const quarter =
    findColumnKey(
      headers,
      ['quarter', 'cuarto', 'period', 'periodo', 'parte'],
      used
    ) ??
    headers
      .filter((h) => !used.has(h))
      .find((h) => {
        const norm = normalizeText(h);
        return norm === 'q' || norm === 'q1-q4' || norm === 'c';
      }) ??
    '';
  if (quarter) used.add(quarter);

  const posX =
    findColumnKey(
      headers,
      ['pos x', 'posx', 'coord x', 'coordx', 'position x', 'eje x', 'x_pos', 'pos_x'],
      used
    ) ??
    headers
      .filter((h) => !used.has(h))
      .find((h) => normalizeText(h) === 'x') ??
    '';
  if (posX) used.add(posX);

  const posY =
    findColumnKey(
      headers,
      ['pos y', 'posy', 'coord y', 'coordy', 'position y', 'eje y', 'y_pos', 'pos_y'],
      used
    ) ??
    headers
      .filter((h) => !used.has(h))
      .find((h) => normalizeText(h) === 'y') ??
    '';

  return {
    category,
    team,
    time,
    quarter,
    execution,
    outcome,
    blockType,
    posX,
    posY,
  };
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
  format: 'csv' | 'xml' | 'xlsx' | 'sample',
  events: RawEvent[],
  extra?: Partial<ParsedDataset>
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
    ...extra,
  };
}

function buildDatasetFromRows(
  rows: Record<string, string>[],
  headers: string[],
  meta: {
    fileName: string;
    format: 'csv' | 'xlsx' | 'sample';
    sheetNames?: string[];
    activeSheet?: string;
    workbookData?: ArrayBuffer;
  },
  overrideColumns?: Partial<ColumnMapping>
): ParsedDataset {
  const detected = autoDetectColumns(headers);
  const columnMapping: ColumnMapping = {
    category: overrideColumns?.category ?? detected.category,
    team: overrideColumns?.team ?? detected.team,
    time: overrideColumns?.time ?? detected.time,
    quarter: overrideColumns?.quarter ?? detected.quarter,
    execution: overrideColumns?.execution ?? detected.execution,
    outcome: overrideColumns?.outcome ?? detected.outcome,
    blockType: overrideColumns?.blockType ?? detected.blockType,
    posX: overrideColumns?.posX ?? detected.posX,
    posY: overrideColumns?.posY ?? detected.posY,
  };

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
      'ejecucion',
      'bloqueo',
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

  const resolvedCategoryCol = columnMapping.category || headers[0];
  const events: RawEvent[] = [];

  // Detect whether the time column stores match minutes (1..60) instead of seconds
  let assumeMinutes = false;
  if (columnMapping.time) {
    const timeHeaderNorm = normalizeText(columnMapping.time);
    const headerSaysMin =
      timeHeaderNorm.includes('min') &&
      !timeHeaderNorm.includes('seg') &&
      !timeHeaderNorm.includes('sec');
    if (headerSaysMin) {
      assumeMinutes = true;
    } else {
      let hasColon = false;
      let sawNumeric = false;
      let sawAtLeastTwo = false;
      let allInMinuteRange = true;
      for (const row of rows) {
        const v = (row[columnMapping.time] ?? '').trim();
        if (!v) continue;
        if (v.includes(':')) {
          hasColon = true;
          break;
        }
        const n = Number(v.replace(',', '.'));
        if (!Number.isFinite(n) || n <= 0) continue;
        sawNumeric = true;
        if (n >= 2) sawAtLeastTwo = true;
        if (n > 90) {
          allInMinuteRange = false;
          break;
        }
      }
      if (!hasColon && sawNumeric && sawAtLeastTwo && allInMinuteRange) {
        assumeMinutes = true;
      }
    }
  }

  rows.forEach((row, index) => {
    const rawCategory = (row[resolvedCategoryCol] ?? '').trim();
    const execution = columnMapping.execution
      ? (row[columnMapping.execution] ?? '').trim()
      : '';
    const outcome = columnMapping.outcome
      ? (row[columnMapping.outcome] ?? '').trim()
      : '';
    const blockType = columnMapping.blockType
      ? (row[columnMapping.blockType] ?? '').trim()
      : '';

    // Allow rows that may leave category blank when execution/outcome is populated
    if (!rawCategory && !execution && !outcome && !blockType) return;

    let category = rawCategory || 'Córner Corto';
    let team = columnMapping.team ? (row[columnMapping.team] ?? '').trim() : '';

    if (!team) {
      const split = extractTeamFromCategory(category);
      if (split) {
        team = split.team;
        category = split.category;
      } else {
        team = 'Equipo A';
      }
    }

    const descriptors: string[] = [];
    if (execution) descriptors.push(execution);
    if (outcome) descriptors.push(outcome);
    if (blockType) descriptors.push(blockType);
    for (const col of descriptorCols) {
      if (
        col === resolvedCategoryCol ||
        col === columnMapping.team ||
        col === columnMapping.execution ||
        col === columnMapping.outcome ||
        col === columnMapping.blockType
      ) {
        continue;
      }
      descriptors.push(...splitDescriptors(row[col]));
    }

    const timeSeconds = columnMapping.time
      ? parseTimeToSeconds(row[columnMapping.time], { assumeMinutes })
      : index * 30;
    const rawQuarter = columnMapping.quarter
      ? row[columnMapping.quarter]
      : undefined;
    const quarter = inferQuarter(rawQuarter, timeSeconds, [
      ...descriptors,
      category,
    ]);

    const parseCoord = (raw: string | undefined): number | undefined => {
      if (!raw) return undefined;
      const n = Number(raw.trim().replace(',', '.'));
      return Number.isFinite(n) ? n : undefined;
    };
    const coordX = columnMapping.posX ? parseCoord(row[columnMapping.posX]) : undefined;
    const coordY = columnMapping.posY ? parseCoord(row[columnMapping.posY]) : undefined;

    events.push({
      id: `${meta.format}-${index + 1}`,
      category,
      team,
      timeSeconds,
      quarter,
      descriptors,
      execution: execution || undefined,
      outcome: outcome || undefined,
      blockType: blockType || undefined,
      x: coordX !== undefined && coordY !== undefined ? coordX : undefined,
      y: coordX !== undefined && coordY !== undefined ? coordY : undefined,
    });
  });

  if (events.length === 0) {
    throw new Error(
      'No se encontraron eventos válidos en la planilla. Verificá las columnas seleccionadas.'
    );
  }

  return finalizeDataset(meta.fileName, meta.format, events, {
    columns: headers,
    sheetNames: meta.sheetNames,
    activeSheet: meta.activeSheet,
    rawRows: rows,
    columnMapping,
    workbookData: meta.workbookData,
  });
}

export function parseCsvContent(
  csvText: string,
  fileName: string,
  format: 'csv' | 'sample' = 'csv',
  overrideColumns?: Partial<ColumnMapping>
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
    throw new Error(
      'El archivo CSV está vacío o no contiene encabezados válidos.'
    );
  }

  return buildDatasetFromRows(
    parsed.data,
    headers,
    { fileName, format },
    overrideColumns
  );
}

function sheetToCleanRows(sheet: XLSX.WorkSheet): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const headerSet = new Set<string>();
  const rows: Record<string, string>[] = [];

  for (const rawRow of rawObjects) {
    const cleanRow: Record<string, string> = {};
    let hasValue = false;

    for (const [k, v] of Object.entries(rawRow)) {
      const key = k.trim();
      if (!key || key.startsWith('__EMPTY')) {
        // Still capture non-empty values from unnamed columns using fallback name
        const val = String(v ?? '').trim();
        if (!val) continue;
        headerSet.add(key);
        cleanRow[key] = val;
        hasValue = true;
        continue;
      }
      const val = String(v ?? '').trim();
      headerSet.add(key);
      cleanRow[key] = val;
      if (val) hasValue = true;
    }

    if (hasValue) rows.push(cleanRow);
  }

  return {
    headers: Array.from(headerSet),
    rows,
  };
}

export function parseExcelArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  sheetName?: string,
  overrideColumns?: Partial<ColumnMapping>
): ParsedDataset {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetNames = workbook.SheetNames;

  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('El archivo Excel no contiene hojas.');
  }

  let activeSheet =
    sheetName && sheetNames.includes(sheetName) ? sheetName : '';
  let extracted: { headers: string[]; rows: Record<string, string>[] } = {
    headers: [],
    rows: [],
  };

  if (activeSheet) {
    extracted = sheetToCleanRows(workbook.Sheets[activeSheet]);
  } else {
    for (const name of sheetNames) {
      const candidate = sheetToCleanRows(workbook.Sheets[name]);
      if (candidate.rows.length > 0 && candidate.headers.length > 0) {
        activeSheet = name;
        extracted = candidate;
        break;
      }
    }
  }

  if (!activeSheet || extracted.rows.length === 0) {
    throw new Error(
      'No se encontraron filas con datos en el archivo Excel (.xlsx/.xls).'
    );
  }

  return buildDatasetFromRows(
    extracted.rows,
    extracted.headers,
    {
      fileName,
      format: 'xlsx',
      sheetNames,
      activeSheet,
      workbookData: buffer.slice(0),
    },
    overrideColumns
  );
}

export function reparseTabularDataset(
  dataset: ParsedDataset,
  overrideColumns: ColumnMapping
): ParsedDataset {
  if (!dataset.rawRows || !dataset.columns) return dataset;
  const format =
    dataset.format === 'xml' ? 'csv' : (dataset.format as 'csv' | 'xlsx' | 'sample');
  return buildDatasetFromRows(
    dataset.rawRows,
    dataset.columns,
    {
      fileName: dataset.fileName,
      format,
      sheetNames: dataset.sheetNames,
      activeSheet: dataset.activeSheet,
      workbookData: dataset.workbookData,
    },
    overrideColumns
  );
}

export function exportSampleXlsx(csvText: string, fileName = 'cortestats-ejemplo.xlsx') {
  const parsed = Papa.parse<Record<string, string>>(csvText.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const ws = XLSX.utils.json_to_sheet(parsed.data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Partido');
  XLSX.writeFile(wb, fileName);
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
  const doc = parser.parseFromString(
    xmlText.replace(/^\uFEFF/, ''),
    'application/xml'
  );

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error(
      'El archivo XML no tiene un formato válido. Verificá que no esté truncado o corrupto.'
    );
  }

  const instances = Array.from(doc.getElementsByTagName('instance'));
  const events: RawEvent[] = [];

  if (instances.length > 0) {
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
      let execution = '';
      let outcome = '';
      let blockType = '';
      const descriptors: string[] = [];

      const labels = Array.from(inst.getElementsByTagName('label'));
      for (const label of labels) {
        const group = normalizeText(
          getChildText(label, ['group', 'grupo', 'key'])
        );
        const text = getChildText(label, ['text', 'value', 'valor']);
        if (!text) continue;

        if (
          !team &&
          ['team', 'equipo', 'side', 'club'].some((k) => group.includes(k))
        ) {
          team = text;
        } else if (
          !rawQuarter &&
          ['quarter', 'cuarto', 'period', 'periodo', 'tiempo'].some((k) =>
            group.includes(k)
          )
        ) {
          rawQuarter = text;
        } else if (
          !execution &&
          ['ejecucion', 'execution', 'variante', 'tecnica'].some((k) =>
            group.includes(k)
          )
        ) {
          execution = text;
          descriptors.push(text);
        } else if (
          !outcome &&
          ['resultado', 'outcome', 'result', 'desenlace'].some((k) =>
            group.includes(k)
          )
        ) {
          outcome = text;
          descriptors.push(text);
        } else if (
          !blockType &&
          ['bloqueo', 'block', 'salidor', 'defensa'].some((k) =>
            group.includes(k)
          )
        ) {
          blockType = text;
          descriptors.push(text);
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

      const quarter = inferQuarter(rawQuarter || undefined, timeSeconds, [
        ...descriptors,
        category,
      ]);

      const parseXmlCoord = (val: string): number | undefined => {
        if (!val) return undefined;
        const n = Number(val.trim().replace(',', '.'));
        return Number.isFinite(n) ? n : undefined;
      };
      let coordX: number | undefined;
      let coordY: number | undefined;
      const posEl = inst.querySelector('pos, position, point, coord');
      if (posEl) {
        coordX = parseXmlCoord(getChildText(posEl, ['x']) || getAttrValue(posEl, ['x']));
        coordY = parseXmlCoord(getChildText(posEl, ['y']) || getAttrValue(posEl, ['y']));
      }
      if (coordX === undefined || coordY === undefined) {
        coordX = parseXmlCoord(getChildText(inst, ['x', 'posx']) || getAttrValue(inst, ['x', 'posx']));
        coordY = parseXmlCoord(getChildText(inst, ['y', 'posy']) || getAttrValue(inst, ['y', 'posy']));
      }

      events.push({
        id: `xml-${index + 1}`,
        category,
        team,
        timeSeconds,
        quarter,
        descriptors,
        execution: execution || undefined,
        outcome: outcome || undefined,
        blockType: blockType || undefined,
        x: coordX !== undefined && coordY !== undefined ? coordX : undefined,
        y: coordX !== undefined && coordY !== undefined ? coordY : undefined,
      });
    });
  } else {
    const genericNodes = Array.from(
      doc.querySelectorAll('event, action, accion, row')
    );
    genericNodes.forEach((node, index) => {
      const rawCategory =
        getAttrValue(node, [
          'category',
          'event',
          'evento',
          'code',
          'tag',
          'name',
          'type',
        ]) ||
        getChildText(node, [
          'category',
          'categoria',
          'event',
          'evento',
          'code',
          'tag',
          'name',
          'type',
        ]);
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
        getAttrValue(node, [
          'start',
          'time',
          'timestamp',
          'tiempo',
          'minute',
          'minuto',
        ]) ||
        getChildText(node, [
          'start',
          'time',
          'timestamp',
          'tiempo',
          'minute',
          'minuto',
        ]);
      const timeSeconds = parseTimeToSeconds(timeRaw);

      const rawQuarter =
        getAttrValue(node, ['quarter', 'cuarto', 'period', 'periodo', 'q']) ||
        getChildText(node, ['quarter', 'cuarto', 'period', 'periodo', 'q']);
      const descRaw =
        getAttrValue(node, [
          'descriptors',
          'tags',
          'outcome',
          'detail',
          'detalle',
          'notes',
        ]) ||
        getChildText(node, [
          'descriptors',
          'tags',
          'outcome',
          'detail',
          'detalle',
          'notes',
        ]);
      const descriptors = splitDescriptors(descRaw);
      const quarter = inferQuarter(rawQuarter || undefined, timeSeconds, [
        ...descriptors,
        category,
      ]);

      events.push({
        id: `xml-${index + 1}`,
        category,
        team,
        timeSeconds,
        quarter,
        descriptors,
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
  recovery: [
    /recuperac/,
    /\brecup\b/,
    /\brecover(y|ies)\b/,
    /\brobo(s)?\b/,
    /intercepc/,
    /\bquite(s)?\b/,
    /\bsteal(s)?\b/,
    /\bregain(s)?\b/,
  ],
  turnover: [
    /\bperdida(s)?\b/,
    /\bperd\b/,
    /\bturnover(s)?\b/,
    /\bloss(es)?\b/,
    /\blost\b/,
    /\bregalo(s)?\b/,
  ],
};

export function autoDetectMapping(uniqueCategories: string[]): TagMapping {
  const mapping: TagMapping = {
    goal: [],
    penaltyCorner: [],
    circleEntry: [],
    shot: [],
    card: [],
    recovery: [],
    turnover: [],
  };

  for (const rawCat of uniqueCategories) {
    const norm = normalizeText(rawCat);

    if (MATCH_PATTERNS.recovery.some((re) => re.test(norm))) {
      mapping.recovery.push(rawCat);
      continue;
    }

    if (MATCH_PATTERNS.turnover.some((re) => re.test(norm))) {
      mapping.turnover.push(rawCat);
      continue;
    }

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

function isGoalOutcomeText(text: string | undefined): boolean {
  if (!text) return false;
  const norm = normalizeText(text);
  return (
    /\bgol\b/.test(norm) ||
    /\bgoal\b/.test(norm) ||
    norm.includes('convertido') ||
    norm.includes('scored')
  );
}

function isRecoveryOutcomeText(text: string | undefined): boolean {
  if (!text) return false;
  const norm = normalizeText(text);
  return MATCH_PATTERNS.recovery.some((re) => re.test(norm));
}

function isTurnoverOutcomeText(text: string | undefined): boolean {
  if (!text) return false;
  const norm = normalizeText(text);
  return MATCH_PATTERNS.turnover.some((re) => re.test(norm));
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

function detectCardColor(ev: RawEvent): keyof CardBreakdown | null {
  const combined = normalizeText([ev.category, ...ev.descriptors].join(' '));
  if (combined.includes('roja') || /\bred\b/.test(combined)) return 'red';
  if (combined.includes('amarilla') || /\byellow\b/.test(combined))
    return 'yellow';
  if (combined.includes('verde') || /\bgreen\b/.test(combined)) return 'green';
  return null;
}

function buildTacticalCountItems(
  entries: Array<{ label: string; isGoal: boolean }>
): TacticalCountItem[] {
  if (entries.length === 0) return [];
  const map = new Map<string, { label: string; count: number; goals: number }>();

  for (const entry of entries) {
    const clean = entry.label.trim();
    if (!clean) continue;
    const key = normalizeText(clean);
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      if (entry.isGoal) existing.goals += 1;
    } else {
      map.set(key, {
        label: clean,
        count: 1,
        goals: entry.isGoal ? 1 : 0,
      });
    }
  }

  const total = entries.length;
  return Array.from(map.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'))
    .map((item) => ({
      label: item.label,
      count: item.count,
      pct: Math.round((item.count / total) * 100),
      goals: item.goals,
    }));
}

function computeTacticalBreakdown(
  events: RawEvent[],
  mappingSets: Record<MetricKey, Set<string>>
): TacticalBreakdown {
  const execEntries: Array<{ label: string; isGoal: boolean }> = [];
  const outcomeEntries: Array<{ label: string; isGoal: boolean }> = [];
  const blockEntries: Array<{ label: string; isGoal: boolean }> = [];

  for (const ev of events) {
    const isGoal =
      mappingSets.goal.has(ev.category) || isGoalOutcomeText(ev.outcome);
    if (ev.execution) {
      execEntries.push({ label: ev.execution, isGoal });
    }
    if (ev.outcome) {
      outcomeEntries.push({ label: ev.outcome, isGoal });
    }
    if (ev.blockType) {
      blockEntries.push({ label: ev.blockType, isGoal });
    }
  }

  return {
    executions: buildTacticalCountItems(execEntries),
    outcomes: buildTacticalCountItems(outcomeEntries),
    blockTypes: buildTacticalCountItems(blockEntries),
    totalWithExecution: execEntries.length,
    totalWithOutcome: outcomeEntries.length,
    totalWithBlockType: blockEntries.length,
  };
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
  const recoveriesByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const turnoversByQuarter: [number, number, number, number] = [0, 0, 0, 0];
  const goalMinutes: number[] = [];
  const cardBreakdown: CardBreakdown = { green: 0, yellow: 0, red: 0 };

  const goalEvents: RawEvent[] = [];
  const pcEvents: RawEvent[] = [];

  let goals = 0;
  let penaltyCorners = 0;
  let circleEntries = 0;
  let shots = 0;
  let cards = 0;
  let recoveries = 0;
  let turnovers = 0;

  const useOutcomeRecoveryFallback = mappingSets.recovery.size === 0;
  const useOutcomeTurnoverFallback = mappingSets.turnover.size === 0;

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

    if (
      mappingSets.recovery.has(ev.category) ||
      (useOutcomeRecoveryFallback && isRecoveryOutcomeText(ev.outcome))
    ) {
      recoveries += 1;
      recoveriesByQuarter[qIdx] += 1;
    }

    if (
      mappingSets.turnover.has(ev.category) ||
      (useOutcomeTurnoverFallback && isTurnoverOutcomeText(ev.outcome))
    ) {
      turnovers += 1;
      turnoversByQuarter[qIdx] += 1;
    }

    if (countedAsAction) {
      actionsByQuarter[qIdx] += 1;
    }
  }

  // Track explicit goals already matched to PC events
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

  // Smart goal detection from Outcome column (for Excel sheets without separate "Gol" rows)
  for (const ev of teamEvents) {
    if (mappingSets.goal.has(ev.category)) continue;
    const outcomeIsGoal = isGoalOutcomeText(ev.outcome);
    const pcDescIsGoal =
      mappingSets.penaltyCorner.has(ev.category) &&
      ev.descriptors.some((d) => isGoalOutcomeText(d));

    if (!outcomeIsGoal && !pcDescIsGoal) continue;

    const alreadyHasExplicitGoalNear = goalEvents.some(
      (g) => Math.abs(g.timeSeconds - ev.timeSeconds) <= 20
    );
    const alreadyCountedByPc = matchedGoalTimestamps.some(
      (t) => Math.abs(t - ev.timeSeconds) <= 20
    );

    if (alreadyHasExplicitGoalNear || alreadyCountedByPc) continue;

    const qIdx = (ev.quarter - 1) as 0 | 1 | 2 | 3;
    if (outcomeIsGoal) {
      goals += 1;
      goalsByQuarter[qIdx] += 1;
      goalMinutes.push(Math.max(1, Math.min(60, Math.ceil(ev.timeSeconds / 60))));
      goalEvents.push(ev);
    }

    if (
      mappingSets.penaltyCorner.has(ev.category) ||
      isGoalFromPcDescriptor(ev)
    ) {
      pcGoals += 1;
      matchedGoalTimestamps.push(ev.timeSeconds);
    }
  }

  const penaltyCornerGoals = Math.min(pcGoals, penaltyCorners);
  const penaltyCornerEffectiveness =
    penaltyCorners > 0
      ? Math.round((penaltyCornerGoals / penaltyCorners) * 100)
      : 0;
  const shotPerEntryRate =
    circleEntries > 0 ? Math.round((shots / circleEntries) * 100) : 0;
  const possessionBalance = recoveries - turnovers;
  const recoveryTotal = recoveries + turnovers;
  const recoveryRate =
    recoveryTotal > 0 ? Math.round((recoveries / recoveryTotal) * 100) : 0;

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
    recoveries,
    turnovers,
    possessionBalance,
    recoveryRate,
    recoveriesByQuarter,
    turnoversByQuarter,
    tacticalBreakdown: computeTacticalBreakdown(teamEvents, mappingSets),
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
    recovery: new Set(mapping.recovery),
    turnover: new Set(mapping.turnover),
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
    tacticalBreakdown: computeTacticalBreakdown(events, mappingSets),
  };
}

export function formatSecondsToClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function extractHeatmapPointsFromEvents(
  events: RawEvent[],
  mapping: TagMapping,
  teamAssignment: TeamAssignment
): HeatmapPoint[] {
  const withCoords = events.filter(
    (ev) =>
      typeof ev.x === 'number' &&
      Number.isFinite(ev.x) &&
      typeof ev.y === 'number' &&
      Number.isFinite(ev.y)
  );
  if (withCoords.length === 0) return [];

  const goalSet = new Set(mapping.goal);
  const shotSet = new Set(mapping.shot);
  const entrySet = new Set(mapping.circleEntry);
  const recSet = new Set(mapping.recovery);
  const turnSet = new Set(mapping.turnover);

  const classifyCategory = (ev: RawEvent): HeatmapPointCategory => {
    if (goalSet.has(ev.category) || isGoalOutcomeText(ev.outcome)) return 'goal';
    if (shotSet.has(ev.category)) return 'shot';
    if (entrySet.has(ev.category)) return 'entry';
    if (recSet.has(ev.category) || isRecoveryOutcomeText(ev.outcome)) return 'recovery';
    if (turnSet.has(ev.category) || isTurnoverOutcomeText(ev.outcome)) return 'turnover';
    return 'general';
  };

  return normalizeCoordinatesToPoints(
    withCoords.map((ev) => ({
      x: ev.x as number,
      y: ev.y as number,
      team: ev.team === teamAssignment.teamB ? 'rival' : 'cat',
      category: classifyCategory(ev),
    }))
  );
}
