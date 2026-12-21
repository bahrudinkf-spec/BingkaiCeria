import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ART_WORD_TEMPLATES,
  buildArtWordPatch,
  getArtWordTemplateById,
} from '../data/artWordTemplates.ts';
import { FONT_OPTIONS } from '../data/templates.ts';
import {
  computeGlyphPlacements,
  isArtWordPreset,
  measureSpacedLineWidth,
} from './artWordRenderer.ts';

function createMockCtx(charWidth = 20): CanvasRenderingContext2D {
  return {
    measureText: (text: string) => ({ width: Array.from(text).length * charWidth }),
  } as unknown as CanvasRenderingContext2D;
}

describe('ART_WORD_TEMPLATES', () => {
  it('defines all 8 Art-Word templates with valid fontIds and colors', () => {
    assert.equal(ART_WORD_TEMPLATES.length, 8);
    const validFonts = new Set(FONT_OPTIONS.map((f) => f.id));
    const expectedIds = [
      'bubble-retro',
      'munch-ribbon',
      'super-3d',
      'playful-cloud',
      'picnic-cutout',
      'killside-3d',
      'dot-splash',
      'paper-cut',
    ];
    for (const id of expectedIds) {
      const tpl = getArtWordTemplateById(id);
      assert.ok(tpl, `Missing template ${id}`);
      assert.ok(validFonts.has(tpl.fontId), `Invalid fontId ${tpl.fontId} on ${id}`);
      assert.match(tpl.color, /^#[0-9A-Fa-f]{6}$/);
      assert.match(tpl.accentColor, /^#[0-9A-Fa-f]{6}$/);
      assert.match(tpl.rimColor, /^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('maps template fields cleanly via buildArtWordPatch without sharing array references', () => {
    const cloud = getArtWordTemplateById('playful-cloud')!;
    const patch = buildArtWordPatch(cloud);
    assert.equal(patch.stylePreset, 'playful-cloud');
    assert.equal(patch.fontId, cloud.fontId);
    assert.equal(patch.rimColor, cloud.rimColor);
    assert.equal(patch.depth, cloud.depth);
    assert.equal(patch.showDecor, cloud.showDecor);
    assert.deepEqual(patch.letterColors, cloud.letterColors);
    assert.notEqual(patch.letterColors, cloud.letterColors);

    const retro = getArtWordTemplateById('bubble-retro')!;
    const retroPatch = buildArtWordPatch(retro);
    assert.equal(retroPatch.letterColors, undefined);
  });
});

describe('isArtWordPreset', () => {
  it('distinguishes Art-Word presets from classic presets', () => {
    for (const tpl of ART_WORD_TEMPLATES) {
      assert.equal(isArtWordPreset(tpl.id), true);
    }
    assert.equal(isArtWordPreset('ribbon'), false);
    assert.equal(isArtWordPreset('outline'), false);
    assert.equal(isArtWordPreset('shadow'), false);
    assert.equal(isArtWordPreset('badge'), false);
    assert.equal(isArtWordPreset('clean'), false);
  });
});

describe('measureSpacedLineWidth', () => {
  it('computes empty, normal, and spaced widths accurately', () => {
    const ctx = createMockCtx(10);
    assert.equal(measureSpacedLineWidth(ctx, '', 5), 0);
    assert.equal(measureSpacedLineWidth(ctx, 'A', 5), 10);
    assert.equal(measureSpacedLineWidth(ctx, 'ABC', 0), 30);
    assert.equal(measureSpacedLineWidth(ctx, 'ABC', 4), 38);
    assert.equal(measureSpacedLineWidth(ctx, 'ABC', -2), 26);
  });
});

describe('computeGlyphPlacements', () => {
  it('centers straight lines symmetrically with letter spacing', () => {
    const ctx = createMockCtx(20);
    const { glyphs, lineWidth, arcDrop } = computeGlyphPlacements(
      ctx,
      'ABC',
      10,
      4,
      0,
      false,
      0
    );
    assert.equal(lineWidth, 68);
    assert.equal(arcDrop, 0);
    assert.equal(glyphs.length, 3);
    assert.equal(glyphs[0].x, -24);
    assert.equal(glyphs[1].x, 0);
    assert.equal(glyphs[2].x, 24);
    assert.equal(glyphs[1].y, 10);
    assert.equal(glyphs[1].angle, 0);
    assert.equal(glyphs[0].jitterY, 0);
  });

  it('curves upward for positive curve and downward for negative curve', () => {
    const ctx = createMockCtx(20);
    const arch = computeGlyphPlacements(ctx, 'HELLO', 0, 2, 50, false, 0);
    const smile = computeGlyphPlacements(ctx, 'HELLO', 0, 2, -50, false, 0);

    assert.ok(arch.arcDrop > 0);
    assert.ok(smile.arcDrop > 0);
    // Arch: edges are lower (larger Y) than center
    assert.ok(arch.glyphs[0].y > arch.glyphs[2].y);
    assert.ok(arch.glyphs[4].y > arch.glyphs[2].y);
    // Smile: edges are higher (smaller Y) than center
    assert.ok(smile.glyphs[0].y < smile.glyphs[2].y);
    assert.ok(smile.glyphs[4].y < smile.glyphs[2].y);
  });

  it('produces deterministic jitter offsets when bouncy is true', () => {
    const ctx = createMockCtx(20);
    const a = computeGlyphPlacements(ctx, 'CERIA', 0, 0, 0, true, 0);
    const b = computeGlyphPlacements(ctx, 'CERIA', 0, 0, 0, true, 0);
    assert.deepEqual(a.glyphs, b.glyphs);
    assert.ok(a.glyphs.some((g) => g.jitterY !== 0));
  });

  it('handles empty strings safely', () => {
    const ctx = createMockCtx(20);
    const res = computeGlyphPlacements(ctx, '', 5, 2, 40, true, 0);
    assert.equal(res.glyphs.length, 0);
    assert.equal(res.lineWidth, 0);
    assert.equal(res.arcDrop, 0);
  });
});
