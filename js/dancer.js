// ダンサー: 骨・見た目・体の動き
import * as T from '../lib/three.js';
import {N,MV,groove,mirMove,IX} from './moves.js';
T.ColorManagement.enabled=false;
/* ---------- 色 ---------- 0肌 1髪 2上着 3さし色 4中 5ズボン 6線 7くつ 8底 9小物 10光 11黒 */
const pal=(...a)=>a.map(h=>new T.Color(h));
export const PALS={riko:[
 pal('#ffd3b8','#ff4f86','#ffc91f','#ff5a3c','#222','#3a2f8f','#7df0ff','#ffffff','#ffffff','#38d6ff','#aef6ff','#2a1c4a'),
 pal('#ffd9c4','#3d57e0','#ff6fae','#ffe14a','#222','#23265c','#ffe14a','#ffe14a','#ffffff','#ffffff','#fff3a0','#1c1a44'),
 pal('#e8a981','#3a1d52','#27c7a4','#fff2d8','#222','#f2e9ff','#ff5a8a','#ff5a8a','#ffffff','#ffb03a','#ffe6a0','#33215c'),
 pal('#ffe0cf','#f7f3ff','#8a5cff','#23e0d0','#222','#24204f','#c9a8ff','#23e0d0','#ffffff','#ff5fb0','#ffc0e4','#241a4a'),
 pal('#c98660','#1f1730','#ff7a30','#ffffff','#222','#1d4a7a','#ffffff','#ffffff','#ffd23c','#19d0ff','#aef0ff','#1a1530')],
gaku:[
 pal('#e9a77c','#2a2342','#19b8b0','#0d5f78','#222','#26264e','#ffd23c','#ff5a3c','#ffffff','#ff5a3c','#ffe45c','#1c1838'),
 pal('#ffd0b0','#f0a020','#f04870','#7a1d50','#222','#2b3a78','#ffffff','#ffffff','#ffffff','#3a6cff','#a8d4ff','#1a1c44'),
 pal('#a8683f','#17121f','#f5f0ff','#7a5cff','#222','#3b2b8a','#40f0c8','#7a5cff','#ffffff','#ffc21f','#fff0a0','#2a1c5a'),
 pal('#ffdcc6','#5c3a2a','#5a8cff','#ffffff','#222','#1f2a50','#ff7ab0','#ff7ab0','#ffffff','#ffffff','#ffc6e0','#20264e'),
 pal('#d9925f','#3b2140','#ffab2e','#c43a1a','#222','#3a2030','#ffe9b0','#2a2342','#ffffff','#27c06a','#c6ffd0','#2a1420')]};
for(const k of['ojisan','trainer','parka','jersey','shirt'])PALS[k]=PALS.riko;
// 主役の 名前・画面での大きさ・ふちの光（リコ・ガクと 背をそろえる）
export const CAST=[{id:'riko',n:'リコ'},{id:'gaku',n:'ガク'},{id:'ojisan',n:'スーツ',size:1.1,rim:1.25},{id:'trainer',n:'トレーナー',size:1.08},{id:'parka',n:'パーカー',size:1.02},{id:'jersey',n:'ジャージ',size:.98},{id:'shirt',n:'ワイシャツ',size:1.1}];
/* ---------- 見た目（トゥーン） ---------- */
export const L={key:{value:new T.Vector3(.35,.75,.6).normalize()},lit:{value:new T.Color(1,1,1)},sh:{value:new T.Color(.45,.4,.8)},rimA:{value:new T.Color(.2,.9,1)},rimB:{value:new T.Color(1,.2,.7)},rimK:{value:1},amb:{value:1}};
// 骨の行列に 立ち位置と大きさが もう入っているので、modelMatrix は かけない（かけると 位置が2倍になって 階段からうく）
const VS=(o)=>`
#include <skinning_pars_vertex>
attribute float pid;attribute vec2 fuv;
varying vec3 vN,vP;varying vec2 vU;flat varying int vI;
uniform float ow,refl,tx;
void main(){vec3 transformed=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec3 n=normalize(objectNormal);vec4 w=vec4(transformed,1.);vI=int(pid+.5);vU=fuv;
${o?'float d=length(cameraPosition-w.xyz);w.xyz+=n*(vI==5&&tx>.5?0.:ow)*(.35+d*.17);if(tx>.5)w.xyz+=(w.xyz-cameraPosition)/d*.013;':''}
if(refl>.5){w.y=-w.y;n.y=-n.y;}
vN=n;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`precision highp float;varying vec3 vN,vP;varying vec2 vU;flat varying int vI;uniform vec3 pal[12];uniform sampler2D face;uniform vec2 fo;uniform vec3 key,lit,sh,rimA,rimB;uniform float rimK,amb,refl,glow,dim,tx,rm;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);vec3 c=pal[vI];
if(tx>.5){c=texture2D(face,vU).rgb;if(dot(n,v)<-.25)n=-n;}
if(vI==0&&vU.x>-1.&&vN.z>-9.){vec2 u=clamp(vU,0.,1.);if(vU.x>.02&&vU.x<.98&&vU.y>.02&&vU.y<.98){vec4 t=texture2D(face,u*.5+fo);c=c*(1.-t.a)+t.rgb;}}
float d=dot(n,key);if(vI==0&&vU.x>-1.)d=max(d*.75+.16,(n.y<-.55?-1.:.0));float a=smoothstep(-.02,.06,d)*.62+smoothstep(.42,.52,d)*.38;
vec3 s=c*sh*(.8+.2*n.y);vec3 o=mix(s,c*lit,a*.92+.08)*amb;
float f=1.-max(dot(n,v),0.);float r=smoothstep(.52,.66,f);float sd=n.x;
o+=(rimA*smoothstep(-.1,.5,-sd)+rimB*smoothstep(-.1,.5,sd))*r*rimK*(vI==0?.55:.9)*rm;
vec3 h=normalize(key+v);float sp=pow(max(dot(n,h),0.),40.);if(vI==1||vI==8||vI==9)o+=smoothstep(.35,.45,sp)*.35*lit;
if(vI==10)o=c*(1.1+glow);
o*=dim;
if(refl>.5)o*=.62*smoothstep(-1.5,.05,vP.y);
gl_FragColor=vec4(o,1.);}`;
const FO=`uniform vec3 oc;uniform float refl;void main(){gl_FragColor=vec4(oc,1.);}`;
const GH=`varying vec3 vN,vP;uniform vec3 gc;uniform float ga;void main(){vec3 v=normalize(cameraPosition-vP);float f=1.-abs(dot(normalize(vN),v));gl_FragColor=vec4(gc*(.25+1.1*f*f)*ga,1.);}`;
const DATA={};
const JOBS={};
export const loadDancer=(name)=>JOBS[name]??=load1(name).catch(e=>{delete JOBS[name];throw e});
async function load1(name,url='assets/'){
 const rs=await fetch(url+name+'.bin');if(!rs.ok)throw Error(name);const ab=await rs.arrayBuffer(),n=new DataView(ab).getUint32(0,true),M=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,n))),o=4+n;
 const geos=M.lods.map(l=>{const g=new T.BufferGeometry(),A=(C,k,c,it,nz)=>new T.BufferAttribute(new C(ab.slice(o+l[k],o+l[k]+c*it*C.BYTES_PER_ELEMENT)),it,nz);
  const p=new Int16Array(ab.slice(o+l.pos,o+l.pos+l.nv*6)),fp=new Float32Array(p.length);for(let i=0;i<p.length;i++)fp[i]=p[i]/16000;g.setAttribute('position',new T.BufferAttribute(fp,3));
  const q=new Int16Array(ab.slice(o+l.uv,o+l.uv+l.nv*4)),fq=new Float32Array(q.length);for(let i=0;i<q.length;i++)fq[i]=q[i]/16000;g.setAttribute('fuv',new T.BufferAttribute(fq,2));
  const r=new Int8Array(ab.slice(o+l.nor,o+l.nor+l.nv*3)),fr=new Float32Array(r.length);for(let i=0;i<r.length;i++)fr[i]=r[i]/127;g.setAttribute('normal',new T.BufferAttribute(fr,3));
  g.setAttribute('skinIndex',A(Uint8Array,'j',l.nv,4));g.setAttribute('skinWeight',A(Uint8Array,'w',l.nv,4,true));g.setAttribute('pid',new T.BufferAttribute(new Float32Array(new Uint8Array(ab,o+l.pid,l.nv)),1));g.setIndex(A(Uint16Array,'idx',l.nf*3,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),3);return g});
 const tex=await new T.TextureLoader().loadAsync(url+'face_'+name+'.webp');tex.premultiplyAlpha=!M.tex;if(M.tex)tex.flipY=false;tex.generateMipmaps=true;tex.anisotropy=4;tex.colorSpace=T.NoColorSpace;
 return DATA[name]={name,bones:M.bones,geos,tex,tx:M.tex||0,an:M.an??.09,toe:M.toe??.115,tip:M.tip&&new T.Vector3(...M.tip),...CAST.find(c=>c.id===name),inv:M.bones[0][3]?M.bones.map(b=>new T.Matrix4().fromArray(b[3])):null}}
/* ---------- 計算の道具 ---------- */
const v3=()=>new T.Vector3(),q4=()=>new T.Quaternion();
const _e=new T.Euler(),_m=new T.Matrix4(),X=v3(),Y=v3(),Z=v3();
const eu=(q,yaw,pit,rol)=>q.setFromEuler(_e.set(pit,yaw,rol,'YXZ'));
function basis(q,dir,nrm){X.copy(dir).normalize();Z.copy(nrm).addScaledVector(X,-nrm.dot(X)).normalize();Y.crossVectors(Z,X);return q.setFromRotationMatrix(_m.makeBasis(X,Y,Z))}
const OM=new Float32Array(N).fill(25),ZE=new Float32Array(N).fill(.68);
for(let i=14;i<32;i++){OM[i]=24;ZE[i]=.60}for(let i=32;i<44;i++){OM[i]=27;ZE[i]=.95}for(let i=9;i<12;i++){OM[i]=19;ZE[i]=.6}OM[1]=26;ZE[1]=.72;
export class Dancer{
 constructor(D,o={}){this.D=D;this.g=new T.Group();this.lod=o.lod||0;const B=D.bones;this.id={};
  this.bones=B.map((b,i)=>{const k=new T.Bone();k.name=b[0];this.id[b[0]]=i;return k});this.rest=B.map(b=>new T.Vector3(...b[2]));
  B.forEach((b,i)=>{const p=this.rest[i].clone();if(b[1]>=0){p.sub(this.rest[b[1]]);this.bones[b[1]].add(this.bones[i])}this.bones[i].position.copy(p)});
  this.root=new T.Group();this.root.add(this.bones[0]);this.g.add(this.root);this.g.updateMatrixWorld(true);
  this.skel=new T.Skeleton(this.bones,D.inv||undefined);this.size=D.size||1;this.g.scale.setScalar(this.size);this.wq=B.map(()=>q4());this.wp=this.rest.map(r=>r.clone());
  const u=this.u={pal:{value:PALS[D.name][o.pal||0]},face:{value:D.tex},fo:{value:new T.Vector2(0,.5)},tx:{value:D.tx},rm:{value:D.rim||1},ow:{value:D.tx?.0048:.0062},refl:{value:0},glow:{value:0},dim:{value:1},oc:{value:new T.Color(.07,.03,.16)},key:L.key,lit:L.lit,sh:L.sh,rimA:L.rimA,rimB:L.rimB,rimK:L.rimK,amb:L.amb};
  const mk=(vs,fs,ex={},uu=u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:uu,...ex});
  const add=(mat,ord=0)=>{const m=new T.SkinnedMesh(D.geos[this.lod],mat);m.frustumCulled=false;m.bind(this.skel,new T.Matrix4());m.bindMode='detached';m.renderOrder=ord;this.g.add(m);return m};
  this.mesh=add(mk(VS(0),FS,D.tx?{side:T.DoubleSide}:{}));if(o.outline!==false)this.ol=add(mk(VS(1),FO,{side:T.BackSide}));
  if(o.refl){this.rf=add(mk(VS(0),FS,{side:D.tx?T.DoubleSide:T.BackSide},{...u,refl:{value:1}}),-5)}
  this.x=new Float32Array(MV.neutral);this.v=new Float32Array(N);this.tg=new Float32Array(N);this.ev=[];this.mv=null;this.gt=0;this.amp=1;this.jy=0;this.yaw=0;this.yawV=0;this.pit=0;this.k=1;this.delay=o.delay||0;this.count=0;
  this.hair=[0,1,2,3].map(()=>({p:v3(),o:v3()}));this.hasHair=D.name==='riko'||!!D.tip;this.f2=['L','R'].map(s=>this.id['fing2'+s]);this.coat=this.id.coatFL!==undefined;this.hInit=false;this.ends={L:v3(),R:v3(),lf:v3(),rf:v3(),c:v3(),h:v3()};
  this.C=['L','R'].map(s=>{const r=this.rest,i=this.id,S=r[i['arm'+s]],E=r[i['fore'+s]],W=r[i['hand'+s]],H=r[i['leg'+s]],K=r[i['shin'+s]],F=r[i['foot'+s]];
   const ad=W.clone().sub(S).normalize(),an=v3().crossVectors(ad,new T.Vector3(0,0,-1)),ld=new T.Vector3(0,-1,0),ln=v3().crossVectors(ld,new T.Vector3(0,0,1));
   return{s,sx:Math.abs(S.x),la:E.distanceTo(S),lb:W.distanceTo(E),l1:K.distanceTo(H),l2:F.distanceTo(K),arq:basis(q4(),ad,an).invert(),lq1:basis(q4(),K.clone().sub(H),ln).invert(),lq2:basis(q4(),F.clone().sub(K),ln).invert(),ad}});
 }
 set pal(i){this.u.pal.value=PALS[this.D.name][i]}
 face(i){this.u.fo.value.set((i%2)*.5,i<2?.5:0)}
 // move を 拍 b から はじめる
 play(mv,b){this.mv=mv;this.mb=b;this.kI=-1;if(mv.turn)this.turnFrom={b:b,d:mv.turn};if(mv.flip)this.flipB=b}
 queue(mv,b){this.ev.push([b+this.delay,mv])}
 pose(p,om){this.hold=p;this.om=om}
 update(dt,b,spb){const x=this.x,v=this.v,tg=this.tg;
  while(this.ev.length&&b>=this.ev[0][0]){const e=this.ev.shift();this.play(e[1],e[0])}
  let om=1;this.jy=0;this.pit=0;let yawAdd=0;
  if(this.hold){tg.set(this.hold);if(this.breath){tg[1]-=.012*Math.sin(b*3.1)}}
  else{groove(tg,b+.045/spb-this.delay*.5+(this.ph||0),this.gt,this.amp);
   if(this.wind){const k=this.wind.k;tg[0]+=this.wind.x*k;tg[1]+=this.wind.y*k;tg[8]+=this.wind.x*-2.2*k;tg[7]+=this.wind.p*k}
   const m=this.mv;if(m){const t=b-this.mb;if(t>m.len)this.mv=null;else{let i=0;while(i+1<m.k.length&&t>=m.k[i+1][0])i++;const out=m.len-t,w=out<.35?out/.35:1,p=m.k[i][1];const bn=.03*(.5+.5*Math.cos(Math.PI*2*b));for(let j=0;j<44;j++)tg[j]+=(p[j]-tg[j])*w;if(t>.4)tg[1]-=bn*w;om=(m.k[i][2]||28)/25;
     if(m.jump){const u=(t-m.jump[0])/m.jump[2];if(u>0&&u<1)this.jy=4*m.jump[1]*u*(1-u)*(1-.12*u)}
     if(m.turn){const u=Math.min(1,t/.72);yawAdd=m.turn*Math.PI*2*(1-(1-u)**2.2);if(u>=1)yawAdd=0}
     if(m.flip){const u=Math.min(1,Math.max(0,(t-.06)/.86));const e=u*u*(3-2*u)*.6+u*.4;this.pit=-Math.PI*2*e;if(u>=1)this.pit=0}}}}
  if(this.spin!==undefined&&this.spin!==null){const s=this.spin,q=Math.min(1,s/9),a=MV.spin[0],c=MV.spin[1];for(let j=0;j<44;j++)tg[j]=a[j]+(c[j]-a[j])*q;this.yawV+=(s-this.yawV)*Math.min(1,dt*9);this.yaw+=this.yawV*dt}
  else if(this.yaw){const t=Math.round(this.yaw/(Math.PI*2)+(this.yawV>2?.35:this.yawV<-2?-.35:0))*Math.PI*2;this.yaw+=(t-this.yaw)*Math.min(1,dt*13);if(Math.abs(t-this.yaw)<.01)this.yaw=0;this.yawV*=.8}
  this.Y=this.yaw+yawAdd+(this.base||0);
  const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let s=0;s<n;s++)for(let i=0;i<44;i++){const w=OM[i]*om;v[i]+=((tg[i]-x[i])*w*w-2*ZE[i]*w*v[i])*h;x[i]+=v[i]*h}
  this.solve(dt)}
 snap(){this.x.set(this.tg);this.v.fill(0);this.hInit=false}
 solve(dt){const x=this.x,id=this.id,wq=this.wq,wp=this.wp,r=this.rest,O=IX;
  // 足のとどく高さに こしを合わせる
  const lift=i=>Math.min(.10,Math.hypot(this.v[i],this.v[i+1])*.032);
  const hq=eu(q4_0,x[3],x[4],x[5]);const feet=[[32,1,'L'],[38,-1,'R']];let hy=x[1];
  const F=this._F??=[v3(),v3()],FP=this._P??=[0,0];
  feet.forEach(([o],k)=>{const he=x[o+3];const yw=x[o+2];const li=lift(o);F[k].set(x[o]-Math.sin(yw)*0,this.D.an+x[o+4]+li+Math.sin(Math.max(0,he))*this.D.toe,x[o+1]+(1-Math.cos(he))*this.D.toe);FP[k]=he+li*3});
  const top=r[0].y+hy;let lim=9;feet.forEach(([o,s,n],k)=>{A1.copy(r[id['leg'+n]]).sub(r[0]).applyQuaternion(hq);const dx=x[0]+A1.x-F[k].x,dz=x[2]+A1.z-F[k].z,L=this.C[k].l1+this.C[k].l2-.006,hh=L*L-dx*dx-dz*dz;lim=Math.min(lim,F[k].y+Math.sqrt(Math.max(.02,hh))-A1.y)});
  const py=Math.min(top,lim);wp[0].set(x[0],py,x[2]);wq[0].copy(hq);
  // せなか
  const c1=eu(q4_1,x[6]*.5,x[7]*.5,x[8]*.5);wq[1].copy(hq).multiply(c1);wq[2].copy(wq[1]).multiply(c1);
  const off=(i,p)=>wp[i].copy(r[i]).sub(r[p]).applyQuaternion(wq[p]).add(wp[p]);off(1,0);off(2,1);off(3,2);
  const hd=eu(q4_2,x[9],x[10],x[11]);wq[4].identity().slerp(wq[2],.45).multiply(hd);wq[3].copy(wq[2]).slerp(wq[4],.45);off(4,3);
  // うで
  this.C.forEach((C,k)=>{const n=C.s,o=k?23:14,sg=k?-1:1,ci=id['clav'+n],ai=id['arm'+n],fi=ai+1,hi=ai+2,gi=ai+3;const sh=x[12+k];eu(q4_1,0,0,sg*(sh*.45+Math.max(0,x[o+1])*.22));wq[ci].copy(wq[2]).multiply(q4_1);off(ci,2);off(ai,ci);
   const AL=C.la+C.lb;A1.set(x[o],x[o+1],x[o+2]);let l=A1.length();const mx=.992;if(l>mx)A1.multiplyScalar(mx/l);if(l<.3)A1.multiplyScalar(.3/(l||1));
   A1.multiplyScalar(AL);
   // 肩はばと うでの長さが ちがっても、両手を合わせる位置は リコと同じにする
   {const u=sg*x[o],w=1-Math.min(1,Math.max(0,u/.6));A1.x+=sg*w*((.155+u*.485)-(C.sx+u*AL))}
   A1.applyQuaternion(wq[2]);const d=A1.length();A2.copy(A1).divideScalar(d);A3.set(x[o+3],x[o+4],x[o+5]).applyQuaternion(wq[2]);A3.addScaledVector(A2,-A3.dot(A2)).normalize();
   const ca=(C.la*C.la+d*d-C.lb*C.lb)/(2*C.la*d),a=Math.acos(Math.min(1,Math.max(-1,ca)));A4.copy(A2).multiplyScalar(Math.cos(a)).addScaledVector(A3,Math.sin(a));   // 上腕の向き
   A5.crossVectors(A2,A3);basis(wq[ai],A4,A5).multiply(C.arq);wp[fi].copy(wp[ai]).addScaledVector(A4,C.la);A4.copy(wp[ai]).add(A1).sub(wp[fi]).normalize();basis(wq[fi],A4,A5).multiply(C.arq);wp[hi].copy(wp[fi]).addScaledVector(A4,C.lb);
   // 手首: ひねり・まげ
   q4_1.setFromAxisAngle(C.ad,sg*x[o+7]*.9);wq[hi].copy(wq[fi]).multiply(q4_1);A6.set(0,0,1);q4_1.setFromAxisAngle(A6,-sg*x[o+6]*.9);wq[hi].multiply(q4_1);off(gi,hi);const f2=this.f2[k];q4_1.setFromAxisAngle(A6,-sg*x[o+8]*(f2?1.35:1.75));wq[gi].copy(wq[hi]).multiply(q4_1);if(f2){wq[f2].copy(wq[gi]).multiply(q4_1);off(f2,gi);wq[f2+1].copy(wq[f2]).multiply(q4_1);off(f2+1,f2)}});
  // あし
  this.C.forEach((C,k)=>{const n=C.s,o=k?38:32,sg=k?-1:1,li=id['leg'+n],si=li+1,fi=li+2,ti=li+3;off(li,0);const yw=x[o+2];A1.copy(F[k]).sub(wp[li]);let d=A1.length();const mx=C.l1+C.l2-.004;if(d>mx){A1.multiplyScalar(mx/d);d=mx}A2.copy(A1).divideScalar(d);const ky=yw+sg*x[o+5]*.8;A3.set(Math.sin(ky),.12,Math.cos(ky));A3.addScaledVector(A2,-A3.dot(A2)).normalize();
   const a=Math.acos(Math.min(1,Math.max(-1,(C.l1*C.l1+d*d-C.l2*C.l2)/(2*C.l1*d))));A4.copy(A2).multiplyScalar(Math.cos(a)).addScaledVector(A3,Math.sin(a));A5.crossVectors(A2,A3);basis(wq[li],A4,A5).multiply(C.lq1);wp[si].copy(wp[li]).addScaledVector(A4,C.l1);A4.copy(wp[li]).add(A1).sub(wp[si]).normalize();basis(wq[si],A4,A5).multiply(C.lq2);wp[fi].copy(wp[li]).add(A1);
   const p=FP[k];eu(wq[fi],yw,p,0);off(ti,fi);eu(wq[ti],yw,x[o+4]>.05?p*.6:Math.min(0,p),0)});
  // 上着のすそは 太ももに ついていく
  if(this.coat)['L','R'].forEach(n=>{const l=id['leg'+n];q4_1.copy(wq[0]).invert().multiply(wq[l]);A4.set(0,-1,0).applyQuaternion(q4_1);for(const f of[1,-1]){const c=id[(f>0?'coatF':'coatB')+n],w=f*A4.z>0?.72:.12;q4_2.identity().slerp(q4_1,w);wq[c].copy(wq[0]).multiply(q4_2);off(c,0)}});
  // 全体: ジャンプ・回転・宙返り
  const R=this.root;R.rotation.set(0,this.Y||0,0);R.position.set(0,this.jy,0);if(this.pit){q4_1.setFromAxisAngle(A6.set(1,0,0),this.pit);R.quaternion.multiply(q4_1);A1.set(0,.85,0);A2.copy(A1).applyQuaternion(R.quaternion);R.position.add(A1).sub(A2)}
  R.updateMatrix();this.g.updateMatrix();
  if(this.hasHair)this.hairStep(dt);
  // 骨に 入れる
  const B=this.D.bones,b=this.bones;for(let i=0;i<b.length;i++){const p=B[i][1];if(i>=id.hair1&&i<id.hair1+3&&!this.hasHair)continue;if(p<0){b[i].position.copy(wp[i]);b[i].quaternion.copy(wq[i])}else{q4_1.copy(wq[p]).invert();b[i].quaternion.copy(q4_1).multiply(wq[i])}}
  this.g.updateMatrixWorld(true);
  const E=this.ends,mw=this._mw??=new T.Matrix4();mw.multiplyMatrices(this.g.matrixWorld,R.matrix);E.L.copy(wp[id.fingL]).applyMatrix4(mw);E.R.copy(wp[id.fingR]).applyMatrix4(mw);E.lf.copy(wp[id.footL]).applyMatrix4(mw);E.rf.copy(wp[id.footR]).applyMatrix4(mw);E.c.copy(wp[2]).applyMatrix4(mw);E.h.copy(wp[4]).applyMatrix4(mw)}
 hairStep(dt){const h=this.hair,id=this.id,r=this.rest,wq=this.wq,wp=this.wp,i0=id.hair1,mw=HM.multiplyMatrices(this.g.matrix,this.root.matrix);const tip=this.D.tip||TIP;
  const R=[r[i0],r[i0+1],r[i0+2],tip];HQ.setFromRotationMatrix(HM2.extractRotation(mw));const sc=this.g.scale.x;
  A1.copy(R[0]).sub(r[id.head]).applyQuaternion(wq[id.head]).add(wp[id.head]).applyMatrix4(mw);h[0].p.copy(A1);q4_1.copy(HQ).multiply(wq[id.head]);
  if(!this.hInit){for(let i=1;i<4;i++){h[i].p.copy(R[i]).sub(R[0]).multiplyScalar(sc).applyQuaternion(q4_1).add(h[0].p);h[i].o.copy(h[i].p)}this.hInit=true;this.hdt=dt||.016}
  const f=Math.min(1.5,dt/(this.hdt||.016));this.hdt=Math.max(.001,dt);
  A6.set(wp[1].x,wp[1].y,wp[1].z).applyMatrix4(mw);
  for(let i=1;i<4;i++){A2.copy(h[i].p);A3.copy(h[i].p).sub(h[i].o).multiplyScalar(f*Math.pow(.05,dt));const m=.55;if(A3.length()>m)A3.setLength(m);h[i].o.copy(A2);h[i].p.add(A3);h[i].p.y-=7*dt*dt;
   A4.copy(R[i]).sub(R[i-1]).multiplyScalar(sc);const len=A4.length();A4.applyQuaternion(q4_1).add(h[i-1].p);h[i].p.lerp(A4,1-Math.exp(-dt*(i===1?16:i===2?6:3.5)));
   A5.copy(h[i].p).sub(h[i-1].p).setLength(len);h[i].p.copy(h[i-1].p).add(A5);
   A5.set(h[i].p.x-A6.x,0,h[i].p.z-A6.z);const q=A5.length(),mn=.21*sc;if(q<mn&&h[i].p.y<A6.y+.42*sc){A5.multiplyScalar((mn-q)/(q||1));h[i].p.add(A5)}}
  HQ.invert();for(let i=0;i<3;i++){A1.copy(h[i+1].p).sub(h[i].p).applyQuaternion(HQ).normalize();A2.copy(R[i+1]).sub(R[i]).normalize();q4_2.copy(wq[id.head]);A3.copy(A2).applyQuaternion(q4_2);wq[i0+i].setFromUnitVectors(A3,A1).multiply(q4_2)}}
 end(k){return this.ends[k]}
}
const q4_0=q4(),q4_1=q4(),q4_2=q4(),A1=v3(),A2=v3(),A3=v3(),A4=v3(),A5=v3(),A6=v3(),HQ=q4(),HM=new T.Matrix4(),HM2=new T.Matrix4(),TIP=new T.Vector3(0,1.252,-.414);
// 残像
export class Ghosts{constructor(scene,D,n=4){this.a=[];for(let i=0;i<n;i++){const bones=D.bones.map(()=>new T.Bone()),sk=new T.Skeleton(bones,D.inv||D.bones.map(b=>new T.Matrix4().makeTranslation(-b[2][0],-b[2][1],-b[2][2])));const m=new T.SkinnedMesh(D.geos[1],new T.ShaderMaterial({vertexShader:VS(1),fragmentShader:GH,uniforms:{ow:{value:.004},refl:{value:0},tx:{value:0},gc:{value:new T.Color()},ga:{value:0}},blending:T.AdditiveBlending,transparent:true,depthWrite:false}));m.bind(sk,new T.Matrix4());m.bindMode='detached';m.frustumCulled=false;m.visible=false;m.renderOrder=3;scene.add(m);this.a.push({m,bones,t:9})}this.i=0;this.scene=scene}
 dispose(){for(const g of this.a){this.scene.remove(g.m);g.m.material.dispose();g.m.skeleton.dispose()}}
 emit(d,col,k=1){const g=this.a[this.i++%this.a.length];g.bones.forEach((b,i)=>b.matrixWorld.copy(d.bones[i].matrixWorld));g.m.geometry=d.D.geos[1];g.m.material.uniforms.gc.value.copy(col);g.t=0;g.k=k;g.m.visible=true}
 update(dt){for(const g of this.a){g.t+=dt;const a=Math.max(0,1-g.t/.42);g.m.visible=a>0;g.m.material.uniforms.ga.value=a*a*.55*(g.k||1)}}}
export {mirMove,MV};
