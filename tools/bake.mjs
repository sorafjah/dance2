// threejs の GLB → オドリバ用の .bin（骨の並びはリコ・ガクと同じ）。 node tools/bake.mjs <threejs のフォルダ> <three と meshoptimizer がある node_modules>
import fs from 'fs';import {createRequire} from 'module';import path from 'path';import {pathToFileURL} from 'url';
const [,, SRC, NM]=process.argv,rq=createRequire(path.resolve(NM,'x.js'));
const T=await import(pathToFileURL(path.resolve(NM,'three/build/three.module.js')).href);
const {MeshoptSimplifier:MS}=await import(pathToFileURL(path.resolve(NM,'meshoptimizer/index.js')).href);await MS.ready;
const V=(x,y,z)=>new T.Vector3(x,y,z),LEG=.7705;
const BASE=['hips','spine','chest','neck','head','clavL','armL','foreL','handL','fingL','legL','shinL','footL','toeL','clavR','armR','foreR','handR','fingR','legR','shinR','footR','toeR','hair1','hair2','hair3'];
const PAR={hips:null,spine:'hips',chest:'spine',neck:'chest',head:'neck',hair1:'head',hair2:'hair1',hair3:'hair2'};
for(const s of'LR'){Object.assign(PAR,{['clav'+s]:'chest',['arm'+s]:'clav'+s,['fore'+s]:'arm'+s,['hand'+s]:'fore'+s,['fing'+s]:'hand'+s,['fing2'+s]:'fing'+s,['fing3'+s]:'fing2'+s,['leg'+s]:'hips',['shin'+s]:'leg'+s,['foot'+s]:'shin'+s,['toe'+s]:'foot'+s,['coatF'+s]:'hips',['coatB'+s]:'hips'})}
const UE={pelvis:'hips',root:'hips',spine_01:'spine',spine_02:'spine',spine_03:'chest',headphones:'chest',neck_01:'neck',Head:'head',hair_01:'hair1',hair_02:'hair2',hair_03:'hair3',hair_04:'hair3'};
for(const[a,b]of[['l','L'],['r','R']]){Object.assign(UE,{['clavicle_'+a]:'clav'+b,['upperarm_'+a]:'arm'+b,['lowerarm_'+a]:'fore'+b,['hand_'+a]:'hand'+b,['thigh_'+a]:'leg'+b,['calf_'+a]:'shin'+b,['foot_'+a]:'foot'+b,['ball_'+a]:'toe'+b,['ball_leaf_'+a]:'toe'+b});
 for(const f of['index','middle','ring','pinky'])['01','02','03','04_leaf'].forEach((n,i)=>UE[`${f}_${n}_${a}`]=(['fing','fing2','fing3','fing3'][i])+b);for(const n of['01','02','03','04_leaf'])UE[`thumb_${n}_${a}`]='hand'+b}
const JOB=[
 {out:'ojisan',file:'ojisan-game.glb',map:n=>n,extra:['coatFL','coatFR','coatBL','coatBR'],palmR:V(.801,-.356,-.481),tri:[15000,5000]},
 {out:'trainer',file:'trainer/trainer.glb',map:n=>UE[n],extra:['fing2L','fing3L','fing2R','fing3R'],palmR:V(0,-1,0),tri:[20000,5200],pos:{fingL:'middle_01_l',fing2L:'middle_02_l',fing3L:'middle_03_l',fingR:'middle_01_r',fing2R:'middle_02_r',fing3R:'middle_03_r',spine:'spine_01',hips:'pelvis',hair3:'hair_03',toeL:'ball_l',toeR:'ball_r'},hair:1}];
for(const J of JOB){
 const b=fs.readFileSync(path.join(SRC,J.file)),jl=b.readUInt32LE(12),G=JSON.parse(b.subarray(20,20+jl)),B=b.subarray(28+jl);
 const acc=i=>{const a=G.accessors[i],v=G.bufferViews[a.bufferView],n=a.count*{SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0);if(v.byteStride)throw'stride';const r=new C(new Uint8Array(B.subarray(o,o+n*C.BYTES_PER_ELEMENT)).buffer);if(a.normalized){const k={Int8Array:127,Uint8Array:255,Int16Array:32767,Uint16Array:65535}[C.name];return Float32Array.from(r,x=>x/k)}return r};
 const A=G.meshes[0].primitives[0],at=A.attributes,pos=acc(at.POSITION),nor=acc(at.NORMAL),uv=acc(at.TEXCOORD_0),jt=acc(at.JOINTS_0),wt=acc(at.WEIGHTS_0),idx=Uint32Array.from(acc(A.indices)),nv=pos.length/3,sk=G.skins[0],ib=acc(sk.inverseBindMatrices);
 const im=G.materials[0].pbrMetallicRoughness.baseColorTexture.index,iv=G.bufferViews[G.images[G.textures[im].source].bufferView];fs.writeFileSync(`/tmp/w/${J.out}.jpg`,B.subarray(iv.byteOffset,iv.byteOffset+iv.byteLength));
 const src={};sk.joints.forEach((n,i)=>src[G.nodes[n].name]=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(ib,i*16).invert()));
 const names=[...BASE,...J.extra],P={};for(const n of names){const k=J.pos?.[n]||Object.keys(src).find(s=>J.map(s)===n);P[n]=k?src[k].clone():P.head.clone().add(V(0,.1,-.1))}
 // 1) もとの姿勢 → 基準の姿勢（うで斜め下にまっすぐ、足まっすぐ）への 骨ごとの回転
 const Q={},R={},arc=(f,t)=>new T.Quaternion().setFromUnitVectors(f.clone().normalize(),t.clone().normalize());
 const frame=(x,n)=>{const X=x.clone().normalize(),Z=n.clone().addScaledVector(X,-n.dot(X)).normalize(),Y=V().crossVectors(Z,X);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z))};
 const id=new T.Quaternion();
 for(const n of names)Q[n]=id;
 for(const s of'LR'){const k=s==='L'?1:-1,d=V(k*.7,-.714,0),p=V(-k*.714,-.7,0),q=J.palmR.clone();if(s==='L')q.x*=-1;const tip=J.pos?'fing2':'fing';
  Q['arm'+s]=arc(P['fore'+s].clone().sub(P['arm'+s]),d);const f0=arc(P['hand'+s].clone().sub(P['fore'+s]),d),h=frame(d,p).multiply(frame(P['fing'+s].clone().sub(P['hand'+s]),q).invert());
  const rel=h.clone().multiply(f0.clone().invert());Q['fore'+s]=id.clone().slerp(rel,.5).multiply(f0);for(const n of['hand','fing','fing2','fing3'])Q[n+s]=h;
  const g=V(k*.012,-1,.0);Q['leg'+s]=arc(P['shin'+s].clone().sub(P['leg'+s]),g);Q['shin'+s]=arc(P['foot'+s].clone().sub(P['shin'+s]),g);const t=P['toe'+s].clone().sub(P['foot'+s]);Q['foot'+s]=Q['toe'+s]=new T.Quaternion().setFromAxisAngle(V(0,1,0),-Math.atan2(t.x,t.z))}
 for(const n of names){const p=PAR[n];R[n]=p?P[n].clone().sub(P[p]).applyQuaternion(Q[p]).add(R[p]):P[n].clone()}
 const leg=R.legL.distanceTo(R.shinL)+R.shinL.distanceTo(R.footL),S=LEG/leg,an=P.footL.y*S,dy=an-R.footL.y*S,low={};
 const bones=names.map(n=>{const r=R[n].clone().multiplyScalar(S);r.y+=dy;r.x=+r.x.toFixed(5);r.y=+r.y.toFixed(5);r.z=+r.z.toFixed(5);
  // 頂点(もとの姿勢) → 骨から見た位置
  const m=new T.Matrix4().compose(V(),Q[n],V(S,S,S)).multiply(new T.Matrix4().makeTranslation(-P[n].x,-P[n].y,-P[n].z));return[n,PAR[n]?names.indexOf(PAR[n]):-1,r.toArray(),m.elements.map(x=>+x.toFixed(6))]});
 // 2) 骨の重みを まとめる
 const ji=sk.joints.map(n=>names.indexOf(J.map(G.nodes[n].name))),nj=new Uint8Array(nv*4),nw=new Uint8Array(nv*4);
 for(let i=0;i<nv;i++){const m={};for(let k=0;k<4;k++){const w=wt[i*4+k];if(w>0){const j=ji[jt[i*4+k]];if(j<0)throw'joint';m[j]=(m[j]||0)+w}}const e=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,4),t=e.reduce((a,x)=>a+x[1],0);let l=255;e.forEach(([j,w],k)=>{const q=k===e.length-1?l:Math.min(l,Math.round(w/t*255));l-=q;nj[i*4+k]=+j;nw[i*4+k]=q})}
 let tip=null;if(J.hair){let far=0;const h=names.indexOf('hair3');for(let i=0;i<nv;i++)if(nj[i*4]===h&&nw[i*4]>200){const v=V(pos[i*3],pos[i*3+1],pos[i*3+2]);if(v.distanceTo(P.hair3)>far){far=v.distanceTo(P.hair3)}}const d=src.hair_04.clone().sub(src.hair_03).setLength(far*.9).add(P.hair3).multiplyScalar(S);d.y+=dy;tip=d.toArray()}
 // 3) 面をへらす
 const at7=new Float32Array(nv*5);for(let i=0;i<nv;i++){at7.set(nor.subarray(i*3,i*3+3),i*5);at7.set(uv.subarray(i*2,i*2+2),i*5+3)}
 const chunks=[],lods=[];let off=0;const put=a=>{const u=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;chunks.push(u);off+=u.length;const p=(4-off%4)%4;if(p){chunks.push(Buffer.alloc(p));off+=p}return o};
 // 顔の正面と えりもとは ふちどりを ぬく（目・口・シャツが 黒くつぶれるため）
 const hb0=names.indexOf('head'),noLine=v=>nor[v*3+2]>.12&&((nj[v*4]===hb0&&Math.abs(pos[v*3])<.085)||(J.out==='ojisan'&&Math.abs(pos[v*3])<.11&&pos[v*3+1]>1.2));
 for(const t of J.tri){let ix=idx,er=0;if(idx.length>t*3)[ix,er]=MS.simplifyWithAttributes(idx,pos,3,at7,5,[.35,.35,.35,.6,.6],null,t*3,.05,[]);
  const re=new Map(),out=new Uint16Array(ix.length);ix.forEach((v,i)=>{if(!re.has(v))re.set(v,re.size);out[i]=re.get(v)});const n=re.size,p=new Int16Array(n*3),u=new Int16Array(n*2),o=new Int8Array(n*3),j=new Uint8Array(n*4),w=new Uint8Array(n*4),pid=new Uint8Array(n).fill(4);
  for(const[v,k]of re){for(let c=0;c<3;c++){p[k*3+c]=Math.round(pos[v*3+c]*16000);o[k*3+c]=Math.round(nor[v*3+c]*127)}if(noLine(v))pid[k]=5;for(let c=0;c<2;c++)u[k*2+c]=Math.round(uv[v*2+c]*16000);for(let c=0;c<4;c++){j[k*4+c]=nj[v*4+c];w[k*4+c]=nw[v*4+c]}}
  lods.push({nv:n,nf:out.length/3,pos:put(p),uv:put(u),nor:put(o),j:put(j),w:put(w),pid:put(pid),idx:put(out)});console.log(J.out,'lod',n,out.length/3,er)}
 let h=JSON.stringify({bones,lods,tex:1,an:+an.toFixed(4),toe:+(bones[13][2][2]-bones[12][2][2]).toFixed(4),tip});while(Buffer.byteLength(h)%4)h+=' ';const hb=Buffer.from(h),l=Buffer.alloc(4);l.writeUInt32LE(hb.length);
 fs.writeFileSync(`assets/${J.out}.bin`,Buffer.concat([l,hb,...chunks]));console.log(J.out,'scale',S.toFixed(3),'an',an.toFixed(3),'tip',tip,bones.map(b=>b[0]+':'+b[2].map(x=>x.toFixed(2))).join(' '))}
