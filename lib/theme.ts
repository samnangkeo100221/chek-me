import { ThemeMode } from './types';

export const THEME_STORAGE_KEY = 'chak_mey_pos_theme_v1';

export interface ThemeChartPalette {
  axisTick: string;
  gridStroke: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipSubText: string;
  revenueBar: string;
  revenueBarHover: string;
  profitBar: string;
  profitBarHover: string;
  seriesColors: string[];
}

export interface ThemeDefinition {
  id: ThemeMode;
  order: number;
  labelKm: string;
  shortLabelKm: string;
  labelEn: string;
  descriptionKm: string;
  htmlClasses: string[];
  isDark: boolean;
  swatches: [string, string, string, string];
  chart: ThemeChartPalette;
}

export const THEME_LIST: ThemeDefinition[] = [
  {
    id: 'light',
    order: 1,
    labelKm: '១. ទឹកកក',
    shortLabelKm: 'ទឹកកក',
    labelEn: 'Arctic Frost',
    descriptionKm: 'ពណ៌ខៀវទឹកកកត្រជាក់ភ្នែក ជាមួយកាត 3D Frost',
    htmlClasses: ['dark', 'theme-frost'],
    isDark: true,
    swatches: ['#13283d', '#1b2f40', '#58a4d6', '#84c2e8'],
    chart: {
      axisTick: '#89abc4',
      gridStroke: 'rgba(159, 206, 238, 0.16)',
      tooltipBg: '#101d29',
      tooltipBorder: '#2e4d67',
      tooltipText: '#f2f8fc',
      tooltipSubText: '#89abc4',
      revenueBar: '#58a4d6',
      revenueBarHover: '#84c2e8',
      profitBar: '#34d399',
      profitBarHover: '#6ee7b7',
      seriesColors: ['#58a4d6', '#34d399', '#e0b179', '#fb7185', '#84c2e8'],
    },
  },
  {
    id: 'classic',
    order: 2,
    labelKm: '២. ក្លាស៊ីកមេឃស្រទន់',
    shortLabelKm: 'ក្លាស៊ីក',
    labelEn: 'Sky-Azure',
    descriptionKm: 'ផ្ទៃភ្លឺមេឃស្រទន់ ស្អាតច្បាស់ និងងាយស្រួលអាន',
    htmlClasses: ['theme-classic'],
    isDark: false,
    swatches: ['#ebf2fc', '#ffffff', '#357cf4', '#1f8250'],
    chart: {
      axisTick: '#5e7596',
      gridStroke: '#dbe7f8',
      tooltipBg: '#ffffff',
      tooltipBorder: '#c5d8f3',
      tooltipText: '#0f203a',
      tooltipSubText: '#5e7596',
      revenueBar: '#357cf4',
      revenueBarHover: '#195cd4',
      profitBar: '#1f8250',
      profitBarHover: '#166534',
      seriesColors: ['#357cf4', '#1f8250', '#c26a19', '#cc3a52', '#5d97fb'],
    },
  },
  {
    id: 'dark',
    order: 3,
    labelKm: '៣. រាត្រីពណ៌ស្វាយ',
    shortLabelKm: 'រាត្រីស្វាយ',
    labelEn: 'Obsidian & Gold',
    descriptionKm: 'ផ្ទៃខ្មៅប្រណីត Obsidian ជាមួយពណ៌មាស Imperial Gold',
    htmlClasses: ['dark', 'theme-midnight'],
    isDark: true,
    swatches: ['#090b10', '#12161f', '#f0c04a', '#4ade80'],
    chart: {
      axisTick: '#989488',
      gridStroke: 'rgba(240, 192, 74, 0.14)',
      tooltipBg: '#12161f',
      tooltipBorder: 'rgba(240, 192, 74, 0.35)',
      tooltipText: '#f4f2ec',
      tooltipSubText: '#989488',
      revenueBar: '#f0c04a',
      revenueBarHover: '#f8de8c',
      profitBar: '#4ade80',
      profitBarHover: '#86efac',
      seriesColors: ['#f0c04a', '#4ade80', '#fbbf24', '#f87171', '#e2ad2a'],
    },
  },
  {
    id: 'aura',
    order: 4,
    labelKm: '៤. ឡាវេនឌ័រទន់',
    shortLabelKm: 'ឡាវេនឌ័រ',
    labelEn: 'Iridescent Glass',
    descriptionKm: 'កញ្ចក់ស្រទន់ពណ៌ផ្កាឡាវេនឌ័រ Peach-Orchid Neo-Glass',
    htmlClasses: ['theme-aura'],
    isDark: false,
    swatches: ['#efeaf9', '#ffffff', '#8274f8', '#e489d3'],
    chart: {
      axisTick: '#686186',
      gridStroke: '#e6dff9',
      tooltipBg: 'rgba(255, 255, 255, 0.96)',
      tooltipBorder: '#d5cbf4',
      tooltipText: '#1d1c35',
      tooltipSubText: '#686186',
      revenueBar: '#8274f8',
      revenueBarHover: '#6f5ef0',
      profitBar: '#258e5a',
      profitBarHover: '#1f7a4d',
      seriesColors: ['#8274f8', '#e489d3', '#4690f7', '#258e5a', '#c46822'],
    },
  },
];

export const THEME_MAP: Record<ThemeMode, ThemeDefinition> = {
  light: THEME_LIST[0],
  classic: THEME_LIST[1],
  dark: THEME_LIST[2],
  aura: THEME_LIST[3],
};

export const ALL_THEME_CLASSES = ['dark', 'theme-frost', 'theme-classic', 'theme-midnight', 'theme-aura'];

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'classic' || value === 'dark' || value === 'aura';
}

export function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  ALL_THEME_CLASSES.forEach((cls) => html.classList.remove(cls));
  const def = THEME_MAP[mode] || THEME_MAP.dark;
  def.htmlClasses.forEach((cls) => html.classList.add(cls));
  html.setAttribute('data-theme', mode);
}

export function getSavedThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeMode(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}
