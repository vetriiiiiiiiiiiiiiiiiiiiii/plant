export const noiseGLSL = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy));
  vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0;
  vec3 h=abs(x)-0.5;
  vec3 ox=floor(x+0.5);
  vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p){
  float v=0.0; float a=0.5;
  mat2 r=mat2(0.8,-0.6,0.6,0.8);
  for(int i=0;i<4;i++){ v+=a*(snoise(p)*0.5+0.5); p=r*p*2.03+11.7; a*=0.5; }
  return v;
}
`;

/** Field shape: circle that morphs into an eight-point star (the "oasis grid"). */
export const fieldGLSL = /* glsl */ `
float fieldRadius(vec2 p, float pattern){
  float a=atan(p.y,p.x);
  float s=pow(0.5+0.5*cos(8.0*a),1.6);
  return mix(26.0, 20.5+12.5*s, pattern);
}
float duneHeight(vec2 p, float field, float pattern){
  vec2 q=p*0.022;
  float n=fbm(q);
  // soft-crested barchan-like ridges: smooth the absolute value so crests stay sculpted, not jagged
  float sn=snoise(q*vec2(0.9,1.4)+vec2(n*1.2,0.0));
  float ridge=1.0-sqrt(sn*sn+0.035);
  float h=n*6.0+ridge*ridge*6.0-5.0;
  h+=snoise(p*vec2(0.22,0.6))*0.06;
  float L=length(p);
  h+=smoothstep(40.0,150.0,L)*10.0;
  // approach valley: the camera travels up a corridor of sand towards the spire
  float valley=(1.0-smoothstep(5.0,22.0,abs(p.x+sin(p.y*0.05)*4.0)))*smoothstep(-6.0,14.0,p.y);
  h=mix(h,h*0.22-1.6,valley);
  float R=fieldRadius(p,pattern);
  float m=(1.0-smoothstep(R-6.0,R,L))*field;
  float plinth=1.0-smoothstep(6.0,9.0,L);
  float fl=max(m,plinth*0.9);
  h=mix(h,-0.02+sin(p.y*5.2359877)*0.035*m,fl);
  return h;
}
`;
