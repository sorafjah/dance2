// 画面の上に えがく 矢印・わ・指
import {INK,COL} from './theme.js';
const cv=document.querySelector('#hud'),g=cv.getContext('2d');let W=1,H=1,D=1;
export function hudSize(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D}
const ANG={R:0,D:Math.PI/2,L:Math.PI,U:-Math.PI/2,X:-Math.PI/2};
const arrow=(s)=>{g.beginPath();g.moveTo(s*.92,0);g.lineTo(s*.12,-s*.82);g.lineTo(s*.12,-s*.34);g.lineTo(-s*.78,-s*.34);g.lineTo(-s*.78,s*.34);g.lineTo(s*.12,s*.34);g.lineTo(s*.12,s*.82);g.closePath()};
const HAND=new Path2D('M34 14c4.500 0 7.500 3 7.500 7.500V48l19 5.500c5 1.500 8 5.500 7.300 10.500L65 82c-.8 6-5 10-11 10H36c-4 0-7-1.500-9.500-4.500L10 66c-2.500-3.200-2-7 1-9.300 3-2.200 6.700-1.700 9.300 1.200l6.200 7V21.500c0-4.500 3-7.500 7.500-7.500z');
export const hud={begin(){g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.lineJoin='round';g.lineCap='round'},
 hand(x,y,s=1,down=true,a=1){g.save();g.globalAlpha=a;g.translate(x,y);if(down){g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(0,0,24*s,0,7);g.stroke()}g.scale(s*(down?.95:1.06),s*(down?.95:1.06));g.translate(-34,-18);g.fillStyle='#fff';g.fill(HAND);g.strokeStyle=INK;g.lineWidth=5;g.stroke(HAND);g.restore()},
 pad(x,y,r,k,a){g.save();g.translate(x,y);g.globalAlpha=a;g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.restore()},
 // u: のこり時間 1→0  o: 何番目
 note(x,y,r,k,u,o,t){const c=COL[k],a=(o===0?1:o===1?.82:.55)*Math.min(1,(1-u)*5);g.save();g.translate(x,y);g.globalAlpha=a;
  const s=o===0?1.06:.9;g.save();g.scale(s,s);
  if(k==='C'){g.fillStyle=INK+'66';g.beginPath();g.arc(0,0,r,0,7);g.fill();g.lineWidth=7;g.strokeStyle=INK;g.stroke();g.lineWidth=4;g.strokeStyle=c;g.stroke();g.fillStyle=c;g.beginPath();g.arc(0,0,r*.34,0,7);g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke();for(let i=0;i<8;i++){const q=i*Math.PI/4;g.beginPath();g.moveTo(Math.cos(q)*r*.50,Math.sin(q)*r*.50);g.lineTo(Math.cos(q)*r*.72,Math.sin(q)*r*.72);g.lineWidth=5;g.strokeStyle=c;g.stroke()}}
  else{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();g.rotate(ANG[k]);const n=o===0?Math.max(0,1-u*3)*r*.16:0;g.translate(n,0);g.fillStyle='#fff';arrow(r*.70);g.fill();g.lineWidth=3.5;g.stroke();if(k==='X'){g.rotate(-ANG[k])}}
  g.restore();
  const R=r*(1.06+u*1.75);g.lineWidth=8;g.strokeStyle=INK+'aa';g.beginPath();g.arc(0,0,R,0,7);g.stroke();g.lineWidth=4.5;g.strokeStyle=o===0?'#fff':c;g.stroke();g.restore()},
 pop(x,y,r,k,u,p){const c=COL[k]||'#fff',e=1-(1-u)**3;g.save();g.translate(x,y);g.globalAlpha=1-u;g.strokeStyle=c;g.lineWidth=(p?14:7)*(1-u)+1;g.beginPath();g.arc(0,0,r*(1+e*(p?1.5:.7)),0,7);g.stroke();if(p){g.strokeStyle='#fff';g.lineWidth=4*(1-u)+1;for(let i=0;i<10;i++){const a=i*.6283+.2,q=r*(1.1+e*1.1),w=r*.5*(1-u);g.beginPath();g.moveTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a)*(q+w),Math.sin(a)*(q+w));g.stroke()}}g.restore()},
 word(x,y,t,size,c,u,rot=-.07){const s=u<.12?.55+u/.12*.6:1.15-.15*Math.min(1,(u-.12)/.1);g.save();g.globalAlpha=u>.65?(1-u)/.35:1;g.translate(x,y-u*18);g.rotate(rot);g.scale(s,s);g.font=`${size}px Dela`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=size*.30;g.strokeStyle=INK;g.strokeText(t,0,0);g.fillStyle=c;g.fillText(t,0,0);g.restore()},
 spin(x,y,r,fill,a,rot,left,need){g.save();g.translate(x,y);g.globalAlpha=a;const c=fill>=1?COL.U:COL.S;g.lineWidth=20;g.strokeStyle=INK+'88';g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.lineWidth=12;g.strokeStyle=c;g.beginPath();g.arc(0,0,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,fill));g.stroke();
  for(let i=0;i<3;i++){const q=rot+i*2.094;g.save();g.rotate(q);g.translate(r,0);g.rotate(Math.PI/2);g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=4;arrow(17);g.stroke();g.fill();g.restore()}
  g.lineWidth=4;g.strokeStyle='#fff';g.globalAlpha=a*.8;g.beginPath();g.arc(0,0,r*(1+.55*left),0,7);g.stroke();g.restore()},
 trail(pts){if(pts.length<2)return;for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],a=1-(performance.now()-q[2])/260;if(a<=0)continue;g.globalAlpha=a*.8;g.strokeStyle='#fff';g.lineWidth=2+13*a;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}g.globalAlpha=1},
 dots(x,y,n,on){for(let i=0;i<n;i++){g.beginPath();g.arc(x+(i-(n-1)/2)*26,y,9,0,7);g.lineWidth=7;g.strokeStyle=INK;g.stroke();g.lineWidth=3;g.strokeStyle='#fff';g.stroke();g.fillStyle=i<on?COL.U:INK;g.fill()}},
 ring(x,y,r,u){g.lineWidth=6;g.strokeStyle='#fff';g.beginPath();g.arc(x,y,r*(1+u*2),0,7);g.stroke();g.lineWidth=12;g.strokeStyle=COL.U;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
};
