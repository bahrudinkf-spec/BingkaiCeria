import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  shouldCoalesceHistory,
  undoHistory,
} from './history';

test('createHistory initializes with empty past and future', () => {
  const h = createHistory('A');
  assert.equal(h.present, 'A');
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);
});

test('pushHistory, undoHistory, and redoHistory round-trip properly', () => {
  let h = createHistory('A');
  h = pushHistory(h, 'B');
  h = pushHistory(h, 'C');
  assert.equal(h.present, 'C');
  assert.equal(canUndo(h), true);
  assert.equal(canRedo(h), false);

  h = undoHistory(h);
  assert.equal(h.present, 'B');
  assert.equal(canUndo(h), true);
  assert.equal(canRedo(h), true);

  h = undoHistory(h);
  assert.equal(h.present, 'A');
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), true);

  h = redoHistory(h);
  assert.equal(h.present, 'B');
  h = redoHistory(h);
  assert.equal(h.present, 'C');
  assert.equal(canRedo(h), false);
});

test('pushHistory clears redo future on new branch', () => {
  let h = createHistory(1);
  h = pushHistory(h, 2);
  h = pushHistory(h, 3);
  h = undoHistory(h);
  assert.equal(h.present, 2);
  assert.equal(canRedo(h), true);

  h = pushHistory(h, 4);
  assert.equal(h.present, 4);
  assert.equal(canRedo(h), false);
  assert.deepEqual(h.past, [1, 2]);
});

test('pushHistory ignores identical present reference', () => {
  const obj = { count: 1 };
  const h = createHistory(obj);
  const next = pushHistory(h, obj);
  assert.equal(next, h);
  assert.equal(canUndo(next), false);
});

test('coalesce updates present without adding intermediate past snapshots', () => {
  let h = createHistory(0);
  // First step of drag pushes initial state
  h = pushHistory(h, 1, { coalesce: false });
  // Subsequent rapid drag frames coalesce
  h = pushHistory(h, 2, { coalesce: true });
  h = pushHistory(h, 3, { coalesce: true });
  h = pushHistory(h, 4, { coalesce: true });

  assert.equal(h.present, 4);
  assert.deepEqual(h.past, [0]);

  h = undoHistory(h);
  assert.equal(h.present, 0);
  h = redoHistory(h);
  assert.equal(h.present, 4);
});

test('history enforces maxEntries cap', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 10; i++) {
    h = pushHistory(h, i, { maxEntries: 4 });
  }
  assert.equal(h.present, 10);
  assert.deepEqual(h.past, [6, 7, 8, 9]);
});

test('undoHistory and redoHistory are safe no-ops at boundaries', () => {
  const h = createHistory('only');
  assert.equal(undoHistory(h), h);
  assert.equal(redoHistory(h), h);
});

test('shouldCoalesceHistory checks matching key and time window', () => {
  assert.equal(shouldCoalesceHistory('photo', 1000, 'photo', 1200, 450), true);
  assert.equal(shouldCoalesceHistory('photo', 1000, 'photo', 1600, 450), false);
  assert.equal(shouldCoalesceHistory('photo', 1000, 'title', 1200, 450), false);
  assert.equal(shouldCoalesceHistory(null, 1000, 'photo', 1200, 450), false);
  assert.equal(shouldCoalesceHistory('photo', 1000, undefined, 1200, 450), false);
});
