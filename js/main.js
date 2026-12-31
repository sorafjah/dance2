import * as T from '../lib/three.js';
import {World,Ribbon,U,LOOKS,stepPos} from './world.js';
import {Post} from './post.js';
import {A} from './audio.js';
import {loadDancer,Dancer,Ghosts,L as LT,CAST} from './dancer.js?v=20261231a';
import {MV,mirMove} from './moves.js';
import {hud,hudSize} from './hud.js';
import {INK,COL,SONGS} from './theme.js';
const $=s=>document.querySelector(s),B=document.body,Q=new URLSearchParams(location.search),TEST=Q.has('test');
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(x,a=0,b=1)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('odoriba.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('odoriba.'+k,JSON.stringify(v))}catch{}}};
/* ---------- 準備 ---------- */
const R=new T.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.1,400),post=new Post(R),world=new World(scene);
{// 仕上げ: 色を あざやかに（モデルの色を そのまま出す）
 post.out.fragmentShader=`varying vec2 v;uniform sampler2D a,b;uniform float bl,fl,vg,ab;uniform vec3 fc;void main(){vec2 d=v-.5;vec3 c=ab>0.?vec3(texture2D(a,v+d*ab).r,texture2D(a,v).g,texture2D(a,v-d*ab).b):texture2D(a,v).rgb;c+=texture2D(b,v).rgb*bl;c+=fc*fl*(1.5-1.1*length(d));c*=1.-vg*smoothstep(.30,.95,length(d));vec3 e=max(c-.86,0.);c=min(c,.86)+e/(1.+e*2.6)*.36;gl_FragColor=vec4(min(c,1.),1.);}`;post.out.uniforms.fc={value:new T.Color('#fff')};post.out.uniforms.vg.value=.38;post.out.needsUpdate=true}
let W=1,H=1,scale=Math.min(devicePixelRatio||1,2),port=true;
function size(){W=innerWidth;H=innerHeight;port=H>W*.95;const pr=Math.min(scale,Math.sqrt(2.5e6/(W*H)));R.setPixelRatio(pr);R.setSize(W,H,false);post.size(W*pr,H*pr);cam.aspect=W/H;U.px.value=H*pr/900;hudSize()}
addEventListener('resize',size);size();
/* ---------- 状態 ---------- */
const G={mode:'load',song:cl(mem.get('song',0),0,2),lvl:cl(mem.get('lvl',0),0,2),ch:CAST[mem.get('ch',0)]?mem.get('ch',0):0,b:0,rich:0,combo:0,notes:[],i:0,auto:Q.has('auto'),pops:[],words:[],trail:[],shot:{az:0,el:.1,d:5.4,ly:1.1},punch:0,flash:0,off:0,offx:0,crewN:0,adj:0,errs:[],data:[]};
const V=new T.Vector3(),col=new T.Color();
let D=[],lead,crew=[],ghosts,ribs=[];
const SLOT=[[-1,1.18],[-1,-1.18],[0,.72],[0,-.72],[1,1.5],[1,-1.5],[1,0],[2,.78],[2,-.78],[3,1.62],[3,-1.62],[3,0],[4,.85],[4,-.85]];
function shadow(p){const m=new T.Mesh(shadow.g??=new T.CircleGeometry(.42,20).rotateX(-Math.PI/2),shadow.m??=new T.MeshBasicMaterial({color:'#0a0420',transparent:true,opacity:.42,depthWrite:false}));m.position.set(p[0],p[1]+.012,p[2]);m.renderOrder=1;scene.add(m);return m}
function mkLead(){if(lead){scene.remove(lead.g);lead.skel.dispose()}lead=new Dancer(D[G.ch],{lod:0,pal:0,refl:true});scene.add(lead.g);lead.face(0);ghosts?.dispose();ghosts=new Ghosts(scene,D[G.ch],4)}
// 1〜2段目には 主役でない5人（リコとガクいがい）が立つ。まだ読みこみ中の人の場所は リコかガクが入る
const GUEST=[2,3,6,4,5],castOf=i=>{const s=[2,3,4,5,6].filter(k=>k!==G.ch)[GUEST.indexOf(i)];return s&&D[s]?s:(i+(G.ch===1?0:1)+(i>>1))%2};
function mkCrew(){G.late=false;crew.forEach(c=>{scene.remove(c.g);scene.remove(c.sd);c.skel.dispose()});crew=SLOT.map(([st,x],i)=>{const [y,z]=stepPos(st);const c=new Dancer(D[castOf(i)],{lod:1,pal:1+(i*3+1)%4,refl:i<2,outline:i<7});c.g.position.set(x,y,z);c.g.scale.setScalar(.01);c.g.visible=false;c.on=false;c.delay=.05+.055*(st+1);c.row=st;c.sd=shadow([x,y,z]);c.sd.visible=false;scene.add(c.g);c.ph=0;return c})}
/* ---------- 曲 ---------- */
const spb=()=>60/(G.D?.bpm||110);
async function getSong(i){return G.data[i]??=await(await fetch(`music/${SONGS[i].id}.json`)).json()}
function chart(D,l){return D.notes.filter(n=>n[3]<=l).map((n,i)=>({b:n[0],k:n[1],d:n[2],m:n[4],i,s:0}))}
const secAt=b=>{let r='I';for(const[k,n]of G.D.sections){if(b>=k*4)r=n;else break}return r};
const MAXC=SLOT.length;
function reset(){G.notes=chart(G.D,G.lvl);const n=G.notes.length;G.N=n;G.i=0;G.combo=0;G.max=0;G.rich=0;G.pts=0;G.perf=G.good=G.mis=0;G.gain=1/(.66*n);G.crewN=0;G.cnt={};G.spin=null;G.free=null;G.kp=0;G.sp=0;G.cy=0;G.errs=[];G.lead=1;G.words=[];G.pops=[];G.ended=false;G.lastSec='';G.fw=[];
 crew.forEach(c=>{c.g.visible=c.sd.visible=false;c.on=false;c.ev=[];c.mv=null;c.hold=null;c.spin=null;c.yaw=0});lead.hold=null;lead.mv=null;lead.spin=null;lead.yaw=0;lead.wind=null;U.w.value.forEach(w=>w.z=-99);world.cf.value=-99}
/* ---------- 動きを えらぶ ---------- */
function pick(k,gap=2,sq){const c=G.cnt??={};const n=c[k]=(c[k]??-1)+1;let L=MV[k]||MV.C;if(k==='X')return MV.flip;
 if(k==='R'||k==='L'){const seq=gap<.9?[0,1,3,0]:[0,1,2,3,0,4,2,1];return L[seq[n%seq.length]]}
 if(k==='U'){const seq=gap<.9?[3,1,2]:[1,0,3,2,0,1];const m=L[seq[n%seq.length]];return n%2&&!m.jump?mirMove(m):m}
 if(k==='D'){const seq=gap<.9?[0,3]:[0,1,2,3];const m=L[seq[n%seq.length]];return n%2?mirMove(m):m}
 const seq=[0,0,3,0,1,2];const m=L[seq[n%seq.length]];return n%2?mirMove(m):m}
const DIR={R:[1,0],L:[-1,0],U:[0,1],D:[0,-1],X:[0,1],C:[0,0]};
function doMove(k,b,p,gap){const m=pick(k,gap);lead.play(m,b);crew.forEach(c=>{if(c.on)c.queue(m,b)});ribs.forEach(r=>{r.pow=p?1:.55;r.col.set(COL[k]||'#fff')});const d=DIR[k];lead.face(p?(k==='X'||Math.random()<.2?2:1):3);G.fb=b+1.4;
 col.set(COL[k]);if(p){ghosts.emit(lead,col,1);G.gh=[.10,.2]}
 world.wave(d[0]*.3,0,b,p?1:.4);const e=lead.ends;V.copy(k==='R'?e.L:k==='L'?e.R:k==='D'?e.lf:e.h);
 world.spark(V,col,p?(k==='X'?90:26):8,p?(k==='X'?6:3.2):1.6,.7,k==='C'?null:{x:d[0],y:d[1]});G.punch=Math.max(G.punch,p?(k==='X'?1.8:1):.4);return m}
function join(b){const c=crew[G.crewN];if(!c)return;G.crewN++;c.on=true;c.jb=b;c.g.visible=c.sd.visible=true;c.hInit=false;c.g.scale.setScalar(.01);c.play(MV.U[0],b);c.face(1);V.copy(c.g.position);V.y+=1;world.spark(V,col.set(COL.U),18,2.6);if(G.mode==='play'){hudN();if(!G.jt||b-G.jt>1.5){A.on&&A.star(G.crewN%4);say('なかま ＋1',W/2,Y(2.75),25,'#fff',1.1,0)}G.jt=b}}
/* ---------- 判定 ---------- */
const WIN=[[.10,.20],[.075,.15],[.055,.12]];
const now=()=>TEST&&G.fake!==undefined?G.fake:A.now();
const say=(t,x,y,s,c,l=.7,rot)=>{if(l<=.6)G.words=G.words.filter(w=>w.l>.6);G.words.push({t,x,y,s,c,l,rot,t0:G.tm})};
function press(k,ts,exact=true){if(G.mode==='how'){try_(k);return true}if(G.mode==='cal'){return}if(G.mode==='title'){doMove(k,G.b,true,2);G.titleT=G.b;return}
 if(G.mode!=='play')return;const t=(TEST&&G.fake!==undefined?G.fake:A.at(ts))-(k==='C'?0:.022),S=spb(),[p,g]=WIN[G.lvl];
 if(G.free){free(k,t/S);return true}if(G.spin){if(k!=='C')G.spin.f+=.0;return}
 let m=null,near=null,bd=9;for(let i=G.i;i<G.notes.length;i++){const n=G.notes[i];if(n.s||n.k==='S')continue;const e=t-n.b*S-G.adj;if(e<-g)break;if(e>g)continue;const ok=n.k===k||(n.k==='X'&&k==='U');if(ok&&Math.abs(e)<bd){bd=Math.abs(e);m=n}near??=n}
 if(m)return hit(m,t-m.b*S-G.adj),true;if(!exact)return false;
 if(near&&k!=='C'){if(G.lvl===0||near.k==='X'){hit(near,.15,k);return true}if(Math.abs(t-near.b*S-G.adj)<p){miss(near);return}}
 const mv=pick(k,.5);lead.play(mv,G.b);ribs.forEach(r=>{r.pow=.4;r.col.set(COL[k])});if(A.on)A.move(k)}
function hit(n,e,as){const p=Math.abs(e)<=WIN[G.lvl][0],k=as&&as!=='C'?as:n.k,nx=G.notes[n.i+1];n.s=p?2:1;p?G.perf++:G.good++;G.pts+=p?1:.6;G.combo++;G.max=Math.max(G.max,G.combo);G.rich=cl(G.rich+G.gain*(p?1:.6));
 if(Math.abs(e)<.12&&!G.auto&&!as){G.errs.push(e+G.adj);if(G.errs.length>7){const a=G.errs.slice(-15).sort((x,y)=>x-y);G.adj+=(cl(a[a.length>>1],-.05,.05)-G.adj)*.15}}
 doMove(k,G.b,p,nx?nx.b-n.b:3);const[x,y]=tpos(n.k);G.pops.push({x,y,k:n.k,p,t0:G.tm});
 say(p?'キメ！':'いい！',x,y-(n.k==='D'?-2:0),p?30:21,p?'#fff':'#ffe9a8',.55);
 if(A.on){A.hit(n.m,n.k,p);if(!G.lead){A.gain('lead',1,.01);G.lead=1}}
 if(!G.auto)navigator.vibrate?.(p?14:6);if(n.k==='X')burst(1);if(p&&G.combo%25===0){say(G.combo+'れんぞく！',W/2,Y(2.45),30,COL.U,1.2);world.confetti()}
 hudN()}
function miss(n){n.s=-1;G.mis++;G.combo=0;G.rich=cl(G.rich-G.gain*1.1);if(!lead.mv||lead.mv.len>1)lead.play(MV.miss[0],G.b);lead.face(0);if(G.lead&&A.on){A.gain('lead',.12,.04)}G.lead=0;hudN()}
function burst(k){G.flash=calm?.1:.42*k;G.shk=k;world.confetti();for(let i=0;i<6;i++)G.fw.push([G.b+i*.35,(i%2?1:-1)*(1.6+i*.8),4.5+i%3*1.3,-5-i%2*3,[COL.R,COL.L,COL.U,COL.D][i%4]])}
/* すきに おどる ところ */
function free(k,b){const f=G.free,near=Math.abs(b*2-Math.round(b*2))*spb()/2;doMove(k,G.b,near<.09,1);const nw=k!==f.last;f.last=k;if(nw&&near<.10&&f.n<8&&b-f.b>.4){f.n++;f.b=b;G.rich=cl(G.rich+G.gain*1.2);say(['いいね！','ナイス！','サイコー！'][f.n%3],W/2,Y(-.12),25,'#fff',.6)}const mel=[72,74,76,79,81,84];A.on&&A.hit(G.D.notes[(f.c=(f.c||0)+1)%G.D.notes.length][4],k,near<.09);navigator.vibrate?.(8)}
/* ---------- ゆびの 動き ---------- */
const P=new Map();const TH=()=>cl(Math.min(W,H)*.042,15,30);
function down(e){if(e.target.closest('button,.card,#title .bt,#title header'))return;e.preventDefault();if(G.mode==='cal')return calTap(e.timeStamp);const p={x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY,t:e.timeStamp,t0:e.timeStamp,last:null,mv:0,used:false,vx:0,vy:0,lt:0};P.set(e.pointerId,p);G.trail=[[p.x,p.y,performance.now()]];try{$('#touch').setPointerCapture(e.pointerId)}catch{}
 if(G.mode==='play'&&!G.free&&!G.spin&&press('C',e.timeStamp,false))p.used=true}
function move(e){const p=P.get(e.pointerId);if(!p)return;e.preventDefault();const es=e.getCoalescedEvents?.()||[];for(const q of es.length?es:[e])step(p,q.clientX,q.clientY,q.timeStamp||e.timeStamp)}
function step(p,x,y,t){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<.5)return;p.mv+=d;const dt=Math.max(1,t-p.t);G.trail.push([x,y,performance.now()]);if(G.trail.length>40)G.trail.shift();
 // まわした角度
 if(d>1.5){if(p.pa!==undefined){let a=Math.atan2(dy,dx)-p.pa;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1.6){p.turn=(p.turn||0)+a;circle(a)}else circle(.5)}p.pa=Math.atan2(dy,dx)}
 if(dt>70||d/dt<.12){p.ax=p.x;p.ay=p.y;p.last=null}
 p.x=x;p.y=y;p.t=t;const spinning=G.spin||(G.mode==='how'&&G.page===2);if(spinning){p.ax=x;p.ay=y;p.last=null;return}
 const X=x-p.ax,Y=y-p.ay,l=Math.hypot(X,Y);if(p.last){const v=DIR[p.last],along=X*v[0]-Y*v[1],off=Math.abs(X*v[1]+Y*v[0]);if(along>=0&&off<TH()){if(along>0&&off<along)  {p.ax=x;p.ay=y}return}if(along>-TH()&&off<TH())return}
 if(l<TH())return;let k=Math.abs(X)>Math.abs(Y)?(X>0?'R':'L'):(Y>0?'D':'U');const r=Math.min(Math.abs(X),Math.abs(Y))/Math.max(Math.abs(X),Math.abs(Y));if(r>.72&&G.mode==='play'){const n=G.notes.find(n=>!n.s&&n.b>=G.b-.4&&n.k!=='C');const q=n&&(n.k==='X'?'U':n.k),v=q&&DIR[q];if(v&&(X*v[0]-Y*v[1])>0)k=q}
 p.last=k;p.ax=x;p.ay=y;p.used=true;press(k,t)}
function up(e){const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);if(!p.used&&p.mv<TH()&&e.timeStamp-p.t0<350&&!G.spin)press('C',p.t0)}
function circle(a){const s=G.spin||(G.mode==='how'&&G.page===2?G.hs:null);if(!s)return;s.r+=a;const w=Math.abs(a)/(Math.PI*2);const o=Math.floor(s.turn||0);s.turn=(s.turn||0)+w;s.f=s.turn/s.need;s.acc=(s.acc||0)+Math.abs(a);s.sg=s.r>=0?1:-1;if(Math.floor(s.turn)>o){if(A.on||G.mode==='how'&&A.ctx)A.turn(Math.min(12,o));navigator.vibrate?.(8);if(G.mode==='play')G.rich=cl(G.rich+G.gain*.25)}}
const tc=$('#touch');addEventListener('pointerdown',down,{passive:false});addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',e=>P.delete(e.pointerId));
for(const n of['touchstart','touchmove','gesturestart','dblclick'])document.addEventListener(n,e=>{if(!e.target.closest?.('button,.scroll'))e.preventDefault()},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());
const KEY={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',KeyA:'L',KeyD:'R',KeyW:'U',KeyS:'D',Space:'C',Enter:'C'};
addEventListener('keydown',e=>{if(e.code==='Escape'){G.mode==='play'?pause():G.mode==='pause'&&resume();return}const k=KEY[e.code];if(!k||e.repeat)return;if(G.mode==='cal'){e.preventDefault();return calTap(e.timeStamp)}if(G.mode!=='play'&&!(G.mode==='how'&&k!=='C'))return;e.preventDefault();if(G.spin||(G.mode==='how'&&G.page===2)){circle(1.9);return}press(k,e.timeStamp)});
/* ---------- まとの位置 ---------- */
let CX=0,CY=0,SC=100;const Y=m=>CY-(m-.95)*SC;
function tpos(k){const rx=Math.min(SC*.86,W/2-44);return k==='R'?[CX+rx,CY-SC*.18]:k==='L'?[CX-rx,CY-SC*.18]:k==='U'||k==='X'?[CX,Math.max(Y(2.16),port?96:62)]:k==='D'?[CX,Math.min(Y(-.20),H-52)]:[CX,CY-SC*.10]}
const TR=()=>cl(SC*.21,30,54);
/* ---------- カメラ ---------- */
const SH={I:b=>({az:-.5+b*.035,el:.30-b*.012,d:8-b*.17,ly:1.5}),A:b=>({az:.20*Math.sin(b*.10),el:.15,d:5.5,ly:1.12}),A2:b=>({az:-.34+.02*b,el:.12,d:5.2,ly:1.12}),B:b=>({az:.10*Math.sin(b*.2),el:.10-.004*b,d:5.6-.11*b,ly:1.10}),B2:b=>({az:.9*Math.sin(cl((b-4)/12)*Math.PI*2)*.6,el:.12,d:5.6-.09*b,ly:1.1}),C:b=>({az:.22*Math.sin(b*.196),el:.20,d:6.5,ly:1.32}),C2:b=>({az:.42*Math.sin(b*.196+.6),el:.07,d:6.1,ly:1.32}),K:b=>({az:-.30+.04*b,el:.10,d:4.7,ly:1.08}),F:b=>({az:.30*Math.sin(b*.196),el:.24,d:6.9,ly:1.42}),F2:b=>({az:-.45*Math.sin(b*.196),el:.10,d:6.3,ly:1.38}),E:b=>({az:0,el:.05,d:5.3-.12*Math.min(b,8),ly:1.15})};
function camera(dt,b){let t;const m=G.mode;
 if(m==='play'||m==='pause'){const s=G.sec,b0=G.D.sections.find(q=>q[1]===s)[0]*4;t=SH[s](b-b0)}else if(m==='result')t={az:.16*Math.sin(G.tm*.4),el:.03,d:port?5.6:5.0,ly:1.12};else if(m==='how')t={az:G.page===3?.12*Math.sin(G.tm*.5):0,el:G.page===3?.2:.08,d:G.page===3?7.6:(port?6.1:5.6),ly:G.page===3?1.6:1.0};else t={az:.30*Math.sin(G.tm*.22),el:.10,d:port?6.6:6.0,ly:1.22};
 const c=G.shot,k=G.cut?1:1-Math.exp(-dt*(m==='play'?2.6:3.2));G.cut=false;for(const q in t)c[q]=mix(c[q],t[q],k);
 G.punch*=Math.exp(-dt*7);G.shk=(G.shk||0)*Math.exp(-dt*5);const z=c.d*(1-.028*G.punch-(m==='play'?.012*U.kick.value*U.en.value:0));
 const f=port?48:40;cam.fov=f;cam.position.set(Math.sin(c.az)*z*Math.cos(c.el),Math.max(.25,c.ly+.25+Math.sin(c.el)*z),Math.cos(c.az)*z*Math.cos(c.el));if(G.shk>.02&&!calm){cam.position.x+=Math.sin(G.tm*71)*.035*G.shk;cam.position.y+=Math.sin(G.tm*83)*.035*G.shk}cam.lookAt(0,c.ly,0);
 const pan=m==='title'?$('#title .bt'):m==='how'?$('#how .card'):m==='result'?$('#result .card'):null;let ox=0,oy=0;if(pan){if(port)oy=pan.offsetHeight*.5-(m==='title'?H*.035:-8);else ox=pan.offsetWidth*.5}else if(m==='cal'){oy=0}G.off=mix(G.off,oy,1-Math.exp(-dt*6));G.offx=mix(G.offx,ox,1-Math.exp(-dt*6));cam.setViewOffset(W,H,G.offx,G.off,W,H);cam.updateMatrixWorld();
 V.set(0,.95,0).project(cam);const x=(V.x*.5+.5)*W,y=(.5-V.y*.5)*H;V.set(0,1.95,0).project(cam);const s=y-(.5-V.y*.5)*H;const q=1-Math.exp(-dt*20);CX=mix(CX,x,q);CY=mix(CY,y,q);SC=mix(SC,s,q)}
/* ---------- 毎フレーム ---------- */
const DEMO=112;let lt=0;
function frame(ts){requestAnimationFrame(frame);if(document.hidden)return;let dt=Math.min(.05,(ts-lt)/1000||.016);lt=ts;if(TEST&&G.manual)return;tick(dt);perf(dt)}
function tick(dt){G.tm=(G.tm||0)+dt;const m=G.mode;if(m==='load')return;
 let b;if(m==='play')b=now()/spb();else if(m==='pause')b=G.b;else if(m==='title'&&A.on&&G.pre)b=A.now()/spb();else{const bp=G.D?.bpm||DEMO;G.db=(G.db||0)+dt*Math.min(bp,120)/60;b=G.db}
 if(m!=='pause')G.b=b;const S=m==='play'||G.pre?spb():60/120;
 if(m==='play')play(b,dt);else idle(b,dt);
 // 拍の光
 const bf=b-Math.floor(b);if(m==='play'||G.pre){const K=G.D.kicks;while(G.kp<K.length&&K[G.kp]<=b){G.kp++;U.kick.value=1}}else if(bf<dt*2.2)U.kick.value=1;U.kick.value*=Math.exp(-dt*7.5);
 U.en.value+=((G.en||.3)-U.en.value)*Math.min(1,dt*5);U.lv.value+=((G.lv||0)-U.lv.value)*Math.min(1,dt*2.2);LT.rimK.value=.55+.75*U.kick.value*U.en.value;
 if(m!=='pause'){const ld=lead;ld.update(dt,b,S);if(G.fb&&b>G.fb){ld.face(G.combo>12?1:0);G.fb=0}
  for(const c of crew)if(c.g.visible){if(!c.on){continue}const u=cl((b-c.jb)/.35);const e=1+2.2*(u-1)**3+1.2*(u-1)**2;c.g.scale.setScalar(Math.max(.01,e)*c.size);c.gt=ld.gt;c.amp=ld.amp;c.spin=ld.spin!=null?ld.spin*.8:null;c.hold=ld.hold;c.update(dt,b,S)}
  ghosts.update(dt);if(G.gh){G.gh=G.gh.map(x=>x-dt*2);if(G.gh[0]<=0){ghosts.emit(ld,col.set(ribs[0].col),.7);G.gh.shift();if(!G.gh.length)G.gh=null}}
  world.update(dt,b);ribs[0].add(ld.ends.L,dt,cam);ribs[1].add(ld.ends.R,dt,cam);ribs[2].add(ld.ends.lf,dt,cam);ribs[3].add(ld.ends.rf,dt,cam)}
 G.flash*=Math.exp(-dt*5);camera(dt,b);post.render(scene,cam,{flash:G.flash,bloom:.10+.16*U.en.value+.10*U.kick.value*U.en.value,ab:G.punch>.9&&!calm?.004*G.punch:0});overlay(b,dt)}
function perf(dt){G.ms=(G.ms||16)*.97+dt*1000*.03;G.pf=(G.pf||0)+1;if(TEST||G.pf<90||(G.mode!=='play'&&G.mode!=='title'))return;if(G.ms>21&&G.q!==3){G.pf=0;G.q=(G.q||0)+1;if(G.q===1)scale=Math.min(scale,1.35);else if(G.q===2){crew.forEach(c=>c.ol&&(c.ol.visible=false));world.beams.count=6;scale=1.05}else{post.bloom=false;scale=.85}size()}}
function idle(b,dt){lead.wind=null;if(G.mode==='title'){lead.gt=G.titleT&&b-G.titleT<3?lead.gt:[0,1,3][Math.floor(b/16)%3];lead.amp=1;G.en=G.pre?.8:.45;G.lv=.55;U.sec.value=1}
 else if(G.mode==='how')how(b,dt);else if(G.mode==='result'){G.en=.7;G.lv=G.endRich;U.sec.value=1}else{G.en=.4;G.lv=.4}}
const EN={I:.15,A:.35,A2:.45,B:.55,C:.95,C2:1,K:.4,B2:.6,F:1.1,F2:1.2,E:.8};
function play(b,dt){const S=spb(),t=b*S,s=G.sec=b<0?'I':secAt(b);
 if(s!==G.lastSec){G.lastSec=s;lead.gt=G.D.grooves[s]??0;if(s==='F'||s==='C')U.w.value.forEach(()=>0)}
 const pr=s[0]==='B'?cl((b-(s==='B'?48:112))/16):0;G.en=(EN[s]+pr*.35)*(.55+.45*G.rich);G.lv=.05+G.rich*.95;U.sec.value=s==='F2'?3:s[0]==='F'?2:s[0]==='C'?(s==='C2'?2:1):0;
 lead.amp=s==='I'?.55+.45*cl(b/12):1;
 const[,g]=WIN[G.lvl];while(G.i<G.notes.length&&G.notes[G.i].s)G.i++;
 for(let i=G.i;i<G.notes.length;i++){const n=G.notes[i],e=t-n.b*S-G.adj;if(e<-.4)break;if(n.s)continue;
  if(n.k==='S'){if(b>=n.b-.15&&!G.spin&&!n.st){n.st=1;G.spin={n,f:0,turn:0,r:0,sg:1,need:[4,6,8][G.lvl],acc:0,v:0};lead.mv=null;say('ぐるぐる まわせ！',W/2,Y(2.42),29,'#fff',1.3)}if(b>=n.b+n.d)endSpin();continue}
  if(G.auto&&e>=0){hit(n,0);continue}if(e>g)miss(n)}
 if(G.spin){const q=G.spin;if(G.auto)circle(dt*Math.PI*2*q.need/(q.n.d*S)*1.15);const tv=Math.min(17,q.acc/Math.max(dt,.008)*1.0)*(q.sg||1);q.acc=0;q.v=mix(q.v,tv,1-Math.exp(-dt*7));lead.spin=q.v*.95;ribs.forEach(r=>{r.pow=cl(Math.abs(q.v)/8);r.col.set(q.f>=1?COL.U:COL.S)});if(Math.abs(q.v)>3&&Math.random()<dt*40){V.set((Math.random()-.5)*1.4,.1,(Math.random()-.5)*1.4);world.spark(V,col.set(q.f>=1?COL.U:COL.S),1,1,1,null,3)}if(q.f>=1&&!q.max){q.max=1;say('まんたん！',W/2,Y(2.42),34,COL.U,.9);A.on&&A.star(2);G.punch=1}}
 // 次の動きの ため
 const nx=G.notes.find(n=>!n.s&&n.b>b-.05);lead.wind=null;if(nx&&nx.k!=='S'){const q=nx.b-b;if(q<.75&&q>-.05){const d=DIR[nx.k],k=ss(.75-q,0,.55);lead.wind={x:-d[0]*.06,y:nx.k==='D'?.03:-.05,p:nx.k==='U'||nx.k==='X'?.22:nx.k==='D'?-.1:0,k}}}
 // すきに おどる
 if(s==='K'&&b<111.6){if(!G.free){G.free={n:0,b:-9};say('すきに おどれ！',W/2,Y(2.45),34,COL.U,2.2)}if(G.auto&&Math.floor(b)!==G.af){G.af=Math.floor(b);free('RLUCDRUL'[G.af%8],G.af)}}else if(G.free){const f=G.free;G.free=null;G.rich=cl(G.rich)}
 while(G.crewN<MAXC&&G.rich>.055+.066*G.crewN)join(b);
 if(A.on&&Math.abs((G.rg??-1)-G.rich)>.02){G.rg=G.rich;A.gain('rich',.35+1.15*G.rich,.2)}
 while(G.fw.length&&b>=G.fw[0][0]){const f=G.fw.shift();if(G.rich>.3){V.set(f[1],f[2],f[3]);world.spark(V,col.set(f[4]),60,5.5,1.1)}}
 if((s==='F'||s==='F2'||s==='C2')&&Math.floor(b/4)!==G.fb4){G.fb4=Math.floor(b/4);if(G.rich>.5)for(let i=0;i<2;i++)G.fw.push([b+i*.5,(i?1:-1)*(1.5+Math.random()*2.4),4.6+Math.random()*2.6,-6,[COL.R,COL.L,COL.U,COL.D][Math.random()*4|0]])}
 $('#bar').style.transform=`scaleX(${cl(b/(G.D.bars*4-6))})`;
 if(b>161.2&&!G.ended){G.ended=true;lead.mv=null;lead.pose(MV.finish[G.song]);crew.forEach((c,i)=>{c.hold=null});lead.face(1);world.confetti();burst(.8)}
 if(b>165.5)result()}
function endSpin(){const q=G.spin,n=q.n;G.spin=null;lead.spin=null;const p=q.f>=1;n.s=p?2:q.f>.45?1:-1;if(n.s>0){p?G.perf++:G.good++;G.pts+=p?1:.6;G.combo++;G.max=Math.max(G.max,G.combo);G.rich=cl(G.rich+G.gain*(p?4:2));say(p?'キメ！':'いい！',CX,CY,34,'#fff',.6)}else{G.mis++;G.combo=0}hudN()}
function hudN(){const c=G.combo;$('#cb').innerHTML=c>4?`<b>${c}</b><small>れんぞく</small>`:'';if(c>4){$('#cb').classList.remove('p');void $('#cb').offsetWidth;$('#cb').classList.add('p')}$('#nk b').textContent=G.crewN}
/* ---------- 矢印など ---------- */
function overlay(b){hud.begin();const r=TR(),m=G.mode;
 if(m==='play'||m==='pause'){const S=spb(),L=[1.9,1.6,1.35][G.lvl]*Math.max(.9,.45/S);if(!G.spin&&!G.free&&b<160&&b>6)for(const k of'LRUD'){const[x,y]=tpos(k);hud.pad(x,y,r,k,.20)}
  const vis=[];for(let i=G.i;i<G.notes.length&&vis.length<5;i++){const n=G.notes[i];if(n.s)continue;if(n.b-b>L)break;if(n.k!=='S')vis.push(n)}
  const seen={};vis.forEach((n,o)=>n.o=o);for(const n of vis.reverse()){const[x,y]=tpos(n.k);hud.note(x,y,n.k==='C'?r*1.25:r,n.k,cl((n.b-b)/L),n.o,b)}
  if(G.spin){const q=G.spin;hud.spin(CX,CY,Math.min(SC*.80,W*.38),q.f,1,G.tm*4.5,cl((q.n.b+q.n.d-b)/q.n.d),q.need)}
  if(G.free)hud.dots(W/2,Y(2.62),8,G.free.n);
  if(G.lvl===0&&G.pts<4&&vis.length&&!G.auto){const n=vis[vis.length-1],u=(n.b-b)/L;if(u<.5)demoHand(n.k,1-u/.5)}}
 else if(m==='how')howDraw(b,r);
 hud.trail(G.trail);
 G.pops=G.pops.filter(p=>{const u=(G.tm-p.t0)/.42;if(u>=1)return false;hud.pop(p.x,p.y,r,p.k,cl(u),p.p);return true});
 G.words=G.words.filter(w=>{const u=(G.tm-w.t0)/w.l;if(u>=1)return false;hud.word(cl(w.x,66,W-66),w.y,w.t,Math.min(w.s*(port?1:1.15),(W-30)/(w.t.length*.98)),w.c,cl(u),w.rot);return true});
 if(m==='cal'){const q=calB();hud.ring(W/2,H*.40,56,cl(1-(q-Math.floor(q))))}}
function demoHand(k,u){const x=CX+(k==='C'?0:0),y=CY+SC*.12;if(k==='C')hud.hand(x,CY+SC*.05,.85,u>.85,1);else{const d=DIR[k],q=ss(u,.55,1);hud.hand(x+d[0]*q*SC*.55,y-d[1]*q*SC*.55,.85,u>.35,1)}}
/* ---------- あそびかた ---------- */
const HOW=[{h:'光った ほうへ シュッ！',p:'輪が 小さくなって かさなったら、 その向きに 指を はらう。 画面の どこでも OK'},{h:'まんなかは トン！',p:'むらさきの まるが 出たら、 輪に あわせて 画面を タップ'},{h:'ぐるぐる まわして 上！',p:'円を かくほど 速く まわる。 輪が いっぱいに なったら、 上へ シュッ'},{h:'キメると なかまが ふえる',p:'大階段が なかまで いっぱいに。 失敗しても 曲は 最後まで つづきます'}];
function openHow(ret){G.ret=ret;G.mode='how';B.dataset.mode='how';stopPre();crew.forEach(c=>{c.on=false;c.g.visible=c.sd.visible=false});setLook(0);page(0)}
function page(i){G.page=i;const h=HOW[i];$('#hh').textContent=h.h;$('#hp').textContent=h.p;$('#hn span').textContent=i<3?'つぎへ':(G.ret==='play'?'おどる':'はじめる');$('#hb').style.visibility=i?'visible':'hidden';document.querySelectorAll('#dots i').forEach((d,k)=>d.classList.toggle('on',k===i));G.h0=G.db||0;G.hn=-1;G.hq=[];G.hs=null;G.cnt={};G.tried=0;lead.mv=null;lead.spin=null;G.crewN=0;crew.forEach(c=>{c.on=false;c.g.visible=c.sd.visible=false});$('#ht').textContent=i<3?'まねして やってみよう':'';$('#ht').className=''}
function try_(k){if(G.page===3)return;doMove(k,G.b,true,2);G.hold_=G.b+2;const ok=G.page===0?k!=='C':G.page===1?k==='C':true;if(ok){G.tried++;$('#ht').textContent=['','いいね！','その ちょうし！','バッチリ！'][Math.min(3,G.tried)];$('#ht').className='ok';say(['シュッ！','トン！','！'][G.page]||'！',W/2,Y(2.2),30,COL[k],.6);const[x,y]=tpos(k);G.pops.push({x,y,k,p:1,t0:G.tm})}}
function how(b,dt){const t=b-G.h0;lead.gt=0;G.en=.5;G.lv=.35;U.sec.value=1;const p=G.page;
 if(p<2){const n=Math.floor(t/2);if(n!==G.hn&&t>=0){G.hn=n;if(n>0){const k=p===0?'RLUD'[(n-1)%4]:'C';if(!(G.hold_>b)){doMove(k,b,true,2);const[x,y]=tpos(k);G.pops.push({x,y,k,p:1,t0:G.tm})}}}}
 else if(p===2){const u=t%8;const c=Math.floor(t/8);if(u<5){if(!G.hs||G.hs.c!==c)G.hs={c,f:0,turn:0,r:0,sg:1,need:5,acc:0,v:0};const q=G.hs;if(!P.size&&u>.4)circle(dt*Math.PI*2*2.1);const tv=Math.min(17,q.acc/Math.max(dt,.008))*q.sg;q.acc=0;q.v=mix(q.v,tv,1-Math.exp(-dt*7));lead.spin=q.v;ribs.forEach(r=>{r.pow=cl(Math.abs(q.v)/8);r.col.set(q.f>=1?COL.U:COL.S)})}else{lead.spin=null;if(G.hq[0]!==c&&u>5.5){G.hq[0]=c;doMove('X',b,true,3);const[x,y]=tpos('U');G.pops.push({x,y,k:'U',p:1,t0:G.tm});G.flash=.2}}}
 else{G.lv=cl(t/14)*.9+.1;G.en=.4+.6*cl(t/14);lead.gt=t>8?3:1;const n=Math.floor(t);if(n!==G.hn&&n>0){G.hn=n;if(G.crewN<MAXC)join(b);if(n%2===0)doMove('RLUDCU'[(n/2)%6],b,true,2)}}}
function howDraw(b,r){const t=b-G.h0,p=G.page,u=1-(t/2-Math.floor(t/2));if(p<2){if(p===0)for(const k of'LRUD'){const[x,y]=tpos(k);hud.pad(x,y,r,k,.28)}const n=Math.floor(t/2)+1,k=p===0?'RLUD'[(n-1)%4]:'C';if(G.hold_>b)return;const[x,y]=tpos(k);hud.note(x,y,p?r*1.25:r,k,u,0,b);demoHand(k,cl(1-u/.6))}
 else if(p===2&&!(G.hold_>b)){const q=t%8;if(q<5){const f=G.hs?.f||0;hud.spin(CX,CY,SC*.72,f,1,G.tm*4.5,cl(1-q/5));if(!P.size){const a=G.tm*11;hud.hand(CX+Math.cos(a)*SC*.34,CY+Math.sin(a)*SC*.34,.85,true)}}else if(q<5.6){const[x,y]=tpos('U');hud.note(x,y,r,'U',cl((5.5-q)/.5)*.4,0,b);demoHand('U',(q-5)/.6)}}}
/* ---------- 画面 ---------- */
function setLook(i){world.setLook(i);const L=LOOKS[i];LT.lit.value.setRGB(...L.lit);LT.sh.value.setRGB(...L.sh);LT.rimA.value.set(L.rim[0]);LT.rimB.value.set(L.rim[1])}
const stopPre=()=>{if(G.pre){A.stop();G.pre=false}clearTimeout(G.pt)};
function title(){stopPre();A.stop();pick7(false);if(G.late)mkCrew();G.mode='title';B.dataset.mode='title';lead.hold=null;lead.spin=null;lead.mv=null;lead.yaw=0;G.words=[];G.pops=[];G.cnt={};G.titleT=0;crewTitle();ui()}
function crewTitle(){crew.forEach((c,i)=>{c.on=i<9;c.ev=[];c.jb=-99;c.hold=null;c.mv=null;c.spin=null;c.g.visible=c.sd.visible=c.on;c.face(i%3?0:1)});G.crewN=9}
function ui(){SONGS.forEach((s,i)=>{const e=$('#s'+i);e.classList.toggle('on',i===G.song);e.setAttribute('aria-pressed',i===G.song);const st=mem.get('best.'+s.id+'.'+G.lvl,null);e.querySelector('.st').textContent=st?'★'.repeat(st.s)+'☆'.repeat(3-st.s):'';});[0,1,2].forEach(i=>{$('#l'+i).classList.toggle('on',i===G.lvl);$('#l'+i).setAttribute('aria-pressed',i===G.lvl)});$('#chn').textContent=CAST[G.ch].n;CAST.forEach((c,i)=>{const e=$('#c'+i);e.classList.toggle('on',i===G.ch);e.setAttribute('aria-pressed',i===G.ch)});setLook(G.song)}
async function selSong(i){const same=G.song===i&&G.pre;G.song=i;mem.set('song',i);ui();G.flash=.25;if(same)return;stopPre();const my=G.tok=(G.tok||0)+1;try{G.D=await getSong(i);await A.init();await A.load(SONGS[i].id,G.D);if(my!==G.tok||G.mode!=='title')return;A.fade(0,.001);A.gain('base',1);A.gain('lead',1);A.gain('rich',1);A.play(16*4*spb(),1);A.fade(.75,.15);G.pre=true;G.kp=0;G.pt=setTimeout(()=>{A.fade(0,.4);G.pt=setTimeout(()=>{stopPre()},1400)},16000*(120/G.D.bpm))}catch(e){}}
async function start(){if(G.busy)return;G.busy=true;const go=$('#go');G.tok=(G.tok||0)+1;const old=go.innerHTML;go.innerHTML='<span>よみこみ中…</span>';$('#err').textContent='';try{stopPre();const i=G.song;G.D=await getSong(i);await A.init();await A.load(SONGS[i].id,G.D);if(!mem.get('seen',false)){go.innerHTML=old;G.busy=false;mem.set('seen',true)}
  setLook(i);reset();hudN();G.mode='play';B.dataset.mode='play';A.fade(1,.01);A.gain('base',1);A.gain('lead',1);A.gain('rich',.35);G.rg=-1;A.play(-.9,1);G.sec='I';G.cut=true;try{G.wl=await navigator.wakeLock?.request('screen')}catch{}}catch(e){console.error(e);$('#err').textContent='曲を よみこめませんでした。もういちど おしてください';if(G.mode!=='title')title()}go.innerHTML=old;G.busy=false}
function pause(){if(G.mode!=='play')return;A.stop();G.mode='pause';B.dataset.mode='pause'}
function resume(){const b=Math.max(-1,Math.floor(G.b/4)*4-4);if(G.spin){G.spin=null;lead.spin=null}G.free=null;for(const n of G.notes)if(n.b>=G.b-.01&&n.s!==0){n.s=0;n.st=0}G.notes.forEach(n=>{if(n.b<G.b&&!n.s)n.s=1;if(n.k==='S'&&n.b+n.d>G.b){n.s=0;n.st=0}});G.kp=0;while(G.D.kicks[G.kp]<b)G.kp++;G.i=0;crew.forEach(c=>c.ev=[]);A.play(b*spb(),1);A.fade(1,.05);G.mode='play';B.dataset.mode='play'}
function result(){const pct=cl(G.pts/G.N),s=pct>=.9?3:pct>=.7?2:pct>=.4?1:0;G.endRich=Math.max(.35,G.rich);G.mode='result';B.dataset.mode='result';A.stop();G.db=0;lead.ev=[];lead.mv=null;crew.forEach((c,i)=>{c.jb=-99;c.ev=[];c.mv=null;c.hold=null;c.face(1)});G.fb=0;G.wl?.release?.();const k='best.'+SONGS[G.song].id+'.'+G.lvl,old=mem.get(k,null);const nw=!old||pct>old.p;if(nw&&!G.auto)mem.set(k,{p:pct,s});
 $('#rs').innerHTML=[0,1,2].map(i=>`<i class="${i<s?'on':''}" style="animation-delay:${.25+i*.22}s">★</i>`).join('');$('#rt').textContent=s===3?'さいこうの ダンス！':s===2?'いい ノリ！':s===1?'ナイスダンス！':'さいごまで おどった！';$('#rk').textContent=G.perf;$('#rm').textContent=G.max;$('#rn').textContent=G.crewN;$('#rw').textContent=old&&nw?'じこベスト こうしん！':G.crewN===MAXC?'なかまが 全員 そろった！':`あと ${MAXC-G.crewN}人で 全員 そろうよ`;[0,1,2].forEach(i=>i<s&&setTimeout(()=>G.mode==='result'&&A.star(i),350+i*220))}
/* ---------- 音あわせ ---------- */
let cal={};const CB=.6,calB=()=>((A.ctx.currentTime-cal.t0)-A.lat)/CB;
async function openCal(){stopPre();await A.init();A.fade(1,.01);G.mode='cal';B.dataset.mode='cal';cal={t0:A.ctx.currentTime+.8,n:0,e:[]};$('#ct').textContent='音に あわせて タップ';$('#cs').textContent='8回';clearInterval(cal.iv);cal.iv=setInterval(()=>{if(G.mode!=='cal')return clearInterval(cal.iv);while(cal.t0+cal.n*CB<A.ctx.currentTime+.25){A.tick(cal.t0+cal.n*CB,cal.n%4===0);cal.n++}},50)}
function calTap(ts){A.sync();const t=ts/1000+A.o-cal.t0-A.lat;let e=t-Math.round(t/CB)*CB;if(Math.abs(e)>.27)return;cal.e.push(e);const n=8-cal.e.length;$('#cs').textContent=n>0?n+'回':'';if(n<=0){const a=cal.e.slice(2).sort((x,y)=>x-y);A.off=cl((a[2]+a[3])/2,-.1,.3);try{localStorage.setItem('odoriba.off',A.off)}catch{}G.adj=0;clearInterval(cal.iv);$('#ct').textContent='あわせました！';setTimeout(()=>G.mode==='cal'&&title(),900)}}
/* ---------- ボタン ---------- */
const on=(s,f)=>$(s).addEventListener('click',e=>{f(e)});
SONGS.forEach((s,i)=>on('#s'+i,()=>selSong(i)));[0,1,2].forEach(i=>on('#l'+i,()=>{G.lvl=i;mem.set('lvl',i);ui()}));
on('#go',start);on('#hw',()=>openHow('title'));on('#cl',openCal);on('#cx',()=>{clearInterval(cal.iv);title()});on('#pz',pause);on('#re',resume);on('#rr',()=>{title();start()});on('#qt',title);on('#ag',()=>{title();start()});on('#bk',title);
// 主役を えらぶ
function pick7(o){for(const e of['#title','#title .bt'])$(e).classList.toggle('pk',!!o)}
$('#cast .g').innerHTML=CAST.map((c,i)=>`<button id="c${i}"><img src="assets/icon_${c.id}.webp" alt="" width="72" height="72" loading="lazy"><b>${c.n}</b></button>`).join('');
on('#chb',()=>pick7(true));on('#cok',()=>pick7(false));
async function choose(i){const my=G.ct=(G.ct||0)+1;if(!D[i]){const e=$('#c'+i);e.classList.add('wait');try{D[i]=await loadDancer(CAST[i].id)}catch{$('#ce').textContent='よみこめませんでした。もういちど おしてください';return}finally{e.classList.remove('wait')}}if(my!==G.ct||G.mode!=='title')return;$('#ce').textContent='';G.ch=i;mem.set('ch',i);mkLead();mkCrew();title();pick7(true);lead.play(MV.U[0],G.b);G.flash=.25;world.spark(V.set(0,1,0),col.set(COL.U),40,3.5)}
CAST.forEach((c,i)=>on('#c'+i,()=>choose(i)));
on('#hn',()=>{if(G.page<3)page(G.page+1);else{mem.set('seen',true);title()}});on('#hb',()=>page(Math.max(0,G.page-1)));on('#hs',()=>{mem.set('seen',true);title()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play')pause();else if(G.mode==='title')stopPre()}});
/* ---------- はじまり ---------- */
(async()=>{// はじめは リコ・ガク・いまの主役だけ。ほかの人は 画面が出てから 1人ずつ読みこむ
D=[];await Promise.all([0,1].map(async i=>{D[i]=await loadDancer(CAST[i].id)}));if(!D[G.ch])try{D[G.ch]=await loadDancer(CAST[G.ch].id)}catch{G.ch=0}
await Promise.all([document.fonts.load('30px Dela','キメ'),document.fonts.load('20px Biz','あ')]).catch(()=>{});ribs=[0,1,2,3].map(()=>new Ribbon(scene));mkLead();mkCrew();G.D=await getSong(G.song).catch(()=>null);crew.forEach(c=>c.g.visible=true);world.sets.forEach(s=>s.visible=true);R.compile(scene,cam);G.cut=true;if(mem.get('seen',false))title();else openHow('first');requestAnimationFrame(frame);(async()=>{for(let i=2;i<CAST.length;i++)if(!D[i])try{D[i]=await loadDancer(CAST[i].id)}catch{}G.late=true;if(G.mode==='title'){mkCrew();crewTitle()}G.all=true})();if(TEST)window.G=Object.assign(G,{tick,A,world,U,ld:()=>lead,crew:()=>crew,press,circle,title,start,openHow,page,result,reset,getSong,scene,cam,setLook,R,mkLead,mkCrew,T,post,size,tpos,Dancer,D3:D,MV})})();
