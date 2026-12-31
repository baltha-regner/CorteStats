import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type {
  MatchMetadata,
  MatchStats,
  ParsedDataset,
  Quarter,
  RawEvent,
  SavedMatchRecord,
  TagMapping,
  TeamAssignment,
  TeamMetrics,
  VideoCatMatch,
  VideoCatTeam,
  VideoCatTeamMatchStats,
  VideoCatVenueType,
} from '../types';
import { sanitizeHeatmap } from '../utils/heatmap';

const MATCHES_COLLECTION = 'matches';
const TEAMS_COLLECTION = 'teams';
const ADMINS_COLLECTION = 'admins';

export const VIDEOCAT_SYNC_BUILD = 'v1.2.2';

export const DEFAULT_VIDEOCAT_TEAMS: VideoCatTeam[] = [
  {
    id: 'primera-damas-blanca',
    code: 'CAT-01',
    name: 'Primera Damas Blanca',
    shortName: '1ª Damas Blanca',
    division: 'Plantel Superior · Damas A',
    branch: 'Damas',
    coach: 'Cuerpo Técnico Damas Blanca',
    tournamentDefault: 'Torneo Oficial Damas A',
    order: 0,
  },
  {
    id: 'primera-damas-roja',
    code: 'CAT-02',
    name: 'Primera Damas Roja',
    shortName: '1ª Damas Roja',
    division: 'Plantel Superior · Damas B1',
    branch: 'Damas',
    coach: 'Cuerpo Técnico Damas Roja',
    tournamentDefault: 'Torneo Oficial Damas B1',
    order: 1,
  },
  {
    id: 'primera-caballeros',
    code: 'CAT-03',
    name: 'Primera Caballeros',
    shortName: '1ª Caballeros',
    division: 'Plantel Superior · Caballeros',
    branch: 'Caballeros',
    coach: 'Cuerpo Técnico Caballeros',
    tournamentDefault: 'Torneo Oficial Caballeros',
    order: 2,
  },
  {
    id: 'sub-16',
    code: 'CAT-16',
    name: 'Sub-16',
    shortName: 'Sub-16',
    division: 'Categoría Formativa · 6ª División',
    branch: 'Formativas',
    coach: 'Staff Juveniles',
    tournamentDefault: 'Torneo Oficial Juveniles',
    order: 3,
  },
  {
    id: 'sub-14',
    code: 'CAT-14',
    name: 'Sub-14',
    shortName: 'Sub-14',
    division: 'Categoría Formativa · 7ª División',
    branch: 'Formativas',
    coach: 'Staff Juveniles',
    tournamentDefault: 'Torneo Oficial Juveniles',
    order: 4,
  },
  {
    id: 'sub-12',
    code: 'CAT-12',
    name: 'Sub-12',
    shortName: 'Sub-12',
    division: 'Categoría Formativa · 8ª División',
    branch: 'Formativas',
    coach: 'Staff Infantiles',
    tournamentDefault: 'Encuentros Oficiales FACHSC',
    order: 5,
  },
];

export interface VideoCatAuthState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
}

function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase todavía no está configurado en CorteStats (revisá .env.local).'
    );
  }
  return db;
}

function translateAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Correo o contraseña incorrectos.';
    case 'auth/invalid-email':
      return 'Ingresá un correo electrónico válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Esperá unos minutos.';
    case 'auth/network-request-failed':
      return 'Sin conexión a internet. Verificá tu red.';
    case 'auth/user-disabled':
      return 'Esta cuenta fue deshabilitada.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'No se pudo iniciar sesión en VideoCAT.';
  }
}

export function translateFirestoreError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const rawMessage =
    err instanceof Error && err.message ? err.message : '';

  switch (code) {
    case 'permission-denied':
      return `Permiso denegado por Firestore (${code}). Verificá que tu usuario esté listado en /admins/{uid} y que los datos cumplan las reglas.`;
    case 'unauthenticated':
      return `Tu sesión expiró (${code}). Volvé a iniciar sesión con tu cuenta Admin.`;
    case 'unavailable':
      return `Firestore no está disponible o la conexión fue bloqueada (${code}). Si usás VPN o bloqueador, probá desactivarlo temporalmente.`;
    case 'deadline-exceeded':
      return `Tiempo de espera agotado al conectar con Firestore (${code}). Revisá tu conexión o VPN e intentá de nuevo.`;
    case 'failed-precondition':
      return `Condición previa no cumplida en Firestore (${code}): ${rawMessage || 'revisá el estado del documento'}.`;
    case 'invalid-argument':
      return `Uno de los campos enviados no es válido para Firestore (${code}): ${rawMessage || 'revisá los datos'}.`;
    default:
      if (rawMessage && code) return `${rawMessage} (${code})`;
      return rawMessage || 'No se pudo guardar el partido en VideoCAT.';
  }
}

function normalizeOptionalYouTubeRef(input: string | undefined): string | undefined {
  if (typeof input !== 'string') return undefined;
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 500);
  }
  if (/^[a-zA-Z0-9_-]{6,80}$/.test(trimmed)) {
    return trimmed;
  }
  if (
    /^(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)\//i.test(trimmed)
  ) {
    return `https://${trimmed}`.slice(0, 500);
  }
  throw new Error(
    'El enlace de YouTube no es válido. Usá una URL completa (https://...) o el ID del video.'
  );
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val);
      }
    }
    return out as T;
  }
  return value;
}

function clampInt(val: number, minVal: number, maxVal: number): number {
  const rounded = Math.round(Number.isFinite(val) ? val : 0);
  return Math.max(minVal, Math.min(maxVal, rounded));
}

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function slugifyId(val: string): string {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const MONTH_MAP: Record<string, string> = {
  ene: '01',
  jan: '01',
  enero: '01',
  feb: '02',
  febrero: '02',
  mar: '03',
  marzo: '03',
  abr: '04',
  apr: '04',
  abril: '04',
  may: '05',
  mayo: '05',
  jun: '06',
  junio: '06',
  jul: '07',
  julio: '07',
  ago: '08',
  aug: '08',
  agosto: '08',
  sep: '09',
  sept: '09',
  set: '09',
  septiembre: '09',
  oct: '10',
  octubre: '10',
  nov: '11',
  noviembre: '11',
  dic: '12',
  dec: '12',
  diciembre: '12',
};

const ISO_DATE_RE = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

export function parseDisplayDateToIso(input: string): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  const raw = input.trim();
  if (!raw) return todayIso;

  if (ISO_DATE_RE.test(raw)) return raw;

  // DD/MM/YYYY or DD-MM-YYYY
  const slashMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    const candidate = `${year}-${month}-${day}`;
    if (ISO_DATE_RE.test(candidate)) return candidate;
  }

  // "18 OCT 2026" or "18 de octubre 2026"
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\bde\b/g, ' ')
    .replace(/[.,]/g, ' ');
  const textMatch = normalized.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const month = MONTH_MAP[textMatch[2]];
    const year = textMatch[3];
    if (month) {
      const candidate = `${year}-${month}-${day}`;
      if (ISO_DATE_RE.test(candidate)) return candidate;
    }
  }

  return todayIso;
}

export async function checkVideoCatAdmin(uid: string): Promise<boolean> {
  if (!db || !uid) return false;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeVideoCatAuth(
  onChange: (state: VideoCatAuthState) => void
): Unsubscribe {
  if (!auth) {
    onChange({ user: null, isAdmin: false, loading: false });
    return () => {};
  }

  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      onChange({ user: null, isAdmin: false, loading: false });
      return;
    }
    onChange({ user, isAdmin: false, loading: true });
    void checkVideoCatAdmin(user.uid).then((isAdmin) => {
      onChange({ user, isAdmin, loading: false });
    });
  });
}

export async function signInVideoCat(
  email: string,
  password: string
): Promise<{ ok: true; isAdmin: boolean } | { ok: false; error: string }> {
  if (!auth) {
    return {
      ok: false,
      error: 'Firebase no está configurado en CorteStats.',
    };
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const isAdmin = await checkVideoCatAdmin(cred.user.uid);
    return { ok: true, isAdmin };
  } catch (err) {
    return { ok: false, error: translateAuthError(err) };
  }
}

export async function signOutVideoCat(): Promise<void> {
  if (!auth) return;
  await firebaseSignOut(auth);
}

export function subscribeVideoCatTeams(
  onData: (teams: VideoCatTeam[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(
    collection(firestore, TEAMS_COLLECTION),
    (snapshot) => {
      const list: VideoCatTeam[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as VideoCatTeam;
        list.push({ ...data, id: data.id || docSnap.id });
      });
      list.sort((a, b) => {
        const orderDiff = (a.order ?? 999) - (b.order ?? 999);
        if (orderDiff !== 0) return orderDiff;
        return a.name.localeCompare(b.name, 'es');
      });
      onData(list.length > 0 ? list : DEFAULT_VIDEOCAT_TEAMS);
    },
    (err) => onError(err)
  );
}

export function subscribeVideoCatMatches(
  onData: (matches: VideoCatMatch[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  return onSnapshot(
    collection(firestore, MATCHES_COLLECTION),
    (snapshot) => {
      const list: VideoCatMatch[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as VideoCatMatch;
        list.push({ ...data, id: data.id || docSnap.id });
      });
      list.sort((a, b) => {
        const dateDiff = (b.date || '').localeCompare(a.date || '');
        if (dateDiff !== 0) return dateDiff;
        return (b.id || '').localeCompare(a.id || '');
      });
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function upsertVideoCatMatch(match: VideoCatMatch): Promise<void> {
  const firestore = requireDb();
  const { id } = match;
  if (!id.trim()) {
    throw new Error('Falta el ID del partido para guardar en Firestore.');
  }
  if (!match.teamId.trim()) {
    throw new Error('Falta la categoría CAT (teamId) del partido.');
  }
  if (!ISO_DATE_RE.test(match.date)) {
    throw new Error(`Fecha inválida (${match.date}). Se esperaba formato YYYY-MM-DD.`);
  }
  if (!match.opponent.trim() || !match.tournament.trim() || !match.round.trim()) {
    throw new Error('Completá rival, torneo y ronda antes de publicar en VideoCAT.');
  }

  const payload = stripUndefined(match) as unknown as Record<string, unknown>;
  delete payload.source;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      const err = new Error(
        'No hubo respuesta de Firestore en 15 segundos. Revisá tu conexión a internet, VPN o bloqueador de anuncios.'
      ) as Error & { code?: string };
      err.code = 'deadline-exceeded';
      reject(err);
    }, 15000);
  });

  try {
    await Promise.race([
      setDoc(doc(firestore, MATCHES_COLLECTION, id), payload),
      timeoutPromise,
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

export async function deleteVideoCatMatch(matchId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, MATCHES_COLLECTION, matchId));
}

function buildTeamStatsPayload(
  team: TeamMetrics,
  options?: { includeZeroCards?: boolean }
): VideoCatTeamMatchStats {
  const totalPc = clampInt(team.penaltyCorners, 0, 99);
  const convertedPc = clampInt(team.penaltyCornerGoals, 0, totalPc);

  const out: VideoCatTeamMatchStats = {
    circleEntries: clampInt(team.circleEntries, 0, 300),
    shotsOnGoal: clampInt(team.shots, 0, 200),
    penaltyCorners: {
      converted: convertedPc,
      total: totalPc,
    },
  };

  if (team.recoveries > 0) {
    out.recoveries = clampInt(team.recoveries, 0, 500);
  }

  const hasCards =
    team.cardBreakdown.green > 0 ||
    team.cardBreakdown.yellow > 0 ||
    team.cardBreakdown.red > 0;
  if (hasCards || options?.includeZeroCards) {
    out.cards = {
      green: clampInt(team.cardBreakdown.green, 0, 20),
      yellow: clampInt(team.cardBreakdown.yellow, 0, 20),
      red: clampInt(team.cardBreakdown.red, 0, 20),
    };
  }

  return out;
}

export interface BuildVideoCatMatchInput {
  metadata: MatchMetadata;
  stats: MatchStats;
  teamId: string;
  date: string;
  tournament: string;
  round: string;
  opponent: string;
  venueType: VideoCatVenueType;
  venue?: string;
  youtubeUrl?: string;
  existingMatch?: VideoCatMatch | null;
}

export function buildVideoCatMatchPayload(
  input: BuildVideoCatMatchInput
): VideoCatMatch {
  const {
    metadata,
    stats,
    teamId,
    tournament,
    round,
    opponent,
    venueType,
    venue,
    youtubeUrl,
    existingMatch,
  } = input;

  const isoDate = parseDisplayDateToIso(input.date);
  const safeTeamId = slugifyId(teamId).slice(0, 64);
  const validTeamId =
    safeTeamId.length >= 2 && /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(safeTeamId)
      ? safeTeamId
      : 'primera-damas-blanca';

  const cleanOpponent = clampStr(opponent || metadata.teamBName, 120) || 'Rival';
  const cleanTournament =
    clampStr(tournament || metadata.tournament, 120) || 'Torneo Oficial';
  const cleanRound = clampStr(round, 120) || 'Fecha s/d';

  const opponentChanged =
    existingMatch &&
    existingMatch.opponent.trim().toLowerCase() !== cleanOpponent.toLowerCase();
  const opponentShort =
    existingMatch && existingMatch.opponentShort && !opponentChanged
      ? clampStr(existingMatch.opponentShort, 12).toUpperCase()
      : clampStr(
          cleanOpponent
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9]/g, ''),
          3
        ).toUpperCase() || 'RIV';

  const shortSuffix = Math.random().toString(36).slice(2, 6);
  const teamIdPrefix = validTeamId.slice(0, 8).replace(/-+$/, '') || 'cat';
  const id = existingMatch
    ? clampStr(existingMatch.id, 120)
    : clampStr(`cat-${teamIdPrefix}-${isoDate}-${shortSuffix}`, 120);

  const scoreA = metadata.manualScoreOverride
    ? metadata.scoreA
    : stats.teamA.goals;
  const scoreB = metadata.manualScoreOverride
    ? metadata.scoreB
    : stats.teamB.goals;

  const quarters: VideoCatMatch['quarters'] = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map(
    (qLabel, idx) => ({
      quarter: qLabel,
      cat: clampInt(stats.teamA.goalsByQuarter[idx], 0, 99),
      rival: clampInt(stats.teamB.goalsByQuarter[idx], 0, 99),
    })
  );

  // Preserve Shoot-out quarter if existing match already had one
  const existingSO = existingMatch?.quarters.find((q) => q.quarter === 'SO');
  if (existingSO) {
    quarters.push({
      quarter: 'SO',
      cat: clampInt(existingSO.cat, 0, 99),
      rival: clampInt(existingSO.rival, 0, 99),
    });
  }

  // Strictly keep only keys allowed by VideoCAT firestore.rules isValidVideo
  const preservedVideo: VideoCatMatch['video'] = {};
  if (existingMatch?.video) {
    if (
      typeof existingMatch.video.youtubeUrl === 'string' &&
      existingMatch.video.youtubeUrl.trim()
    ) {
      preservedVideo.youtubeUrl = normalizeOptionalYouTubeRef(
        existingMatch.video.youtubeUrl
      );
    }
    if (
      typeof existingMatch.video.youtubePlaylistUrl === 'string' &&
      existingMatch.video.youtubePlaylistUrl.trim()
    ) {
      preservedVideo.youtubePlaylistUrl = normalizeOptionalYouTubeRef(
        existingMatch.video.youtubePlaylistUrl
      );
    }
    if (
      typeof existingMatch.video.driveFolderUrl === 'string' &&
      existingMatch.video.driveFolderUrl.trim()
    ) {
      preservedVideo.driveFolderUrl = existingMatch.video.driveFolderUrl
        .trim()
        .slice(0, 500);
    }
    if (
      typeof existingMatch.video.label === 'string' &&
      existingMatch.video.label.trim()
    ) {
      preservedVideo.label = existingMatch.video.label.trim().slice(0, 160);
    }
  }
  if (youtubeUrl !== undefined) {
    const normalizedYt = normalizeOptionalYouTubeRef(youtubeUrl);
    if (normalizedYt) {
      preservedVideo.youtubeUrl = normalizedYt;
    } else {
      delete preservedVideo.youtubeUrl;
    }
  }
  // Ensure `video` is never an empty map `{}` (matches VideoCAT MatchEditorPage)
  if (!preservedVideo.label) {
    preservedVideo.label = 'Cargado desde CorteStats';
  }

  // NOTE: `season` is intentionally omitted for compatibility with the currently
  // deployed VideoCAT firestore.rules (VideoCAT derives season from `date`).
  const payload: VideoCatMatch = {
    id,
    teamId: validTeamId,
    date: isoDate,
    tournament: cleanTournament,
    round: cleanRound,
    opponent: cleanOpponent,
    opponentShort,
    venueType,
    score: {
      cat: clampInt(scoreA, 0, 99),
      rival: clampInt(scoreB, 0, 99),
    },
    quarters,
    stats: {
      cat: buildTeamStatsPayload(stats.teamA),
      rival: buildTeamStatsPayload(stats.teamB),
    },
    video: preservedVideo,
    clips: existingMatch?.clips ? existingMatch.clips.slice(0, 200) : [],
    analystNotes: existingMatch?.analystNotes
      ? existingMatch.analystNotes.slice(0, 30)
      : [],
    analyst:
      clampStr(existingMatch?.analyst || metadata.footerHandle || 'CorteStats', 120) ||
      'CorteStats',
    cortestatsVersion: '1.2',
  };

  if (venue && venue.trim()) {
    payload.venue = clampStr(venue, 120);
  } else if (existingMatch?.venue && existingMatch.venue.trim()) {
    payload.venue = clampStr(existingMatch.venue, 120);
  }

  const heatmap = sanitizeHeatmap(metadata.heatmap ?? existingMatch?.heatmap);
  if (heatmap) {
    payload.heatmap = heatmap;
  }

  return stripUndefined(payload);
}

const STANDARD_VIDEOCAT_MAPPING: TagMapping = {
  goal: ['Gol'],
  penaltyCorner: ['Córner Corto'],
  circleEntry: ['Ingreso al Área'],
  shot: ['Tiro al Arco'],
  card: ['Tarjeta'],
  recovery: ['Recuperación'],
  turnover: ['Pérdida'],
};

function distributeCountAcrossQuarters(
  total: number
): [number, number, number, number] {
  const safe = Math.max(0, Math.round(total));
  const base = Math.floor(safe / 4);
  let rem = safe % 4;
  const dist: [number, number, number, number] = [base, base, base, base];
  for (let i = 0; i < 4 && rem > 0; i++) {
    dist[i] += 1;
    rem -= 1;
  }
  return dist;
}

function synthesizeTeamEvents(
  teamName: string,
  prefix: string,
  goalsByQuarter: [number, number, number, number],
  teamStats: VideoCatTeamMatchStats
): RawEvent[] {
  const events: RawEvent[] = [];
  let seq = 1;
  const totalQuarterGoals =
    goalsByQuarter[0] +
    goalsByQuarter[1] +
    goalsByQuarter[2] +
    goalsByQuarter[3];
  let pcGoalsRemaining = Math.min(
    Math.max(0, teamStats.penaltyCorners.converted),
    totalQuarterGoals
  );

  // Goals at timestamps (q-1)*900 + 60 + k*30
  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const q = (qIdx + 1) as Quarter;
    const count = goalsByQuarter[qIdx];
    for (let k = 0; k < count; k++) {
      const descriptors: string[] = [];
      if (pcGoalsRemaining > 0) {
        descriptors.push('Córner Corto');
        pcGoalsRemaining -= 1;
      }
      events.push({
        id: `${prefix}-gol-${seq++}`,
        category: 'Gol',
        team: teamName,
        timeSeconds: qIdx * 900 + 60 + k * 30,
        quarter: q,
        descriptors,
      });
    }
  }

  // Penalty corners at timestamps (q-1)*900 + 500 + k*25 (no goal descriptors, separated from goals)
  const pcDist = distributeCountAcrossQuarters(teamStats.penaltyCorners.total);
  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const q = (qIdx + 1) as Quarter;
    for (let k = 0; k < pcDist[qIdx]; k++) {
      events.push({
        id: `${prefix}-pc-${seq++}`,
        category: 'Córner Corto',
        team: teamName,
        timeSeconds: qIdx * 900 + 500 + k * 25,
        quarter: q,
        descriptors: [],
      });
    }
  }

  // Circle entries
  const entryDist = distributeCountAcrossQuarters(teamStats.circleEntries);
  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const q = (qIdx + 1) as Quarter;
    for (let k = 0; k < entryDist[qIdx]; k++) {
      events.push({
        id: `${prefix}-ent-${seq++}`,
        category: 'Ingreso al Área',
        team: teamName,
        timeSeconds: qIdx * 900 + 180 + k * 12,
        quarter: q,
        descriptors: [],
      });
    }
  }

  // Shots on goal
  const shotDist = distributeCountAcrossQuarters(teamStats.shotsOnGoal);
  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const q = (qIdx + 1) as Quarter;
    for (let k = 0; k < shotDist[qIdx]; k++) {
      events.push({
        id: `${prefix}-shot-${seq++}`,
        category: 'Tiro al Arco',
        team: teamName,
        timeSeconds: qIdx * 900 + 300 + k * 15,
        quarter: q,
        descriptors: [],
      });
    }
  }

  // Recoveries
  if (teamStats.recoveries && teamStats.recoveries > 0) {
    const recDist = distributeCountAcrossQuarters(teamStats.recoveries);
    for (let qIdx = 0; qIdx < 4; qIdx++) {
      const q = (qIdx + 1) as Quarter;
      for (let k = 0; k < recDist[qIdx]; k++) {
        events.push({
          id: `${prefix}-rec-${seq++}`,
          category: 'Recuperación',
          team: teamName,
          timeSeconds: qIdx * 900 + 400 + k * 8,
          quarter: q,
          descriptors: [],
        });
      }
    }
  }

  // Cards
  if (teamStats.cards) {
    const cardEntries: Array<{ count: number; label: string }> = [
      { count: teamStats.cards.green, label: 'Verde' },
      { count: teamStats.cards.yellow, label: 'Amarilla' },
      { count: teamStats.cards.red, label: 'Roja' },
    ];
    let cardOffset = 0;
    for (const c of cardEntries) {
      for (let k = 0; k < c.count; k++) {
        const qIdx = cardOffset % 4;
        events.push({
          id: `${prefix}-card-${seq++}`,
          category: 'Tarjeta',
          team: teamName,
          timeSeconds: qIdx * 900 + 700 + cardOffset * 10,
          quarter: (qIdx + 1) as Quarter,
          descriptors: [c.label],
        });
        cardOffset += 1;
      }
    }
  }

  return events;
}

export interface RestoredCorteStatsMatch {
  dataset: ParsedDataset;
  mapping: TagMapping;
  teamAssignment: TeamAssignment;
  metadata: MatchMetadata;
  localRecordId: string | null;
  fromLocalFullCopy: boolean;
}

export function restoreCorteStatsFromVideoCat(
  match: VideoCatMatch,
  teams: VideoCatTeam[],
  localMatches: SavedMatchRecord[]
): RestoredCorteStatsMatch {
  const localLinked = localMatches.find(
    (item) => item.videoCatMatchId === match.id
  );

  if (localLinked) {
    const uniqueCategories: string[] = [];
    const catSeen = new Set<string>();
    const uniqueTeams: string[] = [];
    const teamSeen = new Set<string>();

    for (const ev of localLinked.events) {
      if (ev.category && !catSeen.has(ev.category)) {
        catSeen.add(ev.category);
        uniqueCategories.push(ev.category);
      }
      if (ev.team && !teamSeen.has(ev.team)) {
        teamSeen.add(ev.team);
        uniqueTeams.push(ev.team);
      }
    }

    const tournament = [match.tournament, match.round]
      .filter(Boolean)
      .join(' · ')
      .toUpperCase();

    return {
      dataset: {
        fileName: localLinked.fileName,
        format: localLinked.format,
        events: localLinked.events,
        uniqueCategories,
        uniqueTeams,
        columnMapping: localLinked.columnMapping,
      },
      mapping: localLinked.mapping,
      teamAssignment: localLinked.teamAssignment,
      metadata: {
        ...localLinked.metadata,
        tournament: tournament || localLinked.metadata.tournament,
        matchDate: match.date || localLinked.metadata.matchDate,
        teamBName: match.opponent || localLinked.metadata.teamBName,
        heatmap:
          sanitizeHeatmap(localLinked.metadata.heatmap) ??
          sanitizeHeatmap(match.heatmap),
      },
      localRecordId: localLinked.id,
      fromLocalFullCopy: true,
    };
  }

  const teamInfo =
    teams.find((t) => t.id === match.teamId) ??
    DEFAULT_VIDEOCAT_TEAMS.find((t) => t.id === match.teamId);
  const teamAName = teamInfo?.name || match.teamId;
  const teamBName = match.opponent || 'Rival';

  const catGoalsByQ: [number, number, number, number] = [0, 0, 0, 0];
  const rivalGoalsByQ: [number, number, number, number] = [0, 0, 0, 0];

  for (const q of match.quarters) {
    if (q.quarter === 'Q1') {
      catGoalsByQ[0] = q.cat;
      rivalGoalsByQ[0] = q.rival;
    } else if (q.quarter === 'Q2') {
      catGoalsByQ[1] = q.cat;
      rivalGoalsByQ[1] = q.rival;
    } else if (q.quarter === 'Q3') {
      catGoalsByQ[2] = q.cat;
      rivalGoalsByQ[2] = q.rival;
    } else if (q.quarter === 'Q4') {
      catGoalsByQ[3] = q.cat;
      rivalGoalsByQ[3] = q.rival;
    }
  }

  const sumCatQ =
    catGoalsByQ[0] + catGoalsByQ[1] + catGoalsByQ[2] + catGoalsByQ[3];
  const sumRivalQ =
    rivalGoalsByQ[0] + rivalGoalsByQ[1] + rivalGoalsByQ[2] + rivalGoalsByQ[3];
  const manualScoreOverride =
    match.score.cat !== sumCatQ || match.score.rival !== sumRivalQ;

  const events: RawEvent[] = [
    ...synthesizeTeamEvents(teamAName, 'cat', catGoalsByQ, match.stats.cat),
    ...synthesizeTeamEvents(
      teamBName,
      'rival',
      rivalGoalsByQ,
      match.stats.rival
    ),
  ];

  const uniqueCategories: string[] = [];
  const catSeen = new Set<string>();
  for (const ev of events) {
    if (!catSeen.has(ev.category)) {
      catSeen.add(ev.category);
      uniqueCategories.push(ev.category);
    }
  }

  const tournament = [match.tournament, match.round]
    .filter(Boolean)
    .join(' · ')
    .toUpperCase();

  return {
    dataset: {
      fileName: `videocat:${match.id}`,
      format: 'videocat',
      events,
      uniqueCategories,
      uniqueTeams: [teamAName, teamBName],
    },
    mapping: {
      goal: [...STANDARD_VIDEOCAT_MAPPING.goal],
      penaltyCorner: [...STANDARD_VIDEOCAT_MAPPING.penaltyCorner],
      circleEntry: [...STANDARD_VIDEOCAT_MAPPING.circleEntry],
      shot: [...STANDARD_VIDEOCAT_MAPPING.shot],
      card: [...STANDARD_VIDEOCAT_MAPPING.card],
      recovery: [...STANDARD_VIDEOCAT_MAPPING.recovery],
      turnover: [...STANDARD_VIDEOCAT_MAPPING.turnover],
    },
    teamAssignment: {
      teamA: teamAName,
      teamB: teamBName,
    },
    metadata: {
      teamAName,
      teamBName,
      scoreA: match.score.cat,
      scoreB: match.score.rival,
      manualScoreOverride,
      tournament: tournament || 'TORNEO OFICIAL',
      matchDate: match.date || '',
      footerHandle: '@corte.tactico',
      quartersMetric: 'entries',
      heatmap: sanitizeHeatmap(match.heatmap),
    },
    localRecordId: null,
    fromLocalFullCopy: false,
  };
}
