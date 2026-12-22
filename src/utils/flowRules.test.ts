import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canEditDesignElements,
  getAllowedSteps,
  resolvePhotoModeForFrame,
  resolveSheetSnapAfterDrag,
  shouldShowShapeControls,
} from './flowRules.ts';

describe('flowRules', () => {
  it('routes custom imported frames to background mode and template/paint to shape mode', () => {
    assert.equal(resolvePhotoModeForFrame('template'), 'shape');
    assert.equal(resolvePhotoModeForFrame('paint'), 'shape');
    assert.equal(resolvePhotoModeForFrame('imported'), 'background');
  });

  it('shows shape controls only for owners on template/paint frames', () => {
    assert.equal(shouldShowShapeControls('template', false), true);
    assert.equal(shouldShowShapeControls('paint', false), true);
    assert.equal(shouldShowShapeControls('imported', false), false);
    assert.equal(shouldShowShapeControls('template', true), false);
    assert.equal(shouldShowShapeControls('imported', true), false);
  });

  it('restricts shared-link viewers strictly to foto and selesai steps', () => {
    assert.deepEqual(getAllowedSteps(false), ['desain', 'foto', 'teks', 'stiker', 'selesai']);
    assert.deepEqual(getAllowedSteps(true), ['foto', 'selesai']);
    assert.equal(canEditDesignElements(false), true);
    assert.equal(canEditDesignElements(true), false);
  });

  it('resolves mobile sheet snap states for slow drags and fast flicks', () => {
    // Medium sheet
    assert.equal(resolveSheetSnapAfterDrag('medium', 90, 0.1), 'collapsed');
    assert.equal(resolveSheetSnapAfterDrag('medium', 30, 0.8), 'collapsed');
    assert.equal(resolveSheetSnapAfterDrag('medium', -80, -0.1), 'large');
    assert.equal(resolveSheetSnapAfterDrag('medium', -25, -0.7), 'large');
    assert.equal(resolveSheetSnapAfterDrag('medium', 20, 0.05), 'medium');

    // Large sheet
    assert.equal(resolveSheetSnapAfterDrag('large', 80, 0.1), 'medium');
    assert.equal(resolveSheetSnapAfterDrag('large', 220, 0.1), 'collapsed');
    assert.equal(resolveSheetSnapAfterDrag('large', 30, 0.7), 'medium');
    assert.equal(resolveSheetSnapAfterDrag('large', 230, 0.9), 'collapsed');
    assert.equal(resolveSheetSnapAfterDrag('large', 15, 0.02), 'large');

    // Collapsed sheet
    assert.equal(resolveSheetSnapAfterDrag('collapsed', -60, -0.1), 'medium');
    assert.equal(resolveSheetSnapAfterDrag('collapsed', -24, -0.7), 'medium');
    assert.equal(resolveSheetSnapAfterDrag('collapsed', -160, -0.8), 'large');
    assert.equal(resolveSheetSnapAfterDrag('collapsed', -15, -0.05), 'collapsed');
  });
});
