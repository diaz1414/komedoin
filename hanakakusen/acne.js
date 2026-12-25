/* 鼻の角栓除去：白ニキビ（2026-12-11、枝 hanakakusen-face1。作者の決定：今日は白ニキビだけ。赤・黄（膿）・血・粉瘤・針は入れない）
   - 中身は角栓除去の角栓（plugs.js の毛穴と角栓）をそのまま使う：芯は「白くてやわらかい角栓」（kind soft）で、はじめは口が閉じている（p.acne＝1）。
     plugs.js は、埋まった角栓（deep）と同じしくみで、芯を見せず（vis 0）・ドームのふくらみ q.dp（1→0）を持つ。押す・ピンセットで引く・ヘラ・吸引器を当てる・パックをはがす・ティッシュでこする（plugs.rub）と
     ドームがしぼみ（ACNE_K 倍の速さ。はなしても戻らない）、0 で白い芯がにゅっと出る（ACNE_E）。そのあとは、ふつうの白い角栓と同じに押し出せる・つまめる・拭ける。
   - 見た目：毛穴の板（plugs.js の poreMesh）で、jF をマイナスにしたとき「閉じた白いドーム」を描く（粉瘤摘出の acne.js の白ニキビの見た目を写したもの。赤・黄・黒は写していない）。
     板は肌の沈みの式（pressGL）で動くので、押すと肌といっしょに沈む（粉瘤摘出は肌が沈まなかった所の作り直し）。
   - 置く場所：あごまわり・眉間・鼻のわき（左右）。数はお客さまごと（ACNE_N）、つめなおすたびに場所が変わる（毛穴と同じ種から。乱数は毛穴の並びとは別）。
   - このファイルは「ニキビ　あり」のときだけ読む（なしの人の読みこみを重くしない） */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const ACNE_N={boss:[6,10],shin:[9,14],senpai:[3,5],senmu:[7,11],santa:[5,9]};   /* お客さまごとの数（いちばん少ない〜多い。つめなおすたびに、このあいだで変わる） */
/* 置く場所をえらぶ・数を決める（2026-12-11、枝 hanakakusen-title。作者の希望：小鼻のほうに少しだけ、鼻の下に置きたい、など）
   ACNE_AT＝場所の名前（スマホの kakusen_acne_at に覚える。うしろに足すだけ）。chin あご／lip 下くちびるの下／mid 眉間／ala 小鼻のつけ根／sub 鼻の下（新しく）
   at が空（null・[]）＝おまかせ：今までとまったく同じ道すじ（同じ種なら、置き場所が1つも変わらない）。at があれば、えらんだ場所だけ重みを残す。
   n＝数（1〜ACNE_MAX）。なければ今までどおり ACNE_N のあいだでくじ（くじの乱数は n があっても1回使う＝そのあとの並びは同じ）。入りきらない分は減らす（無理につめない） */
export const ACNE_AT=['chin','lip','mid','ala','sub','chk','fore','line'],ACNE_MAX=100;
/* ほお・おでこ（2026-12-14、枝 hanakakusen-face2）：chk ほお／fore おでこ。場所の重みは plugs.js の face2W（角栓と同じ：目・眉・髪の生えぎわ・口のまわり・鼻をよける）を main.js から w2 でもらう。A＝目・髪の場所の数字（skin の aEye・aReg）。
   今までの5つの場所の置き方（乱数の使い方）は変えず、そのあとに別の乱数で足す。
   - おまかせ（at なし）・数もおまかせ：今までの場所は前の版と1つも変わらない。そこに、ほお・おでこへ ACNE2_AUTO 個（今までの数の3割、1〜4個）を足す（ぽつぽつ）
   - おまかせ・数を決めた：決めた数の3割を ほお・おでこへ。今までの場所は、前の並びのはじめの7割（場所は同じ、数がへるだけ）
   - 場所をえらんだ：えらんだ中に ほお・おでこがあれば、重み（ACNE2_W。あご 4 とくらべた数）の比で分ける。なければ前とまったく同じ */
export const ACNE2_W={chk:3,fore:2.4,line:2.8},ACNE2_K=['chk','fore','line'];   /* line＝フェイスライン。2026-12-14、作者の感想「密集しすぎ・もっと広い範囲に」：おまかせは半分を ほお・おでこ・フェイスラインへ、あごの場所も広げた */
/* L：人ごとの目じるし（眉間 gy・鼻のつけ根 ny・口 my・口の幅 mw・あご先 pg）、dax：小鼻の幅の差 */
function zones(L,dax,v2=true){return [
  v2?{k:'chin',c:[0,L.pg+.003],r:[.03,.019],w:4}:{k:'chin',c:[0,L.pg-.001],r:[.02,.012],w:4},
  {k:'lip',c:[0,L.my-.0128-.006],r:[L.mw*.75,.0045],w:1.4},
  v2?{k:'mid',c:[0,(L.ny+L.gy)/2+.005],r:[.013,.012],w:1.6}:{k:'mid',c:[0,(L.ny+L.gy)/2+.004],r:[.0075,.0085],w:1.6},   /* v2＝false：前の版（ほお・おでこ・フェイスラインを出す前） */
  {k:'ala',c:[.0195+dax,-.041],r:[.0035,.0055],w:.6,lr:1}];}   /* 2026-12-11 夜、作者の感想：鼻のわき（鼻の際）はやめて、小鼻のつけ根を少しだけ */
export function placeAcne(T,pos,pores,{seed=1,L,dax=0,who='boss',at=null,n=null,lip=null,nos=null,w2=null,A=null,v2=true,okAt=null}={}){   /* okAt(x,y,z)＝ほお・おでこ・フェイスラインに置いてよい所（main.js。ターバンの下・ふちの陰を外す。2026-12-15） */
  let sd=(seed^0x5ACE7)>>>0||1;const rnd=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};
  const sel=Array.isArray(at)&&at.length?at.filter(k=>ACNE_AT.includes(k)):null,SUB=!!(sel&&sel.includes('sub')&&lip&&nos);
  const Z=zones(L,dax,v2),I=T.index,mw=L.mw,my=L.my,nr=ACNE_N[who]||ACNE_N.boss,want0=Math.round(lerp(nr[0],nr[1]+.99,rnd())-.49),wantAll=n?clamp(Math.round(n),1,ACNE_MAX):want0;
  /* ほお・おでこへまわす数（want2）と、今までの場所の数（want） */
  const K2=v2&&w2&&A?(sel?ACNE2_K.filter(k=>sel.includes(k)):ACNE2_K):[];let want=wantAll,want2=0;
  if(K2.length){if(!sel)want2=Math.round(wantAll*.5);else{let wo=0,wn=0;for(const z of Z)if(sel.includes(z.k))wo+=z.w;if(sel.includes('sub')&&lip&&nos)wo+=1.2;for(const k of K2)wn+=ACNE2_W[k];want2=wo>0?Math.round(wantAll*wn/(wo+wn)):wantAll;}
    want=wantAll-want2;}
  if(sel)for(const z of Z)if(!sel.includes(z.k))z.w=0;
  /* 鼻の下（sub）：口のまわりの「くちびるの場所」の数字 aLip（skin.js。y＝0 鼻の下のつけ根の輪〜1 赤いふち、z＝上くちびる 1）で、上くちびるの肌の帯を決める。
     ふちから .14〜.74（部長で鼻のつけ根の 1.7mm 下〜赤いふちの 2.8mm 上）・横は小鼻の外の 3mm まで。置くときに、赤くはれたふち（頭の2.6倍）が鼻の穴・くちびるのふちにかからないかも見る（subOK） */
  let SZ=null,LE=null;if(SUB){const nc=nos.c,nrr=nos.r;SZ={k:'sub',w:1.2,sub:1,xl:Math.min(mw*.75,nc[0]+nrr[0]+.003)};Z.push(SZ);LE=[];
    for(let i=0;i<pos.length/3;i++){const ly=lip[i*3+1],lz=lip[i*3+2];if(lz>.5&&ly>.97&&ly<1.06&&pos[i*3+2]>.07)LE.push(pos[i*3],pos[i*3+1]);}}
  const subW=(a,b,c)=>{if(!(lip[a+2]>.5&&lip[b+2]>.5&&lip[c+2]>.5))return 0;const ly=(lip[a+1]+lip[b+1]+lip[c+1])/3;return ly>.14&&ly<.74?1:0;};
  const subOK=(x,y,ar)=>{const m=ar*2.6+.0003,nc=nos.c,nrr=nos.r;if(Math.abs(x)>SZ.xl)return false;if(Math.hypot((Math.abs(x)-nc[0])/(nrr[0]+m),(y-nc[1])/(nrr[1]+m))<1)return false;
    for(let j=0;j<LE.length;j+=2)if(Math.hypot(LE[j]-x,LE[j+1]-y)<m)return false;return true;};
  const inZ=(z,x,y)=>{if(z.sub)return 1;const ex=z.lr?Math.abs(x):x;const e=Math.hypot((ex-z.c[0])/z.r[0],(y-z.c[1])/z.r[1]);return e<1?1-ss(.6,1,e):0;};
  /* 三角形を場所ごとに集める（前を向いた面だけ。口・鼻の穴・鼻の下には置かない） */
  /* たくさん（2026-12-12、作者の「ニキビの数をもっと出せるなら、上限を上げて」から。上限 30→ACNE_MAX）：1回目は前とまったく同じ（場所・間・乱数）。
     えらんだ数に届かないときだけ2回目：場所を少し広げ（DZ）、となりとの間をつめて（SP。赤いふちが少し重なるくらい）、足りない分を足す。おまかせ（n なし）は1回目だけ */
  for(const z of Z)z.r0=z.r;const out=[];
  const pass=(DZ,SP,IT)=>{for(const z of Z)if(z.r0)z.r=[z.r0[0]*DZ,z.r0[1]*DZ];
  const L2=Z.map(()=>({t:[],c:[],a:0}));
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3;
    if(Math.abs(cx)>(v2?.044:.04)||cy>.045||cy<-.125)continue;const inM=Math.pow(cx/(mw*1.12),2)+Math.pow((cy-my)/.0128,2)<1;if(inM&&!SUB)continue;
    const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz)/2;if(A<1e-12)continue;
    if(nz/(2*A)<.4||ny/(2*A)<-.5)continue;
    if(!inM)Z.forEach((z,i)=>{if(z.sub||(sel&&!z.w))return;const w=inZ(z,cx,cy);if(w>.05){const l=L2[i];l.a+=A*w;l.t.push(t);l.c.push(l.a);}});
    if(SUB&&Math.abs(cx)<SZ.xl+.002&&subW(a,b,c)){const l=L2[Z.length-1];l.a+=A;l.t.push(t);l.c.push(l.a);}}
  const WS=Z.reduce((s,z,i)=>s+(L2[i].t.length?z.w:0),0);
  const ZW=Z.map((z,i)=>L2[i].t.length&&z.w>0?z.w:0);   /* えらんだ場所だけのくじ（おまかせのときは使わない） */
  for(let it=0;it<IT&&out.length<want&&WS>0;it++){let q=rnd()*WS,zi=0;if(sel){zi=-1;for(let j=0;j<Z.length;j++){if(!ZW[j])continue;zi=j;if(q<ZW[j])break;q-=ZW[j];}if(zi<0)break;}else while(zi<Z.length-1&&(q>(L2[zi].t.length?Z[zi].w:0)||!L2[zi].t.length)){q-=L2[zi].t.length?Z[zi].w:0;zi++;}
    const l=L2[zi];if(!l.t.length)continue;const r=rnd()*l.a;let lo=0,hi=l.c.length-1;while(lo<hi){const m=(lo+hi)>>1;if(l.c[m]<r)lo=m+1;else hi=m;}
    const t=l.t[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
    const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
    if(rnd()>Math.pow(inZ(Z[zi],x,y),.7))continue;
    /* 大きさ（2026-12-11 夜、作者の感想：大きすぎ・プッシャーに収まらない）：ふつうは頭の直径 1〜1.4mm（プッシャーの穴に入る）、5つに1つは大きめ */
    const bg=rnd()<.2,ar=bg?rnd(.0008,.0011):rnd(.0005,.0007);let ok=true;if(Z[zi].sub&&!subOK(x,y,ar))continue;
    for(const o of out)if(Math.hypot(o.x-x,o.y-y,o.z-z)<(o.ar+ar)*SP[0]+SP[1]){ok=false;break;}if(!ok)continue;
    for(const o of pores)if(!o.face&&Math.hypot(o.x-x,o.y-y,o.z-z)<ar*1.4+o.r*2){ok=false;break;}if(!ok)continue;   /* 鼻の毛穴の上には置かない */
    const Ln=rnd(.0026,.0044)*(bg?1.25:1),pus=rnd()<.45?rnd(.55,1):rnd(0,.25);   /* pus＝膿の黄色さ（0＝白、1＝黄色） */
    out.push({tri:t,u,v,x,y,z,zone:'acne',w:1,acne:1,ar,pus,bt:rnd(.45,1),kind:'soft',r:clamp(ar*.42,.00021,.00036),L:Ln,hard:rnd(.06,.18),ox:0,weak:0,kap:rnd(1.7,2.8)/Ln,
      col:[lerp(.98,.95,pus),lerp(.96,.85,pus),lerp(.9,.5,pus)],e0:rnd(.00004,.00008)/Ln,seed:rnd(),ang:rnd(-2.4,2.4)});}};
  if(want>0){pass(1,[2.4,.0008],3000);if(n&&out.length<want)pass(1.22,[1.7,.0003],want*400);}
  /* ほお・おでこ：別の乱数で。前を向いた面だけ、目のまわり・髪の生える所には置かない */
  if(want2>0){let s2=(seed^0xACE2F)>>>0||1;const r2=(a,b)=>{s2=(s2*1664525+1013904223)>>>0;const r=s2/4294967296;return a===undefined?r:a+(b-a)*r;};
    const aE=A.aEye,aR=A.aReg,Q=K2.map(k=>({k,w:ACNE2_W[k],t:[],c:[],a:0})),n0=out.length;
    for(let t=0;t<I.length;t+=3){const ia=I[t],ib=I[t+1],ic=I[t+2],a=ia*3,b=ib*3,c=ic*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3;if(Math.abs(cx)>.076||cy>.085||cy<-.118||pos[a+2]<.022||pos[b+2]<.022||pos[c+2]<.022)continue;if(aR&&(aR[ia*4]>.01||aR[ib*4]>.01||aR[ic*4]>.01||aR[ia*4+1]>.01||aR[ib*4+1]>.01||aR[ic*4+1]>.01))continue;
      if(aE&&(aE[a+1]<16||aE[b+1]<16||aE[c+1]<16))continue;if(aR&&(aR[ia*4+2]>.01||aR[ib*4+2]>.01||aR[ic*4+2]>.01))continue;
      if(okAt&&!(okAt(pos[a],pos[a+1],pos[a+2],ia)&&okAt(pos[b],pos[b+1],pos[b+2],ib)&&okAt(pos[c],pos[c+1],pos[c+2],ic)))continue;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,Ar=Math.hypot(nx,ny,nz)/2;if(Ar<1e-12||nz/(2*Ar)<0||ny/(2*Ar)<-.45)continue;
      for(const q of Q){const w=w2(L,q.k,cx,cy,dax);if(w>.12){q.a+=Ar*Math.sqrt(w);q.t.push(t);q.c.push(q.a);}}}
    const WS2=Q.reduce((s,q)=>s+(q.t.length?q.w:0),0);
    for(let it=0;it<want2*300+600&&out.length-n0<want2&&WS2>0;it++){let u0=r2()*WS2,q=null;for(const o of Q){if(!o.t.length)continue;q=o;if(u0<o.w)break;u0-=o.w;}
      const r=r2()*q.a;let lo=0,hi=q.c.length-1;while(lo<hi){const m=(lo+hi)>>1;if(q.c[m]<r)lo=m+1;else hi=m;}
      const t=q.t[lo];let u=r2(),v=r2();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
      const ww=w2(L,q.k,x,y,dax);if(ww<.12||r2()>Math.sqrt(ww))continue;
      if(okAt&&!okAt(x,y,z))continue;
      const bg=r2()<.2,ar=bg?r2(.0008,.0011):r2(.0005,.0007);let ok=true;
      for(const o of out)if(Math.hypot(o.x-x,o.y-y,o.z-z)<(o.ar+ar)*2.4+.0008){ok=false;break;}if(!ok)continue;
      for(const o of pores)if(!o.face&&Math.hypot(o.x-x,o.y-y,o.z-z)<ar*1.4+o.r*2){ok=false;break;}if(!ok)continue;
      const Ln=r2(.0026,.0044)*(bg?1.25:1),pus=r2()<.45?r2(.55,1):r2(0,.25);
      out.push({tri:t,u,v,x,y,z,zone:'acne',at:q.k,w:1,acne:1,ar,pus,bt:r2(.45,1),kind:'soft',r:clamp(ar*.42,.00021,.00036),L:Ln,hard:r2(.06,.18),ox:0,weak:0,kap:r2(1.7,2.8)/Ln,
        col:[lerp(.98,.95,pus),lerp(.96,.85,pus),lerp(.9,.5,pus)],e0:r2(.00004,.00008)/Ln,seed:r2(),ang:r2(-2.4,2.4)});}}
  /* ニキビのまわり（赤いふち）の、顔の細かい毛穴はどける（鼻の毛穴は動かさない）。番号はつけ直す */
  if(out.length){const keep=pores.filter(o=>!o.face||!out.some(a=>Math.hypot(o.x-a.x,o.y-a.y,o.z-a.z)<a.ar*2.2+o.r));if(keep.length<pores.length){pores.length=0;for(const o of keep){o.i=pores.length;pores.push(o);}}}
  for(const p of out){p.i=pores.length;pores.push(p);}
  return out.length;}
