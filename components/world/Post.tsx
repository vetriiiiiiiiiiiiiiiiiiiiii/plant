'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/** Lens finish: vignette, faint chromatic fringe at the edges and film grain. Runs after tone mapping. */
const Finish = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.55 },
    uGrain: { value: 0.045 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uVignette; uniform float uGrain; uniform float uAspect;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c=vUv-0.5;
      float r=length(c*vec2(uAspect,1.0));
      vec2 off=c*0.0025*r;
      vec3 col=vec3(texture2D(tDiffuse,vUv+off).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-off).b);
      col*=1.0-uVignette*smoothstep(0.35,1.05,r);
      float g=hash(vUv*vec2(1931.0,1171.0)+fract(uTime*7.0))-0.5;
      col+=g*uGrain*(1.0-0.6*dot(col,vec3(0.333)));
      gl_FragColor=vec4(col,1.0);
    }`,
};

export default function Post({ bloom = 0.35, radius = 0.55, threshold = 0.9, vignette = 0.55, grain = 0.045 }: { bloom?: number; radius?: number; threshold?: number; vignette?: number; grain?: number }) {
  const { gl, scene, camera, size } = useThree();
  const { composer, finish } = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, rt);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, radius, threshold));
    composer.addPass(new OutputPass());
    const finish = new ShaderPass(Finish);
    finish.uniforms.uVignette.value = vignette;
    finish.uniforms.uGrain.value = grain;
    composer.addPass(finish);
    return { composer, finish };
  }, [gl, scene, camera, bloom, radius, threshold, vignette, grain]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
    finish.uniforms.uAspect.value = size.width / size.height;
  }, [composer, finish, gl, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame(({ clock }) => {
    finish.uniforms.uTime.value = clock.elapsedTime;
    composer.render();
  }, 1);
  return null;
}
