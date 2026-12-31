import type { ThemeMode } from '../types';

export const CLUB_COLORS_STORAGE_KEY = 'cortestats-default-colors-v1';

export interface ClubColorConfig {
  appAccent: string;
  teamAColor: string;
  teamBColor: string;
}

export interface ClubColorPreset {
  id: string;
  name: string;
  subtitle: string;
  colors: ClubColorConfig;
}

export interface JerseySwatch {
  label: string;
  hex: string;
}

/**
 * Default palette: Club Atlético Talleres (CAT) — Rojo y Blanco
 * Paired with technical blue (#0284C7) for Team B contrast against red.
 */
export const DEFAULT_CLUB_COLORS: ClubColorConfig = {
  appAccent: '#E11D2E',
  teamAColor: '#E11D2E',
  teamBColor: '#0284C7',
};

export const JERSEY_SWATCHES: JerseySwatch[] = [
  { label: 'Rojo CAT', hex: '#E11D2E' },
  { label: 'Blanco', hex: '#FFFFFF' },
  { label: 'Azul', hex: '#0284C7' },
  { label: 'Celeste', hex: '#38BDF8' },
  { label: 'Verde', hex: '#16A34A' },
  { label: 'Amarillo', hex: '#EAB308' },
  { label: 'Naranja', hex: '#EA580C' },
  { label: 'Violeta', hex: '#7C3AED' },
  { label: 'Borgoña', hex: '#9F1239' },
  { label: 'Negro', hex: '#0F172A' },
];

export const CLUB_COLOR_PRESETS: ClubColorPreset[] = [
  {
    id: 'cat-default',
    name: 'CAT · Rojo y Blanco',
    subtitle: 'Predeterminado del club vs rival azul',
    colors: {
      appAccent: '#E11D2E',
      teamAColor: '#E11D2E',
      teamBColor: '#0284C7',
    },
  },
  {
    id: 'cat-red-white',
    name: 'CAT · Rojo vs Blanco',
    subtitle: 'Identidad pura roja y blanca',
    colors: {
      appAccent: '#E11D2E',
      teamAColor: '#E11D2E',
      teamBColor: '#FFFFFF',
    },
  },
  {
    id: 'cat-away',
    name: 'CAT Visitante · Blanco',
    subtitle: 'Equipo A blanco con acento rojo CAT',
    colors: {
      appAccent: '#E11D2E',
      teamAColor: '#FFFFFF',
      teamBColor: '#1A0B0D',
    },
  },
  {
    id: 'blueprint-classic',
    name: 'Blueprint Clásico',
    subtitle: 'Cyan técnico vs rojo',
    colors: {
      appAccent: '#38BDF8',
      teamAColor: '#38BDF8',
      teamBColor: '#EF4444',
    },
  },
  {
    id: 'blue-gold',
    name: 'Azul y Oro',
    subtitle: 'Clubes azules y amarillos',
    colors: {
      appAccent: '#1D4ED8',
      teamAColor: '#1D4ED8',
      teamBColor: '#EAB308',
    },
  },
  {
    id: 'green-white',
    name: 'Verde y Blanco',
    subtitle: 'Verde esmeralda vs blanco',
    colors: {
      appAccent: '#16A34A',
      teamAColor: '#16A34A',
      teamBColor: '#FFFFFF',
    },
  },
  {
    id: 'black-gold',
    name: 'Negro y Dorado',
    subtitle: 'Sobrio alto contraste',
    colors: {
      appAccent: '#CA8A04',
      teamAColor: '#0F172A',
      teamBColor: '#EAB308',
    },
  },
];

const HEX_6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX_3_RE = /^#([0-9a-fA-F]{3})$/;

export function normalizeHex(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback.toUpperCase();
  const trimmed = input.trim();
  if (HEX_6_RE.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const m3 = trimmed.match(HEX_3_RE);
  if (m3) {
    const [r, g, b] = m3[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

export function isValidHex(input: unknown): input is string {
  if (typeof input !== 'string') return false;
  const trimmed = input.trim();
  return HEX_6_RE.test(trimmed) || HEX_3_RE.test(trimmed);
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex, DEFAULT_CLUB_COLORS.appAccent).slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

export function darkenHex(hex: string, amount = 0.18): string {
  const { r, g, b } = hexToRgb(hex);
  const factor = Math.max(0, Math.min(1, 1 - amount));
  const toHex = (n: number) =>
    Math.round(n * factor)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * WCAG relative luminance (0 = pure black, 1 = pure white).
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const rl = toLinear(r);
  const gl = toLinear(g);
  const bl = toLinear(b);
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

/**
 * True for white and very bright jersey fills that need dark strokes/borders on light surfaces.
 */
export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.7;
}

/**
 * True for near-black fills that need light strokes/text on dark surfaces.
 */
export function isVeryDarkColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.08;
}

/**
 * High-contrast foreground text color for a button/badge filled with `bgHex`.
 */
export function getContrastText(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.42 ? '#1A0B0D' : '#FFFFFF';
}

/**
 * Ensures small colored text/labels stay readable against the active light/dark slide surface.
 */
export function getReadableAccentOnBg(hex: string, theme: ThemeMode): string {
  const safe = normalizeHex(hex, DEFAULT_CLUB_COLORS.appAccent);
  const lum = getRelativeLuminance(safe);
  if (theme === 'light') {
    if (lum > 0.62) return '#1A0B0D';
    return safe;
  }
  if (lum < 0.1) return '#F8FAFC';
  return safe;
}

/**
 * Returns a visible border/outline color for bars, chips, badges, and pitch vectors.
 */
export function getVisibleBorder(hex: string, theme: ThemeMode): string {
  const safe = normalizeHex(hex, DEFAULT_CLUB_COLORS.appAccent);
  if (theme === 'light') {
    return isLightColor(safe) ? '#1A0B0D' : safe;
  }
  return isVeryDarkColor(safe) ? '#E2E8F0' : safe;
}

/**
 * Subtle card/table-total tint that remains visible even when the jersey color is white (#FFFFFF).
 */
export function getTintBg(hex: string, theme: ThemeMode): string {
  const safe = normalizeHex(hex, DEFAULT_CLUB_COLORS.appAccent);
  if (theme === 'light') {
    if (isLightColor(safe)) return 'rgba(26, 11, 13, 0.06)';
    return hexToRgba(safe, 0.13);
  }
  if (isVeryDarkColor(safe)) return 'rgba(248, 250, 252, 0.12)';
  return hexToRgba(safe, 0.22);
}

export function colorsEqual(a: ClubColorConfig, b: ClubColorConfig): boolean {
  return (
    normalizeHex(a.appAccent, DEFAULT_CLUB_COLORS.appAccent) ===
      normalizeHex(b.appAccent, DEFAULT_CLUB_COLORS.appAccent) &&
    normalizeHex(a.teamAColor, DEFAULT_CLUB_COLORS.teamAColor) ===
      normalizeHex(b.teamAColor, DEFAULT_CLUB_COLORS.teamAColor) &&
    normalizeHex(a.teamBColor, DEFAULT_CLUB_COLORS.teamBColor) ===
      normalizeHex(b.teamBColor, DEFAULT_CLUB_COLORS.teamBColor)
  );
}

export function loadDefaultClubColors(): ClubColorConfig {
  try {
    const raw = localStorage.getItem(CLUB_COLORS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CLUB_COLORS };
    const parsed = JSON.parse(raw) as Partial<ClubColorConfig>;
    return {
      appAccent: normalizeHex(parsed.appAccent, DEFAULT_CLUB_COLORS.appAccent),
      teamAColor: normalizeHex(
        parsed.teamAColor,
        DEFAULT_CLUB_COLORS.teamAColor
      ),
      teamBColor: normalizeHex(
        parsed.teamBColor,
        DEFAULT_CLUB_COLORS.teamBColor
      ),
    };
  } catch {
    return { ...DEFAULT_CLUB_COLORS };
  }
}

export function saveDefaultClubColors(
  config: ClubColorConfig
): ClubColorConfig {
  const clean: ClubColorConfig = {
    appAccent: normalizeHex(config.appAccent, DEFAULT_CLUB_COLORS.appAccent),
    teamAColor: normalizeHex(config.teamAColor, DEFAULT_CLUB_COLORS.teamAColor),
    teamBColor: normalizeHex(config.teamBColor, DEFAULT_CLUB_COLORS.teamBColor),
  };
  try {
    localStorage.setItem(CLUB_COLORS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota / private mode errors
  }
  return clean;
}

export function resetDefaultClubColors(): ClubColorConfig {
  try {
    localStorage.removeItem(CLUB_COLORS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_CLUB_COLORS };
}

/**
 * Applies app-level CSS custom properties on <html> so the entire workspace UI chrome
 * updates live when the user changes their club accent or team colors.
 */
export function applyAppColorCssVars(config: ClubColorConfig): void {
  if (typeof document === 'undefined') return;
  const accent = normalizeHex(config.appAccent, DEFAULT_CLUB_COLORS.appAccent);
  const teamA = normalizeHex(config.teamAColor, DEFAULT_CLUB_COLORS.teamAColor);
  const teamB = normalizeHex(config.teamBColor, DEFAULT_CLUB_COLORS.teamBColor);

  const root = document.documentElement.style;
  root.setProperty('--cs-accent', accent);
  root.setProperty('--cs-accent-hover', darkenHex(accent, 0.16));
  root.setProperty('--cs-accent-text', getContrastText(accent));
  root.setProperty('--cs-accent-soft', hexToRgba(accent, 0.1));
  root.setProperty('--cs-accent-soft-strong', hexToRgba(accent, 0.18));
  root.setProperty('--cs-accent-border', hexToRgba(accent, 0.45));
  root.setProperty('--cs-grid-dark-accent', hexToRgba(accent, 0.12));
  root.setProperty('--cs-grid-subtle-dark-accent', hexToRgba(accent, 0.065));
  root.setProperty('--cs-team-a', teamA);
  root.setProperty('--cs-team-a-text', getContrastText(teamA));
  root.setProperty('--cs-team-b', teamB);
  root.setProperty('--cs-team-b-text', getContrastText(teamB));

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', accent);
  }
}
