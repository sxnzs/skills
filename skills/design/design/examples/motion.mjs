/*
 * A deliberately small, dependency-free motion example.
 *
 * The controllers below keep logical state separate from playback. That makes
 * an interrupted animation safe: only the latest request may commit its
 * completion, while reduced motion can commit the same state synchronously.
 * Open index.html through a local HTTP server to try the browser portion.
 */

const OPEN = 'open';
const CLOSED = 'closed';

const DISCLOSURE_FRAMES = Object.freeze({
  [OPEN]: Object.freeze({ opacity: 1, transform: 'translateY(0px)' }),
  [CLOSED]: Object.freeze({ opacity: 0, transform: 'translateY(-8px)' }),
});

function frameFor(state) {
  return { ...DISCLOSURE_FRAMES[state] };
}

function normalizeDisclosureState(value) {
  return value === OPEN || value === true ? OPEN : CLOSED;
}

function isAbortError(error) {
  return Boolean(error && (error.name === 'AbortError' || error.code === 20));
}

/**
 * Coordinate imperative animation with the state that requested it.
 *
 * The controller separates committed `logical` state from the latest requested
 * `target`, using a monotonic token to reject stale completions. In reduced
 * motion, state commits synchronously without calling `play`.
 *
 * @param {object} [options]
 * @param {'open'|'closed'|boolean} [options.initial='closed'] Initial state; `'open'` or `true` open the disclosure.
 * @param {boolean} [options.reducedMotion=false] Commit state changes without playback when true.
 * @param {number} [options.duration=180] Duration passed to `play`.
 * @param {() => ({opacity: number, transform: string}|null)} [options.capture] Read the presented frame before interrupting playback. Returning `null` or throwing falls back to the committed frame.
 * @param {(change: {state: string, target: string, presentation: {opacity: number, transform: string}, visible: boolean, reason: string}) => void} [options.apply] Apply a visual frame. `reason` identifies the cause, such as initial, stable, interrupt, start, finish, abort, error, play-error, reduced-motion, or a request reason.
 * @param {(options: {from: {opacity: number, transform: string}, to: {opacity: number, transform: string}, duration: number, state: string, token: number, reason: string}) => ({finished?: Promise<unknown>, cancel?: () => void})} [options.play] Start an animation and return a Web Animation-like handle. Tests can supply a deterministic fake with the same shape.
 * @param {(state: string, info: {reason: string, token: number}) => void} [options.onStateChange] Called after a request commits `logical`.
 * @param {(info: {state: string, token: number, from: {opacity: number, transform: string}, to: {opacity: number, transform: string}}) => void} [options.onMotionStart] Called when playback starts; `token` matches the later end or cancel event.
 * @param {(info: {state: string, token: number}) => void} [options.onMotionEnd] Called when an animation finishes and commits its target.
 * @param {(info: {state: string, target: string, token: number, reason: string}) => void} [options.onMotionCancel] Called once when a started animation is interrupted, reduced-motion committed, failed, or destroyed. `token` matches the corresponding `onMotionStart`.
 * @param {(error: unknown, info: {phase: string, token?: number, state?: string, reason?: string}) => void} [options.onError] Receives capture, cancel, play, callback, and finish errors.
 * @returns {{getState: () => {logical: string, target: string, animating: boolean, token: number, reducedMotion: boolean, destroyed: boolean}, setOpen: (next: string|boolean, reason?: string) => object, setReducedMotion: (value: boolean) => object, destroy: () => void}}
 */
export function createDisclosureController({
  initial = CLOSED,
  reducedMotion = false,
  duration = 180,
  capture = () => null,
  apply = () => {},
  play = () => ({ finished: Promise.resolve(), cancel() {} }),
  onStateChange = () => {},
  onMotionStart = () => {},
  onMotionEnd = () => {},
  onMotionCancel = () => {},
  onError = () => {},
} = {}) {
  let logical = normalizeDisclosureState(initial);
  let target = logical;
  let serial = 0;
  let active = null;
  let reduce = Boolean(reducedMotion);
  let destroyed = false;

  const reportError = (error, info) => {
    try {
      onError(error, info);
    } catch {
      // Error reporting must never break the controller state machine.
    }
  };

  const safeInvoke = (callback, args, info) => {
    try {
      return callback(...args);
    } catch (error) {
      reportError(error, info);
      return undefined;
    }
  };

  const emitApply = (change) => {
    safeInvoke(apply, [change], { phase: 'apply', reason: change.reason });
  };

  const stableApply = (state, reason) => {
    emitApply({
      state,
      target: state,
      presentation: frameFor(state),
      visible: state === OPEN,
      reason,
    });
  };

  stableApply(logical, 'initial');

  const safeCapture = () => {
    try {
      const value = capture();
      return value && typeof value === 'object' ? { ...value } : null;
    } catch (error) {
      reportError(error, { phase: 'capture' });
      return null;
    }
  };

  const cancelRecord = (record, reason) => {
    try {
      record?.animation?.cancel?.();
    } catch (error) {
      // Cancellation errors are not allowed to turn a newer request stale.
      reportError(error, { phase: 'cancel', token: record?.token });
    }
    if (record) {
      safeInvoke(onMotionCancel, [{
        state: logical,
        target,
        token: record.token,
        reason,
      }], { phase: 'motion-cancel', token: record.token, reason });
    }
  };

  const stateSnapshot = () => ({
    logical,
    target,
    animating: Boolean(active),
    token: serial,
    reducedMotion: reduce,
    destroyed,
  });

  function setOpen(nextValue, reason = 'request') {
    if (destroyed) return stateSnapshot();

    const next = normalizeDisclosureState(nextValue);
    const token = ++serial;
    target = next;

    // Capture the presentation value before canceling. A stale finished
    // callback is still allowed to run later, but it cannot own this token.
    const interrupted = Boolean(active);
    let from = active ? safeCapture() : null;
    if (active) {
      const previous = active;
      active = null;
      const cancelReason = reason === 'reduced-motion-change'
        ? 'reduced-motion'
        : 'interrupt';
      cancelRecord(previous, cancelReason);
    }

    // Reversing toward the committed state still needs playback from the
    // captured presentation. Only an already resting surface can skip it.
    if (next === logical && !interrupted) {
      stableApply(logical, reason === 'request' ? 'stable' : reason);
      return stateSnapshot();
    }

    if (reduce) {
      if (interrupted) {
        // Reduced-motion commits skip playback, so establish the captured
        // interruption frame before synchronously committing the target.
        emitApply({
          state: logical,
          target: next,
          presentation: from ?? frameFor(logical),
          visible: true,
          reason: 'interrupt',
        });
      }
      logical = next;
      stableApply(logical, 'reduced-motion');
      safeInvoke(onStateChange, [logical, { reason: 'reduced-motion', token }], {
        phase: 'state-change',
        token,
      });
      return stateSnapshot();
    }

    const start = from ?? frameFor(logical);
    // Make an opening surface available before playback starts, and keep a
    // closing surface visible until its latest request actually commits. This
    // also establishes the captured frame after an interruption, without a
    // duplicate interrupt apply on the playback path.
    emitApply({
      state: logical,
      target: next,
      presentation: start,
      visible: true,
      reason: 'start',
    });
    let animation;
    try {
      animation = play({
        from: start,
        to: frameFor(next),
        duration,
        state: next,
        token,
        reason,
      });
    } catch (error) {
      target = logical;
      stableApply(logical, 'play-error');
      reportError(error, { phase: 'play', token, state: next });
      return stateSnapshot();
    }

    const record = { animation, token, target: next };
    active = record;

    Promise.resolve(animation?.finished ?? Promise.resolve()).then(
      () => {
        // Both checks matter: a promise can already be queued while another
        // request has replaced the active record.
        if (
          destroyed ||
          serial !== token ||
          active !== record ||
          record.target !== target
        ) {
          return;
        }
        active = null;
        logical = next;
        stableApply(logical, 'finish');
        safeInvoke(onStateChange, [logical, { reason: 'finish', token }], {
          phase: 'state-change',
          token,
        });
        safeInvoke(onMotionEnd, [{ state: logical, token }], {
          phase: 'motion-end',
          token,
        });
      },
      (error) => {
        if (
          destroyed ||
          serial !== token ||
          active !== record ||
          record.target !== target
        ) {
          return;
        }
        active = null;
        const abort = isAbortError(error);
        const errorReason = abort ? 'abort' : 'error';
        safeInvoke(onMotionCancel, [{
          state: logical,
          target,
          token,
          reason: errorReason,
        }], { phase: 'motion-cancel', token, reason: errorReason });
        target = logical;
        stableApply(logical, errorReason);
        if (!abort) {
          reportError(error, { phase: 'finish', token, state: next });
        }
      },
    );

    safeInvoke(onMotionStart, [{
      state: next,
      token,
      from: start,
      to: frameFor(next),
    }], { phase: 'motion-start', token });

    return stateSnapshot();
  }

  function setReducedMotion(value) {
    reduce = Boolean(value);
    if (reduce && active) {
      // Commit the latest requested state without waiting for an animation end
      // event. setOpen performs the same ownership check as a normal request.
      setOpen(target, 'reduced-motion-change');
    }
    return stateSnapshot();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    serial += 1;
    const record = active;
    active = null;
    cancelRecord(record, 'destroy');
  }

  return {
    getState: stateSnapshot,
    setOpen,
    setReducedMotion,
    destroy,
  };
}

/**
 * Estimate release velocity in pixels per second from monotonic pointer
 * samples. A pause starts a fresh sample window so old movement cannot launch
 * a snap after the user has stopped.
 */
export class VelocityTracker {
  constructor({ pauseMs = 120, maxSamples = 5 } = {}) {
    if (!(pauseMs > 0)) throw new RangeError('pauseMs must be positive');
    if (!Number.isInteger(maxSamples) || maxSamples < 2) {
      throw new RangeError('maxSamples must be at least 2');
    }
    this.pauseMs = pauseMs;
    this.maxSamples = maxSamples;
    this.samples = [];
  }

  reset() {
    this.samples = [];
  }

  sample(x, y, timeMs) {
    if (timeMs === undefined) {
      timeMs = y;
      y = 0;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(timeMs)) {
      return false;
    }
    const last = this.samples[this.samples.length - 1];
    if (last && timeMs <= last.timeMs) return false;
    if (last && timeMs - last.timeMs >= this.pauseMs) {
      this.samples = [];
    }
    this.samples.push({ x, y, timeMs });
    if (this.samples.length > this.maxSamples) this.samples.shift();
    return true;
  }

  velocity() {
    const last = this.samples[this.samples.length - 1];
    const first = this.samples[0];
    if (!first || !last || first === last) {
      return { x: 0, y: 0, unit: 'px/s', sampleCount: this.samples.length };
    }
    const seconds = (last.timeMs - first.timeMs) / 1000;
    if (!(seconds > 0)) {
      return { x: 0, y: 0, unit: 'px/s', sampleCount: this.samples.length };
    }
    return {
      x: (last.x - first.x) / seconds,
      y: (last.y - first.y) / seconds,
      unit: 'px/s',
      sampleCount: this.samples.length,
    };
  }
}

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function finiteNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Manage a one-dimensional draggable control with snap points.
 *
 * Pointer callbacks use local pixels and event timestamps in milliseconds.
 * `animateTo` receives release velocity in the same explicit `px/s` unit as
 * `VelocityTracker`. Keyboard actions use the exact same snap/commit path.
 *
 * Snap points and `initial` accept finite numbers or numeric strings; `null`,
 * booleans, empty/whitespace strings, and non-finite values are rejected.
 *
 * @param {object} [options]
 * @param {Array<number|string>} [options.snapPoints=[0, 1]] Snap positions; at least one valid finite value is required.
 * @param {number|string} [options.initial=snapPoints[0]] Starting position, snapped to the nearest point; invalid input falls back to the first snap point.
 * @param {number} [options.pauseMs=120] Sample gap in milliseconds that resets velocity tracking.
 * @param {number} [options.projectionMs=140] Milliseconds of velocity projected after release before choosing a snap point.
 * @param {(position: number, info: {reason: string}) => void} [options.setPosition] Apply a position update. `reason` is initial, drag, release, cancel, keyboard, resize, or a pointer-cancel reason.
 * @param {(motion: {from: number, to: number, velocity: {x: number, y: number, unit: 'px/s', sampleCount: number}, reason: string, key?: string}) => void} [options.animateTo] Animate to a committed snap target after release or keyboard navigation.
 * @param {(info: {position: number}) => void} [options.stopMotion] Stop active host motion; `position` is the latest presented position when readable.
 * @param {() => (number|null)} [options.readPosition] Read the currently presented pixel position, or return `null` when unavailable.
 * @param {(pointerId: number) => void} [options.capturePointer] Capture pointer input when a drag starts.
 * @param {(pointerId: number) => void} [options.releasePointer] Release pointer input once when a drag ends.
 * @param {(commit: {from: number, to: number, velocity: object, reason: string, key?: string}) => void} [options.onCommit] Called after a release or keyboard action commits a snap target and calls `animateTo`.
 * @param {(cancel: {from: number, to: number, reason: string}) => void} [options.onCancel] Called when an active drag is cancelled and the committed snap is restored.
 * @returns {{getState: () => {position: number, committed: number, pointerId: (number|null), snapPoints: number[], destroyed: boolean}, pointerDown: (args?: {pointerId: number, position?: number, timeMs?: number, grabOffset?: number}) => boolean, pointerMove: (args?: {pointerId: number, position?: number, timeMs?: number}) => boolean, pointerUp: (args?: {pointerId: number, position?: number, timeMs?: number}) => {handled: boolean, from?: number, to?: number, velocity?: object, reason?: string}, pointerCancel: (args?: {pointerId: number, reason?: string}) => boolean, lostPointerCapture: (args?: {pointerId: number}) => boolean, key: (keyValue: string) => boolean, setSnapPoints: (nextSnapPoints: Array<number|string>) => void, destroy: () => void}}
 *
 * `setSnapPoints` re-parses the points while preserving the committed
 * position's fractional placement between the old minimum and maximum, then
 * updates the displayed position with reason `resize` unless a drag is active.
 */
export function createSnapController({
  snapPoints = [0, 1],
  initial = snapPoints[0],
  pauseMs = 120,
  projectionMs = 140,
  setPosition = () => {},
  animateTo = () => {},
  stopMotion = () => {},
  readPosition = () => null,
  capturePointer = () => {},
  releasePointer = () => {},
  onCommit = () => {},
  onCancel = () => {},
} = {}) {
  const parsePoints = (raw) => {
    const parsed = [...new Set(
      raw.map(finiteNumber).filter((value) => value !== null),
    )].sort((a, b) => a - b);
    if (parsed.length === 0) throw new RangeError('snapPoints must contain a number');
    return parsed;
  };
  let points = parsePoints(snapPoints);
  let min = points[0];
  let max = points[points.length - 1];
  const nearest = (value) => points.reduce((best, point) => (
    Math.abs(point - value) < Math.abs(best - value) ? point : best
  ), points[0]);
  const clamp = (value) => Math.min(max, Math.max(min, value));

  let position = nearest(finiteNumber(initial) ?? min);
  let committed = position;
  let pointer = null;
  let destroyed = false;
  const tracker = new VelocityTracker({ pauseMs });

  setPosition(position, { reason: 'initial' });

  function readPresented() {
    try {
      const value = readPosition();
      return Number.isFinite(value) ? clamp(value) : null;
    } catch {
      return null;
    }
  }

  function stopCurrentMotion() {
    const presented = readPresented();
    if (presented !== null) position = presented;
    stopMotion({ position });
  }

  function cleanupPointer(id) {
    if (!pointer || pointer.id !== id) return false;
    pointer = null;
    tracker.reset();
    try {
      releasePointer(id);
    } catch {
      // The browser may have released capture already. Logical cleanup still
      // must happen exactly once and cancellation should reach its caller.
    }
    return true;
  }

  function pointerDown({ pointerId, position: pointerPosition, timeMs, grabOffset } = {}) {
    if (destroyed || pointerId === undefined) return false;
    if (pointer) pointerCancel({ pointerId: pointer.id, reason: 'replaced' });
    stopCurrentMotion();
    const local = finiteOr(pointerPosition, position);
    const offset = finiteOr(grabOffset, local - position);
    pointer = { id: pointerId, offset };
    tracker.reset();
    tracker.sample(local, 0, finiteOr(timeMs, 0));
    capturePointer(pointerId);
    return true;
  }

  function pointerMove({ pointerId, position: pointerPosition, timeMs } = {}) {
    if (destroyed || !pointer || pointer.id !== pointerId) return false;
    const local = finiteOr(pointerPosition, position + pointer.offset);
    tracker.sample(local, 0, finiteOr(timeMs, 0));
    position = clamp(local - pointer.offset);
    setPosition(position, { reason: 'drag' });
    return true;
  }

  function finishPointer({ pointerId, position: pointerPosition, timeMs, reason = 'release' } = {}) {
    if (!pointer || pointer.id !== pointerId) return { handled: false };
    pointerMove({ pointerId, position: pointerPosition, timeMs });
    const from = position;
    const velocity = tracker.velocity();
    const projected = clamp(from + velocity.x * (projectionMs / 1000));
    const to = nearest(projected);
    cleanupPointer(pointerId);
    committed = to;
    position = to;
    animateTo({ from, to, velocity, reason });
    onCommit({ from, to, velocity, reason });
    return { handled: true, from, to, velocity, reason };
  }

  function pointerUp(args = {}) {
    return finishPointer({ ...args, reason: 'release' });
  }

  function pointerCancel({ pointerId, reason = 'cancel' } = {}) {
    if (destroyed || !pointer || pointer.id !== pointerId) return false;
    const from = position;
    cleanupPointer(pointerId);
    position = committed;
    setPosition(position, { reason });
    onCancel({ from, to: committed, reason });
    return true;
  }

  function key(keyValue) {
    if (destroyed) return false;
    if (
      keyValue !== 'Home' &&
      keyValue !== 'End' &&
      keyValue !== 'ArrowLeft' &&
      keyValue !== 'ArrowRight'
    ) {
      return false;
    }
    if (pointer) pointerCancel({ pointerId: pointer.id, reason: 'keyboard' });
    stopCurrentMotion();
    const current = position;
    let to;
    if (keyValue === 'Home') to = min;
    else if (keyValue === 'End') to = max;
    else if (keyValue === 'ArrowLeft') {
      to = [...points].reverse().find((point) => point < current - 0.0001) ?? min;
    } else {
      to = points.find((point) => point > current + 0.0001) ?? max;
    }
    const from = current;
    const velocity = { x: 0, y: 0, unit: 'px/s', sampleCount: 0 };
    committed = to;
    position = to;
    animateTo({ from, to, velocity, reason: 'keyboard', key: keyValue });
    onCommit({ from, to, velocity, reason: 'keyboard', key: keyValue });
    return true;
  }

  function setSnapPoints(nextSnapPoints) {
    if (destroyed) return;
    const oldSpan = max - min;
    const fraction = oldSpan > 0 ? (committed - min) / oldSpan : 0;
    points = parsePoints(nextSnapPoints);
    min = points[0];
    max = points[points.length - 1];
    committed = nearest(min + fraction * (max - min));
    if (!pointer) {
      position = committed;
      setPosition(position, { reason: 'resize' });
    }
  }

  function destroy() {
    if (destroyed) return;
    if (pointer) cleanupPointer(pointer.id);
    stopCurrentMotion();
    destroyed = true;
    tracker.reset();
  }

  return {
    getState: () => ({
      position,
      committed,
      pointerId: pointer?.id ?? null,
      snapPoints: [...points],
      destroyed,
    }),
    pointerDown,
    pointerMove,
    pointerUp,
    pointerCancel,
    lostPointerCapture: (args = {}) => pointerCancel({ ...args, reason: 'lost-capture' }),
    key,
    setSnapPoints,
    destroy,
  };
}

function capturePanelFrame(element, view = globalThis) {
  const computed = view.getComputedStyle(element);
  const opacity = Number.parseFloat(computed.opacity);
  return {
    opacity: Number.isFinite(opacity) ? opacity : 1,
    transform: computed.transform === 'none' ? 'translateY(0px)' : computed.transform,
  };
}

function readTranslateX(element, view = globalThis) {
  const transform = view.getComputedStyle(element).transform;
  if (!transform || transform === 'none') return 0;
  if (transform.startsWith('matrix3d(')) {
    const values = transform.slice(9, -1).split(',').map(Number);
    return Number.isFinite(values[12]) ? values[12] : 0;
  }
  const match = transform.match(/^matrix\([^,]+,\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*([^,]+),/);
  return match ? Number.parseFloat(match[1]) || 0 : 0;
}

/** Start the browser demo when this module is loaded by index.html. */
export function startDemo(documentLike = globalThis.document) {
  if (!documentLike) return null;
  const view = documentLike.defaultView ?? globalThis;
  const panel = documentLike.querySelector('[data-details]');
  const toggle = documentLike.querySelector('[data-toggle]');
  const track = documentLike.querySelector('[data-track]');
  const thumb = documentLike.querySelector('[data-thumb]');
  const status = documentLike.querySelector('[data-status]');
  if (!panel || !toggle || !track || !thumb || !status) return null;

  const motionQuery = view.matchMedia?.('(prefers-reduced-motion: reduce)');
  let reduced = Boolean(motionQuery?.matches);
  let panelAnimation = null;
  let dragAnimation = null;

  const setStatus = (text) => {
    status.textContent = text;
  };

  const disclosure = createDisclosureController({
    initial: CLOSED,
    reducedMotion: reduced,
    capture: () => capturePanelFrame(panel, view),
    apply: ({ presentation, target, visible, reason }) => {
      panel.hidden = !visible;
      panel.style.opacity = String(presentation.opacity);
      panel.style.transform = presentation.transform;
      toggle.setAttribute('aria-expanded', String(target === OPEN));
      setStatus(`details: ${target}; reduced motion: ${reduced ? 'on' : 'off'} (${reason})`);
    },
    play: ({ from, to, duration }) => {
      panelAnimation?.cancel();
      panelAnimation = panel.animate([from, to], {
        duration,
        easing: 'cubic-bezier(.2,.8,.2,1)',
        fill: 'forwards',
      });
      return panelAnimation;
    },
  });

  const onToggleClick = () => {
    disclosure.setOpen(disclosure.getState().target !== OPEN, 'toggle');
  };
  toggle.addEventListener('click', onToggleClick);

  const maxPosition = () => Math.max(0, track.clientWidth - thumb.offsetWidth - 2 * thumb.offsetLeft);
  const computeSnapPoints = () => [0, 0.5, 1].map((fraction) => fraction * maxPosition());
  const displayPosition = (value) => {
    const max = maxPosition();
    const clamped = Math.min(max, Math.max(0, value));
    thumb.style.transform = `translateX(${clamped}px)`;
    thumb.setAttribute('aria-valuenow', String(max ? Math.round((clamped / max) * 100) : 0));
    setStatus(`snap: ${Math.round(clamped)}px; reduced motion: ${reduced ? 'on' : 'off'}`);
  };

  const snap = createSnapController({
    snapPoints: computeSnapPoints(),
    initial: 0,
    pauseMs: 120,
    projectionMs: 140,
    setPosition: displayPosition,
    readPosition: () => readTranslateX(thumb, view),
    stopMotion: () => {
      dragAnimation?.commitStyles?.();
      dragAnimation?.cancel?.();
      dragAnimation = null;
    },
    animateTo: ({ from, to, velocity }) => {
      dragAnimation?.cancel?.();
      if (reduced || from === to) {
        displayPosition(to);
        dragAnimation = null;
        return;
      }
      const animation = thumb.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        {
          duration: 220 - Math.min(100, Math.abs(velocity.x) * 0.04),
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'forwards',
        },
      );
      dragAnimation = animation;
      animation.finished.then(() => {
        if (dragAnimation !== animation) return;
        displayPosition(to);
        animation.cancel();
        dragAnimation = null;
      }, () => {
        if (dragAnimation === animation) dragAnimation = null;
      });
    },
    capturePointer: (pointerId) => thumb.setPointerCapture?.(pointerId),
    releasePointer: (pointerId) => {
      if (thumb.hasPointerCapture?.(pointerId)) thumb.releasePointerCapture(pointerId);
    },
  });

  // Keep pointer coordinates in track space so subtracting grabOffset never
  // clips reachable travel below maxPosition().
  const localX = (event) => event.clientX - track.getBoundingClientRect().left;
  const onPointerDown = (event) => {
    event.preventDefault();
    const x = localX(event);
    const current = readTranslateX(thumb, view);
    snap.pointerDown({
      pointerId: event.pointerId,
      position: x,
      timeMs: event.timeStamp,
      grabOffset: x - current,
    });
  };
  const onPointerMove = (event) => {
    snap.pointerMove({ pointerId: event.pointerId, position: localX(event), timeMs: event.timeStamp });
  };
  const onPointerUp = (event) => {
    snap.pointerUp({ pointerId: event.pointerId, position: localX(event), timeMs: event.timeStamp });
  };
  const onPointerCancel = (event) => {
    snap.pointerCancel({ pointerId: event.pointerId });
  };
  const onLostPointerCapture = (event) => {
    snap.lostPointerCapture({ pointerId: event.pointerId });
  };
  const onKeyDown = (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      snap.key(event.key);
    }
  };
  thumb.addEventListener('pointerdown', onPointerDown);
  thumb.addEventListener('pointermove', onPointerMove);
  thumb.addEventListener('pointerup', onPointerUp);
  thumb.addEventListener('pointercancel', onPointerCancel);
  thumb.addEventListener('lostpointercapture', onLostPointerCapture);
  thumb.addEventListener('keydown', onKeyDown);

  const onResize = () => snap.setSnapPoints(computeSnapPoints());
  let resizeObserver = null;
  if (typeof view.ResizeObserver === 'function') {
    resizeObserver = new view.ResizeObserver(onResize);
    resizeObserver.observe(track);
  } else {
    view.addEventListener?.('resize', onResize);
  }

  const onReducedMotionChange = (event) => {
    reduced = Boolean(event.matches);
    disclosure.setReducedMotion(reduced);
    if (reduced && dragAnimation) {
      dragAnimation.cancel();
      dragAnimation = null;
      displayPosition(snap.getState().position);
    }
    setStatus(`reduced motion: ${reduced ? 'on' : 'off'}`);
  };
  motionQuery?.addEventListener?.('change', onReducedMotionChange);

  const destroy = () => {
    toggle.removeEventListener('click', onToggleClick);
    thumb.removeEventListener('pointerdown', onPointerDown);
    thumb.removeEventListener('pointermove', onPointerMove);
    thumb.removeEventListener('pointerup', onPointerUp);
    thumb.removeEventListener('pointercancel', onPointerCancel);
    thumb.removeEventListener('lostpointercapture', onLostPointerCapture);
    thumb.removeEventListener('keydown', onKeyDown);
    resizeObserver?.disconnect();
    view.removeEventListener?.('resize', onResize);
    motionQuery?.removeEventListener?.('change', onReducedMotionChange);
    disclosure.destroy();
    snap.destroy();
    if (view.motionDemo === demo) delete view.motionDemo;
  };

  // Keep these handles available for manual smoke checks in DevTools.
  const demo = { disclosure, snap, onReducedMotionChange, destroy };
  if (view.window) view.window.motionDemo = demo;
  return demo;
}

if (typeof document !== 'undefined') startDemo(document);
