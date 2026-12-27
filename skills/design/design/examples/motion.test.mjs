import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  createDisclosureController,
  createSnapController,
  startDemo,
  VelocityTracker,
} from './motion.mjs';

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

function deferredAnimations() {
  const records = [];
  const play = (options) => {
    const { promise: finished, resolve: finish, reject: fail } = Promise.withResolvers();
    const record = { ...options, cancelled: false, finish, fail };
    records.push(record);
    // Deliberately leave `finished` pending on cancel: the tests can resolve a
    // stale promise later to model a callback already queued by the browser.
    return { finished, cancel: () => { record.cancelled = true; } };
  };
  return { play, records };
}

test('latest disclosure request owns a queued completion after reversal', async () => {
  const fake = deferredAnimations();
  const applied = [];
  const controller = createDisclosureController({
    play: fake.play,
    capture: () => ({ opacity: 0.45, transform: 'matrix(1, 0, 0, 1, 0, -4)' }),
    apply: (change) => applied.push(change),
  });

  controller.setOpen(true);
  fake.records[0].finish();
  await flush();
  assert.equal(controller.getState().logical, 'open');

  controller.setOpen(false);
  const staleClose = fake.records[1];
  // Queue the old completion before issuing the reopening request. A browser
  // can deliver this promise callback even after cancel() has been called.
  staleClose.finish();
  controller.setOpen(true);
  await flush();

  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().target, 'open');
  assert.equal(controller.getState().animating, true);
  assert.equal(fake.records[2].from.opacity, 0.45);
  fake.records[2].finish();
  await flush();
  assert.equal(controller.getState().animating, false);
  assert.equal(applied.at(-1).visible, true);
  assert.equal(applied.at(-1).target, 'open');
  assert.equal(staleClose.cancelled, true);
});

test('reversal toward an initial closed state continues from its visible frame', () => {
  const fake = deferredAnimations();
  const controller = createDisclosureController({
    play: fake.play,
    capture: () => ({opacity: 0.4, transform: 'translateY(-4px)'}),
  });
  controller.setOpen(true);
  controller.setOpen(false);
  assert.equal(fake.records.length, 2);
  assert.equal(fake.records[1].from.opacity, 0.4);
  assert.equal(fake.records[1].to.opacity, 0);
  assert.equal(controller.getState().animating, true);
});

test('negative control: an unowned stale completion would hide a reopened surface', async () => {
  const source = await readFile(new URL('./motion.mjs', import.meta.url), 'utf8');
  const guard = 'if (destroyed || serial !== token || active !== record) return false;';
  assert.ok(source.includes(guard));
  const unsafe = await import(`data:text/javascript;base64,${Buffer.from(source.replace(guard, '')).toString('base64')}`);
  const fake = deferredAnimations();
  const controller = unsafe.createDisclosureController({ play: fake.play });
  controller.setOpen(true);
  fake.records[0].finish();
  await flush();
  controller.setOpen(false);
  fake.records[1].finish();
  controller.setOpen(true);
  await flush();

  // With only the completion guard removed, the queued obsolete close commits
  // after the latest reopening request.
  assert.equal(controller.getState().logical, 'closed');
});

test('reduced motion commits logical state without an animation end event', () => {
  let playCalls = 0;
  const applied = [];
  const controller = createDisclosureController({
    reducedMotion: true,
    play: () => { playCalls += 1; },
    apply: (change) => applied.push(change),
  });

  controller.setOpen(true);

  assert.equal(playCalls, 0);
  assert.deepEqual(controller.getState(), {
    logical: 'open',
    target: 'open',
    animating: false,
    token: 1,
    reducedMotion: true,
    destroyed: false,
  });
  assert.equal(applied.at(-1).visible, true);
  assert.equal(applied.at(-1).reason, 'reduced-motion');
});

test('enabling reduced motion commits the in-flight target immediately', () => {
  const fake = deferredAnimations();
  const controller = createDisclosureController({ play: fake.play });
  controller.setOpen(true);
  assert.equal(controller.getState().animating, true);

  controller.setReducedMotion(true);

  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
  assert.equal(fake.records[0].cancelled, true);
});

test('velocity is measured in px/s and old samples expire after a pause', () => {
  const tracker = new VelocityTracker({ pauseMs: 120 });
  tracker.sample(0, 0, 0);
  tracker.sample(10, 0, 100);
  assert.deepEqual(tracker.velocity(), { x: 100, y: 0, unit: 'px/s', sampleCount: 2 });

  tracker.sample(30, 0, 300); // 200 ms gap: start a fresh release window.
  assert.deepEqual(tracker.velocity(), { x: 0, y: 0, unit: 'px/s', sampleCount: 1 });
  tracker.sample(40, 0, 350);
  assert.equal(tracker.velocity().x, 200);
  assert.equal(tracker.velocity().unit, 'px/s');
});

test('snap release uses measured velocity, then resets stale velocity after a pause', () => {
  const animations = [];
  const captured = [];
  const released = [];
  const controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    pauseMs: 120,
    projectionMs: 200,
    setPosition: () => {},
    animateTo: (motion) => animations.push(motion),
    capturePointer: (id) => captured.push(id),
    releasePointer: (id) => released.push(id),
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 });
  controller.pointerMove({ pointerId: 1, position: 40, timeMs: 100 });
  const quick = controller.pointerUp({ pointerId: 1, position: 80, timeMs: 150 });
  assert.equal(quick.velocity.unit, 'px/s');
  assert.equal(quick.velocity.x, 533.3333333333334);
  assert.equal(quick.to, 100);

  controller.pointerDown({ pointerId: 2, position: 100, timeMs: 0, grabOffset: 0 });
  controller.pointerMove({ pointerId: 2, position: 20, timeMs: 50 });
  const paused = controller.pointerUp({ pointerId: 2, position: 25, timeMs: 250 });
  assert.deepEqual(paused.velocity, { x: 0, y: 0, unit: 'px/s', sampleCount: 1 });
  assert.equal(paused.to, 0);
  assert.deepEqual(captured, [1, 2]);
  assert.deepEqual(released, [1, 2]);
  assert.equal(animations[0].velocity.unit, 'px/s');
  assert.equal(animations[1].velocity.x, 0);
});

test('pointer cancellation restores the committed snap and releases capture once', () => {
  const positions = [];
  const releases = [];
  const commits = [];
  const cancels = [];
  const controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    setPosition: (value, change) => positions.push({ value, reason: change.reason }),
    capturePointer: () => {},
    releasePointer: (id) => releases.push(id),
    onCommit: (commit) => commits.push(commit),
    onCancel: (cancel) => cancels.push(cancel),
  });

  controller.pointerDown({ pointerId: 9, position: 0, timeMs: 0, grabOffset: 0 });
  controller.pointerMove({ pointerId: 9, position: 60, timeMs: 40 });
  assert.equal(controller.pointerCancel({ pointerId: 9 }), true);
  assert.equal(controller.getState().pointerId, null);
  assert.equal(controller.getState().position, 0);
  assert.deepEqual(releases, [9]);
  assert.equal(commits.length, 0);
  assert.equal(cancels.length, 1);
  assert.equal(cancels[0].reason, 'cancel');
  assert.equal(controller.lostPointerCapture({ pointerId: 9 }), false);
  assert.equal(releases.length, 1);
  assert.deepEqual(positions.at(-1), { value: 0, reason: 'cancel' });
});

test('keyboard arrows use the same snap commit path', () => {
  const motions = [];
  const commits = [];
  const controller = createSnapController({
    snapPoints: [0, 100, 200],
    initial: 0,
    animateTo: (motion) => motions.push(motion),
    onCommit: (commit) => commits.push(commit),
  });

  assert.equal(controller.key('ArrowRight'), true);
  assert.equal(motions[0].to, 100);
  assert.equal(motions[0].velocity.unit, 'px/s');
  assert.equal(commits[0].reason, 'keyboard');
  assert.equal(controller.key('End'), true);
  assert.equal(motions[1].to, 200);
  assert.equal(controller.key('ArrowLeft'), true);
  assert.equal(motions[2].to, 100);
  assert.equal(controller.key('ArrowUp'), true);
  assert.equal(motions[3].to, 200);
  assert.equal(controller.key('ArrowDown'), true);
  assert.equal(motions[4].to, 100);
});

test('repeated arrows advance while the previous step is still animating', () => {
  const motions = [];
  const controller = createSnapController({
    snapPoints: [0, 100, 200],
    readPosition: () => 5, // Playback has barely left the first point.
    animateTo: (motion) => motions.push(motion),
  });

  controller.key('ArrowRight');
  controller.key('ArrowRight');
  assert.deepEqual(motions.map(({ from, to }) => [from, to]), [[5, 100], [5, 200]]);
});

test('setSnapPoints keeps the committed fraction and leaves an active drag alone', () => {
  const positions = [];
  const controller = createSnapController({
    snapPoints: [0, 100, 200],
    initial: 100,
    setPosition: (value, { reason }) => positions.push([value, reason]),
  });

  controller.setSnapPoints([0, 40, 80]);
  assert.equal(controller.getState().committed, 40);
  assert.deepEqual(positions.at(-1), [40, 'resize']);

  controller.pointerDown({ pointerId: 1, position: 40, timeMs: 0 });
  controller.pointerMove({ pointerId: 1, position: 60, timeMs: 20 });
  controller.setSnapPoints([0, 100, 200]);
  assert.equal(controller.getState().position, 60);
  controller.pointerCancel({ pointerId: 1 });
  assert.deepEqual(positions.at(-1), [100, 'cancel']);
});

test('unsupported keys do not cancel an active drag or stop motion', () => {
  let stops = 0;
  let cancels = 0;
  const controller = createSnapController({
    snapPoints: [0, 100, 200],
    initial: 0,
    stopMotion: () => { stops += 1; },
    onCancel: () => { cancels += 1; },
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 });
  controller.pointerMove({ pointerId: 1, position: 50, timeMs: 20 });
  stops = 0;
  assert.equal(controller.key('Tab'), false);
  assert.equal(controller.getState().pointerId, 1);
  assert.equal(controller.getState().position, 50);
  assert.equal(stops, 0);
  assert.equal(cancels, 0);
});

test('disclosure restores committed state on play throw and finish rejection', async () => {
  const applied = [];
  const errors = [];
  const deferred = deferredAnimations();
  let shouldThrow = true;
  const controller = createDisclosureController({
    initial: 'closed',
    apply: (event) => applied.push(event),
    onError: (err, info) => errors.push({ err, info }),
    play: (options) => {
      if (shouldThrow) throw new Error('play failed');
      return deferred.play(options);
    },
  });

  controller.setOpen(true);
  assert.equal(controller.getState().target, 'closed');
  assert.equal(applied.at(-1).visible, false);
  assert.equal(applied.at(-1).reason, 'play-error');
  assert.equal(errors.length, 1);

  shouldThrow = false;
  controller.setOpen(true);
  deferred.records[0].fail(new Error('animation failed'));
  await flush();
  assert.equal(controller.getState().target, 'closed');
  assert.equal(controller.getState().animating, false);
  assert.equal(applied.at(-1).visible, false);
  assert.equal(applied.at(-1).reason, 'error');
  assert.equal(errors.length, 2);
});

function fakeDemo({ reducedMotion = true } = {}) {
  const element = (extra = {}) => Object.assign(new EventTarget(), {
    style: {},
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value; },
    animate: () => ({ cancel() {} }),
    setPointerCapture() {},
    releasePointerCapture() {},
    ...extra,
  });
  const elements = {
    details: element(),
    toggle: element(),
    track: element({ clientWidth: 240 }),
    thumb: element({ offsetWidth: 32, offsetLeft: 4 }),
    status: element(),
  };
  let resize;
  const view = {
    getComputedStyle: ({ style }) => style,
    matchMedia: () => Object.assign(new EventTarget(), { matches: reducedMotion }),
    DOMMatrixReadOnly: class {
      constructor(transform) { this.m41 = Number.parseFloat(transform.slice('translateX('.length)); }
    },
    ResizeObserver: class {
      constructor(callback) { resize = callback; }
      observe() {}
      disconnect() { resize = () => {}; }
    },
  };
  const document = {
    defaultView: view,
    querySelector: (selector) => elements[selector.slice('[data-'.length, -1)],
  };
  const demo = startDemo(document);
  const send = (target, type, init = {}) => {
    const event = new Event(type);
    // `timeStamp` is a read-only accessor, so plain assignment would throw.
    for (const [name, value] of Object.entries(init)) Object.defineProperty(event, name, { value });
    target.dispatchEvent(event);
  };
  return { ...elements, document, demo, view, send, resize: () => resize() };
}

test('demo drag reaches the end from an off-center grab and survives a resize', () => {
  const { demo, track, thumb, send, resize } = fakeDemo();
  // Travel is 240 - 32 - 2 * 4 = 200px; the grab lands 16px into the thumb.
  send(thumb, 'pointerdown', { pointerId: 1, button: 0, clientX: 26, timeStamp: 0 });
  send(thumb, 'pointermove', { pointerId: 1, clientX: 226, timeStamp: 50 });
  assert.equal(demo.snap.getState().position, 200);
  send(thumb, 'pointerup', { pointerId: 1, clientX: 226, timeStamp: 60 });
  assert.equal(demo.snap.getState().committed, 200);
  assert.equal(thumb.attrs['aria-valuenow'], '100');

  track.clientWidth = 0; // Hidden: nothing to measure.
  resize();
  track.clientWidth = 140;
  resize();
  assert.equal(demo.snap.getState().committed, 100);
  assert.equal(thumb.attrs['aria-valuenow'], '100');
});

test('demo ignores secondary buttons and stops responding after destroy', () => {
  const { demo, view, toggle, thumb, send } = fakeDemo();
  send(thumb, 'pointerdown', { pointerId: 1, button: 2, clientX: 26, timeStamp: 0 });
  assert.equal(demo.snap.getState().pointerId, null);

  send(toggle, 'click');
  assert.equal(demo.disclosure.getState().logical, 'open');
  assert.equal(view.motionDemo, demo);
  demo.destroy();
  send(toggle, 'click');
  assert.equal(toggle.attrs['aria-expanded'], 'true');
  assert.equal(demo.snap.getState().destroyed, true);
  assert.equal('motionDemo' in view, false);
});

test('VelocityTracker rejects a missing timestamp instead of reading another axis', () => {
  const tracker = new VelocityTracker();
  assert.equal(tracker.sample(10, 0), false);
  assert.deepEqual(tracker.velocity(), { x: 0, y: 0, unit: 'px/s', sampleCount: 0 });
});

test('onMotionCancel pairs started motion on interruption and destroy', async () => {
  const fake = deferredAnimations();
  const started = [];
  const canceled = [];
  const ended = [];
  const controller = createDisclosureController({
    play: fake.play,
    onMotionStart: (info) => started.push(info),
    onMotionEnd: (info) => ended.push(info),
    onMotionCancel: (info) => canceled.push(info),
  });

  controller.setOpen(true);
  controller.setOpen(false);
  assert.deepEqual(canceled.map(({ token, reason }) => ({ token, reason })), [
    { token: 1, reason: 'interrupt' },
  ]);

  fake.records[1].finish();
  await flush();
  assert.equal(ended.length, 1);
  assert.equal(ended[0].token, 2);

  controller.setOpen(true);
  controller.destroy();
  assert.deepEqual(canceled.map(({ token, reason }) => ({ token, reason })), [
    { token: 1, reason: 'interrupt' },
    { token: 3, reason: 'destroy' },
  ]);
  assert.equal(started.length, 3);
});

test('onMotionCancel reports reduced-motion commit and finish failure', async () => {
  const fake = deferredAnimations();
  const canceled = [];
  const controller = createDisclosureController({
    play: fake.play,
    onMotionCancel: (info) => canceled.push({ token: info.token, reason: info.reason }),
  });
  controller.setOpen(true);
  controller.setReducedMotion(true);
  assert.deepEqual(canceled, [{ token: 1, reason: 'reduced-motion' }]);
  assert.equal(controller.getState().logical, 'open');

  const failing = deferredAnimations();
  const failedMotions = [];
  const failingController = createDisclosureController({
    play: failing.play,
    onMotionCancel: (info) => failedMotions.push({ token: info.token, reason: info.reason }),
  });
  failingController.setOpen(true);
  failing.records[0].fail(new Error('animation failed'));
  await flush();
  assert.deepEqual(failedMotions, [{ token: 1, reason: 'error' }]);
  assert.equal(failingController.getState().logical, 'closed');
  assert.equal(failingController.getState().animating, false);
});

test('callback errors are contained and reported through onError', async () => {
  const fake = deferredAnimations();
  const errors = [];
  const ended = [];
  const controller = createDisclosureController({
    play: fake.play,
    apply: (change) => {
      if (change.reason === 'start') throw new Error('start apply failed');
      if (change.reason === 'finish') throw new Error('finish apply failed');
    },
    onMotionStart: () => { throw new Error('motion start failed'); },
    onStateChange: () => { throw new Error('state change failed'); },
    onMotionEnd: (info) => {
      ended.push(info);
      throw new Error('motion end failed');
    },
    onError: (error, info) => errors.push({ message: error.message, phase: info.phase }),
  });

  assert.doesNotThrow(() => controller.setOpen(true));
  assert.equal(controller.getState().animating, true);
  fake.records[0].finish();
  await flush();

  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
  assert.equal(ended.length, 1);
  assert.deepEqual(errors.map(({ phase }) => phase), [
    'apply',
    'motion-start',
    'apply',
    'state-change',
    'motion-end',
  ]);
});

test('a newer request made from onMotionCancel owns the surface', async () => {
  const fake = deferredAnimations();
  let reopen = true;
  const controller = createDisclosureController({
    play: fake.play,
    onMotionCancel: () => {
      if (!reopen) return;
      reopen = false;
      controller.setOpen(true);
    },
  });
  controller.setOpen(true);
  controller.setOpen(false);
  assert.deepEqual(fake.records.map(({ token }) => token), [1, 3]);
  for (const record of fake.records) record.finish();
  await flush();
  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
});

test('onMotionCancel callback errors are contained during interruption', () => {
  const fake = deferredAnimations();
  const errors = [];
  const controller = createDisclosureController({
    play: fake.play,
    onMotionCancel: () => { throw new Error('cancel callback failed'); },
    onError: (error, info) => errors.push({ message: error.message, phase: info.phase }),
  });
  controller.setOpen(true);
  assert.doesNotThrow(() => controller.setOpen(false));
  assert.deepEqual(errors, [
    { message: 'cancel callback failed', phase: 'motion-cancel' },
  ]);
  assert.equal(controller.getState().animating, true);
});

test('interrupted playback emits one apply for the captured presentation', () => {
  const fake = deferredAnimations();
  const applied = [];
  const controller = createDisclosureController({
    play: fake.play,
    apply: (change) => applied.push(change),
  });

  controller.setOpen(true);
  const countAfterStart = applied.length;
  controller.setOpen(false);

  const interruptionApplies = applied.slice(countAfterStart);
  assert.equal(interruptionApplies.length, 1);
  assert.equal(interruptionApplies[0].reason, 'start');
  assert.equal(interruptionApplies[0].target, 'closed');
  assert.equal(interruptionApplies[0].presentation.opacity, 0);
});

test('snap points and initial normalize numeric strings and reject invalid values', () => {
  const positions = [];
  const controller = createSnapController({
    snapPoints: ['50', null, '', '   ', true, 100],
    initial: '100',
    setPosition: (value, change) => positions.push({ value, reason: change.reason }),
  });

  assert.deepEqual(controller.getState().snapPoints, [50, 100]);
  assert.equal(controller.getState().position, 100);
  assert.equal(controller.getState().committed, 100);
  assert.deepEqual(positions[0], { value: 100, reason: 'initial' });

  const fallback = createSnapController({
    snapPoints: [50, 100],
    initial: '',
  });
  assert.equal(fallback.getState().position, 50);
  assert.throws(
    () => createSnapController({ snapPoints: [null, '', true] }),
    /snapPoints must contain a number/,
  );
});

test('reduced motion enabled from the start apply commits without playback', () => {
  let playCalls = 0;
  const applied = [];
  let controller;
  controller = createDisclosureController({
    play: () => {
      playCalls += 1;
      return { finished: Promise.withResolvers().promise };
    },
    apply: (change) => {
      applied.push(change.reason);
      if (change.reason === 'start') controller.setReducedMotion(true);
    },
  });

  controller.setOpen(true);
  assert.equal(playCalls, 0);
  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
  assert.equal(controller.getState().reducedMotion, true);
  assert.equal(applied.at(-1), 'reduced-motion');
});

test('destroy from the start apply prevents playback', () => {
  let playCalls = 0;
  let controller;
  controller = createDisclosureController({
    play: () => {
      playCalls += 1;
      return {};
    },
    apply: (change) => {
      if (change.reason === 'start') controller.destroy();
    },
  });

  controller.setOpen(true);
  assert.equal(playCalls, 0);
  assert.equal(controller.getState().destroyed, true);
  assert.equal(controller.getState().animating, false);
});

test('re-entrant request from play cancels the abandoned animation', async () => {
  const fake = deferredAnimations();
  let reenter = true;
  const controller = createDisclosureController({
    play: (options) => {
      const animation = fake.play(options);
      if (reenter) {
        reenter = false;
        controller.setOpen(true);
      }
      return animation;
    },
  });

  controller.setOpen(true);
  assert.equal(fake.records.length, 2);
  assert.equal(fake.records[0].cancelled, true);
  assert.equal(fake.records[1].cancelled, false);
  assert.equal(controller.getState().token, 2);
  assert.equal(controller.getState().animating, true);
  assert.equal(controller.getState().logical, 'closed');
  fake.records[0].finish();
  await flush();
  assert.equal(controller.getState().logical, 'closed');
  assert.equal(controller.getState().animating, true);
  fake.records[1].finish();
  await flush();
  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
});

test('reduced motion enabled during play cancels and commits synchronously', () => {
  const fake = deferredAnimations();
  const applied = [];
  let controller;
  controller = createDisclosureController({
    play: (options) => {
      const animation = fake.play(options);
      controller.setReducedMotion(true);
      return animation;
    },
    apply: (change) => applied.push(change.reason),
  });

  controller.setOpen(true);
  assert.equal(fake.records.length, 1);
  assert.equal(fake.records[0].cancelled, true);
  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
  assert.equal(applied.at(-1), 'reduced-motion');
});

test('destroy from play cancels the just-created animation', async () => {
  const fake = deferredAnimations();
  let controller;
  controller = createDisclosureController({
    play: (options) => {
      const animation = fake.play(options);
      controller.destroy();
      return animation;
    },
  });

  controller.setOpen(true);
  assert.equal(fake.records.length, 1);
  assert.equal(fake.records[0].cancelled, true);
  assert.equal(controller.getState().destroyed, true);
  assert.equal(controller.getState().animating, false);
  fake.records[0].finish();
  await flush();
  assert.equal(controller.getState().logical, 'closed');
});

test('capture re-entering setOpen keeps the newer animation alive', async () => {
  const fake = deferredAnimations();
  let reenter = false;
  let controller;
  controller = createDisclosureController({
    play: fake.play,
    capture: () => {
      if (!reenter) {
        reenter = true;
        controller.setOpen(true);
      }
      return { opacity: 0.5, transform: 'translateY(-2px)' };
    },
  });

  controller.setOpen(true);
  controller.setOpen(false);
  assert.equal(fake.records.length, 2);
  assert.equal(fake.records[0].cancelled, true);
  assert.equal(fake.records[1].cancelled, false);
  assert.equal(controller.getState().token, 3);
  assert.equal(controller.getState().target, 'open');
  assert.equal(controller.getState().animating, true);
  fake.records[1].finish();
  await flush();
  assert.equal(controller.getState().logical, 'open');
  assert.equal(controller.getState().animating, false);
});

test('onStateChange reports the committed snapshot only while its request owns the surface', async () => {
  const fake = deferredAnimations();
  const changes = [];
  let reentered = false;
  let controller;
  controller = createDisclosureController({
    play: fake.play,
    onStateChange: (state, info) => changes.push({ state, reason: info.reason, token: info.token }),
    apply: (change) => {
      if (change.reason === 'finish' && !reentered) {
        reentered = true;
        controller.setReducedMotion(true);
        controller.setOpen(false);
      }
    },
  });

  controller.setOpen(true);
  fake.records[0].finish();
  await flush();
  assert.deepEqual(changes, [{ state: 'closed', reason: 'reduced-motion', token: 2 }]);
  assert.equal(controller.getState().logical, 'closed');
});

test('pointerUp aborts when the drag callback destroys the controller', () => {
  let controller;
  const commits = [];
  const releases = [];
  controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    setPosition: (_value, { reason }) => {
      if (reason === 'drag') controller.destroy();
    },
    animateTo: (motion) => commits.push(motion),
    releasePointer: (id) => releases.push(id),
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 });
  const result = controller.pointerUp({ pointerId: 1, position: 40, timeMs: 20 });
  assert.deepEqual(result, { handled: false });
  assert.equal(controller.getState().destroyed, true);
  assert.equal(controller.getState().pointerId, null);
  assert.deepEqual(releases, [1]);
  assert.equal(commits.length, 0);
});

test('pointerUp does not end or commit a newer drag installed by setPosition', () => {
  let controller;
  const commits = [];
  const releases = [];
  let replaced = false;
  controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    setPosition: (_value, { reason }) => {
      if (reason === 'drag' && !replaced) {
        replaced = true;
        controller.pointerCancel({ pointerId: 1 });
        controller.pointerDown({ pointerId: 2, position: 10, timeMs: 50, grabOffset: 0 });
      }
    },
    animateTo: (motion) => commits.push(motion),
    releasePointer: (id) => releases.push(id),
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 });
  const result = controller.pointerUp({ pointerId: 1, position: 60, timeMs: 20 });
  assert.deepEqual(result, { handled: false });
  assert.equal(controller.getState().pointerId, 2);
  assert.equal(controller.getState().destroyed, false);
  assert.deepEqual(releases, [1]);
  assert.equal(commits.length, 0);
});

test('pointerDown aborts when stopMotion destroys the controller', () => {
  const releases = [];
  let controller;
  controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    stopMotion: () => controller.destroy(),
    releasePointer: (id) => releases.push(id),
  });

  assert.equal(controller.pointerDown({ pointerId: 1, position: 10, timeMs: 0 }), false);
  assert.equal(controller.getState().destroyed, true);
  assert.equal(controller.getState().pointerId, null);
  assert.deepEqual(releases, []);
});

test('pointerCancel stops restoring after release destroys the controller', () => {
  const positions = [];
  const cancels = [];
  let controller;
  controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    setPosition: (value, { reason }) => positions.push([value, reason]),
    releasePointer: () => controller.destroy(),
    onCancel: () => cancels.push(true),
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0 });
  controller.pointerMove({ pointerId: 1, position: 40, timeMs: 10 });
  positions.length = 0;
  assert.equal(controller.pointerCancel({ pointerId: 1 }), true);
  assert.equal(controller.getState().destroyed, true);
  assert.equal(controller.getState().pointerId, null);
  assert.deepEqual(positions, []);
  assert.deepEqual(cancels, []);
});

test('setSnapPoints clamps an active drag that is outside the shrunk range', () => {
  const positions = [];
  const controller = createSnapController({
    snapPoints: [0, 100, 200],
    initial: 0,
    setPosition: (value, { reason }) => positions.push([value, reason]),
  });

  controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 });
  controller.pointerMove({ pointerId: 1, position: 150, timeMs: 10 });
  controller.setSnapPoints([0, 50, 100]);
  assert.equal(controller.getState().position, 100);
  assert.equal(controller.getState().committed, 0);
  assert.deepEqual(positions.at(-1), [100, 'resize']);
  controller.pointerMove({ pointerId: 1, position: 150, timeMs: 20 });
  assert.equal(controller.getState().position, 100);
  controller.pointerMove({ pointerId: 1, position: 130, timeMs: 30 });
  assert.equal(controller.getState().position, 80);
});

test('demo resize on a visible zero-travel track updates transform and preserves the fraction', () => {
  const { demo, track, thumb, send, resize } = fakeDemo();
  send(thumb, 'pointerdown', { pointerId: 1, button: 0, clientX: 26, timeStamp: 0 });
  send(thumb, 'pointermove', { pointerId: 1, clientX: 226, timeStamp: 50 });
  send(thumb, 'pointerup', { pointerId: 1, clientX: 226, timeStamp: 60 });
  assert.equal(demo.snap.getState().committed, 200);
  assert.equal(thumb.style.transform, 'translateX(200px)');

  track.clientWidth = 32; // Visible track narrower than the thumb: zero travel.
  resize();
  assert.deepEqual(demo.snap.getState().snapPoints, [0]);
  assert.equal(demo.snap.getState().position, 0);
  assert.equal(thumb.style.transform, 'translateX(0px)');
  assert.equal(thumb.attrs['aria-valuenow'], '0');

  track.clientWidth = 240;
  resize();
  assert.deepEqual(demo.snap.getState().snapPoints, [0, 100, 200]);
  assert.equal(demo.snap.getState().committed, 200);
  assert.equal(thumb.style.transform, 'translateX(200px)');
  assert.equal(thumb.attrs['aria-valuenow'], '100');
});

test('demo pointer drag remains track-relative when the track origin moves', () => {
  const { demo, track, thumb, send } = fakeDemo();
  let left = 40;
  track.getBoundingClientRect = () => ({ left });
  send(thumb, 'pointerdown', { pointerId: 1, button: 0, clientX: 66, timeStamp: 0 });
  left = 10;
  send(thumb, 'pointermove', { pointerId: 1, clientX: 136, timeStamp: 50 });
  assert.equal(demo.snap.getState().position, 100);
  send(thumb, 'pointerup', { pointerId: 1, clientX: 136, timeStamp: 300 });
  assert.equal(demo.snap.getState().committed, 100);
  assert.equal(thumb.style.transform, 'translateX(100px)');
  assert.equal(thumb.attrs['aria-valuenow'], '50');
});

test('a second pointer cannot replace an active snap drag', () => {
  const cancels = [];
  const captures = [];
  const releases = [];
  const controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    capturePointer: (id) => captures.push(id),
    releasePointer: (id) => releases.push(id),
    onCancel: (cancel) => cancels.push(cancel),
  });

  assert.equal(controller.pointerDown({ pointerId: 1, position: 0, timeMs: 0, grabOffset: 0 }), true);
  assert.equal(controller.pointerDown({ pointerId: 2, position: 50, timeMs: 10, grabOffset: 0 }), false);
  assert.equal(controller.getState().pointerId, 1);
  assert.deepEqual(captures, [1]);
  assert.deepEqual(releases, []);
  assert.deepEqual(cancels, []);
  controller.pointerCancel({ pointerId: 1 });
});

test('demo ignores non-primary pointerdown and keeps the active touch', () => {
  const { demo, thumb, send } = fakeDemo();
  send(thumb, 'pointerdown', { pointerId: 1, button: 0, isPrimary: false, clientX: 26, timeStamp: 0 });
  assert.equal(demo.snap.getState().pointerId, null);
  send(thumb, 'pointerdown', { pointerId: 2, button: 0, isPrimary: true, clientX: 26, timeStamp: 10 });
  assert.equal(demo.snap.getState().pointerId, 2);
  send(thumb, 'pointerdown', { pointerId: 3, button: 0, isPrimary: true, clientX: 100, timeStamp: 20 });
  assert.equal(demo.snap.getState().pointerId, 2);
});

test('destroy during opening restores the committed closed presentation', () => {
  const fake = deferredAnimations();
  const applied = [];
  const controller = createDisclosureController({
    initial: 'closed',
    play: fake.play,
    apply: (change) => applied.push(change),
  });

  controller.setOpen(true);
  assert.equal(applied.at(-1).visible, true);
  controller.destroy();
  const destroyed = applied.at(-1);
  assert.equal(destroyed.reason, 'destroy');
  assert.equal(destroyed.visible, false);
  assert.equal(destroyed.state, 'closed');
  assert.equal(destroyed.target, 'closed');
  assert.equal(destroyed.presentation.opacity, 0);
  assert.equal(fake.records[0].cancelled, true);
});

test('demo destroy during opening returns the closed committed presentation', () => {
  const { demo, details: panel, toggle, send } = fakeDemo({ reducedMotion: false });
  send(toggle, 'click');
  assert.equal(panel.hidden, false);
  assert.equal(toggle.attrs['aria-expanded'], 'true');
  demo.destroy();
  assert.equal(panel.hidden, true);
  assert.equal(panel.style.opacity, '0');
  assert.equal(panel.style.transform, 'translateY(-8px)');
  assert.equal(toggle.attrs['aria-expanded'], 'false');
});

test('startDemo without a document returns null instead of throwing', () => {
  assert.equal(startDemo(), null);
  assert.equal(startDemo(null), null);
  assert.equal(startDemo({}), null);
});

test('startDemo tears down a previous demo when restarted on the same view', () => {
  const { document, view, demo, send, thumb } = fakeDemo();
  send(thumb, 'pointerdown', { pointerId: 1, button: 0, clientX: 26, timeStamp: 0 });
  assert.equal(demo.snap.getState().pointerId, 1);

  const restarted = startDemo(document);
  assert.ok(restarted);
  assert.notEqual(restarted, demo);
  assert.equal(view.motionDemo, restarted);
  assert.equal(demo.disclosure.getState().destroyed, true);
  assert.equal(demo.snap.getState().destroyed, true);

  send(thumb, 'pointerdown', { pointerId: 2, button: 0, clientX: 26, timeStamp: 10 });
  assert.equal(demo.snap.getState().pointerId, null);
  assert.equal(restarted.snap.getState().pointerId, 2);
});

test('failed capturePointer clears the drag so no phantom pointer remains', () => {
  const releases = [];
  let controller;
  controller = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    capturePointer: () => { throw new Error('capture failed'); },
    releasePointer: (id) => releases.push(id),
  });

  assert.throws(
    () => controller.pointerDown({ pointerId: 7, position: 20, timeMs: 0, grabOffset: 0 }),
    /capture failed/,
  );
  assert.equal(controller.getState().pointerId, null);
  assert.equal(controller.pointerMove({ pointerId: 7, position: 40, timeMs: 10 }), false);
  assert.equal(controller.pointerUp({ pointerId: 7, position: 40, timeMs: 20 }).handled, false);
  assert.equal(controller.pointerCancel({ pointerId: 7 }), false);
  assert.deepEqual(releases, []);

  let shouldFail = true;
  const retry = createSnapController({
    snapPoints: [0, 100],
    initial: 0,
    capturePointer: () => {
      if (shouldFail) {
        shouldFail = false;
        throw new Error('capture failed');
      }
    },
  });
  assert.throws(
    () => retry.pointerDown({ pointerId: 8, position: 0, timeMs: 0 }),
    /capture failed/,
  );
  assert.equal(retry.getState().pointerId, null);
  assert.equal(retry.pointerDown({ pointerId: 8, position: 0, timeMs: 10 }), true);
  assert.equal(retry.getState().pointerId, 8);
});
