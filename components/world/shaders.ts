/**
 * How light behaves in the 3D openings. Slow, soft light (sky through the window, the machine's
 * own lamp) was worked out beforehand and sits in the models. The sun is computed here, so it can
 * move through the day and every leaf can throw its shadow.
 */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSM; uniform vec3 uEye, uSun, uSunC, uSky, uLampC, uSH[4]; uniform float uT;`;

/** Sun through the window and past the tree outside, then past whatever stands in the way. */
const SUN = `
uniform sampler2D uLeafy; uniform sampler2DShadow uShadow; uniform vec4 uWin; uniform float uWinX, uTree, uSoft;
float pane(vec3 p){
#ifdef FIELD
  return 1.;
#endif
  if (uSun.x > -.03 || dot(uSunC, vec3(1.)) < .004) return 0.;
  float t = (uWinX - p.x) / uSun.x; vec3 q = p + uSun * t;
  vec2 w = vec2((q.z - uWin.x) / (uWin.y - uWin.x), (q.y - uWin.z) / (uWin.w - uWin.z));
  float s = .006 + .0085 * t;
  vec2 e = smoothstep(vec2(-s), vec2(s), w) * smoothstep(vec2(-s), vec2(s), 1. - w);
  float bars = smoothstep(.012, .016 + s * 1.7, min(abs(w.x - .3333), abs(w.x - .6667))) * smoothstep(.010, .014 + s * 1.7, abs(w.y - .52));
  vec3 r = q + uSun * (1.5 / -uSun.x);
  vec2 g = r.zy * vec2(.42, .44) + vec2(sin(uT * .31 + r.y * 1.3) * .010 + sin(uT * .83) * .003, sin(uT * .43 + r.z * 1.1) * .008);
  float f = texture(uLeafy, g).r;
  return e.x * e.y * bars * mix(1., .10 + .95 * f, uTree);
}
const vec2 K[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
float shade(vec3 p, float wide){
  vec4 q = uSM * vec4(p, 1.); vec3 s = q.xyz * .5 + .5;
  vec2 b = min(s.xy, 1. - s.xy); if (min(b.x, b.y) < .002 || s.z > .999) return 1.;
  s.z -= .0011; float r = wide * uSoft, v = 0.;
  for (int i = 0; i < TAPS; i++) v += texture(uShadow, vec3(s.xy + K[i] * r, s.z));
  return v / float(TAPS);
}`;

const SKY = `
uniform sampler2D uEnv;
vec3 around(vec3 n){ return max(uSH[0] + (uSH[1] * n.x + uSH[2] * n.y + uSH[3] * n.z) * .74, vec3(.05)) * uSky; }
vec3 mirror(vec3 d, float lod){ vec3 c = textureLod(uEnv, vec2(atan(d.x, -d.z) * .159155 + .5, acos(clamp(d.y, -1., 1.)) * .31831), lod).rgb; return c * c * 4. * uSky; }`;

/** The evening sky as the camera sees it; far things take on the colour of the horizon behind them. */
const AIR = `
uniform sampler2D uSkyline; uniform vec4 uSector; uniform float uFog;
vec3 heaven(vec3 d){ vec2 u = vec2((atan(d.x, -d.z) - uSector.x) / uSector.y + .5, (uSector.w - asin(clamp(d.y, -1., 1.))) / (uSector.w - uSector.z)); vec3 c = texture(uSkyline, clamp(u, .003, .997)).rgb; return c * c * uSky * .39; }
vec3 mist(vec3 c, vec3 p){ vec3 d = p - uEye; float l = length(d); return mix(c, heaven(normalize(vec3(d.x, l * .012, d.z))), 1. - exp(-pow(l * uFog, 1.5))); }`;

/** Exposure like film: bright things roll off instead of clipping, colours stay believable. */
const FILM = `
vec3 film(vec3 v){
  v = mat3(.842479, .0423282, .0423757, .0784336, .878469, .0784336, .0792237, .0791661, .879143) * v;
  v = (clamp(log2(max(v, 1e-6)), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 a = v * v, b = a * a;
  v = 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232;
  v = pow(max(v, 0.), vec3(1.22)); v = mix(vec3(dot(v, vec3(.2126, .7152, .0722))), v, 1.24);
  v = mat3(1.196879, -.0528969, -.0529716, -.0980209, 1.151904, -.0980434, -.0990297, -.0989612, 1.151074) * v;
  return clamp(v * 1.035, 0., 1.);
}
float speck(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }`;

// ---------------------------------------------------------------- table and wall
export const SET_V = `${HEAD}
layout(location=0) in vec3 aPos; out vec3 vW;
void main(){ vW = aPos; gl_Position = uVP * vec4(aPos, 1.); }`;

export const SET_F = `${HEAD}
uniform int uKind; uniform sampler2D uTop, uRoom, uRelief, uOwn0, uOwn1; uniform vec4 uArea, uAt0, uAt1; uniform vec3 uPaint; uniform vec4 uFoot[3]; uniform vec2 uTile; uniform float uGloss, uFull;
in vec3 vW; out vec4 o;
${SUN}${SKY}${FILM}
vec3 room(int k, vec3 p){
  vec2 u = vec2((p.x - uArea.x) / uArea.y, k == 0 ? (p.z - uArea.w) / uArea.z : 1. - p.y / uArea.z);
  vec3 c = texture(uRoom, vec2(clamp(u.x, .003, .997), (clamp(u.y, .006, .994) + float(k)) * .5)).rgb; return c * c;
}
// what a machine does to the plane it stands on: x = how much of the room's light is left, y = its own light
vec2 own(sampler2D m, vec4 at, vec3 p){
  vec2 u; if (at.w < -90.) return vec2(1., 0.);
  if (uKind == 0) { vec2 d = p.xz - at.xy; d = vec2(d.x * at.z + d.y * at.w, d.y * at.z - d.x * at.w); u = d * .5 + .5; }
  else u = vec2((p.x - at.x) * .5 + .5, 1. - p.y * .5);
  vec2 e = min(u, 1. - u); float k = smoothstep(0., .10, min(e.x, uKind == 0 ? e.y : 1.));
  vec2 c = texture(m, vec2((clamp(u.x, .004, .996) + float(uKind)) * .5, clamp(u.y, .004, .996))).rg;
  return vec2(mix(1., c.x, k), c.y * c.y * 2. * k);
}
void main(){
  vec3 v = normalize(uEye - vW), n, a; float near = length(vW.xz);
  vec2 w0 = own(uOwn0, uAt0, vW), w1 = own(uOwn1, uAt1, vW);
  vec3 sky = room(uKind, vW) * uSky * mix(1., w0.x * w1.x, uFull);
  vec3 lamp = uLampC * (w0.y + w1.y);
  float t = length(uEye - vW);
  if (uKind == 0) {
    vec2 uv = vW.xz * uTile + vec2(.31, .17); a = pow(texture(uTop, uv).rgb, vec3(2.2)); n = vec3(0., 1., 0.);
    float g = dot(a, vec3(.33));
    float sun = pane(vW); if (sun > .003) sun *= shade(vW, .0011 + .010 * smoothstep(.02, .75, near));
    float touch = 1.; sky *= 1. - .42 * exp(-(vW.z - uArea.w) * 34.);
    for (int i = 0; i < 3; i++) { vec2 d = vW.xz - uFoot[i].xy; float k = length(max(abs(d) - uFoot[i].zw, 0.)); float d2 = uFoot[i].z > 0. ? 1. - .80 * exp(-k * 95.) : 1.; sky *= d2; touch *= d2; }
    vec3 c = a * (sky + uSunC * sun * uSun.y + lamp);
    // satin varnish: the wall and the window's light lie on it, blurred
    vec3 r = reflect(-v, n); float f = .035 + .60 * pow(1. - max(v.y, 0.), 5.);
    vec3 q = vW + r * ((uArea.w - vW.z) / min(r.z, -.02));
    vec3 far = uPaint * (room(1, q) * uSky + uSunC * pane(q) * max(uSun.z, 0.));
    c += far * f * uGloss * (.55 + 2.2 * g) * mix(1., w0.x * w1.x, .85) * touch;
    o = vec4(film(c), 1.);
  } else {
    vec3 m = texture(uRelief, vW.xy * uTile).rgb; vec2 s = (m.rg - .502) * .80;
    n = normalize(vec3(-s.x, s.y, 1.)); a = uPaint * (.90 + .20 * m.b);
    float sun = pane(vW); if (sun > .003) sun *= shade(vW, .0125);
    sky *= 1. - .40 * exp(-vW.y * 30.);
    vec3 c = a * (sky * (1. + (n.x * uSH[1] + n.y * uSH[2]) / uSH[0] * .55) + uSunC * sun * max(dot(n, uSun), 0.) + lamp * (1. + s.y * .8));
    o = vec4(film(c), 1.);
  }
  o.rgb += speck(gl_FragCoord.xy) / 255.;
}`;

// ---------------------------------------------------------------- machines and plants
const SHAPE = `
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec3 aLit; layout(location=3) in vec3 aAlb;
#ifdef PLANT
layout(location=4) in vec2 aUV; layout(location=5) in vec3 aPiv; uniform vec4 uGrow; uniform vec2 uWind; uniform float uCut; out vec2 vUV;
#endif
#ifdef BELT
layout(location=5) in vec3 aPiv; uniform vec4 uGrow;
#endif
uniform vec3 uMid; uniform float uS; uniform mat4 uM; flat out int vC;
vec3 place(){
  vec3 p = aPos.xyz * uS + uMid; vC = int(aNrm.w + .5);
#ifdef BELT
  // every lug moves to the place of the next one, then starts again
  p = mix(aPos.xyz, aPiv, uGrow.x) * uS + uMid;
#endif
#ifdef PLANT
  // a plant is its stem, and leaves that open one after the other along it
  vec3 q = aPiv * uS + uMid; float b = aPos.w / 30000., g = uGrow.x;
  float rise = .13 + .87 * smoothstep(0., 1., g), k = smoothstep(b * .80, b * .80 + .22, g * 1.03);
  vec3 d = (p - q) * k * mix(.55, 1., rise); q *= vec3(mix(.45, 1., rise), rise, mix(.45, 1., rise));
#ifdef FIELD
  // the blade has passed: cut weeds lie flat
  float cut = uGrow.y * smoothstep(.005, -.005, (uM * vec4(q, 1.)).x - uCut); d = mix(d, vec3(d.x * 1.15 - d.y * .5, d.y * .07 + .0012, d.z * 1.15), cut);
#endif
  float ph = q.x * 41. + q.z * 29. + q.y * 13., l = length(d);
  d.y += l * (sin(uT * 1.6 + ph) * .035 + sin(uT * 2.7 + ph * 1.9) * .020) * uGrow.w;
  p = q + d; float h = max(q.y, 0.);
  p.xz += h * h * (vec2(sin(uT * .8 + uGrow.z), cos(uT * .67 + uGrow.z * 1.7)) * .10 * uGrow.w + uWind * 1.6);
  vUV = aUV * 1.5;
#endif
  return p;
}`;
export const SURF_V = `${HEAD}${SHAPE}
out vec3 vW, vN, vL, vA, vP;
void main(){
  vec3 p = place(); vP = p; vec4 w = uM * vec4(p, 1.); vW = w.xyz; vN = mat3(uM) * aNrm.xyz;
  vL = aLit * aLit * 2.; vA = pow(aAlb, vec3(2.2)); gl_Position = uVP * w;
}`;
export const SURF_F = `${HEAD}
uniform sampler2D uLeaf, uLeafN, uRelief; uniform vec3 uShell, uRim; uniform float uFull, uOn, uRipe, uOpen, uHaze;
in vec3 vW, vN, vL, vA, vP; flat in int vC; out vec4 o;
#ifdef PLANT
in vec2 vUV;
#endif
${SUN}${SKY}${FILM}
#ifdef FIELD
${AIR}
#endif
float dice(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float pore(vec3 p){
  vec3 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(dice(i), dice(i + e.yxx), f.x), mix(dice(i + e.xyx), dice(i + e.yyx), f.x), f.y), mix(mix(dice(i + e.xxy), dice(i + e.yxy), f.x), mix(dice(i + e.xyy), dice(i + e.yyy), f.x), f.y), f.z);
}
void main(){
  vec3 v = normalize(uEye - vW), n = normalize(vN), a = vA; float rough = .42, f0 = .042, through = 0., metal = 0., side = 1., alpha = 1.;
  float air = mix(mix(vL.x, vL.y, uFull), 1., uOpen), lamp = mix(vL.z, .35, uOpen); vec3 glow = vec3(0.); air = mix(air, sqrt(max(air, 0.)), .35);
#ifdef PLANT
  if (vC == 1) {
    vec4 t = texture(uLeaf, vUV); alpha = clamp((t.a - .5) / max(fwidth(t.a), .08) + .5, 0., 1.); if (alpha < .01) discard;
    a = pow(t.rgb, vec3(2.2)) * vA; side = dot(n, v) < 0. ? -1. : 1.; n *= side;
    vec3 m = texture(uLeafN, vUV).rgb; vec2 h = (m.rg - .502) * vec2(side, 1.) * 1.1;
    vec3 x = dFdx(vW), y = dFdy(vW); vec2 ux = dFdx(vUV), uy = dFdy(vUV); vec3 r1 = cross(y, n), r2 = cross(n, x);
    vec3 T = r1 * ux.x + r2 * uy.x, B = r1 * ux.y + r2 * uy.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-18));
    n = normalize(n + (T * h.x + B * h.y) * k); rough = .30 + .28 * m.b; through = .62; f0 = .040;
    if (side < 0.) { a = mix(a, vec3(dot(a, vec3(.33))), .25) * 1.25; rough = .55; }
  } else {
    if (vC == 6) { // fruit: green, turning, ripe
      float r = clamp(vUV.x * 1.0 - (1. - uRipe) * 1.5 + (vUV.y - .5) * .25, 0., 1.);
      vec3 g = mix(vec3(.17, .34, .035), vec3(.62, .30, .02), clamp(r * 2., 0., 1.)); a = mix(g, a, clamp((r - .5) * 2.5, 0., 1.)); rough = .17; f0 = .05; through = .12;
    } else { rough = .5; through = .25; }
    if (dot(n, v) < 0.) n = -n;
  }
#else
  if (!gl_FrontFacing) n = -n;
  // the housing also catches what table and leaves give back of the lamp's light
  if (vC == 2 || vC == 3 || vC == 0) lamp += .045 * (.6 - .4 * n.y);
  if (vC == 2) a = uShell; else if (vC == 3) a = uRim;
  // white plastic: neutral, and lifted the way a photographer's reflector would do it
  if ((vC == 2 || vC == 0) && min(a.r, min(a.g, a.b)) > .7) { a = vec3(.88, .885, .89); air *= 1.30; } else if (vC == 4) { metal = 1.; rough = .24; } else if (vC == 9) rough = .28;
  else if (vC == 10) { // foam: open pores of two sizes
    vec3 q = vP * 760.; float g = pore(q) * .6 + pore(q * 2.3 + 7.) * .4; a *= mix(.16, 1.9, smoothstep(.30, .72, g)); n = normalize(n + (vec3(pore(q + 3.1), pore(q + 9.7), pore(q + 5.3)) - .5) * .9); rough = .95; f0 = .02; }
  else if (vC == 8) { // the lamp's face: rows of small bright dots behind a milky pane
    vec2 g = fract(vP.xz * 62.) - .5; float d = smoothstep(.30, .10, length(g)); glow = vec3(1., .955, .88) * (1.2 + 7. * d) * uOn; a *= .92 - .12 * d; rough = .3; }
#ifdef FIELD
  if (vC == 0 || vC == 9 || vC == 12) { // field dust: in every corner, thicker low down and on what faces up
    vec2 g = vP.xz * 2.6 + vP.y * vec2(3.1, 2.3); float d = texture(uRelief, g).b * .6 + texture(uRelief, g * 3.7).b * .4, k = clamp(.62 - vP.y * 2.9 + max(vN.y, 0.) * .35 + (1. - vL.x) * .35, .05, 1.);
    k *= smoothstep(.95, .55, d) * .75 + .18; if (dot(a, vec3(1.)) > .06) { a = mix(a, vec3(.27, .19, .12), k * .62); rough = mix(rough, .85, k); } else rough = mix(rough, .75, k); }
#endif
  if (vC == 12) { rough = .88; f0 = .025; } else if (vC == 13) glow = a * 5. * uOn;
  if (vC == 2 && dot(uShell, vec3(1.)) < .3) rough = .33;
#endif
  float nv = max(dot(n, v), .02), nl = dot(n, uSun), sun = 0.;
  sun = pane(vW); if (sun > .003) sun *= shade(vW + n * .0012, .0011);
  vec3 S = uSunC * sun;
  vec3 light = around(n) * air + S * max(nl, 0.) + uLampC * lamp * (side > 0. ? 1. : .30);
  vec3 c = a * (1. - metal) * light;
  if (through > 0.) c += a * vec3(1.55, 1.50, .42) * through * (S * max(-nl, 0.) * .95 + around(-n) * air * .22 + uLampC * lamp * (side > 0. ? .06 : .62));
  // glints of the sun, and the room in everything smooth
  vec3 F = mix(vec3(f0), a, metal), h = normalize(v + uSun); float nh = max(dot(n, h), 0.), A = rough * rough, D = nh * nh * (A * A - 1.) + 1.;
  c += S * F * max(nl, 0.) * min(A * A / (3.1416 * D * D) * .25 / max(nv * .7 + .15, .2), 14.);
  float e = pow(1. - nv, 5.) * (1. - rough * .75); vec3 G = F * (1. - rough * .25) + (max(vec3(1. - rough), F) - F) * e;
  vec3 R = reflect(-v, n);
  c += (mirror(R, rough * 6.) * (1. + metal * .5) + around(n) * metal * .85) * G * mix(air, 1., metal * .35) + S * metal * a * max(nl, 0.) * .35;
  c += uLampC * G * lamp * .55 * pow(max(R.y, 0.), 3.) + uLampC * a * metal * lamp * .5;
#ifdef FIELD
  c = mist(c, vW);
#else
  c = mix(c, around(vec3(0., 0., 1.)) * .7, uHaze);
#endif
  o = vec4(film(c + glow) + speck(gl_FragCoord.xy) / 255., alpha);
}`;

// ---------------------------------------------------------------- clear plastic
export const GLASS_F = `${HEAD}
in vec3 vW, vN, vL, vA, vP; flat in int vC; uniform float uFade, uFull, uDew; uniform sampler2D uRelief; out vec4 o;
${SUN}${SKY}${FILM}
void main(){
  vec3 v = normalize(uEye - vW), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
  float f = .045 + .75 * pow(1. - max(dot(n, v), 0.), 3.2);
  float air = mix(vL.x, vL.y, uFull);
  vec3 c = mirror(reflect(-v, n), .8) * f * 1.25 * max(air, .35) + uLampC * vL.z * f * .8;
  float sun = pane(vW); if (sun > .003) { sun *= shade(vW + n * .002, .0011); vec3 h = normalize(v + uSun); c += uSunC * sun * (pow(max(dot(n, h), 0.), 420.) * 26. + f * .10); }
  // breath of a seedling on the inside
  float d = smoothstep(.50, .72, texture(uRelief, vec2(atan(vP.x, vP.z) * 1.4, vP.y * 26.)).b * .5 + texture(uRelief, vec2(atan(vP.x, vP.z) * 4.1, vP.y * 71.)).b * .5) * uDew;
  float a = clamp(f * .62 + .030 + d * .30, 0., 1.);
  vec3 t = film(c / max(a, .05) + around(n) * (.10 + .75 * d));
  o = vec4(t * a, a) * uFade;
}`;

// ---------------------------------------------------------------- the field: soil under the open sky
export const SOIL_F = `${HEAD}
#define FIELD
uniform sampler2D uTop, uRelief; uniform vec4 uBeam; uniform float uCut, uOn;
in vec3 vW, vN, vL, vA, vP; flat in int vC; out vec4 o;
${SUN}${SKY}${FILM}${AIR}
void main(){
  vec2 uv = vP.xz * 2.5; float l = length(uEye - vW);
  vec3 a = pow(texture(uTop, uv).rgb, vec3(2.2)), m = texture(uRelief, uv).rgb, w = texture(uRelief, uv * .25 + .37).rgb;
  vec2 s = (m.rg - .502) * 3.4 + (w.rg - .502) * 1.1; float ao = m.b * mix(1., w.b, .5);
  // behind the blade the soil is fresh: moist, darker, rougher; the belts leave their print
  float lane = smoothstep(.118, .090, abs(vW.z)), fresh = lane * smoothstep(.02, -.03, vW.x - uCut);
  float belt = smoothstep(.022, .014, abs(abs(vW.z) - .075)) * smoothstep(-.055, -.075, vW.x) * (1. - fresh);
  s = s * (1. + fresh * .7) * (1. - belt * .75) + vec2(belt * cos(vP.x * 591.) * .55, 0.);
  a *= mix(vec3(1.), vec3(.50, .47, .45), fresh) * (1. - belt * .16) * (.80 + .40 * w.b);
  vec3 n = normalize(normalize(vN) + vec3(-s.x, 0., -s.y) * exp(-l * .10));
  float sun = max(dot(n, uSun), 0.); if (sun > 0.) sun *= shade(vW + vec3(0., .0012, 0.), .0016);
  float air = vL.x * ao;
  vec3 c = a * (around(n) * air + uSunC * sun);
  // the pool of its lamps ahead of the machine
  vec2 b = (vW.xz - uBeam.xy) / uBeam.zw; vec3 to = normalize(vec3(.15, .10, 0.) - vW);
  c += a * vec3(1., .84, .62) * uOn * exp(-dot(b, b)) * (.25 + 1.5 * max(dot(n, to), 0.)) * 1.3;
  o = vec4(film(mist(c, vW)) + speck(gl_FragCoord.xy) / 255., 1.);
}`;
export const HEAVEN_V = `#version 300 es
uniform vec3 uRay[3]; out highp vec3 vD;
void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vD = uRay[0] * p.x + uRay[1] * p.y + uRay[2]; gl_Position = vec4(p, 1., 1.); }`;
export const HEAVEN_F = `${HEAD}
in vec3 vD; out vec4 o;
${FILM}${AIR}
void main(){ o = vec4(film(heaven(normalize(vD))) + speck(gl_FragCoord.xy) / 200., 1.); }`;

// ---------------------------------------------------------------- the sun's view, for shadows
export const DEPTH_V = `${HEAD}${SHAPE}
void main(){ gl_Position = uSM * uM * vec4(place(), 1.); }`;
export const DEPTH_F = `#version 300 es
precision mediump float; flat in highp int vC;
#ifdef PLANT
uniform sampler2D uLeaf; in highp vec2 vUV;
void main(){ if (vC == 1 && texture(uLeaf, vUV).a < .5) discard; }
#else
void main(){}
#endif`;
