'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { world, smooth, lerp } from '@/lib/store';
import { createSand, createSky, createTerrain } from './environment';
import { createField, createSpire, ROVER_LANE_Z } from './models';
import { createRover } from './rover';
import Post from './Post';

/** Camera keyframes per chapter: [position, target]. Chapter 4 follows the rover. */
const KEYS: [THREE.Vector3, THREE.Vector3][] = [
  [new THREE.Vector3(0, 5, 60), new THREE.Vector3(0, 10.5, 0)],
  [new THREE.Vector3(-30, 13, 26), new THREE.Vector3(0, 5, 0)],
  [new THREE.Vector3(20, 31, 36), new THREE.Vector3(0, 0, 2)],
  [new THREE.Vector3(11, 13.5, 21), new THREE.Vector3(0, 13, 0)],
  [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)],
  [new THREE.Vector3(0.1, 92, 10), new THREE.Vector3(0, 0, 0)],
  [new THREE.Vector3(-6, 16, 66), new THREE.Vector3(0, 9, 0)],
];

const HORIZON_NIGHT = new THREE.Color('#2a1f17');
const HORIZON_DAWN = new THREE.Color('#b8875a');
const SUN_NIGHT = new THREE.Color('#c7864f');
const SUN_DAY = new THREE.Color('#ffe3b3');
const AMB_NIGHT = new THREE.Color('#3b3f52');
const AMB_DAY = new THREE.Color('#a9b2bf');

function World() {
  const { scene, camera, gl, size } = useThree();
  const q = world.quality;
  const parts = useMemo(() => {
    const terrain = createTerrain(q);
    const sky = createSky();
    const sand = createSand(q);
    const spire = createSpire(q);
    const field = createField(q);
    const rover = createRover();
    rover.group.scale.setScalar(1.15);
    return { terrain, sky, sand, spire, field, rover };
  }, [q]);

  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight('#ffd7a0', 2.2);
    l.position.set(30, 18, -60);
    if (q !== 'low') {
      l.castShadow = true;
      l.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
      const c = l.shadow.camera as THREE.OrthographicCamera;
      c.left = -9;
      c.right = 9;
      c.top = 9;
      c.bottom = -9;
      c.near = 1;
      c.far = 90;
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.03;
      l.shadow.radius = 4;
    }
    return l;
  }, [q]);
  // Ground that only shows received shadows, laid over the flat field
  const shadowCatcher = useMemo(() => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(24, 64), new THREE.ShadowMaterial({ opacity: 0.42, color: '#120c06' }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.04;
    m.receiveShadow = true;
    return m;
  }, []);
  const hemi = useMemo(() => new THREE.HemisphereLight('#9aa6b8', '#3a2a1a', 0.6), []);

  useEffect(() => {
    scene.fog = new THREE.Fog('#1a1612', 60, 260);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  // Image-based lighting rendered from the live sky, refreshed as the light changes
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(parts.sky.mesh.geometry, parts.sky.mesh.material));
    // warm ground bounce below the horizon
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: '#5a4430' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -6;
    envScene.add(ground);
    // soft "light panels" give metal and paint something bright to reflect
    const panel = (w: number, h: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
      envScene.add(m);
      return m;
    };
    const key = panel(60, 26);
    const top = panel(90, 90);
    top.position.set(0, 70, 0);
    top.lookAt(0, 0, 0);
    return { pm, envScene, ground, key, top, rt: null as THREE.WebGLRenderTarget | null, last: -1, lastT: -10 };
  }, [gl, parts]);
  useEffect(
    () => () => {
      env.rt?.dispose();
      env.pm.dispose();
      scene.environment = null;
    },
    [env, scene],
  );

  useEffect(() => {
    return () => {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
    };
  }, [scene]);

  const state = useRef({
    pos: new THREE.Vector3().copy(KEYS[0][0]).add(new THREE.Vector3(0, -1.5, 30)),
    tgt: new THREE.Vector3().copy(KEYS[0][1]),
    intro: 0,
    introStart: -1,
    t: 0,
    roverX: -24,
    firstFrame: false,
    chapter: 0,
  });
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  const tmpC = useMemo(() => new THREE.Vector3(), []);
  const tmpD = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const s = state.current;
    const dt = Math.min(rawDt, 1 / 20);
    const reduced = world.reduced;
    if (!reduced) s.t += dt;
    const t = s.t;
    // smooth chapter to avoid jumps from fast scrolling
    s.chapter = reduced ? world.chapter : lerp(s.chapter, world.chapter, 1 - Math.exp(-dt * 6));
    const c = s.chapter;

    // Intro sequence once the loader hands over
    if (world.ready && s.introStart < 0) s.introStart = t;
    if (reduced && world.ready) s.intro = 1;
    else if (s.introStart >= 0) {
      const k = Math.min(1, (t - s.introStart) / 3.6);
      s.intro = 1 - Math.pow(1 - k, 3);
    }
    const intro = s.intro;

    // Narrative parameters
    const contour = smooth(0.35, 1.0, c) * (1 - 0.55 * smooth(4.4, 5.4, c));
    const field = smooth(1.2, 2.1, c);
    const grow = smooth(1.75, 2.8, c);
    const explode = smooth(2.35, 3.0, c) * (1 - smooth(3.5, 4.3, c));
    const leaf = smooth(2.45, 3.1, c);
    const roverOn = smooth(3.2, 3.7, c);
    const roverK = smooth(3.55, 4.75, c);
    const pattern = smooth(4.4, 5.2, c);
    const dawn = 0.1 + 0.68 * smooth(0, 6.2, c) + intro * 0.04;

    // Sun & atmosphere
    const elev = lerp(0.02, 0.42, smooth(0, 6, c));
    tmpA.set(0.35, elev, -1).normalize();
    parts.terrain.uniforms.uSunDir.value.copy(tmpA);
    parts.sky.uniforms.uSunDir.value.copy(tmpA);
    sun.position.copy(tmpA).multiplyScalar(80);
    sun.color.copy(SUN_NIGHT).lerp(SUN_DAY, dawn);
    sun.intensity = 1.2 + dawn * 1.8;
    hemi.intensity = 0.35 + dawn * 0.5;
    const horizon = parts.sky.uniforms.uHorizon.value.copy(HORIZON_NIGHT).lerp(HORIZON_DAWN, dawn * 0.85);
    parts.sky.uniforms.uDawn.value = dawn;
    parts.sky.uniforms.uTime.value = t;
    parts.terrain.uniforms.uSunCol.value.copy(sun.color);
    parts.terrain.uniforms.uSkyCol.value.copy(AMB_NIGHT).lerp(AMB_DAY, dawn);
    parts.terrain.uniforms.uFogCol.value.copy(horizon).multiplyScalar(0.75);
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(horizon).multiplyScalar(0.75);
    if (Math.abs(dawn - env.last) > 0.025 && t - env.lastT > 0.3) {
      env.last = dawn;
      env.lastT = t;
      (env.ground.material as THREE.MeshBasicMaterial).color.setRGB(0.12 + 0.3 * dawn, 0.09 + 0.22 * dawn, 0.06 + 0.14 * dawn);
      env.key.position.copy(tmpA).multiplyScalar(80);
      env.key.position.y = Math.max(env.key.position.y, 14);
      env.key.lookAt(0, 0, 0);
      (env.key.material as THREE.MeshBasicMaterial).color.setRGB(2.4, 1.7, 1.05).multiplyScalar(0.6 + dawn);
      (env.top.material as THREE.MeshBasicMaterial).color.setRGB(0.35, 0.4, 0.5).multiplyScalar(0.5 + dawn);
      const rt = env.pm.fromScene(env.envScene, 0, 0.1, 1000);
      env.rt?.dispose();
      env.rt = rt;
      scene.environment = rt.texture;
      scene.environmentIntensity = 1.0;
    }

    parts.terrain.uniforms.uLight.value = 0.42 + 0.58 * dawn;
    parts.terrain.uniforms.uContour.value = contour * intro;
    parts.terrain.uniforms.uField.value = field;
    parts.terrain.uniforms.uPattern.value = pattern;
    parts.terrain.uniforms.uTime.value = t;

    // Field & rover
    parts.field.uniforms.uGrow.value = grow;
    parts.field.uniforms.uTime.value = t;
    const targetRoverX = lerp(-24, 24, roverK);
    s.roverX = reduced ? targetRoverX : lerp(s.roverX, targetRoverX, 1 - Math.exp(-dt * 4));
    const speed = Math.abs(targetRoverX - s.roverX) * 2 + roverOn * 0.3;
    parts.field.uniforms.uRoverX.value = s.roverX;
    parts.field.uniforms.uTreat.value = smooth(3.4, 3.7, c);
    parts.rover.group.position.set(s.roverX, 0, ROVER_LANE_Z);
    parts.rover.group.visible = c > 2.6 && c < 5.6;
    parts.rover.update(dt, speed, t, roverOn);
    // shadow frustum follows the rover
    sun.target.position.set(s.roverX, 0, ROVER_LANE_Z);
    sun.position.copy(tmpA).multiplyScalar(40).add(sun.target.position);
    sun.target.updateMatrixWorld();
    parts.terrain.uniforms.uRover.value = roverOn * (1 - smooth(4.6, 5.0, c));
    parts.terrain.uniforms.uRoverPos.value.set(s.roverX, ROVER_LANE_Z);

    // Spire
    parts.spire.update({ intro, explode, leaf, time: t, px: world.px, py: world.py, reduced });

    // Sand
    ndc.set(world.px, world.py);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) parts.sand.uniforms.uPointer.value.copy(hit);
    parts.sand.uniforms.uTime.value = t;
    parts.sand.uniforms.uWind.value = lerp(parts.sand.uniforms.uWind.value, 0.35 + Math.min(Math.abs(world.velocity) * 0.04, 2.5), 1 - Math.exp(-dt * 3));
    parts.sand.uniforms.uPixel.value = gl.getPixelRatio();
    parts.sand.uniforms.uOpacity.value = intro * (1 - 0.6 * smooth(4.6, 5.2, c));

    // Camera path
    const i0 = Math.max(0, Math.min(KEYS.length - 1, Math.floor(c)));
    const i1 = Math.min(KEYS.length - 1, i0 + 1);
    const f = i0 === 4 ? smooth(0.72, 1, c - i0) : smooth(0, 1, c - i0);
    const keyPos = (i: number, out: THREE.Vector3, tgt: THREE.Vector3) => {
      if (i === 4) {
        out.set(s.roverX - 8.5, 4.0, ROVER_LANE_Z + 8.6);
        // frame the rover away from the text panel (inline-end side)
        const sd = size.width / size.height < 0.9 ? 0 : world.dir === 'rtl' ? -1 : 1;
        tgt.set(s.roverX + 1.2 + sd * 1.2, 1.0, ROVER_LANE_Z + sd * 1.3);
      } else {
        out.copy(KEYS[i][0]);
        tgt.copy(KEYS[i][1]);
        // keep the spire clear of the text panel, which sits on the inline-start side
        const portrait = size.width / size.height < 0.9;
        const side = portrait ? 0 : world.dir === 'rtl' ? 1 : -1;
        if (i === 3) {
          tgt.x += side * 3.6;
          out.x *= -side;
        }
        if (i === 2) tgt.x += side * 6;
        if (i === 0) tgt.x += side * 7;
        if (i === 6) tgt.x += side * 0;
      }
    };
    keyPos(i0, tmpA, tmpB);
    keyPos(i1, tmpC, tmpD);
    tmpA.lerp(tmpC, f);
    tmpB.lerp(tmpD, f);
    // narrow screens: step back so the composition still fits
    const aspect = size.width / size.height;
    if (aspect < 1) tmpA.sub(tmpB).multiplyScalar(1 + (1 - aspect) * 0.9).add(tmpB);
    // Intro dolly
    tmpA.z += (1 - intro) * 34;
    tmpA.y -= (1 - intro) * 1.5;
    // Pointer parallax
    const par = c < 4.5 ? 1 : 0.3;
    tmpA.x += world.px * 2.2 * par;
    tmpA.y += world.py * 1.1 * par;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    s.pos.lerp(tmpA, k);
    s.tgt.lerp(tmpB, k);
    camera.position.copy(s.pos);
    camera.lookAt(s.tgt);
    parts.sky.mesh.position.copy(camera.position);

    if (!s.firstFrame) {
      s.firstFrame = true;
      requestAnimationFrame(() => window.dispatchEvent(new Event('mt:scene-ready')));
    }
  });

  return (
    <>
      <primitive object={parts.sky.mesh} />
      <primitive object={parts.terrain.mesh} />
      <primitive object={parts.spire.group} />
      <primitive object={parts.field.group} />
      <primitive object={parts.rover.group} />
      <primitive object={parts.sand.points} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      <primitive object={shadowCatcher} />
      <primitive object={hemi} />
    </>
  );
}

export default function HomeWorld() {
  const q = world.quality;
  return (
    <Canvas
      dpr={q === 'high' ? [1, 1.75] : q === 'mid' ? [1, 1.4] : [1, 1.25]}
      gl={{ antialias: q !== 'low', powerPreference: 'high-performance', alpha: false, stencil: false }}
      camera={{ fov: 42, near: 0.1, far: 1200, position: [0, 4, 70] }}
      shadows={q !== 'low' ? { type: THREE.PCFSoftShadowMap } : false}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor('#0c0b09');
      }}
      aria-hidden="true"
    >
      <World />
      {q !== 'low' && <Post bloom={0.32} radius={0.4} threshold={0.95} vignette={0.5} grain={0.04} />}
    </Canvas>
  );
}
