'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { world } from '@/lib/store';
import { createTower, plantGeometry, leafTexture } from './models';
import { createRover } from './rover';
import Post from './Post';

export type ViewerControl = {
  rot: number;
  vel: number;
  dragging: boolean;
  target: number | null;
  attachment: number;
  active: number;
  hotspots: (HTMLElement | null)[];
};

let soilTex: THREE.CanvasTexture | null = null;
function soilTexture() {
  if (soilTex) return soilTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5a4430';
  g.fillRect(0, 0, 512, 512);
  // furrows running along the rows
  for (let y = 0; y < 512; y += 4) {
    const k = 0.5 + 0.5 * Math.cos((y / 512) * Math.PI * 2 * 9);
    g.fillStyle = `rgba(${k > 0.5 ? '150,118,84' : '30,20,12'},${Math.abs(k - 0.5) * 0.35})`;
    g.fillRect(0, y, 512, 4);
  }
  for (let i = 0; i < 5000; i++) {
    const v = Math.random();
    g.fillStyle = v > 0.5 ? `rgba(160,128,92,${Math.random() * 0.35})` : `rgba(25,16,10,${Math.random() * 0.35})`;
    const r = Math.random() * 3 + 0.5;
    g.fillRect(Math.random() * 512, Math.random() * 512, r, r);
  }
  soilTex = new THREE.CanvasTexture(c);
  soilTex.colorSpace = THREE.SRGBColorSpace;
  soilTex.anisotropy = 8;
  return soilTex;
}

function Ground({ kind }: { kind: 'tower' | 'rover' }) {
  const obj = useMemo(() => {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(kind === 'tower' ? 4.2 : 6, 8),
      new THREE.MeshStandardMaterial({ color: kind === 'tower' ? '#2a241c' : '#ffffff', map: kind === 'rover' ? soilTexture() : null, roughness: 0.95 }),
    );
    disc.receiveShadow = true;
    disc.rotation.x = -Math.PI / 2;
    disc.rotation.z = Math.PI / 8;
    g.add(disc);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(kind === 'tower' ? 4.15 : 5.95, kind === 'tower' ? 4.2 : 6, 8),
      new THREE.MeshBasicMaterial({ color: '#e6c47e', toneMapped: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 8;
    ring.position.y = 0.005;
    g.add(ring);
    const grid = new THREE.GridHelper(kind === 'tower' ? 8 : 12, kind === 'tower' ? 16 : 24, '#c9a35a', '#c9a35a');
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.08;
    grid.position.y = 0.004;
    g.add(grid);
    if (kind === 'rover') {
      const geo = plantGeometry(5, 0.55, 5);
      const mat = new THREE.MeshStandardMaterial({ color: '#5e8a3e', map: leafTexture(), roughness: 0.62, side: THREE.DoubleSide });
      const pts: [number, number][] = [];
      for (const z of [-1.24, 0, 1.24]) for (let x = -4.4; x <= 4.4; x += 0.55) if (Math.hypot(x, z) < 5.4) pts.push([x, z]);
      const inst = new THREE.InstancedMesh(geo, mat, pts.length);
      inst.castShadow = true;
      inst.receiveShadow = true;
      const m = new THREE.Matrix4();
      pts.forEach(([x, z], i) => {
        m.makeRotationY(Math.random() * 6.28);
        m.setPosition(x, 0, z);
        inst.setMatrixAt(i, m);
      });
      g.add(inst);
    }
    return g;
  }, [kind]);
  return <primitive object={obj} />;
}

function Model({ kind, control }: { kind: 'tower' | 'rover'; control: MutableRefObject<ViewerControl> }) {
  const { camera, scene, gl, size } = useThree();
  const model = useMemo(() => (kind === 'tower' ? createTower() : createRover({ blobShadow: false })), [kind]);
  const pivot = useMemo(() => new THREE.Group(), []);
  const anchors = useMemo(() => Object.values(model.anchors), [model]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);
  const n = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    pivot.add(model.group);
    if (kind === 'tower') model.group.scale.setScalar(0.95);
    model.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.7;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [pivot, model, gl, scene, kind]);

  useEffect(() => {
    const aspect = size.width / size.height;
    const back = aspect < 1 ? 1 / aspect : 1;
    if (kind === 'tower') camera.position.set(0, 3.4, 12.5 * Math.min(back, 1.6));
    else camera.position.set(4.6 * Math.min(back, 1.6), 3.1, 5.8 * Math.min(back, 1.6));
    camera.lookAt(0, kind === 'tower' ? 2.8 : 1.0, 0);
  }, [camera, size, kind]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const c = control.current;
    const t = clock.elapsedTime;
    if (!c.dragging) {
      if (c.target !== null) {
        let d = c.target - c.rot;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        c.rot += d * (1 - Math.exp(-dt * 4));
        if (Math.abs(d) < 0.002) c.target = null;
        c.vel = 0;
      } else {
        c.rot += c.vel;
        c.vel *= Math.exp(-dt * 3);
        if (!world.reduced && Math.abs(c.vel) < 0.0005) c.rot += dt * 0.12;
      }
    }
    pivot.rotation.y = c.rot;
    if (kind === 'rover') {
      const r = model as ReturnType<typeof createRover>;
      r.setAttachment(c.attachment);
      r.update(dt, world.reduced ? 0 : 0.35, t, c.attachment === 0 ? 1 : 0);
    } else {
      (model as ReturnType<typeof createTower>).update(world.reduced ? 0 : t);
    }
    // Project hotspot anchors to DOM
    camera.getWorldDirection(camDir);
    anchors.forEach((a, i) => {
      const el = c.hotspots[i];
      if (!el) return;
      tmp.copy(a);
      model.group.localToWorld(tmp);
      n.set(tmp.x, 0, tmp.z).normalize();
      const facing = -n.dot(camDir);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = facing > -0.25 || i === c.active ? '1' : '0.25';
    });
  });

  return <primitive object={pivot} />;
}

export default function ViewerCanvas({ kind, control }: { kind: 'tower' | 'rover'; control: MutableRefObject<ViewerControl> }) {
  return (
    <Canvas
      dpr={world.quality === 'high' ? [1, 2] : [1, 1.5]}
      shadows={world.quality !== 'low' ? { type: THREE.PCFSoftShadowMap } : false}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 35, near: 0.1, far: 100, position: [0, 3, 10] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
      }}
      aria-hidden="true"
    >
      <directionalLight
        position={[6, 9, 5]}
        intensity={2.6}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-radius={5}
      />
      <directionalLight position={[-6, 4, -6]} intensity={1.2} color="#9fb4d0" />
      <ambientLight intensity={0.25} />
      <Ground kind={kind} />
      <Model kind={kind} control={control} />
      {world.quality !== 'low' && <Post bloom={0.28} threshold={1.05} vignette={0.25} grain={0.03} />}
    </Canvas>
  );
}
