export const DEFAULT_MAX_HISTORY = 25;

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export interface PushHistoryOptions {
  /**
   * When true and there is already at least one past snapshot, updates `present`
   * without pushing the intermediate state onto `past`, so rapid changes (such as
   * slider drags, canvas gestures, or typing bursts) undo as a single step.
   */
  coalesce?: boolean;
  maxEntries?: number;
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  options: PushHistoryOptions = {}
): HistoryState<T> {
  if (Object.is(state.present, next)) {
    return state;
  }

  const maxEntries = Math.max(1, options.maxEntries ?? DEFAULT_MAX_HISTORY);

  if (options.coalesce && state.past.length > 0) {
    return {
      past: state.past,
      present: next,
      future: [],
    };
  }

  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > maxEntries ? nextPast.slice(nextPast.length - maxEntries) : nextPast;

  return {
    past: trimmedPast,
    present: next,
    future: [],
  };
}

export function undoHistory<T>(
  state: HistoryState<T>,
  maxEntries: number = DEFAULT_MAX_HISTORY
): HistoryState<T> {
  if (state.past.length === 0) return state;

  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  const nextFuture = [state.present, ...state.future].slice(0, Math.max(1, maxEntries));

  return {
    past: nextPast,
    present: previous,
    future: nextFuture,
  };
}

export function redoHistory<T>(
  state: HistoryState<T>,
  maxEntries: number = DEFAULT_MAX_HISTORY
): HistoryState<T> {
  if (state.future.length === 0) return state;

  const next = state.future[0];
  const nextFuture = state.future.slice(1);
  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > Math.max(1, maxEntries)
      ? nextPast.slice(nextPast.length - Math.max(1, maxEntries))
      : nextPast;

  return {
    past: trimmedPast,
    present: next,
    future: nextFuture,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}

export function shouldCoalesceHistory(
  lastKey: string | null,
  lastTime: number,
  nextKey: string | undefined,
  now: number,
  windowMs: number = 450
): boolean {
  if (!nextKey || !lastKey) return false;
  return lastKey === nextKey && now - lastTime >= 0 && now - lastTime < windowMs;
}
