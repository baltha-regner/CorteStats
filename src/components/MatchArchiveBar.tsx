import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudUpload,
  Download,
  FolderOpen,
  Lock,
  Save,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import type { VideoCatAuthState } from '../services/videocatService';
import type {
  SavedMatchRecord,
  VideoCatMatch,
  VideoCatTeam,
} from '../types';

interface MatchArchiveBarProps {
  // Local archive
  matches: SavedMatchRecord[];
  activeMatchId: string | null;
  canSave: boolean;
  onSaveCurrent: () => void;
  onExportCurrentJson: () => void;
  onLoadMatch: (record: SavedMatchRecord) => void;
  onExportMatchJson: (record: SavedMatchRecord) => void;
  onDeleteMatch: (id: string) => void;
  // VideoCAT shared cloud archive
  videoCatMatches: VideoCatMatch[];
  videoCatTeams: VideoCatTeam[];
  videoCatAuth: VideoCatAuthState;
  activeVideoCatMatchId: string | null;
  cloudError: string | null;
  onOpenPublishModal: () => void;
  onOpenAuthModal: () => void;
  onLoadVideoCatMatch: (match: VideoCatMatch) => void;
  onDeleteVideoCatMatch: (matchId: string) => Promise<void>;
  forceExpandTick?: number;
}

export function MatchArchiveBar({
  matches,
  activeMatchId,
  canSave,
  onSaveCurrent,
  onExportCurrentJson,
  onLoadMatch,
  onExportMatchJson,
  onDeleteMatch,
  videoCatMatches,
  videoCatTeams,
  videoCatAuth,
  activeVideoCatMatchId,
  cloudError,
  onOpenPublishModal,
  onOpenAuthModal,
  onLoadVideoCatMatch,
  onDeleteVideoCatMatch,
  forceExpandTick = 0,
}: MatchArchiveBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'cloud' | 'local'>(
    isFirebaseConfigured ? 'cloud' : 'local'
  );

  useEffect(() => {
    if (forceExpandTick > 0) {
      setExpanded(true);
      setActiveTab('cloud');
    }
  }, [forceExpandTick]);
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const teamNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of videoCatTeams) {
      map.set(t.id, t.shortName || t.name);
    }
    return map;
  }, [videoCatTeams]);

  const localLinkedIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of matches) {
      if (m.videoCatMatchId) set.add(m.videoCatMatchId);
    }
    return set;
  }, [matches]);

  const filteredCloudMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videoCatMatches.filter((m) => {
      if (teamFilter !== 'all' && m.teamId !== teamFilter) return false;
      if (!q) return true;
      const teamLabel = (teamNameMap.get(m.teamId) ?? m.teamId).toLowerCase();
      return (
        m.opponent.toLowerCase().includes(q) ||
        m.tournament.toLowerCase().includes(q) ||
        m.round.toLowerCase().includes(q) ||
        m.date.toLowerCase().includes(q) ||
        teamLabel.includes(q)
      );
    });
  }, [videoCatMatches, teamFilter, searchQuery, teamNameMap]);

  const handleConfirmDeleteCloud = async (matchId: string) => {
    setDeletingId(matchId);
    try {
      await onDeleteVideoCatMatch(matchId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <section className="border-[1.5px] border-[#1A0B0D] bg-white shadow-[3px_3px_0px_#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#1B0C0F] dark:shadow-[3px_3px_0px_#080304]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-85"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent-soft-strong)] text-[#1A0B0D] dark:border-[var(--cs-accent-border)] dark:bg-[#241216] dark:text-[var(--cs-accent)]">
              {isFirebaseConfigured ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A0B0D] dark:text-[#F8FAFC]">
                {isFirebaseConfigured
                  ? 'Base compartida · VideoCAT'
                  : 'Historial de partidos'}
              </span>
              {isFirebaseConfigured && (
                <span className="border border-[var(--cs-accent)] bg-[var(--cs-accent-soft-strong)] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1A0B0D] tabular-nums-mono dark:text-[var(--cs-accent)]">
                  {videoCatMatches.length} nube
                </span>
              )}
              <span className="border border-[#1A0B0D]/25 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold text-[#2A1518]/80 tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-200">
                {matches.length} local
              </span>
            </div>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-[#1A0B0D]/70 dark:text-slate-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#1A0B0D]/70 dark:text-slate-300" />
            )}
          </button>

          {isFirebaseConfigured && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition tabular-nums-mono ${
                videoCatAuth.isAdmin
                  ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#1A0B0D] dark:text-[#22C55E]'
                  : 'border-[#1A0B0D]/25 bg-[#F4F6F8] text-[#2A1518]/70 hover:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-slate-300'
              }`}
            >
              {videoCatAuth.isAdmin ? (
                <>
                  <UserCheck className="h-3 w-3 text-[#22C55E]" />
                  <span className="max-w-[140px] truncate">
                    {videoCatAuth.user?.email ?? 'Admin'}
                  </span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  Admin
                </>
              )}
            </button>
          )}
        </div>

        {canSave && (
          <div className="flex flex-wrap items-center gap-2">
            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={onOpenPublishModal}
                className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-[var(--cs-accent)] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[var(--cs-accent)]"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Guardar en VideoCAT
              </button>
            )}
            <button
              type="button"
              onClick={onSaveCurrent}
              className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] bg-[#22C55E] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[#22C55E]"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar local
            </button>
            <button
              type="button"
              onClick={onExportCurrentJson}
              className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D]/35 bg-[#F4F6F8] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] hover:bg-white dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC] dark:hover:border-[var(--cs-accent)]"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <div className="border-t border-[#1A0B0D]/15 bg-[#F4F6F8]/70 px-4 py-3 sm:px-5 dark:border-[#3D2227] dark:bg-[#14090B]/90">
          {/* Tabs */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex border-[1.5px] border-[#1A0B0D] bg-white dark:border-[var(--cs-accent-border)] dark:bg-[#241216]">
              <button
                type="button"
                onClick={() => setActiveTab('cloud')}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                  activeTab === 'cloud'
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-text)]'
                    : 'text-[#1A0B0D]/70 hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#311A1F]'
                }`}
              >
                <Cloud className="h-3.5 w-3.5" />
                VideoCAT (Nube · {videoCatMatches.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('local')}
                className={`inline-flex cursor-pointer items-center gap-1.5 border-l-[1.5px] border-[#1A0B0D] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition dark:border-[var(--cs-accent-border)] ${
                  activeTab === 'local'
                    ? 'bg-[#1A0B0D] text-white dark:bg-[#22C55E] dark:text-[#1A0B0D]'
                    : 'text-[#1A0B0D]/70 hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-[#311A1F]'
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                Historial local ({matches.length})
              </button>
            </div>

            {activeTab === 'cloud' && isFirebaseConfigured && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="cursor-pointer border border-[#1A0B0D]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1A0B0D] outline-none dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
                >
                  <option value="all">Todas las categorías</option>
                  {videoCatTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortName || t.name}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#1A0B0D]/45 dark:text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar rival o fecha..."
                    className="w-44 border border-[#1A0B0D]/30 bg-white py-1 pl-6 pr-2 text-[11px] font-semibold text-[#1A0B0D] outline-none focus:border-[var(--cs-accent)] dark:border-[#4B2B31] dark:bg-[#241216] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
            )}
          </div>

          {activeTab === 'cloud' ? (
            !isFirebaseConfigured ? (
              <p className="py-4 text-center text-xs font-medium text-[#2A1518]/65 dark:text-slate-300">
                Configurá <code className="tabular-nums-mono">VITE_FIREBASE_*</code>{' '}
                en <code className="tabular-nums-mono">.env.local</code> para
                conectar con la base compartida de VideoCAT.
              </p>
            ) : cloudError ? (
              <div className="border border-[#EF4444] bg-[#EF4444]/10 p-3 text-xs font-semibold text-[#1A0B0D] dark:text-red-100">
                Error al leer VideoCAT: {cloudError}
              </div>
            ) : filteredCloudMatches.length === 0 ? (
              <p className="py-4 text-center text-xs font-medium text-[#2A1518]/65 dark:text-slate-300">
                No hay partidos en VideoCAT que coincidan con el filtro actual.
              </p>
            ) : (
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {filteredCloudMatches.map((match) => {
                  const isActive = activeVideoCatMatchId === match.id;
                  const hasLocalExcel = localLinkedIds.has(match.id);
                  const teamLabel =
                    teamNameMap.get(match.teamId) ?? match.teamId;
                  const isConfirming = confirmDeleteId === match.id;
                  const isDeleting = deletingId === match.id;

                  return (
                    <div
                      key={match.id}
                      className={`flex flex-col justify-between gap-2.5 border-[1.5px] bg-white p-3 dark:bg-[#241216] ${
                        isActive
                          ? 'border-[var(--cs-accent)] ring-1 ring-[var(--cs-accent)]'
                          : 'border-[#1A0B0D]/25 dark:border-[#3D2227]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                            {teamLabel}{' '}
                            <span className="text-[var(--cs-accent)] tabular-nums-mono">
                              {match.score.cat}–{match.score.rival}
                            </span>{' '}
                            {match.opponent}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            {hasLocalExcel && (
                              <span
                                title="Hay una copia local vinculada con los eventos completos"
                                className="bg-[#22C55E]/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#22C55E] tabular-nums-mono"
                              >
                                +Excel
                              </span>
                            )}
                            {isActive && (
                              <span className="bg-[var(--cs-accent)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#1A0B0D] tabular-nums-mono">
                                Activo
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                          {match.date} · {match.tournament} · {match.round}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold text-[#2A1518]/55 tabular-nums-mono dark:text-slate-400">
                          INGR {match.stats.cat.circleEntries}/
                          {match.stats.rival.circleEntries} · CC{' '}
                          {match.stats.cat.penaltyCorners.converted}/
                          {match.stats.cat.penaltyCorners.total} ·{' '}
                          {match.clips?.length ?? 0} CLIPS
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadVideoCatMatch(match)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D] bg-[var(--cs-accent)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1A0B0D] transition hover:bg-[#1A0B0D] hover:text-white dark:border-[var(--cs-accent)]"
                        >
                          <FolderOpen className="h-3 w-3" />
                          Abrir en CorteStats
                        </button>
                        {videoCatAuth.isAdmin &&
                          (isConfirming ? (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() =>
                                void handleConfirmDeleteCloud(match.id)
                              }
                              title="Confirmar eliminación en Firestore"
                              className="inline-flex cursor-pointer items-center gap-1 border border-[#EF4444] bg-[#EF4444] px-2 py-1 text-[10px] font-extrabold uppercase text-white"
                            >
                              <Check className="h-3 w-3" />
                              Borrar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(match.id)}
                              title="Eliminar de VideoCAT (Firestore)"
                              className="inline-flex cursor-pointer items-center justify-center border border-[#EF4444]/40 bg-[#EF4444]/10 p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : matches.length === 0 ? (
            <p className="py-4 text-center text-xs font-medium text-[#2A1518]/65 dark:text-slate-300">
              Todavía no guardaste partidos localmente. Cargá un archivo y tocá{' '}
              <strong>&ldquo;Guardar local&rdquo;</strong> para conservar los
              eventos completos en este navegador.
            </p>
          ) : (
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {matches.map((match) => {
                const isActive = activeMatchId === match.id;
                const dateMeta = [
                  match.metadata.tournament,
                  match.metadata.matchDate,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={match.id}
                    className={`flex flex-col justify-between gap-2.5 border-[1.5px] bg-white p-3 dark:bg-[#241216] ${
                      isActive
                        ? 'border-[var(--cs-accent)] ring-1 ring-[var(--cs-accent)]'
                        : 'border-[#1A0B0D]/25 dark:border-[#3D2227]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold uppercase text-[#1A0B0D] dark:text-[#F8FAFC]">
                          {match.metadata.teamAName}{' '}
                          <span className="text-[var(--cs-accent)] tabular-nums-mono">
                            {match.summary.scoreA}–{match.summary.scoreB}
                          </span>{' '}
                          {match.metadata.teamBName}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          {match.videoCatMatchId && (
                            <span
                              title="Vinculado con un partido en VideoCAT"
                              className="bg-[var(--cs-accent-soft-strong)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[var(--cs-accent)] tabular-nums-mono"
                            >
                              VCAT
                            </span>
                          )}
                          {isActive && (
                            <span className="bg-[#22C55E] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#1A0B0D] tabular-nums-mono">
                              Activo
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wider text-[#2A1518]/60 tabular-nums-mono dark:text-slate-400">
                        {dateMeta || match.fileName}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#2A1518]/55 tabular-nums-mono dark:text-slate-400">
                        {match.summary.totalEvents} EVENTOS ·{' '}
                        {new Date(match.savedAt).toLocaleDateString('es-AR')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoadMatch(match)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D] bg-[#1A0B0D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition hover:bg-[var(--cs-accent)] hover:text-[var(--cs-accent-text)] dark:border-[var(--cs-accent)] dark:bg-[var(--cs-accent)] dark:text-[var(--cs-accent-text)] dark:hover:bg-white"
                      >
                        <FolderOpen className="h-3 w-3" />
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportMatchJson(match)}
                        title="Exportar archivo JSON (cortestats.match.v1)"
                        className="inline-flex cursor-pointer items-center justify-center gap-1 border border-[#1A0B0D]/30 bg-[#F4F6F8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#1A0B0D] hover:bg-white tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200 dark:hover:border-[var(--cs-accent)]"
                      >
                        <Download className="h-3 w-3" />
                        JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMatch(match.id)}
                        title="Eliminar del historial local"
                        className="inline-flex cursor-pointer items-center justify-center border border-[#EF4444]/40 bg-[#EF4444]/10 p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
