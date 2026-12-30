// One lighting shader for everything: baked light + flashlight + muzzle flash + shiny reflections + the helmet camera look
import * as T from 'three';
export const G={uSpot:{value:new T.Vector3},uSpotD:{value:new T.Vector3(0,0,-1)},uSpotI:{value:1},uFl:{value:new T.Vector3},uFlC:{value:new T.Color(0,0,0)},uFl2:{value:new T.Vector3},uFl2C:{value:new T.Color(0,0,0)},
 uA:{value:new T.Color(.42,.55,.85)},uB:{value:new T.Color(1,.72,.42)},uC:{value:new T.Color(1,.10,.05)},uCube:{value:null},uFog:{value:new T.Color(.012,.016,.022)},uT:{value:0},uFx:{value:1},uExp:{value:1},uHurt:{value:0},uDot:{value:new T.Vector3},uDotI:{value:0},uSat:{value:.8},uPol:{value:0}};
const COMMON=`precision highp float;
uniform vec3 uSpot,uSpotD,uFl,uFlC,uFl2,uFl2C,uA,uB,uC,uFog,uDot;uniform float uPol,uSpotI,uT,uFx,uExp,uHurt,uDotI,uSat;uniform samplerCube uCube;
varying vec3 vW;varying vec3 vN;varying vec3 vV;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
// the helmet camera: tone, washed colour, sensor noise and dark lens corners
vec3 cam(vec3 c){if(uFx<-.5)return min(c,vec3(30.));c*=uExp;
 if(uPol>.5){ // police body cam: brighter, blown highlights, lifted shadows, blocky video
  c=1.-exp(-c*1.55);c=pow(c,vec3(.4545));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.92-.18*uFx);c=mix(c*vec3(.95,1.02,1.06)+vec3(.018,.026,.034),c*vec3(1.05,1.01,.93),smoothstep(.15,.75,l));c=mix(c,smoothstep(-.04,1.,c),.45*uFx);
  float r=length(vV.xy)/max(-vV.z,.001);c*=mix(1.,mix(.40,1.,smoothstep(2.7,1.35,r)),uFx);c=mix(c,c*vec3(1.1,.5,.45)+vec3(.05,0.,0.)*smoothstep(.6,1.6,r),uHurt*smoothstep(.2,1.3,r));
  float g=h12(floor(gl_FragCoord.xy*.5)+floor(uT*24.)*vec2(17.,59.))-.5,b=h12(floor(gl_FragCoord.xy/8.)+floor(uT*8.)*vec2(7.,31.))-.5;return c+(g*.040+b*.014)*uFx*(1.-.7*l);}
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=pow(c,vec3(.4545));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=mix(c,c*vec3(.94,1.02,1.0)+vec3(.006,.012,.014),uFx);
 float r=length(vV.xy)/max(-vV.z,.001);float v=smoothstep(2.5,1.15,r);c*=mix(1.,mix(.38,1.,v),uFx);c=mix(c,c*vec3(1.1,.45,.4)+vec3(.05,0.,0.)*(1.-v),uHurt*(1.-v*.75));
 float g=h12(gl_FragCoord.xy+fract(uT*7.13)*vec2(311.,173.))-.5;c+=g*.055*uFx*(1.-.6*l);return c;}
float ggx(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d+1e-5);}
void lit(vec3 n,vec3 v,vec3 l,vec3 li,vec3 alb,vec3 f0,float ro,inout vec3 o){float nl=max(dot(n,l),0.);if(nl<=0.)return;vec3 h=normalize(l+v);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),nv=max(dot(n,v),.05);float a=ro*ro;vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float k=(ro+1.);k=k*k/8.;float vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));o+=li*nl*(alb*(1.-F)*.3183+F*min(ggx(nh,max(a,.02))*vis,12.));}
vec3 shade(vec3 n,vec3 alb,float ro,float me,vec3 irr,float ao,float occ){vec3 v=normalize(cameraPosition-vW);vec3 f0=mix(vec3(.04),alb,me),al=alb*(1.-me);vec3 o=al*irr*ao;
 vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.);vec3 F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
 #ifdef BOXR
 vec3 a1=(vec3(21.8,8.6,13.8)-vW)/r,a2=(vec3(-21.8,0.,-13.8)-vW)/r,mx=max(a1,a2);float t=min(min(mx.x,mx.y),mx.z);r=vW+r*t-vec3(0.,2.6,0.);
 #endif
 vec3 rf=textureLod(uCube,vec3(r.x,r.y,r.z),ro*6.5).rgb;o+=rf*F*ao*occ*(1.-ro*.35);
 vec3 L=uSpot-vW;float d=length(L);L/=d;float cs=dot(-L,uSpotD);float sp=smoothstep(.52,.95,cs)*.60+smoothstep(.945,.992,cs)*.70;sp*=uSpotI/(1.+d*d*.055)*(.07+.93*smoothstep(.25,2.2,d));if(sp>.002)lit(n,v,L,vec3(1.,.97,.90)*sp*12.,al,f0,ro,o);
 if(uFlC.r>.001){L=uFl-vW;d=length(L);L/=d;lit(n,v,L,uFlC/(1.+d*d*.55),al,f0,max(ro,.25),o);}
 if(uFl2C.r>.001){L=uFl2-vW;d=length(L);L/=d;lit(n,v,L,uFl2C/(1.+d*d*.45),al,f0,max(ro,.25),o);}
 d=distance(vW,uDot);o+=uDotI*vec3(1.,.03,.02)*(smoothstep(.012,.003,d)*5.+.10*exp(-d*22.));return o;}
vec3 fogit(vec3 c){float d=distance(vW,cameraPosition);float f=1.-exp(-d*.030);return mix(c,uFog*(1.+1.2*uA.b),f*.7);}
`;
const VH=`attribute vec4 co;attribute vec4 ma;varying vec3 vW;varying vec3 vN;varying vec3 vV;varying vec4 vC;varying vec4 vM;varying vec3 vO;`;
// --- movable things: colour and roughness are painted on, light comes from where they are
export function dyn(o={}){const inst=o.inst;const u={...G,uL0:{value:new T.Vector3(.2,.2,.2)},uL1:{value:new T.Vector3},uTint:{value:new T.Color(1,1,1)},uMul:{value:new T.Color(1,1,1)},uGrit:{value:o.grit??1},uGlow:{value:new T.Color(1,.13,.03)},uGk:{value:1}};
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:VH+(o.bk?'attribute vec3 bk;varying vec3 vBk;':'')+(inst?'attribute vec3 iL0;attribute vec3 iL1;attribute vec4 iT;attribute float iB;varying float vB;varying vec3 vL0;varying vec3 vL1;varying vec4 vT;':'')+`void main(){mat4 M=modelMatrix;${inst?'M=modelMatrix*instanceMatrix;vL0=iL0;vL1=iL1;vT=iT;vB=iB;':''}${o.bk?'vBk=bk;':''}vec4 w=M*vec4(position,1.);vW=w.xyz;vN=mat3(M)*normal;vC=vec4(co.rgb*co.rgb,co.a);vM=ma;vO=position;vec4 e=viewMatrix*w;vV=e.xyz;gl_Position=projectionMatrix*e;}`,
 fragmentShader:COMMON+`uniform vec3 uL0,uL1,uTint,uGlow,uMul;uniform float uGrit,uGk;varying vec4 vC,vM;varying vec3 vO;${o.bk?'varying vec3 vBk;':''}${inst?'varying float vB;varying vec3 vL0;varying vec3 vL1;varying vec4 vT;':''}void main(){${inst||o.bk?'':'if(uPol>.5&&length(vV)<mix(.10,.125,h12(floor(gl_FragCoord.xy))))discard;'}vec3 n=normalize(vN);${o.two?'if(!gl_FrontFacing)n=-n;':''}${o.bk?'vec3 qb=vBk*vBk*4.;qb=(qb.r*uA+qb.g*uB+qb.b*uC)/3.1416;':''}vec3 L0=${o.bk?'qb':inst?'vL0':'uL0'},L1=${o.bk?'vec3(0.)':inst?'vL1':'uL1'},ti=${inst?'vT.rgb':'uTint'};float gk=${inst?'vT.a':'uGk'};vec3 a=vC.rgb*mix(vec3(1.),ti,vM.a)*(1.-vM.b*.97)*uMul;float ro=vM.r,me=vM.g;
 float d=length(vV);float nr=smoothstep(2.6,.5,d)*uGrit;if(nr>.01){float g=n3(vO*${(o.s1??900).toFixed(1)}),g2=n3(vO*${(o.s2??85).toFixed(1)});ro=clamp(ro+(g-.5)*.16*nr+(g2-.5)*.22*nr,.12,1.);a*=1.+(g-.5)*.22*nr+(g2-.5)*.28*nr;}
 if(vM.a>.02&&vM.b<.5){float q=n3(vO*21.+5.)*.62+n3(vO*88.)*.38;float cp=smoothstep(.665,.69,q)*vM.a,ed=smoothstep(.64,.665,q)*(1.-cp)*vM.a;a=mix(a*(1.-.35*ed),vec3(.055,.054,.055),cp);me=mix(me,.8,cp);ro=mix(ro,.42,cp);a*=1.-.35*smoothstep(.5,.8,n3(vO*vec3(34.,9.,34.)))*vM.a;}
 ${inst?'if(vB>.01){float q=n3(vO*17.+3.)*.58+n3(vO*vec3(60.,24.,60.))*.27+n3(vO*150.)*.15;float s=smoothstep(.0,.05,q-(.80-vB*.42));a=mix(a,mix(vec3(.15,.005,.004),vec3(.06,.002,.002),smoothstep(.02,.2,q-(.80-vB*.42))),s*.96);ro=mix(ro,.20,s);me=mix(me,0.,s);}':''}
 vec3 irr=max(L0*(1.+dot(L1,n)),vec3(0.));vec3 c=shade(n,a,ro,me,irr*3.1416,vC.a,min(1.,dot(L0,vec3(1.))*1.6+.06));c+=vM.b*vM.b*mix(vC.rgb*3.,uGlow*1.5*gk,vM.a);gl_FragColor=vec4(cam(fogit(c)),1.);}`,side:o.two||o.ds?T.DoubleSide:T.FrontSide});return m}
// --- the building: pictures for detail, and a baked light map with three switchable groups of lights
export function wall(t){const u={...G,tA:{value:t.a},tN:{value:t.n},tL:{value:t.lm},uK:{value:t.k||1},uRo:{value:new T.Vector2(t.ro?.[0]??.9,t.ro?.[1]??.6)},uMe:{value:t.me||0},uWet:{value:t.wet||0}};
 return new T.ShaderMaterial({uniforms:u,defines:{...(t.box?{BOXR:1}:{}),...(t.vb?{VB:1}:{})},vertexShader:`attribute vec2 uv2;attribute vec3 bk;attribute vec4 tg;attribute vec4 hh;varying vec2 vU,vU2;varying vec3 vW,vN,vV,vT,vBk,vH;void main(){vU=uv;vU2=uv2;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vT=tg.xyz;vH=hh.rgb*hh.rgb*2.;vBk=bk;vec4 e=viewMatrix*vec4(vW,1.);vV=e.xyz;gl_Position=projectionMatrix*e;}`,
 fragmentShader:COMMON+`uniform sampler2D tA,tN,tL;uniform float uK,uMe,uWet;uniform vec2 uRo;varying vec2 vU,vU2;varying vec3 vT,vBk,vH;void main(){vec3 n0=normalize(vN);vec3 t=normalize(vT-n0*dot(vT,n0)),b=cross(n0,t);vec4 A=texture2D(tA,vU);vec3 nt=texture2D(tN,vU).xyz;float h=nt.z;nt.xy=nt.xy*2.-1.;nt.y*=-1.;vec3 a=A.rgb*A.rgb*vH;float ro=mix(uRo.x,uRo.y,h);
 float big=n3(vW*.55)*.6+n3(vW*1.7+9.)*.4;a*=.72+.56*big;
 float wet=0.;if(uWet>0.){float p=n3(vec3(vW.xz*.42,3.))*.62+n3(vec3(vW.xz*1.35,7.))*.38;wet=smoothstep(.50,.66,p-(h-.5)*.22)*uWet*step(.9,n0.y);a*=1.-.55*wet;ro=mix(ro,.045,wet);nt.xy*=1.-wet*.96;}
 vec3 n=normalize(n0+(t*nt.x+b*nt.y)*uK);
 #ifdef VB
 vec3 q=vBk;
 #else
 vec3 q=texture2D(tL,vU2).rgb;
 #endif
 q=q*q*4.;vec3 irr=q.r*uA+q.g*uB+q.b*uC;float lu=dot(irr,vec3(.4));
 vec3 c=shade(n,a,ro,uMe,irr,1.,mix(min(1.,lu*1.3+.05),min(1.,lu*.8+.45),wet));gl_FragColor=vec4(cam(fogit(c)),1.);}`})}
// --- glowing things. kind g: which light group turns it on
export function glow(){return new T.ShaderMaterial({uniforms:{...G},vertexShader:`attribute vec4 gl;varying vec4 vG;varying vec3 vW,vN,vV;void main(){vG=gl;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vec4 e=viewMatrix*w;vV=e.xyz;gl_Position=projectionMatrix*e;}`,fragmentShader:COMMON+`varying vec4 vG;void main(){vec3 k=vG.a<.5?uA:vG.a<1.5?uB:uC;gl_FragColor=vec4(cam(fogit(vG.rgb*(.03+k))),1.);}`})}
export function basic(fs,o={}){return new T.ShaderMaterial({uniforms:{...G,...(o.u||{})},transparent:true,depthWrite:false,blending:o.add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,vertexShader:o.vs||`varying vec2 vU;varying vec3 vW,vN,vV;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;vec4 e=viewMatrix*w;vV=e.xyz;gl_Position=projectionMatrix*e;}`,fragmentShader:COMMON+(o.vary||'varying vec2 vU;')+(o.head||'')+fs,...(o.m||{})})}
// --- load packed models
export async function models(f,prog){const[j,b]=await Promise.all([fetch(f+'.json').then(r=>{if(!r.ok)throw Error(f);return r.json()}),fetch(f+'.bin').then(r=>{if(!r.ok)throw Error(f);return r.arrayBuffer()})]);const O={};for(const k in j.meshes){const m=j.meshes[k],g=new T.BufferGeometry,q=new Int16Array(b,m.p,m.n*4),p=new Float32Array(m.n*3);for(let i=0;i<m.n;i++)for(let a=0;a<3;a++)p[i*3+a]=q[i*4+a]/32767*m.s+m.c[a];g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,m.nr,m.n*4),4,true));g.setAttribute('co',new T.BufferAttribute(new Uint8Array(b,m.co,m.n*4),4,true));g.setAttribute('ma',new T.BufferAttribute(new Uint8Array(b,m.ma,m.n*4),4,true));g.setIndex(new T.BufferAttribute(m.u32?new Uint32Array(b,m.i,m.t):new Uint16Array(b,m.i,m.t),1));O[k]=g}O.meta=j;return O}
