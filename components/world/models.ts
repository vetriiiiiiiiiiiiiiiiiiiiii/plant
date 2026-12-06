import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Quality } from '@/lib/store';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();
const ss = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ----------------------------- Leaf geometry ----------------------------- */
/**
 * Leaf blade with a folded midrib, drooping tip and UVs for the vein texture.
 * `broad` gives a heart-shaped dicot leaf (cotton/leafy greens); otherwise a narrow grass blade.
 */
export function leafGeometry(len = 1, width = 0.17, bend = 0.6, segs = 9, broad = true) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const across = [-1, -0.5, 0, 0.5, 1];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const x = bend * Math.pow(s, 1.6) * len;
    const y = (0.95 * s - 0.32 * s * s) * len - bend * 0.18 * s * s * len;
    const w = broad
      ? width * len * Math.pow(Math.sin(Math.PI * Math.min(s * 1.04 + 0.02, 1)), 0.62) * (1.3 - 0.75 * s)
      : width * len * (1 - s * 0.92) * Math.min(1, s * 6 + 0.25);
    for (const k of across) {
      const fold = Math.abs(k);
      pos.push(x - fold * w * 0.12 * (1 - s), y + (1 - fold * fold) * w * 0.22 - fold * w * 0.1, k * w);
      uv.push((k + 1) / 2, s);
    }
    if (i < segs) {
      for (let k = 0; k < across.length - 1; k++) {
        const a = i * across.length + k;
        const b = a + across.length;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function plantGeometry(leaves = 5, size = 0.7, seed = 1, broad = true) {
  const parts: THREE.BufferGeometry[] = [];
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < leaves; i++) {
    const inner = i >= leaves - 2 && broad;
    const g = broad
      ? leafGeometry(size * (inner ? 0.5 : 0.7 + rnd() * 0.35), 0.42, inner ? 0.12 : 0.32 + rnd() * 0.3, 9, true)
      : leafGeometry(size * (0.8 + rnd() * 0.5), 0.07, 0.25 + rnd() * 0.5, 7, false);
    // petiole lifts the blade off the stem
    g.translate(broad ? size * 0.08 : 0, broad ? size * (inner ? 0.2 : 0.1) : 0, 0);
    g.rotateZ(broad ? 0.1 - rnd() * 0.35 : -0.05 - rnd() * 0.3);
    g.rotateY((i / leaves) * Math.PI * 2 + rnd() * 0.6);
    parts.push(g.toNonIndexed());
  }
  const stem = new THREE.CylinderGeometry(0.012, 0.028, size * 0.32, 5);
  stem.translate(0, size * 0.15, 0);
  parts.push(stem.toNonIndexed());
  return mergeGeometries(parts)!;
}

let leafTex: THREE.CanvasTexture | null = null;
/** Painted leaf: midrib, lateral veins, edge darkening and mottling. White-balanced so colour comes from the material/instances. */
export function leafTexture() {
  if (leafTex) return leafTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, '#9fae84');
  grd.addColorStop(0.5, '#e9f0d6');
  grd.addColorStop(1, '#9fae84');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,235' : '60,80,40'},${Math.random() * 0.06})`;
    g.beginPath();
    g.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 7, 0, 6.283);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,240,0.75)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(128, 256);
  g.lineTo(128, 0);
  g.stroke();
  g.lineWidth = 1.6;
  g.strokeStyle = 'rgba(255,255,240,0.45)';
  for (let y = 236; y > 10; y -= 26) {
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + d * 50, y - 22, 128 + d * 118, y - 58);
      g.stroke();
    }
  }
  leafTex = new THREE.CanvasTexture(c);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  leafTex.anisotropy = 4;
  return leafTex;
}

/* Growth shader injection for instanced vegetation */
function growthMaterial(color: string, uniforms: Record<string, { value: unknown }>, weed = false) {
  const m = new THREE.MeshStandardMaterial({ color, map: leafTexture(), roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => (weed ? 'mt-weed' : 'mt-plant');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aDelay; uniform float uGrow; uniform float uTime; uniform float uRoverX; uniform float uTreat;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float g=clamp((uGrow*1.7-aDelay)/0.7,0.0,1.0); g=g*g*(3.0-2.0*g);
        ${weed ? `float ix=instanceMatrix[3].x; float treated=smoothstep(uRoverX-0.4,uRoverX-2.6,ix)*uTreat; g*=1.0-0.88*treated;` : ''}
        transformed*=g;
        float sway=sin(uTime*1.4+aDelay*23.0)+0.35*sin(uTime*3.7+aDelay*41.0);
        transformed.x+=sway*0.04*position.y;
        transformed.z+=cos(uTime*1.1+aDelay*17.0)*0.03*position.y;`,
      );
    // cheap translucency: leaves glow slightly when lit from behind
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight+=diffuseColor.rgb*0.12*(1.0-abs(dot(normal,normalize(vViewPosition))));
      #include <opaque_fragment>`,
    );
  };
  return m;
}

/** Natural per-instance colour spread around a base hue. */
function tint(mesh: THREE.InstancedMesh, base: string, spread = 0.06) {
  const c = new THREE.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(base).getHSL(hsl);
  for (let i = 0; i < mesh.count; i++) {
    c.setHSL(hsl.h + (Math.random() - 0.5) * spread, hsl.s * (0.85 + Math.random() * 0.3), hsl.l * (0.82 + Math.random() * 0.36));
    mesh.setColorAt(i, c);
  }
}

/* ================================ FIELD ================================ */
export const ROVER_LANE_Z = 6;

export function createField(quality: Quality) {
  const uniforms = {
    uGrow: { value: 0 },
    uTime: { value: 0 },
    uRoverX: { value: -40 },
    uTreat: { value: 0 },
  };
  const step = quality === 'high' ? 0.8 : quality === 'mid' ? 1.1 : 1.6;
  const rowStep = quality === 'low' ? 2.4 : 1.2;
  const pts: [number, number][] = [];
  for (let z = -18; z <= 18.01; z += rowStep) {
    for (let x = -21; x <= 21; x += step) {
      const jx = x + (Math.random() - 0.5) * step * 0.3;
      const r = Math.hypot(jx, z);
      if (r < 8 || r > 20.5) continue;
      pts.push([jx, z]);
    }
  }
  // ensure the rover lane is planted at full density
  if (quality === 'low') {
    for (let x = -21; x <= 21; x += 0.9) {
      const r = Math.hypot(x, ROVER_LANE_Z);
      if (r > 8 && r < 20.5) pts.push([x, ROVER_LANE_Z]);
    }
  }
  const geo = plantGeometry(6, 0.8, 7);
  const delays = new Float32Array(pts.length);
  const mat = growthMaterial('#ffffff', uniforms);
  const plants = new THREE.InstancedMesh(geo, mat, pts.length);
  pts.forEach(([x, z], i) => {
    const r = Math.hypot(x, z);
    delays[i] = (r - 8) / 12.5 + Math.random() * 0.15;
    tmpE.set(0, Math.random() * Math.PI * 2, 0);
    tmpQ.setFromEuler(tmpE);
    const sc = 0.75 + Math.random() * 0.45;
    tmpS.set(sc, sc, sc);
    tmpP.set(x, 0, z);
    plants.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
  });
  geo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1));
  plants.frustumCulled = false;
  plants.castShadow = quality !== 'low';
  plants.receiveShadow = quality !== 'low';
  tint(plants, '#5f8a3c', 0.05);

  // Weeds, mostly along the rover lane, sitting between plants
  const weedPts: [number, number][] = [];
  const weedCount = quality === 'low' ? 26 : 48;
  for (let i = 0; i < weedCount; i++) {
    const lane = i < weedCount * 0.75;
    const x = -19 + Math.random() * 38;
    const z = lane ? ROVER_LANE_Z + (Math.random() - 0.5) * 1.0 : -16 + Math.round(Math.random() * 26) * 1.2 + 0.6;
    const r = Math.hypot(x, z);
    if (r < 8.5 || r > 20) continue;
    weedPts.push([x, z]);
  }
  const wGeo = plantGeometry(9, 0.38, 3, false);
  const wDelay = new Float32Array(weedPts.length);
  const wMat = growthMaterial('#ffffff', uniforms, true);
  const weeds = new THREE.InstancedMesh(wGeo, wMat, weedPts.length);
  const markerGeo = new THREE.RingGeometry(0.42, 0.48, 4, 1);
  markerGeo.rotateX(-Math.PI / 2);
  markerGeo.rotateY(Math.PI / 4);
  const markerMat = new THREE.MeshBasicMaterial({ color: '#f0d08a', transparent: true, depthWrite: false, toneMapped: false });
  markerMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uRoverX; uniform float uTreat; varying float vDet;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ix=instanceMatrix[3].x;
        float det=smoothstep(uRoverX+3.4,uRoverX+2.4,ix)*uTreat;
        float done=smoothstep(uRoverX-0.6,uRoverX-2.8,ix);
        vDet=det*(1.0-0.75*done);
        transformed*=0.6+0.6*det-0.2*done;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDet;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a*=vDet;\n#include <opaque_fragment>');
  };
  const markers = new THREE.InstancedMesh(markerGeo, markerMat, weedPts.length);
  weedPts.forEach(([x, z], i) => {
    wDelay[i] = (Math.hypot(x, z) - 8) / 12.5 + 0.1;
    tmpQ.setFromEuler(tmpE.set(0, Math.random() * 6.28, 0));
    tmpS.set(1, 1, 1);
    tmpP.set(x, 0, z);
    weeds.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
    tmpP.set(x, 0.06, z);
    markers.setMatrixAt(i, tmpM.compose(tmpP, new THREE.Quaternion(), tmpS));
  });
  wGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(wDelay, 1));
  weeds.frustumCulled = false;
  tint(weeds, '#9a9440', 0.08);
  markers.frustumCulled = false;

  const group = new THREE.Group();
  group.add(plants, weeds, markers);
  return { group, uniforms };
}

/* ================================ SPIRE ================================ */
export function createSpire(quality: Quality) {
  // The landmark is the actual growing tower, at landscape scale, on a stone plinth.
  void quality;
  const group = new THREE.Group();
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.9, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: '#2a241c', roughness: 0.85, metalness: 0.15 }),
  );
  plinth.position.y = 0.1;
  plinth.rotation.y = Math.PI / 8;
  plinth.receiveShadow = true;
  group.add(plinth);

  const tower = createTower();
  const S = 3.9;
  tower.group.scale.setScalar(S);
  tower.group.position.y = 0.55;
  tower.group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  group.add(tower.group);
  const baseScales = tower.plants.map((p) => p.scale.x);

  function update(p: { intro: number; explode: number; leaf: number; time: number; px: number; py: number; reduced: boolean }) {
    const { intro, explode, leaf, time } = p;
    const k = ss(0, 1, intro);
    tower.group.position.y = 0.55 - (1 - k) * 22;
    tower.group.rotation.y = (p.reduced ? 0 : time * 0.04) + explode * 0.9 + p.px * 0.08;
    // light arms swing out a little as the chapter opens the tower up
    tower.arms.scale.set(1 + explode * 0.35, 1, 1 + explode * 0.35);
    tower.plants.forEach((m, i) => {
      const t = i / tower.plants.length;
      const g = ss(t * 0.5, t * 0.5 + 0.5, leaf) * 0.55 + 0.45;
      m.scale.setScalar(baseScales[i] * g);
    });
    tower.light.color.setScalar(0.55 + 0.45 * Math.max(leaf, 0.3));
    tower.update(time);
  }

  return { group, update };
}

export { createRover } from './rover';

/* ======================= Growing tower (product model) ======================= */
export function createTower() {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: '#ece4d4', roughness: 0.35, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: '#23201b', roughness: 0.6, metalness: 0.3 });
  const bronze = new THREE.MeshStandardMaterial({ color: '#a27d4d', roughness: 0.3, metalness: 0.8 });
  const light = new THREE.MeshBasicMaterial({ color: '#fff0cf', toneMapped: false });
  const water = new THREE.MeshPhysicalMaterial({ color: '#9fc4c9', roughness: 0.05, metalness: 0, transmission: 0.6, transparent: true, opacity: 0.5, thickness: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#8fb35e', map: leafTexture(), roughness: 0.58, side: THREE.DoubleSide });

  // Base reservoir
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.7, 8), shell);
  base.position.y = 0.35;
  base.rotation.y = Math.PI / 8;
  const baseBand = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.05, 8), bronze);
  baseBand.position.y = 0.55;
  baseBand.rotation.y = Math.PI / 8;
  const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 8), water);
  reservoir.position.y = 0.32;
  reservoir.rotation.y = Math.PI / 8;
  group.add(base, baseBand, reservoir);

  // Central columns
  const plants: THREE.Mesh[] = [];
  const columns = new THREE.Group();
  const COLS = 3;
  for (let c = 0; c < COLS; c++) {
    const a = (c / COLS) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.6, 0.34), shell);
    col.position.set(Math.cos(a) * 0.55, 3.0, Math.sin(a) * 0.55);
    col.rotation.y = -a;
    columns.add(col);
    // pods + plants
    for (let k = 0; k < 7; k++) {
      const y = 1.2 + k * 0.62;
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 8), dark);
      const r = 0.78;
      const aa = a + (k % 2 ? 0.16 : -0.16);
      pod.position.set(Math.cos(aa) * r, y, Math.sin(aa) * r);
      pod.rotation.z = Math.cos(aa) * 0.6;
      pod.rotation.x = -Math.sin(aa) * 0.6;
      columns.add(pod);
      const pg = plantGeometry(6, 0.55 + Math.random() * 0.25, 3 + k * 7 + c);
      const plant = new THREE.Mesh(pg, leafMat);
      plants.push(plant);
      plant.position.set(Math.cos(aa) * (r + 0.06), y + 0.06, Math.sin(aa) * (r + 0.06));
      plant.rotation.z = -Math.cos(aa) * 0.5;
      plant.rotation.x = Math.sin(aa) * 0.5;
      columns.add(plant);
    }
  }
  group.add(columns);

  // Water riser
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 10), water);
  riser.position.y = 2.9;
  group.add(riser);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 8), shell);
  cap.position.y = 5.35;
  cap.rotation.y = Math.PI / 8;
  group.add(cap);

  // Light arms
  const arms = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI + Math.PI / 6;
    const r = 1.55;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 0.16), dark);
    bar.position.set(Math.cos(a) * r, 3.0, Math.sin(a) * r);
    bar.rotation.y = -a;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 4.3, 0.08), light);
    strip.position.set(Math.cos(a) * (r - 0.06), 3.0, Math.sin(a) * (r - 0.06));
    strip.rotation.y = -a;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), bronze);
    top.position.set(Math.cos(a) * r, 5.35, Math.sin(a) * r);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(r - 0.8, 0.06, 0.06), bronze);
    brace.position.set(Math.cos(a) * (r / 2 + 0.4), 5.35, Math.sin(a) * (r / 2 + 0.4));
    brace.rotation.y = -a;
    arms.add(bar, strip, top, brace);
  }
  group.add(arms);

  // Flow particles along riser
  const flowCount = 40;
  const flowGeo = new THREE.BufferGeometry();
  const fp = new Float32Array(flowCount * 3);
  flowGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const flow = new THREE.Points(flowGeo, new THREE.PointsMaterial({ color: '#cfe6ea', size: 0.06, transparent: true, opacity: 0.9, depthWrite: false }));
  group.add(flow);

  const anchors = {
    tiers: new THREE.Vector3(0.9, 3.7, 0.4),
    light: new THREE.Vector3(Math.cos(Math.PI / 6) * 1.55, 4.2, Math.sin(Math.PI / 6) * 1.55),
    water: new THREE.Vector3(0.9, 0.45, 0.6),
    control: new THREE.Vector3(0, 5.45, 0),
  };

  function update(time: number) {
    for (let i = 0; i < flowCount; i++) {
      const t = (i / flowCount + time * 0.12) % 1;
      const y = 0.6 + t * 4.7;
      const spread = t > 0.95 ? (t - 0.95) * 10 : 0;
      fp[i * 3] = Math.cos(i * 2.4) * (0.02 + spread * 0.6);
      fp[i * 3 + 1] = y;
      fp[i * 3 + 2] = Math.sin(i * 2.4) * (0.02 + spread * 0.6);
    }
    flowGeo.attributes.position.needsUpdate = true;
  }
  return { group, update, anchors, plants, light, arms };
}
