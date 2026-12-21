import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canEditDesignElements,
  getAllowedSteps,
  resolvePhotoModeForFrame,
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
});
