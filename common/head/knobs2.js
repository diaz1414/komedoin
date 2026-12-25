/* 共通の頭：つまみ その2（2026-12-23、つまみを動かしたときの不自然なシワの直し。くわしくは tools/head/build.mjs の「つまみ その2」）
   前の fitted.js の loadKnobs・applyKnobs（動き×量）のかわり。動き ＝ A×量 ＋ B×量²。両はしで、その量で作った本当の形になる。
   まわりからの光のさえぎり（aAO）も、同じ量でいっしょに変わる（前は、動かす前の形のかげが残っていた）。
   返す形は loadKnobs と同じ（byKey・list の k・min・max・unit）。量が全部 0 なら、点もさえぎりも、もとのまま（1つも変わらない）
   メイクシミュレーター・眉毛サロン・鼻の角栓除去の専務が使う。サンタだけは、前のつまみ（fitted.js）のまま */
const V='?v=2';
export async function loadKnobs2(who='senpai',base=new URL('./data/',import.meta.url)){
  const get=async f=>{const r=await fetch(new URL(who+f+V,base));if(!r.ok)throw new Error('つまみ その2：'+who+f+' '+r.status);return r;};
  const [meta,buf]=await Promise.all([get('.k2.json').then(r=>r.json()),get('.k2.bin').then(r=>r.arrayBuffer())]);return knobs2From(meta,buf);}
/* hash＝網の指紋。呼ぶ側で、頭のファイル（loadHead の meta.hash。いまの網と合うことは、そこで確かめてある）と同じか見る */
export function knobs2From(meta,buf){
  const f3=f=>({s:f.s,ids:new Uint16Array(buf,f.i,f.n),d:new Int16Array(buf,f.d,f.n*3)}),f1=f=>({s:f.s,ids:new Uint16Array(buf,f.i,f.n),d:new Int8Array(buf,f.d,f.n)});
  const list=meta.list.map(q=>({...q,A:f3(q.A),B:f3(q.B),aA:f1(q.aA),aB:f1(q.aB)}));return {v2:true,hash:meta.hash,who:meta.who,list,byKey:Object.fromEntries(list.map(q=>[q.k,q]))};}
/* 決まったつまみをかけた顔（専務）：H（loadHead の返り）と、さえぎり AO から {pos, ao}。読めない・網がちがうときは null（呼ぶ側が、前の fitted.js の動きで） */
export async function shapeWith(who,H,AO,values){try{const K=await loadKnobs2(who);if(K.hash!==H.meta.hash)throw new Error('網の指紋がちがう');return {pos:applyKnobs2(K,H.T,H.pos,values),ao:knobsAO(K,H.T,AO,values)};}catch(e){console.warn('つまみ その2 を読みこめませんでした。前のつまみで動かします',e);return null;}}
/* 点：base ＋ Σ 動き（左半分は右の写し） */
export function applyKnobs2(K,T,base,values,out=new Float32Array(base.length)){out.set(base);const mir=T.mir,weld=T.weld;
  const add=(f,w)=>{const s=w*f.s,ids=f.ids,d=f.d;for(let j=0;j<ids.length;j++){const i=ids[j],dx=d[j*3]*s,dy=d[j*3+1]*s,dz=d[j*3+2]*s,m=mir[i];out[i*3]+=dx;out[i*3+1]+=dy;out[i*3+2]+=dz;if(m!==i){out[m*3]-=dx;out[m*3+1]+=dy;out[m*3+2]+=dz;}}};
  for(const q of K.list){const v=values[q.k];if(!v)continue;add(q.A,v);add(q.B,v*v);}
  for(let i=0;i<weld.length;i++){const w=weld[i];if(w!==i){out[i*3]=out[w*3];out[i*3+1]=out[w*3+1];out[i*3+2]=out[w*3+2];}}
  return out;}
/* さえぎり：ao0（その人の、もとの形のもの）＋ Σ 差 */
export function knobsAO(K,T,ao0,values,out=new Float32Array(ao0.length)){out.set(ao0);const mir=T.mir,weld=T.weld;let any=false;
  const add=(f,w)=>{const s=w*f.s,ids=f.ids,d=f.d;for(let j=0;j<ids.length;j++){const i=ids[j],m=mir[i],x=d[j]*s;out[i]+=x;if(m!==i)out[m]+=x;}};
  for(const q of K.list){const v=values[q.k];if(!v)continue;any=true;add(q.aA,v);add(q.aB,v*v);}
  if(any)for(let i=0;i<weld.length;i++){const w=weld[i];if(w!==i)out[i]=ao0[i]+out[w]-ao0[w];}
  if(any)for(let i=0;i<out.length;i++)out[i]=out[i]<0?0:out[i]>1?1:out[i];
  return out;}
