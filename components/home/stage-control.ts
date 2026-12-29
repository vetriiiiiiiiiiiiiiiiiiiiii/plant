import path from '@/lib/stage.json';
import { slowLine } from '@/lib/line';
import { SITE } from '@/lib/site';
import { LEAVES, OVER } from './plant';
import { PLANES, StageGL, Surface, WAVES, type View } from './stage-gl';

/** Scroll distances, in screen heights from the top of the page. */
export const T = { rise: 1, hold: 1.42, close: 2.85, end: 3.4 } as const;
const APPROACH = 45;
/** Middle of pot and plant: on phones the still picture is enlarged around this height. */
const MIDDLE = -0.05;
const LAST = 71;
/** Middle of the cartridge cap on the picture plane: docked, lifted. */
const CAP = { wide: [[0.001, 0.0931], [0.0023, 0.0833]], tall: [[0.0018, 0.0569], [-0.003, 0.1502]] } as const;

type Hooks = { room: (r: 'office' | 'home') => void; lifted: (v: boolean) => void; plain: () => void };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export function mountStage(root: HTMLElement, on: Hooks) {
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const fit = $('.stage-fit');
  const canvas = $<HTMLCanvasElement>('canvas');
  const grip = $<HTMLElement>('.grip');
  const copies = [1, 2, 3].map((n) => $(`[data-copy="${n}"]`));
  const shots = [1, 2, 3].map((n) => $(`[data-shot="${n}"]`));
  const portraitQ = matchMedia('(max-aspect-ratio: 1/1)');
  const off = new AbortController();
  const sig = off.signal;

  const gl = StageGL.make(canvas);
  const water = new Surface();
  let W = 0, H = 0, Hc = 0, top0 = 0, portrait = false, rtl = false, panel = 0;
  let home: View = { s: 1, ox: 0, oy: 0 };
  let raf = 0, last = 0, lastY = scrollY, dirty = true, dead = false;
  let pull = 0, pullTo = 0; // 1 = the visitor asked to see the office again
  let lift = 0, liftTo = 0, dragging = false, sharp = 0;
  let glOn = false;

  // --- measuring ----------------------------------------------------------
  const plane = () => (portrait ? PLANES.tall : PLANES.wide);
  const frames = () => (portrait ? path.tall : path.wide);

  function measure() {
    portrait = portraitQ.matches;
    rtl = document.documentElement.dir === 'rtl';
    W = fit.clientWidth;
    H = fit.clientHeight;
    Hc = canvas.clientHeight || H;
    top0 = root.getBoundingClientRect().top + scrollY;
    const img = shots[0].querySelector('img')!;
    const f = fit.getBoundingClientRect();
    const r = img.getBoundingClientRect();
    const p = portrait ? PLANES.port : PLANES.wide;
    const s = r.width / (p[2] - p[0]);
    home = { s, ox: r.left - f.left - p[0] * s, oy: r.top - f.top + p[3] * s };
    panel = portrait ? copies[2].offsetHeight : 0;
    gl?.size(W, Hc, Math.min(devicePixelRatio || 1, 2));
    // text that would be cut off means the calm, stacked version is the better page
    const words = copies.slice(0, 2).map((c) => c.querySelector<HTMLElement>('.copy-text')!);
    const bar = document.querySelector<HTMLElement>('.head')?.offsetHeight ?? 56;
    let tight = copies.slice(0, 2).some((c) => c.scrollHeight > c.clientHeight + 2) || words.some((w) => w.offsetTop < bar);
    if (portrait) tight ||= panel > H * 0.62 || words.some((w) => w.offsetTop + w.offsetHeight > r.top - f.top + LEAVES * r.width + OVER);
    else {
      const v = closeView(0);
      const line = v.oy - frames()[APPROACH][1] * v.s;
      const tall = (q: string) => copies[2].querySelector<HTMLElement>(q)!.offsetHeight;
      tight ||= tall('h2') > line - copies[2].offsetTop || tall('.copy-low') > H - line;
    }
    if (tight || H < 480) return on.plain();
    // the header turns solid when the words of the second scene reach it
    root.dataset.bleed = (T.hold + Math.max(0, words[1].offsetTop - bar) / H).toFixed(3);
    dirty = true;
  }

  function closeView(k: number): View {
    if (!portrait) {
      const s = home.s;
      const half = -PLANES.wide[0] * s;
      return { s, ox: clamp((rtl ? 0.32 : 0.68) * W, W - half, half), oy: home.oy };
    }
    const vis = H - panel;
    const s = Math.max(W / (PLANES.tall[2] - PLANES.tall[0]), vis / (PLANES.tall[3] - PLANES.tall[1]));
    return { s, ox: W / 2, oy: vis / 2 + mixn(-0.024, 0.03, ease(k)) * s };
  }

  // --- pictures -----------------------------------------------------------
  const blobs = new Map<number, Blob>();
  const busy = new Set<number>();
  let framesAsked = '';

  const bitmap = async (src: string) => createImageBitmap(await (await fetch(src, { signal: sig })).blob(), { colorSpaceConversion: 'none' });

  async function stills() {
    if (!gl) return;
    const key = portrait ? 'port' : 'wide';
    const pick = (n: number) => {
      const im = shots[n].querySelector('img')!;
      im.loading = 'eager';
      return im.decode().then(() => im.currentSrc);
    };
    const [a, b] = await Promise.all([pick(0), pick(1)]);
    const [ia, ib, im] = await Promise.all([bitmap(a), bitmap(b), bitmap(`${SITE.media}/mask/${portrait ? 'tall' : 'wide'}.webp`)]);
    if (dead || (portrait ? 'port' : 'wide') !== key) return;
    // a slow line gets the three still scenes; nothing has moved yet, so nobody sees the change
    if (slowLine() && pos() < 0.02) return on.plain();
    const r = portrait ? PLANES.port : PLANES.wide;
    gl.still('office', ia, r);
    gl.still('home', ib, r);
    gl.still('mask', im, plane());
    // draw first, then let the canvas take over from the picture under it: no empty moment
    glOn = true;
    draw(0);
    root.dataset.gl = 'on';
    dirty = true;
    kick();
    pick(2)
      .then(bitmap)
      .then((c) => !dead && (gl.still('close', c, plane()), (dirty = true), kick()))
      .catch(() => {});
  }

  /** Every fourth frame first, so a quick scroll already has a move to show. */
  async function loadFrames() {
    const set = portrait ? 't' : 'w';
    if (!gl || framesAsked === set) return;
    framesAsked = set;
    blobs.clear();
    const order = [0, APPROACH, ...[...Array(LAST + 1).keys()].sort((a, b) => rank(a) - rank(b))];
    const next = [...new Set(order)];
    const one = async () => {
      for (let i; (i = next.shift()) !== undefined && !dead && framesAsked === set; ) {
        try {
          const r = await fetch(`${SITE.media}/take/${set}/${String(i).padStart(3, '0')}.webp`, { signal: sig, priority: 'low' } as RequestInit);
          if (r.ok) blobs.set(i, await r.blob());
          if (i === 0 || Math.abs(i - frameNow()) < 3) kick((dirty = true));
        } catch {
          if (dead) return;
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, one));
  }
  const rank = (i: number) => (i <= APPROACH ? 0 : 200) + (i % 4 === 0 ? 0 : i % 2 === 0 ? 60 : 120) + i / 100;

  function want(i: number) {
    if (!gl || i < 0 || i > LAST || gl.hasFrame(i) || busy.has(i)) return;
    const b = blobs.get(i);
    if (!b || busy.size > 5) return;
    busy.add(i);
    createImageBitmap(b, { colorSpaceConversion: 'none' })
      .then((bmp) => {
        if (!dead) gl.frame(i, bmp);
        bmp.close();
        dirty = true;
        kick();
      })
      .catch(() => {})
      .finally(() => busy.delete(i));
  }

  // --- timeline -----------------------------------------------------------
  const pos = () => clamp((scrollY - top0) / H, 0, T.end + 1);
  const travel = (p: number) => clamp((p - T.hold) / (T.close - T.hold));
  /** How much larger the pot is in a frame than in the first one, as a logarithm. */
  const grown = (f: number) => {
    const fr = frames();
    const i = Math.min(APPROACH - 1, Math.floor(f));
    const at = (n: number) => Math.log(fr[n][2] / fr[0][2]);
    return mixn(at(i), at(i + 1), f - i);
  };
  /**
   * On phones the first view is wider than the moving frames. So the still picture
   * is enlarged first, and the frames take over once they fill the screen. The pot
   * grows at one steady pace through both parts. `s` is the scale, `u` the place in
   * the move from 0 to 1.
   */
  function approach(t: number) {
    const full = portrait ? W / (plane()[2] - plane()[0]) : 0;
    if (full <= home.s) return { s: home.s, u: t };
    const lead = Math.log(full / home.s);
    const all = grown(APPROACH);
    const now = (lead + all) * (grown(t * APPROACH) / all);
    if (now <= lead) return { s: home.s * Math.exp(now), u: 0 };
    let i = 1;
    while (i < APPROACH && grown(i) < now - lead) i++;
    const a = grown(i - 1);
    return { s: full, u: (i - 1 + clamp((now - lead - a) / (grown(i) - a))) / APPROACH };
  }
  const frameNow = () => {
    const t = travel(pos());
    return t < 1 ? approach(t).u * APPROACH : APPROACH + lift * (LAST - APPROACH);
  };

  function draw(dt: number) {
    const p = pos();
    const up = clamp(p / T.rise);
    const t = travel(p);
    let live = false;

    // springs
    if (p > T.hold + 0.04 && pullTo) setRoom('home');
    if (Math.abs(pullTo - pull) > 0.0005) {
      pull = pullTo > pull ? Math.min(pullTo, pull + dt / 1.05) : Math.max(pullTo, pull - dt / 1.05);
      live = true;
    }
    if (t < 0.985 && liftTo) setLift(false);
    if (!dragging && Math.abs(liftTo - lift) > 0.0005) {
      const rate = dt / (t < 0.985 ? 0.35 : 1.15);
      lift = liftTo > lift ? Math.min(liftTo, lift + rate) : Math.max(liftTo, lift - rate);
      live = true;
    }
    const wantSharp = t === 1 && lift < 0.002 ? 1 : 0;
    if (sharp !== wantSharp) {
      sharp = wantSharp ? Math.min(1, sharp + dt / 0.3) : Math.max(0, sharp - dt / 0.12);
      live = true;
    }

    // the water line
    const lv = up * (1 - ease(pull)) * H;
    if (water.step(dt)) live = true;

    // words are cut by the same line
    const cut = up * H;
    copies[0].style.clipPath = up > 0 ? `inset(0 -100vw ${cut.toFixed(1)}px -100vw)` : '';
    copies[1].style.clipPath = up < 1 ? `inset(${(H - cut).toFixed(1)}px -100vw 0 -100vw)` : 'none';
    const away = Math.max(0, p - T.hold) * H;
    copies[1].style.transform = away ? `translate3d(0, ${(-away).toFixed(1)}px, 0)` : '';
    const scene = up < 0.5 ? 1 : p < T.hold + 0.45 ? 2 : 3;
    if (root.dataset.scene !== String(scene)) root.dataset.scene = String(scene);
    const rise = portrait ? clamp(away, 0, panel) : 0;
    if (portrait) copies[2].style.transform = `translate3d(0, ${(panel - rise).toFixed(1)}px, 0)`;
    const near = t > 0.8;
    if ((root.dataset.near === '1') !== near) root.dataset.near = near ? '1' : '0';

    // camera
    const { s: s0, u } = approach(t);
    const e = ease(u);
    const c = closeView(ease(lift));
    const oy0 = home.oy - MIDDLE * (home.s - s0);
    const v: View = { s: mixn(s0, c.s, e), ox: mixn(home.ox, c.ox, e), oy: mixn(oy0, c.oy, portrait ? Math.max(e, panel ? (rise / panel) * 0.5 : 0) : e) };

    // where the notes point to
    const f = u < 1 ? u * APPROACH : APPROACH + ease(lift) * (LAST - APPROACH);
    const fr = frames();
    // words and button keep their place while the cartridge is out, so the same spot can be pressed again
    const held = Math.min(f, APPROACH);
    const a = fr[Math.floor(held)];
    const b = fr[Math.min(APPROACH, Math.floor(held) + 1)];
    const q = held - Math.floor(held);
    root.style.setProperty('--px', `${(v.ox + mixn(a[0], b[0], q) * v.s).toFixed(1)}px`);
    root.style.setProperty('--py', `${(v.oy - mixn(a[1], b[1], q) * v.s).toFixed(1)}px`);
    const cap = CAP[portrait ? 'tall' : 'wide'];
    const k = ease(lift);
    grip.style.transform = `translate3d(${(v.ox + mixn(cap[0][0], cap[1][0], k) * v.s).toFixed(1)}px, ${(v.oy - mixn(cap[0][1], cap[1][1], k) * v.s).toFixed(1)}px, 0)`;

    // picture
    if (glOn && gl && !gl.lost) {
      if (t > 0) {
        const i = Math.floor(f);
        [i, i + 1, i + 2, i - 1, i + 3].forEach(want);
        if (gl.nearest(i) < 0) {
          const near = [...blobs.keys()].sort((x, y) => Math.abs(x - f) - Math.abs(y - f))[0];
          if (near !== undefined) want(near);
        }
      } else if (p > T.rise * 0.6) [0, 1, 2, 3].forEach(want);
      if (t <= 0 || !gl.drawTake(v, f, sharp, plane(), fr)) gl.drawRooms(v, H - lv, clamp(lv / 4) * clamp((H - lv) / 4), water.h);
    } else {
      // without WebGL pictures ready: the same idea in plain CSS
      shots[1].style.clipPath = `inset(${(H - lv).toFixed(1)}px 0 0 0)`;
      const im = shots[2].querySelector('img')!;
      const pl = plane();
      im.style.width = `${(pl[2] - pl[0]) * c.s}px`;
      im.style.left = `${c.ox + pl[0] * c.s}px`;
      im.style.top = `${c.oy - pl[3] * c.s}px`;
      shots[2].style.opacity = String(ease(clamp((t - 0.25) / 0.5)));
    }
    return live;
  }

  function loop(now: number) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const dy = scrollY - lastY;
    lastY = scrollY;
    const p = pos();
    if (dy && p > 0 && p < T.rise) {
      // the plant stands in the water, so the line starts to move from there
      const c = home.ox / W;
      const w = (0.09 * home.s) / W;
      const f = clamp(dy / 26, -1.6, 1.6);
      water.push(c - w, f * 0.8);
      water.push(c + w, f * 0.6);
      water.push(Math.random(), f * 0.22);
    }
    dirty = false;
    const live = draw(dt);
    if (live || dirty || dy) kick();
    else last = 0;
  }
  function kick(_?: unknown) {
    if (!raf && !dead) raf = requestAnimationFrame(loop);
  }

  // --- actions ------------------------------------------------------------
  function setRoom(r: 'office' | 'home') {
    pullTo = r === 'office' ? 1 : 0;
    on.room(r);
    kick();
  }
  function setLift(v: boolean) {
    liftTo = v ? 1 : 0;
    root.dataset.lifted = v ? '1' : '0';
    on.lifted(v);
    kick();
  }

  // drag the cartridge by its cap
  let gy = 0, g0 = 0, moved = false;
  grip.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = false;
    gy = e.clientY;
    g0 = lift;
    grip.setPointerCapture(e.pointerId);
    root.dataset.drag = '1';
  }, { signal: sig });
  grip.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientY - gy) > 4) moved = true;
    lift = clamp(g0 + (gy - e.clientY) / (H * 0.3));
    kick((dirty = true));
  }, { signal: sig });
  const drop = () => {
    if (!dragging) return;
    dragging = false;
    delete root.dataset.drag;
    setLift(moved ? (g0 > 0.5 ? lift > 0.75 : lift > 0.25) : liftTo < 0.5);
  };
  grip.addEventListener('pointerup', drop, { signal: sig });
  grip.addEventListener('pointercancel', drop, { signal: sig });

  // the pointer can stir the line
  let my = 0;
  fit.addEventListener('pointermove', (e) => {
    const d = e.clientY - my;
    my = e.clientY;
    const p = pos();
    if (p <= 0 || p >= T.rise + 0.02 || e.pointerType === 'touch') return;
    const line = H - clamp(p / T.rise) * H;
    if (Math.abs(e.clientY - line) < 34 && Math.abs(d) < 60) {
      water.push(e.clientX / W, clamp(-d / 9, -1.4, 1.4));
      kick();
    }
  }, { signal: sig, passive: true });

  // keyboard: bring a scene into view when something in it receives focus
  const rest = [0, T.rise + 0.18, T.close + 0.12];
  copies.forEach((c, i) =>
    c.addEventListener('focusin', () => {
      if (root.dataset.scene === String(i + 1) && (i !== 2 || root.dataset.near === '1')) return;
      scrollTo({ top: top0 + rest[i] * H, behavior: 'instant' as ScrollBehavior });
    }, { signal: sig }),
  );

  // --- start --------------------------------------------------------------
  const ro = new ResizeObserver(() => {
    const was = portrait;
    measure();
    if (was !== portrait && gl) {
      glOn = false;
      delete root.dataset.gl;
      stills().catch(() => {});
      framesAsked = framesAsked && 'again';
      if (framesAsked) loadFrames();
    }
    kick();
  });
  measure();
  ro.observe(fit);
  ro.observe(copies[2]);
  document.fonts?.ready.then(() => !dead && (measure(), kick()));
  addEventListener('scroll', () => pos() <= T.end + 1 && kick(), { passive: true, signal: sig });
  const warm = () => loadFrames();
  addEventListener('scroll', warm, { once: true, passive: true, signal: sig });
  addEventListener('pointermove', warm, { once: true, passive: true, signal: sig });
  const idle = setTimeout(warm, 2500);
  stills().catch(() => {});
  kick();

  // small window for tests
  (window as unknown as { __stage?: object }).__stage = { T, get state() { return { p: pos(), frame: frameNow(), gl: glOn, blobs: blobs.size, waves: WAVES, lift, pull }; } };

  return {
    setRoom,
    setLift,
    destroy() {
      dead = true;
      off.abort();
      ro.disconnect();
      clearTimeout(idle);
      cancelAnimationFrame(raf);
      gl?.dispose();
      copies.forEach((c) => c.removeAttribute('style'));
      shots.forEach((s) => (s.removeAttribute('style'), s.querySelector('img')?.removeAttribute('style')));
      grip.removeAttribute('style');
      delete root.dataset.gl;
    },
  };
}
