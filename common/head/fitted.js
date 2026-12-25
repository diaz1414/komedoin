/* 共通の頭：決まった網（topo.js）と、点の位置（data/<人>.bin）を読みこむ（段階2・3）
   three.js は使わない。向き（法線）は、ここで点の位置から作る（形をつまみで動かしても、同じ式で作りなおせるように）。
   人：senpai（先輩）・shin（新卒）・boss（部長）。3人とも、同じ網（点の数・並び・展開図）の、点の場所ちがい。
   つまみ（段階3）：loadKnobs でその人のつまみを読み、applyKnobs で「もとの場所 ＋ Σ（量 × 動き）」を足す。読みこみ直しはいらない */
import {buildTopo,topoHash} from './topo.js?v=4';
export const PEOPLE={senpai:'先輩',shin:'新卒',boss:'部長'};

/* data/ のファイルを作りなおしたら、ここの数字を上げる（スマホに残った古い形を読まないように） */
const DV='?v=2',KV='?v=3';   /* KV＝つまみのファイル（2026-11-28 に口の高さ・あごの長さを足した） */
let TOPO=null;
export async function loadHead(who='senpai',base=new URL('./data/',import.meta.url)){
  const T=TOPO||(TOPO=buildTopo()),[meta,buf]=await Promise.all([fetch(new URL(who+'.json'+DV,base)).then(r=>r.json()),fetch(new URL(who+'.bin'+DV,base)).then(r=>r.arrayBuffer())]);
  if(meta.hash!==topoHash(T))throw new Error('共通の頭：点の位置のファイルが、いまの網の並びと合っていません（node tools/head/build.mjs で作りなおす）');
  const q=new Int16Array(buf),pos=new Float32Array(T.nv*3);for(let i=0;i<pos.length;i++)pos[i]=q[i]*meta.scale;
  return {T,meta,pos};
}
/* まわりからの光のさえぎり（data/<人>.ao.bin。点ごとに 0＝まっ暗 〜 1＝さえぎりなし）。肌（skin.js）が読む。ファイルがなければ、ぜんぶ 1 */
export async function loadAO(who='senpai',base=new URL('./data/',import.meta.url)){const T=TOPO||(TOPO=buildTopo()),a=new Float32Array(T.nv).fill(1);
  try{const r=await fetch(new URL(who+'.ao.bin'+DV,base));if(r.ok){const u=new Uint8Array(await r.arrayBuffer());if(u.length===T.nv)for(let i=0;i<u.length;i++)a[i]=u[i]/255;}}catch(e){}return a;}
/* 点ごとの向き。同じ場所の点（展開図の切れ目）は、いつも1つの点として平均する。
   closed＝true：目・口のすきまの上下の点（twin）も1つの点として平均する（閉じているとき、合わせ目に筋が出ないように） */
export function normalsOf(T,pos,closed=true,out=new Float32Array(T.nv*3)){
  const I=T.index,nv=T.nv,g=new Int32Array(nv);for(let i=0;i<nv;i++){let w=T.weld[i];if(closed&&T.twin[i]>=0)w=Math.min(T.weld[i],T.weld[T.twin[i]]);g[i]=w;}
  const acc=new Float64Array(nv*3);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    for(const v of [I[t],I[t+1],I[t+2]]){const k=g[v]*3;acc[k]+=nx;acc[k+1]+=ny;acc[k+2]+=nz;}}
  for(let i=0;i<nv;i++){const k=g[i]*3,l=Math.hypot(acc[k],acc[k+1],acc[k+2])||1;out[i*3]=acc[k]/l;out[i*3+1]=acc[k+1]/l;out[i*3+2]=acc[k+2]/l;}
  return out;
}
/* 四角の辺（網の線を見せるとき）。同じ辺は1回だけ */
export function quadEdges(T){const nv=T.nv,Q=T.quads,W=T.weld,seen=new Set(),E=[];
  for(let i=0;i<Q.length;i+=4)for(let k=0;k<4;k++){const a=Q[i+k],b=Q[i+(k+1)%4],wa=W[a],wb=W[b],key=wa<wb?wa*nv+wb:wb*nv+wa;if(!seen.has(key)){seen.add(key);E.push(a,b);}}
  return new Uint32Array(E);
}
/* つまみ（data/<人>.knobs.json・.knobs.bin）。list＝[{k 名前, g なかま, label, unit, min, max, step, ids（動く点。右半分とまんなか）, d（動き。1目もり scale m）}] */
export async function loadKnobs(who='senpai',base=new URL('./data/',import.meta.url)){
  const T=TOPO||(TOPO=buildTopo()),[meta,buf]=await Promise.all([fetch(new URL(who+'.knobs.json'+KV,base)).then(r=>r.json()),fetch(new URL(who+'.knobs.bin'+KV,base)).then(r=>r.arrayBuffer())]);
  if(meta.hash!==topoHash(T))throw new Error('共通の頭：つまみのファイルが、いまの網の並びと合っていません（node tools/head/build.mjs で作りなおす）');
  const u=new Uint16Array(buf),list=meta.list.map(q=>({...q,ids:u.subarray(q.off,q.off+q.n),d:new Int16Array(buf,(q.off+q.n)*2,q.n*3)}));
  return {who,scale:meta.scale,list,byKey:Object.fromEntries(list.map(q=>[q.k,q]))};
}
/* values＝{名前: 量}（量の単位は、つまみの unit。0＝その人のもとの形）。out に、動かしたあとの点の場所を入れる。左半分は、右の写し */
export function applyKnobs(K,T,base,values,out=new Float32Array(base.length)){out.set(base);const mir=T.mir,weld=T.weld;
  for(const q of K.list){const v=values[q.k];if(!v)continue;const s=v*K.scale,ids=q.ids,d=q.d;
    for(let j=0;j<ids.length;j++){const i=ids[j],dx=d[j*3]*s,dy=d[j*3+1]*s,dz=d[j*3+2]*s,m=mir[i];out[i*3]+=dx;out[i*3+1]+=dy;out[i*3+2]+=dz;if(m!==i){out[m*3]-=dx;out[m*3+1]+=dy;out[m*3+2]+=dz;}}}
  /* 同じ場所の点（展開図の切れ目）と、目・口のすきまの上下の点は、そろえる */
  for(let i=0;i<weld.length;i++){const w=weld[i];if(w!==i){out[i*3]=out[w*3];out[i*3+1]=out[w*3+1];out[i*3+2]=out[w*3+2];}}
  return out;
}
