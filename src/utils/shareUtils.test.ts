import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultProject } from '../data/templates.ts';
import {
  buildDefaultInvitation,
  buildTemplateShareUrl,
  buildWhatsAppUrl,
  formatWhatsAppText,
  generateShareId,
  getShareIdFromSearch,
  hydrateProjectFromCloud,
  isValidShareId,
  sanitizeProjectForCloud,
} from './shareUtils.ts';

describe('shareUtils ID & URL helpers', () => {
  it('generates URL-safe unique share IDs matching Firestore rule regex', () => {
    const a = generateShareId(10);
    const b = generateShareId(10);
    assert.equal(isValidShareId(a), true);
    assert.equal(isValidShareId(b), true);
    assert.ok(a.startsWith('bc'));
    assert.notEqual(a, b);
    assert.equal(isValidShareId('ab'), false);
    assert.equal(isValidShareId('../hack'), false);
  });

  it('parses ?t= query parameter safely', () => {
    assert.equal(getShareIdFromSearch('?t=bc8k2m9p4q'), 'bc8k2m9p4q');
    assert.equal(getShareIdFromSearch('?foo=bar&t=abc12345'), 'abc12345');
    assert.equal(getShareIdFromSearch('?t=bad'), null);
    assert.equal(getShareIdFromSearch('?t=../evil'), null);
    assert.equal(getShareIdFromSearch(''), null);
  });

  it('builds clean share URLs with ?t=<id>', () => {
    const url = buildTemplateShareUrl('bc9x2k4m7p', 'https://bingkaiceria.app', '/');
    assert.equal(url, 'https://bingkaiceria.app/?t=bc9x2k4m7p');
  });
});

describe('WhatsApp invitation formatting', () => {
  it('tailors default invitation copy by theme and formats wa.me link', () => {
    const ramadhanMsg = buildDefaultInvitation('Ramadhan Arch', 'ramadhan-arch');
    assert.match(ramadhanMsg, /Ramadhan Arch/);
    assert.match(ramadhanMsg, /tanpa login/i);

    const waText = formatWhatsAppText('Festival TPA', 'Yuk gabung!', 'https://x.app/?t=tc123456');
    assert.match(waText, /\*Festival TPA\*/);
    assert.match(waText, /Yuk gabung!/);
    assert.match(waText, /https:\/\/x\.app\/\?t=tc123456/);

    const waUrl = buildWhatsAppUrl(waText);
    assert.ok(waUrl.startsWith('https://wa.me/?text='));
    assert.ok(waUrl.includes(encodeURIComponent('https://x.app/?t=tc123456')));
  });
});

describe('Firestore payload sanitization & hydration round-trip', () => {
  it('clamps bounds, strips invalid colors, and preserves Art-Word & sticker layout', () => {
    const proj = createDefaultProject('lebaran-ceria');
    proj.title = 'A'.repeat(90);
    proj.textSlots[0].stylePreset = 'super-3d';
    proj.textSlots[0].curve = 140; // over max 100
    proj.textSlots[0].rimColor = 'not-a-color';
    proj.textSlots[0].letterColors = ['#FF0000', 'bad', '#00FF00'];
    proj.stickers = Array.from({ length: 35 }, (_, idx) => ({
      uid: `s${idx}`,
      stickerId: 'star-sparkle',
      x: 1.5,
      y: -0.2,
      scale: 0.9,
      rotation: 0,
    }));

    const payload = sanitizeProjectForCloud(
      proj,
      'tc12345678',
      'Ayo ikut ramaikan!',
      '',
      false,
      false
    );

    assert.equal(payload.title.length, 60);
    assert.equal(payload.textSlots.length, 2);
    assert.equal(payload.textSlots[0].stylePreset, 'super-3d');
    assert.equal(payload.textSlots[0].curve, 100);
    assert.equal('rimColor' in payload.textSlots[0], false);
    assert.deepEqual(payload.textSlots[0].letterColors, ['#FF0000', '#00FF00']);
    assert.equal(payload.stickers.length, 30);
    assert.equal(payload.stickers[0].x, 1);
    assert.equal(payload.stickers[0].y, 0);

    const hydrated = hydrateProjectFromCloud(payload as unknown as Record<string, unknown>);
    assert.equal(hydrated.shareId, 'tc12345678');
    assert.equal(hydrated.project.textSlots[0].stylePreset, 'super-3d');
    assert.equal(hydrated.shareMessage, 'Ayo ikut ramaikan!');
    assert.equal(hydrated.project.photoUrl, null);
  });
});
