import { useState } from 'react';
import { Check, Palette, RotateCcw, Save } from 'lucide-react';
import {
  CLUB_COLOR_PRESETS,
  colorsEqual,
  DEFAULT_CLUB_COLORS,
  JERSEY_SWATCHES,
  isLightColor,
  normalizeHex,
  type ClubColorConfig,
  type ClubColorPreset,
} from '../utils/themePalette';

interface ClubColorsPanelProps {
  appAccent: string;
  teamAColor: string;
  teamBColor: string;
  teamAName?: string;
  teamBName?: string;
  defaultColors: ClubColorConfig;
  onChangeAppAccent: (hex: string) => void;
  onChangeTeamAColor: (hex: string) => void;
  onChangeTeamBColor: (hex: string) => void;
  onApplyPreset: (preset: ClubColorPreset) => void;
  onSaveAsDefault: () => void;
  onResetToCat: () => void;
  compact?: boolean;
}

interface ColorRowProps {
  label: string;
  hint: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorPickerRow({ label, hint, value, onChange }: ColorRowProps) {
  const safeVal = normalizeHex(value, DEFAULT_CLUB_COLORS.appAccent);
  const light = isLightColor(safeVal);

  return (
    <div className="border-[1.5px] border-[#1A0B0D]/15 bg-white p-3 dark:border-[#3D2227] dark:bg-[#1C0D10]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-extrabold uppercase tracking-wider text-[#1A0B0D] dark:text-[#F8FAFC]">
            {label}
          </div>
          <div className="truncate text-[10px] text-[#2A1518]/65 dark:text-slate-300/75">
            {hint}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="border border-[#1A0B0D]/20 bg-[#F4F6F8] px-1.5 py-0.5 text-[10px] font-bold text-[#1A0B0D] tabular-nums-mono dark:border-[#4B2B31] dark:bg-[#14090B] dark:text-slate-200">
            {safeVal}
          </span>
          <label
            title={`Elegir color libre para ${label}`}
            className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden border-[1.5px] border-[#1A0B0D] dark:border-slate-300"
            style={{ backgroundColor: safeVal }}
          >
            <input
              type="color"
              value={safeVal}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              aria-label={`Color personalizado para ${label}`}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            {light && (
              <span className="pointer-events-none text-[8px] font-extrabold text-[#1A0B0D]">
                HEX
              </span>
            )}
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {JERSEY_SWATCHES.map((swatch) => {
          const active = safeVal === swatch.hex.toUpperCase();
          const swatchLight = isLightColor(swatch.hex);
          return (
            <button
              key={swatch.hex}
              type="button"
              title={`${swatch.label} (${swatch.hex})`}
              onClick={() => onChange(swatch.hex)}
              className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center transition hover:scale-110 ${
                active
                  ? 'ring-2 ring-[var(--cs-accent)] ring-offset-1 dark:ring-offset-[#1C0D10]'
                  : ''
              }`}
              style={{
                backgroundColor: swatch.hex,
                border: swatchLight
                  ? '1.5px solid #1A0B0D'
                  : '1.5px solid rgba(26, 11, 13, 0.35)',
              }}
            >
              {active && (
                <Check
                  className="h-3.5 w-3.5 stroke-[3]"
                  style={{ color: swatchLight ? '#1A0B0D' : '#FFFFFF' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ClubColorsPanel({
  appAccent,
  teamAColor,
  teamBColor,
  teamAName,
  teamBName,
  defaultColors,
  onChangeAppAccent,
  onChangeTeamAColor,
  onChangeTeamBColor,
  onApplyPreset,
  onSaveAsDefault,
  onResetToCat,
  compact = false,
}: ClubColorsPanelProps) {
  const [justSaved, setJustSaved] = useState(false);

  const current: ClubColorConfig = {
    appAccent: normalizeHex(appAccent, DEFAULT_CLUB_COLORS.appAccent),
    teamAColor: normalizeHex(teamAColor, DEFAULT_CLUB_COLORS.teamAColor),
    teamBColor: normalizeHex(teamBColor, DEFAULT_CLUB_COLORS.teamBColor),
  };

  const matchesSavedDefault = colorsEqual(current, defaultColors);
  const matchesCatDefault = colorsEqual(current, DEFAULT_CLUB_COLORS);

  const handleSave = () => {
    onSaveAsDefault();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2200);
  };

  return (
    <div className="space-y-4">
      {/* Presets Strip */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#1A0B0D]/75 tabular-nums-mono dark:text-slate-300">
            <Palette className="h-3.5 w-3.5" style={{ color: 'var(--cs-accent)' }} />
            Paletas rápidas
          </span>
          <span className="text-[10px] font-semibold text-[#2A1518]/55 tabular-nums-mono dark:text-slate-400">
            1 clic para cambiar de club
          </span>
        </div>

        <div
          className={`grid gap-2 ${
            compact
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {CLUB_COLOR_PRESETS.map((preset) => {
            const active = colorsEqual(current, preset.colors);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`flex cursor-pointer items-center gap-2.5 border-[1.5px] px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-[var(--cs-accent)] bg-[var(--cs-accent-soft)]'
                    : 'border-[#1A0B0D]/20 bg-white hover:border-[#1A0B0D]/55 dark:border-[#3D2227] dark:bg-[#1C0D10] dark:hover:border-slate-400'
                }`}
              >
                <div className="flex shrink-0 overflow-hidden border border-[#1A0B0D]/40 dark:border-slate-400">
                  <span
                    className="h-6 w-2.5"
                    style={{ backgroundColor: preset.colors.appAccent }}
                  />
                  <span
                    className="h-6 w-2.5 border-l border-[#1A0B0D]/25"
                    style={{ backgroundColor: preset.colors.teamAColor }}
                  />
                  <span
                    className="h-6 w-2.5 border-l border-[#1A0B0D]/25"
                    style={{ backgroundColor: preset.colors.teamBColor }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-extrabold text-[#1A0B0D] dark:text-[#F8FAFC]">
                    {preset.name}
                  </div>
                  <div className="truncate text-[9.5px] text-[#2A1518]/60 dark:text-slate-400">
                    {preset.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Individual Pickers */}
      <div
        className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'}`}
      >
        <ColorPickerRow
          label="Color de la app / marca"
          hint="Botones, encabezados y acentos de placas"
          value={current.appAccent}
          onChange={onChangeAppAccent}
        />
        <ColorPickerRow
          label={teamAName ? `Equipo A · ${teamAName}` : 'Equipo A (Propio / Local)'}
          hint="Barras, gráfico, esquema y marcador"
          value={current.teamAColor}
          onChange={onChangeTeamAColor}
        />
        <ColorPickerRow
          label={teamBName ? `Equipo B · ${teamBName}` : 'Equipo B (Rival)'}
          hint="Barras, gráfico, esquema y marcador"
          value={current.teamBColor}
          onChange={onChangeTeamBColor}
        />
      </div>

      {/* Persistence Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1A0B0D]/15 pt-3 dark:border-[#3D2227]">
        <div className="text-[11px] text-[#2A1518]/65 dark:text-slate-300/80">
          {matchesSavedDefault
            ? 'Usando tus colores predeterminados guardados en este navegador.'
            : 'Cambios aplicados solo a este partido (guardalos si querés que sean tu default).'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={matchesCatDefault}
            onClick={onResetToCat}
            className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D]/30 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1A0B0D] transition hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#4B2B31] dark:bg-[#1C0D10] dark:text-slate-200 dark:hover:border-[#E11D2E]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar CAT (Rojo y Blanco)
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] border-[#1A0B0D] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition dark:border-white/50"
            style={{
              backgroundColor:
                justSaved || matchesSavedDefault ? '#22C55E' : 'var(--cs-accent)',
              color:
                justSaved || matchesSavedDefault
                  ? '#1A0B0D'
                  : 'var(--cs-accent-text)',
            }}
          >
            {justSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Guardado como predeterminado
              </>
            ) : matchesSavedDefault ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Es tu predeterminado
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                Guardar como predeterminado
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
