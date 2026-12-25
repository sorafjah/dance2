// 音: 3つのパート(土台・メロディ・きらめき)を同時に鳴らす。時計はここがすべての基準
let ctx,out,keep;
export const A={lat:0,off:+(localStorage.getItem('odoriba.off')||0),buf:{},g:{},src:[],t0:0,on:false,
 get ctx(){return ctx},
 async init(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});out=ctx.createGain();out.connect(ctx.destination);try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
   for(const k of['base','lead','rich','fx']){const g=ctx.createGain();g.connect(out);A.g[k]=g}A.g.fx.gain.value=.5}
  if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,600))]);
  // 時計: performance.now と音の時計の差
  const q=ctx.outputLatency;A.lat=(q>0&&q<.5?q:(ctx.baseLatency||.005)+(/iP(hone|ad)|Mac/.test(navigator.userAgent)?.012:0));A.sync(true)},
 sync(hard){const d=ctx.currentTime-performance.now()/1000;if(hard||A.o===undefined||Math.abs(d-A.o)>.06)A.o=d;else A.o+=(d-A.o)*(d>A.o?.12:.02)},
 // ts: performance.now() の時刻(ms) → 曲の秒
 at(ts){return ts/1000+A.o-A.t0-A.lat-A.off},
 now(){A.sync();return A.at(performance.now())},
 async load(id,data,prog){if(A.buf.id===id)return;const names=['base','lead','rich'];const got=[0,0,0];const bufs=await Promise.all(names.map(async(n,i)=>{const r=await fetch(`music/${id}_${n}.mp3`);if(!r.ok)throw Error('music');const ab=await r.arrayBuffer();got[i]=1;prog?.(got.reduce((a,b)=>a+b)/4);return new Promise((ok,ng)=>ctx.decodeAudioData(ab,ok,ng))}));
  // 頭の合図(目印の音)を見つけて、端末ごとのデコードのずれを消す
  A.buf={id,names};bufs.forEach((b,i)=>{const d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.45|0);let m=0,k=0;for(let j=0;j<n;j++)if(Math.abs(d[j])>m)m=Math.abs(d[j]);for(let j=0;j<n;j++)if(Math.abs(d[j])>m*.6){k=j;break}A.buf[names[i]]={b,s:k/b.sampleRate-.1}});prog?.(1)},
 // from: 曲の秒(拍0が0)から鳴らす
 play(from,lead){A.stop();const w=ctx.currentTime+.12;A.t0=w-from;for(const n of A.buf.names){const s=ctx.createBufferSource(),q=A.buf[n];s.buffer=q.b;s.connect(A.g[n]);const p=from+lead;if(p>=.5)s.start(w,q.s+p);else s.start(w+(.5-p),q.s+.5);A.src.push(s)}A.sync(true);A.on=true},
 stop(){for(const s of A.src){try{s.stop()}catch{}s.disconnect()}A.src=[];A.on=false},
 gain(n,v,t=.03){const g=A.g[n].gain;g.cancelScheduledValues(ctx.currentTime);g.setTargetAtTime(v,ctx.currentTime,t)},
 fade(v,t=.3){out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(v,ctx.currentTime,t)},
 tone(f,d,v,type='sine',when=0,f2){const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(A.g.fx);o.start(t);o.stop(t+d+.02)},
 noise(d,v,f0,f1,when=0,q=1.2){const t=ctx.currentTime+when;if(!A.nb){A.nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const x=A.nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=A.nb;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(A.g.fx);s.start(t,Math.random()*.4,d+.05)},
 // k: L R U D C X  p: キメ
 hit(m,k,p){const f=440*2**((m+12-69)/12),w=A.lat>.08?.55:1;if(k==='C'){A.noise(.16,(p?1.1:.6)*w,1500,1300,0,.8);A.noise(.03,.6*w,2600,2200,.012,.8)}else{A.noise(.17,(p?.75:.45)*w,k==='D'?2600:900,k==='D'?500:5200);A.tone(k==='D'?120:190,.11,(p?.42:.25)*w,'sine',0,55)}
  A.tone(f,.30,(p?.17:.09)*w,'triangle');A.tone(f*2,p?.4:.16,(p?.10:.05)*w);if(p)A.tone(f*3.01,.12,.05*w);if(k==='X'){A.noise(.7,.9,400,7000,0,.7);[0,4,7,12].forEach((q,i)=>A.tone(f*2**(q/12),.7,.11,'triangle',i*.05))}},
 move(k){A.noise(.13,.28,k==='D'?2200:900,k==='D'?600:4200)},
 turn(i){A.tone(330*2**(i*2/12),.12,.16,'triangle');A.noise(.12,.25,800,3500)},
 miss(){A.tone(150,.12,.10,'triangle',0,70)},
 ui(){A.tone(880,.12,.16);A.tone(1320,.18,.10,'sine',.05)},
 star(i){[0,4,7].forEach((k,j)=>A.tone(523.25*2**((k+i*5)/12),.6,.12,'sine',j*.05))},
 tick(when,hi){const t=when-ctx.currentTime;A.tone(hi?1320:880,.09,.55,'triangle',Math.max(0,t));A.tone(hi?2640:1760,.05,.2,'sine',Math.max(0,t))}
};
