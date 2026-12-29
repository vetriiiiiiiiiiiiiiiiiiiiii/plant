/**
 * Draws the opening pictures on one canvas.
 *
 *  - rooms: office above the water line, home below it, the plant untouched in front
 *  - take:  the camera move, blended between frames and pinned to the pot, so it
 *           stays smooth at any scroll speed
 *
 * All pictures share one coordinate system: the camera's picture plane, x to the
 * right, y up, (0,0) in the middle. A view says how many CSS pixels one unit is
 * (s) and where (0,0) lands on screen (ox, oy).
 */
export type Rect = readonly [number, number, number, number];
export type View = { s: number; ox: number; oy: number };

export const PLANES = {
  wide: [-1 / 3, -0.1388889, 1 / 3, 0.1388889],
  tall: [-0.1292247, -0.2222222, 0.1292247, 0.2222222],
  port: [-0.26, -0.34, 0.26, 0.38],
} as const satisfies Record<string, Rect>;

export const WAVES = 48;

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform vec3 uView;
out vec4 o;
vec2 uv(vec2 p, vec4 r){ return vec2((p.x - r.x) / (r.z - r.x), (r.w - p.y) / (r.w - r.y)); }
float inside(vec2 t){ vec2 e = step(vec2(0.), t) * step(t, vec2(1.)); return e.x * e.y; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

const ROOMS = `${HEAD}
uniform sampler2D uA, uB, uM;
uniform vec4 uRA, uRB, uRM;
uniform float uLevel, uLine, uW[${WAVES}];
float at(int i){ return uW[clamp(i, 0, ${WAVES - 1})]; }
float wave(float x){
  float f = clamp(x, 0., 1.) * ${WAVES - 1}.; int i = int(floor(f)); float t = f - float(i);
  float a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b + .5 * t * (c - a + t * (2. * a - 5. * b + 4. * c - d + t * (3. * (b - c) + d - a)));
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 p = vec2(px.x - uView.y, uView.z - px.y) / uView.x;
  float w = wave(px.x / uRes.x);
  // water climbs a little where it touches the plant
  vec2 ml = uv(vec2(p.x, (uView.z - uLevel) / uView.x), uRM);
  float near = inside(ml) * textureLod(uM, ml, 3.6).r;
  float d = px.y - (uLevel - w - near * 6.);
  vec2 mt = uv(p, uRM);
  float solid = inside(mt) * texture(uM, mt).r;
  float slope = (wave((px.x + 4.) / uRes.x) - wave((px.x - 4.) / uRes.x)) / 8.;
  float deep = exp(-max(d, 0.) / 44.);
  vec2 q = p + vec2(slope * 42. * deep, -(3. + abs(w) * .5) * deep * uLine) / uView.x;
  vec3 a = texture(uA, uv(p, uRA)).rgb;
  vec3 b = texture(uB, uv(q, uRB)).rgb;
  vec3 c = mix(a, b, smoothstep(-.6, .6, d));
  float lip = exp(-max(d - 1., 0.) / 4.5) * step(1., d);
  c = mix(c, mix(c, vec3(.86, .93, .88), .42), lip * uLine * (1. - solid));
  float line = 1. - smoothstep(.55, 1.35, abs(d));
  c = mix(c, vec3(.150, .285, .235), line * uLine * (1. - solid));
  o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

const TAKE = `${HEAD}
uniform sampler2D uB, uF0, uF1, uS;
uniform vec4 uRB, uRF;
uniform vec3 uK0, uK1; uniform vec2 uP;
uniform float uMix, uBase, uStill;
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 p = vec2(px.x - uView.y, uView.z - px.y) / uView.x;
  vec3 base = texture(uB, uv(p, uRB)).rgb;
  vec2 t0 = uv(uK0.xy + (p - uP) * uK0.z, uRF), t1 = uv(uK1.xy + (p - uP) * uK1.z, uRF);
  vec3 f = mix(texture(uF0, t0).rgb, texture(uF1, t1).rgb, uMix);
  vec2 t = uv(p, uRF);
  float cover = smoothstep(-.012, .07, t.y) * step(-.02, t.x) * step(t.x, 1.02) * step(t.y, 1.02);
  if (uStill > 0.) f = mix(f, texture(uS, t).rgb, uStill);
  vec3 c = mix(base, f, cover * (1. - uBase));
  o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Tex = { t: WebGLTexture; r: Rect };

export class StageGL {
  private gl: WebGL2RenderingContext;
  private rooms: Prog;
  private takeP: Prog;
  private stills = new Map<string, Tex>();
  private frames = new Map<number, WebGLTexture>();
  private w = 1;
  private h = 1;
  private dpr = 1;
  lost = false;

  static make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return null;
    try {
      return new StageGL(canvas, gl);
    } catch (e) {
      console.warn('[stage] drawing is not available', e);
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.rooms = this.program(ROOMS);
    this.takeP = this.program(TAKE);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    canvas.addEventListener('webglcontextlost', () => (this.lost = true));
  }

  private program(fs: string): Prog {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const u: Prog['u'] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i)!.name.replace('[0]', '');
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  private upload(src: TexImageSource, mip: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  still(name: string, src: TexImageSource, r: Rect) {
    const old = this.stills.get(name);
    if (old) this.gl.deleteTexture(old.t);
    this.stills.set(name, { t: this.upload(src, true), r });
  }
  hasStill = (name: string) => this.stills.has(name);

  frame(i: number, src: TexImageSource) {
    if (this.frames.has(i)) return;
    this.frames.set(i, this.upload(src, false));
    if (this.frames.size > 14) {
      const [k, t] = this.frames.entries().next().value!;
      this.gl.deleteTexture(t);
      this.frames.delete(k);
    }
  }
  hasFrame = (i: number) => this.frames.has(i);
  /** Frames already on the graphics chip, nearest first. */
  nearest(i: number) {
    let best = -1;
    for (const k of this.frames.keys()) if (best < 0 || Math.abs(k - i) < Math.abs(best - i)) best = k;
    return best;
  }
  /** Mark a frame as just used, so the oldest one is dropped first. */
  touch(i: number) {
    const t = this.frames.get(i);
    if (t) {
      this.frames.delete(i);
      this.frames.set(i, t);
    }
  }

  size(w: number, h: number, dpr: number) {
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  private begin(pr: Prog, v: View) {
    const gl = this.gl;
    gl.useProgram(pr.p);
    gl.uniform2f(pr.u.uRes, this.canvas.width / this.dpr, this.canvas.height / this.dpr);
    gl.uniform1f(pr.u.uDpr, this.dpr);
    gl.uniform3f(pr.u.uView, v.s, v.ox, v.oy);
  }
  private bind(pr: Prog, unit: number, name: string, t: WebGLTexture, rectName?: string, r?: Rect) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(pr.u[name], unit);
    if (rectName && r) gl.uniform4f(pr.u[rectName], r[0], r[1], r[2], r[3]);
  }

  drawRooms(v: View, level: number, line: number, waves: Float32Array) {
    const a = this.stills.get('office');
    const b = this.stills.get('home');
    const m = this.stills.get('mask');
    if (!a || !b || !m) return false;
    const pr = this.rooms;
    this.begin(pr, v);
    this.bind(pr, 0, 'uA', a.t, 'uRA', a.r);
    this.bind(pr, 1, 'uB', b.t, 'uRB', b.r);
    this.bind(pr, 2, 'uM', m.t, 'uRM', m.r);
    this.gl.uniform1f(pr.u.uLevel, level);
    this.gl.uniform1f(pr.u.uLine, line);
    this.gl.uniform1fv(pr.u.uW, waves);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    return true;
  }

  /** `path` holds, per frame, where the water level sits and how wide the pot is. */
  drawTake(v: View, f: number, still: number, rect: Rect, path: number[][]) {
    const b = this.stills.get('home');
    if (!b) return false;
    let i0 = Math.floor(f);
    let i1 = Math.min(path.length - 1, i0 + 1);
    let mix = f - i0;
    if (!this.hasFrame(i0) || !this.hasFrame(i1)) {
      const n = this.nearest(Math.round(f));
      if (n < 0) return false;
      i0 = i1 = n;
      mix = 0;
    }
    const lo = path[Math.floor(f)];
    const hi = path[Math.min(path.length - 1, Math.floor(f) + 1)];
    const e = f - Math.floor(f);
    const px = lo[0] + (hi[0] - lo[0]) * e;
    const py = lo[1] + (hi[1] - lo[1]) * e;
    const ps = lo[2] * (hi[2] / lo[2]) ** e;
    const pr = this.takeP;
    const gl = this.gl;
    this.begin(pr, v);
    this.bind(pr, 0, 'uB', b.t, 'uRB', b.r);
    this.bind(pr, 1, 'uF0', this.frames.get(i0)!, 'uRF', rect);
    this.bind(pr, 2, 'uF1', this.frames.get(i1)!);
    const s = this.stills.get('close');
    this.bind(pr, 3, 'uS', (s ?? b).t);
    gl.uniform3f(pr.u.uK0, path[i0][0], path[i0][1], path[i0][2] / ps);
    gl.uniform3f(pr.u.uK1, path[i1][0], path[i1][1], path[i1][2] / ps);
    gl.uniform2f(pr.u.uP, px, py);
    gl.uniform1f(pr.u.uMix, mix);
    gl.uniform1f(pr.u.uBase, Math.max(0, 1 - f / 1.6));
    gl.uniform1f(pr.u.uStill, s ? still : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.touch(i0);
    this.touch(i1);
    return true;
  }

  dispose() {
    const gl = this.gl;
    this.stills.forEach((s) => gl.deleteTexture(s.t));
    this.frames.forEach((t) => gl.deleteTexture(t));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** A line of water: 48 points joined by springs. */
export class Surface {
  h = new Float32Array(WAVES);
  private v = new Float32Array(WAVES);
  push(x: number, force: number) {
    const c = x * (WAVES - 1);
    for (let i = 0; i < WAVES; i++) {
      const d = (i - c) / 1.8;
      this.v[i] += force * Math.exp(-d * d);
    }
  }
  /** Returns true while it is still moving. */
  step(dt: number) {
    const n = Math.min(4, Math.max(1, Math.round(dt / (1 / 120))));
    let e = 0;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < WAVES; i++) {
        const l = this.h[Math.max(0, i - 1)];
        const r = this.h[Math.min(WAVES - 1, i + 1)];
        this.v[i] += (l + r - 2 * this.h[i]) * 0.16 - this.h[i] * 0.004;
        this.v[i] *= 0.982;
      }
      for (let i = 0; i < WAVES; i++) this.h[i] = Math.max(-13, Math.min(13, this.h[i] + this.v[i]));
    }
    for (let i = 0; i < WAVES; i++) e = Math.max(e, Math.abs(this.h[i]), Math.abs(this.v[i]) * 6);
    if (e < 0.05) {
      this.h.fill(0);
      this.v.fill(0);
      return false;
    }
    return true;
  }
}
