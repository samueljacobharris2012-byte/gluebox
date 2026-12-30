// What the helmet camera prints on the picture
import * as T from 'three';import {G} from './eng.js';
const W=1280,H=800,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');export const hud={t:0,rec:0,msg:'',sub:'',mt:0,note:'',nt:0,hint:'',dirs:[],on:1};let tx,mesh;
export function init(cam){tx=new T.CanvasTexture(cv);tx.colorSpace=T.NoColorSpace;tx.generateMipmaps=false;tx.minFilter=T.LinearFilter;mesh=new T.Mesh(new T.PlaneGeometry(2.0,1.25),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:{value:tx},f:{value:0},uT:G.uT},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float f,uT;void main(){vec2 p=u;float n=fract(sin(floor(u.y*60.)+floor(uT*12.)*7.)*437.5);p.x+=(n-.5)*.012*f*step(.72,n);vec4 c=texture2D(t,p);gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*.92);}'}));mesh.position.z=-1.5;mesh.renderOrder=100;mesh.frustumCulled=false;cam.add(mesh);hud.mesh=mesh}
const pad=(n,k=2)=>String(Math.floor(n)).padStart(k,'0');const F=(s,w=600)=>`${w} ${s}px "Share Tech Mono","Roboto Mono",ui-monospace,Menlo,Consolas,monospace`;
const txt=(s,x,y,sz,al='left',c='#f2f5f2')=>{g.font=F(sz);g.textAlign=al;g.fillStyle='rgba(0,0,0,.55)';g.fillText(s,x+2,y+2);g.fillStyle=c;g.fillText(s,x,y)};
export function draw(dt,s,game){hud.rec+=dt;hud.t-=dt;hud.mt-=dt;hud.nt-=dt;mesh.material.uniforms.f.value*=Math.exp(-dt*5);mesh.visible=!!hud.on;for(const d of hud.dirs)d.t-=dt;hud.dirs=hud.dirs.filter(d=>d.t>0);if(hud.t>0)return;hud.t=hud.dirs.length||hud.mt>0?.07:.2;g.clearRect(0,0,W,H);const D=new Date,r=hud.rec;
 // recording light
 if(s.cam==1){police(s,r,D);return}
 const x0=96,y0=118;if(r%1.2<.75){g.fillStyle='#ff2a1c';g.beginPath();g.arc(x0+13,y0-12,13,0,7);g.fill()}txt('REC',x0+38,y0,38);txt(`${pad(r/3600)}:${pad(r/60%60)}:${pad(r%60)}:${pad(r%1*30)}`,x0,y0+40,28);
 txt(`${D.getFullYear()}-${pad(D.getMonth()+1)}-${pad(D.getDate())}`,W-96,y0-2,28,'right');txt(`${pad(D.getHours())}:${pad(D.getMinutes())}:${pad(D.getSeconds())}`,W-96,y0+34,28,'right');txt('HELMET CAM 07',W-96,y0+70,24,'right','#cfd6cf');
 // battery
 g.strokeStyle='#e8ece8';g.lineWidth=3;g.strokeRect(W-150,y0+88,50,22);g.fillStyle='#e8ece8';g.fillRect(W-99,y0+94,5,10);g.fillRect(W-146,y0+92,42*Math.max(.12,1-r/5400),14);
 // corner marks
 g.strokeStyle='rgba(235,240,235,.75)';g.lineWidth=3;for(const[x,y,a,b]of[[60,60,1,1],[W-60,60,-1,1],[60,H-60,1,-1],[W-60,H-60,-1,-1]]){g.beginPath();g.moveTo(x+a*46,y);g.lineTo(x,y);g.lineTo(x,y+b*46);g.stroke()}
 g.strokeStyle='rgba(235,240,235,.30)';g.lineWidth=2;g.beginPath();g.moveTo(W/2-9,H/2);g.lineTo(W/2+9,H/2);g.moveTo(W/2,H/2-9);g.lineTo(W/2,H/2+9);if(s.cross)g.stroke();
 if(s.wave){txt('WAVE '+pad(s.wave),x0,H-124,38);txt(s.left?s.left+' HOSTILES':s.next>0?'NEXT WAVE '+Math.ceil(s.next):'CLEAR',x0,H-88,28,'left',s.left?'#ffb9a8':'#c9f2cf')}
 // heartbeat
 const hx=W-96-250,hy=H-104,hp=s.hp/100,bpm=1.1+(1-hp)*1.5;g.strokeStyle=hp>.5?'#c9f2cf':hp>.25?'#ffd98a':'#ff7a66';g.lineWidth=3;g.beginPath();for(let i=0;i<=125;i++){const u=(i/125*2.4+0)%10,t=((r-(125-i)/125*2.4)*bpm%1+1)%1,y=t<.06?-t/.06*8:t<.10?-8+(t-.06)/.04*46:t<.15?38-(t-.10)/.05*70:t<.2?-32+(t-.15)/.05*32:t>.38&&t<.55?-Math.sin((t-.38)/.17*3.14)*9:0;i?g.lineTo(hx+i*2,hy-y*.0+y*-.0+ -y*.0+(-y)*-0.55*-1):g.moveTo(hx,hy)}g.stroke();txt('VITALS '+Math.ceil(s.hp)+'%',W-96,H-60-12,26,'right',g.strokeStyle);
 tail(s)}
function tail(s){
 if(hud.nt>0)txt(hud.note,W/2,H-250,30,'center','#ffe7b0');if(hud.hint)hud.hint.split('\n').forEach((l,i,A)=>txt(l,W/2,H-176+(i-A.length+1)*36,29,'center','#dfe6df'));
 if(hud.mt>0){g.globalAlpha=Math.min(1,hud.mt*2);txt(hud.msg,W/2,H*.33,72,'center');if(hud.sub)txt(hud.sub,W/2,H*.33+48,32,'center','#d6ddd6');g.globalAlpha=1}
 for(const d of hud.dirs){g.save();g.translate(W/2,H/2);g.rotate(d.a);g.globalAlpha=Math.min(.8,d.t);g.strokeStyle='#ff5a42';g.lineWidth=10;g.beginPath();g.arc(0,0,190,-Math.PI/2-.26,-Math.PI/2+.26);g.stroke();g.restore();g.globalAlpha=1}
 if(s.dead){g.fillStyle='rgba(0,0,0,.72)';g.fillRect(0,0,W,H);txt('SIGNAL LOST',W/2,H*.40,86,'center','#ff6a55');txt(`WAVE ${s.wave}   KILLS ${s.kills}   HEADSHOTS ${s.heads}`,W/2,H*.40+62,34,'center');txt(s.best,W/2,H*.40+108,28,'center','#cfd6cf');if(s.dead>1.5)txt('PULL THE TRIGGER TO GO AGAIN',W/2,H*.40+176,32,'center','#ffe7b0')}tx.needsUpdate=true}
// the police body cam prints its own kind of label
function police(s,r,D){const x=W-84,y=104,z=-D.getTimezoneOffset()/60;
 // our own badge mark: a folded gold wing
 g.save();g.translate(x-34,y+4);g.fillStyle='#ffc21a';g.beginPath();g.moveTo(-34,-34);g.lineTo(34,-34);g.lineTo(6,-6);g.lineTo(18,-6);g.lineTo(-18,34);g.lineTo(-6,2);g.lineTo(-20,2);g.closePath();g.fill();g.restore();
 txt(`${D.getFullYear()}-${pad(D.getMonth()+1)}-${pad(D.getDate())}  ${pad(D.getHours())}:${pad(D.getMinutes())}:${pad(D.getSeconds())}  ${z<0?'-':'+'}${pad(Math.abs(z))}00`,x-88,y-6,30,'right');txt('BODY CAM 3   UNIT 7-K-12   X81-0447',x-88,y+30,26,'right','#e6e9ec');
 if(r%2<1.3){g.fillStyle='#ff2a1c';g.beginPath();g.arc(98,y-15,11,0,7);g.fill()}txt('REC  '+pad(r/3600)+':'+pad(r/60%60)+':'+pad(r%60),120,y-4,28);
 if(s.wave){txt(s.left?'SUSPECTS '+s.left:s.next>0?'NEXT CALL '+Math.ceil(s.next):'CODE 4',86,H-88,30,'left',s.left?'#ffffff':'#bfe6c6');txt('CALL '+pad(s.wave),86,H-126,34)}
 const hp=s.hp/100;txt('OFFICER',W-84,H-126,24,'right','#e6e9ec');g.fillStyle='rgba(0,0,0,.5)';g.fillRect(W-284,H-108,200,16);g.fillStyle=hp>.5?'#ffffff':hp>.25?'#ffc21a':'#ff5a42';g.fillRect(W-282,H-106,196*hp,12);
 g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;if(s.cross){g.beginPath();g.arc(W/2,H/2,4,0,7);g.stroke()}
 tail(s)}
export const say=(m,s='',t=3)=>{hud.msg=m;hud.sub=s;hud.mt=t;hud.t=0};export const note=n=>{hud.note=n;hud.nt=1.6;hud.t=0};export const glitch=k=>{mesh.material.uniforms.f.value=Math.min(1,mesh.material.uniforms.f.value+k)};
// ---------- the settings board you point at in VR
export class Board{constructor(S,items){this.it=items;const c=this.c=document.createElement('canvas');c.width=760;c.height=900;this.x=c.getContext('2d');this.t=new T.CanvasTexture(c);this.t.colorSpace=T.NoColorSpace;this.m=new T.Mesh(new T.PlaneGeometry(.76,.90),new T.ShaderMaterial({transparent:true,depthTest:false,uniforms:{t:{value:this.t}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}'}));this.m.renderOrder=101;this.m.visible=false;this.m.frustumCulled=false;S.add(this.m);this.h=-1;this.dot=new T.Mesh(new T.SphereGeometry(.009,12,8),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));this.dot.renderOrder=102;this.dot.visible=false;S.add(this.dot)}
 draw(){const x=this.x;x.clearRect(0,0,760,900);x.fillStyle='rgba(12,15,16,.94)';x.beginPath();x.roundRect(0,0,760,900,28);x.fill();x.fillStyle='#f2f5f2';x.font=F(52);x.textAlign='left';x.fillText('PAUSED',44,82);const n=this.it.length,h=Math.min(86,740/n);this.it.forEach((it,i)=>{const y=120+i*h;x.fillStyle=i==this.h?'#e9ece6':'#262c2d';x.beginPath();x.roundRect(36,y,688,h-10,14);x.fill();x.fillStyle=i==this.h?'#101314':'#eef2ee';x.font=F(33);x.textAlign='left';x.fillText(it.n,62,y+h/2+6);if(it.v){x.textAlign='right';x.fillText(it.v(),698,y+h/2+6)}});this.t.needsUpdate=true}
 open(p,q){this.m.visible=true;this.m.position.copy(p);this.m.quaternion.copy(q);this.draw()}close(){this.m.visible=this.dot.visible=false}
 point(o,d){const i=new T.Matrix4().copy(this.m.matrixWorld).invert(),a=o.clone().applyMatrix4(i),b=o.clone().add(d).applyMatrix4(i).sub(a);const t=-a.z/b.z;let h=-1;if(t>0&&b.z){const x=a.x+b.x*t,y=a.y+b.y*t;if(Math.abs(x)<.38&&Math.abs(y)<.45){const px=(.45-y)*1000,n=this.it.length,k=Math.min(86,740/n);h=Math.floor((px-120)/k);if(h<0||h>=n)h=-1;this.dot.visible=true;this.dot.position.set(x,y,.002).applyMatrix4(this.m.matrixWorld)}else this.dot.visible=false}if(h!=this.h){this.h=h;this.draw()}return h}click(){if(this.h>=0){this.it[this.h].f();this.draw();return true}return false}}
