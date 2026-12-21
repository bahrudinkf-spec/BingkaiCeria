import type {
  AspectRatio,
  CustomFrameConfig,
  FontOptionId,
  PhotoFilter,
  PhotoPlacementMode,
  PhotoShape,
  StickerItem,
  TextSlot,
  TextStylePreset,
  TwibbonProject,
} from '../types';

const SHARE_ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]{6,64}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{3,8}$/;
const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|webp);base64,/;

const ALLOWED_RATIOS: AspectRatio[] = ['3:4', '1:1', '9:16'];
const ALLOWED_FILTERS: PhotoFilter[] = ['none', 'bright', 'warm', 'vivid', 'soft'];
const ALLOWED_MODES: PhotoPlacementMode[] = ['shape', 'background'];
const ALLOWED_SHAPES: PhotoShape[] = ['circle', 'arch', 'star8', 'cloud', 'heart', 'rounded'];
const ALLOWED_FONTS: FontOptionId[] = [
  'fredoka',
  'titan',
  'luckiest',
  'baloo',
  'nunito',
  'quicksand',
  'pacifico',
  'chewy',
];
const ALLOWED_STYLES: TextStylePreset[] = [
  'clean',
  'outline',
  'shadow',
  'ribbon',
  'badge',
  'bubble-retro',
  'munch-ribbon',
  'super-3d',
  'playful-cloud',
  'picnic-cutout',
  'killside-3d',
  'dot-splash',
  'paper-cut',
];

export const INVITATION_PRESETS = [
  {
    id: 'ramadhan',
    label: 'Ramadhan',
    text: (title: string) =>
      `Yuk sambut ${title} dengan penuh ceria! Pasang fotomu langsung di twibbon ini tanpa login, tinggal klik & simpan 👇`,
  },
  {
    id: 'sekolah',
    label: 'Sekolah / TPA',
    text: (title: string) =>
      `Assalamu'alaikum! Ayah/Bunda & teman-teman, yuk ikut ramaikan ${title}. Pakai twibbon keren ini langsung dari HP tanpa login 👇`,
  },
  {
    id: 'khitan',
    label: 'Khitan & Syukur',
    text: (title: string) =>
      `Alhamdulillah! Mari bagikan kebahagiaan ${title} dengan bingkai foto ceria ini. Tinggal tambah foto & unduh 👇`,
  },
  {
    id: 'event',
    label: 'Acara Umum',
    text: (title: string) =>
      `Halo semuanya! Yuk pakai twibbon spesial ${title} sekarang. Mudah banget, tanpa login, langsung jadi dalam hitungan detik 👇`,
  },
] as const;

export function generateShareId(length = 10): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let id = 'bc';
  for (let i = 0; i < length - 2; i += 1) {
    id += SHARE_ID_CHARS[bytes[i] % SHARE_ID_CHARS.length];
  }
  return id;
}

export function isValidShareId(id: string | null | undefined): id is string {
  return typeof id === 'string' && SAFE_ID_REGEX.test(id);
}

export function getShareIdFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('t');
    return isValidShareId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function buildTemplateShareUrl(
  shareId: string,
  origin?: string,
  pathname?: string
): string {
  const baseOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://bingkaiceria.app');
  const basePath =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const url = new URL(basePath, baseOrigin);
  url.search = '';
  url.searchParams.set('t', shareId);
  return url.toString();
}

export function buildDefaultInvitation(title: string, templateId = ''): string {
  const cleanTitle = (title || 'Kegiatan Ceria').trim();
  const lower = `${cleanTitle} ${templateId}`.toLowerCase();
  if (lower.includes('ramadh') || lower.includes('puasa') || lower.includes('lebar') || lower.includes('fitri')) {
    return INVITATION_PRESETS[0].text(cleanTitle);
  }
  if (lower.includes('khitan')) {
    return INVITATION_PRESETS[2].text(cleanTitle);
  }
  if (lower.includes('sdit') || lower.includes('tpa') || lower.includes('mengaji') || lower.includes('anak')) {
    return INVITATION_PRESETS[1].text(cleanTitle);
  }
  return INVITATION_PRESETS[3].text(cleanTitle);
}

export function formatWhatsAppText(
  title: string,
  invitation: string,
  shareUrl: string
): string {
  const cleanTitle = (title || 'BingkaiCeria').trim();
  const cleanInvite = (invitation || buildDefaultInvitation(cleanTitle)).trim();
  const parts = [`*${cleanTitle}*`, '', cleanInvite];
  if (shareUrl) {
    parts.push('', shareUrl);
  }
  parts.push('', '_Dibuat di BingkaiCeria — Link Privat Tanpa Login_');
  return parts.join('\n');
}

export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function clampNum(value: number, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value * 1000) / 1000));
}

function safeHex(value: string | undefined, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function safeSlugId(value: string | undefined, fallback: string): string {
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 64);
    if (cleaned.length >= 1) return cleaned;
  }
  return fallback;
}

function sanitizeTextSlot(slot: TextSlot, expectedId: 'primary' | 'secondary'): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: expectedId,
    label: (slot.label || (expectedId === 'primary' ? 'Teks Utama' : 'Teks Kedua')).slice(0, 40),
    visible: Boolean(slot.visible),
    text: (slot.text || '').slice(0, 60),
    fontId: ALLOWED_FONTS.includes(slot.fontId) ? slot.fontId : 'fredoka',
    size: clampNum(slot.size, 16, 140, 56),
    color: safeHex(slot.color, '#FFFFFF'),
    accentColor: safeHex(slot.accentColor, '#0D9488'),
    stylePreset: ALLOWED_STYLES.includes(slot.stylePreset) ? slot.stylePreset : 'outline',
    x: clampNum(slot.x, 0, 1, 0.5),
    y: clampNum(slot.y, 0, 1, expectedId === 'primary' ? 0.14 : 0.86),
    bold: Boolean(slot.bold),
  };

  if (slot.rimColor && HEX_COLOR_REGEX.test(slot.rimColor.trim())) {
    clean.rimColor = slot.rimColor.trim();
  }
  if (typeof slot.rotation === 'number' && Number.isFinite(slot.rotation)) {
    clean.rotation = clampNum(slot.rotation, -45, 45, 0);
  }
  if (typeof slot.letterSpacing === 'number' && Number.isFinite(slot.letterSpacing)) {
    clean.letterSpacing = clampNum(slot.letterSpacing, -10, 24, 0);
  }
  if (typeof slot.curve === 'number' && Number.isFinite(slot.curve)) {
    clean.curve = clampNum(slot.curve, -100, 100, 0);
  }
  if (typeof slot.depth === 'number' && Number.isFinite(slot.depth)) {
    clean.depth = clampNum(slot.depth, 0, 40, 14);
  }
  if (typeof slot.showDecor === 'boolean') {
    clean.showDecor = slot.showDecor;
  }
  if (Array.isArray(slot.letterColors) && slot.letterColors.length > 0) {
    const validColors = slot.letterColors
      .filter((c) => typeof c === 'string' && HEX_COLOR_REGEX.test(c.trim()))
      .map((c) => c.trim())
      .slice(0, 8);
    if (validColors.length > 0) {
      clean.letterColors = validColors;
    }
  }

  return clean;
}

function sanitizeSticker(st: StickerItem): Record<string, unknown> {
  return {
    uid: (st.uid || `stk_${Math.random().toString(36).slice(2, 8)}`).slice(0, 64),
    stickerId: (st.stickerId || 'star-sparkle').slice(0, 64),
    x: clampNum(st.x, 0, 1, 0.5),
    y: clampNum(st.y, 0, 1, 0.5),
    scale: clampNum(st.scale, 0.2, 4.0, 0.9),
    rotation: clampNum(st.rotation, -360, 360, 0),
  };
}

export interface SerializedSharedTemplate {
  id: string;
  title: string;
  aspectRatio: AspectRatio;
  templateId: string;
  photoFilter: PhotoFilter;
  photoMode: PhotoPlacementMode;
  photoShape: PhotoShape;
  photoTransform: { x: number; y: number; scale: number; rotation: number };
  textSlots: [Record<string, unknown>, Record<string, unknown>];
  stickers: Record<string, unknown>[];
  customFrame: {
    mode: CustomFrameConfig['mode'];
    importedFrameName: string | null;
    paletteId: string;
    ringThickness: number;
    showDots: boolean;
    overlayOpacity: number;
    shapeScale: number;
    shapeYOffset: number;
    hasCustomImage: boolean;
    hasSharedPhoto: boolean;
  };
  shareMessage: string;
  thumbnailData: string;
}

/**
 * Normalize & clamp a TwibbonProject into a strict schema-safe Firestore payload
 * with zero shadow fields and guaranteed validation synchronicity.
 */
export function sanitizeProjectForCloud(
  project: TwibbonProject,
  shareId: string,
  shareMessage: string,
  thumbnailData: string,
  hasCustomImage: boolean,
  hasSharedPhoto: boolean
): SerializedSharedTemplate {
  const safeTitle = (project.title || 'Bingkai Ceria').trim().slice(0, 60) || 'Bingkai Ceria';
  const safeThumb =
    thumbnailData &&
    thumbnailData.length <= 65000 &&
    DATA_IMAGE_REGEX.test(thumbnailData)
      ? thumbnailData
      : '';

  return {
    id: shareId,
    title: safeTitle,
    aspectRatio: ALLOWED_RATIOS.includes(project.aspectRatio) ? project.aspectRatio : '3:4',
    templateId: safeSlugId(project.templateId, 'lebaran-ceria'),
    photoFilter: ALLOWED_FILTERS.includes(project.photoFilter) ? project.photoFilter : 'none',
    photoMode: ALLOWED_MODES.includes(project.photoMode) ? project.photoMode : 'shape',
    photoShape: ALLOWED_SHAPES.includes(project.photoShape) ? project.photoShape : 'circle',
    photoTransform: {
      x: clampNum(project.photoTransform.x, -2.5, 2.5, 0),
      y: clampNum(project.photoTransform.y, -2.5, 2.5, 0),
      scale: clampNum(project.photoTransform.scale, 0.25, 5.0, 1),
      rotation: clampNum(project.photoTransform.rotation, -360, 360, 0),
    },
    textSlots: [
      sanitizeTextSlot(project.textSlots[0], 'primary'),
      sanitizeTextSlot(project.textSlots[1], 'secondary'),
    ],
    stickers: project.stickers.slice(0, 30).map(sanitizeSticker),
    customFrame: {
      mode:
        project.customFrame.mode === 'paint' || project.customFrame.mode === 'imported'
          ? project.customFrame.mode
          : 'template',
      importedFrameName: project.customFrame.importedFrameName
        ? project.customFrame.importedFrameName.slice(0, 120)
        : null,
      paletteId: safeSlugId(project.customFrame.paletteId, 'pelangi'),
      ringThickness: clampNum(project.customFrame.ringThickness, 0, 40, 12),
      showDots: Boolean(project.customFrame.showDots),
      overlayOpacity: clampNum(project.customFrame.overlayOpacity, 0.2, 1.0, 0.92),
      shapeScale: clampNum(project.customFrame.shapeScale, 0.35, 1.0, 0.72),
      shapeYOffset: clampNum(project.customFrame.shapeYOffset, -0.35, 0.35, 0),
      hasCustomImage: Boolean(hasCustomImage),
      hasSharedPhoto: Boolean(hasSharedPhoto),
    },
    shareMessage: (shareMessage || '').trim().slice(0, 280),
    thumbnailData: safeThumb,
  };
}

export interface HydratedCloudTemplate {
  project: TwibbonProject;
  shareId: string;
  shareMessage: string;
  updatedAt: number;
  hasCustomImage: boolean;
  hasSharedPhoto: boolean;
  thumbnailData: string;
}

export function hydrateProjectFromCloud(
  raw: Record<string, unknown>,
  customFrameUrl?: string | null,
  sharedPhotoUrl?: string | null
): HydratedCloudTemplate {
  const shareId = typeof raw.id === 'string' ? raw.id : 'shared';
  const cf = (raw.customFrame ?? {}) as Record<string, unknown>;
  const pt = (raw.photoTransform ?? {}) as Record<string, unknown>;
  const ts = raw.updatedAt as { toMillis?: () => number } | number | undefined;
  const updatedAt =
    typeof ts === 'number'
      ? ts
      : ts && typeof ts.toMillis === 'function'
      ? ts.toMillis()
      : Date.now();

  const slots = Array.isArray(raw.textSlots) ? raw.textSlots : [];
  const stickers = Array.isArray(raw.stickers) ? raw.stickers : [];

  const project: TwibbonProject = {
    id: shareId,
    title: typeof raw.title === 'string' ? raw.title : 'Bingkai Ceria',
    updatedAt,
    aspectRatio: ALLOWED_RATIOS.includes(raw.aspectRatio as AspectRatio)
      ? (raw.aspectRatio as AspectRatio)
      : '3:4',
    templateId: typeof raw.templateId === 'string' ? raw.templateId : 'lebaran-ceria',
    photoUrl: sharedPhotoUrl ?? null,
    photoFilter: ALLOWED_FILTERS.includes(raw.photoFilter as PhotoFilter)
      ? (raw.photoFilter as PhotoFilter)
      : 'none',
    photoMode: ALLOWED_MODES.includes(raw.photoMode as PhotoPlacementMode)
      ? (raw.photoMode as PhotoPlacementMode)
      : 'shape',
    photoShape: ALLOWED_SHAPES.includes(raw.photoShape as PhotoShape)
      ? (raw.photoShape as PhotoShape)
      : 'circle',
    photoTransform: {
      x: typeof pt.x === 'number' ? pt.x : 0,
      y: typeof pt.y === 'number' ? pt.y : 0,
      scale: typeof pt.scale === 'number' ? pt.scale : 1,
      rotation: typeof pt.rotation === 'number' ? pt.rotation : 0,
    },
    textSlots: [
      slots[0] as TextSlot,
      slots[1] as TextSlot,
    ],
    stickers: stickers as StickerItem[],
    customFrame: {
      mode:
        cf.mode === 'paint' || (cf.mode === 'imported' && customFrameUrl)
          ? (cf.mode as CustomFrameConfig['mode'])
          : 'template',
      importedFrameUrl: customFrameUrl ?? null,
      importedFrameName:
        typeof cf.importedFrameName === 'string' ? cf.importedFrameName : null,
      paletteId: typeof cf.paletteId === 'string' ? cf.paletteId : 'pelangi',
      ringThickness: typeof cf.ringThickness === 'number' ? cf.ringThickness : 12,
      showDots: typeof cf.showDots === 'boolean' ? cf.showDots : true,
      overlayOpacity: typeof cf.overlayOpacity === 'number' ? cf.overlayOpacity : 0.92,
      shapeScale: typeof cf.shapeScale === 'number' ? cf.shapeScale : 0.72,
      shapeYOffset: typeof cf.shapeYOffset === 'number' ? cf.shapeYOffset : 0,
    },
    thumbnailUrl:
      typeof raw.thumbnailData === 'string' && raw.thumbnailData.length > 0
        ? raw.thumbnailData
        : undefined,
  };

  return {
    project,
    shareId,
    shareMessage: typeof raw.shareMessage === 'string' ? raw.shareMessage : '',
    updatedAt,
    hasCustomImage: Boolean(cf.hasCustomImage),
    hasSharedPhoto: Boolean(cf.hasSharedPhoto),
    thumbnailData: typeof raw.thumbnailData === 'string' ? raw.thumbnailData : '',
  };
}
