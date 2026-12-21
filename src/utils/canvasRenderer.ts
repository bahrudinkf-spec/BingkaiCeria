import { getFontFamily, getPaintPaletteById, getTemplateById, PHOTO_FILTER_OPTIONS } from '../data/templates';
import { getStickerById, stickerToDataUrl } from '../data/stickers';
import type {
  PhotoShape,
  TextBoundsRect,
  TextSlot,
  TwibbonProject,
} from '../types';
import {
  computeCutoutMetrics,
  computePhotoDrawRect,
  getCanvasDimensions,
} from './geometry';
import {
  drawArtWordLines,
  isArtWordPreset,
  measureSpacedLineWidth,
} from './artWordRenderer';

export interface RenderOptions {
  interactive?: boolean;
  selectedStickerUid?: string | null;
  selectedTextId?: 'primary' | 'secondary' | null;
  onAssetReady?: () => void;
}

export interface RenderResult {
  textRects: TextBoundsRect[];
  cutout: { cx: number; cy: number; radius: number };
}

const imageCache = new Map<string, HTMLImageElement>();
const failedUrls = new Set<string>();
const pendingUrls = new Set<string>();

// Offscreen caches so per-frame dragging/pinching runs at 60fps
const frameLayerCache = new Map<string, HTMLCanvasElement>();
let tempFrameCanvas: HTMLCanvasElement | null = null;

function getOrLoadImage(url: string, onLoad?: () => void): HTMLImageElement | null {
  if (!url || failedUrls.has(url)) return null;
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (pendingUrls.has(url)) return null;

  pendingUrls.add(url);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    pendingUrls.delete(url);
    imageCache.set(url, img);
    onLoad?.();
  };
  img.onerror = () => {
    pendingUrls.delete(url);
    failedUrls.add(url);
  };
  img.src = url;
  return null;
}

function getStickerImage(stickerId: string, onLoad?: () => void): HTMLImageElement | null {
  const def = getStickerById(stickerId);
  if (!def) return null;
  const cacheKey = `sticker:${stickerId}`;
  const cached = imageCache.get(cacheKey);
  if (cached && cached.complete && cached.naturalWidth > 0) return cached;
  if (pendingUrls.has(cacheKey)) return null;

  pendingUrls.add(cacheKey);
  const img = new Image();
  img.onload = () => {
    pendingUrls.delete(cacheKey);
    imageCache.set(cacheKey, img);
    onLoad?.();
  };
  img.onerror = () => {
    pendingUrls.delete(cacheKey);
  };
  img.src = stickerToDataUrl(def.svg);
  return null;
}

/**
 * Build crisp geometric path for each cheerful photo placeholder shape.
 */
export function buildShapePath(
  ctx: CanvasRenderingContext2D,
  shape: PhotoShape,
  cx: number,
  cy: number,
  radius: number
): void {
  ctx.beginPath();

  switch (shape) {
    case 'circle': {
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      return;
    }

    case 'rounded': {
      const side = radius * 1.88;
      const r = radius * 0.34;
      const x = cx - side / 2;
      const y = cy - side / 2;
      ctx.roundRect(x, y, side, side, r);
      ctx.closePath();
      return;
    }

    case 'arch': {
      // Classic friendly Islamic dome / archway
      const w = radius * 1.76;
      const h = radius * 1.98;
      const left = cx - w / 2;
      const right = cx + w / 2;
      const top = cy - h / 2;
      const bottom = cy + h / 2;
      const baseR = radius * 0.24;
      const shoulderY = cy - h * 0.04;

      ctx.moveTo(left, bottom - baseR);
      ctx.quadraticCurveTo(left, bottom, left + baseR, bottom);
      ctx.lineTo(right - baseR, bottom);
      ctx.quadraticCurveTo(right, bottom, right, bottom - baseR);
      ctx.lineTo(right, shoulderY);
      ctx.bezierCurveTo(right, cy - h * 0.34, cx + w * 0.24, top + h * 0.08, cx, top);
      ctx.bezierCurveTo(cx - w * 0.24, top + h * 0.08, left, cy - h * 0.34, left, shoulderY);
      ctx.closePath();
      return;
    }

    case 'star8': {
      // Rounded Rub el Hizb / 8-point playful Islamic star
      const outer = radius * 1.08;
      const inner = radius * 0.84;
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 16; i += 1) {
        const angle = (i * Math.PI) / 8 - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
      }
      const len = pts.length;
      const firstMidX = (pts[len - 1].x + pts[0].x) / 2;
      const firstMidY = (pts[len - 1].y + pts[0].y) / 2;
      ctx.moveTo(firstMidX, firstMidY);
      for (let i = 0; i < len; i += 1) {
        const curr = pts[i];
        const next = pts[(i + 1) % len];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      ctx.closePath();
      return;
    }

    case 'cloud': {
      // Smooth 10-lobe scalloped puffy cloud frame
      const lobes = 10;
      const baseR = radius * 0.92;
      const bump = radius * 0.14;
      const steps = 180;
      for (let i = 0; i <= steps; i += 1) {
        const t = (i / steps) * Math.PI * 2;
        const r = baseR + Math.abs(Math.sin((lobes * t) / 2)) * bump;
        const px = cx + Math.cos(t) * r;
        const py = cy + Math.sin(t) * r * 0.94;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      return;
    }

    case 'heart': {
      const s = radius * 1.04;
      const topY = cy - s * 0.34;
      ctx.moveTo(cx, cy + s * 0.94);
      ctx.bezierCurveTo(
        cx - s * 1.18,
        cy + s * 0.32,
        cx - s * 1.14,
        topY - s * 0.62,
        cx,
        topY + s * 0.08
      );
      ctx.bezierCurveTo(
        cx + s * 1.14,
        topY - s * 0.62,
        cx + s * 1.18,
        cy + s * 0.32,
        cx,
        cy + s * 0.94
      );
      ctx.closePath();
      return;
    }
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = width / Math.max(1, height);
  let drawW = width;
  let drawH = height;
  if (imgRatio > canvasRatio) {
    drawH = height;
    drawW = height * imgRatio;
  } else {
    drawW = width;
    drawH = width / imgRatio;
  }
  const dx = (width - drawW) / 2;
  const dy = (height - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

/**
 * Render template artwork using clean aspect-preserving cover fill so
 * illustrations keep exact proportions across 3:4, 1:1, and 9:16 with
 * zero stretching or distortion.
 */
function drawAdaptiveTemplateImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  _topBgColor: string,
  _bottomBgColor: string,
  _sideBorderColor: string,
  _splitFraction = 0.44
): void {
  drawCoverImage(ctx, img, width, height);
}

/**
 * Draw playful procedural gouache painted frame for Custom Paint mode.
 */
function drawProceduralPaintFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paletteId: string,
  shape: PhotoShape,
  cx: number,
  cy: number,
  radius: number,
  isBackgroundMode: boolean
): void {
  const palette = getPaintPaletteById(paletteId);

  if (!isBackgroundMode) {
    ctx.fillStyle = palette.bgColor;
    ctx.fillRect(0, 0, width, height);
  }

  // Cheerful diagonal & corner acrylic brush strokes
  const corners = [
    { x: 0, y: 0, color: palette.colors[0], rx: width * 0.48, ry: height * 0.24, rot: -0.35 },
    { x: width, y: 0, color: palette.colors[1], rx: width * 0.5, ry: height * 0.22, rot: 0.3 },
    { x: 0, y: height, color: palette.colors[2], rx: width * 0.52, ry: height * 0.24, rot: 0.25 },
    { x: width, y: height, color: palette.colors[3], rx: width * 0.5, ry: height * 0.25, rot: -0.28 },
    { x: width * 0.5, y: 0, color: palette.colors[2], rx: width * 0.38, ry: height * 0.14, rot: 0.08 },
    { x: width * 0.5, y: height, color: palette.colors[0], rx: width * 0.44, ry: height * 0.15, rot: -0.06 },
  ];

  for (const c of corners) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.globalAlpha = isBackgroundMode ? 0.92 : 0.95;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Outer playful brush ribbon arcs
  const ringStrokes = 4;
  for (let i = 0; i < ringStrokes; i += 1) {
    ctx.save();
    ctx.strokeStyle = palette.colors[i % palette.colors.length];
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.72;
    const startAngle = i * (Math.PI / 2) + 0.15;
    const endAngle = startAngle + Math.PI * 0.48;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 58 + (i % 2) * 26, startAngle, endAngle);
    ctx.stroke();
    ctx.restore();
  }

  // Confetti splatters around the outer border
  const seeds = [
    [0.09, 0.14, 16], [0.16, 0.08, 10], [0.88, 0.11, 18], [0.92, 0.22, 11],
    [0.08, 0.78, 17], [0.15, 0.88, 12], [0.91, 0.76, 15], [0.84, 0.89, 13],
    [0.06, 0.42, 12], [0.94, 0.46, 13], [0.12, 0.56, 9], [0.89, 0.6, 10],
    [0.24, 0.06, 9], [0.74, 0.06, 10], [0.32, 0.95, 11], [0.68, 0.94, 12],
  ];
  seeds.forEach(([sx, sy, sr], idx) => {
    ctx.save();
    ctx.fillStyle = idx % 3 === 0 ? '#FFFFFF' : palette.colors[idx % palette.colors.length];
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(sx * width, sy * height, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Top bunting flags
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.07);
  ctx.quadraticCurveTo(width * 0.5, height * 0.14, width, height * 0.07);
  ctx.stroke();
  for (let i = 1; i <= 7; i += 1) {
    const t = i / 8;
    const x = t * width;
    const y = (1 - t) * (1 - t) * (height * 0.07) + 2 * (1 - t) * t * (height * 0.14) + t * t * (height * 0.07);
    ctx.fillStyle = palette.colors[i % palette.colors.length];
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 4);
    ctx.lineTo(x + 24, y + 2);
    ctx.lineTo(x + 2, y + 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();

  // Punch cutout hole for shape mode
  if (!isBackgroundMode) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    buildShapePath(ctx, shape, cx, cy, radius);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.15);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.85, 'rgba(0,0,0,0.92)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Punch out the bright center of a generated template illustration so that
 * "Background Penuh" mode shows the user's photo cleanly framed by colorful art!
 */
function buildBackgroundCutoutFromImage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  cutoutKind: 'circle' | 'rounded-rect' | 'arch'
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';

  if (cutoutKind === 'arch') {
    ctx.filter = 'blur(12px)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    buildShapePath(ctx, 'arch', cx, cy, radius * 1.04);
    ctx.fill();
  } else if (cutoutKind === 'rounded-rect') {
    const rw = width * 0.78;
    const rh = Math.min(height * 0.66, radius * 2.18);
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.beginPath();
    ctx.roundRect(cx - rw / 2, cy - rh / 2, rw, rh, 44);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.08);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.96)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getOrBuildFrameLayer(
  project: TwibbonProject,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  onAssetReady?: () => void
): HTMLCanvasElement | null {
  const { customFrame, photoMode, photoShape, templateId } = project;
  const tpl = getTemplateById(templateId);

  const cacheKey = [
    customFrame.mode,
    templateId,
    customFrame.paletteId,
    width,
    height,
    photoMode,
    photoShape,
    Math.round(cx),
    Math.round(cy),
    Math.round(radius),
  ].join('|');

  if (customFrame.mode === 'template') {
    const img = getOrLoadImage(tpl.imageUrl, onAssetReady);
    if (!img) return null;

    const existing = frameLayerCache.get(cacheKey);
    if (existing) return existing;

    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    const lctx = layer.getContext('2d');
    if (!lctx) return null;

    drawAdaptiveTemplateImage(
      lctx,
      img,
      width,
      height,
      tpl.topBgColor,
      tpl.bottomBgColor,
      tpl.sideBorderColor,
      tpl.splitFraction ?? 0.44
    );

    if (photoMode === 'shape') {
      lctx.save();
      lctx.globalCompositeOperation = 'destination-out';
      buildShapePath(lctx, photoShape, cx, cy, radius);
      lctx.fill();
      lctx.restore();
    } else {
      buildBackgroundCutoutFromImage(lctx, width, height, cx, cy, radius, tpl.cutoutKind);
    }

    // Keep cache compact
    if (frameLayerCache.size > 24) {
      const oldestKey = frameLayerCache.keys().next().value;
      if (oldestKey) frameLayerCache.delete(oldestKey);
    }
    frameLayerCache.set(cacheKey, layer);
    return layer;
  }

  if (customFrame.mode === 'paint') {
    const existing = frameLayerCache.get(cacheKey);
    if (existing) return existing;

    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    const lctx = layer.getContext('2d');
    if (!lctx) return null;

    drawProceduralPaintFrame(
      lctx,
      width,
      height,
      customFrame.paletteId,
      photoShape,
      cx,
      cy,
      radius,
      photoMode === 'background'
    );

    if (frameLayerCache.size > 16) {
      const oldestKey = frameLayerCache.keys().next().value;
      if (oldestKey) frameLayerCache.delete(oldestKey);
    }
    frameLayerCache.set(cacheKey, layer);
    return layer;
  }

  return null;
}

function drawEmptyPlaceholder(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  accentColor: string,
  secondaryColor: string,
  isBackground: boolean
): void {
  const grad = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
  grad.addColorStop(0, '#E0F2FE');
  grad.addColorStop(0.55, '#F0FDFA');
  grad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = grad;
  if (isBackground) {
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillRect(cx - radius * 1.4, cy - radius * 1.4, radius * 2.8, radius * 2.8);
  }

  // Soft decorative clouds (separate beginPath so no stray connecting line!)
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.54, cy - radius * 0.44, radius * 0.16, 0, Math.PI * 2);
  ctx.arc(cx - radius * 0.34, cy - radius * 0.49, radius * 0.21, 0, Math.PI * 2);
  ctx.arc(cx - radius * 0.14, cy - radius * 0.44, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + radius * 0.44, cy - radius * 0.38, radius * 0.14, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.58, cy - radius * 0.34, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Gentle cartoon portrait silhouette
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.arc(cx, cy - radius * 0.14, radius * 0.23, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.42, radius * 0.4, radius * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp camera hint pill inside canvas preview
  ctx.save();
  const labelText = 'Ketuk Tambah Foto';
  ctx.font = '700 40px "Fredoka", "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(labelText).width;
  const pillW = tw + 72;
  const pillH = 76;
  const py = cy + radius * 0.04;
  ctx.shadowColor = 'rgba(60, 52, 45, 0.14)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = 'rgba(251, 246, 238, 0.96)';
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, py - pillH / 2, pillW, pillH, 38);
  ctx.fill();
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#2F2738';
  ctx.fillText(labelText, cx, py + 2);

  ctx.font = '700 28px "Nunito", sans-serif';
  ctx.fillStyle = '#5B4F69';
  ctx.fillText('Geser & cubit untuk atur foto', cx, py + 64);
  ctx.restore();
}

function drawShapeBorderRing(
  ctx: CanvasRenderingContext2D,
  shape: PhotoShape,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string,
  accentColor: string,
  thickness: number,
  showDots: boolean
): void {
  if (thickness <= 0) return;

  ctx.save();
  // Outer soft drop shadow
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  buildShapePath(ctx, shape, cx, cy, radius);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = thickness * 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Inner crisp colorful stroke
  ctx.save();
  buildShapePath(ctx, shape, cx, cy, radius + thickness * 0.6);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = Math.max(4, thickness * 0.52);
  if (showDots) {
    ctx.setLineDash([thickness * 1.15, thickness * 1.15]);
    ctx.lineCap = 'round';
  }
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (!words.length || !words[0]) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

function drawTextSlot(
  ctx: CanvasRenderingContext2D,
  slot: TextSlot,
  width: number,
  height: number,
  isSelected: boolean
): TextBoundsRect | null {
  if (!slot.visible || !slot.text.trim()) return null;

  const cx = slot.x * width;
  const cy = slot.y * height;
  const fontSize = Math.round(slot.size * (width / 1080));
  const weight = slot.bold ? '700' : '500';
  const fontFamily = getFontFamily(slot.fontId);

  ctx.save();
  ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const maxLineWidth = width * 0.84;
  const lines = wrapTextLines(ctx, slot.text, maxLineWidth);
  if (lines.length === 0) {
    ctx.restore();
    return null;
  }

  const lineHeight = fontSize * 1.18;
  const scaleFactor = width / 1080;
  const rotRad = ((slot.rotation ?? 0) * Math.PI) / 180;
  const spacing = (slot.letterSpacing ?? 0) * scaleFactor * (fontSize / 64);

  if (isArtWordPreset(slot.stylePreset)) {
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);
    const bounds = drawArtWordLines(ctx, slot, lines, fontSize, lineHeight, 0);
    const rectW = Math.min(width * 0.94, bounds.width + fontSize * 0.35);
    const rectH = bounds.height + fontSize * 0.28;

    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#66527D';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.roundRect(-rectW / 2 - 10, -rectH / 2 - 8, rectW + 20, rectH + 16, 18);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return {
      id: slot.id,
      x: cx - rectW / 2,
      y: cy - rectH / 2,
      width: rectW,
      height: rectH,
    };
  }

  const maxMeasured = Math.max(
    ...lines.map((l) => measureSpacedLineWidth(ctx, l, spacing))
  );
  const blockHeight = lines.length * lineHeight;
  const padX = fontSize * 0.65;
  const padY = fontSize * 0.34;
  const rectW = Math.min(width * 0.92, maxMeasured + padX * 2);
  const rectH = blockHeight + padY * 1.8;
  const rectX = cx - rectW / 2;
  const rectY = cy - rectH / 2;

  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  const localX = -rectW / 2;
  const localY = -rectH / 2;

  if (slot.stylePreset === 'ribbon') {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    // Left & right ribbon tails
    ctx.fillStyle = slot.accentColor;
    ctx.beginPath();
    ctx.moveTo(localX + 16, localY + 8);
    ctx.lineTo(localX - 28, localY + 18);
    ctx.lineTo(localX - 10, 0);
    ctx.lineTo(localX - 28, localY + rectH - 6);
    ctx.lineTo(localX + 16, localY + rectH - 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(localX + rectW - 16, localY + 8);
    ctx.lineTo(localX + rectW + 28, localY + 18);
    ctx.lineTo(localX + rectW + 10, 0);
    ctx.lineTo(localX + rectW + 28, localY + rectH - 6);
    ctx.lineTo(localX + rectW - 16, localY + rectH - 4);
    ctx.closePath();
    ctx.fill();

    // Main curved pill ribbon
    ctx.beginPath();
    ctx.roundRect(localX, localY, rectW, rectH, rectH * 0.42);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(4, fontSize * 0.08);
    ctx.stroke();
    ctx.restore();
  } else if (slot.stylePreset === 'badge') {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = slot.accentColor;
    ctx.beginPath();
    ctx.roundRect(localX, localY, rectW, rectH, Math.min(28, rectH * 0.3));
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(3.5, fontSize * 0.07);
    ctx.setLineDash([10, 7]);
    ctx.stroke();
    ctx.restore();
  }

  lines.forEach((line, idx) => {
    const ly = -((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
    const strokeW = Math.max(6, (slot.depth ?? 14) * scaleFactor);

    if (slot.stylePreset === 'outline') {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.lineWidth = Math.max(strokeW, fontSize * 0.2);
      ctx.strokeStyle = slot.accentColor;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.strokeText(line, 0, ly);
      ctx.restore();
    } else if (slot.stylePreset === 'shadow') {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.lineWidth = Math.max(6, fontSize * 0.14);
      ctx.strokeStyle = slot.accentColor;
      ctx.shadowColor = slot.accentColor;
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = Math.max(3, fontSize * 0.06);
      ctx.shadowOffsetY = Math.max(4, fontSize * 0.08);
      ctx.strokeText(line, 0, ly);
      ctx.restore();
    }

    ctx.fillStyle = slot.color;
    ctx.fillText(line, 0, ly);
  });

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#66527D';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.roundRect(localX - 10, localY - 8, rectW + 20, rectH + 16, 18);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  return {
    id: slot.id,
    x: rectX,
    y: rectY,
    width: rectW,
    height: rectH,
  };
}

export function renderTwibbon(
  canvas: HTMLCanvasElement,
  project: TwibbonProject,
  options: RenderOptions = {}
): RenderResult {
  const { interactive = false, selectedStickerUid = null, selectedTextId = null, onAssetReady } = options;
  const { width, height } = getCanvasDimensions(project.aspectRatio);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { textRects: [], cutout: { cx: width / 2, cy: height / 2, radius: width * 0.3 } };
  }

  const tpl = getTemplateById(project.templateId);
  const palette = getPaintPaletteById(project.customFrame.paletteId);
  const cutout = computeCutoutMetrics(
    width,
    height,
    project.customFrame.shapeScale,
    project.customFrame.shapeYOffset
  );

  // Clear crisp canvas
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const filterDef =
    PHOTO_FILTER_OPTIONS.find((f) => f.id === project.photoFilter)?.css ?? 'none';

  const photoImg = project.photoUrl ? getOrLoadImage(project.photoUrl, onAssetReady) : null;
  const isCustomImported =
    project.customFrame.mode === 'imported' && Boolean(project.customFrame.importedFrameUrl);
  // Custom uploaded frame PNG always puts photo behind it as full background
  const isBackground = isCustomImported || project.photoMode === 'background';

  // 1. Draw User Photo (clipped to shape in 'shape' mode, full canvas in 'background'/imported mode)
  ctx.save();
  if (!isBackground) {
    buildShapePath(ctx, project.photoShape, cutout.cx, cutout.cy, cutout.radius);
    ctx.clip();
  }

  if (photoImg) {
    ctx.filter = filterDef;
    const boxW = isBackground ? width : cutout.radius * 2.12;
    const boxH = isBackground ? height : cutout.radius * 2.12;
    const drawRect = computePhotoDrawRect(
      photoImg.naturalWidth,
      photoImg.naturalHeight,
      boxW,
      boxH,
      isBackground ? width / 2 : cutout.cx,
      isBackground ? height / 2 : cutout.cy,
      project.photoTransform
    );
    ctx.translate(drawRect.centerX, drawRect.centerY);
    ctx.rotate(drawRect.rotationRad);
    ctx.drawImage(
      photoImg,
      -drawRect.drawWidth / 2,
      -drawRect.drawHeight / 2,
      drawRect.drawWidth,
      drawRect.drawHeight
    );
    ctx.filter = 'none';
  } else if (interactive) {
    drawEmptyPlaceholder(
      ctx,
      width,
      height,
      cutout.cx,
      cutout.cy,
      cutout.radius,
      tpl.accentColor,
      tpl.secondaryColor,
      isBackground
    );
  } else {
    // Clean soft neutral fill if exported before choosing photo
    ctx.fillStyle = '#F3EFF4';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  // 2. Draw Frame Layer (Template illustration / Procedural Paint)
  if (!isCustomImported) {
    const frameLayer = getOrBuildFrameLayer(
      project,
      width,
      height,
      cutout.cx,
      cutout.cy,
      cutout.radius,
      onAssetReady
    );
    if (frameLayer) {
      ctx.save();
      if (isBackground) {
        ctx.globalAlpha = project.customFrame.overlayOpacity;
      }
      ctx.drawImage(frameLayer, 0, 0);
      ctx.restore();
    }

    // Crisp colorful border ring around shape cutout
    if (!isBackground) {
      const ringColor =
        project.customFrame.mode === 'paint' ? palette.ringColor : tpl.ringColor;
      const accentColor =
        project.customFrame.mode === 'paint' ? palette.colors[0] : tpl.accentColor;
      drawShapeBorderRing(
        ctx,
        project.photoShape,
        cutout.cx,
        cutout.cy,
        cutout.radius,
        ringColor,
        accentColor,
        project.customFrame.ringThickness,
        project.customFrame.showDots
      );
    }
  }

  // 3. Draw Cute SVG Stickers
  const baseStickerSize = 185 * (width / 1080);
  for (const item of project.stickers) {
    const img = getStickerImage(item.stickerId, onAssetReady);
    if (!img) continue;
    const sx = item.x * width;
    const sy = item.y * height;
    const size = baseStickerSize * item.scale;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();

    if (interactive && selectedStickerUid === item.uid) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((item.rotation * Math.PI) / 180);
      ctx.strokeStyle = '#66527D';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(-size / 2 - 12, -size / 2 - 12, size + 24, size + 24);
      ctx.setLineDash([]);
      ctx.fillStyle = '#66527D';
      ctx.strokeStyle = '#FAF8FB';
      ctx.lineWidth = 3;
      for (const [cxOff, cyOff] of [
        [-size / 2 - 12, -size / 2 - 12],
        [size / 2 + 12, -size / 2 - 12],
        [-size / 2 - 12, size / 2 + 12],
        [size / 2 + 12, size / 2 + 12],
      ]) {
        ctx.beginPath();
        ctx.arc(cxOff, cyOff, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Draw Text Placeholders (1-2 slots)
  const textRects: TextBoundsRect[] = [];
  for (const slot of project.textSlots) {
    const r = drawTextSlot(
      ctx,
      slot,
      width,
      height,
      interactive && selectedTextId === slot.id
    );
    if (r) textRects.push(r);
  }

  // 5. Custom Uploaded Frame PNG is ALWAYS drawn on top of everything when active!
  if (isCustomImported && project.customFrame.importedFrameUrl) {
    const customImg = getOrLoadImage(project.customFrame.importedFrameUrl, onAssetReady);
    if (customImg) {
      ctx.save();
      ctx.globalAlpha = project.customFrame.overlayOpacity;
      drawCoverImage(ctx, customImg, width, height);
      ctx.restore();
    }
  }

  return { textRects, cutout };
}

/**
 * Render clean high-resolution PNG Data URL (without guides/selection handles).
 */
export function exportProjectToDataUrl(project: TwibbonProject): string {
  if (!tempFrameCanvas) {
    tempFrameCanvas = document.createElement('canvas');
  }
  renderTwibbon(tempFrameCanvas, project, { interactive: false });
  return tempFrameCanvas.toDataURL('image/png');
}

/**
 * Render lightweight JPEG thumbnail for localStorage gallery cards.
 */
export function createProjectThumbnail(project: TwibbonProject): string {
  if (!tempFrameCanvas) {
    tempFrameCanvas = document.createElement('canvas');
  }
  renderTwibbon(tempFrameCanvas, project, { interactive: false });
  const maxThumb = 340;
  const scale = maxThumb / Math.max(tempFrameCanvas.width, tempFrameCanvas.height);
  const thumb = document.createElement('canvas');
  thumb.width = Math.max(1, Math.round(tempFrameCanvas.width * scale));
  thumb.height = Math.max(1, Math.round(tempFrameCanvas.height * scale));
  const ctx = thumb.getContext('2d');
  if (ctx) {
    ctx.drawImage(tempFrameCanvas, 0, 0, thumb.width, thumb.height);
  }
  return thumb.toDataURL('image/jpeg', 0.78);
}

/**
 * Clear offscreen frame cache if needed (e.g., on memory pressure).
 */
export function clearFrameCache(): void {
  frameLayerCache.clear();
}
