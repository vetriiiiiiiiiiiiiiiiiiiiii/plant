import * as THREE from 'three';
import { noiseGLSL, fieldGLSL } from './glsl';
import type { Quality } from '@/lib/store';

/* ============================== TERRAIN ============================== */
export function createTerrain(quality: Quality) {
  const seg = quality === 'high' ? 320 : quality === 'mid' ? 200 : 120;
  const geo = new THREE.PlaneGeometry(320, 320, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uField: { value: 0 },
    uPattern: { value: 0 },
    uContour: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.3, 0.1, -1).normalize() },
    uSunCol: { value: new THREE.Color('#f3c98a') },
    uSkyCol: { value: new THREE.Color('#2a2a33') },
    uFogCol: { value: new THREE.Color('#1a1612') },
    uFogDensity: { value: 0.011 },
    uRover: { value: 0 },
    uRoverPos: { value: new THREE.Vector2(0, 0) },
    uGold: { value: new THREE.Color('#e6c47e') },
    uLight: { value: 0.5 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uField; uniform float uPattern;
      varying vec3 vWorld; varying vec3 vN; varying float vH; varying float vMask; varying float vEdge;
      ${noiseGLSL}
      ${fieldGLSL}
      void main(){
        vec3 p=position;
        vec2 xz=(modelMatrix*vec4(p,1.0)).xz;
        float h=duneHeight(xz,uField,uPattern);
        float e=0.45;
        float hx=duneHeight(xz+vec2(e,0.0),uField,uPattern);
        float hz=duneHeight(xz+vec2(0.0,e),uField,uPattern);
        vN=normalize(vec3(h-hx,e,h-hz));
        p.y=h; vH=h;
        float L=length(xz); float R=fieldRadius(xz,uPattern);
        vMask=1.0-smoothstep(R-6.0,R-1.0,L);
        vEdge=L-R+3.0;
        vec4 w=modelMatrix*vec4(p,1.0);
        vWorld=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uField; uniform float uPattern; uniform float uContour;
      uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uFogCol; uniform float uFogDensity;
      uniform float uRover; uniform vec2 uRoverPos; uniform vec3 uGold; uniform float uLight;
      varying vec3 vWorld; varying vec3 vN; varying float vH; varying float vMask; varying float vEdge;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }
      ${noiseGLSL}
      float gridLine(float v, float width){ float d=abs(fract(v-0.5)-0.5); float w=fwidth(v)*width; return 1.0-smoothstep(0.0,w,d); }
      void main(){
        vec3 n=normalize(vN);
        vec3 V=normalize(cameraPosition-vWorld);
        float dist=length(cameraPosition-vWorld);
        float fm=vMask*uField;
        float near=1.0-smoothstep(25.0,110.0,dist);
        // wind ripples on the sand: warped parallel crests, perturbing the normal
        vec2 xz=vWorld.xz;
        float warp=snoise(xz*0.045)*6.0+snoise(xz*0.17)*1.2;
        float ph=dot(xz,vec2(0.94,0.34))*2.6+warp;
        float rip=sin(ph); float ripD=cos(ph);
        float ripAmt=0.22*near*(1.0-fm)*smoothstep(-0.2,0.6,n.y);
        n=normalize(n+vec3(0.94,0.0,0.34)*ripD*ripAmt);
        // furrows across the field rows (ridge and trough)
        float rowPh=vWorld.z*6.2831853/1.2;
        n=normalize(n+vec3(0.0,0.0,-sin(rowPh))*0.45*fm*near);
        vec3 sandLo=vec3(0.36,0.25,0.15); vec3 sandHi=vec3(0.80,0.63,0.42);
        vec3 base=mix(sandLo,sandHi,smoothstep(-5.0,8.0,vH));
        float mott=fbm(xz*0.08);
        base*=0.86+0.22*mott;
        base*=0.95+0.06*rip*near;
        base*=0.93+0.1*hash(floor(xz*14.0));
        float rows=0.5+0.5*cos(rowPh);
        // soil: darker, moister troughs; drier ridges; clods
        float clod=smoothstep(0.55,0.8,snoise(xz*7.0))*0.5+hash(floor(xz*22.0))*0.25;
        vec3 soil=mix(vec3(0.11,0.08,0.055),vec3(0.33,0.25,0.17),rows*0.75+clod*0.3+fbm(xz*0.6)*0.25);
        base=mix(base,soil,fm);
        float wrap=clamp((dot(n,uSunDir)+0.25)/1.25,0.0,1.0);
        vec3 col=base*(uSkyCol*0.5+uSunCol*wrap*1.2)*uLight;
        float rim=pow(1.0-max(dot(n,V),0.0),3.0);
        col+=uSunCol*rim*0.12*(1.0-fm);
        float sp=step(0.985,hash(floor(vWorld.xz*28.0)));
        col+=uSunCol*sp*pow(max(dot(reflect(-uSunDir,n),V),0.0),6.0)*0.9*(1.0-fm);
        // Topographic contour lines
        float fade=1.0-smoothstep(40.0,150.0,dist);
        float minor=gridLine(vH*1.1,1.2);
        float major=gridLine(vH*0.22,1.6);
        col+=uGold*(minor*0.35+major*0.9)*uContour*fade*(1.0-fm*0.85);
        // Field survey grid
        float g=max(gridLine(vWorld.x/4.0,1.0),gridLine(vWorld.z/4.0,1.0));
        col+=uGold*g*0.22*fm*(1.0-smoothstep(30.0,90.0,dist));
        // Oasis edge
        float ew=fwidth(vEdge)*1.6+0.04;
        float edge=1.0-smoothstep(0.0,ew,abs(vEdge));
        col+=uGold*edge*uField*1.1;
        // Vision scan band ahead of the rover
        float dx=vWorld.x-(uRoverPos.x+2.6);
        float band=exp(-dx*dx*5.0)*(1.0-smoothstep(1.2,2.2,abs(vWorld.z-uRoverPos.y)))*uRover;
        col+=uGold*band*1.4;
        float fogF=1.0-exp(-pow(dist*uFogDensity,1.6));
        col=mix(col,uFogCol,clamp(fogF,0.0,1.0));
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/* ================================ SKY ================================ */
export function createSky() {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0.3, 0.05, -1).normalize() },
    uDawn: { value: 0 },
    uTime: { value: 0 },
    uHorizon: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){ vDir=normalize((modelMatrix*vec4(position,1.0)).xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position.z=gl_Position.w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir; uniform float uDawn; uniform float uTime; uniform vec3 uHorizon;
      varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        vec3 d=normalize(vDir);
        float y=max(d.y,0.0);
        vec3 zen=mix(vec3(0.008,0.01,0.02),vec3(0.17,0.21,0.27),uDawn);
        vec3 col=mix(uHorizon,zen,pow(y,0.42));
        float s=max(dot(d,normalize(uSunDir)),0.0);
        col+=vec3(1.0,0.72,0.42)*pow(s,6.0)*(0.25+0.55*uDawn);
        col+=vec3(1.0,0.86,0.62)*pow(s,90.0)*1.2;
        col+=vec3(1.0,0.93,0.8)*smoothstep(0.9993,0.9997,s)*3.0;
        // stars
        vec3 c=floor(d*180.0);
        float st=step(0.9965,hash(c))*smoothstep(0.05,0.4,d.y)*(1.0-uDawn)*(0.6+0.4*sin(uTime*2.0+hash(c)*40.0));
        col+=vec3(st);
        col=mix(col,uHorizon*0.6,smoothstep(0.0,-0.25,d.y));
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}

/* ============================ SAND PARTICLES ============================ */
export function createSand(quality: Quality) {
  const count = quality === 'high' ? 6500 : quality === 'mid' ? 3200 : 1400;
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 140;
    pos[i * 3 + 1] = Math.pow(Math.random(), 2.2) * 18 + 0.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 110 - 5;
    seed[i * 3] = Math.random();
    seed[i * 3 + 1] = Math.random();
    seed[i * 3 + 2] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.5 },
    uPointer: { value: new THREE.Vector3(999, 0, 999) },
    uPixel: { value: 1 },
    uSize: { value: quality === 'low' ? 1.8 : 1.4 },
    uOpacity: { value: 1 },
    uGather: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uWind; uniform vec3 uPointer; uniform float uPixel; uniform float uSize; uniform float uGather;
      attribute vec3 aSeed; varying float vA; varying float vTone;
      void main(){
        vec3 p=position;
        float t=uTime*(0.4+aSeed.x*0.9);
        p.x=mod(p.x+uTime*uWind*(2.0+aSeed.y*3.0)+70.0,140.0)-70.0;
        p.y+=sin(t*0.8+aSeed.y*6.283)*0.5;
        p.z+=sin(t*0.5+aSeed.z*6.283)*0.8;
        vec2 dl=p.xz-uPointer.xz; float dd=length(dl);
        p.xz+=normalize(dl+0.0001)*(1.0-smoothstep(0.0,7.0,dd))*3.0;
        p.y+=(1.0-smoothstep(0.0,7.0,dd))*1.2;
        // gather into a column around the spire (used during transitions)
        float ang=aSeed.x*6.283+uTime*0.3; float rad=2.0+aSeed.y*4.0;
        vec3 col=vec3(cos(ang)*rad,aSeed.z*24.0,sin(ang)*rad);
        p=mix(p,col,uGather*smoothstep(0.0,1.0,aSeed.z+uGather*0.5));
        vec4 mv=modelViewMatrix*vec4(p,1.0);
        gl_PointSize=min(uSize*(0.4+aSeed.x*1.2)*uPixel*(30.0/max(-mv.z,1.0)),7.0*uPixel);
        vA=smoothstep(150.0,30.0,-mv.z)*smoothstep(2.5,9.0,-mv.z)*(0.35+0.65*aSeed.y);
        vTone=aSeed.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying float vA; varying float vTone;
      void main(){
        float d=length(gl_PointCoord-0.5);
        float a=smoothstep(0.5,0.05,d)*vA*uOpacity;
        vec3 c=mix(vec3(0.95,0.78,0.48),vec3(1.0,0.95,0.85),vTone)*0.7;
        gl_FragColor=vec4(c*a,a);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}
