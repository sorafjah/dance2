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
// 人型の標準の名前（パーカーの女性・青ジャージの男性）
const HU={Hips:'hips',Spine:'spine',Chest:'chest',Neck:'neck',Head:'head'};
for(const[a,b]of[['Left','L'],['Right','R']]){Object.assign(HU,{[a+'Shoulder']:'clav'+b,[a+'UpperArm']:'arm'+b,[a+'LowerArm']:'fore'+b,[a+'Hand']:'hand'+b,[a+'UpperLeg']:'leg'+b,[a+'LowerLeg']:'shin'+b,[a+'Foot']:'foot'+b,[a+'Toes']:'toe'+b,[a+'ThumbProximal']:'hand'+b,[a+'ThumbDistal']:'hand'+b});
 for(const f of['Index','Middle','Ring','Little']){HU[a+f+'Proximal']='fing'+b;HU[a+f+'Distal']='fing2'+b}}
const HP={fingL:'LeftMiddleProximal',fing2L:'LeftMiddleDistal',fingR:'RightMiddleProximal',fing2R:'RightMiddleDistal',handL:'LeftHand',handR:'RightHand'},F3=['fing2L','fing3L','fing2R','fing3R'],COAT=['coatFL','coatFR','coatBL','coatBR'];
// atlas: [幅,高さ], cells: 絵の番号 → [x,y,幅,高さ]、col: 単色を ならべる場所
const JOB=[
 {out:'shirt',file:'ojisan-shirt/ojisan-shirt.glb',map:n=>n,extra:COAT,palmR:V(.801,-.356,-.481),tri:[17000,5000],face:.085,neck:[.11,1.32],atlas:[2048,1024],cells:{1:[0,0,1024,1024],4:[1024,0,1024,1024]}},
 {out:'jersey',file:'jersey-boy/jersey-boy.glb',map:n=>HU[n],extra:F3,pos:HP,tri:[17000,5000],face:.075,atlas:[1664,1024],cells:{0:[0,0,1024,1024],1:[1024,0,640,640],3:[1024,640,384,384],2:[1408,640,256,192]},col:[1408,900]},
 {out:'parka',file:'megane-girl/megane-girl.glb',map:n=>HU[n],extra:F3,pos:HP,tri:[19000,5400],face:.062,neck:[.09,1.08],atlas:[1280,1024],cells:{3:[0,0,768,768],4:[768,0,512,256],5:[768,256,512,512],2:[0,768,640,256],0:[640,768,128,128],1:[768,768,256,256]},col:[1040,790]},
 {out:'ojisan',file:'ojisan-game.glb',map:n=>n,extra:['coatFL','coatFR','coatBL','coatBR'],palmR:V(.801,-.356,-.481),tri:[15000,5000]},
 {out:'trainer',file:'trainer/trainer.glb',map:n=>UE[n],extra:['fing2L','fing3L','fing2R','fing3R'],palmR:V(0,-1,0),tri:[20000,5200],pos:{fingL:'middle_01_l',fing2L:'middle_02_l',fing3L:'middle_03_l',fingR:'middle_01_r',fing2R:'middle_02_r',fing3R:'middle_03_r',spine:'spine_01',hips:'pelvis',hair3:'hair_03',toeL:'ball_l',toeR:'ball_r'},hair:1}];
const ONLY=process.argv.slice(4),THIN=/^(Glass|Eye|Lash|Ink|Earring|String|Buckle)/,SKIP=/^(Line|GlassesLens)$/;
for(const J of JOB){if(ONLY.length&&!ONLY.includes(J.out))continue;
 const b=fs.readFileSync(path.join(SRC,J.file)),jl=b.readUInt32LE(12),G=JSON.parse(b.subarray(20,20+jl)),B=b.subarray(28+jl);
 const acc=i=>{const a=G.accessors[i],v=G.bufferViews[a.bufferView],n=a.count*{SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0);if(v.byteStride)throw'stride';const r=new C(new Uint8Array(B.subarray(o,o+n*C.BYTES_PER_ELEMENT)).buffer);if(a.normalized){const k={Int8Array:127,Uint8Array:255,Int16Array:32767,Uint16Array:65535}[C.name];return Float32Array.from(r,x=>x/k)}return r};
 const sk=G.skins[0],ib=acc(sk.inverseBindMatrices),jn=sk.joints.map(n=>G.nodes[n].name);
 // すべての部品を 1つにまとめる（メガネなど 骨の子になっている部品は その骨に つける）
 const par={};G.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par[c]=i));const wm=i=>{const n=G.nodes[i],m=n.matrix?new T.Matrix4().fromArray(n.matrix):new T.Matrix4().compose(V(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),V(...(n.scale||[1,1,1])));return par[i]!==undefined?wm(par[i]).multiply(m):m};
 const PS=[],img=t=>G.textures[t.index].source;G.nodes.forEach((n,i)=>{if(n.mesh===undefined)return;for(const p of G.meshes[n.mesh].primitives){const m=G.materials[p.material];if(!SKIP.test(m.name))PS.push({p,m,n,i})}});
 let nv=0,ni=0;for(const q of PS){q.v0=nv;q.n=q.n;q.c=G.accessors[q.p.attributes.POSITION].count;nv+=q.c;ni+=G.accessors[q.p.indices].count}
 const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),jt=new Uint16Array(nv*4),wt=new Float32Array(nv*4),idx=new Uint32Array(ni),thin=new Uint8Array(nv);let io=0;
 const single=!J.atlas,cell={},cols=[],rng={};
 for(const q of PS){const at=q.p.attributes,o=q.v0,pb=q.m.pbrMetallicRoughness;pos.set(acc(at.POSITION),o*3);nor.set(acc(at.NORMAL),o*3);acc(q.p.indices).forEach(x=>idx[io++]=x+o);if(THIN.test(q.m.name))thin.fill(1,o,o+q.c);
  if(at.JOINTS_0!==undefined){jt.set(acc(at.JOINTS_0),o*4);wt.set(acc(at.WEIGHTS_0),o*4)}
  else{const j=sk.joints.indexOf(par[q.i]);if(j<0)throw'parent '+q.n.name;const M=new T.Matrix4().fromArray(ib,j*16).invert().multiply(wm(par[q.i]).invert()).multiply(wm(q.i)),N3=new T.Matrix3().getNormalMatrix(M),v=V();for(let i=o;i<o+q.c;i++){v.fromArray(pos,i*3).applyMatrix4(M).toArray(pos,i*3);v.fromArray(nor,i*3).applyMatrix3(N3).normalize().toArray(nor,i*3);jt[i*4]=j;wt[i*4]=1}}
  if(pb.baseColorTexture){q.im=img(pb.baseColorTexture);const u=acc(at.TEXCOORD_0);uv.set(u,o*2);if(!single){const r=rng[q.im]??=[9,9,-9,-9];for(let i=0;i<u.length;i+=2){r[0]=Math.min(r[0],u[i]);r[1]=Math.min(r[1],u[i+1]);r[2]=Math.max(r[2],u[i]);r[3]=Math.max(r[3],u[i+1])}}}}
 if(!single){const[W,H]=J.atlas,PD=5;for(const q of PS){if(q.im!==undefined){const r=rng[q.im],c=J.cells[q.im];for(let i=q.v0;i<q.v0+q.c;i++){uv[i*2]=(c[0]+PD+(uv[i*2]-r[0])/Math.max(1e-6,r[2]-r[0])*(c[2]-2*PD))/W;uv[i*2+1]=(c[1]+PD+(uv[i*2+1]-r[1])/Math.max(1e-6,r[3]-r[1])*(c[3]-2*PD))/H}}
   else{const f=q.m.pbrMetallicRoughness.baseColorFactor,key=f.join();let k=cols.findIndex(c=>c.key===key);if(k<0){k=cols.length;const s=x=>Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055));cols.push({key,rgb:f.slice(0,3).map(s),at:[J.col[0]+k%7*32,J.col[1]+(k/7|0)*32]})}for(let i=q.v0;i<q.v0+q.c;i++){uv[i*2]=(cols[k].at[0]+16)/W;uv[i*2+1]=(cols[k].at[1]+16)/H}}}
  fs.writeFileSync(`/tmp/w/${J.out}_atlas.json`,JSON.stringify({size:J.atlas,pad:PD,cols,cells:Object.entries(J.cells).map(([i,c])=>({img:+i,rect:c,range:rng[i]}))}))}
 G.images.forEach((im,i)=>{const v=G.bufferViews[im.bufferView];fs.writeFileSync(`/tmp/w/${J.out}_${i}.img`,B.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))});
 if(single)fs.copyFileSync(`/tmp/w/${J.out}_${PS[0].im}.img`,`/tmp/w/${J.out}.jpg`);
 const src={};sk.joints.forEach((n,i)=>src[G.nodes[n].name]=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(ib,i*16).invert()));
 const names=[...BASE,...J.extra],P={};for(const n of names){const k=J.pos?.[n]||Object.keys(src).find(s=>J.map(s)===n);P[n]=k?src[k].clone():/^fing3/.test(n)?P['fing2'+n[5]].clone().multiplyScalar(1.8).addScaledVector(P['fing'+n[5]],-.8):P.head.clone().add(V(0,.1,-.1))}
 if(!J.palmR){const h=src.RightHand,X=src.RightMiddleProximal.clone().sub(h),Y=src.RightIndexProximal.clone().sub(src.RightLittleProximal);J.palmR=V().crossVectors(Y,X).normalize()}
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
 const hb0=names.indexOf('head'),noLine=v=>nor[v*3+2]>.12&&((nj[v*4]===hb0&&Math.abs(pos[v*3])<(J.face||.085))||(J.out==='ojisan'&&Math.abs(pos[v*3])<.11&&pos[v*3+1]>1.2)||(J.out==='shirt'&&nj[v*4]===hb0&&pos[v*3+1]>1.625&&pos[v*3+1]<1.74&&pos[v*3+2]>-.02)||(J.neck&&Math.abs(pos[v*3])<J.neck[0]&&pos[v*3+1]>J.neck[1]));
 for(const t of J.tri){let ix=idx,er=0;if(idx.length>t*3)[ix,er]=MS.simplifyWithAttributes(idx,pos,3,at7,5,[.35,.35,.35,.6,.6],null,t*3,.05,J.atlas&&t<9000?['Prune']:[]);
  const re=new Map(),out=new Uint16Array(ix.length);ix.forEach((v,i)=>{if(!re.has(v))re.set(v,re.size);out[i]=re.get(v)});const n=re.size,p=new Int16Array(n*3),u=new Int16Array(n*2),o=new Int8Array(n*3),j=new Uint8Array(n*4),w=new Uint8Array(n*4),pid=new Uint8Array(n).fill(4);
  for(const[v,k]of re){for(let c=0;c<3;c++){p[k*3+c]=Math.round(pos[v*3+c]*16000);o[k*3+c]=Math.round(nor[v*3+c]*127)}if(thin[v]||noLine(v))pid[k]=5;for(let c=0;c<2;c++)u[k*2+c]=Math.round(uv[v*2+c]*16000);for(let c=0;c<4;c++){j[k*4+c]=nj[v*4+c];w[k*4+c]=nw[v*4+c]}}
  lods.push({nv:n,nf:out.length/3,pos:put(p),uv:put(u),nor:put(o),j:put(j),w:put(w),pid:put(pid),idx:put(out)});console.log(J.out,'lod',n,out.length/3,er)}
 let h=JSON.stringify({bones,lods,tex:1,an:+an.toFixed(4),toe:+(bones[13][2][2]-bones[12][2][2]).toFixed(4),tip});while(Buffer.byteLength(h)%4)h+=' ';const hb=Buffer.from(h),l=Buffer.alloc(4);l.writeUInt32LE(hb.length);
 fs.writeFileSync(`assets/${J.out}.bin`,Buffer.concat([l,hb,...chunks]));console.log(J.out,'scale',S.toFixed(3),'an',an.toFixed(3),'tip',tip,bones.map(b=>b[0]+':'+b[2].map(x=>x.toFixed(2))).join(' '))}
