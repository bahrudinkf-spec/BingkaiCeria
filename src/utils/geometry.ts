import type {
  AspectRatio,
  PhotoShape,
  PhotoTransform,
  Point,
  StickerItem,
  TextBoundsRect,
} from '../types';

export interface Dimensions {
  width: number;
  height: number;
}

export interface CutoutMetrics {
  cx: number;
  cy: number;
  radius: number;
}

export interface DrawRect {
  drawWidth: number;
  drawHeight: number;
  centerX: number;
  centerY: number;
  rotationRad: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Logical high-resolution canvas dimensions for crisp PNG export.
 */
export function getCanvasDimensions(ratio: AspectRatio): Dimensions {
  switch (ratio) {
    case '1:1':
      return { width: 1080, height: 1080 };
    case '9:16':
      return { width: 1080, height: 1920 };
    case '3:4':
    default:
      return { width: 1080, height: 1440 };
  }
}

export function getAspectRatioNumeric(ratio: AspectRatio): number {
  const { width, height } = getCanvasDimensions(ratio);
  return width / height;
}

/**
 * Compute center & radius for the photo placeholder shape.
 */
export function computeCutoutMetrics(
  canvasWidth: number,
  canvasHeight: number,
  shapeScale: number,
  shapeYOffset: number
): CutoutMetrics {
  const minSide = Math.min(canvasWidth, canvasHeight);
  const clampedScale = clamp(shapeScale, 0.42, 0.92);
  const radius = (minSide * clampedScale) / 2;
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2 + canvasHeight * clamp(shapeYOffset, -0.25, 0.25);
  return { cx, cy, radius };
}

/**
 * Cover-fit image sizing inside a target box, multiplied by user zoom & offset.
 */
export function computePhotoDrawRect(
  imgWidth: number,
  imgHeight: number,
  targetBoxWidth: number,
  targetBoxHeight: number,
  targetCenterX: number,
  targetCenterY: number,
  transform: PhotoTransform
): DrawRect {
  const safeImgW = Math.max(1, imgWidth);
  const safeImgH = Math.max(1, imgHeight);
  const imgRatio = safeImgW / safeImgH;
  const boxRatio = Math.max(0.01, targetBoxWidth / Math.max(1, targetBoxHeight));

  let baseW: number;
  let baseH: number;
  if (imgRatio > boxRatio) {
    baseH = targetBoxHeight;
    baseW = targetBoxHeight * imgRatio;
  } else {
    baseW = targetBoxWidth;
    baseH = targetBoxWidth / imgRatio;
  }

  const scale = clamp(transform.scale, 0.35, 4.5);
  const drawWidth = baseW * scale;
  const drawHeight = baseH * scale;
  const centerX = targetCenterX + transform.x * targetBoxWidth;
  const centerY = targetCenterY + transform.y * targetBoxHeight;
  const rotationRad = (transform.rotation * Math.PI) / 180;

  return { drawWidth, drawHeight, centerX, centerY, rotationRad };
}

export function distanceBetween(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.hypot(dx, dy);
}

export function angleBetweenDeg(p1: Point, p2: Point): number {
  return (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
}

export function midpoint(p1: Point, p2: Point): Point {
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
}

/**
 * Normalize angle delta into [-180, 180] to avoid jumps crossing ±180°.
 */
export function normalizeAngleDelta(deltaDeg: number): number {
  let d = deltaDeg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Calculate smooth pinch-to-zoom, pan, and two-finger rotate transform.
 */
export function computePinchTransform(
  initial: PhotoTransform,
  p1Start: Point,
  p2Start: Point,
  p1Now: Point,
  p2Now: Point,
  refBoxWidth: number,
  refBoxHeight: number
): PhotoTransform {
  const startDist = Math.max(8, distanceBetween(p1Start, p2Start));
  const nowDist = Math.max(8, distanceBetween(p1Now, p2Now));
  const scaleFactor = nowDist / startDist;

  const startMid = midpoint(p1Start, p2Start);
  const nowMid = midpoint(p1Now, p2Now);

  const dxNorm = (nowMid.x - startMid.x) / Math.max(1, refBoxWidth);
  const dyNorm = (nowMid.y - startMid.y) / Math.max(1, refBoxHeight);

  const startAngle = angleBetweenDeg(p1Start, p2Start);
  const nowAngle = angleBetweenDeg(p1Now, p2Now);
  const deltaAngle = normalizeAngleDelta(nowAngle - startAngle);

  return {
    x: clamp(initial.x + dxNorm, -1.5, 1.5),
    y: clamp(initial.y + dyNorm, -1.5, 1.5),
    scale: clamp(initial.scale * scaleFactor, 0.35, 4.5),
    rotation: clamp(initial.rotation + deltaAngle, -180, 180),
  };
}

/**
 * Hit-test stickers from top-most to bottom-most accounting for rotation & scale.
 */
export function hitTestSticker(
  stickers: StickerItem[],
  px: number,
  py: number,
  canvasWidth: number,
  canvasHeight: number,
  baseStickerSize = 185
): StickerItem | null {
  for (let i = stickers.length - 1; i >= 0; i -= 1) {
    const item = stickers[i];
    const cx = item.x * canvasWidth;
    const cy = item.y * canvasHeight;
    const half = (baseStickerSize * item.scale) / 2 + 18;
    const rad = (-item.rotation * Math.PI) / 180;
    const dx = px - cx;
    const dy = py - cy;
    const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
    const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
    if (Math.abs(localX) <= half && Math.abs(localY) <= half) {
      return item;
    }
  }
  return null;
}

/**
 * Hit-test text bounding rects (top-most checked last / reversed).
 */
export function hitTestTextRects(
  rects: TextBoundsRect[],
  px: number,
  py: number,
  pad = 16
): 'primary' | 'secondary' | null {
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    const r = rects[i];
    if (
      px >= r.x - pad &&
      px <= r.x + r.width + pad &&
      py >= r.y - pad &&
      py <= r.y + r.height + pad
    ) {
      return r.id;
    }
  }
  return null;
}

export const PHOTO_SHAPE_LABELS: Record<PhotoShape, string> = {
  circle: 'Lingkaran',
  arch: 'Kubah',
  star8: 'Bintang 8',
  cloud: 'Awan',
  heart: 'Hati',
  rounded: 'Kotak',
};
