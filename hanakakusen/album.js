/* 鼻の角栓除去：見返せるアルバム（2026-12-05、ご意見箱の整理 12-04 夜の B2-3。作者の決定：取った角栓を「見返せる」くらいならあってもいい。数字・長さ・記録・図鑑の埋まり具合は出さない）
   - ティッシュを裏返した所・はがしたパックの裏を見せるたびに、その絵を1枚、自動でスマホに残す（作者が「最新12枚・見せるたびに自動」をえらんだ）。いちばん新しい12枚（MAX）だけ。古いものから消える
   - 残す所は IndexedDB（hanakakusen_album の shots）。サーバーには送らない。シークレット・プライベートのタブでは、閉じると消える（画面にも書く）
   - 入口：タイトルの「アルバム」、結果画面の「アルバム（取った角栓を見返す）」（どちらも data-album）。並べて見る → 押すと大きく → 1枚ずつ消す・ぜんぶ消す（どちらも2回押し）
   - 並べるのは絵だけ。日付・本数・何枚目、は出さない。大きく見たときに「部長の鼻・ティッシュ」のような一言だけ
   - ゲームとは別のファイル。ここが読めなくても・IndexedDB が使えなくても、ゲームは止まらない（全体を try で囲む） */
const DB='hanakakusen_album',ST='shots',MAX=12;
let dbp=null;
function db(){if(dbp)return dbp;dbp=new Promise((ok,ng)=>{try{if(!window.indexedDB)return ng(new Error('no idb'));const r=indexedDB.open(DB,1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'id',autoIncrement:true});};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error||new Error('idb'));r.onblocked=()=>ng(new Error('blocked'));}catch(e){ng(e);}});
  dbp.catch(()=>{dbp=null;});return dbp;}
const req=r=>new Promise((ok,ng)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error);});
async function all(){const d=await db();const L=await req(d.transaction(ST).objectStore(ST).getAll());L.sort((a,b)=>b.id-a.id);return L;}
async function put(rec){const d=await db();const tx=d.transaction(ST,'readwrite'),os=tx.objectStore(ST);await req(os.add(rec));
  const L=await req(os.getAllKeys());L.sort((a,b)=>a-b);for(let i=0;i<L.length-MAX;i++)os.delete(L[i]);
  await new Promise((ok,ng)=>{tx.oncomplete=ok;tx.onerror=()=>ng(tx.error);tx.onabort=()=>ng(tx.error);});}
async function del(id){const d=await db();const tx=d.transaction(ST,'readwrite');id==null?tx.objectStore(ST).clear():tx.objectStore(ST).delete(id);await new Promise((ok,ng)=>{tx.oncomplete=ok;tx.onerror=()=>ng(tx.error);});}

/* 絵を残す。cv＝切りぬいた正方形の canvas、meta＝{k:'wipe'|'pack', who} */
export function albumAdd(cv,meta){try{
    /* 2026-12-06：残し終えたら、切りぬいた canvas の中身をすぐ手放す（iPhone の Safari は canvas のメモリをすぐには返さないため。main.js の freeCv と同じ） */
    const free=()=>{try{cv.width=0;cv.height=0;}catch(x){}};
    const save=b=>{if(!b){free();return;}put({t:Date.now(),k:meta.k,who:meta.who,b}).then(free,e=>{
      /* Blob をしまえないブラウザ（古い iPhone の一部）には、文字にした絵で */
      try{put({t:Date.now(),k:meta.k,who:meta.who,u:cv.toDataURL('image/jpeg',.82)}).catch(()=>{});}catch(x){}free();});};
    if(cv.toBlob)cv.toBlob(save,'image/jpeg',.86);else save(null);}catch(e){}}

/* --- 画面 --- */
const WHO_N={boss:'部長',shin:'新卒',senpai:'先輩',senmu:'専務',santa:'サンタ'},KIND_N={wipe:'ティッシュ',pack:'パック',hera:'ヘラ',suc:'吸引器',sac:'粉瘤の袋'};
const $=s=>document.querySelector(s);
let urls=[],list=[],cur=-1,armDel=0,armAll=0,track=()=>{},fromNow='';
function clearUrls(){for(const u of urls)try{URL.revokeObjectURL(u);}catch(e){}urls=[];}
function src(r){if(r.u)return r.u;const u=URL.createObjectURL(r.b);urls.push(u);return u;}
function el(t,c,txt){const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;}
async function render(){const box=$('#albGrid'),emp=$('#albEmpty'),ng=$('#albNg');clearUrls();box.textContent='';
  try{list=await all();ng.hidden=true;}catch(e){list=[];ng.hidden=false;emp.hidden=true;$('#albAll').hidden=true;return;}
  emp.hidden=!!list.length;$('#albAll').hidden=!list.length;
  list.forEach((r,i)=>{const b=el('button','albT');b.type='button';b.setAttribute('aria-label',(WHO_N[r.who]||'')+'・'+(KIND_N[r.k]||''));const im=el('img');im.alt='';im.decoding='async';im.src=src(r);b.appendChild(im);b.addEventListener('click',()=>view(i));box.appendChild(b);});}
function view(i){cur=i;armDel=0;const r=list[i],v=$('#albView');if(!r){v.hidden=true;return;}
  $('#albBig').src=src(r);$('#albCap').textContent=(WHO_N[r.who]||'部長')+(r.k==='sac'?'の':'の鼻・')+(KIND_N[r.k]||'');$('#albDel').textContent='この1枚を消す';
  $('#albPrev').disabled=i<=0;$('#albNext').disabled=i>=list.length-1;v.hidden=false;}
export function albumOpen(from){const a=$('#album');if(!a)return;fromNow=from||'';armAll=0;$('#albAll').textContent='ぜんぶ消す';$('#albView').hidden=true;a.classList.add('on');a.setAttribute('aria-hidden','false');
  render().then(()=>{try{track('album_open',{from:fromNow,has:list.length?1:0});}catch(e){}});}
function close(){const a=$('#album');a.classList.remove('on');a.setAttribute('aria-hidden','true');$('#albView').hidden=true;setTimeout(clearUrls,400);}
export function albumInit(o){try{track=o&&o.track||track;const a=$('#album');if(!a)return;
  document.querySelectorAll('[data-album]').forEach(b=>b.addEventListener('click',()=>albumOpen(b.dataset.album)));
  $('#albClose').addEventListener('click',close);a.addEventListener('click',e=>{if(e.target===a)close();});
  $('#albBack').addEventListener('click',()=>{$('#albView').hidden=true;});
  $('#albPrev').addEventListener('click',()=>view(cur-1));$('#albNext').addEventListener('click',()=>view(cur+1));
  $('#albDel').addEventListener('click',async()=>{const r=list[cur];if(!r)return;if(!armDel){armDel=1;$('#albDel').textContent='もう一度押すと消えます';return;}
    armDel=0;try{await del(r.id);track('album_del',{all:0});}catch(e){}$('#albView').hidden=true;await render();});
  $('#albAll').addEventListener('click',async()=>{if(!armAll){armAll=1;$('#albAll').textContent='もう一度押すと、ぜんぶ消えます';return;}
    armAll=0;$('#albAll').textContent='ぜんぶ消す';try{await del(null);track('album_del',{all:1});}catch(e){}await render();});
  /* アルバムを開いているあいだ、下の画面（3D）に指が届かないように */
  ['pointerdown','pointermove','pointerup','touchstart','touchmove','wheel'].forEach(ev=>a.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
}catch(e){}}
