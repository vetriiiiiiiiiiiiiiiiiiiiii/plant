// The tracked platform (rover.ts) taken apart for the live field: body, tools, wheels, belts.
// node --experimental-strip-types studio/machine/pieces.mjs <out.json>
import fs from 'node:fs';
import * as THREE from 'three';

// the model paints small textures for the browser; geometry does not need them
const grad = { addColorStop() {} };
const ctx = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => grad : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const { createRover } = await import('./rover.ts');
const rover = createRover({ blobShadow: false });
const { group, cone } = rover;
cone.removeFromParent();
const groups = group.children.filter((c) => c.type === 'Group');
const tools = groups.slice(-3), wheels = groups.slice(0, -3);
tools.forEach((t) => (t.visible = true));
const rotor = tools[2].children.find((c) => c.type === 'Group');
group.updateMatrixWorld(true);

const out = { wheels: [], nodes: {} };
const v = new THREE.Vector3();
const put = (node, m, geo, mat4, next) => {
  const key = m.color.getHexString();
  const g = ((out.nodes[node] ??= {})[key] ??= { p: [], q: [], i: [] });
  const base = g.p.length / 3, pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    // three.js is Y-up, Blender Z-up
    v.fromBufferAttribute(pos, k).applyMatrix4(mat4);
    g.p.push(+v.x.toFixed(5), +(-v.z).toFixed(5), +v.y.toFixed(5));
    if (next) { v.fromBufferAttribute(pos, k).applyMatrix4(next); g.q.push(+v.x.toFixed(5), +(-v.z).toFixed(5), +v.y.toFixed(5)); }
  }
  const n = geo.index ? geo.index.count : pos.count;
  for (let k = 0; k < n; k++) g.i.push(base + (geo.index ? geo.index.getX(k) : k));
};
const inside = (o, set) => { for (let a = o; a; a = a.parent) if (set.includes(a)) return set.indexOf(a); return -1; };
group.traverse((o) => {
  if (!o.isMesh || o.material.transparent) return;
  if (o.isInstancedMesh) {
    // every lug also knows where the next one sits, so the belt can run
    const a = new THREE.Matrix4(), b = new THREE.Matrix4(), half = o.count / 2;
    for (let s = 0; s < 2; s++) for (let k = 0; k < half; k++) {
      o.getMatrixAt(s * half + k, a);
      o.getMatrixAt(s * half + ((k + half - 1) % half), b);
      put('lugs', o.material, o.geometry, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, a), new THREE.Matrix4().multiplyMatrices(o.matrixWorld, b));
    }
    return;
  }
  const w = inside(o, wheels), t = inside(o, tools);
  if (w >= 0) {
    // one of each kind on the near side: sprocket, idler, road wheel; the others are copies
    const kind = { 6: 'sprocket', 7: 'idler', 8: 'road' }[w];
    if (kind) put(kind, o.material, o.geometry, new THREE.Matrix4().multiplyMatrices(wheels[w].matrixWorld.clone().invert(), o.matrixWorld));
    return;
  }
  const spin = inside(o, [rotor]) >= 0;
  put(spin ? 'axle' : t < 0 ? 'body' : ['boom', 'blade', 'mill'][t], o.material, o.geometry, spin ? new THREE.Matrix4().multiplyMatrices(rotor.matrixWorld.clone().invert(), o.matrixWorld) : o.matrixWorld);
});
wheels.forEach((w, i) => out.wheels.push({ at: w.position.toArray().map((x) => +x.toFixed(4)), kind: i % 6 === 0 ? 'sprocket' : i % 6 === 1 ? 'idler' : 'road' }));
out.rotor = rotor.position.toArray();
fs.writeFileSync(process.argv[2], JSON.stringify(out));
console.log(Object.entries(out.nodes).map(([k, m]) => `${k}: ${Object.values(m).reduce((a, g) => a + g.i.length / 3, 0)} triangles`).join('\n'), wheels.length, 'wheels', JSON.stringify(out.wheels.slice(6)));
