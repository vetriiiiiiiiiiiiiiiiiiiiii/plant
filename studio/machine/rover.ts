import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Tracked field platform, modelled from the proportions of the crawler seen in the
 * supplied field footage: rubber tracks with a raised drive sprocket and road wheels,
 * an angular painted hull, a tubular cargo rack, a front sensor mast and a GNSS antenna.
 * Three interchangeable rear tools: spray boom, blade weeder and rotary cultivator.
 * Concept model — not an engineering drawing.
 */

const ss = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ----------------------------- textures ----------------------------- */
let grimeTex: THREE.CanvasTexture | null = null;
function grime() {
  if (grimeTex) return grimeTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = 120 + Math.random() * 110;
    g.fillStyle = `rgba(${v},${v},${v},${0.05 + Math.random() * 0.12})`;
    const r = Math.random() * 9 + 1;
    g.beginPath();
    g.arc(Math.random() * 256, Math.random() * 256, r, 0, 6.283);
    g.fill();
  }
  // vertical streaks (rain / dust runs)
  for (let i = 0; i < 90; i++) {
    const v = 170 + Math.random() * 70;
    g.fillStyle = `rgba(${v},${v},${v},0.08)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 20 + Math.random() * 70);
  }
  grimeTex = new THREE.CanvasTexture(c);
  grimeTex.wrapS = grimeTex.wrapT = THREE.RepeatWrapping;
  return grimeTex;
}

let blobTex: THREE.CanvasTexture | null = null;
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

/* ----------------------------- geometry helpers ----------------------------- */
type Circle = [number, number, number];

function hull(circles: Circle[], seg = 28) {
  const pts: THREE.Vector2[] = [];
  circles.forEach(([x, y, r]) => {
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      pts.push(new THREE.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r));
    }
  });
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: THREE.Vector2, a: THREE.Vector2, b: THREE.Vector2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: THREE.Vector2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: THREE.Vector2[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper); // counter-clockwise
}

/** Arc-length sampler over a closed polyline. */
function loop(poly: THREE.Vector2[]) {
  const cum = [0];
  for (let i = 0; i < poly.length; i++) cum.push(cum[i] + poly[i].distanceTo(poly[(i + 1) % poly.length]));
  const L = cum[cum.length - 1];
  return {
    L,
    at(s: number, p: THREE.Vector2, t: THREE.Vector2) {
      s = ((s % L) + L) % L;
      let i = 0;
      while (cum[i + 1] < s) i++;
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const k = (s - cum[i]) / (cum[i + 1] - cum[i] || 1);
      p.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
      t.set(b.x - a.x, b.y - a.y).normalize();
    },
  };
}

const UP = new THREE.Vector3(0, 1, 0);
function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 10) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ----------------------------- particle jets ----------------------------- */
function jet(origins: THREE.Vector3[], per: number, kind: 'mist' | 'soil') {
  const n = origins.length * per;
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n * 3);
  origins.forEach((o, i) => {
    for (let k = 0; k < per; k++) {
      const j = (i * per + k) * 3;
      pos[j] = o.x;
      pos[j + 1] = o.y;
      pos[j + 2] = o.z;
      seed[j] = Math.random();
      seed[j + 1] = Math.random();
      seed[j + 2] = Math.random();
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  const uniforms = { uTime: { value: 0 }, uOn: { value: 0 }, uPixel: { value: 1 } };
  const mist = kind === 'mist';
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: mist ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uOn; uniform float uPixel;
      attribute vec3 aSeed; varying float vA; varying float vT;
      void main(){
        float life=fract(uTime*${mist ? '0.85' : '1.3'}+aSeed.x);
        vec3 p=position;
        ${
          mist
            ? `p+=vec3((aSeed.y-0.5)*life*0.55,-life*0.95+life*life*0.25,(aSeed.z-0.5)*life*0.55);
               p.x-=life*life*0.25;`
            : `p+=vec3(-life*(0.35+aSeed.y*0.7),sin(life*3.14159)*(0.15+aSeed.z*0.45),(aSeed.z-0.5)*0.9);`
        }
        vec4 mv=modelViewMatrix*vec4(p,1.0);
        gl_PointSize=uPixel*${mist ? '(0.05+life*0.32)' : '(0.025+aSeed.y*0.035)'}/max(-mv.z,0.5);
        vA=uOn*smoothstep(0.0,0.08,life)*(1.0-life);
        vT=aSeed.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA; varying float vT;
      void main(){
        float d=length(gl_PointCoord-0.5);
        ${
          mist
            ? `float a=smoothstep(0.5,0.0,d)*vA*0.38; gl_FragColor=vec4(vec3(0.92,0.95,0.97)*a,a);`
            : `if(d>0.5) discard; float a=vA*0.95; gl_FragColor=vec4(mix(vec3(0.20,0.14,0.09),vec3(0.36,0.27,0.18),vT),a);`
        }
      }`,
  });
  const points = new THREE.Points(geo, mat);
  // pixels per world unit at distance 1 (≈ drawing-buffer height / (2·tan(fov/2)) for the fovs used here)
  points.onBeforeRender = (r) => (uniforms.uPixel.value = r.domElement.height * 1.35);
  return { points, uniforms };
}

/* ================================ ROVER ================================ */
export const ROVER_PAINT = '#b42a1f';

export function createRover({ blobShadow = true }: { blobShadow?: boolean } = {}) {
  const group = new THREE.Group();
  const gt = grime();

  const paint = new THREE.MeshPhysicalMaterial({ color: ROVER_PAINT, roughness: 0.42, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.28, roughnessMap: gt });
  const black = new THREE.MeshStandardMaterial({ color: '#1d1d1e', roughness: 0.62, metalness: 0.35, roughnessMap: gt });
  const charcoal = new THREE.MeshStandardMaterial({ color: '#2c2d2f', roughness: 0.5, metalness: 0.45, roughnessMap: gt });
  const rubber = new THREE.MeshStandardMaterial({ color: '#211f1c', roughness: 0.93, metalness: 0 });
  const hub = new THREE.MeshStandardMaterial({ color: '#c6c2ba', roughness: 0.45, metalness: 0.35 });
  const alu = new THREE.MeshStandardMaterial({ color: '#b8bbbe', roughness: 0.32, metalness: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: '#c9c5bc', roughness: 0.5, metalness: 0 });
  const hose = new THREE.MeshStandardMaterial({ color: '#dcae33', roughness: 0.5, metalness: 0 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#07090b', roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1dc', emissiveIntensity: 4 });
  const amber = new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff9d2e', emissiveIntensity: 3 });
  const lens = new THREE.MeshStandardMaterial({ color: '#0a0c10', emissive: '#7fb8ff', emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.6 });

  const meshes: THREE.Mesh[] = [];
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = group, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    meshes.push(m);
    return m;
  };

  /* ---------- Tracks ---------- */
  const TW = 0.32; // track width
  const TZ = 0.6; // track centre offset
  const sprocket: Circle = [-0.98, 0.36, 0.26];
  const idler: Circle = [1.02, 0.3, 0.21];
  const roads: Circle[] = [-0.56, -0.19, 0.19, 0.57].map((x) => [x, 0.13, 0.13]);
  const outer = hull([sprocket, idler, ...roads]);
  const inner = hull([sprocket, idler, ...roads].map(([x, y, r]) => [x, y, r - 0.075] as Circle));
  const beltShape = new THREE.Shape(outer);
  const hole = new THREE.Path(THREE.ShapeUtils.isClockWise(inner) ? inner : inner.slice().reverse());
  beltShape.holes.push(hole);
  const beltGeo = new THREE.ExtrudeGeometry(beltShape, { depth: TW, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 });
  beltGeo.translate(0, 0, -TW / 2);

  const path = loop(outer);
  const lugSpacing = 0.085;
  const lugCount = Math.floor(path.L / lugSpacing);
  const lugGeo = new THREE.BoxGeometry(0.042, 0.03, TW * 0.92);
  const lugs = new THREE.InstancedMesh(lugGeo, rubber, lugCount * 2);
  lugs.castShadow = true;
  lugs.receiveShadow = true;
  group.add(lugs);

  const wheelSpin: THREE.Object3D[] = [];
  const wheelR: number[] = [];
  const sprocketGeo = (() => {
    const core = new THREE.CylinderGeometry(0.2, 0.2, TW * 0.7, 24);
    core.rotateX(Math.PI / 2);
    const parts: THREE.BufferGeometry[] = [core];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const t = new THREE.BoxGeometry(0.05, 0.08, TW * 0.5);
      t.rotateZ(a);
      t.translate(Math.cos(a + Math.PI / 2) * 0.21, Math.sin(a + Math.PI / 2) * 0.21, 0);
      parts.push(t);
    }
    return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  })();
  const wheelGeo = (r: number) => {
    const tyre = new THREE.CylinderGeometry(r, r, TW * 0.78, 28);
    tyre.rotateX(Math.PI / 2);
    return tyre;
  };
  const hubGeo = (r: number) => {
    const h = new THREE.CylinderGeometry(r * 0.62, r * 0.62, TW * 0.84, 20);
    h.rotateX(Math.PI / 2);
    return h;
  };
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6);
  boltGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const tz = side * TZ;
    add(beltGeo, rubber, group, 0, 0, tz);
    // drive sprocket
    const sp = new THREE.Group();
    sp.position.set(sprocket[0], sprocket[1], tz);
    add(sprocketGeo, charcoal, sp);
    add(hubGeo(0.16), black, sp);
    group.add(sp);
    wheelSpin.push(sp);
    wheelR.push(0.24);
    // idler and road wheels
    for (const [x, y, r] of [idler, ...roads]) {
      const w = new THREE.Group();
      w.position.set(x, y, tz);
      const rr = r - 0.035;
      add(wheelGeo(rr), rubber, w);
      add(hubGeo(rr), hub, w);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        add(boltGeo, black, w, Math.cos(a) * rr * 0.35, Math.sin(a) * rr * 0.35, side * TW * 0.43);
      }
      group.add(w);
      wheelSpin.push(w);
      wheelR.push(rr);
    }
    // track frame side plate with bolts
    add(new THREE.BoxGeometry(1.36, 0.14, 0.04), black, group, 0.0, 0.3, tz + side * 0.11);
    for (let k = 0; k < 6; k++) add(boltGeo, alu, group, -0.55 + k * 0.22, 0.3, tz + side * 0.135);
    // tensioner arm
    add(new THREE.BoxGeometry(0.34, 0.05, 0.05), black, group, 0.82, 0.3, tz + side * 0.1).rotation.z = 0.08;
  }

  /* ---------- Chassis & hull ---------- */
  add(new THREE.BoxGeometry(2.0, 0.4, 0.86), black, group, 0, 0.6, 0);
  const prof = new THREE.Shape();
  prof.moveTo(-1.08, 0.78);
  prof.lineTo(1.14, 0.78);
  prof.lineTo(1.14, 0.95);
  prof.lineTo(0.82, 1.22);
  prof.lineTo(-0.98, 1.22);
  prof.lineTo(-1.08, 1.13);
  prof.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.028, bevelSegments: 3 });
  hullGeo.translate(0, 0, -0.75);
  add(hullGeo, paint);
  // two-tone side panels (black lower-rear wedge)
  const wedge = new THREE.Shape();
  wedge.moveTo(-1.06, 0.8);
  wedge.lineTo(0.42, 0.8);
  wedge.lineTo(-0.12, 1.2);
  wedge.lineTo(-0.96, 1.2);
  wedge.lineTo(-1.06, 1.12);
  wedge.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedge, { depth: 0.012, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const m = add(wedgeGeo, black, group, 0, 0, side > 0 ? 0.781 : -0.793);
    m.castShadow = false;
  }
  // top deck
  add(new THREE.BoxGeometry(1.76, 0.03, 1.36), charcoal, group, -0.08, 1.262, 0);
  // front screen on the sloped nose
  const slope = Math.atan2(0.27, -0.32);
  const nx = Math.cos(slope - Math.PI / 2);
  const ny = Math.sin(slope - Math.PI / 2);
  const scr = add(new THREE.BoxGeometry(0.3, 0.012, 0.6), glass, group, 0.98 + nx * 0.03, 1.085 + ny * 0.03, 0);
  scr.rotation.z = slope - Math.PI;
  // lights
  const dot = new THREE.SphereGeometry(0.018, 10, 8);
  for (const z of [-0.62, -0.54, 0.54, 0.62]) add(dot, led, group, 1.175, 0.88, z);
  for (const z of [-0.36, 0.36]) add(dot, led, group, 1.0, 1.16, z);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12), amber, group, -0.9, 1.31, 0.6);
  // front bumper
  add(rod(V(1.26, 0.6, -0.68), V(1.26, 0.6, 0.68), 0.03), black);
  for (const z of [-0.45, 0.45]) add(rod(V(1.0, 0.6, z), V(1.26, 0.6, z), 0.026), black);
  for (const z of [-0.68, 0.68]) add(new THREE.SphereGeometry(0.03, 10, 8), black, group, 1.26, 0.6, z);

  /* ---------- Cargo rack ---------- */
  const rack: THREE.BufferGeometry[] = [];
  const RY = 1.56;
  const xs = [-0.96, 0.84];
  const zs = [-0.68, 0.68];
  for (const x of xs) for (const z of zs) rack.push(rod(V(x, 1.26, z), V(x, RY, z), 0.022));
  for (const z of zs) rack.push(rod(V(xs[0], RY, z), V(xs[1], RY, z), 0.022));
  for (const x of xs) rack.push(rod(V(x, RY, zs[0]), V(x, RY, zs[1]), 0.022));
  for (const z of zs) rack.push(rod(V(xs[0], RY - 0.14, z), V(xs[1], RY - 0.14, z), 0.016));
  for (let k = 1; k < 4; k++) for (const z of zs) rack.push(rod(V(-0.96 + k * 0.45, 1.26, z), V(-0.96 + k * 0.45, RY, z), 0.014));
  add(mergeGeometries(rack.map((g) => g.toNonIndexed()))!, black);

  /* ---------- Sensor mast & GNSS ---------- */
  add(new THREE.BoxGeometry(0.06, 0.78, 0.06), alu, group, 0.72, 1.62, -0.16);
  add(new THREE.BoxGeometry(0.06, 0.78, 0.06), alu, group, 0.72, 1.62, 0.16);
  add(new THREE.BoxGeometry(0.06, 0.05, 0.42), alu, group, 0.72, 1.98, 0);
  add(new RoundedBoxGeometry(0.2, 0.2, 0.44, 3, 0.03), white, group, 0.78, 2.12, 0);
  const lensGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.04, 16);
  lensGeo.rotateZ(Math.PI / 2);
  for (const z of [-0.11, 0.11]) add(lensGeo, lens, group, 0.89, 2.12, z);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), black, group, -0.62, RY + 0.11, 0);
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.035, 24), white, group, -0.62, RY + 0.23, 0);

  // Vision frustum (graphic overlay)
  const coneGeo = new THREE.ConeGeometry(1.15, 2.4, 4, 1, true);
  coneGeo.rotateY(Math.PI / 4);
  coneGeo.translate(0, -1.2, 0);
  const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: '#f0cd85', transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  cone.position.set(0.9, 2.12, 0);
  cone.rotation.z = 0.68;
  cone.add(new THREE.LineSegments(new THREE.EdgesGeometry(coneGeo), new THREE.LineBasicMaterial({ color: '#f0cd85', transparent: true, opacity: 0.35, toneMapped: false })));
  group.add(cone);

  // Rear tool mount
  add(new THREE.BoxGeometry(0.06, 0.36, 0.7), charcoal, group, -1.12, 0.66, 0);

  /* ---------- Attachments ---------- */
  const attachments: THREE.Group[] = [];

  // 0 — spray boom with tank and hoses
  const boomG = new THREE.Group();
  add(new RoundedBoxGeometry(0.62, 0.32, 0.62, 4, 0.07), white, boomG, -0.42, 1.43, 0);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), black, boomG, -0.42, 1.61, 0);
  add(new THREE.BoxGeometry(0.06, 0.62, 0.06), black, boomG, -1.2, 0.96, 0);
  add(rod(V(-1.24, 1.2, -1.65), V(-1.24, 1.2, 1.65), 0.024), black, boomG);
  for (const s of [-1, 1]) add(rod(V(-1.2, 0.84, 0), V(-1.24, 1.2, s * 0.95), 0.016), black, boomG);
  const hoses: THREE.BufferGeometry[] = [];
  hoses.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.62, 1.4, 0.18), V(-0.9, 1.46, 0.22), V(-1.14, 1.3, 0.12), V(-1.22, 1.22, 0.05)]), 24, 0.018, 8));
  const nozzles: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const z = s * (0.05 + k * 0.16);
      pts.push(V(-1.215 + Math.sin(k * 1.3) * 0.012, 1.17 - Math.sin((k / 10) * Math.PI) * 0.05, z));
    }
    hoses.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.015, 7));
  }
  add(mergeGeometries(hoses)!, hose, boomG);
  const nozzleGeo = new THREE.CylinderGeometry(0.02, 0.012, 0.07, 8);
  for (let k = 0; k < 7; k++) {
    const z = -1.5 + k * 0.5;
    add(nozzleGeo, alu, boomG, -1.24, 1.13, z);
    nozzles.push(V(-1.24, 1.08, z));
  }
  const mist = jet(nozzles, 26, 'mist');
  boomG.add(mist.points);
  attachments.push(boomG);

  // 1 — blade weeder (toolbar with shanks and sweep blades)
  const tineG = new THREE.Group();
  add(new THREE.BoxGeometry(0.4, 0.06, 0.06), black, tineG, -1.3, 0.62, 0);
  add(new THREE.BoxGeometry(0.08, 0.08, 1.5), black, tineG, -1.48, 0.62, 0);
  const blades: THREE.BufferGeometry[] = [];
  const soilOrigins: THREE.Vector3[] = [];
  for (let k = 0; k < 5; k++) {
    const z = -0.6 + k * 0.3;
    blades.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.48, 0.62, z), V(-1.5, 0.35, z), V(-1.44, 0.12, z), V(-1.36, 0.05, z)]), 16, 0.02, 6));
    const sweep = new THREE.BoxGeometry(0.16, 0.012, 0.16);
    sweep.rotateY(Math.PI / 4);
    sweep.rotateZ(0.15);
    sweep.translate(-1.34, 0.04, z);
    blades.push(sweep);
    soilOrigins.push(V(-1.38, 0.05, z));
  }
  add(mergeGeometries(blades.map((g) => (g.index ? g.toNonIndexed() : g)))!, alu, tineG);
  for (const z of [-0.78, 0.78]) {
    add(new THREE.BoxGeometry(0.05, 0.4, 0.05), black, tineG, -1.62, 0.4, z);
    const gw = add(wheelGeo(0.12), rubber, tineG, -1.62, 0.12, z);
    gw.scale.z = 0.45;
  }
  const soilA = jet(soilOrigins, 22, 'soil');
  tineG.add(soilA.points);
  attachments.push(tineG);

  // 2 — rotary cultivator with shroud
  const rotG = new THREE.Group();
  add(new THREE.BoxGeometry(0.4, 0.06, 0.06), black, rotG, -1.3, 0.62, 0);
  const shroud = new THREE.Shape();
  shroud.moveTo(0, 0);
  shroud.lineTo(0.0, 0.42);
  shroud.quadraticCurveTo(-0.02, 0.62, -0.26, 0.62);
  shroud.quadraticCurveTo(-0.56, 0.6, -0.6, 0.3);
  shroud.lineTo(-0.62, 0.1);
  shroud.lineTo(-0.58, 0.1);
  shroud.lineTo(-0.56, 0.3);
  shroud.quadraticCurveTo(-0.52, 0.56, -0.26, 0.58);
  shroud.quadraticCurveTo(-0.04, 0.58, -0.04, 0.42);
  shroud.lineTo(-0.04, 0.0);
  shroud.closePath();
  const shroudGeo = new THREE.ExtrudeGeometry(shroud, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
  shroudGeo.translate(-1.16, 0.02, -0.65);
  add(shroudGeo, charcoal, rotG);
  for (const z of [-0.665, 0.665]) {
    const sideP = new THREE.Shape();
    sideP.moveTo(0, 0.02);
    sideP.lineTo(0, 0.42);
    sideP.quadraticCurveTo(-0.02, 0.62, -0.26, 0.62);
    sideP.quadraticCurveTo(-0.56, 0.6, -0.6, 0.3);
    sideP.lineTo(-0.6, 0.12);
    sideP.closePath();
    add(new THREE.ExtrudeGeometry(sideP, { depth: 0.015, bevelEnabled: false }), charcoal, rotG, -1.16, 0, z - 0.0075);
  }
  const rotor = new THREE.Group();
  rotor.position.set(-1.46, 0.24, 0);
  const axle = new THREE.CylinderGeometry(0.035, 0.035, 1.24, 12);
  axle.rotateX(Math.PI / 2);
  add(axle, alu, rotor);
  const lBlades: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 16; k++) {
    const a = (k / 4) * Math.PI * 0.5 + (k % 4) * 0.4;
    const z = -0.56 + Math.floor(k / 2) * 0.16;
    const b = new THREE.BoxGeometry(0.03, 0.2, 0.06);
    b.translate(0, 0.11, 0);
    const tip = new THREE.BoxGeometry(0.03, 0.03, 0.12);
    tip.translate(0, 0.2, (k % 2 ? 1 : -1) * 0.04);
    const m = mergeGeometries([b, tip])!;
    m.rotateZ(a);
    m.translate(0, 0, z);
    lBlades.push(m);
  }
  add(mergeGeometries(lBlades)!, alu, rotor);
  rotG.add(rotor);
  const soilB = jet([V(-1.75, 0.08, -0.45), V(-1.75, 0.08, 0), V(-1.75, 0.08, 0.45)], 40, 'soil');
  rotG.add(soilB.points);
  attachments.push(rotG);

  attachments.forEach((a, i) => {
    a.visible = i === 0;
    group.add(a);
  });

  /* ---------- Contact shadow (for ground that cannot receive shadows) ---------- */
  if (blobShadow) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.2),
      new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: blob(), transparent: true, opacity: 0.6, depthWrite: false }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(-0.1, 0.02, 0);
    sh.renderOrder = 1;
    group.add(sh);
  }

  let current = 0;
  const anim = { t: 1 };
  function setAttachment(i: number) {
    if (i === current) return;
    current = i;
    anim.t = 0;
  }

  const anchors = {
    tracks: new THREE.Vector3(0.2, 0.3, 0.8),
    mast: new THREE.Vector3(0.8, 2.24, 0),
    tool: new THREE.Vector3(-1.3, 1.0, 0.5),
    nav: new THREE.Vector3(-0.62, RY + 0.27, 0),
  };

  // lug layout
  const tmpP = new THREE.Vector2();
  const tmpT = new THREE.Vector2();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const v3 = new THREE.Vector3();
  let travel = 0;
  function layoutLugs() {
    for (let side = 0; side < 2; side++) {
      const tz = (side ? 1 : -1) * TZ;
      for (let i = 0; i < lugCount; i++) {
        path.at(i * (path.L / lugCount) - travel, tmpP, tmpT);
        // outward normal of a counter-clockwise loop
        const nx2 = tmpT.y;
        const ny2 = -tmpT.x;
        v3.set(tmpP.x + nx2 * 0.012, tmpP.y + ny2 * 0.012, tz);
        q.setFromEuler(e.set(0, 0, Math.atan2(tmpT.y, tmpT.x)));
        lugs.setMatrixAt(side * lugCount + i, m4.compose(v3, q, one));
      }
    }
    lugs.instanceMatrix.needsUpdate = true;
  }
  layoutLugs();

  function update(dt: number, speed: number, time: number, spraying = 1) {
    const d = dt * speed * 0.9;
    // a CCW belt moving the vehicle forward (+x) runs clockwise around the loop
    travel += d;
    layoutLugs();
    wheelSpin.forEach((w, i) => (w.rotation.z -= d / wheelR[i]));
    rotor.rotation.z -= dt * 11;
    const moving = Math.min(1, speed * 1.5);
    mist.uniforms.uTime.value = time;
    mist.uniforms.uOn.value = spraying * (current === 0 && anim.t > 0.9 ? 1 : 0);
    soilA.uniforms.uTime.value = time;
    soilA.uniforms.uOn.value = current === 1 && anim.t > 0.9 ? moving : 0;
    soilB.uniforms.uTime.value = time * 1.3;
    soilB.uniforms.uOn.value = current === 2 && anim.t > 0.9 ? Math.max(moving, 0.35) : 0;
    if (anim.t < 1) {
      anim.t = Math.min(1, anim.t + dt * 2.2);
      attachments.forEach((a, i) => {
        if (i === current) {
          a.visible = anim.t > 0.45;
          const k = ss(0.45, 1, anim.t);
          a.position.y = (1 - k) * -0.6;
          a.position.x = (1 - k) * -0.6;
        } else if (a.visible) {
          const k = ss(0, 0.45, anim.t);
          a.position.x = -k * 0.8;
          a.position.y = -k * 0.4;
          if (anim.t >= 0.45) a.visible = false;
        }
      });
    }
    (cone.material as THREE.MeshBasicMaterial).opacity = 0.035 + 0.02 * Math.sin(time * 3);
  }

  return { group, update, setAttachment, anchors, cone };
}
