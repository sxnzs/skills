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

const FRAMES = Object.freeze({
  [OPEN]: Object.freeze({ opacity: 1, transform: 'translateY(0px)' }),
  [CLOSED]: Object.freeze({ opacity: 0, transform: 'translateY(-8px)' }),
});

const toState = (value) => (value === OPEN || value === true ? OPEN : CLOSED);

/**
 * Coordinate imperative animation with the state that requested it.
 *
 * `logical` is the committed state and `target` the latest requested one. In
 * reduced motion, requests commit synchronously without calling `play`.
 * Callback errors go to `onError` and never interrupt a state change.
 *
 * @typedef {{opacity: number, transform: string}} Frame
 * @param {object} [options]
 * @param {'open'|'closed'|boolean} [options.initial='closed']
 * @param {boolean} [options.reducedMotion=false]
 * @param {number} [options.duration=180] Passed through to `play`.
 * @param {() => (Frame|null)} [options.capture] Read the presented frame before an interruption. `null` or a throw falls back to the committed frame.
 * @param {(change: {state: string, target: string, presentation: Frame, visible: boolean, reason: string}) => void} [options.apply] Render a frame. `reason` is initial, stable, start, finish, abort, error, play-error, reduced-motion or the reason given to `setOpen`.
 * @param {(motion: {from: Frame, to: Frame, duration: number, state: string, token: number, reason: string}) => {finished?: Promise<unknown>, cancel?: () => void}} [options.play] Start playback and return a Web Animation or a fake with the same shape.
 * @param {(state: string, info: {reason: string, token: number}) => void} [options.onStateChange] A request committed `logical`.
 * @param {(info: {state: string, token: number, from: Frame, to: Frame}) => void} [options.onMotionStart] Playback started. Exactly one end or cancel with the same `token` follows.
 * @param {(info: {state: string, token: number}) => void} [options.onMotionEnd] Playback finished and committed.
 * @param {(info: {state: string, target: string, token: number, reason: string}) => void} [options.onMotionCancel] Playback stopped early. `reason` is interrupt, reduced-motion, abort, error or destroy.
 * @param {(error: unknown, info: {phase: string, token?: number, state?: string, reason?: string}) => void} [options.onError]
 */
export function createDisclosureController({
  initial = CLOSED,
  reducedMotion = false,
  duration = 180,
  capture = () => null,
  apply = () => {},
  play = () => ({}),
  onStateChange = () => {},
  onMotionStart = () => {},
  onMotionEnd = () => {},
  onMotionCancel = () => {},
  onError = () => {},
} = {}) {
  let logical = toState(initial);
  let target = logical;
  let serial = 0;
  let active = null;
  let reduce = Boolean(reducedMotion);
  let destroyed = false;

  const reportError = (error, info) => {
    try {
      onError(error, info);
    } catch {
      // Error reporting must never break the state machine.
    }
  };

  const safeInvoke = (info, callback, ...args) => {
    try {
      return callback(...args);
    } catch (error) {
      reportError(error, info);
    }
  };

  const present = (reason, presentation = FRAMES[logical], visible = logical === OPEN) => {
    safeInvoke({ phase: 'apply', reason }, apply, {
      state: logical, target, presentation, visible, reason,
    });
  };

  const commit = (next, reason, token) => {
    logical = next;
    present(reason);
    if (!destroyed && serial === token) {
      safeInvoke({ phase: 'state-change', token }, onStateChange, next, { reason, token });
    }
  };

  const notifyCancel = (token, reason, requested = target) => {
    safeInvoke({ phase: 'motion-cancel', token, reason }, onMotionCancel, {
      state: logical, target: requested, token, reason,
    });
  };

  const cancelActive = (reason) => {
    if (!active) return;
    const { animation, token } = active;
    active = null;
    safeInvoke({ phase: 'cancel', token }, () => animation?.cancel?.());
    notifyCancel(token, reason);
  };

  const getState = () => ({
    logical,
    target,
    animating: active !== null,
    token: serial,
    reducedMotion: reduce,
    destroyed,
  });

  function setOpen(nextValue, reason = 'request') {
    if (destroyed) return getState();

    const next = toState(nextValue);
    const token = ++serial;
    target = next;

    // Capture before canceling, which discards the presented frame.
    const previous = active;
    const interrupted = previous !== null;
    const captured = interrupted ? safeInvoke({ phase: 'capture' }, capture) : null;
    // A capture callback may have issued a newer request or destroyed the controller.
    if (destroyed || serial !== token) return getState();
    // Only cancel the playback this request actually observed.
    if (active === previous) {
      cancelActive(reduce ? 'reduced-motion' : 'interrupt');
    }
    // onMotionCancel may have made a newer request, which now owns the surface.
    if (destroyed || serial !== token) return getState();

    // Reversing toward the committed state still needs playback from the
    // captured frame. Only an already resting surface can skip it.
    if (next === logical && !interrupted) {
      present(reason === 'request' ? 'stable' : reason);
      return getState();
    }

    if (reduce) {
      commit(next, 'reduced-motion', token);
      return getState();
    }

    const from = captured ?? FRAMES[logical];
    const to = FRAMES[next];
    // Show an opening surface before playback starts, and keep a closing one
    // visible until its request commits.
    present('start', from, true);
    if (destroyed || serial !== token) return getState();
    // apply or onError may have enabled reduced motion during the start frame.
    if (reduce) {
      commit(next, 'reduced-motion', token);
      return getState();
    }
    let animation;
    try {
      animation = play({ from, to, duration, state: next, token, reason });
    } catch (error) {
      if (!destroyed && serial === token) {
        target = logical;
        present('play-error');
      }
      reportError(error, { phase: 'play', token, state: next });
      return getState();
    }

    // play may have re-entered the controller, been destroyed, or reduced
    // motion may have been enabled while it ran.
    if (destroyed || serial !== token || reduce) {
      safeInvoke({ phase: 'cancel', token }, () => animation?.cancel?.());
      if (!destroyed && serial === token && reduce) {
        commit(next, 'reduced-motion', token);
      }
      return getState();
    }

    const record = { animation, token };
    active = record;

    // A finished promise can already be queued when a newer request takes over,
    // so it settles only while its own record is still active.
    const release = () => {
      if (destroyed || serial !== token || active !== record) return false;
      active = null;
      return true;
    };

    Promise.resolve(animation?.finished).then(
      () => {
        if (!release()) return;
        commit(next, 'finish', token);
        safeInvoke({ phase: 'motion-end', token }, onMotionEnd, { state: next, token });
      },
      (error) => {
        if (!release()) return;
        const failure = error?.name === 'AbortError' ? 'abort' : 'error';
        target = logical;
        present(failure);
        if (failure === 'error') reportError(error, { phase: 'finish', token, state: next });
        notifyCancel(token, failure, next);
      },
    );

    safeInvoke({ phase: 'motion-start', token }, onMotionStart, { state: next, token, from, to });
    return getState();
  }

  function setReducedMotion(value) {
    reduce = Boolean(value);
    // Commit the in-flight request now instead of waiting for its playback.
    if (reduce && active) setOpen(target);
    return getState();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    serial += 1;
    target = logical;
    cancelActive('destroy');
    present('destroy');
  }

  present('initial');
  return { getState, setOpen, setReducedMotion, destroy };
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

  /** Returns false, recording nothing, unless every value is finite and time advances. */
  sample(x, y, timeMs) {
    if (![x, y, timeMs].every(Number.isFinite)) return false;
    const last = this.samples.at(-1);
    if (last && timeMs <= last.timeMs) return false;
    if (last && timeMs - last.timeMs >= this.pauseMs) this.reset();
    this.samples.push({ x, y, timeMs });
    if (this.samples.length > this.maxSamples) this.samples.shift();
    return true;
  }

  velocity() {
    const sampleCount = this.samples.length;
    if (sampleCount < 2) return { x: 0, y: 0, unit: 'px/s', sampleCount };
    const first = this.samples[0];
    const last = this.samples.at(-1);
    const seconds = (last.timeMs - first.timeMs) / 1000;
    return {
      x: (last.x - first.x) / seconds,
      y: (last.y - first.y) / seconds,
      unit: 'px/s',
      sampleCount,
    };
  }
}

const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback);

/** Accept finite numbers and numeric strings; anything else, including '' and null, is NaN. */
function toFinite(value) {
  const numeric = typeof value === 'number' || (typeof value === 'string' && value.trim() !== '');
  return numeric ? finiteOr(Number(value), NaN) : NaN;
}

function parsePoints(raw) {
  const points = [...new Set(raw.map(toFinite))]
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (points.length === 0) throw new RangeError('snapPoints must contain a number');
  return points;
}

/**
 * Manage a one-dimensional draggable control with snap points.
 *
 * Positions are pixels, timestamps are milliseconds and velocity is `px/s`.
 * Release and keyboard actions share one commit path. `committed` is always a
 * snap point; `position` follows the pointer during a drag.
 *
 * @typedef {{from: number, to: number, velocity: {x: number, y: number, unit: 'px/s', sampleCount: number}, reason: 'release'|'keyboard', key?: string}} Commit
 * @param {object} [options]
 * @param {Array<number|string>} [options.snapPoints=[0, 1]] Finite numbers or numeric strings; other entries are dropped and at least one must remain.
 * @param {number|string} [options.initial] Snapped to the nearest point; invalid input uses the lowest.
 * @param {number} [options.pauseMs=120] Sample gap that resets velocity.
 * @param {number} [options.projectionMs=140] How far ahead release velocity is projected when choosing a snap point.
 * @param {(position: number, info: {reason: string}) => void} [options.setPosition] Render a position without animation. `reason` is initial, drag, resize or a cancel reason.
 * @param {(commit: Commit) => void} [options.animateTo] Animate to a newly committed snap point.
 * @param {(info: {position: number}) => void} [options.stopMotion] Stop host motion and hold `position`.
 * @param {() => (number|null)} [options.readPosition] Read the presented position, or `null` when unavailable.
 * @param {(pointerId: number) => void} [options.capturePointer]
 * @param {(pointerId: number) => void} [options.releasePointer] Called once per drag.
 * @param {(commit: Commit) => void} [options.onCommit]
 * @param {(cancel: {from: number, to: number, reason: string}) => void} [options.onCancel] A drag was cancelled and the committed snap restored.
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
  let points = parsePoints(snapPoints);
  const min = () => points[0];
  const max = () => points.at(-1);
  const clamp = (value) => Math.min(max(), Math.max(min(), value));
  const nearest = (value) => points.reduce((best, point) => (
    Math.abs(point - value) < Math.abs(best - value) ? point : best
  ));

  let committed = nearest(finiteOr(toFinite(initial), min()));
  let committedFraction = (max() - min()) > 0 ? (committed - min()) / (max() - min()) : 0;
  let position = committed;
  let pointer = null;
  let destroyed = false;
  const tracker = new VelocityTracker({ pauseMs });

  // Arrows step from the committed point, not the presented position, so
  // repeated presses advance even while an earlier step is still animating.
  const next = () => points.find((point) => point > committed) ?? max();
  const previous = () => points.findLast((point) => point < committed) ?? min();
  const keyTargets = new Map([
    ['ArrowRight', next],
    ['ArrowUp', next],
    ['ArrowLeft', previous],
    ['ArrowDown', previous],
    ['Home', min],
    ['End', max],
  ]);

  function stopCurrentMotion() {
    try {
      position = clamp(finiteOr(readPosition(), position));
    } catch {
      // Keep the last known position when the host cannot be read.
    }
    stopMotion({ position });
  }

  function endDrag(drag = pointer) {
    if (!drag) return;
    if (pointer === drag) pointer = null;
    try {
      releasePointer(drag.id);
    } catch {
      // The browser may have released capture already.
    }
  }

  function commitTo(to, details) {
    const commit = { from: position, to, ...details };
    committed = to;
    const span = max() - min();
    if (span > 0) committedFraction = (committed - min()) / span;
    position = to;
    animateTo(commit);
    onCommit(commit);
    return commit;
  }

  function pointerDown({ pointerId, position: local, timeMs, grabOffset } = {}) {
    if (destroyed || pointerId === undefined || pointer !== null) return false;
    stopCurrentMotion();
    if (destroyed || pointer !== null) return false;
    const start = finiteOr(local, position);
    const drag = { id: pointerId, offset: finiteOr(grabOffset, start - position) };
    pointer = drag;
    tracker.reset();
    tracker.sample(start, 0, timeMs);
    try {
      capturePointer(pointerId);
    } catch (error) {
      if (pointer === drag) pointer = null;
      tracker.reset();
      throw error;
    }
    return true;
  }

  function pointerMove({ pointerId, position: local, timeMs } = {}) {
    if (pointer === null || pointer.id !== pointerId) return false;
    const current = finiteOr(local, position + pointer.offset);
    tracker.sample(current, 0, timeMs);
    position = clamp(current - pointer.offset);
    setPosition(position, { reason: 'drag' });
    return true;
  }

  function pointerUp(event = {}) {
    const drag = pointer;
    if (!pointerMove(event)) return { handled: false };
    if (destroyed || pointer !== drag) return { handled: false };
    const velocity = tracker.velocity();
    endDrag(drag);
    const to = nearest(clamp(position + velocity.x * (projectionMs / 1000)));
    return { handled: true, ...commitTo(to, { velocity, reason: 'release' }) };
  }

  function pointerCancel({ pointerId, reason = 'cancel' } = {}) {
    if (destroyed || pointer === null || pointer.id !== pointerId) return false;
    const drag = pointer;
    const from = position;
    endDrag(drag);
    if (destroyed) return true;
    position = committed;
    setPosition(position, { reason });
    onCancel({ from, to: committed, reason });
    return true;
  }

  /** Returns whether the key was handled. */
  function key(name) {
    const findTarget = keyTargets.get(name);
    if (destroyed || !findTarget) return false;
    if (pointer) pointerCancel({ pointerId: pointer.id, reason: 'keyboard' });
    if (destroyed) return true;
    stopCurrentMotion();
    if (destroyed) return true;
    commitTo(findTarget(), {
      velocity: { x: 0, y: 0, unit: 'px/s', sampleCount: 0 },
      reason: 'keyboard',
      key: name,
    });
    return true;
  }

  /** Replace the points, keeping the committed position's fraction of the range. */
  function setSnapPoints(nextSnapPoints) {
    if (destroyed) return;
    points = parsePoints(nextSnapPoints);
    committed = nearest(min() + committedFraction * (max() - min()));
    if (!pointer) {
      position = committed;
      setPosition(position, { reason: 'resize' });
      return;
    }
    const clamped = clamp(position);
    if (clamped !== position) {
      pointer.offset += position - clamped;
      position = clamped;
      setPosition(position, { reason: 'resize' });
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (pointer) endDrag();
    stopCurrentMotion();
  }

  setPosition(position, { reason: 'initial' });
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
    lostPointerCapture: ({ pointerId } = {}) => pointerCancel({ pointerId, reason: 'lost-capture' }),
    key,
    setSnapPoints,
    destroy,
  };
}

/** Wire both controllers to index.html. Returns null when its elements are absent. */
export function startDemo(document = globalThis.document) {
  const view = document?.defaultView;
  if (!view) return null;
  const [panel, toggle, track, thumb, status] = ['details', 'toggle', 'track', 'thumb', 'status']
    .map((name) => document.querySelector(`[data-${name}]`));
  if (!panel || !toggle || !track || !thumb || !status) return null;
  // Restarting on the same view tears down the previous demo first.
  if (typeof view.motionDemo?.destroy === 'function') view.motionDemo.destroy();

  const easing = 'cubic-bezier(.2,.8,.2,1)';
  const motionQuery = view.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const listen = (target, type, listener) => {
    target.addEventListener(type, listener, { signal: listeners.signal });
  };
  const setStatus = (text) => {
    status.textContent = `${text}; reduced motion: ${motionQuery.matches ? 'on' : 'off'}`;
  };

  // Neither animation fills forwards: a finished effect that keeps filling
  // overrides every later inline style, including reduced-motion commits.
  const disclosure = createDisclosureController({
    reducedMotion: motionQuery.matches,
    capture: () => {
      const { opacity, transform } = view.getComputedStyle(panel);
      return { opacity: Number(opacity), transform };
    },
    apply: ({ presentation, target, visible, reason }) => {
      panel.hidden = !visible;
      panel.style.opacity = String(presentation.opacity);
      panel.style.transform = presentation.transform;
      toggle.setAttribute('aria-expanded', String(target === OPEN));
      setStatus(`details: ${target} (${reason})`);
    },
    play: ({ from, to, duration }) => panel.animate([from, to], { duration, easing }),
  });
  listen(toggle, 'click', () => {
    disclosure.setOpen(disclosure.getState().target !== OPEN, 'toggle');
  });

  let thumbAnimation = null;
  const maxPosition = () => Math.max(0, track.clientWidth - thumb.offsetWidth - 2 * thumb.offsetLeft);
  const snapPoints = () => [0, 0.5, 1].map((fraction) => fraction * maxPosition());
  const place = (position) => {
    const max = maxPosition();
    const clamped = Math.min(max, Math.max(0, position));
    thumbAnimation?.cancel();
    thumb.style.transform = `translateX(${clamped}px)`;
    thumb.setAttribute('aria-valuenow', String(max ? Math.round((clamped / max) * 100) : 0));
    setStatus(`snap: ${Math.round(clamped)}px`);
  };

  const snap = createSnapController({
    snapPoints: snapPoints(),
    setPosition: place,
    readPosition: () => new view.DOMMatrixReadOnly(view.getComputedStyle(thumb).transform).m41,
    stopMotion: ({ position }) => place(position),
    animateTo: ({ from, to, velocity }) => {
      // Commit the resting style and value first; playback only covers the trip.
      place(to);
      if (motionQuery.matches || from === to) return;
      thumbAnimation = thumb.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: 220 - Math.min(100, Math.abs(velocity.x) * 0.04), easing },
      );
    },
    capturePointer: (pointerId) => thumb.setPointerCapture(pointerId),
    releasePointer: (pointerId) => thumb.releasePointerCapture(pointerId),
  });

  // Track-local coordinates stay anchored when a centered track moves.
  const localX = (event) => event.clientX - (track.getBoundingClientRect?.().left ?? 0);
  const pointerInput = (event) => ({
    pointerId: event.pointerId,
    position: localX(event),
    timeMs: event.timeStamp,
  });
  listen(thumb, 'pointerdown', (event) => {
    if (event.button === 0 && event.isPrimary !== false) snap.pointerDown(pointerInput(event));
  });
  listen(thumb, 'pointermove', (event) => snap.pointerMove(pointerInput(event)));
  listen(thumb, 'pointerup', (event) => snap.pointerUp(pointerInput(event)));
  listen(thumb, 'pointercancel', (event) => snap.pointerCancel({ pointerId: event.pointerId }));
  listen(thumb, 'lostpointercapture', (event) => snap.lostPointerCapture(event));
  listen(thumb, 'keydown', (event) => {
    if (snap.key(event.key)) event.preventDefault();
  });

  const resizeObserver = new view.ResizeObserver(() => {
    // A hidden track measures zero; a visible narrow track can still have
    // zero travel and must not keep its old transform.
    if (track.clientWidth > 0) snap.setSnapPoints(snapPoints());
  });
  resizeObserver.observe(track);

  listen(motionQuery, 'change', () => {
    disclosure.setReducedMotion(motionQuery.matches);
    if (motionQuery.matches) place(snap.getState().position);
    setStatus('preference changed');
  });

  // Exposed for manual checks in DevTools.
  const demo = {
    disclosure,
    snap,
    destroy() {
      listeners.abort();
      resizeObserver.disconnect();
      disclosure.destroy();
      snap.destroy();
      if (view.motionDemo === demo) delete view.motionDemo;
    },
  };
  view.motionDemo = demo;
  return demo;
}

if (globalThis.document) startDemo(globalThis.document);
