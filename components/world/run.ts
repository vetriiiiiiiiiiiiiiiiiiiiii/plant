import { Engine } from './engine';
import { SITE } from '@/lib/site';
import { VIEWS, begin, step, type Ask, type Now, type Running, type View, type ViewName } from './views';

/** Sharpness steps, in picture points per page pixel. A slow device goes down until movement is smooth. */
const SHARP = [2, 1.6, 1.3, 1, 0.8];
/** How long a scene takes to build itself, in seconds. */
const BUILD = 4.6;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export type World = { ask: (a: Ask) => void; pause: (v: boolean) => void; turn: (by: number) => void; destroy: () => void };
type Hooks = { ready: () => void; fail: () => void };

/**
 * Runs one scene on the page: loads it, lays it over its still picture, listens to
 * scrolling and the pointer, and keeps the movement smooth. Draws nothing while out of sight.
 */
export function mountWorld(root: HTMLElement, name: ViewName, on: Hooks, first: Ask = {}, back: { paused: boolean } | null = null): World {
  const canvas = root.querySelector('canvas')!;
  const frame = root.querySelector<HTMLElement>('[data-frame]')!;
  const view: View = VIEWS[name];
  const off = new AbortController(), sig = off.signal;
  const lowMem = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
  const weak = lowMem || (devicePixelRatio || 1) * innerWidth < 900;
  const tallQ = matchMedia('(max-aspect-ratio: 1/1)');
  const rail = root.querySelector<HTMLElement>('.w3-rail');
  const e = Engine.make(canvas);
  let dead = false, live = false, seen = false, paused = back?.paused ?? false, raf = 0, last = 0, count = 0;
  let W = 1, H = 1, top = 0, room = 0;
  let sharp = SHARP.findIndex((s) => s <= Math.min(devicePixelRatio || 1, lowMem ? 1 : 2));
  if (sharp < 0) sharp = SHARP.length - 1;
  const n: Now = { t: 0, dt: 0, intro: 0, away: 0, hold: 0, turn: 0, ask: first, rtl: document.documentElement.dir === 'rtl' };
  let scene: Running | null = null;
  let yaw = 0, yawTo = 0, pit = 0, pitTo = 0, turnTo = 0, spin = 0, still = false;
  let px = 0, py = 0, wx = 0;
  let drag: { x: number; y: number; from: number; pit: number; id: number } | null = null;

  if (!e) { on.fail(); return { ask() {}, pause() {}, turn() {}, destroy() {} }; }

  /** On the screen, and not behind another scene (`data-covered`, see components/welcome/Gate.tsx). */
  const shown = () => seen && root.dataset.covered === undefined;
  const tooSmall = () => { stop(); setTimeout(() => !dead && on.fail()); };
  function measure() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const c = canvas.getBoundingClientRect(), f = frame.getBoundingClientRect();
    e!.frame = { x: f.left - c.left, y: f.top - c.top, w: f.width, h: f.height };
    top = root.getBoundingClientRect().top + scrollY;
    room = root.offsetHeight - H;
    // words that need more than the screen: the plain page, one scene under the other, has the room
    if (room > 40 && [...root.querySelectorAll<HTMLElement>('.w3-text')].some((x) => x.offsetTop + x.offsetHeight > H - 64)) return tooSmall();
    n.tall = tallQ.matches && !view.mid;
    e!.cam.fov = view.fov[n.tall ? 1 : 0];
    e!.size(W, H, Math.min(SHARP[sharp], devicePixelRatio || 1));
    kick();
  }

  // --- smoothness ---------------------------------------------------------
  let took: number[] = [], sum = 0, calmFor = 0, climbs = 0, climbed = false;
  /** Time between two pictures when nothing holds the device back. A phone saving its battery shows 30 a second. */
  let beat = 1000 / 60;
  /** The step before, and how long a picture took there. */
  let was: { i: number; mid: number } | null = null;
  const most = sharp;
  const use = (i: number) => { sharp = i; e!.size(W, H, Math.min(SHARP[i], devicePixelRatio || 1)); };
  function pace(ms: number) {
    if (ms > 400 || n.t < 0.12) return; // a pause, not a slow device
    took.push(ms); sum += ms;
    if (took.length < 20 && sum < 450) return;
    // the middle value: a single hiccup says nothing about the device
    const mid = took.sort((x, y) => x - y)[took.length >> 1], had = was;
    took = []; sum = 0; was = null;
    // less sharpness changed nothing, so drawing is not what takes the time: put it back and accept this rhythm
    if (had && mid > had.mid * 0.93) {
      if (mid > 60) return rest();
      beat = mid;
      return use(had.i);
    }
    if (mid <= beat * 1.27) {
      climbed = false;
      if (mid < beat * 0.8) beat = Math.max(1000 / 60, mid);
      // calm again for a while: whatever slowed things down may be over, so try the next step up, a few times at most
      calmFor = sharp > most ? calmFor + 1 : 0;
      if (calmFor >= 4 && climbs < 4) { calmFor = 0; climbs++; climbed = true; use(sharp - 1); }
      return;
    }
    calmFor = 0;
    if (climbed) { climbed = false; climbs = 9; return use(sharp + 1); }
    if (sharp >= SHARP.length - 1) { if (mid > 50) rest(); return; }
    // drawing time follows the number of pixels, so go straight to the sharpness that should fit
    const fit = SHARP[sharp] * Math.sqrt(beat / mid);
    was = { i: sharp, mid };
    let i = sharp;
    do i++; while (i < SHARP.length - 1 && SHARP[i] > fit);
    use(i);
  }
  /** Too slow for steady movement: finish the scene and move only when touched. */
  function rest() {
    still = true;
    n.intro = 1;
    root.dataset.rest = '';
  }

  function tick(now: number) {
    raf = 0;
    if (dead || !live || !scene) return;
    const ms = last ? now - last : 16;
    last = now;
    pace(ms);
    const dt = Math.min(ms / 1000, 0.05);
    const moving = shown() && !paused && !still && !document.hidden;
    const s = clamp((scrollY - top) / Math.max(1, room), 0, room > 40 ? 1 : 0);
    n.dt = dt;
    if (!paused || n.intro < 1) { n.t += dt; n.intro = Math.min(1, n.intro + dt / BUILD); }
    n.hold += (s - n.hold) * (1 - Math.exp(-dt * 9));
    if (view.scenes && room > 40) {
      const at = String(1 + view.scenes.filter((x) => s >= x).length);
      if (root.dataset.scene !== at) { root.dataset.scene = at; root.dataset.tone = view.tones?.[+at - 1] ?? ''; root.querySelectorAll('.w3-scene').forEach((x, i) => x.toggleAttribute('data-on', i + 1 === +at)); dispatchEvent(new Event('mt:scene')); }
    }
    if (rail) rail.style.setProperty('--at', n.hold.toFixed(4));
    n.away = clamp((scrollY - top - Math.max(0, room)) / (H * 0.95));
    // the hand turns the product, or swings the camera a little; both roll out softly
    if (view.spin) {
      if (!drag) { turnTo += spin * dt; spin *= Math.exp(-dt * 2.6); }
      n.turn += (turnTo - n.turn) * (1 - Math.exp(-dt * 12));
    }
    const reach = view.swing ?? 0.16;
    if (!drag) { yawTo += (px * reach * (view.spin ? 0.25 : 0.5) - yawTo) * (1 - Math.exp(-dt * 1.1)); pitTo += (py * 0.025 - pitTo) * (1 - Math.exp(-dt * 1.1)); }
    yaw += (yawTo - yaw) * (1 - Math.exp(-dt * 6));
    pit += (pitTo - pit) * (1 - Math.exp(-dt * 6));
    wx *= Math.exp(-dt * 2.4);
    e!.wind = [wx, wx * 0.3];
    // leaving: into the scene for the next page, or closer and higher while it scrolls away
    if (leaving) { dive += (1 - dive) * (1 - Math.exp(-dt * 7)); if (now - leaving > 2600) leaving = 0; } else dive *= Math.exp(-dt * 5);
    e!.zoom = 1 + dive * 0.55 + (view.mid ? 0 : n.away * 0.22);
    e!.yaw = yaw; e!.pitch = pit + n.away * (view.mid ? 0.10 : 0.16);
    step(e!, scene, n);
    // a weak device works out the shadows for every second picture
    e!.draw(!(weak || sharp > 2) || count++ % 2 === 0);
    if (e!.lost) { stop(); on.fail(); return; }
    const calm = !leaving && dive < 0.001 && Math.abs(yawTo - yaw) + Math.abs(pitTo - pit) + Math.abs(s - n.hold) + Math.abs(turnTo - n.turn) < 0.0008;
    if (moving || (shown() && (!calm || n.intro < 1 || performance.now() < awake))) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  let awake = 0, leaving = 0, dive = 0;
  function kick(ms = 0) {
    awake = Math.max(awake, performance.now() + ms);
    if (!raf && live && shown() && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); }
  }
  const stop = () => { live = false; cancelAnimationFrame(raf); raf = 0; };

  // --- the visitor --------------------------------------------------------
  root.addEventListener('pointermove', (ev) => {
    if (!live) return;
    if (drag && ev.pointerId === drag.id) {
      const dx = (ev.clientX - drag.x) / Math.min(W, 900);
      if (view.spin) { const to = drag.from + dx * 4.4; spin = spin * 0.7 + ((to - turnTo) / Math.max(n.dt, 0.008)) * 0.3; turnTo = to; } else yawTo = clamp(drag.from - dx * 1.4, -(view.swing ?? 0.16) * 2, (view.swing ?? 0.16) * 2);
      pitTo = clamp(drag.pit + ((ev.clientY - drag.y) / H) * 0.5, -0.07, 0.26);
      wx = clamp(wx + ev.movementX * 0.003, -0.8, 0.8);
    } else if (ev.pointerType === 'mouse') {
      const c = canvas.getBoundingClientRect();
      px = ((ev.clientX - c.left) / W) * 2 - 1; py = ((ev.clientY - c.top) / H) * 2 - 1;
      wx = clamp(wx + ev.movementX * 0.0016, -0.6, 0.6);
    }
    kick(1200);
  }, { passive: true, signal: sig });
  root.addEventListener('pointerdown', (ev) => {
    if (!live || ev.button || (ev.target as Element).closest('a, button, input, label, select, textarea, .w3-text')) return;
    drag = { x: ev.clientX, y: ev.clientY, from: view.spin ? turnTo : yawTo, pit: pitTo, id: ev.pointerId };
    spin = 0;
    root.dataset.drag = '1';
    kick(1500);
  }, { signal: sig });
  const drop = () => { drag = null; delete root.dataset.drag; };
  addEventListener('pointerup', drop, { signal: sig });
  addEventListener('pointercancel', drop, { signal: sig });
  addEventListener('mt:leave', () => { if (live && seen) { leaving = performance.now(); kick(400); } }, { signal: sig });
  addEventListener('scroll', () => kick(200), { passive: true, signal: sig });
  document.addEventListener('visibilitychange', () => kick(), { signal: sig });

  const ro = new ResizeObserver(measure);
  const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) { if (!asked) load(); kick(); } }, { rootMargin: '160px' });
  let asked = false;
  async function load() {
    asked = true;
    try {
      await (window as { __mtTransit?: Promise<unknown> }).__mtTransit;
      if (dead) return;
      await e!.load(SITE.world, view.packs, view.maps, view.top, weak);
      if (dead || e!.lost) return;
      // the still picture shows the finished scene unless there is one of the beginning
      const r = root.getBoundingClientRect();
      // nor does it grow a second time for somebody who has been here before
      if (!view.start || (back && (r.bottom < 0 || r.top > innerHeight))) n.intro = 1;
      scene = begin(e!, view, tallQ.matches && !view.mid, n);
      live = true;
      measure();
      if (!live) return;
      want(n.ask);
      ro.observe(canvas);
      ro.observe(frame);
      step(e!, scene, n);
      e!.draw();
      on.ready();
      kick();
    } catch (err) {
      if (!dead) { console.warn(err); on.fail(); }
    }
  }
  /** Plants that the scene did not bring along are fetched when somebody chooses them. */
  function want(a: Ask) {
    for (const c of new Set(a.crops ?? [])) if (c && live && !e!.meshes[`${c}/${c}`]) e!.more(SITE.world, c).then(() => kick(3200), () => {});
  }
  io.observe(root);

  // small window for tests
  (root as unknown as { __world?: object }).__world = { get state() { return { live, seen, sharp: SHARP[sharp], still, intro: n.intro, t: n.t, hold: n.hold, away: n.away, yaw, turn: n.turn, weak, running: !!raf }; }, e, jump(v: number) { n.intro = v; kick(400); } };

  return {
    ask(a) { n.ask = a; want(a); kick(5200); },
    pause(v) { paused = v; kick(); },
    turn(by) { spin = 0; turnTo += by; kick(1500); },
    destroy() { dead = true; stop(); off.abort(); ro.disconnect(); io.disconnect(); e!.dispose(); },
  };
}
