export type AspectRatio = '3:4' | '1:1' | '9:16';

export type PhotoShape =
  | 'circle'
  | 'arch'
  | 'star8'
  | 'cloud'
  | 'heart'
  | 'rounded';

export type PhotoPlacementMode = 'shape' | 'background';

export type PhotoFilter = 'none' | 'bright' | 'warm' | 'vivid' | 'soft';

export type TextStylePreset =
  | 'clean'
  | 'outline'
  | 'shadow'
  | 'ribbon'
  | 'badge'
  | 'bubble-retro'
  | 'munch-ribbon'
  | 'super-3d'
  | 'playful-cloud'
  | 'picnic-cutout'
  | 'killside-3d'
  | 'dot-splash'
  | 'paper-cut';

export type ArtWordTemplateId =
  | 'bubble-retro'
  | 'munch-ribbon'
  | 'super-3d'
  | 'playful-cloud'
  | 'picnic-cutout'
  | 'killside-3d'
  | 'dot-splash'
  | 'paper-cut';

export type EditorTab = 'template' | 'foto' | 'teks' | 'stiker' | 'custom';

export type FontOptionId =
  | 'fredoka'
  | 'titan'
  | 'luckiest'
  | 'baloo'
  | 'nunito'
  | 'quicksand'
  | 'pacifico'
  | 'chewy';

export interface FontOption {
  id: FontOptionId;
  label: string;
  family: string;
  sample: string;
}

export interface PhotoTransform {
  /** Normalized offset X relative to canvas width (-1..1) */
  x: number;
  /** Normalized offset Y relative to canvas height (-1..1) */
  y: number;
  /** Zoom multiplier (0.4..4) */
  scale: number;
  /** Rotation in degrees (-180..180) */
  rotation: number;
}

export interface TextSlot {
  id: 'primary' | 'secondary';
  label: string;
  visible: boolean;
  text: string;
  fontId: FontOptionId;
  size: number; // Logical px at 1080 base width
  color: string;
  accentColor: string;
  /** Optional rim/halo/3D outer color for Art-Word presets */
  rimColor?: string;
  stylePreset: TextStylePreset;
  /** Normalized X center (0..1) */
  x: number;
  /** Normalized Y center (0..1) */
  y: number;
  bold: boolean;
  /** Optional tilt angle in degrees (-30..30) */
  rotation?: number;
  /** Optional letter spacing in logical px (-4..18) */
  letterSpacing?: number;
  /** Optional curve arc (-100..100, positive arches upward) */
  curve?: number;
  /** Optional outline stroke or 3D extrusion depth (0..30) */
  depth?: number;
  /** Toggle decorative stars, dots, rays, or swoosh underline */
  showDecor?: boolean;
  /** Multi-color per-letter fill palette (for Playful Cloud & Picnic Cutout) */
  letterColors?: string[];
}

export interface StickerItem {
  uid: string;
  stickerId: string;
  /** Normalized X center (0..1) */
  x: number;
  /** Normalized Y center (0..1) */
  y: number;
  /** Size multiplier relative to 180px base sticker size */
  scale: number;
  /** Rotation in degrees */
  rotation: number;
}

export interface RatioLayoutPreset {
  shapeScale: number;
  shapeYOffset: number;
  primaryText: { x: number; y: number; size: number };
  secondaryText: { x: number; y: number; size: number };
}

export interface TwibbonTemplate {
  id: string;
  name: string;
  category: string;
  group: 'baru' | 'ramadhan' | 'event' | 'sekolah';
  imageUrl: string;
  nativeRatio: AspectRatio;
  topBgColor: string;
  bottomBgColor: string;
  sideBorderColor: string;
  defaultShape: PhotoShape;
  defaultShapeScale: number;
  defaultShapeYOffset: number;
  cutoutCenterX?: number;
  accentColor: string;
  secondaryColor: string;
  ringColor: string;
  defaultPrimaryText: string;
  defaultSecondaryText: string;
  defaultTextColor: string;
  defaultTextAccent: string;
  defaultPrimaryFont: FontOptionId;
  defaultSecondaryFont: FontOptionId;
  defaultPrimaryStyle: TextStylePreset;
  defaultSecondaryStyle: TextStylePreset;
  /** Mask cutout preset matching the artwork's blank center */
  cutoutKind: 'circle' | 'rounded-rect' | 'arch';
  /** Smart adaptive layout presets for 3:4, 1:1, and 9:16 */
  ratioPresets: Record<AspectRatio, RatioLayoutPreset>;
  /** Optional split fraction for adaptive vertical band extension (0.38..0.52) */
  splitFraction?: number;
}

export type CustomFrameMode = 'template' | 'paint' | 'imported';

export interface CustomFrameConfig {
  mode: CustomFrameMode;
  importedFrameUrl: string | null;
  importedFrameName: string | null;
  paletteId: string;
  ringThickness: number; // 0..28 logical px
  showDots: boolean;
  overlayOpacity: number; // 0.5..1 in background mode
  shapeScale: number; // 0.52..0.86
  shapeYOffset: number; // -0.15..0.15
}

export interface TwibbonProject {
  id: string;
  title: string;
  updatedAt: number;
  aspectRatio: AspectRatio;
  templateId: string;
  photoUrl: string | null;
  photoFilter: PhotoFilter;
  photoMode: PhotoPlacementMode;
  photoShape: PhotoShape;
  photoTransform: PhotoTransform;
  textSlots: [TextSlot, TextSlot];
  stickers: StickerItem[];
  customFrame: CustomFrameConfig;
  thumbnailUrl?: string;
}

export interface PaintPalette {
  id: string;
  name: string;
  colors: [string, string, string, string];
  ringColor: string;
  bgColor: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface TextBoundsRect {
  id: 'primary' | 'secondary';
  x: number;
  y: number;
  width: number;
  height: number;
}
