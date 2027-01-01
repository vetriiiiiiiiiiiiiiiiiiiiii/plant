import { loadPack, unpack, type Head, type NodeInfo } from './pack';
import { DEPTH_F, DEPTH_V, GLASS_F, HEAVEN_F, HEAVEN_V, POOL_F, POOL_V, SET_F, SET_V, SOIL_F, STREAM_F, STREAM_V, SURF_F, SURF_V } from './shaders';

export type Vec = [number, number, number];
export type Cam = { at: Vec; to: Vec; fov: number };
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Mesh {
  /** `box`: middle and half size, in the mesh's own coordinates. */
  constructor(readonly info: NodeInfo, readonly vao: WebGLVertexArrayObject, readonly count: number, readonly type: number, readonly box: Float32Array) {}
}
type Kind = 'solid' | 'plant' | 'glass' | 'belt' | 'soil' | 'stream';
/** One thing in the scene. Several parts may share a mesh, as eight baskets do. */
export class Part {
  at: Vec = [0, 0, 0];
  /** Turned about the upright axis, tipped about the sideways one. */
  turn = 0; tip = 0; size = 1;
  /** Turned about its own axle, for wheels. */
  roll = 0;
  show = true;
  grow = 1; ripe = 1; seed = 0; sway = 1;
  open = 0; fade = 1; dew = 0; haze = 0;
  /** 1: falls over once the blade has passed. */
  cut = 0;
  /** Too far away to throw a shadow into the picture. */
  far = false;
  on?: Part;
  m = new Float32Array(16);
  constructor(public mesh: Mesh | null, readonly kind: Kind = 'solid') { this.m[0] = this.m[5] = this.m[10] = this.m[15] = 1; }
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
export const out3 = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: ArrayLike<number>, b: ArrayLike<number>, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sub = (a: ArrayLike<number>, b: ArrayLike<number>): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const norm = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (a: Float32Array, b: Float32Array, o = new Float32Array(16)) => {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
function place(p: Part) {
  const cy = Math.cos(p.turn), sy = Math.sin(p.turn), cx = Math.cos(p.tip), sx = Math.sin(p.tip), s = p.size;
  p.m.set([cy * s, 0, -sy * s, 0, sy * sx * s, cx * s, cy * sx * s, 0, sy * cx * s, -sx * s, cy * cx * s, 0, p.at[0], p.at[1], p.at[2], 1]);
  if (p.roll) { const c = Math.cos(p.roll), k = Math.sin(p.roll), m = p.m; for (let i = 0; i < 3; i++) { const a = m[i], b = m[4 + i]; m[i] = a * c + b * k; m[4 + i] = b * c - a * k; } }
  if (p.on) p.m.set(mul(p.on.m, p.m));
}

/** The four sides of what a camera (or the sun) sees, as planes. */
function sides(m: Float32Array, o: Float32Array) {
  for (let k = 0; k < 4; k++) { const w = m[k * 4 + 3], x = m[k * 4], y = m[k * 4 + 1]; o[k] = w + x; o[4 + k] = w - x; o[8 + k] = w + y; o[12 + k] = w - y; }
  return o;
}
/** False when nothing of the part can be seen. Tests its box with a little air around it, so it errs on the side of drawing. */
function within(q: Float32Array, { m, mesh }: Part) {
  const b = mesh!.box, air = 0.03;
  const x = m[0] * b[0] + m[4] * b[1] + m[8] * b[2] + m[12], y = m[1] * b[0] + m[5] * b[1] + m[9] * b[2] + m[13], z = m[2] * b[0] + m[6] * b[1] + m[10] * b[2] + m[14];
  const X = Math.abs(m[0]) * b[3] + Math.abs(m[4]) * b[4] + Math.abs(m[8]) * b[5] + air, Y = Math.abs(m[1]) * b[3] + Math.abs(m[5]) * b[4] + Math.abs(m[9]) * b[5] + air, Z = Math.abs(m[2]) * b[3] + Math.abs(m[6]) * b[4] + Math.abs(m[10]) * b[5] + air;
  for (let i = 0; i < 16; i += 4) if (q[i] * x + q[i + 1] * y + q[i + 2] * z + q[i + 3] + Math.abs(q[i]) * X + Math.abs(q[i + 1]) * Y + Math.abs(q[i + 2]) * Z < 0) return false;
  return true;
}

/** Where the still picture lies on the canvas, in CSS pixels. The 3D view is laid exactly over it. */
export type Frame = { x: number; y: number; w: number; h: number };
export type Room = { sh: number[][]; win: number[]; wall: number; area: number[]; sun: number[]; sector?: number[] };
/** Where a machine stands: x, z, turn. Its map says what it does to table and wall. */
export type Stand = { map: string; x: number; z: number; turn: number };

const UNIT = { leaf: 0, leafN: 1, relief: 2, env: 3, leafy: 4, shadow: 5, top: 6, room: 7, own0: 8, own1: 9 };
const SAMPLERS: Record<string, number> = { uLeaf: 0, uLeafN: 1, uRelief: 2, uEnv: 3, uLeafy: 4, uShadow: 5, uTop: 6, uRoom: 7, uSkyline: 7, uOwn0: 8, uOwn1: 9 };

export class Engine {
  readonly gl: WebGL2RenderingContext;
  meshes: Record<string, Mesh> = {};
  heads: Record<string, Head> = {};
  parts: Part[] = [];
  stands: Stand[] = [];
  t = 0;
  cam: Cam = { at: [0, 0.5, 2], to: [0, 0.2, 0], fov: 24 };
  yaw = 0; pitch = 0; zoom = 1;
  /** Water in the room: its level, and how much it shows. */
  wet: [number, number] = [0, 0];
  /** A standing picture. */
  tall = false;
  /** A small device: smaller surfaces, simpler models further away. */
  weak = false;
  /** Where the files come from. */
  base = '';
  frame: Frame = { x: 0, y: 0, w: 1, h: 1 };
  /** Direction to the sun and its colour, the sky's strength, the machine's own light. */
  sun: Vec = [-0.66, 0.56, 0.5]; sunC: Vec = [1.7, 1.5, 1.2]; sky: Vec = [1, 1, 1]; lampC: Vec = [0, 0, 0]; on = 0;
  tree = 1; full = 1;
  /** Small things on the table: middle and half size, for the soft shadow at their foot. */
  feet = new Float32Array(12);
  shell: Vec = [0.8, 0.8, 0.79]; rim: Vec = [0.36, 0.37, 0.38];
  paint: Vec = [0.74, 0.715, 0.655]; gloss = 1; set = true;
  /** Paint on the table: colour, and how much it covers. */
  coat: [number, number, number, number] = [0, 0, 0, 0];
  /** A carved screen in the window, 0 to 1. */
  stars = 0;
  /** A long room: leave out what the camera and the sun do not see. The field always does. */
  wide = false;
  /** What shows where the room ends. */
  back: Vec = [0, 0, 0];
  /** Warm light on the wall behind the letters. */
  halo = 0;
  wind: [number, number] = [0, 0];
  /** Outdoors: place of the blade, thickness of the air, pool of light on the ground (middle and size). */
  field = false; cut = -9; fog = 0.16; beam = [0.40, 0, 0.17, 0.11];
  /** Middle and reach of what throws shadows. */
  cast: [number, number, number, number] = [0, 0.2, 0, 0.36];
  eye: Vec = [0, 0, 0];
  private ray = new Float32Array(9);
  vp = new Float32Array(16); private sm = new Float32Array(16); private edge = new Float32Array(16);
  lost = false;
  room!: Room;
  private W = 1; private H = 1;
  private prog: Record<string, Program> = {};
  private tex: Record<string, WebGLTexture> = {};
  private own: Record<string, WebGLTexture> = {};
  private fbo: WebGLFramebuffer | null = null;
  private setVao!: WebGLVertexArrayObject;
  private junk: (() => void)[] = [];

  static make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'default', stencil: false, failIfMajorPerformanceCaveat: true });
    if (!gl || typeof DecompressionStream === 'undefined') return null;
    // no graphics chip at work: the still picture is the better page
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    if (info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) return null;
    return new Engine(gl, canvas);
  }
  private constructor(gl: WebGL2RenderingContext, readonly canvas: HTMLCanvasElement) {
    this.gl = gl;
    const gone = (e: Event) => { e.preventDefault(); this.lost = true; };
    canvas.addEventListener('webglcontextlost', gone);
    this.junk.push(() => canvas.removeEventListener('webglcontextlost', gone));
  }

  private build(vs: string, fs: string, defs = ''): Program {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(t)!;
      gl.shaderSource(s, src.replace('#version 300 es\n', `#version 300 es\n${defs}`));
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    return { p, u: {} };
  }
  private ready(p: Program) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) {
      const why = gl.getAttachedShaders(p.p)?.map((s) => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p.p);
      if (!gl.isContextLost()) throw new Error(`shader: ${why}`);
    }
    gl.useProgram(p.p);
    for (let i = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const n = gl.getActiveUniform(p.p, i)!.name;
      const at = gl.getUniformLocation(p.p, n);
      p.u[n.replace('[0]', '')] = at;
      if (n in SAMPLERS) gl.uniform1i(at, SAMPLERS[n]);
    }
  }

  /** `packs`: machines, parts and plants. `top`: the table. `weak`: a small device. */
  async load(base: string, packs: string[], maps: string[], top: string, weak: boolean) {
    this.weak = weak;
    this.base = base;
    const gl = this.gl, field = (this.field = top === 'soil'), taps = `#define TAPS ${weak ? 5 : 12}\n${field ? '#define FIELD\n' : ''}`;
    this.prog = field ? {
      heaven: this.build(HEAVEN_V, HEAVEN_F), soil: this.build(SURF_V, SOIL_F.replace('#define FIELD\n', ''), taps), solid: this.build(SURF_V, SURF_F, taps), belt: this.build(SURF_V, SURF_F, `${taps}#define BELT\n`),
      plant: this.build(SURF_V, SURF_F, `${taps}#define PLANT\n`), depth: this.build(DEPTH_V, DEPTH_F), depthPlant: this.build(DEPTH_V, DEPTH_F, `${taps}#define PLANT\n`),
    } : {
      set: this.build(SET_V, SET_F, taps), solid: this.build(SURF_V, SURF_F, taps), plant: this.build(SURF_V, SURF_F, `${taps}#define PLANT\n`),
      ...(packs.includes('falaj') ? { stream: this.build(STREAM_V, STREAM_F, taps) } : {}),
      glass: this.build(SURF_V, GLASS_F, taps), pool: this.build(POOL_V, POOL_F), depth: this.build(DEPTH_V, DEPTH_F), depthPlant: this.build(DEPTH_V, DEPTH_F, '#define PLANT\n'),
    };
    const pic = async (f: string) => {
      const r = await fetch(`${base}/${f}${weak && /^(leaves|wall|walnut|oak|soil|sky)/.test(f) ? '-s' : ''}.webp`);
      if (!r.ok) throw new Error(`${r.status} ${r.url}`);
      return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    };
    const names = field ? ['leaves', 'leaves-n', 'soil-n', 'env-field', 'leafy', 'soil', 'sky'] : ['leaves', 'leaves-n', 'wall', 'env', 'leafy', top, 'room'];
    const all = Promise.all([Promise.all(names.map(pic)), Promise.all(maps.map((m) => pic(`${m}-light`))), fetch(`${base}/${field ? 'field' : 'room'}.json`).then((r) => r.json()), Promise.all(packs.map((p) => loadPack(`${base}/${p}.bin`)))]);
    const [pics, own, room, got] = await all;
    if (this.lost) { [...pics, ...own].forEach((im) => im.close()); return; }
    this.room = room;
    const units = ['leaf', 'leafN', 'relief', 'env', 'leafy', 'top', 'room'];
    pics.forEach((im, i) => { this.tex[units[i]] = this.texture(im, i === 6 || i === 3 ? gl.CLAMP_TO_EDGE : gl.REPEAT, i < 2 ? 4 : 20, i === 5 ? 8 : 1); });
    own.forEach((im, i) => { this.own[maps[i]] = this.texture(im, gl.CLAMP_TO_EDGE, 0, 1); });
    got.forEach(({ head, body }, i) => { this.heads[packs[i]] = head; head.nodes.forEach((n) => (this.meshes[`${packs[i]}/${n.n}`] = this.mesh(n, body))); });
    if (!field) this.table(room);
    // the sun's own picture of the scene
    const size = weak ? 1024 : 2048, st = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, st);
    gl.texStorage2D(gl.TEXTURE_2D, 1, weak ? gl.DEPTH_COMPONENT16 : gl.DEPTH_COMPONENT24, size, size);
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    this.tex.shadow = st;
    this.shadowSize = size;
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.junk.push(() => { gl.deleteTexture(st); gl.deleteFramebuffer(this.fbo); });
    Object.values(this.prog).forEach((p) => this.ready(p));
  }
  private shadowSize = 1024;

  /** Another plant, fetched later. */
  async more(base: string, pack: string) {
    const { head, body } = await loadPack(`${base}/${pack}.bin`);
    if (this.lost) return;
    this.heads[pack] ??= head;
    head.nodes.forEach((n) => (this.meshes[`${pack}/${n.n}`] ??= this.mesh(n, body)));
  }

  /** The room: a long table and the wall behind it. */
  private table(room: Room) {
    const gl = this.gl;
    const z = room.wall, x = 5, v = new Float32Array([-x, 0, z, x, 0, z, x, 0, 2.2, -x, 0, 2.2, -x, 0, z, x, 0, z, x, 3, z, -x, 3, z]);
    this.setVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.setVao);
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array([0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7]), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.junk.push(() => { gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteVertexArray(this.setVao); });
  }

  private mesh(info: NodeInfo, body: Uint8Array) {
    const gl = this.gl, vao = gl.createVertexArray()!, made: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    const attr = (loc: number, a: NodeInfo['pos'] | undefined, type: number, unit: boolean) => {
      if (!a) return;
      const b = gl.createBuffer()!;
      made.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      const raw = unpack(body, a);
      let data = raw, cols = a[2];
      // three small numbers per corner would straddle memory words on many phone chips: fill up to four
      if (cols === 3) {
        const wide = new (data.constructor as Uint8ArrayConstructor)(a[3] * 4);
        for (let i = 0; i < a[3]; i++) { wide[i * 4] = data[i * 3]; wide[i * 4 + 1] = data[i * 3 + 1]; wide[i * 4 + 2] = data[i * 3 + 2]; }
        data = wide;
        cols = 4;
      }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, a[2], type, unit, cols * data.BYTES_PER_ELEMENT, 0);
      return raw;
    };
    const corners = attr(0, info.pos, gl.SHORT, false)!, box = new Float32Array(6);
    attr(1, info.nrm, gl.BYTE, false);
    attr(2, info.lit, gl.UNSIGNED_BYTE, true);
    attr(3, info.alb, gl.UNSIGNED_BYTE, true);
    attr(4, info.uv, gl.UNSIGNED_SHORT, true);
    attr(5, info.piv, gl.SHORT, false);
    for (let c = 0; c < 3; c++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = c; i < corners.length; i += info.pos[2]) { const v = corners[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      box[c] = info.mid[c] + ((lo + hi) / 2) * info.s;
      box[3 + c] = ((hi - lo) / 2) * info.s;
    }
    const ib = gl.createBuffer()!, idx = unpack(body, info.idx);
    made.push(ib);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.junk.push(() => { gl.deleteVertexArray(vao); made.forEach((b) => gl.deleteBuffer(b)); });
    return new Mesh(info, vao, idx.length, idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, box);
  }

  private texture(im: ImageBitmap, wrap: number, lods: number, aniso: number) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    im.close();
    if (lods) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lods ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (lods) gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, lods);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    const e = aniso > 1 && gl.getExtension('EXT_texture_filter_anisotropic');
    if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    this.junk.push(() => gl.deleteTexture(t));
    return t;
  }

  size(w: number, h: number, dpr: number) {
    this.W = w; this.H = h;
    const c = this.canvas, a = Math.max(1, Math.round(w * dpr)), b = Math.max(1, Math.round(h * dpr));
    if (c.width !== a || c.height !== b) { c.width = a; c.height = b; }
  }

  private look() {
    const { at, to, fov } = this.cam;
    const d = sub(at, to), r = Math.hypot(...d) / this.zoom;
    const yaw = Math.atan2(d[0], d[2]) + this.yaw, pit = clamp(Math.asin(d[1] / Math.hypot(...d)) + this.pitch, -0.02, 1.35);
    const e = (this.eye = [to[0] + r * Math.sin(yaw) * Math.cos(pit), to[1] + r * Math.sin(pit), to[2] + r * Math.cos(yaw) * Math.cos(pit)]);
    const z = norm(sub(e, to)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    const dot = (a: Vec) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
    const view = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]);
    // the picture's own perspective, then moved to where the picture lies on the page
    const { x: fx, y: fy, w, h } = this.frame;
    const f = 1 / Math.tan((fov * Math.PI) / 360), n = 0.06, far = 9;
    const sx = w / this.W, sy = h / this.H, ox = (fx * 2 + w) / this.W - 1, oy = 1 - (fy * 2 + h) / this.H;
    const proj = new Float32Array([(f * h * sx) / w, 0, 0, 0, 0, f * sy, 0, 0, -ox, -oy, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0]);
    mul(proj, view, this.vp);
    const a = 1 / proj[0], b = 1 / proj[5];
    for (let i = 0; i < 3; i++) { this.ray[i] = x[i] * a; this.ray[3 + i] = y[i] * b; this.ray[6 + i] = -z[i] - x[i] * a * ox - y[i] * b * oy; }
  }
  /** Where a point of the world is on the page. */
  screen(p: ArrayLike<number>): [number, number] {
    const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * this.W, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * this.H];
  }
  private sunView() {
    const z = this.sun, x = norm(cross([0, 1, 0], z)), y = cross(z, x), [cx, cy, cz, R] = this.cast, c: Vec = [cx, cy, cz];
    const d = (a: Vec) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], near = -0.7, far = 2.6, k = 2 / (far - near);
    // depth grows away from the sun
    this.sm.set([x[0] / R, y[0] / R, -z[0] * k, 0, x[1] / R, y[1] / R, -z[1] * k, 0, x[2] / R, y[2] / R, -z[2] * k, 0, -d(x) / R, -d(y) / R, d(z) * k - (far + near) / (far - near), 1]);
  }

  private common(p: Program) {
    const gl = this.gl, { u } = p, w = this.room.win;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uVP, false, this.vp);
    gl.uniformMatrix4fv(u.uSM, false, this.sm);
    gl.uniform3fv(u.uEye, this.eye);
    gl.uniform3fv(u.uSun, this.sun);
    gl.uniform3fv(u.uSunC, this.sunC);
    gl.uniform3fv(u.uSky, this.sky);
    gl.uniform3fv(u.uLampC, this.lampC);
    if (u.uSH) gl.uniform3fv(u.uSH, this.room.sh.flat());
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uWinX, w[0]);
    gl.uniform4f(u.uWin, w[1], w[2], w[3], w[4]);
    gl.uniform1f(u.uTree, this.tree);
    gl.uniform1f(u.uStars, this.stars);
    gl.uniform1f(u.uSoft, 0.5 / this.cast[3]);
    gl.uniform1f(u.uFull, this.full);
    if (u.uWet) gl.uniform2fv(u.uWet, this.wet);
    if (this.field) { gl.uniform4fv(u.uSector, this.room.sector!); gl.uniform1f(u.uFog, this.fog); gl.uniform1f(u.uCut, this.cut); gl.uniform4fv(u.uBeam, this.beam); }
  }
  private shape(u: Program['u'], x: Part) {
    const gl = this.gl;
    gl.uniform3fv(u.uMid, x.mesh!.info.mid);
    gl.uniform1f(u.uS, x.mesh!.info.s);
    gl.uniformMatrix4fv(u.uM, false, x.m);
    if (u.uGrow) gl.uniform4f(u.uGrow, x.grow, x.cut, x.seed, x.sway);
    if (u.uWind) gl.uniform2fv(u.uWind, this.wind);
    gl.bindVertexArray(x.mesh!.vao);
  }

  /** `shadows` false keeps last picture's shadows, to spare a weak device. */
  draw(shadows = true) {
    const gl = this.gl;
    if (this.lost || !this.room || gl.isContextLost()) return;
    this.look();
    const all = this.parts.filter((p) => p.show && p.mesh);
    this.parts.forEach(place);
    for (const [k, i] of Object.entries(UNIT)) {
      const t = k === 'own0' ? this.own[this.stands[0]?.map] : k === 'own1' ? this.own[this.stands[1]?.map] ?? this.own[this.stands[0]?.map] : this.tex[k];
      if (k === 'shadow') continue;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t ?? this.tex.room);
    }
    const sunny = this.sunC[0] + this.sunC[1] > 0.01;
    gl.enable(gl.DEPTH_TEST);
    if (shadows && sunny) {
      this.sunView();
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, this.shadowSize, this.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      const lit = this.field || this.wide ? (sides(this.sm, this.edge), all.filter((p) => !p.far && within(this.edge, p))) : all.filter((p) => !p.far);
      for (const kind of ['solid', 'plant'] as const) {
        const { p, u } = this.prog[kind === 'solid' ? 'depth' : 'depthPlant'];
        gl.useProgram(p);
        gl.uniformMatrix4fv(u.uSM, false, this.sm);
        gl.uniform1f(u.uT, this.t);
        gl.uniform1f(u.uCut, this.cut);
        for (const x of lit) if (x.kind === kind || (x.kind === 'belt' && kind === 'solid')) { this.shape(u, x); gl.drawElements(gl.TRIANGLES, x.mesh!.count, x.mesh!.type, 0); }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.shadow);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(this.back[0], this.back[1], this.back[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // the field has far more in it than any picture shows
    const list = this.field || this.wide ? (sides(this.vp, this.edge), all.filter((p) => within(this.edge, p))) : all;
    // things first: what they cover need not be worked out for table and wall
    for (const kind of ['solid', 'belt', 'plant', 'soil'] as const) {
      const mine = list.filter((x) => x.kind === kind);
      if (!mine.length || !this.prog[kind]) continue;
      const p = this.prog[kind], { u } = p;
      this.common(p);
      gl.uniform3fv(u.uShell, this.shell);
      gl.uniform3fv(u.uRim, this.rim);
      gl.uniform1f(u.uOn, this.on);
      if (kind === 'plant') gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      for (const x of mine) {
        this.shape(u, x);
        gl.uniform1f(u.uRipe, x.ripe);
        gl.uniform1f(u.uOpen, x.open);
        gl.uniform1f(u.uHaze, x.haze);
        gl.drawElements(gl.TRIANGLES, x.mesh!.count, x.mesh!.type, 0);
      }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    if (this.field) {
      const { p, u } = this.prog.heaven;
      gl.useProgram(p);
      gl.uniform3fv(u.uRay, this.ray);
      gl.uniform3fv(u.uSky, this.sky);
      gl.uniform4fv(u.uSector, this.room.sector!);
      gl.depthFunc(gl.LEQUAL);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthFunc(gl.LESS);
    } else if (this.set) {
      const p = this.prog.set, { u } = p, r = this.room;
      this.common(p);
      gl.uniform4f(u.uArea, r.area[0], r.area[1] - r.area[0], r.area[2], r.wall);
      [0, 1].forEach((i) => { const s = this.stands[i]; gl.uniform4f(u[`uAt${i}`], s?.x ?? 0, s?.z ?? 0, s ? Math.cos(s.turn) : 1, s ? -Math.sin(s.turn) : -99); });
      gl.uniform3fv(u.uPaint, this.paint);
      gl.uniform1f(u.uGloss, this.gloss);
      gl.uniform4fv(u.uCoat, this.coat);
      gl.uniform1f(u.uHalo, this.halo);
      gl.uniform4fv(u.uFoot, this.feet);
      gl.bindVertexArray(this.setVao);
      for (const k of [1, 0]) {
        gl.uniform1i(u.uKind, k);
        gl.uniform2f(u.uTile, ...(k ? [1 / 0.9, 1 / 0.9] : [1 / 1.2, 1 / 0.6]) as [number, number]);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_BYTE, k * 6);
      }
    }
    if (this.wet[1] > 0.002 && this.prog.pool) {
      this.common(this.prog.pool);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindVertexArray(this.setVao);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_BYTE, 0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    for (const x of this.prog.stream ? list.filter((y) => y.kind === 'stream' && y.grow > 0) : []) {
      const p = this.prog.stream, { u } = p;
      this.common(p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.shape(u, x);
      gl.uniform1f(u.uFront, x.grow);
      gl.uniform1f(u.uLong, this.heads.falaj?.long ?? 1);
      gl.drawElements(gl.TRIANGLES, x.mesh!.count, x.mesh!.type, 0);
      gl.disable(gl.BLEND);
    }
    const clear = list.filter((x) => x.kind === 'glass' && x.fade > 0.01);
    if (clear.length && this.prog.glass) {
      const p = this.prog.glass, { u } = p;
      this.common(p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      clear.sort((a, b) => Math.hypot(...sub(b.m.subarray(12, 15), this.eye)) - Math.hypot(...sub(a.m.subarray(12, 15), this.eye)));
      for (const x of clear) {
        this.shape(u, x);
        gl.uniform1f(u.uFade, x.fade);
        gl.uniform1f(u.uDew, x.dew);
        for (const f of [gl.FRONT, gl.BACK]) { gl.cullFace(f); gl.drawElements(gl.TRIANGLES, x.mesh!.count, x.mesh!.type, 0); }
      }
      gl.disable(gl.CULL_FACE);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }

  dispose() {
    this.junk.forEach((f) => f());
    Object.values(this.prog).forEach((p) => this.gl.deleteProgram(p.p));
    this.lost = true;
    this.parts = []; this.meshes = {}; this.heads = {};
    // the drawing surface is the largest piece of all
    this.canvas.width = this.canvas.height = 1;
  }
}
