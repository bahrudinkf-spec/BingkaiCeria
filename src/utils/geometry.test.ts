import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  computeCutoutMetrics,
  computePhotoDrawRect,
  computePinchTransform,
  getCanvasDimensions,
  hitTestSticker,
  hitTestTextRects,
  normalizeAngleDelta,
} from './geometry';
import { parseProjectsJson, sortProjectsByDate, isValidProjectShape } from './storage';
import {
  createDefaultProject,
  getAdaptiveLayoutForRatio,
  getTemplateById,
  TWIBBON_TEMPLATES,
} from '../data/templates';

test('getCanvasDimensions returns exact high-res export sizes for 3:4, 1:1, 9:16', () => {
  assert.deepEqual(getCanvasDimensions('3:4'), { width: 1080, height: 1440 });
  assert.deepEqual(getCanvasDimensions('1:1'), { width: 1080, height: 1080 });
  assert.deepEqual(getCanvasDimensions('9:16'), { width: 1080, height: 1920 });
});

test('clamp limits values safely including NaN fallback', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(Number.NaN, 1, 10), 1);
});

test('computeCutoutMetrics calculates centered radius from min canvas side', () => {
  const m = computeCutoutMetrics(1080, 1440, 0.7, 0);
  assert.equal(m.cx, 540);
  assert.equal(m.cy, 720);
  assert.equal(Math.round(m.radius), Math.round((1080 * 0.7) / 2));
});

test('computePhotoDrawRect covers wide and tall images accurately', () => {
  const wide = computePhotoDrawRect(1600, 800, 500, 500, 250, 250, {
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
  });
  assert.equal(wide.drawHeight, 500);
  assert.equal(wide.drawWidth, 1000);

  const tallZoom = computePhotoDrawRect(800, 1600, 500, 500, 250, 250, {
    x: 0.1,
    y: -0.1,
    scale: 2,
    rotation: 90,
  });
  assert.equal(tallZoom.drawWidth, 1000);
  assert.equal(tallZoom.drawHeight, 2000);
  assert.equal(tallZoom.centerX, 300);
  assert.equal(tallZoom.centerY, 200);
  assert.ok(Math.abs(tallZoom.rotationRad - Math.PI / 2) < 1e-6);
});

test('computePinchTransform scales, pans, and rotates smoothly', () => {
  const result = computePinchTransform(
    { x: 0, y: 0, scale: 1, rotation: 0 },
    { x: 100, y: 100 },
    { x: 200, y: 100 },
    { x: 100, y: 200 },
    { x: 100, y: 0 },
    500,
    500
  );
  // Distance doubled from 100 to 200 -> scale 2
  assert.ok(Math.abs(result.scale - 2) < 1e-6);
  // Midpoint moved from (150, 100) to (100, 100) -> dx = -50 / 500 = -0.1
  assert.ok(Math.abs(result.x - -0.1) < 1e-6);
  assert.ok(Math.abs(result.y - 0) < 1e-6);
  // Angle rotated from 0 deg to -90 deg
  assert.ok(Math.abs(result.rotation - -90) < 1e-6);
});

test('normalizeAngleDelta wraps angles across ±180 cleanly', () => {
  assert.equal(normalizeAngleDelta(190), -170);
  assert.equal(normalizeAngleDelta(-190), 170);
});

test('hitTestSticker selects top-most overlapping sticker', () => {
  const stickers = [
    { uid: 'a', stickerId: 'bintang-emas', x: 0.5, y: 0.5, scale: 1, rotation: 0 },
    { uid: 'b', stickerId: 'hati-ceria', x: 0.5, y: 0.5, scale: 1, rotation: 0 },
  ];
  const hit = hitTestSticker(stickers, 540, 720, 1080, 1440);
  assert.equal(hit?.uid, 'b');
  assert.equal(hitTestSticker(stickers, 50, 50, 1080, 1440), null);
});

test('hitTestTextRects matches text bounding rect with padding', () => {
  const rects = [
    { id: 'primary' as const, x: 200, y: 1000, width: 680, height: 80 },
    { id: 'secondary' as const, x: 300, y: 1120, width: 480, height: 60 },
  ];
  assert.equal(hitTestTextRects(rects, 500, 1040), 'primary');
  assert.equal(hitTestTextRects(rects, 400, 1150), 'secondary');
  assert.equal(hitTestTextRects(rects, 100, 100), null);
});

test('storage validation & sorting handle invalid JSON and order newest first', () => {
  const p1 = { ...createDefaultProject('ramadhan-ceria'), id: 'p1', updatedAt: 100 };
  const p2 = { ...createDefaultProject('ngaji-ceria'), id: 'p2', updatedAt: 500 };

  assert.equal(isValidProjectShape(p1), true);
  assert.equal(isValidProjectShape({ bad: true }), false);
  assert.deepEqual(parseProjectsJson('{not json'), []);

  const parsed = parseProjectsJson(JSON.stringify([p1, { invalid: 1 }, p2]));
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].id, 'p2');
  assert.deepEqual(
    sortProjectsByDate([p1, p2]).map((p) => p.id),
    ['p2', 'p1']
  );
  assert.equal(getTemplateById('missing-id').id, 'lebaran-ceria');
  assert.equal(TWIBBON_TEMPLATES.length >= 5, true);
  for (const tpl of TWIBBON_TEMPLATES) {
    for (const ratio of ['3:4', '1:1', '9:16'] as const) {
      const preset = getAdaptiveLayoutForRatio(tpl, ratio);
      assert.ok(preset.shapeScale >= 0.45 && preset.shapeScale <= 0.9);
      assert.ok(preset.primaryText.y >= 0.04 && preset.primaryText.y <= 0.96);
      assert.ok(preset.secondaryText.y >= 0.04 && preset.secondaryText.y <= 0.96);
    }
  }
});
