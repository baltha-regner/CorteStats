import type { ThemeMode } from '../../types';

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
}

const LIGHT_PALETTE: SlidePalette = {
  exportBg: '#F4F6F8',
  gridClass: 'blueprint-grid',
  cardBg: '#F8FAFC',
  subCardBg: '#F4F6F8',
  textPrimary: '#0A192F',
  textSecondary: 'rgba(15, 23, 42, 0.68)',
  textMuted: 'rgba(10, 25, 47, 0.48)',
  borderStrong: '#0A192F',
  borderMedium: 'rgba(10, 25, 47, 0.28)',
  borderLight: 'rgba(10, 25, 47, 0.14)',
  trackBg: 'rgba(10, 25, 47, 0.09)',
  barStroke: '#0A192F',
  badgeBg: '#F8FAFC',
  pitchBg: '#F4F6F8',
  pitchLine: '#0A192F',
  teamATotalBg: 'rgba(56, 189, 248, 0.16)',
  teamBTotalBg: 'rgba(239, 68, 68, 0.16)',
  greenTintBg: 'rgba(34, 197, 94, 0.14)',
  pcMissedBg: '#F4F6F8',
  pcMissedBorder: 'rgba(10, 25, 47, 0.28)',
  pcMissedText: 'rgba(10, 25, 47, 0.48)',
  parityBg: '#F4F6F8',
  parityText: '#0F172A',
  dividerBg: '#F8FAFC',
};

const DARK_PALETTE: SlidePalette = {
  exportBg: '#0A192F',
  gridClass: 'blueprint-grid-dark',
  cardBg: '#0F1E36',
  subCardBg: '#091426',
  textPrimary: '#F8FAFC',
  textSecondary: 'rgba(226, 232, 240, 0.78)',
  textMuted: 'rgba(148, 163, 184, 0.68)',
  borderStrong: 'rgba(248, 250, 252, 0.75)',
  borderMedium: 'rgba(148, 163, 184, 0.30)',
  borderLight: 'rgba(148, 163, 184, 0.16)',
  trackBg: 'rgba(248, 250, 252, 0.10)',
  barStroke: '#F8FAFC',
  badgeBg: '#0F1E36',
  pitchBg: '#091426',
  pitchLine: '#E2E8F0',
  teamATotalBg: 'rgba(56, 189, 248, 0.22)',
  teamBTotalBg: 'rgba(239, 68, 68, 0.24)',
  greenTintBg: 'rgba(34, 197, 94, 0.18)',
  pcMissedBg: '#091426',
  pcMissedBorder: 'rgba(148, 163, 184, 0.35)',
  pcMissedText: 'rgba(203, 213, 225, 0.65)',
  parityBg: '#1E293B',
  parityText: '#F8FAFC',
  dividerBg: '#0F1E36',
};

export function getSlidePalette(theme: ThemeMode): SlidePalette {
  return theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
