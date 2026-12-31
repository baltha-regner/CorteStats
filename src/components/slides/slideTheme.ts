import type { ThemeMode } from '../../types';
import {
  DEFAULT_CLUB_COLORS,
  getContrastText,
  getReadableAccentOnBg,
  getTintBg,
  getVisibleBorder,
  hexToRgba,
  isLightColor,
  isVeryDarkColor,
  normalizeHex,
  type ClubColorConfig,
} from '../../utils/themePalette';

export interface SlidePalette {
  exportBg: string;
  gridClass: 'blueprint-grid' | 'blueprint-grid-dark';
  cardBg: string;
  subCardBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderStrong: string;
  borderMedium: string;
  borderLight: string;
  trackBg: string;
  barStroke: string;
  badgeBg: string;
  pitchBg: string;
  pitchLine: string;
  teamATotalBg: string;
  teamBTotalBg: string;
  greenTintBg: string;
  pcMissedBg: string;
  pcMissedBorder: string;
  pcMissedText: string;
  parityBg: string;
  parityText: string;
  dividerBg: string;
  // Dynamic brand & team colors (explicit hex/rgba for html-to-image reliability)
  accent: string;
  accentText: string;
  accentReadable: string;
  accentGridLine: string;
  teamA: string;
  teamATextOnFill: string;
  teamAReadable: string;
  teamABorder: string;
  teamAIsLight: boolean;
  teamAIsVeryDark: boolean;
  teamB: string;
  teamBTextOnFill: string;
  teamBReadable: string;
  teamBBorder: string;
  teamBIsLight: boolean;
  teamBIsVeryDark: boolean;
}

const LIGHT_BASE = {
  exportBg: '#F4F6F8',
  gridClass: 'blueprint-grid' as const,
  cardBg: '#FFFFFF',
  subCardBg: '#F8FAFC',
  textPrimary: '#1A0B0D',
  textSecondary: 'rgba(42, 21, 24, 0.72)',
  textMuted: 'rgba(26, 11, 13, 0.5)',
  borderStrong: '#1A0B0D',
  borderMedium: 'rgba(26, 11, 13, 0.28)',
  borderLight: 'rgba(26, 11, 13, 0.14)',
  trackBg: 'rgba(26, 11, 13, 0.09)',
  barStroke: '#1A0B0D',
  badgeBg: '#F8FAFC',
  pitchBg: '#F4F6F8',
  pitchLine: '#1A0B0D',
  greenTintBg: 'rgba(34, 197, 94, 0.14)',
  pcMissedBg: '#F4F6F8',
  pcMissedBorder: 'rgba(26, 11, 13, 0.28)',
  pcMissedText: 'rgba(26, 11, 13, 0.48)',
  parityBg: '#F4F6F8',
  parityText: '#1A0B0D',
  dividerBg: '#FFFFFF',
};

const DARK_BASE = {
  exportBg: '#120709',
  gridClass: 'blueprint-grid-dark' as const,
  cardBg: '#1C0D10',
  subCardBg: '#14090B',
  textPrimary: '#F8FAFC',
  textSecondary: 'rgba(241, 245, 249, 0.78)',
  textMuted: 'rgba(203, 213, 225, 0.65)',
  borderStrong: 'rgba(248, 250, 252, 0.78)',
  borderMedium: 'rgba(241, 245, 249, 0.28)',
  borderLight: 'rgba(241, 245, 249, 0.14)',
  trackBg: 'rgba(248, 250, 252, 0.1)',
  barStroke: '#F8FAFC',
  badgeBg: '#1C0D10',
  pitchBg: '#14090B',
  pitchLine: '#F1F5F9',
  greenTintBg: 'rgba(34, 197, 94, 0.18)',
  pcMissedBg: '#14090B',
  pcMissedBorder: 'rgba(203, 213, 225, 0.35)',
  pcMissedText: 'rgba(226, 232, 240, 0.65)',
  parityBg: '#2B181C',
  parityText: '#F8FAFC',
  dividerBg: '#1C0D10',
};

export function getSlidePalette(
  theme: ThemeMode,
  colors?: Partial<ClubColorConfig>
): SlidePalette {
  const base = theme === 'dark' ? DARK_BASE : LIGHT_BASE;

  const accent = normalizeHex(
    colors?.appAccent,
    DEFAULT_CLUB_COLORS.appAccent
  );
  const teamA = normalizeHex(
    colors?.teamAColor,
    DEFAULT_CLUB_COLORS.teamAColor
  );
  const teamB = normalizeHex(
    colors?.teamBColor,
    DEFAULT_CLUB_COLORS.teamBColor
  );

  return {
    ...base,
    teamATotalBg: getTintBg(teamA, theme),
    teamBTotalBg: getTintBg(teamB, theme),
    accent,
    accentText: getContrastText(accent),
    accentReadable: getReadableAccentOnBg(accent, theme),
    accentGridLine: hexToRgba(accent, 0.12),
    teamA,
    teamATextOnFill: getContrastText(teamA),
    teamAReadable: getReadableAccentOnBg(teamA, theme),
    teamABorder: getVisibleBorder(teamA, theme),
    teamAIsLight: isLightColor(teamA),
    teamAIsVeryDark: isVeryDarkColor(teamA),
    teamB,
    teamBTextOnFill: getContrastText(teamB),
    teamBReadable: getReadableAccentOnBg(teamB, theme),
    teamBBorder: getVisibleBorder(teamB, theme),
    teamBIsLight: isLightColor(teamB),
    teamBIsVeryDark: isVeryDarkColor(teamB),
  };
}
