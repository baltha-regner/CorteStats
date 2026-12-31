import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Copy,
  Loader2,
  Lock,
  LogOut,
  ShieldAlert,
  X,
} from 'lucide-react';
import { firebaseProjectId, isFirebaseConfigured } from '../lib/firebase';
import {
  buildVideoCatMatchPayload,
  checkVideoCatAdmin,
  parseDisplayDateToIso,
  signInVideoCat,
  signOutVideoCat,
  translateFirestoreError,
  upsertVideoCatMatch,
  VIDEOCAT_SYNC_BUILD,
  type VideoCatAuthState,
} from '../services/videocatService';
import type {
  MatchMetadata,
  MatchStats,
  VideoCatMatch,
  VideoCatTeam,
  VideoCatVenueType,
} from '../types';

interface VideoCatPublishModalProps {
  open: boolean;
  mode: 'publish' | 'auth';
  authState: VideoCatAuthState;
  teams: VideoCatTeam[];
  existingMatches: VideoCatMatch[];
  activeVideoCatMatchId: string | null;
  metadata: MatchMetadata;
  stats: MatchStats | null;
  onClose: () => void;
  onPublished: (match: VideoCatMatch) => void;
}

function splitTournamentAndRound(raw: string): {
  tournament: string;
  round: string;
} {
  const parts = raw
    .split('·')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return {
      tournament: parts.slice(0, -1).join(' · '),
      round: parts[parts.length - 1],
    };
  }
  return {
    tournament: raw.trim() || 'Torneo Oficial',
    round: 'Fecha s/d',
  };
}

export function VideoCatPublishModal({
  open,
  mode,
  authState,
  teams,
  existingMatches,
  activeVideoCatMatchId,
  metadata,
  stats,
  onClose,
  onPublished,
}: VideoCatPublishModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publishMode, setPublishMode] = useState<'new' | 'update'>('new');
  const [selectedExistingId, setSelectedExistingId] = useState<string>('');
  const [teamId, setTeamId] = useState<string>(
    teams[0]?.id ?? 'primera-damas-blanca'
  );
  const [date, setDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [tournament, setTournament] = useState<string>('Torneo Oficial');
  const [round, setRound] = useState<string>('Fecha s/d');
  const [opponent, setOpponent] = useState<string>('');
  const [venueType, setVenueType] = useState<VideoCatVenueType>('Local');
  const [venue, setVenue] = useState<string>('');
  const [youtubeUrl, setYoutubeUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastDebugInfo, setLastDebugInfo] = useState<string | null>(null);
  const [copiedDebug, setCopiedDebug] = useState(false);
  const wasOpenRef = useRef(false);

  const selectedExisting = useMemo(
    () => existingMatches.find((m) => m.id === selectedExistingId) ?? null,
    [existingMatches, selectedExistingId]
  );

  // Initialize form ONLY when modal transitions from closed -> open
  // (prevents Firestore onSnapshot updates from wiping edits or save errors)
  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setAuthError(null);
    setSaveError(null);
    setLastDebugInfo(null);
    setCopiedDebug(false);

    const linked = activeVideoCatMatchId
      ? existingMatches.find((m) => m.id === activeVideoCatMatchId)
      : undefined;

    if (linked) {
      setPublishMode('update');
      setSelectedExistingId(linked.id);
      setTeamId(linked.teamId);
      setDate(linked.date);
      setTournament(linked.tournament);
      setRound(linked.round);
      setOpponent(linked.opponent);
      setVenueType(linked.venueType);
      setVenue(linked.venue ?? '');
      setYoutubeUrl(linked.video?.youtubeUrl ?? '');
      return;
    }

    setPublishMode('new');
    setSelectedExistingId(existingMatches[0]?.id ?? '');
    const split = splitTournamentAndRound(metadata.tournament);
    const matchedTeam = teams.find(
      (t) =>
        t.name.toLowerCase() === metadata.teamAName.trim().toLowerCase() ||
        t.shortName.toLowerCase() === metadata.teamAName.trim().toLowerCase()
    );
    setTeamId(matchedTeam?.id ?? teams[0]?.id ?? 'primera-damas-blanca');
    setDate(parseDisplayDateToIso(metadata.matchDate));
    setTournament(split.tournament);
    setRound(split.round);
    setOpponent(metadata.teamBName || 'Rival');
    setVenueType('Local');
    setVenue('');
    setYoutubeUrl('');
  }, [open, activeVideoCatMatchId, existingMatches, metadata, teams]);

  // Pre-fill form when switching target existing match
  const handleSelectExisting = (id: string) => {
    setSelectedExistingId(id);
    const target = existingMatches.find((m) => m.id === id);
    if (!target) return;
    setTeamId(target.teamId);
    setDate(target.date);
    setTournament(target.tournament);
    setRound(target.round);
    setOpponent(target.opponent);
    setVenueType(target.venueType);
    setVenue(target.venue ?? '');
    setYoutubeUrl(target.video?.youtubeUrl ?? '');
  };

  if (!open) return null;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!email.trim() || !password) {
      setAuthError('Ingresá tu correo y contraseña.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await signInVideoCat(email, password);
      if (!res.ok) {
        setAuthError(res.error);
        return;
      }
      setPassword('');
      if (!res.isAdmin) {
        setAuthError(
          'Sesión iniciada, pero esta cuenta no figura como admin en /admins/{uid}.'
        );
      } else if (mode === 'auth') {
        onClose();
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePublishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stats) return;
    setSaveError(null);

    if (!opponent.trim()) {
      setSaveError('Indicá el nombre del rival.');
      return;
    }
    if (!tournament.trim()) {
      setSaveError('Indicá el nombre del torneo.');
      return;
    }
    if (!round.trim()) {
      setSaveError('Indicá la ronda o número de fecha.');
      return;
    }
    if (publishMode === 'update' && !selectedExisting) {
      setSaveError('Elegí qué partido existente querés actualizar.');
      return;
    }

    setSaving(true);
    setLastDebugInfo(null);
    setCopiedDebug(false);
    let payload: VideoCatMatch | null = null;
    try {
      payload = buildVideoCatMatchPayload({
        metadata,
        stats,
        teamId,
        date,
        tournament,
        round,
        opponent,
        venueType,
        venue,
        youtubeUrl,
        existingMatch: publishMode === 'update' ? selectedExisting : null,
      });
      await upsertVideoCatMatch(payload);
      onPublished(payload);
    } catch (err) {
      console.error('[CorteStats -> VideoCAT]', err);
      setSaveError(translateFirestoreError(err));
      const errCode =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      const errMessage = err instanceof Error ? err.message : String(err);
      const adminsDocExists = authState.user?.uid
        ? await checkVideoCatAdmin(authState.user.uid)
        : false;
      setLastDebugInfo(
        JSON.stringify(
          {
            build: VIDEOCAT_SYNC_BUILD,
            uid: authState.user?.uid ?? null,
            email: authState.user?.email ?? null,
            adminsDocExists,
            errorCode: errCode || null,
            errorMessage: errMessage,
            docPath: payload ? `matches/${payload.id}` : null,
            payload,
          },
          null,
          2
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const scoreA = stats
    ? metadata.manualScoreOverride
      ? metadata.scoreA
      : stats.teamA.goals
    : 0;
  const scoreB = stats
    ? metadata.manualScoreOverride
      ? metadata.scoreB
      : stats.teamB.goals
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120709]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sincronizar con VideoCAT"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border-2 border-[#1A0B0D] bg-[#F8FAFC] shadow-[6px_6px_0px_#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F] dark:shadow-[6px_6px_0px_#080304]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] px-5 py-3.5 dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent)] text-[var(--cs-accent-text)] dark:border-[var(--cs-accent)]">
              <Cloud className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#1A0B0D] dark:text-[#F8FAFC]">
                {mode === 'auth'
                  ? 'Cuenta Admin VideoCAT'
                  : 'Guardar en Base VideoCAT'}
              </h3>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-300">
                FIRESTORE: {firebaseProjectId ?? 'NO CONFIGURADO'} ·{' '}
                {VIDEOCAT_SYNC_BUILD}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="cursor-pointer border border-[#1A0B0D]/30 bg-white p-1.5 text-[#1A0B0D] transition hover:border-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {!isFirebaseConfigured ? (
            <div className="flex items-start gap-2.5 border-[1.5px] border-amber-500 bg-amber-500/12 p-4 text-xs font-semibold text-[#1A0B0D] dark:text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div className="space-y-1">
                <p>Firebase todavía no está configurado en este entorno.</p>
                <p className="font-normal opacity-85">
                  Copiá las 6 variables <code className="tabular-nums-mono">VITE_FIREBASE_*</code>{' '}
                  de VideoCAT en <code className="tabular-nums-mono">.env.local</code> (o en
                  GitHub Settings → Variables para Pages) y volvé a compilar.
                </p>
              </div>
            </div>
          ) : authState.loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs font-bold uppercase tracking-wider text-[#2A1518]/70 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--cs-accent)]" />
              Verificando sesión...
            </div>
          ) : !authState.user || !authState.isAdmin ? (
            <div className="space-y-4">
              {authState.user && !authState.isAdmin && (
                <div className="flex items-start justify-between gap-3 border-[1.5px] border-[#EF4444] bg-[#EF4444]/10 p-3 text-xs text-[#1A0B0D] dark:text-red-100">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                    <span>
                      Conectado como <strong>{authState.user.email}</strong>,
                      pero no tiene permisos de escritura en{' '}
                      <code className="tabular-nums-mono">/admins/&#123;uid&#125;</code>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutVideoCat()}
                    className="shrink-0 cursor-pointer border border-[#EF4444]/50 bg-white px-2 py-1 text-[10px] font-bold uppercase text-[#EF4444] dark:bg-[#241216]"
                  >
                    Salir
                  </button>
                </div>
              )}

              <div className="flex items-start gap-2.5 border border-[#1A0B0D]/20 bg-white p-3 text-xs text-[#2A1518]/75 dark:border-[#3D2227] dark:bg-[#241216] dark:text-slate-300">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-accent)]" />
                <span>
                  La lectura de partidos es pública. Para{' '}
                  <strong>crear, actualizar o eliminar</strong> partidos en la
                  base compartida con VideoCAT, iniciá sesión con tu cuenta
                  Admin.
                </span>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] dark:text-slate-200">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@talleres.com"
                    className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] dark:text-slate-200">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border-[1.5px] border-[#1A0B0D]/35 bg-white px-3 py-2 text-xs font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                {authError && (
                  <div className="flex items-center gap-2 border border-[#EF4444] bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#1A0B0D] dark:text-red-100">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#1A0B0D] bg-[var(--cs-accent)] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[var(--cs-accent)]"
                >
                  {authBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Ingresando...
                    </>
                  ) : (
                    'Iniciar sesión en VideoCAT'
                  )}
                </button>
              </form>
            </div>
          ) : mode === 'auth' || !stats ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-[1.5px] border-[#22C55E] bg-[#22C55E]/12 p-4">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                  <div>
                    <p className="text-xs font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                      Sesión Admin activa
                    </p>
                    <p className="text-xs text-[#2A1518]/75 dark:text-slate-300">
                      {authState.user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutVideoCat()}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1A0B0D]/35 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#EF4444] hover:text-[#EF4444] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar sesión
                </button>
              </div>
              <p className="text-xs text-[#2A1518]/65 dark:text-slate-300">
                Ya podés crear, actualizar o eliminar partidos directamente en
                la base compartida con VideoCAT.
              </p>
            </div>
          ) : (
            <form onSubmit={handlePublishSubmit} className="space-y-4">
              {/* Session status strip */}
              <div className="flex items-center justify-between gap-2 border border-[#1A0B0D]/15 bg-white px-3 py-1.5 text-[11px] dark:border-[#3D2227] dark:bg-[#241216]">
                <span className="truncate font-semibold text-[#2A1518]/75 tabular-nums-mono dark:text-slate-300">
                  Admin: <strong className="text-[#1A0B0D] dark:text-[#F8FAFC]">{authState.user.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOutVideoCat()}
                  className="shrink-0 cursor-pointer text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/60 underline hover:text-[#EF4444] dark:text-slate-400"
                >
                  Cambiar cuenta
                </button>
              </div>

              {/* New vs Update Toggle */}
              <div className="grid grid-cols-2 border-[1.5px] border-[#1A0B0D] bg-[#F4F6F8] dark:border-[var(--cs-accent-border)] dark:bg-[#14090B]">
                <button
                  type="button"
                  onClick={() => setPublishMode('new')}
                  className={`cursor-pointer px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                    publishMode === 'new'
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                      : 'text-[#1A0B0D]/70 hover:bg-white dark:text-slate-300 dark:hover:bg-[#2D171C]'
                  }`}
                >
                  Crear partido nuevo
                </button>
                <button
                  type="button"
                  disabled={existingMatches.length === 0}
                  onClick={() => {
                    setPublishMode('update');
                    if (!selectedExistingId && existingMatches[0]) {
                      handleSelectExisting(existingMatches[0].id);
                    }
                  }}
                  className={`cursor-pointer border-l-[1.5px] border-[#1A0B0D] px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-40 dark:border-[var(--cs-accent-border)] ${
                    publishMode === 'update'
                      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                      : 'text-[#1A0B0D]/70 hover:bg-white dark:text-slate-300 dark:hover:bg-[#2D171C]'
                  }`}
                >
                  Actualizar existente ({existingMatches.length})
                </button>
              </div>

              {publishMode === 'update' && (
                <div className="space-y-1.5 border border-[var(--cs-accent-border)] bg-[var(--cs-accent-soft)] p-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] dark:text-slate-200">
                    Partido destino en VideoCAT
                  </label>
                  <select
                    value={selectedExistingId}
                    onChange={(e) => handleSelectExisting(e.target.value)}
                    className="w-full cursor-pointer border border-[#1A0B0D]/30 bg-white px-2.5 py-1.5 text-xs font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  >
                    {existingMatches.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.date} · {m.opponent} ({m.score.cat}–{m.score.rival}) ·{' '}
                        {m.round}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] font-medium text-[#2A1518]/75 dark:text-slate-300">
                    Se actualizan marcador, cuartos y estadísticas,{' '}
                    <strong>preservando video, clips y notas</strong> cargadas
                    en VideoCAT.
                  </p>
                </div>
              )}

              {/* Fields Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Equipo / Categoría CAT
                  </label>
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="w-full cursor-pointer border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.division})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Rival
                  </label>
                  <input
                    type="text"
                    value={opponent}
                    onChange={(e) => setOpponent(e.target.value)}
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Fecha del partido
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none tabular-nums-mono focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Torneo
                  </label>
                  <input
                    type="text"
                    value={tournament}
                    onChange={(e) => setTournament(e.target.value)}
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Ronda / Fecha N°
                  </label>
                  <input
                    type="text"
                    value={round}
                    onChange={(e) => setRound(e.target.value)}
                    placeholder="Fecha 12"
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Condición
                  </label>
                  <select
                    value={venueType}
                    onChange={(e) =>
                      setVenueType(e.target.value as VideoCatVenueType)
                    }
                    className="w-full cursor-pointer border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  >
                    <option value="Local">Local</option>
                    <option value="Visitante">Visitante</option>
                    <option value="Neutral">Neutral</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Cancha (opcional)
                  </label>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Cancha Sintética CAT"
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-bold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D]/80 dark:text-slate-300">
                    Enlace de video YouTube (opcional)
                  </label>
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... o ID de video"
                    className="w-full border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-2 text-xs font-semibold text-[#1A0B0D] outline-none tabular-nums-mono focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              {/* Stats preview strip */}
              <div className="border-[1.5px] border-[#1A0B0D]/25 bg-white p-3 dark:border-[#3D2227] dark:bg-[#241216]">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                  Datos a sincronizar (CAT vs Rival)
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold tabular-nums-mono sm:grid-cols-6">
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">MARCADOR</div>
                    <div className="text-[var(--cs-accent)]">
                      {scoreA}–{scoreB}
                    </div>
                  </div>
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">INGR.</div>
                    <div>
                      {stats.teamA.circleEntries}/{stats.teamB.circleEntries}
                    </div>
                  </div>
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">TIROS</div>
                    <div>
                      {stats.teamA.shots}/{stats.teamB.shots}
                    </div>
                  </div>
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">CC</div>
                    <div className="text-[#22C55E]">
                      {stats.teamA.penaltyCornerGoals}/
                      {stats.teamA.penaltyCorners}
                    </div>
                  </div>
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">RECUP.</div>
                    <div>
                      {stats.teamA.recoveries}/{stats.teamB.recoveries}
                    </div>
                  </div>
                  <div className="border border-[#1A0B0D]/15 bg-[#F4F6F8] py-1.5 dark:border-[#3D2227] dark:bg-[#14090B]">
                    <div className="text-[9px] opacity-60">TARJ.</div>
                    <div className="text-[#EF4444]">
                      {stats.teamA.cards}/{stats.teamB.cards}
                    </div>
                  </div>
                </div>
              </div>

              {saveError && (
                <div className="space-y-2 border border-[#EF4444] bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#1A0B0D] dark:text-red-100">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    <span>{saveError}</span>
                  </div>
                  {lastDebugInfo && (
                    <details className="border-t border-[#EF4444]/25 pt-2 text-[11px] font-normal">
                      <summary className="cursor-pointer font-bold uppercase tracking-wider text-[#EF4444] select-none">
                        Ver detalle técnico para diagnóstico
                      </summary>
                      <div className="mt-2 space-y-1.5">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(lastDebugInfo);
                                setCopiedDebug(true);
                                window.setTimeout(() => setCopiedDebug(false), 2000);
                              } catch {
                                // Ignore clipboard errors
                              }
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 border border-[#1A0B0D]/30 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
                          >
                            {copiedDebug ? (
                              <>
                                <Check className="h-3 w-3 text-[#22C55E]" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copiar diagnóstico
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="max-h-48 overflow-auto border border-[#1A0B0D]/20 bg-white p-2 text-[10px] leading-snug text-[#1A0B0D] tabular-nums-mono dark:border-[#3D2227] dark:bg-[#14090B] dark:text-slate-200">
                          {lastDebugInfo}
                        </pre>
                      </div>
                    </details>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer border-[1.5px] border-[#1A0B0D]/30 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1A0B0D] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#1A0B0D] bg-[#22C55E] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#22C55E]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <CloudUpload className="h-3.5 w-3.5" />
                      {publishMode === 'update'
                        ? 'Actualizar en VideoCAT'
                        : 'Publicar en VideoCAT'}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
