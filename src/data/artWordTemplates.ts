import type { ArtWordTemplateId, FontOptionId, TextSlot } from '../types';

export interface ArtWordTemplate {
  id: ArtWordTemplateId;
  name: string;
  subtitle: string;
  sample: string;
  fontId: FontOptionId;
  color: string;
  accentColor: string;
  rimColor: string;
  letterColors?: string[];
  rotation: number;
  letterSpacing: number;
  curve: number;
  depth: number;
  showDecor: boolean;
  previewBg: string;
}

export const ART_WORD_TEMPLATES: ArtWordTemplate[] = [
  {
    id: 'bubble-retro',
    name: 'Bubble Retro',
    subtitle: 'Tebal biru-oranye ceria',
    sample: 'ceria',
    fontId: 'titan',
    color: '#FF6B00',
    accentColor: '#0F3D8A',
    rimColor: '#FF6B00',
    rotation: 0,
    letterSpacing: -1,
    curve: 0,
    depth: 18,
    showDecor: true,
    previewBg: '#FEF3DC',
  },
  {
    id: 'munch-ribbon',
    name: 'Swoosh Meriah',
    subtitle: 'Miring putih outline merah',
    sample: 'Hebat!',
    fontId: 'chewy',
    color: '#FFFFFF',
    accentColor: '#DC141C',
    rimColor: '#FACC15',
    rotation: -6,
    letterSpacing: 1,
    curve: 0,
    depth: 16,
    showDecor: true,
    previewBg: '#FFF1F2',
  },
  {
    id: 'super-3d',
    name: 'Super 3D',
    subtitle: 'Blok 3D kuning + bintang',
    sample: 'JUARA',
    fontId: 'luckiest',
    color: '#FFD000',
    accentColor: '#0F172A',
    rimColor: '#FFFFFF',
    rotation: -3,
    letterSpacing: 2,
    curve: 0,
    depth: 16,
    showDecor: true,
    previewBg: '#FDE047',
  },
  {
    id: 'playful-cloud',
    name: 'Cloud Warna',
    subtitle: 'Huruf pelangi & awan putih',
    sample: 'Sholeh',
    fontId: 'fredoka',
    color: '#0284C7',
    accentColor: '#FFFFFF',
    rimColor: '#F97316',
    letterColors: ['#0284C7', '#FACC15', '#F97316'],
    rotation: -2,
    letterSpacing: 2,
    curve: 0,
    depth: 20,
    showDecor: true,
    previewBg: '#FF7000',
  },
  {
    id: 'picnic-cutout',
    name: 'Picnic Ceria',
    subtitle: 'Huruf warna & bintang',
    sample: 'Seru!',
    fontId: 'baloo',
    color: '#EF4444',
    accentColor: '#2563EB',
    rimColor: '#F59E0B',
    letterColors: ['#EF4444', '#2563EB', '#F59E0B'],
    rotation: 0,
    letterSpacing: 2,
    curve: 12,
    depth: 6,
    showDecor: true,
    previewBg: '#FEF7EC',
  },
  {
    id: 'killside-3d',
    name: 'Pop Street 3D',
    subtitle: 'Oranye 3D tegas berbingkai',
    sample: 'KEREN',
    fontId: 'luckiest',
    color: '#FF4D00',
    accentColor: '#111827',
    rimColor: '#FFFFFF',
    rotation: -5,
    letterSpacing: 2,
    curve: 0,
    depth: 18,
    showDecor: false,
    previewBg: '#F1F5F9',
  },
  {
    id: 'dot-splash',
    name: 'Splash Dots',
    subtitle: 'Huruf playful + titik putih',
    sample: 'HAPPY',
    fontId: 'chewy',
    color: '#FACC15',
    accentColor: '#34D399',
    rimColor: '#FFFFFF',
    letterColors: ['#34D399', '#FACC15', '#FB923C'],
    rotation: 0,
    letterSpacing: 2,
    curve: 8,
    depth: 8,
    showDecor: true,
    previewBg: '#2C6396',
  },
  {
    id: 'paper-cut',
    name: 'Paper Cut',
    subtitle: 'Potong kertas & doodle',
    sample: 'STAR',
    fontId: 'titan',
    color: '#E8B929',
    accentColor: '#F36F9D',
    rimColor: '#0FB8A3',
    letterColors: ['#E8B929', '#F36F9D', '#0FB8A3', '#98C47E', '#929BE6', '#E87F24'],
    rotation: 0,
    letterSpacing: 6,
    curve: 0,
    depth: 8,
    showDecor: true,
    previewBg: '#F9F3EC',
  },
];

export function getArtWordTemplateById(id: string): ArtWordTemplate | undefined {
  return ART_WORD_TEMPLATES.find((t) => t.id === id);
}

/**
 * Convert an Art-Word preset into a partial TextSlot patch cleanly.
 */
export function buildArtWordPatch(tpl: ArtWordTemplate): Partial<TextSlot> {
  return {
    stylePreset: tpl.id,
    fontId: tpl.fontId,
    color: tpl.color,
    accentColor: tpl.accentColor,
    rimColor: tpl.rimColor,
    letterColors: tpl.letterColors ? [...tpl.letterColors] : undefined,
    rotation: tpl.rotation,
    letterSpacing: tpl.letterSpacing,
    curve: tpl.curve,
    depth: tpl.depth,
    showDecor: tpl.showDecor,
    bold: true,
  };
}
