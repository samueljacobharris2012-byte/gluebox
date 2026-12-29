'use strict';
/* Goofcam engine: warps the camera picture, cuts out eyes / mouth / nose and blends them onto other things */
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- face: turn tracker points into something easy to use ---------- */
const USED=[0,2,4,10,13,14,17,33,50,61,105,129,133,145,152,159,168,172,234,263,280,291,334,358,362,374,386,397,454];
function makeFace(p){ // p[i]=[x,y,z] in picture pixels
  const d3=(a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1],p[a][2]-p[b][2]);
  const av=(...a)=>[a.reduce((s,i)=>s+p[i][0],0)/a.length,a.reduce((s,i)=>s+p[i][1],0)/a.length];
  const f={p};
  f.eyeL=av(33,133,159,145);f.eyeR=av(362,263,386,374);
  f.ewL=d3(33,133);f.ewR=d3(362,263);
  const mw=d3(61,291),mt=p[0],mb=p[17];
  f.mouth=[(p[61][0]+p[291][0]+mt[0]+mb[0])/4,(p[61][1]+p[291][1]+mt[1]+mb[1])/4];
  f.mouth=[lerp(f.mouth[0],(mt[0]+mb[0])/2,.8),lerp(f.mouth[1],(mt[1]+mb[1])/2,.8)];
  f.mw=mw;f.mh=d3(0,17);
  f.roll=Math.atan2(p[263][1]-p[33][1],p[263][0]-p[33][0]);
  f.U=(d3(234,454)/2+d3(10,152)/2.5)/2;
  f.C=av(10,152,234,454);
  f.c=Math.cos(f.roll);f.s=Math.sin(f.roll);
  f.loc=q=>{const x=(q[0]-f.C[0])/f.U,y=(q[1]-f.C[1])/f.U;return[x*f.c+y*f.s,-x*f.s+y*f.c]};
  f.at=(x,y)=>[f.C[0]+(x*f.c-y*f.s)*f.U,f.C[1]+(x*f.s+y*f.c)*f.U];
  const n=f.loc(p[4]);f.yaw=clamp(n[0]/.62,-1,1);f.pit=clamp((n[1]-.2)/.62,-1,1);
  f.nose=[lerp(p[4][0],p[168][0],.22),lerp(p[4][1],p[168][1],.22)];
  f.open=clamp((d3(13,14)/f.U-.04)/.5,0,1.3);
  f.blink=[d3(159,145)/f.ewL,d3(386,374)/f.ewR].map(v=>clamp(1-(v-.1)/.16,0,1));
  return f;
}
/* a drawn stand-in face, used for the little preview circles and the start screen */
function drawDemo(g,W,H,t,k=.23,cx=.5,cy=.5){
  const U=Math.min(W,H*1.0)*k,roll=Math.sin(t*.9)*.1,X=W*cx+Math.sin(t*.7)*U*.12,Y=H*cy+Math.cos(t*.8)*U*.06;
  const op=clamp(.35+.55*Math.sin(t*2.1),.08,1),bl=(t%3.1)<.14?1:0,look=Math.sin(t*.6)*.05;
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#7fc4cf');bg.addColorStop(1,'#d8ead2');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.save();g.translate(X,Y);g.rotate(roll);g.scale(U,U);
  const E=(x,y,rx,ry,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,r,0,TAU);g.fill()};
  // body
  g.fillStyle='#e8663d';g.beginPath();g.moveTo(-2.3,4.6);g.quadraticCurveTo(-2.2,1.9,-.6,1.75);g.lineTo(.6,1.75);g.quadraticCurveTo(2.2,1.9,2.3,4.6);g.fill();
  g.fillStyle='#d79a72';g.fillRect(-.46,.8,.92,1.1);
  E(-1.02,.02,.2,.3,'#dfa27a');E(1.02,.02,.2,.3,'#dfa27a');
  E(0,-.45,1.14,1.12,'#5a3a26');
  const sk=g.createRadialGradient(-.25,-.4,.1,0,0,1.5);sk.addColorStop(0,'#f8cda6');sk.addColorStop(.7,'#ecb48a');sk.addColorStop(1,'#d99a70');
  g.fillStyle=sk;g.beginPath();g.moveTo(0,-1.22);g.bezierCurveTo(.75,-1.22,1.02,-.7,1,0);g.bezierCurveTo(.97,.75,.5,1.3,0,1.3);g.bezierCurveTo(-.5,1.3,-.97,.75,-1,0);g.bezierCurveTo(-1.02,-.7,-.75,-1.22,0,-1.22);g.fill();
  g.fillStyle='#5a3a26';g.beginPath();g.moveTo(-1.03,-.35);g.bezierCurveTo(-1.1,-1.5,1.1,-1.5,1.03,-.35);g.bezierCurveTo(.8,-.95,.3,-.75,-.1,-.98);g.bezierCurveTo(-.4,-.8,-.85,-.85,-1.03,-.35);g.fill();
  E(-.58,.38,.22,.15,'rgba(232,110,90,.3)');E(.58,.38,.22,.15,'rgba(232,110,90,.3)');
  for(const s of[-1,1]){const x=.44*s;
    g.strokeStyle='#4b2f1e';g.lineWidth=.085;g.lineCap='round';g.beginPath();g.moveTo(x-.24,-.55+(s>0?-.03:.04));g.quadraticCurveTo(x,-.68,x+.24,-.55+(s>0?.04:-.03));g.stroke();
    if(bl){g.strokeStyle='#7d4c33';g.lineWidth=.05;g.beginPath();g.moveTo(x-.21,-.25);g.quadraticCurveTo(x,-.19,x+.21,-.25);g.stroke()}
    else{g.save();g.beginPath();g.ellipse(x,-.26,.22,.135,0,0,TAU);g.fillStyle='#fff';g.fill();g.clip();E(x+look,-.26,.1,.1,'#3f7f5a');E(x+look,-.26,.052,.052,'#111');E(x+look-.035,-.3,.028,.028,'#fff');g.restore();
      g.strokeStyle='#5b3524';g.lineWidth=.042;g.beginPath();g.ellipse(x,-.26,.22,.135,0,Math.PI*1.02,TAU*.99);g.stroke()}}
  g.strokeStyle='rgba(160,90,60,.75)';g.lineWidth=.045;g.beginPath();g.moveTo(-.15,.22);g.quadraticCurveTo(-.19,.31,-.07,.33);g.quadraticCurveTo(0,.37,.07,.33);g.quadraticCurveTo(.19,.31,.15,.22);g.stroke();
  E(-.03,.2,.06,.05,'rgba(255,235,215,.6)');
  const my=.7,oh=.22*op;
  g.fillStyle='#c9574f';g.beginPath();g.moveTo(-.38,my-.02);g.bezierCurveTo(-.15,my-.13-oh*.5,.15,my-.13-oh*.5,.38,my-.02);g.bezierCurveTo(.25,my+.14+oh*1.5,-.25,my+.14+oh*1.5,-.38,my-.02);g.fill();
  g.save();g.beginPath();g.moveTo(-.31,my-.01);g.bezierCurveTo(-.12,my-.045-oh*.42,.12,my-.045-oh*.42,.31,my-.01);g.bezierCurveTo(.18,my+.03+oh*1.35,-.18,my+.03+oh*1.35,-.31,my-.01);g.fillStyle='#4a1218';g.fill();g.clip();
  g.fillStyle='#fff';g.fillRect(-.28,my-.3,.56,.3+.02-oh*.12+.03);E(0,my+oh*1.15+.05,.17,.1,'#e8767a');g.restore();
  g.restore();
  const c=Math.cos(roll),s=Math.sin(roll),P=(x,y,z=0)=>[X+(x*c-y*s)*U,Y+(x*s+y*c)*U,z*U];
  const eh=bl?.01:.13,m={0:[0,my-.09-oh*.4],17:[0,my+.1+oh*1.15],13:[0,my-.02-oh*.35],14:[0,my+.02+oh*1.0],61:[-.38,my],291:[.38,my],2:[0,.34],4:[0,.2],168:[0,-.26],10:[0,-1.22],152:[0,1.3],234:[-1,0],454:[1,0],50:[-.58,.36],280:[.58,.36],105:[-.46,-.6],334:[.46,-.6],129:[-.19,.26],358:[.19,.26],172:[-.76,.75],397:[.76,.75],33:[-.66,-.26],133:[-.22,-.26],159:[-.44,-.26-eh],145:[-.44,-.26+eh],362:[.22,-.26],263:[.66,-.26],386:[.44,-.26-eh],374:[.44,-.26+eh]};
  const p=[];for(const i in m)p[i]=P(m[i][0],m[i][1]);return p;
}

/* ---------- pictures ---------- */
const IMG={},IMGP={};
function pic(n){return IMGP[n]||(IMGP[n]=new Promise((ok,no)=>{const i=new Image;i.onload=()=>{IMG[n]=i;ok(i)};i.onerror=()=>{delete IMGP[n];no(new Error(n))};i.src='img/'+n+'.webp'}))}

/* ---------- WebGL ---------- */
const VS=`#version 300 es
in vec2 q;uniform vec2 R;uniform float F;uniform vec2 O;uniform vec4 M;out vec2 v;
void main(){v=q;vec2 p=O+mat2(M.xy,M.zw)*q;vec2 c=p/R*2.-1.;gl_Position=vec4(c.x,c.y*F,0,1);}`;
const HEAD=`#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;uniform vec2 R;uniform sampler2D A;`;
const NOP=26;
const FS_WARP=HEAD+`
uniform vec4 a[${NOP}];uniform vec4 b[${NOP}];uniform vec4 c[${NOP}];uniform int n;
void main(){vec2 p=(v*.5+.5)*R;
 for(int i=0;i<${NOP};i++){if(i>=n)break;vec2 d=p-a[i].xy;vec2 cs=c[i].zw;vec2 l=vec2(d.x*cs.x+d.y*cs.y,-d.x*cs.y+d.y*cs.x)/a[i].zw;float q=dot(l,l);
  if(q<1.){float w=1.-q;w*=w;float w4=1.-q*q;w4*=w4;l*=1.-max(b[i].xy,0.)*w4-min(b[i].xy,0.)*w;float t=b[i].z*w,ct=cos(t),st=sin(t);l=vec2(l.x*ct-l.y*st,l.x*st+l.y*ct);l-=c[i].xy*w;l*=a[i].zw;p=a[i].xy+vec2(l.x*cs.x-l.y*cs.y,l.x*cs.y+l.y*cs.x);}}
 vec2 u=p/R;u=1.-abs(1.-mod(u,2.));o=vec4(texture(A,u).rgb,1);}`;
const FS_OBJ=HEAD+`uniform float al;uniform float lb;void main(){o=lb>0.?textureLod(A,v*.5+.5,lb)*vec4(vec3(al),1):texture(A,v*.5+.5)*al;}`;
/* patch: takes a piece of the face and matches its edge colors to whatever it lands on */
const FS_PATCH=HEAD+`
uniform sampler2D B;uniform vec2 sc;uniform vec4 sm;uniform vec4 bi;uniform vec2 bo;uniform vec4 k;uniform vec2 lod;uniform vec2 O;uniform vec4 M;uniform float feather;
vec4 bg(vec2 q,float l){vec2 p=O+mat2(M.xy,M.zw)*q-bo;vec2 u=mat2(bi.xy,bi.zw)*p*.5+.5;return textureLod(B,u,l);}
vec3 fr(vec2 q){return textureLod(A,(sc+mat2(sm.xy,sm.zw)*q)/R,lod.x).rgb;}
void main(){vec2 e=abs(v);float r=pow(pow(e.x,2.3)+pow(e.y,2.3),1./2.3);float al=1.-smoothstep(feather,.99,r);if(al<=0.)discard;
 vec3 c=texture(A,(sc+mat2(sm.xy,sm.zw)*v)/R).rgb;
 vec3 S=vec3(0),D=vec3(0);float ws=0.;
 for(int i=0;i<8;i++){float t=float(i)*.785398;vec2 q=vec2(cos(t),sin(t))*.94;vec2 d=v-q;float w=1./(dot(d,d)+.02);
  vec4 g=bg(q,lod.y);float ga=smoothstep(.25,.7,g.a);S+=fr(q)*w*(ga+.001);D+=g.rgb/max(g.a,.05)*w*(ga+.001);ws+=w*(ga+.001);}
 S/=ws;D/=ws;
 vec3 ratio=clamp((D+.02)/(S+.02),.06,3.4);
 vec3 nc=c/(c.r+c.g+c.b+.02),ns=S/(S.r+S.g+S.b+.02);vec3 dc=nc-ns;float lum=dot(c,vec3(.33)),ls=dot(S,vec3(.33));
 float same=exp(-dot(dc,dc)*k.x)*smoothstep(ls*.3,ls*.65,lum)*(1.-.8*smoothstep(ls*1.12,ls*1.5,lum)*smoothstep(.03,.07,dc.b));
 float w=max(smoothstep(.64,.95,r),same*k.y);w=max(w,k.z);if(k.z<0.)w=0.;
 vec3 t=c*mix(vec3(1),ratio,w);
 float a0=bg(v,0.).a;
 al*=mix(1.,a0,k.w);o=vec4(clamp(t,0.,1.)*al,al);}`;
const FXH=HEAD+`uniform sampler2D B;uniform float t;uniform vec4 f;uniform float sc;uniform float pg;
#define T(u) texture(A,clamp(u,.001,.999)).rgb
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),q.x),q.y);}
vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0,.33,.67)));}
vec2 sob(vec2 u,float s){vec2 e=s/R;float a=lum(T(u+vec2(-e.x,-e.y))),b=lum(T(u+vec2(0,-e.y))),c=lum(T(u+vec2(e.x,-e.y))),d=lum(T(u+vec2(-e.x,0))),g=lum(T(u+vec2(e.x,0))),h=lum(T(u+vec2(-e.x,e.y))),i=lum(T(u+vec2(0,e.y))),j=lum(T(u+e));return vec2(c+2.*g+j-a-2.*d-h,h+2.*i+j-a-2.*b-c);}
void main(){vec2 u=v*.5+.5,p=u*R;vec3 c;`;
const FX={
  none:`c=T(u);`,
  thermal:`float l=lum(T(u))*.6+lum(textureLod(A,u,3.).rgb)*.4;l=clamp(l*1.15-.05,0.,1.);c=l<.25?mix(vec3(.02,0,.2),vec3(.25,0,.6),l*4.):l<.5?mix(vec3(.25,0,.6),vec3(.9,.1,.35),l*4.-1.):l<.75?mix(vec3(.9,.1,.35),vec3(1,.65,.05),l*4.-2.):mix(vec3(1,.65,.05),vec3(1,1,.85),l*4.-3.);`,
  night:`float l=pow(lum(T(u)),.65)*1.5+(h1(p+fract(t)*91.)-.5)*.22;l*=.86+.14*sin(p.y/sc*2.4);c=vec3(.12,1,.3)*l+vec3(.3,.4,.3)*pow(max(l,0.),4.);float r=length((u-.5)*vec2(1,R.y/R.x));c*=smoothstep(.62*max(1.,R.y/R.x)*1.05,.35,r*.85);`,
  vhs:`float y=u.y;float j=(ns(vec2(y*40.,t*9.))-.5)*.007+smoothstep(.0,.02,.03-abs(fract(t*.13)*1.3-.15-y))*(h1(vec2(floor(p.y),t))-.5)*.12;vec2 w=vec2(u.x+j,y);float o2=.006;c=vec3(T(w+vec2(o2,0)).r,T(w).g,T(w-vec2(o2*1.3,0)).b);c=mix(vec3(lum(c)),c,1.25);c+=(h1(p+t)-.5)*.13;c*=.9+.1*sin(p.y/sc*3.1);c=c*.92+vec3(.05,.02,.07);`,
  comic:`vec2 s=sob(u,1.3*sc);float e=smoothstep(.35,.75,length(s));vec3 q=textureLod(A,u,1.).rgb;float l=lum(q);float lq=floor(pow(l,.8)*4.+.5)/4.;vec3 k=q*(lq/max(l,.03));k=clamp(mix(vec3(lum(k)),k,1.75),0.,1.);float a=.6;vec2 g=mat2(cos(a),-sin(a),sin(a),cos(a))*p/(7.*sc);float d=length(fract(g)-.5);float dt=smoothstep(.06,-.06,d-(1.-l)*.62);c=mix(k*1.1+.06,k*.55,dt*.6);c=mix(c,vec3(.04,.02,.08),e);`,
  sketch:`vec2 s=sob(u,1.2*sc);float e=length(s);float l=lum(T(u));float n=ns(p/sc*.7);float h=smoothstep(.1,.0,abs(fract((p.x+p.y)/(7.*sc)+n*.12)-.5)-.18)*smoothstep(.5,.2,l)+smoothstep(.1,.0,abs(fract((p.x-p.y)/(7.*sc)+n*.12)-.5)-.18)*smoothstep(.3,.1,l);float k=1.-clamp(smoothstep(.12,.7,e)*1.1+h*.45,0.,1.);c=mix(vec3(.16,.17,.24),vec3(.98,.96,.91)*(.96+.04*n),k);`,
  pixel:`float s=13.*sc;vec2 q=(floor(p/s)+.5)*s/R;c=textureLod(A,q,2.).rgb;{float l=lum(c);c=clamp(mix(vec3(l),c,1.3)*(floor(l*9.+.5)/9.)/max(l,.03),0.,1.);}vec2 g=fract(p/s);c*=.93+.1*step(.1,g.x)*step(.1,g.y);`,
  glitch:`float k=floor(t*9.);float on=step(.45,h1(vec2(k,3.)));float b=floor(u.y*(8.+h1(vec2(k,1.))*22.));float s=(h1(vec2(b,k))-.5)*step(.68,h1(vec2(b,k+7.)))*.34*on;float r=.006+.02*on*h1(vec2(k,9.));c=vec3(T(vec2(u.x+s+r,u.y)).r,T(vec2(u.x+s,u.y)).g,T(vec2(u.x+s-r,u.y)).b);if(on*h1(floor(p/(38.*sc))+k)>.965)c=c.gbr*1.3;`,
  neon:`vec2 s=sob(u,1.5*sc);float e=smoothstep(.1,.8,length(s));vec3 g=hue(u.y*.8+u.x*.3-t*.18);c=T(u)*.12+g*e*1.7+pow(e,3.)*.6;`,
  oldfilm:`vec2 w=u+vec2(ns(vec2(t*7.,1.))-.5,ns(vec2(t*9.,4.))-.5)*.006;float l=lum(T(w));l=smoothstep(.04,.95,l);l*=.9+.13*ns(vec2(t*13.,2.));l+=(h1(p+t)-.5)*.13;float x=h1(vec2(floor(t*7.),2.));l+=smoothstep(.0016,.0,abs(u.x-x))*.35;vec2 sp=vec2(h1(vec2(floor(t*11.),5.)),h1(vec2(floor(t*11.),8.)));l-=smoothstep(.013,.009,length((u-sp)*vec2(1,R.y/R.x)))*.8;c=vec3(1.05,.93,.74)*l;c*=1.-.75*pow(length(u-.5)*1.25,3.);`,
  mirrorl:`float m=f.x;c=T(vec2(m-abs(u.x-m),u.y));`,
  mirrorr:`float m=f.x;c=T(vec2(m+abs(u.x-m),u.y));`,
  mirrorv:`float m=f.y+f.z*.12;c=T(vec2(u.x,m-abs(u.y-m)));`,
  kaleido:`vec2 q=(u-.5)*vec2(1,R.y/R.x);float r=length(q),a=atan(q.y,q.x)+t*.12;float n=6.2832/6.;a=abs(mod(a,n)-n*.5);vec2 w=vec2(cos(a+1.1),sin(a+1.1))*r*.85;c=T(f.xy+w*vec2(1,R.x/R.y)-vec2(0,.02));`,
  water:`vec2 w=u+vec2(sin(u.y*16.+t*2.1)+sin(u.y*37.-t*3.),cos(u.x*14.+t*1.7))*.007;c=T(w);c=mix(c,vec3(.05,.42,.62)*lum(c)*2.1,.52);float k=pow(.5+.5*sin((u.x+ns(p/(90.*sc)+t*.5)*.22)*46.+t),9.)*pow(.5+.5*sin((u.y+ns(p/(70.*sc)-t*.4)*.2)*42.-t*1.3),2.);c+=k*vec3(.5,.8,.8)*.45*(1.-u.y);c+=vec3(.0,.07,.1);`,
  negative:`c=1.-T(u);c=mix(vec3(lum(c)),c,.35)*vec3(.7,.95,1.15);`,
  popart:`vec2 g=floor(u*2.);vec2 w=fract(u*2.);w=f.xy+(w-.5)*vec2(.86);float l=lum(textureLod(A,clamp(w,.001,.999),1.).rgb);float i=g.x+g.y*2.;vec3 a=i<1.?vec3(.95,.1,.45):i<2.?vec3(.1,.35,.9):i<3.?vec3(.05,.6,.4):vec3(.55,.1,.75);vec3 b=i<1.?vec3(1,.9,.2):i<2.?vec3(1,.55,.1):i<3.?vec3(1,.75,.85):vec3(.5,.95,.9);c=l<.3?a*.28:l<.55?a:l<.78?mix(a,b,.75):mix(b,vec3(1),.45);`,
  wave:`vec2 w=u;w.x+=sin(u.y*13.+t*2.6)*.045;w.y+=sin(u.x*9.+t*1.9)*.022;c=T(w);`,
  tunnel:`vec2 q=(u-f.xy)*vec2(1,R.y/R.x);float m=max(abs(q.x)/.5,abs(q.y)/(.5*R.y/R.x));float z=log(max(m,.0001))/log(.62)-t*.55;float k=fract(z);float s=pow(.62,k)/max(m,.0001);c=T(.5+(u-f.xy)*s*.98);c*=.8+.2*k;`,
  dream:`vec3 b1=textureLod(A,u,4.2).rgb,b2=textureLod(A,u,3.).rgb;c=T(u);vec3 b=max(b1,b2*.8);c=1.-(1.-c)*(1.-b*b*.85);c=mix(c,c*vec3(1.1,.93,1.08),.8);vec2 g=floor(p/(34.*sc));vec2 q=fract(p/(34.*sc))-.5;float r=h1(g);float tw=pow(max(0.,sin(t*2.+r*40.)),6.)*step(.86,r)*smoothstep(.35,.8,lum(b2)+.25);float x=min(abs(q.x),abs(q.y));c+=tw*smoothstep(.05,.0,x)*smoothstep(.5,.0,length(q))*1.1;`,
  led:`float s=10.*sc;vec2 q=(floor(p/s)+.5)*s/R;vec3 k=textureLod(A,q,2.).rgb;float d=length(fract(p/s)-.5);k=mix(vec3(lum(k)),k,1.5);c=k*1.35*smoothstep(.5,.3,d)+k*.06;`,
  rainbow:`vec3 k=T(u);float l=lum(k);c=mix(k,hue(l*1.1-t*.22+u.y*.25),.72)*(.35+l*.95);`,
  ghosts:`vec3 k=T(u);c=k;for(int i=1;i<5;i++){float a=float(i);vec2 o2=vec2(sin(t*.9+a*1.6),cos(t*.7+a*2.1))*.055*a;vec3 g=T(u+o2);c=max(c,g*hue(a*.23+t*.05)*(.62-.09*a));}`,
  fisheye:`vec2 q=(u-f.xy)*vec2(1,R.y/R.x);float r=length(q)/.62;if(r<1.){float z=.35+.65*r*r;c=T(f.xy+q*z*.8*vec2(1,R.x/R.y));c*=1.-.35*pow(r,8.);c+=pow(max(0.,1.-length(q-vec2(-.2,-.25))/.16),2.)*.16;}else c=textureLod(A,u,4.5).rgb*.35;`,
  scan:`float y=pg;vec3 k=T(u);if(u.y<y)c=texture(B,u).rgb;else c=k;c+=smoothstep(.006,.0,abs(u.y-y))*step(pg,.999)*vec3(.3,.9,1.);`,
  trails:`vec3 k=T(u);vec3 b=texture(B,(u-.5)*.985+.5).rgb;b=b.brg*.25+b*.72;c=max(k,b*.94);`,
};
class Engine{
  constructor(W,H){
    this.cv=document.createElement('canvas');const g=this.g=this.cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    if(!g)throw Object.assign(new Error('webgl2'),{name:'NoGL'});
    this.vb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.pw=this.prog(FS_WARP);this.po=this.prog(FS_OBJ);this.pp=this.prog(FS_PATCH);this.fx={};this.tx={};
    this.A=new Float32Array(NOP*4);this.B=new Float32Array(NOP*4);this.K=new Float32Array(NOP*4);
    this.frame=this.tex();this.size(W,H);
    g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  }
  prog(fs){const g=this.g,p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())throw new Error(g.getShaderInfoLog(h));g.attachShader(p,h)}
    g.bindAttribLocation(p,0,'q');g.linkProgram(p);const u={};const n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i).name;u[a.replace('[0]','')]=g.getUniformLocation(p,a)}return{p,u}}
  tex(){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return t}
  fbo(){const g=this.g,t=this.tex();g.texStorage2D(g.TEXTURE_2D,1+Math.floor(Math.log2(Math.max(this.W,this.H))),g.RGBA8,this.W,this.H);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}}
  size(W,H){if(this.W==W&&this.H==H)return;const g=this.g;this.W=this.cv.width=W;this.H=this.cv.height=H;for(const k of['f1','f2','f3'])if(this[k]){g.deleteTexture(this[k].t);g.deleteFramebuffer(this[k].f)}this.f1=this.fbo();this.f2=this.fbo();this.f3=this.fbo()}
  object(n,src){ // texture for a picture, made the first time it is needed
    const c=this.tx[n];if(c&&(!src||c.src===src))return c;src=src||IMG[n];if(!src){pic(n).catch(()=>{});return null}
    const g=this.g,t=c?c.t:this.tex();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.generateMipmap(g.TEXTURE_2D);
    return this.tx[n]={t,w:src.naturalWidth||src.width,h:src.naturalHeight||src.height,src}}
  use(P,fb,O,M){const g=this.g;g.bindFramebuffer(g.FRAMEBUFFER,fb?fb.f:null);g.viewport(0,0,this.W,this.H);g.useProgram(P.p);g.uniform2f(P.u.R,this.W,this.H);g.uniform1f(P.u.F,fb?1:-1);
    O=O||[this.W/2,this.H/2];M=M||[this.W/2,0,0,this.H/2];g.uniform2f(P.u.O,O[0],O[1]);g.uniform4f(P.u.M,M[0],M[1],M[2],M[3])}
  bind(P,n,u,t){const g=this.g;g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t);if(P.u[n])g.uniform1i(P.u[n],u)}
  quad(){this.g.drawArrays(this.g.TRIANGLE_STRIP,0,4)}

  draw(src,faces,F,t,st){
    const g=this.g,W=this.W,H=this.H;g.disable(g.BLEND);
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.frame);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);g.generateMipmap(g.TEXTURE_2D);
    // 1. bend the picture
    const ops=[];const cut=F.cut;
    if(cut&&!cut.scene)for(const f of faces)ops.push([f.C[0]-f.s*-.1*f.U,f.C[1]-.1*f.U,2.5*f.U,2.9*f.U,-1.45,-1.45,0,0,0,f.c,f.s]);
    if(F.warp)for(const f of faces)F.warp(warper(f,ops),f,t,st);
    if(st.grabs&&F.grab)for(const o of st.grabs)ops.push(o);
    const n=Math.min(ops.length,NOP);for(let i=0;i<n;i++){const o=ops[i];this.A.set([o[0],o[1],o[2],o[3]],i*4);this.B.set([o[4],o[5],o[6],0],i*4);this.K.set([o[7],o[8],o[9],o[10]],i*4)}
    const P=this.pw;this.use(P,this.f1);g.uniform4fv(P.u.a,this.A);g.uniform4fv(P.u.b,this.B);g.uniform4fv(P.u.c,this.K);g.uniform1i(P.u.n,n);this.bind(P,'A',0,this.frame);this.quad();
    // 2. put face pieces on things
    g.enable(g.BLEND);
    if(cut)this.cut(cut,faces,t,st);
    if(F.mix)for(const f of faces){const T={o:f.C,u:f.U,c:f.c,s:f.s,r:f.roll};for(const p of F.mix(f,t))this.patch(f,p,T,null)}
    g.disable(g.BLEND);
    // 3. color effects
    if(this.last!=F.fx){this.last=F.fx;for(const x of[this.f2,this.f3]){g.bindFramebuffer(g.FRAMEBUFFER,x.f);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}}
    const k=F.fx||'none',fp=this.fx[k]||(this.fx[k]=this.prog(FXH+FX[k]+'o=vec4(clamp(c,0.,1.),1);}'));
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.f1.t);if(k!='none')g.generateMipmap(g.TEXTURE_2D);
    const keep=k=='scan'||k=='trails';if(keep){const x=this.f2;this.f2=this.f3;this.f3=x}
    const go=fb=>{this.use(fp,fb);this.bind(fp,'A',0,this.f1.t);this.bind(fp,'B',1,this.f3.t);const u=fp.u,f=faces[0];if(u.t)g.uniform1f(u.t,t%1000);if(u.sc)g.uniform1f(u.sc,Math.min(W,H)/720);if(u.pg)g.uniform1f(u.pg,st.scan||0);if(u.f)g.uniform4f(u.f,f?f.C[0]/W:.5,f?f.C[1]/H:.45,f?f.U/H:.15,0);this.quad()};
    if(keep){go(this.f2);const c=this.fx.none||(this.fx.none=this.prog(FXH+FX.none+'o=vec4(c,1);}'));this.use(c,null);this.bind(c,'A',0,this.f2.t);this.quad()}else go(null);
  }
  cut(c,faces,t,st){
    const g=this.g,W=this.W,H=this.H,o=this.object(c.img,c.src);if(!o)return;
    if(c.scene){ // a full photo: your face lands on what is in the photo
      const q=sceneFit(o.w,o.h,W,H,c),{w,h,cx,cy}=q,B={t:o.t,o:[cx,cy],m:[w/2,0,0,h/2],w:o.w,h:o.h},ob=(O,M,al,lb)=>{this.use(this.po,this.f1,O,M);this.bind(this.po,'A',0,o.t);g.uniform1f(this.po.u.al,al);g.uniform1f(this.po.u.lb,lb);this.quad()};
      if(h<H-1){const z=Math.max(W/o.w,H/o.h)*1.08;ob([W/2,H/2],[o.w*z/2,0,0,o.h*z/2],.6,5)}
      ob(B.o,B.m,1,0);
      const f=faces[0];if(!f)return;const u=c.scene[2]*h,mv=c.still?0:.1,r=f.roll*.8+(c.scene[3]||0),sx=(f.C[0]/W-.5)*u*mv*4,sy=(f.C[1]/H-.45)*u*mv*4;
      const T={o:[cx+(c.scene[0]-.5)*w+sx,cy+(c.scene[1]-.5)*h+sy],u,c:Math.cos(r),s:Math.sin(r),r};
      for(const p of c.on(f,t)){if(p.im)p.to=[cx+(p.im[0]-.5)*w+sx,cy+(p.im[1]-.5)*h+sy];this.patch(f,p,T,B)}return}
    for(const f of faces){
      if(c.imgs&&!c.imgs.every(n=>this.object(n)))return;const pop=st.pop==null?1:st.pop,sq=1+(f.open-.2)*.07,h=c.h*f.U/2*pop*sq;
      const list=c.many?c.many(t):[[c.dx||0,c.dy||0,1,0]];
      let li=0;for(const[dx,dy,s,r0]of list){
        const o=c.imgs?this.object(c.imgs[li++%c.imgs.length]):this.object(c.img,c.src),w=c.h*o.w/o.h*f.U/2*pop/Math.sqrt(sq),O=f.at(dx,dy),r=f.roll+(c.rot||0)+r0,cs=Math.cos(r),sn=Math.sin(r),B={t:o.t,o:O,m:[w*s*cs,w*s*sn,-h*s*sn,h*s*cs],w:o.w,h:o.h};
        this.use(this.po,this.f1,B.o,B.m);this.bind(this.po,'A',0,o.t);g.uniform1f(this.po.u.al,1);g.uniform1f(this.po.u.lb,0);this.quad();
        const rr=f.roll+r0,T={o:O,u:f.U*pop*s,c:Math.cos(rr),s:Math.sin(rr),r:rr,mul:c.mul||1.32,px:f.yaw*(c.px==null?.22:c.px),py:f.pit*.14};
        for(const p of c.on(f,t))this.patch(f,p,T,B)}}
  }
  /* p: {k:'L'|'R'|'M'|'N'|'F'|'S', x,y: where, s: size, r: turn, fx,fy: flips, to:[px,py] exact spot} */
  patch(f,p,T,B){
    const g=this.g,P=this.pp,U=f.U;let c,rx,ry,q=[170,.92,0,B?1:0],fe=p.fe||.6;
    if(p.k=='L'||p.k=='R'){c=p.k=='L'?f.eyeL:f.eyeR;const e=(f.ewL+f.ewR)/2;rx=e*.82;ry=e*.62;if(p.brow){ry=e*.95;c=[c[0]+f.s*e*.36,c[1]-f.c*e*.36]}}
    else if(p.k=='M'){c=f.mouth;rx=f.mw*.5+U*.17;ry=f.mh*.5+U*.15}
    else if(p.k=='N'){c=f.nose;rx=U*.36;ry=U*.42}
    else if(p.k=='F'){c=f.at(0,.08);rx=U*.98;ry=U*1.2;fe=p.fe||.78;q[1]=.6}
    else{c=f.at((p.sx||1)*.56-f.yaw*.12,.27);rx=U*.21;ry=U*.15;q=[0,1,1,0]} // plain skin, for covering things up
    if(p.keep===0)q[2]=-1;
    const s=(p.s||1)*(T.mul||1)*T.u/U,X=(p.x||0)+(T.px||0),Y=(p.y||0)+(T.py||0);
    const O=p.to||[T.o[0]+(X*T.c-Y*T.s)*T.u,T.o[1]+(X*T.s+Y*T.c)*T.u],r=T.r+(p.r||0),cs=Math.cos(r),sn=Math.sin(r);
    let dx=rx*s,dy=ry*s;if(p.k=='S'){dx=(p.w||.4)*U;dy=(p.h||.3)*U}dx*=p.w2||1;dy*=p.h2||1;
    const a=p.fx?-1:1,b=p.fy?-1:1;
    B=B||{t:this.frame,o:[this.W/2,this.H/2],m:[this.W/2,0,0,this.H/2],w:this.W,h:this.H};
    const m=B.m,D=m[0]*m[3]-m[1]*m[2],bk=B.w/2/Math.hypot(m[0],m[1]);
    this.use(P,this.f1,O,[dx*cs,dx*sn,-dy*sn,dy*cs]);this.bind(P,'A',0,this.frame);this.bind(P,'B',1,B.t);
    g.uniform2f(P.u.sc,c[0],c[1]);g.uniform4f(P.u.sm,rx*f.c*a,rx*f.s*a,-ry*f.s*b,ry*f.c*b);
    g.uniform4f(P.u.bi,m[3]/D,-m[1]/D,-m[2]/D,m[0]/D);g.uniform2f(P.u.bo,B.o[0],B.o[1]);g.uniform4fv(P.u.k,q);g.uniform1f(P.u.feather,fe);
    g.uniform2f(P.u.lod,Math.max(0,Math.log2(ry/4)),Math.max(0,Math.log2(dy*bk/3)));this.quad();
  }
}
/* where a full photo sits on the screen: never zoomed in so far that less than c.vis of its width shows */
function sceneFit(iw,ih,W,H,c){const k=Math.min(Math.max(W/iw,H/ih),W/(iw*(c.vis||.8))),w=iw*k,h=ih*k;
  return{w,h,cx:clamp(W/2-(c.fx==null?c.scene[0]-.5:c.fx)*w,W-w/2,w/2),cy:h<H?H*.44:clamp(H*.44-(c.fy==null?c.scene[1]-.5:c.fy)*h,H-h/2,h/2)}}
/* warp helpers: spots are picture pixels, sizes are in half-face-widths */
function warper(f,ops){
  const add=(c,rx,ry,kx,ky,tw,sx,sy,rot)=>{const c0=rot?Math.cos(f.roll+rot):f.c,s0=rot?Math.sin(f.roll+rot):f.s;ops.push([c[0],c[1],rx*f.U,ry*f.U,kx>0?Math.min(kx*.8,.8):Math.max(kx,-1.6),ky>0?Math.min(ky*.8,.8):Math.max(ky,-1.6),tw,clamp(sx,-.6,.6),clamp(sy,-.6,.6),c0,s0])};
  return{f,at:f.at,big:(c,r,k,ry)=>add(c,r,ry||r,k,k,0,0,0),str:(c,rx,ry,kx,ky)=>add(c,rx,ry,kx,ky,0,0,0),
    mov:(c,r,x,y,ry)=>add(c,r,ry||r,0,0,0,x/r,y/(ry||r)),spin:(c,r,a)=>add(c,r,r,0,0,a,0,0),eyes:(fn)=>{fn(f.eyeL,-1);fn(f.eyeR,1)},pt:i=>f.p[i]};
}
