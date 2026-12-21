import type { TextSlot } from '../types';

export interface GlyphPlacement {
  char: string;
  x: number;
  y: number;
  angle: number;
  colorIndex: number;
  jitterY: number;
  jitterAngle: number;
}

/**
 * Deterministic playful bounce offset for paper-cutout / cloud styles.
 */
function charHash(index: number, seed: number): number {
  const s = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Measure total width of a line respecting custom letter spacing.
 */
export function measureSpacedLineWidth(
  ctx: CanvasRenderingContext2D,
  line: string,
  letterSpacing: number
): number {
  const chars = Array.from(line);
  if (chars.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < chars.length; i += 1) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += letterSpacing;
  }
  return total;
}

/**
 * Compute per-character positions along a straight baseline or circular arc.
 */
export function computeGlyphPlacements(
  ctx: CanvasRenderingContext2D,
  line: string,
  centerY: number,
  letterSpacing: number,
  curvePercent: number,
  bouncy: boolean,
  lineIndex: number
): { glyphs: GlyphPlacement[]; lineWidth: number; arcDrop: number } {
  const chars = Array.from(line);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const lineWidth =
    widths.reduce((acc, w) => acc + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;

  const glyphs: GlyphPlacement[] = [];
  let cursor = -lineWidth / 2;

  const useCurve = Math.abs(curvePercent) >= 2 && lineWidth > 10;
  // Positive curve bends upward (arch smile down at edges), negative bends like smile cup
  const maxSag = (Math.abs(curvePercent) / 100) * (lineWidth * 0.24);
  const dir = curvePercent >= 0 ? 1 : -1;

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const w = widths[i];
    const cx = cursor + w / 2;
    const norm = lineWidth > 0 ? cx / (lineWidth / 2) : 0; // -1..1

    let y = centerY;
    let angle = 0;
    if (useCurve) {
      // Smooth parabolic arch: center highest for +curve, lowest for -curve
      y = centerY + dir * (norm * norm - 0.3) * maxSag;
      const slope = (dir * 2 * norm * maxSag) / Math.max(1, lineWidth / 2);
      angle = Math.atan(slope);
    }

    const jitterY = bouncy
      ? (charHash(i, lineIndex + 3) - 0.5) * 14
      : 0;
    const jitterAngle = bouncy
      ? (charHash(i, lineIndex + 17) - 0.5) * 0.14
      : 0;

    glyphs.push({
      char: ch,
      x: cx,
      y,
      angle,
      colorIndex: i + lineIndex * 2,
      jitterY,
      jitterAngle,
    });

    cursor += w + letterSpacing;
  }

  return { glyphs, lineWidth, arcDrop: useCurve ? maxSag : 0 };
}

function drawGlyphPass(
  ctx: CanvasRenderingContext2D,
  glyphs: GlyphPlacement[],
  offsetX: number,
  offsetY: number,
  drawFn: (g: GlyphPlacement) => void
): void {
  for (const g of glyphs) {
    ctx.save();
    ctx.translate(g.x + offsetX, g.y + g.jitterY + offsetY);
    ctx.rotate(g.angle + g.jitterAngle);
    drawFn(g);
    ctx.restore();
  }
}

function drawMiniStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  fill: string,
  stroke?: string,
  strokeW = 0,
  points = 5
): void {
  const innerR = outerR * 0.45;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (stroke && strokeW > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeW;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function isArtWordPreset(preset: TextSlot['stylePreset']): boolean {
  return (
    preset === 'bubble-retro' ||
    preset === 'munch-ribbon' ||
    preset === 'super-3d' ||
    preset === 'playful-cloud' ||
    preset === 'picnic-cutout' ||
    preset === 'killside-3d' ||
    preset === 'dot-splash' ||
    preset === 'paper-cut'
  );
}

/**
 * Draw any of the 7 Art-Word signature text templates centered at (0, 0)
 * inside the caller's translated & rotated context.
 */
export function drawArtWordLines(
  ctx: CanvasRenderingContext2D,
  slot: TextSlot,
  lines: string[],
  fontSize: number,
  lineHeight: number,
  maxLineWidth: number
): { width: number; height: number } {
  const scaleFactor = fontSize / 64;
  const spacing = (slot.letterSpacing ?? 0) * scaleFactor;
  const curve = slot.curve ?? 0;
  const depth = Math.max(0, slot.depth ?? 14) * scaleFactor;
  const showDecor = slot.showDecor ?? true;
  const rimColor = slot.rimColor ?? '#FFFFFF';
  const preset = slot.stylePreset;
  const isBouncy =
    preset === 'picnic-cutout' ||
    preset === 'playful-cloud' ||
    preset === 'dot-splash' ||
    preset === 'paper-cut';

  const placements = lines.map((line, idx) => {
    const cy = -((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
    return computeGlyphPlacements(ctx, line, cy, spacing, curve, isBouncy, idx);
  });

  const blockW = Math.max(maxLineWidth, ...placements.map((p) => p.lineWidth));
  const extraArc = Math.max(0, ...placements.map((p) => p.arcDrop));
  const blockH = lines.length * lineHeight + extraArc * 0.65;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.miterLimit = 2;

  const allGlyphs = placements.flatMap((p) => p.glyphs);

  if (preset === 'bubble-retro') {
    // Ref 1 ("knicks"): Outer orange rim -> thick cobalt blue bubble -> orange fill
    const outerRim = Math.max(6, depth * 1.95);
    const blueBubble = Math.max(4, depth * 1.4);
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 12 * scaleFactor;
    ctx.shadowOffsetY = 5 * scaleFactor;
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = outerRim;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));
    ctx.restore();

    ctx.strokeStyle = slot.accentColor;
    ctx.lineWidth = blueBubble;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));

    ctx.fillStyle = slot.color;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.fillText(g.char, 0, 0));

    if (showDecor) {
      ctx.fillStyle = rimColor;
      ctx.strokeStyle = slot.accentColor;
      ctx.lineWidth = 3 * scaleFactor;
      const dots = [
        [-blockW * 0.54, -blockH * 0.34, 7 * scaleFactor],
        [blockW * 0.54, -blockH * 0.28, 6 * scaleFactor],
      ];
      for (const [dx, dy, r] of dots) {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    return { width: blockW + outerRim * 1.2, height: blockH + outerRim * 1.2 };
  }

  if (preset === 'munch-ribbon') {
    // Ref 2 ("Munch Culture"): Red sticker border + yellow swoosh underline + crisp white fill
    const redOutline = Math.max(8, depth * 1.65);
    const swooshY = blockH * 0.5 + 8 * scaleFactor;
    const swooshW = blockW * 0.72;

    if (showDecor) {
      // Red backing for swoosh
      ctx.save();
      ctx.strokeStyle = slot.accentColor;
      ctx.lineWidth = Math.max(14 * scaleFactor, redOutline * 1.05);
      ctx.beginPath();
      ctx.moveTo(-swooshW / 2, swooshY + 4 * scaleFactor);
      ctx.quadraticCurveTo(0, swooshY - 12 * scaleFactor, swooshW / 2, swooshY - 2 * scaleFactor);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 10 * scaleFactor;
    ctx.shadowOffsetY = 5 * scaleFactor;
    ctx.strokeStyle = slot.accentColor;
    ctx.lineWidth = redOutline;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));
    ctx.restore();

    if (showDecor) {
      // Bright yellow-gold swoosh inside red contour
      ctx.save();
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = Math.max(8 * scaleFactor, 11 * scaleFactor);
      ctx.beginPath();
      ctx.moveTo(-swooshW / 2, swooshY + 4 * scaleFactor);
      ctx.quadraticCurveTo(0, swooshY - 12 * scaleFactor, swooshW / 2, swooshY - 2 * scaleFactor);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = slot.color;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.fillText(g.char, 0, 0));

    return {
      width: blockW + redOutline * 1.3,
      height: blockH + redOutline * 1.4 + (showDecor ? 24 * scaleFactor : 0),
    };
  }

  if (preset === 'super-3d' || preset === 'killside-3d') {
    // Ref 3 ("SUPER EPIC") & Ref 6 ("KILLSIDE BASED"):
    // True stacked 3D extrusion + crisp sticker rim!
    const steps = Math.max(4, Math.round(depth * 0.95));
    const stepX = preset === 'super-3d' ? 0.85 : -0.7;
    const stepY = 1.15;
    const isKillside = preset === 'killside-3d';

    // Outer white sticker contour behind the whole 3D block (Super 3D)
    if (!isKillside) {
      ctx.save();
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = Math.max(14 * scaleFactor, depth * 1.45);
      for (let s = steps; s >= 0; s -= 2) {
        drawGlyphPass(ctx, allGlyphs, s * stepX, s * stepY, (g) =>
          ctx.strokeText(g.char, 0, 0)
        );
      }
      ctx.restore();
    } else {
      // Killside outer black block border
      ctx.save();
      ctx.strokeStyle = slot.accentColor;
      ctx.lineWidth = Math.max(16 * scaleFactor, depth * 1.45);
      for (let s = steps; s >= 0; s -= 2) {
        drawGlyphPass(ctx, allGlyphs, s * stepX, s * stepY, (g) =>
          ctx.strokeText(g.char, 0, 0)
        );
      }
      ctx.restore();
    }

    // Solid stacked 3D extrusion body
    ctx.strokeStyle = slot.accentColor;
    ctx.fillStyle = slot.accentColor;
    ctx.lineWidth = Math.max(6 * scaleFactor, depth * 0.65);
    for (let s = steps; s >= 1; s -= 1) {
      const ox = s * stepX;
      const oy = s * stepY;
      drawGlyphPass(ctx, allGlyphs, ox, oy, (g) => {
        ctx.strokeText(g.char, 0, 0);
        ctx.fillText(g.char, 0, 0);
      });
    }

    // Crisp face border (black on Super 3D, white on Killside!)
    ctx.strokeStyle = isKillside ? rimColor : slot.accentColor;
    ctx.lineWidth = Math.max(6 * scaleFactor, (isKillside ? 10 : 6) * scaleFactor);
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));

    // Vibrant face fill
    ctx.fillStyle = slot.color;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.fillText(g.char, 0, 0));

    if (showDecor && preset === 'super-3d') {
      drawMiniStar(
        ctx,
        blockW * 0.5 + 8 * scaleFactor,
        -blockH * 0.36,
        15 * scaleFactor,
        slot.color,
        slot.accentColor,
        4 * scaleFactor,
        5
      );
      drawMiniStar(
        ctx,
        -blockW * 0.5 - 6 * scaleFactor,
        blockH * 0.32,
        12 * scaleFactor,
        slot.color,
        slot.accentColor,
        3.5 * scaleFactor,
        5
      );
    }

    return {
      width: blockW + depth * 1.9,
      height: blockH + depth * 2.1,
    };
  }

  if (preset === 'playful-cloud') {
    // Ref 4 ("Playful Pals"): thick puffy white cloud border + alternating colorful letters + stars/rays!
    const cloudW = Math.max(14, depth * 1.55);
    const palette =
      slot.letterColors && slot.letterColors.length >= 2
        ? slot.letterColors
        : [slot.color, '#FACC15', slot.rimColor ?? '#F97316'];

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 14 * scaleFactor;
    ctx.shadowOffsetY = 5 * scaleFactor;
    ctx.strokeStyle = slot.accentColor;
    ctx.lineWidth = cloudW;
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));
    ctx.restore();

    if (showDecor) {
      // Soft cloud padding circles for stars on corners
      const stars = [
        [-blockW * 0.52, -blockH * 0.32, palette[1]],
        [blockW * 0.52, -blockH * 0.25, palette[0]],
        [-blockW * 0.48, blockH * 0.34, palette[2]],
        [blockW * 0.5, blockH * 0.3, palette[1]],
      ] as const;

      for (const [sx, sy] of stars) {
        ctx.fillStyle = slot.accentColor;
        ctx.beginPath();
        ctx.arc(sx, sy, 16 * scaleFactor, 0, Math.PI * 2);
        ctx.fill();
      }
      stars.forEach(([sx, sy, c], idx) => {
        if (idx % 2 === 0) {
          drawMiniStar(ctx, sx, sy, 10 * scaleFactor, c, undefined, 0, 5);
        } else {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(sx, sy, 7 * scaleFactor, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => {
      ctx.fillStyle = palette[g.colorIndex % palette.length];
      ctx.fillText(g.char, 0, 0);
    });

    return { width: blockW + cloudW * 1.4, height: blockH + cloudW * 1.35 };
  }

  if (preset === 'picnic-cutout') {
    // Ref 5 ("Pencil Picnic"): vibrant paper-cutout alternating letters + cute rays & 6-point stars
    const palette =
      slot.letterColors && slot.letterColors.length >= 2
        ? slot.letterColors
        : [slot.color, slot.accentColor, slot.rimColor ?? '#F59E0B'];

    if (depth > 0.5) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(4, depth * 1.1);
      drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));
    }

    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => {
      ctx.fillStyle = palette[g.colorIndex % palette.length];
      ctx.fillText(g.char, 0, 0);
    });

    if (showDecor) {
      // Cute 6-point cutout stars flanking the letters
      drawMiniStar(ctx, -blockW * 0.54, -blockH * 0.14, 13 * scaleFactor, palette[1], undefined, 0, 6);
      drawMiniStar(ctx, blockW * 0.54, blockH * 0.1, 13 * scaleFactor, palette[1], undefined, 0, 6);

      // Playful accent rays
      ctx.save();
      ctx.strokeStyle = palette[0];
      ctx.lineWidth = 4.5 * scaleFactor;
      const drawRays = (rx: number, ry: number, dir: number) => {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + dir * 13 * scaleFactor, ry - 8 * scaleFactor);
        ctx.moveTo(rx, ry + 11 * scaleFactor);
        ctx.lineTo(rx + dir * 15 * scaleFactor, ry + 10 * scaleFactor);
        ctx.stroke();
      };
      drawRays(-blockW * 0.51, blockH * 0.14, -1);
      drawRays(blockW * 0.51, -blockH * 0.16, 1);
      ctx.restore();
    }

    return {
      width: blockW + 42 * scaleFactor,
      height: blockH + 22 * scaleFactor,
    };
  }

  if (preset === 'paper-cut') {
    // Ref 8 ("BORN / STAR"): crumpled matte paper-cut letters + playful crayon doodles!
    const defaultPaperPalette = ['#E8B929', '#F36F9D', '#0FB8A3', '#98C47E', '#929BE6', '#E87F24'];
    const palette =
      slot.letterColors && slot.letterColors.length >= 2
        ? slot.letterColors
        : defaultPaperPalette;

    // Subtle paper-cut edge rim if depth slider > 0
    if (depth > 0.5) {
      ctx.save();
      ctx.strokeStyle = '#FBF6EE';
      ctx.lineWidth = Math.max(3, depth * 0.85);
      drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => ctx.strokeText(g.char, 0, 0));
      ctx.restore();
    }

    // Soft lifted paper shadow + matte color fill + diagonal paper crease highlight/shadow
    drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => {
      const fillColor = palette[g.colorIndex % palette.length];
      const wobble = 1 + (charHash(g.colorIndex, 41) - 0.5) * 0.08;
      ctx.save();
      ctx.scale(wobble, wobble);

      ctx.shadowColor = 'rgba(60, 52, 45, 0.16)';
      ctx.shadowBlur = 5 * scaleFactor;
      ctx.shadowOffsetX = 2 * scaleFactor;
      ctx.shadowOffsetY = 3 * scaleFactor;
      ctx.fillStyle = fillColor;
      ctx.fillText(g.char, 0, 0);
      ctx.restore();

      // Subtle paper fold crease overlay (light facet + dark facet)
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#FFF9EE';
      ctx.beginPath();
      ctx.moveTo(-fontSize * 0.26, -fontSize * 0.26);
      ctx.lineTo(fontSize * 0.14, -fontSize * 0.14);
      ctx.lineTo(-fontSize * 0.06, fontSize * 0.12);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#3C342D';
      ctx.beginPath();
      ctx.moveTo(fontSize * 0.14, -fontSize * 0.14);
      ctx.lineTo(fontSize * 0.28, fontSize * 0.24);
      ctx.lineTo(-fontSize * 0.06, fontSize * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    if (showDecor) {
      // Cute hand-drawn starbursts flanking left and right
      const drawBurst = (bx: number, by: number, col: string) => {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(2.5, 4 * scaleFactor);
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i += 1) {
          const a = (i * Math.PI) / 3 + 0.2;
          const r1 = 6 * scaleFactor;
          const r2 = (i % 2 === 0 ? 18 : 13) * scaleFactor;
          ctx.beginPath();
          ctx.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
          ctx.lineTo(bx + Math.cos(a) * r2, by + Math.sin(a) * r2);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawBurst(-blockW * 0.56, blockH * 0.02, '#E87F24');
      drawBurst(blockW * 0.56, -blockH * 0.04, '#E87F24');

      // Rainbow shooting star tail at top-left
      const sx = -blockW * 0.34;
      const sy = -blockH * 0.58;
      ctx.save();
      ctx.lineWidth = Math.max(3, 5 * scaleFactor);
      ctx.lineCap = 'round';
      const trailColors = ['#0EA5E9', '#A855F7', '#F36F9D'];
      trailColors.forEach((tc, ti) => {
        ctx.strokeStyle = tc;
        ctx.beginPath();
        ctx.moveTo(sx - (28 - ti * 2) * scaleFactor, sy - (16 - ti * 5) * scaleFactor);
        ctx.lineTo(sx, sy + (ti - 1) * 4 * scaleFactor);
        ctx.stroke();
      });
      ctx.restore();
      drawMiniStar(ctx, sx + 4 * scaleFactor, sy + 2 * scaleFactor, 13 * scaleFactor, '#FACC15', '#E8B929', 2 * scaleFactor, 5);

      // Playful looped curly squiggles (yellow top-right, orchid bottom-center)
      const drawLoopSquiggle = (qx: number, qy: number, col: string, loops: number, scale: number) => {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(2.5, 4.2 * scaleFactor);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const totalW = loops * 22 * scale * scaleFactor;
        const startX = qx - totalW / 2;
        const steps = loops * 24;
        for (let i = 0; i <= steps; i += 1) {
          const t = (i / steps) * loops * Math.PI * 2;
          const px = startX + (t / (loops * Math.PI * 2)) * totalW - Math.sin(t) * 6 * scale * scaleFactor;
          const py = qy + Math.cos(t) * 8 * scale * scaleFactor;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawLoopSquiggle(blockW * 0.42, -blockH * 0.54, '#F5C518', 2, 0.9);
      drawLoopSquiggle(0, blockH * 0.62, '#C06CF2', 3, 1.05);
    }

    return {
      width: blockW + 70 * scaleFactor,
      height: blockH + 64 * scaleFactor,
    };
  }

  // preset === 'dot-splash' (Ref 7: "KEEP IT PLAYFUL")
  const palette =
    slot.letterColors && slot.letterColors.length >= 2
      ? slot.letterColors
      : [slot.accentColor, slot.color];

  if (depth > 0.5) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = Math.max(4, depth * 1.15);
    drawGlyphPass(ctx, allGlyphs, 2 * scaleFactor, 3 * scaleFactor, (g) =>
      ctx.strokeText(g.char, 0, 0)
    );
  }

  drawGlyphPass(ctx, allGlyphs, 0, 0, (g) => {
    ctx.fillStyle = palette[g.colorIndex % palette.length];
    ctx.fillText(g.char, 0, 0);
  });

  if (showDecor) {
    // Scattered cheerful white splash dots dancing around the text
    const dots = [
      [-blockW * 0.44, -blockH * 0.52, 8],
      [-blockW * 0.18, -blockH * 0.58, 5],
      [blockW * 0.24, -blockH * 0.54, 7],
      [blockW * 0.52, -blockH * 0.2, 8],
      [blockW * 0.55, 0.08 * blockH, 5],
      [-blockW * 0.54, 0.12 * blockH, 9],
      [-blockW * 0.52, -0.18 * blockH, 5],
      [-blockW * 0.26, blockH * 0.54, 7],
      [blockW * 0.2, blockH * 0.56, 8],
      [blockW * 0.45, blockH * 0.44, 5],
    ];
    ctx.fillStyle = rimColor;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 2 * scaleFactor;
    for (const [dx, dy, r] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, r * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  return {
    width: blockW + 46 * scaleFactor,
    height: blockH + 40 * scaleFactor,
  };
}
