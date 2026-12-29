// Turns the tracked platform (rover.ts) into plain geometry that Blender can read.
// node --experimental-strip-types studio/machine/export.mjs <out.json>
import fs from 'node:fs';
import * as THREE from 'three';

// the model paints small textures for the browser; geometry does not need them
const grad = { addColorStop() {} };
const ctx = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => grad : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const { createRover } = await import('./rover.ts');
const { group, cone } = createRover({ blobShadow: false });
cone.removeFromParent();
const tools = group.children.filter((c) => c.type === 'Group').slice(-3);
tools.forEach((t) => (t.visible = true));
group.updateMatrixWorld(true);

const parts = {}; // "tool|material" -> { p: [], i: [] }
const nameOf = (m) => {
  const c = m.color.getHexString();
  return `${c}-${Math.round((m.metalness ?? 0) * 100)}-${Math.round((m.roughness ?? 0) * 100)}${m.emissiveIntensity > 1 ? '-glow' : ''}`;
};
const toolOf = (o) => {
  for (let a = o; a; a = a.parent) if (tools.includes(a)) return tools.indexOf(a);
  return -1;
};
const v = new THREE.Vector3();
const put = (key, geo, mat4) => {
  const g = (parts[key] ??= { p: [], i: [] });
  const base = g.p.length / 3;
  const pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    v.fromBufferAttribute(pos, k).applyMatrix4(mat4);
    // three.js is Y-up, Blender Z-up
    g.p.push(+v.x.toFixed(5), +(-v.z).toFixed(5), +v.y.toFixed(5));
  }
  const n = geo.index ? geo.index.count : pos.count;
  for (let k = 0; k < n; k++) g.i.push(base + (geo.index ? geo.index.getX(k) : k));
};
let count = 0;
group.traverse((o) => {
  if (!o.isMesh || o.material.transparent) return;
  const key = `${toolOf(o)}|${nameOf(o.material)}`;
  if (o.isInstancedMesh) {
    const m = new THREE.Matrix4();
    for (let k = 0; k < o.count; k++) {
      o.getMatrixAt(k, m);
      put(key, o.geometry, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, m));
    }
  } else put(key, o.geometry, o.matrixWorld);
  count++;
});
fs.writeFileSync(process.argv[2], JSON.stringify(parts));
const box = new THREE.Box3().setFromObject(group);
console.log(count, 'meshes', Object.entries(parts).map(([k, g]) => `${k} ${g.i.length / 3}`).join('\n'), '\nbox', box.min.toArray().map((n) => n.toFixed(2)), box.max.toArray().map((n) => n.toFixed(2)));
