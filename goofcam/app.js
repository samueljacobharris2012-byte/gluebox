'use strict';
const $=i=>document.getElementById(i),out=$('out'),ox=out.getContext('2d');
const MINE={n:'Your Picture',mine:1,cut:{img:'_mine',scene:[.5,.5,.12,0],still:1,vis:.62,fx:0,fy:0,on:f=>my.m=='f'?[{k:'F',x:0,y:0,s:1}]:LRM(.46,-.35,.65,1,1,my.m=='emn'?.1:null,.9)(f)}};
const my={m:'em',cv:null,x:.5,y:.5,u:.12,r:0};
const CATS=[['Cutouts',CUTS],['Real pics',[MINE,...PHOTO]],['Stretch',WARPS],['Mixed up',MIXES],['Wear it',PROPS],['Effects',FXS]];
CATS.forEach((c,i)=>c[1].forEach(f=>f.cat=i));
let F=CUTS[0],cat=0,eng=null,mode='start',faces=[],T0=performance.now(),popT=0,scanT=0,seen=0,S={},front=true,stream=null,fm=null,W=720,H=1280;
const video=document.createElement('video');video.playsInline=true;video.muted=true;video.setAttribute('playsinline','');
const cam=document.createElement('canvas'),cx=cam.getContext('2d',{alpha:false}),det=document.createElement('canvas'),dx=det.getContext('2d',{alpha:false});
const now=()=>(performance.now()-T0)/1000;

/* ---------- size ---------- */
function fit(){
  const a=clamp(innerHeight/innerWidth,.5,2.3);
  if(a>=1){W=720;H=Math.round(720*a/2)*2}else{H=720;W=Math.round(720/a/2)*2}
  const k=Math.min(innerWidth/W,innerHeight/H);
  if(recd)return; // never resize in the middle of a video
  out.width=cam.width=W;out.height=cam.height=H;const s=Math.min(1,480/Math.min(W,H));det.width=Math.round(W*s);det.height=Math.round(H*s);
  out.style.width=W*k+'px';out.style.height=H*k+'px';if(eng)eng.size(W,H);
}
let recd=null;

/* ---------- steady tracker points ---------- */
const tracks=[];
function smooth(list){
  const res=[];const free=tracks.slice();
  for(const lm of list){
    const c=[lm[4].x*W,lm[4].y*H],size=Math.hypot((lm[234].x-lm[454].x)*W,(lm[234].y-lm[454].y)*H);
    let b=null,bd=size*.9;for(const t of free){const d=Math.hypot(t.c[0]-c[0],t.c[1]-c[1]);if(d<bd){bd=d;b=t}}
    if(b)free.splice(free.indexOf(b),1);else{b={p:null};tracks.push(b)}
    const p=[];for(const i of USED){const q=[lm[i].x*W,lm[i].y*H,lm[i].z*W];if(b.p){const o=b.p[i],d=Math.hypot(q[0]-o[0],q[1]-o[1])/size,k=clamp(.28+d*26,.28,1);for(let j=0;j<3;j++)q[j]=lerp(o[j],q[j],j==2?.35:k)}p[i]=q}
    b.p=p;b.c=c;b.on=1;b.x=c[0];res.push(b);
  }
  for(const t of free)tracks.splice(tracks.indexOf(t),1);
  return res.map(b=>makeFace(b.p));
}

/* ---------- one picture ---------- */
let gg={pts:new Map(),ops:[],back:[]};
function render(src,t){
  const pop=clamp((t-popT)/.38,0,1),e=pop>=1?1:1-Math.pow(2,-9*pop)*Math.cos(pop*8.5);
  let G=F;if(F.mine){if(!my.cv)G={n:'x'};else{MINE.cut.src=my.cv;MINE.cut.scene=[my.x,my.y,my.u,my.r]}}
  eng.draw(src,faces,G,t,{pop:e,scan:clamp((t-scanT-.6)/7,0,1),grabs:grabs(t)});
  ox.drawImage(eng.cv,0,0);drawProps(ox,W,H,faces,G,t,S);
}
function grabs(t){
  const l=[];const U=faces[0]?faces[0].U:W*.2;
  const op=(g,k)=>[g.x,g.y,U*1.25,U*1.25,0,0,0,clamp((g.dx/(U*1.25)),-.6,.6)*k,clamp((g.dy/(U*1.25)),-.6,.6)*k,1,0];
  for(const g of gg.pts.values())l.push(op(g,1));
  gg.back=gg.back.filter(g=>t-g.t<1.1);for(const g of gg.back){const q=t-g.t;l.push(op(g,Math.exp(-q*4.5)*Math.cos(q*22)))}
  return l;
}
/* start screen: the drawn face shows off some filters */
const SHOW=[['Peanut',0],['Big Eyes',2],['Banana',1],['Puppy',4],['Mouth Eyes',3],['Donut',0],['Viking',4],['Whirlpool',2],['Red Pepper',1],['Comic Book',5]];let si=-1;
function demo(){
  if(mode!='start')return;const t=now(),i=Math.floor(t/2.2)%SHOW.length;if(i!=si){si=i;F=CATS[SHOW[i][1]][1].find(f=>f.n==SHOW[i][0])||CUTS[0];popT=t}
  faces=[makeFace(drawDemo(cx,W,H,t,.23,.5,.36))];render(cam,t);requestAnimationFrame(demo);
}

/* ---------- camera ---------- */
const loadJS=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.append(s)});
let got=null;
async function tracker(){
  if(fm)return;if(!window.FaceMesh)await loadJS('track/face_mesh.js');
  const f=new FaceMesh({locateFile:n=>new URL('track/'+n.replace('_wasm_bin.','_wasm_bin.').replace('solution_wasm','solution_simd_wasm'),document.baseURI).href});
  f.setOptions({maxNumFaces:2,refineLandmarks:true,minDetectionConfidence:.5,minTrackingConfidence:.5});f.onResults(r=>{got=r.multiFaceLandmarks||[]});await f.initialize();fm=f;
}
async function openCam(){
  if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:front?'user':'environment',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
  video.srcObject=stream;await video.play();tracks.length=0;faces=[];
}
let loopId=0;
function loop(){
  const id=++loopId;let busy=false;
  const go=async()=>{
    if(id!=loopId)return;next();
    if(busy||video.readyState<2||document.hidden||mode!='live')return;busy=true;
    try{
      const vw=video.videoWidth,vh=video.videoHeight,k=Math.max(W/vw,H/vh);
      cx.save();if(front){cx.translate(W,0);cx.scale(-1,1)}cx.drawImage(video,(W-vw*k)/2,(H-vh*k)/2,vw*k,vh*k);cx.restore();
      if(fm){dx.drawImage(cam,0,0,det.width,det.height);got=null;await fm.send({image:det});if(id!=loopId){busy=false;return}faces=smooth(got||[])}
      const t=now();if(faces.length)seen=t;render(cam,t);hint(t);
    }catch(e){console.error(e)}
    busy=false;
  };
  const next=()=>{video.requestVideoFrameCallback?video.requestVideoFrameCallback(go):setTimeout(go,30)};next();
}
function hint(t){
  let m='';const need=!F.fx;
  if(!fm)m='Loading the face tracker...';else if(F.mine&&!my.cv)m='Pick a picture to put your face on';
  else if(need&&t-seen>1.2)m='Point the camera at a face';else if(F.mine&&t-popT<6)m='Drag to move your face. Pinch to resize';else if(F.tip&&t-popT<5)m=F.tip;
  if($('tip').textContent!=m)$('tip').textContent=m;$('tip').hidden=!m||!!recd;$('tip').style.bottom=F.mine?'calc(env(safe-area-inset-bottom) + 238px)':'';
}
async function start(){
  const b=$('go');b.disabled=true;$('msg').textContent='Turning on the camera...';
  try{
    if(!navigator.mediaDevices)throw Object.assign(new Error,{name:'NotSupportedError'});
    await openCam();mode='live';$('start').hidden=true;$('ui').hidden=false;pick(CUTS[0]);showCat(0);loop();
    for(let i=0;;i++)try{await tracker();break}catch(e){console.error(e);if(i>1)throw e;await new Promise(r=>setTimeout(r,1500))}
  }catch(e){
    console.error(e);const n=e.name;
    const m=n=='NotAllowedError'?'The camera is blocked. Tap the icon next to the web address, allow the camera, then try again.':n=='NotFoundError'||n=='OverconstrainedError'?'No camera found on this device.':n=='NotReadableError'?'Another app is using the camera. Close it and try again.':n=='NotSupportedError'?'This browser can\'t use the camera. Open this page in Chrome.':'Something didn\'t load. Check your internet and try again.';
    if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;loopId++;mode='start';$('ui').hidden=true;$('start').hidden=false;$('msg').textContent=m;b.disabled=false;demo();
  }
}

/* ---------- picking filters ---------- */
function pick(f){F=f;popT=scanT=now();S={};$('name').textContent=f.n;$('mine').hidden=!f.mine;gg.pts.clear();gg.back=[];
  for(const b of $('row').children)b.classList.toggle('on',b.f==f)}
let thumb=null,tq=[],tid=0;
function showCat(i,sel){
  cat=i;[...$('cats').children].forEach((b,j)=>{b.setAttribute('aria-pressed',j==i);if(j==i)b.scrollIntoView({inline:'center',block:'nearest'})});
  const r=$('row');r.replaceChildren();tq=[];io.disconnect();
  for(const f of CATS[i][1]){const b=document.createElement('button');b.f=f;b.setAttribute('aria-label',f.n);const c=document.createElement('canvas');c.width=c.height=136;b.append(c);r.append(b);if(f.th)c.getContext('2d').drawImage(f.th,0,0);else io.observe(b)}
  f0=sel||CATS[i][1][0];pick(f0);center(f0,true);
}
let f0;
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);tq.push(e.target);if(!tid)tid=setTimeout(thumbs,30)}},{root:null,rootMargin:'0px 160px'});
const need=f=>{const n=[];if(f.cut&&!f.mine)n.push(...(f.cut.imgs||[f.cut.img]));if(f.wear)for(const m of String(f.wear).matchAll(/photo\('(\w+)'/g))n.push(m[1]);if(f.n=='Veggie Storm')n.push('potato','tomato','carrot','garlic','eggplant','mushroom','redpepper','lemon');if(f.n=='Fruit Orbit')n.push('strawberry','lemon','apple','kiwi','orange','peach','pom');return n};
async function thumbs(){ // draws the little circles, one at a time so it never stutters
  const b=tq.shift();if(!b){tid=0;return}
  try{if(b.isConnected){const f=b.f;await Promise.all(need(f).map(pic));thumb=thumb||{e:new Engine(136,136),c:Object.assign(document.createElement('canvas'),{width:136,height:136}),o:Object.assign(document.createElement('canvas'),{width:136,height:136})};
    const g=thumb.o.getContext('2d');
    if(f.mine){g.fillStyle='#ffd34d';g.fillRect(0,0,136,136);g.strokeStyle='#2a1d04';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(68,40);g.lineTo(68,96);g.moveTo(40,68);g.lineTo(96,68);g.stroke()}
    else{const wide=f.n=='Orbit'||f.n=='Clones'||f.cut&&(f.cut.many||f.cut.h>5.8),hat=f.wear&&/HAT\(|-1\.75|-2\.|-1\.45|ear\(/.test(String(f.wear)),t=1.02,k=f.cut&&!f.cut.scene?wide?.155:.215:wide?.19:hat?.23:.33;const fc=[makeFace(drawDemo(thumb.c.getContext('2d'),136,136,t,k,.5,hat?.63:.5))];
      thumb.e.draw(thumb.c,fc,f,2.3,{scan:f.scan?0:.55,grabs:[[68,60,55,55,0,0,0,.55,-.3,1,0]]});g.drawImage(thumb.e.cv,0,0);drawProps(g,136,136,fc,f,2.3,{})}
    f.th=Object.assign(document.createElement('canvas'),{width:136,height:136});f.th.getContext('2d').drawImage(thumb.o,0,0);b.firstChild.getContext('2d').drawImage(f.th,0,0)}}catch(e){console.error(e)}
  tid=setTimeout(thumbs,mode=='live'?24:0);
}
function center(f,fast){const b=[...$('row').children].find(b=>b.f==f);if(b)$('row').scrollTo({left:b.offsetLeft-($('row').clientWidth-b.offsetWidth)/2,behavior:fast?'auto':'smooth'})}
let st=0;$('row').addEventListener('scroll',()=>{clearTimeout(st);const r=$('row'),m=r.scrollLeft+r.clientWidth/2;let b=null,d=1e9;for(const c of r.children){const q=Math.abs(c.offsetLeft+c.offsetWidth/2-m);if(q<d){d=q;b=c}}
  if(b&&b.f!=F&&!recd)st=setTimeout(()=>{pick(b.f);if(navigator.vibrate)try{navigator.vibrate(6)}catch(e){}},70)},{passive:true});
$('cats').append(...CATS.map(([n],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>showCat(i);return b}));
$('shuf').onclick=()=>{let f;const a=CATS.flatMap(c=>c[1]).filter(f=>!f.mine&&f!=F);f=a[Math.random()*a.length|0];if(f.cat!=cat)showCat(f.cat,f);else{pick(f);center(f,true)}};
const step=d=>{const l=CATS[cat][1],i=l.indexOf(F)+d;if(l[i])center(l[i])};

/* ---------- shutter: tap the middle circle for a photo, hold it for a video ---------- */
let hold=0,held=false,heldId=null;
$('row').addEventListener('pointerdown',e=>{const b=e.target.closest('button');held=false;if(!b||b.f!=F||recd)return;clearTimeout(hold);heldId=e.pointerId;hold=setTimeout(()=>{held=true;rec()},380)});
const up=()=>{clearTimeout(hold);if(held){held=false;stopRec();swallow=performance.now()}};let swallow=0;
addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('row').addEventListener('touchmove',e=>{if(held)e.preventDefault()},{passive:false});
$('row').addEventListener('contextmenu',e=>e.preventDefault());
$('row').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||performance.now()-swallow<400)return;if(recd){stopRec();return}if(b.f==F)snap();else center(b.f)});
$('vid').onclick=()=>recd?stopRec():rec();
function snap(){$('flash').animate([{opacity:.9},{opacity:0}],{duration:260});out.toBlob(b=>b&&shot(b,'photo','jpg'),'image/jpeg',.93)}
let mic=null;
async function rec(){
  if(recd||!window.MediaRecorder||!out.captureStream)return;recd={};document.body.classList.add('rec');const me=recd;
  try{if(!mic||mic.getTracks()[0].readyState!='live')mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true}})}catch(e){mic=null}
  if(recd!=me)return;if(me.stop){endRec();return}
  const s=out.captureStream(30);if(mic)s.addTrack(mic.getAudioTracks()[0]);
  const ty=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  let r;try{r=new MediaRecorder(s,{...(ty?{mimeType:ty}:{}),videoBitsPerSecond:8e6})}catch(e){try{r=new MediaRecorder(s)}catch(e){endRec();return}}
  const ch=[];r.ondataavailable=e=>e.data.size&&ch.push(e.data);r.onstop=()=>{const m=r.mimeType||ty||'video/webm';endRec();const b=new Blob(ch,{type:m.split(';')[0]});if(b.size)shot(b,'video',m.includes('mp4')?'mp4':'webm')};
  me.r=r;me.t=performance.now();r.start(500);$('time').hidden=false;me.i=setInterval(()=>{const q=(performance.now()-me.t)/1000|0;$('time').textContent=(q/60|0)+':'+String(q%60).padStart(2,'0');if(q>=90)stopRec()},250);
}
function stopRec(){if(!recd)return;if(recd.r){if(recd.r.state!='inactive')recd.r.stop()}else recd.stop=1}
function endRec(){if(recd)clearInterval(recd.i);recd=null;$('time').hidden=true;$('time').textContent='0:00';document.body.classList.remove('rec');if(mic){mic.getTracks().forEach(t=>t.stop());mic=null}fit()}
let cur=null;
function shot(b,kind,ext){
  const u=URL.createObjectURL(b);cur={b,u,name:`goofcam ${F.n.replace(/[^\w ]/g,'').replace(/ +/g,' ').trim()} ${new Date().toISOString().slice(11,19).replace(/:/g,'')}.${ext}`};
  const v=document.createElement(kind=='photo'?'img':'video');v.src=u;if(kind=='video'){v.loop=v.autoplay=v.playsInline=v.controls=true}else v.alt='Your photo';$('sv').replaceChildren(v);$('sd').textContent='Save';
  let ok=false;try{ok=navigator.canShare&&navigator.canShare({files:[new File([b],cur.name,{type:b.type})]})}catch(e){}$('ss').hidden=!ok;$('shot').hidden=false;mode='shot';
}
$('sx').onclick=()=>{$('shot').hidden=true;$('sv').replaceChildren();if(cur)URL.revokeObjectURL(cur.u);cur=null;mode='live'};
$('sd').onclick=()=>{const a=document.createElement('a');a.href=cur.u;a.download=cur.name;a.click();$('sd').textContent='Saved'};
$('ss').onclick=()=>navigator.share({files:[new File([cur.b],cur.name,{type:cur.b.type})]}).catch(()=>{});

/* ---------- touching the picture ---------- */
const at=e=>{const r=out.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
const P2=new Map();let sw=null;
out.addEventListener('pointerdown',e=>{if(mode!='live')return;out.setPointerCapture(e.pointerId);const p=at(e);P2.set(e.pointerId,p);
  if(F.scan)scanT=now();if(F.grab)gg.pts.set(e.pointerId,{x:p[0],y:p[1],dx:0,dy:0});else if(!F.mine)sw={x:e.clientX,y:e.clientY,id:e.pointerId}});
out.addEventListener('pointermove',e=>{const o=P2.get(e.pointerId);if(!o)return;const p=at(e);
  if(F.grab){const g=gg.pts.get(e.pointerId);if(g){g.dx=p[0]-g.x;g.dy=p[1]-g.y}}
  else if(F.mine&&my.cv){
    if(P2.size==1){my.sx=clamp(my.sx+(p[0]-o[0]),0,W);my.sy=clamp(my.sy+(p[1]-o[1]),0,H)}
    else{const q=[...P2].find(([i])=>i!=e.pointerId)[1],a=[o[0]-q[0],o[1]-q[1]],b=[p[0]-q[0],p[1]-q[1]];my.u=clamp(my.u*Math.hypot(...b)/Math.max(1,Math.hypot(...a)),.015,.6);my.r+=Math.atan2(b[1],b[0])-Math.atan2(a[1],a[0])}
    place()}
  P2.set(e.pointerId,p)});
const lift=e=>{P2.delete(e.pointerId);const g=gg.pts.get(e.pointerId);if(g){gg.pts.delete(e.pointerId);g.t=now();gg.back.push(g)}
  if(sw&&sw.id==e.pointerId){const d=e.clientX-sw.x;if(e.type=='pointerup'&&Math.abs(d)>50&&Math.abs(d)>Math.abs(e.clientY-sw.y)*1.4&&!recd)step(d<0?1:-1);sw=null}};
out.addEventListener('pointerup',lift);out.addEventListener('pointercancel',lift);
/* your own picture: it is always centered on screen, only the face spot moves */
const VIS={vis:.62,fx:0,fy:0};
function place(){const c=my.cv;if(!c)return;const q=sceneFit(c.width,c.height,W,H,VIS);my.x=(my.sx-q.cx)/q.w+.5;my.y=(my.sy-q.cy)/q.h+.5}
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const b=await createImageBitmap(f),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);my.cv=c;my.sx=W/2;my.sy=H*.42;my.r=0;my.u=W*.2/sceneFit(c.width,c.height,W,H,VIS).h;place();popT=now()}
  catch(x){$('tip').hidden=false;$('tip').textContent='That picture would not open. Try another one'}};
const mm=()=>document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==my.m));document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{my.m=b.dataset.m;mm()});mm();

$('flip').onclick=async()=>{$('flip').disabled=true;front=!front;try{await openCam()}catch(e){front=!front;try{await openCam()}catch(e){}}$('flip').disabled=false;loop()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopRec()}else if(mode=='live'&&stream&&stream.getVideoTracks()[0].readyState=='ended')openCam().then(loop).catch(()=>{});else if(stream)video.play().catch(()=>{})});
addEventListener('resize',()=>{fit();place()});$('go').onclick=start;
try{fit();eng=new Engine(W,H);eng.cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('tip').hidden=false;$('tip').textContent='Your phone ran out of graphics memory. Reload the page'});SHOW.forEach(([n,c])=>{const f=CATS[c][1].find(f=>f.n==n);if(f)need(f).forEach(i=>pic(i).catch(()=>{}))});demo()}
catch(e){console.error(e);$('msg').textContent='This browser can\'t run the filters. Open this page in Chrome.';$('go').disabled=true}
