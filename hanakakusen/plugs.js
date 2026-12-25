/* 角栓除去（技術試作1、2026-12-03）：毛穴ごとの角栓の実体
   - 置き場所：共通の頭の網の上（三角形の番号 tri と、その中の位置 u・v）。形をつまみで動かしても、同じ肌の点についていく。展開図の上の場所 uv も持つ（あとでオイル・パックの絵をのせるとき用）
   - 角栓：1本ずつ、根元が細く頭が太い管（12角形 × 10段＋丸い頭）。毛穴の中にある分は出口の輪にたたんであり、押し出されると中身（e＝外に出た割合）がのびる
   - 毛穴：肌のすぐ上に貼る小さな板（穴の暗さ・ふちの盛り上がり・赤み）。掛け算でのせるので、肌の光と影はそのまま残る
   - 肌が沈む・弾む（skin.js の press）と同じ式で、角栓の根元と毛穴の板も動かす（PRESS_GL。main.js が肌の式に入れる輪の形の沈みと同じもの）
   数字（太さ・長さ・色・硬さ）は、作者の参考動画（2026-12-03）と調べたものから Claude が決めた下書き */

/* 肌の沈みの式（skin.js の PRESS_N と同じ。uPrK＞0 のときは、プッシャーの輪の形：輪の下が沈み、輪のまんなかが少しふくらむ） */
export const PRM='5.5';
export const PRESS_PARS='uniform vec4 uPrC,uPrD;uniform float uPrK;';
export const pressGL=(p,n,soft)=>`vec3 prOff=vec3(0.);float prF=0.;if(uPrC.w>0.&&${soft}>0.){vec3 dq=${p}-uPrC.xyz;float R2=uPrC.w*uPrC.w,r2=dot(dq,dq)/R2;if(r2<9.){prF=(exp(-r2)-uPrK*exp(-r2*${PRM}))*${soft};prOff=-${n}*uPrD.w*prF+uPrD.xyz*prF;}}`;

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
/* 肌を焼く式（skin.js の G）と同じ、ぼんやりした丸 */
const G=r=>r<.3?lerp(1,.72,r/.3):r<.6?lerp(.72,.27,(r-.3)/.3):r<.85?lerp(.27,.05,(r-.6)/.25):r<1?lerp(.05,0,(r-.85)/.15):0;

/* 鼻のどこか（もとの形の点 x,y → 鼻すじ・鼻先の重み、小鼻の重み）。skin.js の「鼻の黒ずみ」と同じ場所 */
/* 鼻の三角形ぜんぶ（鼻すじの上 〜 小鼻のいちばん下。両わきは、鼻とほおのさかい目の少し外まで）。上へ行くほど、まばら。
   2026-12-03 作者の感想：鼻すじ・鼻先・小鼻だけだと「逆さのT字」に見えた。本物は、鼻のわきや、小鼻と鼻すじの際にもある */
export function noseTri(x,y,dax=0){const t=clamp((-.004-y)/.04,0,1),hw=lerp(.0066,.0262+dax,Math.pow(t,1.15)),ax=Math.abs(x);
  return (1-ss(hw-.0035,hw+.0012,ax))*ss(-.002,-.012,y)*ss(-.0495,-.0455,y)*lerp(.4,1,ss(.12,.6,t));}   /* 下は小鼻のつけ根まで（鼻の下・上くちびるには置かない） */
export function noseW(x,y,dax=0){const b=Math.max(G(Math.hypot(x/.0098,(y+.031)/.021)),G(Math.hypot(x/.012,(y+.0405)/.009))),a=G(Math.hypot((Math.abs(x)-.0165-dax)/.0088,(y+.0405)/.0082));return [b,a];}

/* 小鼻の横（2026-12-04、作者の判断：毛穴の範囲を小鼻の横まで広げる）：小鼻のふち（ほおとの溝）から外へ、ほおのはじまりまで。
   鼻の毛穴の並び（placePores の1回目）はそのまま、2回目でここにだけ足す（区分 cheek）。鼻よりまばらで、細く短い角栓 */
export function cheekW(x,y,dax=0){const e=Math.hypot((Math.abs(x)-.0285-dax)/.0088,(y+.0435)/.0098);return (1-ss(.5,1,e))*ss(-.033,-.037,y);}

/* 極みのパックの形（2026-12-09）：毛穴を置ける三角形（placePores と同じ式・同じえらび方：重み・下向きの面・鼻の穴）の外がわの線。
   |x| を 0.5mm ごとに、上のはし・下のはし（ワールドの y、なければ null）。三角形ごとの「毛穴の置かれやすさ」（面積×重み）で、はしの q だけは切る
   （鼻柱の下の、ほとんど毛穴の来ない小さな三角形までおおうと、パックが鼻の穴にかかるため）。毛穴の並び・乱数には何もしない（読むだけ）。密度・種には関係しない */
export function poreEnv(T,pos,{dax=0,nostril=null,nose=null,q=.004}={}){const F=nose&&Object.keys(nose).length?nose:null,fy=fitY(F&&F.fit),I=T.index,N=92,TP=[],BT=[];for(let k=0;k<=N;k++){TP.push([]);BT.push([]);}
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3,cz=(pos[a+2]+pos[b+2]+pos[c+2])/3;if(cz<.058)continue;
    const cm=fy?fy(cy):cy;let w=0;
    if(Math.abs(cx)<=.034&&cy<=0&&cy>=-.056){const [wb,wa]=noseW(cx,cm,dax);w=Math.max(Math.min(1,wb+wa),noseTri(cx,cm,dax));}
    if(w<.06&&Math.abs(cx)<=.042&&cy<=-.03&&cy>=-.056)w=cheekW(cx,cm,dax);if(w<.06)continue;
    const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz);if(A<1e-12||ny/A<-.72)continue;
    if(nostril){const e=Math.hypot((Math.abs(cx)-nostril.c[0])/(nostril.r[0]*1.5),(cy-nostril.c[1])/(nostril.r[1]*1.6),(cz-nostril.c[2])/(nostril.r[2]*1.5));if(e<1)continue;}
    const m=A*Math.pow(w,.7),ys=[pos[a+1],pos[b+1],pos[c+1]],xs=[Math.abs(pos[a]),Math.abs(pos[b]),Math.abs(pos[c])],y0=Math.min(...ys),y1=Math.max(...ys);
    for(let k=Math.round(Math.min(...xs)/.0005);k<=Math.min(N,Math.round(Math.max(...xs)/.0005));k++){TP[k].push([y1,m]);BT[k].push([y0,m]);}}
  const cut=(l,dir)=>{if(!l.length)return null;l.sort((u,v)=>dir*(v[0]-u[0]));let tot=0;for(const e of l)tot+=e[1];let s=0;for(const e of l){s+=e[1];if(s>=tot*q)return e[0];}return l[l.length-1][0];};
  return TP.map((l,k)=>[k*.0005,cut(l,1),cut(BT[k],-1)]);}

/* ===== ほかの人の鼻（2026-12-04、枝 hanakakusen-people。ご意見箱の「ほかの人・ほかの鼻」「角栓の種類」から） =====
   部長は {}（何も変えない。毛穴の番号・場所・角栓は前の版と同じ）。
   fit＝鼻の形の合わせ：noseTri・noseW・cheekW は部長・新卒の鼻の高さで作ってある。先輩は鼻の下半分が短い（鼻先 −36.5mm は同じ、鼻の穴 −44.7mm・鼻の下 −48mm。部長は −47.8・−51.4）ので、
        y0 より下を k 倍にのばしてから式に入れる（横幅は、肌と同じ dax＝小鼻の幅の差で合っている。3人の鼻とほおの溝は 部長 21.5・新卒 18.5・先輩 17.5mm）
   n・cheek＝毛穴の数（部長を1として）、zw＝区分ごとの置きやすさ、r・L・hard＝太さ・長さ・かたさの倍、ox＝黒い頭をのこす割合、big＝大物（片側の本数）
   mix＝角栓の種類（markKinds。毛穴を置く乱数とは別の乱数でえらぶ）：soft＝白くてやわらかい・長い／hair＝毛まじり（区分ごとの割合）、tip＝毛先が毛穴からのぞく長さの倍（0＝のぞかない）、
        keep＝1 なら毛まじりにしても角栓の太さ・色・黒い頭を変えない、bigSoft＝大物を「太くて長い白」にする、after＝大物のあとから白いのが出てくる割合 */
export const NOSES={
  boss:{},
  shin:{n:.7,cheek:.6,hard:.72,ox:.3,big:1,
    hairX:2,mix:{soft:{ala:.5,tip:.55,side:.42,bridge:.32,cheek:.3},hair:{ala:.1,tip:.08,side:.05,bridge:.03,cheek:.06},tip:1,bigSoft:1,after:1}},
  senpai:{fit:{y0:-.03,k:1.22},n:.34,cheek:.3,zw:{ala:1,tip:.62,side:.22,bridge:.1},r:.74,L:.7,hard:.9,ox:.22,big:0,
    mix:{soft:{ala:.3,tip:.3,side:.2,bridge:.2,cheek:.2},sL:.55,sR:.82}},
  /* 専務（2026-12-08）：部長の頭につまみをかけた形（鼻が大きい）。部長より多く・太く・長く・かたく・黒い頭が多く・色がくすむ。大物は片側3本。
     oxUp＝黒くない頭を黒くする割合、dirt＝色のくすみ（0〜1）。どちらも tune の中だけ（部長・新卒・先輩は通らない）。数字は Claude の下書き */
  senmu:{n:1.45,n150:1.02,hairX:2.5,cheek:1.6,zw:{ala:1,tip:1,side:1,bridge:.9},r:1.14,L:1.2,hard:1.12,oxUp:.4,dirt:.38,big:3,
    mix:{hair:{ala:.09,tip:.07,side:.05,bridge:.03,cheek:.05},keep:1,tip:.5,after:1},
    /* 新しい種類（2026-12-08、段階2）：long＝すごく長い（2〜3cm）、hard＝硬くてゴリゴリ、deep＝深く埋まっている。markNew がえらぶ（区分ごとの割合、longMax＝長いのの本数の上限） */
    nk:{long:{ala:.06,tip:.04},longMax:4,hard:{ala:.12,tip:.12,side:.1,bridge:.08,cheek:.06},deep:{ala:.09,tip:.09,side:.08,bridge:.05,cheek:.05}}}};
NOSES.santa={n:1.1,hairX:0,cheek:1.4,zw:{ala:1,tip:1,side:1,bridge:.9},r:1.12,L:1.25,hard:.95,ox:.5,big:3,xm:{red:.37,green:.37},   /* サンタ（2026-12-18）：赤と緑の角栓がたくさん（xm＝割合。のこりはふつうの色）。markXmas がえらぶ */
  mix:{soft:{ala:.2,tip:.2,side:.15,bridge:.12,cheek:.12},keep:1,after:1}};
/* 部長にも新しい種類を少しまぜる案（作者が見て決める。#mix を付けたときだけ）：毛まじりを少し（押す前の見た目は変えない）、大物のあとから白いのが出る */
export const BOSS_MIX={hair:{ala:.07,tip:.06,side:.03},keep:1,tip:0,after:1,fix:420,hairX:2,
  /* 部長にも新しい種類を少し（2026-12-08）：硬いのだけ。keep＝押す前の見た目を変えない。
     長い角栓は、外に出ている長さを同じにしても、頭の曲がり方が全体の長さで変わり、押す前の絵が数画素ちがった。埋まった角栓は影が出る。なので部長には入れない */
  nk:{hard:{ala:.04,tip:.04,side:.03},keep:1}};   /* fix＝毛まじりの数を、密度で増やさない（毛穴がこの数より多いときは割合を下げる。密度50で約13本のまま） */
const fitY=f=>f?(y=>y<f.y0?f.y0+(y-f.y0)*f.k:y):null;
/* 人ごとの角栓のちがい（部長では呼ばない） */
function tune(p,F,rnd){p.r*=F.r||1;p.L*=F.L||1;p.hard=clamp(p.hard*(F.hard||1),.04,.95);
  if(F.ox!=null&&p.ox>.4&&rnd()>F.ox){p.ox=rnd(0,.2);p.e0=rnd(.00004,.00012)/p.L;}
  if(F.r||F.L)p.e0=Math.min(p.e0*(1/(F.L||1)),.2);
  if(F.oxUp&&p.ox<=.4&&rnd()<F.oxUp){p.ox=rnd(.5,.95);p.e0=rnd(.00001,.00004)/p.L;}   /* 専務：黒い頭をふやす */
  if(F.dirt){const k=F.dirt*rnd(.35,1);p.col=[p.col[0]*(1-.18*k),p.col[1]*(1-.3*k),p.col[2]*(1-.5*k)];}}   /* 専務：色を黄土色の側へくすませる */

/* ===== 毛穴を置く（決まった乱数。同じ人なら、いつも同じ場所） ===== */
/* dens（技術試作5、作者の希望で「毛穴の密度」のつまみ）：0.5＝今までと同じ並び（360個）。小さいほどまばら、大きいほど毛穴どうしの間をつめて数をふやす（いちばんで約2倍） */
export function placePores(T,pos,nrm,{dax=0,nostril=null,seed=0x4B414B,max=360,dens=.5,cheek=70,nose=null,mix=null,tn=null,face=null}={}){
  const F=nose&&Object.keys(nose).length?nose:null,fy=fitY(F&&F.fit);if(F){const nn=F.n150!=null&&dens>.5?(F.n||1)+(F.n150-(F.n||1))*Math.min(1,(dens-.5)/2.5):(F.n||1),cr=nn/(F.n||1);max=Math.round(max*nn);cheek=cheek*(F.cheek==null?1:F.cheek)*cr;}   /* n150：密度150のときの数（専務は重くなりすぎないように、密度50より上で数をへらしていく） */   /* 部長（F＝null）は、下の式・乱数の使い方が前の版と同じ */
  const DF=dens<.5?lerp(1.55,1,dens*2):dens<=1?lerp(1,.72,(dens-.5)*2):dens<=1.5?lerp(.72,.6,(dens-1)*2):lerp(.6,.4,Math.min(1,(dens-1.5)/1.5));   /* 2026-12-04：上限を 1.5（つまみ 150）に。1〜1.5 は毛穴どうしの間を .72→.6 にゆっくりつめる */if(DF!==1)max=Math.round(max/(DF*DF));const ITS=DF<1?Math.round(60000*Math.max(1,(.6/DF)*(.6/DF))):20000;
  /* 鼻のほかの場所（2026-12-11 夜、作者の希望）：上限の数はふやさず、鼻（＋小鼻の横）の数から face.s（割合）をまわす。なし（face＝null）なら前と同じ */
  let FS=0,FB=0;if(face&&face.s>0){FS=clamp(face.s*(face.k||1),0,.8);FB=Math.round(max+(cheek>0?cheek/(DF*DF):0));max=Math.round(max*(1-FS));cheek*=1-FS;}   /* 2026-12-08 夜：上限を 3（つまみ 300）に。1.5〜3 は .6→.4（作者の希望：もっとびっしり、重くなる限界まで）。1.5 以下は前と同じ */
  let sd=seed>>>0;const rnd=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};
  const I=T.index,tris=[],cum=[];let area=0;
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3,cz=(pos[a+2]+pos[b+2]+pos[c+2])/3;
    if(cz<.058||Math.abs(cx)>.034||cy>.0||cy<-.056)continue;const cm=fy?fy(cy):cy,[wb,wa]=noseW(cx,cm,dax),wt=Math.max(Math.min(1,wb+wa),noseTri(cx,cm,dax));if(wt<.06)continue;
    const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz)/2;if(A<1e-12)continue;
    if(ny/(2*A)<-.72)continue;   /* 鼻の下の面（鼻の穴のまわり・鼻柱）には置かない */
    area+=A*wt;tris.push(t);cum.push(area);}
  const pores=[],cell=.0012,grid=new Map(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
  const near=(x,y,z,d)=>{const cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell),R=Math.ceil(d/cell);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(let k=-R;k<=R;k++){const l=grid.get((cx+i)+','+(cy+j)+','+(cz+k));if(l)for(const q of l)if(Math.hypot(q.x-x,q.y-y,q.z-z)<d)return true;}return false;};
  for(let it=0;it<ITS&&pores.length<max;it++){
    /* 面積と鼻の重みに合わせて三角形をえらぶ */
    const r=rnd()*area;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}
    const t=tris[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
    const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
    const ym=fy?fy(y):y,[wb,wa]=noseW(x,ym,dax),ww=Math.max(Math.min(1,wb+wa),noseTri(x,ym,dax));if(rnd()>Math.pow(ww,.7))continue;
    if(nostril){const e=Math.hypot((Math.abs(x)-nostril.c[0])/(nostril.r[0]*1.5),(y-nostril.c[1])/(nostril.r[1]*1.6),(z-nostril.c[2])/(nostril.r[2]*1.5));if(e<1)continue;}
    /* 区分：小鼻／鼻先／鼻すじ（まんなかの峰）／鼻のわき（峰と小鼻・ほおのあいだ） */
    const zone=wa>.12&&wa>wb*.85?'ala':(ym<-.0335&&Math.abs(x)<.0125?'tip':(Math.abs(x)<.0062?'bridge':'side'));if(F&&F.zw&&rnd()>(F.zw[zone]==null?1:F.zw[zone]))continue;
    const dmin=zone==='bridge'?lerp(.0024,.00165,ww):zone==='side'?lerp(.0021,.00142,ww):lerp(.0019,.00128,ww);if(near(x,y,z,dmin*DF))continue;
    const k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);
    /* 1本ずつのちがい。小鼻＝太く長く、先が黒いものが多い／鼻先＝中くらい、白〜黄色／鼻すじ＝細く短く、やわらかい */
    const big=rnd(),Z=zone==='ala'?{r:[.0002,.0004],L:[.0022,.0046],ox:.58,hd:[.4,.95]}:zone==='tip'?{r:[.00017,.00034],L:[.0016,.0037],ox:.42,hd:[.2,.85]}:zone==='side'?{r:[.00014,.00029],L:[.0011,.003],ox:.3,hd:[.12,.7]}:{r:[.00012,.00023],L:[.0009,.0024],ox:.15,hd:[.08,.6]};
    const hard=rnd(Z.hd[0],Z.hd[1]),ox=rnd()<Z.ox?rnd(.45,1):rnd(0,.22),yel=rnd();
    const p={i:pores.length,tri:t,u,v,x,y,z,zone,w:ww,
      r:lerp(Z.r[0],Z.r[1],big*big*big*.7+big*.3),L:lerp(Z.L[0],Z.L[1],rnd())*(.75+.5*big),hard,ox,
      /* 色：白っぽいクリーム 〜 黄色 〜 少し緑がかった黄色（参考動画で、鼻から出た角栓は黄緑がかったクリーム色だった） */
      col:[lerp(.95,.9,yel),lerp(.9,.8,yel)+rnd(-.02,.02),lerp(.76,.5,yel)+rnd(-.04,.04)],
      e0:0,seed:rnd(),kap:rnd(240,760),ang:rnd(-2.4,2.4),weak:(1-hard)*rnd()>.42?rnd(.38,.78):0};
    p.e0=(ox>.4?rnd(.00001,.00004):rnd(.00004,.00012))/p.L;   /* はじめから外に出ている長さ：黒い頭は肌とほぼ同じ高さ、白い頭は少し盛り上がる */
    if(F)tune(p,F,rnd);
    grid.get(k).push(p);pores.push(p);}
  /* 2回目：小鼻の横。三角形のえらび方・置き方は1回目と同じ。鼻の毛穴と近すぎる所には置かない（同じ grid） */
  if(cheek>0){const cmax=pores.length+Math.round(cheek/(DF*DF)),ct=[],cc=[];let ca=0;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3,cz=(pos[a+2]+pos[b+2]+pos[c+2])/3;
      if(cz<.058||Math.abs(cx)>.042||cy>-.03||cy<-.056)continue;const wt=cheekW(cx,fy?fy(cy):cy,dax);if(wt<.06)continue;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz)/2;if(A<1e-12)continue;
      if(ny/(2*A)<-.72)continue;ca+=A*wt;ct.push(t);cc.push(ca);}
    for(let it=0;it<ITS&&ct.length&&pores.length<cmax;it++){
      const r=rnd()*ca;let lo=0,hi=cc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cc[m]<r)lo=m+1;else hi=m;}
      const t=ct[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
      const ww=cheekW(x,fy?fy(y):y,dax);if(rnd()>Math.pow(ww,.7))continue;
      if(near(x,y,z,lerp(.0027,.0019,ww)*DF))continue;
      const k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);
      const big=rnd(),hard=rnd(.1,.62),ox=rnd()<.34?rnd(.45,1):rnd(0,.22),yel=rnd();
      const p={i:pores.length,tri:t,u,v,x,y,z,zone:'cheek',w:ww,
        r:lerp(.00012,.00025,big*big*big*.7+big*.3),L:lerp(.0008,.0023,rnd())*(.75+.5*big),hard,ox,
        col:[lerp(.95,.9,yel),lerp(.9,.8,yel)+rnd(-.02,.02),lerp(.76,.5,yel)+rnd(-.04,.04)],
        e0:0,seed:rnd(),kap:rnd(240,760),ang:rnd(-2.4,2.4),weak:(1-hard)*rnd()>.42?rnd(.38,.78):0};
      p.e0=(ox>.4?rnd(.00001,.00004):rnd(.00004,.00012))/p.L;
      if(F)tune(p,F,rnd);
      grid.get(k).push(p);pores.push(p);}}
  markBig(pores,F&&F.big!=null?F.big:2,seed===0x4B414B?0xB16B16:((seed^0x9E3779B9)>>>0));
  const mx=mix||(F&&F.mix);if(mx)markKinds(pores,mx,((seed^0x51ED270B)>>>0)||1);
  let nk=(F&&F.nk)||(mix&&mix.nk);if(tn&&tnOn(tn.nk))nk=nkScale(nk,tn.nk/.5);if(nk)markNew(pores,nk,((seed^0x6EE71A2B)>>>0)||1);
  {const hm=mx||{keep:1,tip:.6},hx=(F&&F.hairX!=null)?F.hairX:mix&&mix.hairX!=null?mix.hairX:1,v=tn&&tn.hair!=null?tn.hair:.5;if(hx!==1||Math.abs(v-.5)>.004)hairPass(pores,hm,hx,v,((seed^0x7A11B0C3)>>>0)||1);}
  if(tn)tuneAll(pores,tn,((seed^0x2B3C4D5E)>>>0)||1);   /* 新しい種類は、さらに別の乱数で（今までの種類・大物・毛穴の番号と場所は変えない） */
  /* 2026-12-14（作者の感想「あご・唇の下に密集しすぎ」）：ほお・おでこ・フェイスラインにも置くときは、眉間・あごの数の FACE2_MOVE をそちらへまわす（上限の数はふやさない、のまま） */
  const F3=Math.round(FB*FS),F2on=FS>0&&face.L&&face.A&&face.v2&&face.sh2!==0,F3none=!!(face&&face.sh)&&!['lipc','chin','mid'].some(k=>face.sh[k]>0),F3n=F3none?0:F2on?Math.round(F3*(1-FACE2_MOVE)):F3;
  if(FS>0&&face.L){const n0=pores.length;facePass(T,pos,pores,grid,near,key,face,F3n,((seed^0x3FACE1)>>>0)||1);if(tn&&pores.length>n0)tuneAll(pores.slice(n0),tn,((seed^0x4FACE2)>>>0)||1);}
  /* 4回目：ほお・おでこ（2026-12-14）。眉間・あごのあとに、また別の乱数で足す（ここまでの毛穴は1本も変えない）。face.A（目・髪の場所の数字）がなければ置かない */
  if(F2on){const n0=pores.length;
    face2Pass(T,pos,pores,grid,near,key,face,F3-F3n+Math.min(FACE2_CAP,Math.round(F3*FACE2_K)),dax,fy,((seed^0x5FACE3)>>>0)||1);if(tn&&pores.length>n0)tuneAll(pores.slice(n0),tn,((seed^0x6FACE4)>>>0)||1);}
  if(F&&F.xm)markXmas(pores,F.xm,((seed^0x58A5C0DE)>>>0)||1);   /* サンタ：赤・緑（ほお・眉間の分も。いちばん最後に色だけ変える） */
  return pores;
}
/* ===== 3回目：鼻のほかの場所（2026-12-11、枝 hanakakusen-face1。作者の決定：眉間とあごまわりだけ。おでこ・ほお全体はつぎのカード） =====
   鼻（1回目）・小鼻の横（2回目）・種類・大物のあとで、別の乱数で足す（鼻の毛穴の番号・場所・角栓は1本も変えない）。
   場所は人ごとの目じるし（face.L：眉間 gy・鼻のつけ根 ny・口 my・口の幅 mw・あご先 pg）から。区分：
   mid＝眉間（細く短め）／chin＝あご先・口の下（黒い頭が多め）／lipc＝唇とあごのあいだ（小さく白めのつぶつぶ。ご意見箱「舌で押すとブツブツの所」）
   量：鼻よりまばら。密度のつまみで増えるが、鼻よりゆっくり（毛穴どうしの間は √DF）、数に上限（FACE_MAX×人の倍 face.k） */
export const FACE_N={boss:1,shin:.9,senpai:.7,senmu:1.15,santa:.55},FACE_S0=.45,FACE_SH={lipc:.2,chin:.5,mid:.3},FACE_SH0={lipc:.48,chin:.37,mid:.15};   /* FACE_SH0＝ほお・おでこ・フェイスラインを出す前（FACE2_PUB が false で face.v2 がないとき）の分け方。前の版とまったく同じ */   /* FACE_N＝人ごとの割合の倍。FACE_S0＝はじめの割合（設定でかえられる）、FACE_SH＝場所ごとの分け方 */
export function faceZones(L,v2=true){return v2?{L,v2,mid:{c:[0,(L.ny+L.gy)/2+.005],r:[.016,(L.gy-L.ny)/2+.013]},chin:{c:[0,L.pg+.003],r:[.031,.02]},my:L.my,mw:L.mw}
  :{L,v2,mid:{c:[0,(L.ny+L.gy)/2+.004],r:[.0095,(L.gy-L.ny)/2+.0095]},chin:{c:[0,L.pg-.0025],r:[.018,.0115]},my:L.my,mw:L.mw};}   /* v2＝false：前の版の場所（ほお・おでこ・フェイスラインを出す前） */
const lipEdge=(Z,x)=>Z.my-.0121*Math.sqrt(Math.max(0,1-Math.pow(x/(Z.mw*1.12),2)));   /* 下くちびるのきわ（口をよける楕円の下のふち） */
/* 場所ごとの重み：lipc＝下くちびるのきわにそった帯（きわほどびっしり）、chin＝あご先、mid＝眉間 */
function faceWz(Z,k,x,y){if(k==='lipc'){const d=lipEdge(Z,x)-y;if(d<.0003)return 0;return Z.v2?(1-ss(.004,.013,d))*(1-ss(Z.mw*.75,Z.mw*1.1,Math.abs(x))):(1-ss(.0018,.0065,d))*(1-ss(Z.mw*.62,Z.mw*.88,Math.abs(x)));}
  if(Math.pow(x/(Z.mw*1.12),2)+Math.pow((y-Z.my)/.0128,2)<1)return 0;
  const z=Z[k],e=Math.hypot((x-z.c[0])/z.r[0],(y-z.c[1])/z.r[1]);return 1-ss(Z.v2?.72:.5,1,e);}   /* 2026-12-14、作者の感想「唇の下に密集しすぎ・不自然」：あご・眉間を広く平らに、くちびるのきわの帯は広くうすく */
function facePass(T,pos,pores,grid,near,key,face,total,fseed){let sd=fseed>>>0;const rnd=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};
  const V2=!!face.v2,Z=faceZones(face.L,V2),I=T.index,SH=face.sh||(V2?FACE_SH:FACE_SH0);let n=0;
  for(const zone of ['lipc','chin','mid']){const want=Math.round(total*(SH[zone]||0));if(want<1)continue;
    const ct=[],cc=[];let ca=0,A0=0;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3;
      if(Math.abs(cx)>(V2?.04:.034)||cy>.05||cy<-.125)continue;const w=faceWz(Z,zone,cx,cy);if(w<.04)continue;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz)/2;if(A<1e-12)continue;
      if(nz/(2*A)<.45||ny/(2*A)<-.55)continue;   /* 前を向いた面だけ（あごの下・鼻の下には置かない） */
      ca+=A*w;A0+=A*w;ct.push(t);cc.push(ca);}
    if(!ct.length)continue;
    /* 毛穴どうしの間：その場所の広さと数から（数がふえるほど、つまる）。きわほど重みが大きいので、きわはさらにびっしり */
    const dm=clamp(.78*Math.sqrt(A0/want),.00055,.0045);let got=0;
    for(let it=0;it<want*60&&got<want;it++){
      const r=rnd()*ca;let lo=0,hi=cc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cc[m]<r)lo=m+1;else hi=m;}
      const t=ct[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
      const ww=faceWz(Z,zone,x,y);if(ww<.04||rnd()>Math.pow(ww,.6))continue;
      if(near(x,y,z,dm*lerp(1.25,.85,ww)))continue;
      const k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);
      const big=rnd(),Q=zone==='mid'?{r:[.00008,.00017],L:[.0006,.0015],ox:.25,hd:[.1,.5]}:zone==='lipc'?{r:[.00008,.00016],L:[.0005,.0013],ox:.3,hd:[.08,.4]}:{r:[.0001,.00022],L:[.0008,.0022],ox:.55,hd:[.2,.72]};
      const hard=rnd(Q.hd[0],Q.hd[1]),ox=rnd()<Q.ox?rnd(.45,1):rnd(0,.22),yel=rnd(),wh=zone==='lipc'&&ox<.4;
      const p={i:pores.length,tri:t,u,v,x,y,z,zone,w:ww,face:1,
        r:lerp(Q.r[0],Q.r[1],big*big*big*.7+big*.3),L:lerp(Q.L[0],Q.L[1],rnd())*(.75+.5*big),hard,ox,
        col:wh?[.97,.95,lerp(.86,.78,yel)]:[lerp(.95,.9,yel),lerp(.9,.8,yel)+rnd(-.02,.02),lerp(.76,.5,yel)+rnd(-.04,.04)],
        e0:0,seed:rnd(),kap:rnd(240,760),ang:rnd(-2.4,2.4),weak:(1-hard)*rnd()>.42?rnd(.38,.78):0};
      p.e0=wh?rnd(.00012,.00022)/p.L:(ox>.4?rnd(.00001,.00004):rnd(.00004,.00012))/p.L;   /* 唇とあごのあいだは、白い頭が少し盛りあがる（つぶつぶ） */
      grid.get(k).push(p);pores.push(p);got++;n++;}}
  return n;}
/* ===== 4回目：ほお・おでこ（2026-12-14、枝 hanakakusen-face2。ご意見箱「ほお・おでこにも」から） =====
   眉間・あご（3回目）のあとで、また別の乱数で足す（鼻・小鼻の横・眉間・あごの毛穴の番号・場所・角栓は1本も変えない）。
   区分：chk＝ほお（細く短くまばら。小鼻寄りは少し多め・少し太め、外側ほど少ない）／fore＝おでこ（まんなかほど多い。黒い頭がまじる）。どちらも鼻ほど詰まっていない。
   置かない所：目のまわり（まぶたのふちから EYE mm まで。face.A.aEye）・眉（brows.js の眉のまんなかの筋 SP0・太さ HF0 の写し＋むだ毛の分）・髪の生える所（face.A.aReg の3つ目）・口のまわり・鼻（1回目の重みのある所）・横を向いた面。
   量：眉間・あごにまわした数（FB×FS）の FACE2_K 倍を、上限の「外」に足す（FACE2_CAP まで。角栓の量のスライダーで増え、びっしりでも重くなりすぎない）。場所ごとにも上限（FACE2_ZCAP）。
   分け方は face.sh2（なし＝おまかせ＝FACE2_SH）。眉間・あごをひとつもえらんでいないとき（face.sh がぜんぶ0）は、そちらの数もここにまわす（上限の数はふやさない、の決まりのまま） */
export const FACE2_SH={chk:.36,fore:.3,line:.34},FACE2_K=.9,FACE2_CAP=380,FACE2_MOVE=.45,FACE2_ZCAP={chk:420,fore:360,line:420};   /* line＝フェイスライン（あごの横〜耳の前。2026-12-14、作者の感想「もっと広い範囲に散らす。フェイスラインにも」） */
const B_SP=[[.012,.0186],[.016,.0212],[.022,.0236],[.03,.0254],[.038,.026],[.045,.0248],[.051,.0222],[.056,.019],[.06,.016]],B_HF=[[.012,.003],[.016,.005],[.022,.0056],[.032,.0052],[.041,.0042],[.049,.003],[.055,.0017],[.06,.0008]];
const plin=(P,x)=>{let i=0;while(i<P.length-2&&x>P[i+1][0])i++;const a=P[i],b=P[i+1];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1));};
export const browTop=ax=>ax<.006||ax>.068?-1:plin(B_SP,ax)+plin(B_HF,ax)+.0085;   /* 眉の上のふち＋むだ毛の分（これより上が、おでこ） */
export function face2W(L,k,x,y,dax=0,fy=null){const ax=Math.abs(x);
  if(k==='fore'){const bt=browTop(ax),y0=Math.max(L.gy+(ax>.068?-.004:.0125),bt),y1=(L.tr==null?.0788:L.tr)-.0125;if(y<=y0||y>=y1)return 0;
    return ss(y0,y0+.004,y)*(1-ss(y1-.006,y1,y))*lerp(1,.7,ss(.03,.07,ax));}   /* こめかみまで、ほぼ平らに */
  const ym=fy?fy(y):y,[wb,wa]=noseW(x,ym,dax);if(Math.max(Math.min(1,wb+wa),noseTri(x,ym,dax))>.03)return 0;
  if(Math.pow(x/(L.mw*1.3),2)+Math.pow((y-L.my)/.017,2)<1)return 0;   /* 口のまわり（ほうれい線の内がわ・口角）には置かない */
  if(y>=.002)return 0;
  /* ほお（chk）＝小鼻の外〜ほおのまんなか。フェイスライン（line）＝その外（耳の前まで）と下（あごの横。あご先の楕円＝3回目の chin の外） */
  const yB=L.my-.012,inner=ax<.05&&y>yB,top=1-ss(-.005,.002,y);
  if(k==='chk'){const g=ax-(.022+dax);if(!inner||g<0)return 0;return top*lerp(1,.65,ss(0,.028,g));}
  if(k==='line'){if(inner)return 0;const e=Math.hypot(x/.031,(y-(L.pg+.003))/.02);if(e<.92)return 0;return .9*top;}
  return 0;}
function face2Pass(T,pos,pores,grid,near,key,face,total,dax,fy,fseed){let sd=fseed>>>0;const rnd=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};
  const L=face.L,I=T.index,SH=face.sh2||FACE2_SH,aE=face.A.aEye,aR=face.A.aReg,OK=face.ok||null;let n=0;   /* face.ok(x,y,z)＝置いてよい所（main.js。ターバンの下とふちの陰を外す。なければ前と同じ） */
  for(const zone of ['chk','fore','line']){const want=Math.min(FACE2_ZCAP[zone],Math.round(total*(SH[zone]||0)));if(want<1)continue;const NZ=zone==='line'?-.12:zone==='chk'?.18:.12;
    const ct=[],cc=[];let ca=0;const EYE=zone==='chk'?15:12;
    for(let t=0;t<I.length;t+=3){const ia=I[t],ib=I[t+1],ic=I[t+2],a=ia*3,b=ib*3,c=ic*3,cx=(pos[a]+pos[b]+pos[c])/3,cy=(pos[a+1]+pos[b+1]+pos[c+1])/3;
      if(Math.abs(cx)>.076||cy>.085||cy<-.118||pos[a+2]<.022||pos[b+2]<.022||pos[c+2]<.022)continue;const w=face2W(L,zone,cx,cy,dax,fy);if(w<.04)continue;
      if(aR&&(aR[ia*4]>.01||aR[ib*4]>.01||aR[ic*4]>.01||aR[ia*4+1]>.01||aR[ib*4+1]>.01||aR[ic*4+1]>.01))continue;   /* 耳・首には置かない */
      if(aE&&(aE[a+1]<EYE||aE[b+1]<EYE||aE[c+1]<EYE))continue;if(aR&&(aR[ia*4+2]>.01||aR[ib*4+2]>.01||aR[ic*4+2]>.01))continue;
      if(OK&&!(OK(pos[a],pos[a+1],pos[a+2],ia)&&OK(pos[b],pos[b+1],pos[b+2],ib)&&OK(pos[c],pos[c+1],pos[c+2],ic)))continue;   /* ターバン（頭のタオル）の下・ふちの陰には置かない（2026-12-15） */
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,A=Math.hypot(nx,ny,nz)/2;if(A<1e-12)continue;
      if(nz/(2*A)<NZ||ny/(2*A)<-.5)continue;   /* あごの下には置かない。フェイスラインは横を向いた面にも置く */
      ca+=A*w;ct.push(t);cc.push(ca);}
    if(!ct.length)continue;
    const dm=clamp(.78*Math.sqrt(ca/want),.0009,.0045);let got=0;
    for(let it=0;it<want*60&&got<want;it++){
      const r=rnd()*ca;let lo=0,hi=cc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cc[m]<r)lo=m+1;else hi=m;}
      const t=ct[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      const x=pos[a]*w+pos[b]*u+pos[c]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
      const ww=face2W(L,zone,x,y,dax,fy);if(ww<.04||rnd()>Math.pow(ww,.6))continue;
      if(OK&&!OK(x,y,z))continue;
      if(near(x,y,z,dm*lerp(1.25,.85,ww)))continue;
      const k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);
      const big=rnd(),nk=zone==='chk'?lerp(1.3,1,ss(0,.016,Math.abs(x)-(.022+dax))):1,Q=zone==='chk'?{r:[.00007,.00014],L:[.0005,.0012],ox:.2,hd:[.08,.4]}:zone==='line'?{r:[.00008,.00016],L:[.0006,.0014],ox:.3,hd:[.1,.5]}:{r:[.00008,.00017],L:[.0006,.0015],ox:.42,hd:[.12,.55]};
      const hard=rnd(Q.hd[0],Q.hd[1]),ox=rnd()<Q.ox?rnd(.45,1):rnd(0,.22),yel=rnd();
      const p={i:pores.length,tri:t,u,v,x,y,z,zone,w:ww,face:1,face2:1,
        r:lerp(Q.r[0],Q.r[1],big*big*big*.7+big*.3)*nk,L:lerp(Q.L[0],Q.L[1],rnd())*(.75+.5*big)*nk,hard,ox,
        col:[lerp(.95,.9,yel),lerp(.9,.8,yel)+rnd(-.02,.02),lerp(.76,.5,yel)+rnd(-.04,.04)],
        e0:0,seed:rnd(),kap:rnd(240,760),ang:rnd(-2.4,2.4),weak:(1-hard)*rnd()>.42?rnd(.38,.78):0};
      p.e0=(ox>.4?rnd(.00001,.00004):rnd(.00004,.00012))/p.L;
      grid.get(k).push(p);pores.push(p);got++;n++;}}
  return n;}
/* ===== 角栓の種類（2026-12-04、ご意見箱「白っぽいのがにゅっと」「毛がついてくる」「長いのが最後に白い膿のようににゅるにゅる」「ぶりぶり」から） =====
   毛穴を置く乱数とは別の乱数でえらぶ（毛穴の番号と場所は変えない）。
   soft＝白くてやわらかい：細くて長い（4.5〜9mm）、黒い頭はほとんどない、弱い力でにゅるっと出る、途中で折れない、出てくると弧をえがいてたれる
   hair＝毛まじり：角栓の中をうぶ毛が通っている。毛は角栓より長く、角栓が抜けると、根元の白いふくろ（毛根）ごと抜けてくる
   after＝あとから出る白：大物が抜けたあと、同じ毛穴から白くてやわらかいのが、もう1本出てくる */
const softSpec=(rnd,zone,thick)=>{const zl=zone==='ala'||zone==='tip'?1:.72,L=thick?rnd(.0105,.0145):rnd(.0045,.0092)*zl;
  return {kind:'soft',r:thick?rnd(.00036,.00048):rnd(.00013,.00027),L,hard:rnd(.03,.18),ox:rnd()<.1?rnd(.25,.42):rnd(0,.08),weak:0,kap:rnd(1.7,2.8)/L,col:[.97,.95,.9],e0:rnd(.00005,.00013)/L,seed:rnd()};};
/* サンタの赤・緑の角栓：色の数字（p.col）に xm の印を付ける（折れたかけら・あとから出る角栓も、同じ col を持つので同じ色）。大物は赤白・緑白のしま（xm＝2） */
export function markXmas(pores,x,kseed){let sd=kseed>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  const mk=(red,st)=>{const k=rnd(-1,1),c=red?[.83+.05*k,.09+.03*k,.11+.02*k]:[.07+.03*k,.5+.06*k,.2+.04*k];c.xm=st?2:1;return c;};
  for(const p of pores){if(p.acne)continue;const u=rnd(),red=u<x.red,g=!red&&u<x.red+x.green;if(p.big){p.col=mk(u<.5,1);p.ox=0;if(p.after)p.after.col=mk(u>=.5,0);continue;}if(red||g){p.col=mk(red,0);p.ox=0;if(p.after)p.after.col=mk(!red,0);}}}
export function markKinds(pores,mix,kseed){let sd=kseed>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  const hk=mix.fix?Math.min(1,mix.fix/pores.length):1;
  for(const p of pores){
    if(p.big){if(mix.bigSoft){const big=p.big;Object.assign(p,softSpec(rnd,p.zone,true));p.big=big;}   /* 太くて長い白（ぶりぶり）。大物の印はのこす（プッシャー・パックで重い） */
      if(mix.after&&rnd()<mix.after){const a=softSpec(rnd,p.zone,false);a.L=rnd(.006,.0105);a.kap=rnd(1.7,2.8)/a.L;a.r=clamp(p.r*rnd(.5,.65),.00016,.00032);a.e0=.00008/a.L;p.after=a;}continue;}
    const zs=mix.soft&&mix.soft[p.zone]||0,zh=(mix.hair&&mix.hair[p.zone]||0)*hk,u=rnd();
    if(u<zs){Object.assign(p,softSpec(rnd,p.zone,false));if(mix.sL||mix.sR){p.L*=mix.sL||1;p.r*=mix.sR||1;p.kap/=mix.sL||1;p.e0/=mix.sL||1;}}   /* sL・sR＝白い角栓の長さ・太さの倍（先輩は短く細く） */
    else if(u<zs+zh)hairSpec(p,mix,rnd);}
  return pores;}
function hairSpec(p,mix,rnd){p.kind='hair';const tp=mix.tip==null?1:mix.tip,n=rnd()<.4?2:1;p.hair=[];
  for(let j=0;j<n;j++)p.hair.push({a:rnd(0,6.283),tip:rnd(.0014,.0032)*tp*(j?.6:1),tail:rnd(.0014,.003)*(j?.7:1),r:rnd(.000045,.00006),o:rnd(.1,.4),dark:rnd()});   /* 太さは本物のうぶ毛の2倍ほど（スマホの1画素＝約0.13mm で見えるように） */
  if(!mix.keep){p.hard=Math.max(p.hard,rnd(.45,.7));p.ox=Math.max(p.ox,rnd(.5,.9));p.r=Math.max(p.r,.00022);p.weak=0;p.e0=rnd(.00001,.00004)/p.L;}}
/* 毛まじりをふやす（2026-12-08 夜、作者の「毛まじりは人気なので、もっとふやしていい。調整でもいじれると面白い」から）。
   markKinds で決まった毛まじりはそのまま、別の乱数で、ふつうの毛穴を毛まじりに足す（hx＝区分ごとに、いまの数の何倍にするか。調整の「毛まじり」v で 0〜）。
   v＝0 で毛まじりなし、.5 で hx 倍（標準）、1 で hx×2.5 倍＋HAIR_ADD（毛まじりのないお客さまにも出る） */
const HAIR_ADD={ala:.08,tip:.07,side:.05,bridge:.03,cheek:.05};
function hairPass(pores,mix,hx,v,ts){let sd=ts>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  if(v<.004){for(const p of pores)if(p.kind==='hair'){p.kind=null;p.hair=null;}return;}
  const m=v<=.5?hx*v/.5:hx*(1+(v-.5)/.5*1.5),add=v>.5?(v-.5)/.5:0,Z={};
  for(const p of pores){const z=Z[p.zone]||(Z[p.zone]={n:0,h:0,c:[]});z.n++;if(p.kind==='hair')z.h++;else if(!p.kind&&!p.big&&!p.after)z.c.push(p);}
  for(const k in Z){const z=Z[k],want=Math.min(z.h+z.c.length,Math.round(z.h*m+z.n*(HAIR_ADD[k]||0)*add));
    if(want<z.h){let d=z.h-want;for(const p of pores)if(d>0&&p.zone===k&&p.kind==='hair'&&rnd()<.5+.5*(d/z.h)){p.kind=null;p.hair=null;d--;}continue;}
    let d=want-z.h;const c=z.c;for(let i=c.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[c[i],c[j]]=[c[j],c[i]];}
    for(let i=0;i<d&&i<c.length;i++)hairSpec(c[i],mix,rnd);}}
/* ===== 新しい角栓の種類（2026-12-08、段階2。ご意見箱「もっと長く・硬く・ほじらないと抜けない」から） =====
   long＝すごく長い：2〜3cm。大物の延長（big も立てる＝ピンセット・ヘラ・吸引器・パックで大物あつかい）。弱い所が2つあり、速く出すと途中で折れる
   hard＝硬くてゴリゴリ：q.lo（ゆるみ 0〜1）が1になるまで動かない。押す・引く・ヘラを往復させるたびに 1/3 ずつゆるむ（1回の当てで lim まで）。ゆるむたびにゴリッ（gori）
   deep＝深く埋まっている：q.dp（埋まり 1〜0）。皮膚の下に黒っぽい影（毛穴の板の jF）。押しつづけると dp が減り、0 で頭が出てくる（emerge）。はなすと少しずつ沈みもどる
   keep＝押す前の見た目を変えない（部長用）：外に出ている長さ（e0×L）・太さ・色・黒い頭はそのまま */
let BLOOD=1;export function setBlood(v){BLOOD=v?1:0;}
/* 抜いたあとの穴を目立たなくする（2026-12-16、ご意見箱「抜いたあとの穴が苦手」から。設定の「抜いたあとの穴を目立たなくする」、スマホに kakusen_hole）。
   オンのとき：角栓がぬけた毛穴の穴の大きさ・暗さ・ふちを、仕上げの引きしめ（tv）の見た目で、はじめから HOLE_LV まで引きしめておく（新しい見た目は作らない、完全には消さない）。
   赤みは tv のまま（引きしめの式の 3つ目）なので、仕上げでは今までどおり赤みが引き、穴ものこりの分（HOLE_LV→1）だけさらにうすくなる。オフ（0）は前と1つもちがわない */
let HOLE=0;export const HOLE_LV=.85;export function setHole(v){HOLE=v?HOLE_LV:0;}   /* ニキビの血（設定の「ニキビの血　あり｜なし」） */
const ACNE_K=2.4,ACNE_E=.32,ACNE_BRK=.62,ACNE_PK=.94,DRIP_K=22,DEEP_K=.75,DEEP_BACK=.3,HARD_STEP=.34,HARD_K=1.3,HS_DEEP=.022,HS_HARD=.02;
/* 「調整」の角栓のつまみ（2026-12-08、段階3）。tn＝{dirt 黒さ, len 長さ, hrd 硬さ, nk 新しい種類の量}、どれも .5＝そのお客さまの標準（何もしない＝乱数も使わない） */
const tnOn=v=>v!=null&&Math.abs(v-.5)>.004;
const NK_ADD={long:{ala:.03,tip:.02},longMax:2,hard:{ala:.06,tip:.06,side:.05,bridge:.04,cheek:.03},deep:{ala:.05,tip:.05,side:.04,bridge:.03,cheek:.03}};
function nkScale(nk,s){const o={keep:nk&&nk.keep,longMax:0};for(const k of ['long','hard','deep']){o[k]={};for(const z of ['ala','tip','side','bridge','cheek'])o[k][z]=(nk&&nk[k]&&nk[k][z]||0)*s+(s>1?NK_ADD[k][z]||0:0)*(s-1);}
  o.longMax=Math.round((nk&&nk.long?(nk.longMax==null?4:nk.longMax):0)*s+(s>1?NK_ADD.longMax*(s-1):0));return o;}
function tuneAll(pores,tn,ts){let sd=ts>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  const L2=tnOn(tn.len)?Math.pow(2,(Math.min(tn.len,1)-.5)*2):1,H2=tnOn(tn.hrd)?Math.pow(2,(tn.hrd-.5)*2):1,D=tnOn(tn.dirt)?(tn.dirt-.5)*2:0;if(L2===1&&H2===1&&!D)return;
  const LX=tn.len>1.004?Math.pow(2,(tn.len-1)*2):1;   /* 2026-12-14：長さのつまみを 100 より上（130 まで）に。100 までは前と同じ。上の分は 長い角栓（専務の決まり 2〜3cm）にはかけず、ほかの角栓も 3cm（長い角栓の長さ）より長くはしない */
  for(const p of pores){if(L2!==1)p.L*=L2;if(LX!==1&&p.kind!=='long'){const L0=p.L;p.L=Math.min(p.L*LX,Math.max(p.L,.03));p.lx=p.L/L0;}if(H2!==1)p.hard=clamp(p.hard*H2,.04,.95);
    if(D>0){if(p.ox<=.4&&rnd()<D*.6){p.ox=rnd(.5,.95);p.e0=Math.min(p.e0,rnd(.00001,.00004)/p.L);}const k=D*.45;p.col=[p.col[0]*(1-.15*k),p.col[1]*(1-.3*k),p.col[2]*(1-.5*k)];}
    else if(D<0){if(p.ox>.4&&rnd()<-D*.75)p.ox=rnd(0,.2);const w=-D*.3;p.col=p.col.map(c=>c+(1-c)*w);}}}
let DEEPM=1;   /* 埋まり具合のつまみ：大きいほど、頭が出てくるまで長く押す */
export function markNew(pores,nk,kseed){let sd=kseed>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  let nl=0;const lm=nk.longMax==null?99:nk.longMax;
  for(const p of pores){if(p.kind||p.big||p.after)continue;const u=rnd(),zl=nk.long&&nk.long[p.zone]||0,zh=nk.hard&&nk.hard[p.zone]||0,zd=nk.deep&&nk.deep[p.zone]||0;
    if(u<zl&&nl<lm&&p.w>.45){nl++;const out=p.e0*p.L,L=rnd(.02,.03);p.kind='long';p.big=1;p.weak=rnd(.28,.5);p.weak2=rnd(.6,.82);p.hard=Math.max(p.hard,rnd(.48,.62));
      if(nk.keep){p.L=L;p.e0=out/L;}else{p.r=clamp(p.r*1.6,.00036,.0006);p.L=L;p.kap=rnd(85,130);p.ox=rnd(.6,.9);p.e0=rnd(.00006,.0001)/L;p.col=[.92,.8,rnd(.46,.55)];}}
    else if(u<zl+zh){p.kind='hard';p.hard=Math.max(p.hard,rnd(.6,.8));p.weak=0;if(!nk.keep){p.r*=1.15;p.ox=rnd(.55,.95);p.col=[p.col[0]*.86,p.col[1]*.8,p.col[2]*.74];}}
    else if(u<zl+zh+zd){p.kind='deep';p.ox=rnd(.6,.95);p.r=Math.max(p.r,rnd(.00022,.00034));p.e0=rnd(.00001,.00003)/p.L;}}
  return pores;}
/* 大物（2026-12-03 アップデート、ご意見箱の「もっと大きいのをほじくりたい」から）：小鼻に、ほかの数倍長くて太い角栓を数本だけ。
   上の乱数とは別の乱数でえらぶ（毛穴の番号と場所は変えない）。左右の小鼻から2本ずつ、5mm 以上はなす。
   プッシャーだと途中で折れやすく（弱い所がある）、ピンセットでゆっくり引くと根元まで抜ける */
export function markBig(pores,per=2,bseed=0xB16B16){let sd=bseed>>>0;const rnd=(a=0,b=1)=>{sd=(sd*1664525+1013904223)>>>0;return a+(b-a)*sd/4294967296;};
  const got=[];for(const side of [-1,1]){const l=pores.filter(p=>p.zone==='ala'&&Math.sign(p.x)===side&&p.w>.5).sort((a,b)=>b.r-a.r).slice(0,14);let n=0;
    for(let tries=0;tries<60&&n<per&&l.length;tries++){const p=l[Math.floor(rnd()*l.length)];if(p.big||got.some(o=>Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)<.005))continue;
      p.big=1;p.r=clamp(p.r*1.75,.00046,.00068);p.L=rnd(.0098,.0138);p.hard=rnd(.56,.72);p.ox=rnd(.7,.9);p.weak=rnd(.3,.52);p.kap=rnd(120,190);p.e0=rnd(.00007,.0001)/p.L;
      p.col=[.94,.84,rnd(.52,.6)];got.push(p);n++;}}
  return got;}

/* ===== 角栓と毛穴の見た目と、押し出しの決まり ===== */
export function createPlugs(THREE,{T,pores,U,light}){
  const N=pores.length,M=N*2+8,I=T.index,V3=THREE.Vector3;
  /* 白くてやわらかい角栓（soft）は長くてくねるので、段の多い管で別にまとめて描く（B1）。毛まじりの毛は細い管（BH）。数は、その種類の本数ぶんだけ */
  const NS=pores.reduce((a,p)=>a+(p.kind==='soft'?1:0)+(p.after?1:0),0),NH=pores.reduce((a,p)=>a+(p.hair?p.hair.length:0),0),M1=NS?NS*3+8:0,MH=NH?NH+4:0;
  /* 見た目の強さ（main.js のつまみ）：x＝太さ、y＝長さ、z＝色の濃さ（先の黒さ・黄色さ）、w＝皮脂（つや） */
  const LOOK={value:new THREE.Vector4(1,1,1,1)};
  /* 技術試作4（作者の感想：もうちょっと色があってもいい。自分で調整できるつまみを）：x＝色のつき方（あめ色へ）、y＝透けにくさ */
  const TINT={value:new THREE.Vector2(.4,.35)};

  /* --- 角栓の管（1本ぶんの形。y＝根元 0 〜 頭 1、x・z＝まわりの向き、uv＝丸い頭の（すぼまり, のび）） --- */
  const CAP=3;
  function tube(SEG,RING){const pv=[],puv=[],pi=[];
  for(let j=0;j<=RING+CAP;j++){const cap=j>RING,ph=cap?(j-RING)/CAP*Math.PI/2*.94:0,s=cap?1:j/RING;for(let k=0;k<SEG;k++){const a=k/SEG*Math.PI*2;pv.push(Math.cos(a),s,Math.sin(a));puv.push(Math.cos(ph),Math.sin(ph));}}
  pv.push(0,1,0);puv.push(0,1);const top=(RING+CAP+1)*SEG;
  /* 面の向き：下の式（PLUG_CORE）は、まわりの向きが左右逆になる置き方なので、三角形の頂点の順をそれに合わせる（外側がおもて）。
     技術試作1は順が逆で、外側の面がうら＝描かれず、向こう側の壁の内側だけが見えていた（頭の丸みが見えず、色もくすんでいた）。2026-12-03 に直した */
  for(let j=0;j<RING+CAP;j++)for(let k=0;k<SEG;k++){const a=j*SEG+k,b=j*SEG+(k+1)%SEG,c=a+SEG,d=b+SEG;pi.push(a,b,c,b,d,c);}
  for(let k=0;k<SEG;k++)pi.push((RING+CAP)*SEG+k,(RING+CAP)*SEG+(k+1)%SEG,top);
  const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(puv,2));pg.setIndex(pi);return {pg,nt:pi.length/3};}
  /* 1まとまりぶんの、角栓ごとの数字（iK＝種類：x＝白くてやわらかい 0／1。iH＝毛：まわりの向き・毛先の長さ・根元より下の長さ・太さ） */
  function batch(M,geo,hair){const B={M,n:0,pg:geo.pg,nt:geo.nt,at:{}};
    for(const [k,n] of [['iP',3],['iN',3],['iT',3],['iC',3],['iA',4],['iB',4],['iK',2],['iQ',4]].concat(hair?[['iH',4]]:[])){B[k]=new Float32Array(M*n);B.at[k]=new THREE.InstancedBufferAttribute(B[k],n);B.at[k].setUsage(THREE.DynamicDrawUsage);B.pg.setAttribute(k,B.at[k]);}
    B.pg.instanceCount=0;return B;}
  const B0=batch(M,tube(12,10)),B1=M1?batch(M1,tube(10,24)):null;
  /* ほお・おでこの角栓（face2）は細く短いので、角の少ない管で別にまとめて描く（B2。1本 408 → 184 三角）。ほお・おでこがなければ作らない＝前と同じ（2026-12-14） */
  const N2=pores.reduce((a,p)=>a+(p.face2?1:0),0),B2=N2?batch(N2*2+8,tube(8,5)):null;
  /* 1本ぶんの形の式（角栓と、そのかげで同じもの）。出てくるもの：pl＝根元からのずれ、pring・ptg＝面の向きのもと、pH＝根元からの長さ、pn＝肌の外向き */
  const zPull=(mv,d)=>`{vec4 zq=projectionMatrix*vec4(${mv}.xyz*(1.-(${d})/length(${mv}.xyz)),1.);gl_Position.z=zq.z/zq.w*gl_Position.w;}`;   /* 奥行きだけ、カメラへ d メートル寄せる（画面の上の場所は変えない）。平らな板・角栓の頭が、曲がった肌の三角に切られて「半分」に見えたため（2026-12-11 夜） */
  const PLUG_ATTR='attribute vec3 iP,iN,iT,iC;attribute vec4 iA,iB,iQ;attribute vec2 iK;'+PRESS_PARS+'uniform vec4 uLook;';
  const plugCore=(S='position.y')=>`
      float pS=${S},pR0=iA.x*uLook.x,pL=iA.y*uLook.y,pE=iA.z,pPh=iA.w,pFree=step(.001,pPh),pPf=max(pPh,0.);   /* ph＜0（ピンセットで引いている）：毛穴の中にいるまま、外に出た分だけ |ph| の向きにかたむける */
      vec3 pn=normalize(iN),pt=normalize(iT-pn*dot(iT,pn)),pb=cross(pn,pt);
      float pSe=mix(max(pS,1.-pE),pS,pFree);   /* 毛穴の中の分は、出口の輪にたたむ */
      float pProf=(.6+.4*pow(pSe,.6))*smoothstep(-.03,.16,pSe)*(1.+.11*sin(pSe*pL*4300.+iB.x*40.)+.06*sin(pSe*pL*9700.+iB.x*91.));
      float pH=mix(max((pS-(1.-pE))*pL,0.),pS*pL,pFree);
      /* 白くてやわらかい角栓（iK.x）：毛穴を出たところで少しふくらみ（しぼり出したクリームのように）、ところどころ太い・細い。ふつうの角栓（iK.x＝0）は前と同じ */
      pProf*=1.+iK.x*(.2*smoothstep(0.,.0005,pH)+.2*sin(pSe*pL*2300.+iB.x*23.)*smoothstep(.02,.12,pSe));
      float pa=sin(abs(pPh)*1.5708),pc=cos(abs(pPh)*1.5708);
      vec3 d0=normalize(pc*pn+pa*pt),cA=normalize(pc*pt-pa*pn),cc=normalize(mix(cA,pb*(iB.x<.5?-1.:1.),pPf));
      float pk=iB.w*mix(pE*pE*.55,1.,pPf)+.5,pang=pk*pH;
      vec3 pctr=d0*(sin(pang)/pk)+cc*((1.-cos(pang))/pk),ptg=cos(pang)*d0+sin(pang)*cc,pn1=-sin(pang)*d0+cos(pang)*cc,pn2=cross(d0,cc);
      vec3 pring=position.x*pn1+position.z*pn2;float prad=pR0*pProf;
      pctr+=pn2*(sin(pH/pL*5.3+iB.x*17.)*pR0*(.35+.75*pPf)*smoothstep(0.,.3,pH/pL));   /* くねり */
      pctr+=(pn2*(sin(pH*1150.+iB.x*31.)*1.1+sin(pH*2900.+iB.x*77.)*.4)+pn1*(sin(pH*830.+iB.x*11.)*.9+sin(pH*2300.+iB.x*53.)*.3))*(min(pR0,.00021)*iK.x*smoothstep(0.,.0016,pH));   /* やわらかい角栓は、ゆるくうねる（太いものも、うねりの幅は細いものと同じ。波は2つ重ねて、そろいすぎないように） */
      /* まだ毛穴の中にいるあいだは、頭を少し沈めておく（丸い頭のてっぺんだけが、毛穴からのぞく。横から見て、びょうのように飛び出さない）。出てくるにつれて、もどす */
      float pIn=(1.-pFree)*(1.-smoothstep(.04,.3,pE)),pDm=mix(.42,.13,pIn),pSink=prad*.07*pIn;   /* 毛穴の中にいるあいだは、頭の丸みも低く */
      vec3 pl=pctr+pring*prad*uv.x+ptg*(uv.y*prad*pDm)+pn*(pPf*pR0*.85+.00002-pSink)+pt*(pPf*(pR0*2.2+.00022));   /* 抜けたものは、毛穴から少しはなれてねる */
      /* 肌にねた角栓は、肌の丸みにそわせる（iQ＝長さの 1/4・2/4・3/4・先 での、肌の高さ。2026-12-11 夜：平らにねかせると、丸い所で半分うまったり浮いたりした） */
      float pU4=clamp(pH/max(pL,1e-6),0.,1.)*4.,pSag=pPf*(pU4<1.?iQ.x*pU4:pU4<2.?mix(iQ.x,iQ.y,pU4-1.):pU4<3.?mix(iQ.y,iQ.z,pU4-2.):mix(iQ.z,iQ.w,pU4-3.));pl+=pn*pSag;
`,PLUG_CORE=plugCore();
  /* 技術試作3（2026-12-03、作者の感想：粘土っぽい・砂っぽい。油なので、透けているほうがいい）：半透明にした。まんなかは下の肌が透け、ふち（厚く見える所）ほど色がこく、つやは強い。色の種類もへらした */
  const XM=pores.some(p=>p.col&&p.col.xm);   /* 赤・緑の角栓があるとき（サンタ）だけ、色の式を足す */
  const pm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0,envMapIntensity:1.5,transparent:true,depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});   /* 頭が肌の面とほぼ同じ高さなので、肌に負けて消えないように、ほんの少し手前に */
  pm.onBeforeCompile=sh=>{sh.uniforms.uPrC=U.uPrC;sh.uniforms.uPrD=U.uPrD;sh.uniforms.uPrK=U.uPrK;sh.uniforms.uLook=LOOK;sh.uniforms.uTint=TINT;
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      ${PLUG_ATTR}uniform vec2 uTint;varying vec3 vPgC;varying float vPgG,vPgA,vPgI,vPgS;`)
      .replace('#include <beginnormal_vertex>',`
${PLUG_CORE}
      ${pressGL('iP','pn','iB.z')}
      vec3 objectNormal=normalize(pring*uv.x*pDm/.42+ptg*uv.y);
      {float tl=(.00028+.00055*iB.y)/pL,ox=iB.y*uLook.z,tm=smoothstep(1.-tl*1.7,1.-tl*.25,pS)*ox*(.6+.4*uv.y);
       vec3 body=mix(mix(vec3(.97,.94,.82),vec3(.95,.83,.5),uLook.z*.85),iC,.1);body=mix(min(vec3(1.),body*1.04+.02),body,smoothstep(0.,.45,pS));body=mix(body,vec3(.86,.64,.33),uTint.x*.8);
       /* 白くてやわらかい角栓：白いクリーム色（色のつまみは少しだけ効く）。透けにくく、つやは弱い */
       body=mix(body,mix(mix(vec3(.985,.97,.915),vec3(.965,.92,.79),.55*(1.-pS)),vec3(.95,.86,.66),uTint.x*.3),iK.x);   /* 先は白く、あとから出てくる根元側はほんの少し黄色い */
       vec3 tip=mix(vec3(.5,.34,.2),vec3(.17,.12,.09),smoothstep(.45,1.,ox));vPgA=mix(.7,1.08,uLook.z)*mix(1.,.8,pIn)*mix(.8,1.7,uTint.y)*(1.+.45*iK.x)*(1.-.5*iK.y*smoothstep(.0002,.0012,pE*pL));vPgI=pIn;   /* 毛まじり（iK.y）：出てくるにつれて透けて、中の毛が見える。毛穴の中にいるあいだは、ふつうの角栓と同じ */vPgS=iK.x;vPgC=pow(mix(body,tip,tm),vec3(2.2));vPgG=tm;${XM?'if(iC.r>1.5){float st=step(3.5,iC.r);vec3 xc=iC-vec3(st>.5?4.:2.);float bd=st*smoothstep(-.15,.15,sin(pH*2600.+uv.x*1.5));vPgC=pow(mix(xc,vec3(.98,.96,.92),bd),vec3(2.2));vPgG=0.;vPgA=1.9;vPgS=max(vPgS,.55);}':''}}`)
      .replace('#include <begin_vertex>','vec3 transformed=iP+prOff+pl;')
      .replace('#include <project_vertex>','#include <project_vertex>\n'+zPull('mvPosition','.0003*pPf'));   /* 肌にねた角栓が、肌の三角に切られて欠けないように（毛穴の中の頭は寄せない：ティッシュの上に透けるため） */
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPgC;varying float vPgG,vPgA,vPgI,vPgS;uniform vec4 uLook;')
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=vPgC;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),1.5);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.72,.48),fr*.75*(1.-.62*vPgS));diffuseColor.a=min(1.,mix(mix(.3,.9,fr),.92,vPgG)*vPgA);}')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.3,.13,uLook.w)+.25*vPgG+.22*vPgI+.1*vPgS;   /* 毛穴の中の頭は、つやをおさえる（水のしずくに見えないように） */')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vPgC*((.03+.035*vPgS)*(1.-vPgG));')
      /* つや（光の映りこみ）は、透けている所でもうすくしない */
      .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=min(1.,gl_FragColor.a+dot(totalSpecular,vec3(.45)));');};
  pm.customProgramCacheKey=()=>'kakusen-plug9'+(XM?'x':'');
  const plugMesh=new THREE.Mesh(B0.pg,pm);plugMesh.frustumCulled=false;plugMesh.renderOrder=2;
  const plugMesh1=B1?new THREE.Mesh(B1.pg,pm):null;if(plugMesh1){plugMesh1.frustumCulled=false;plugMesh1.renderOrder=2;}
  const plugMesh2=B2?new THREE.Mesh(B2.pg,pm):null;if(plugMesh2){plugMesh2.frustumCulled=false;plugMesh2.renderOrder=2;}

  /* --- 角栓のかげ：同じ管（角を減らしたもの）を肌の面にたたみ、光と反対の向きへ、高さのぶんずらす。掛け算で暗くする。かげの地図（shadow map）は、こんなに細いものを拾えないため --- */
  const shGeo=B=>{const sg=new THREE.InstancedBufferGeometry();{const SS=6,SR=B===B0?6:B===B2?3:12,v=[],u=[],ix=[];for(let j=0;j<=SR+1;j++){const cap=j>SR,s2=cap?1:j/SR;for(let k=0;k<SS;k++){const a=k/SS*Math.PI*2;v.push(Math.cos(a),s2,Math.sin(a));u.push(cap?.55:1,cap?.8:0);}}
    for(let j=0;j<SR+1;j++)for(let k=0;k<SS;k++){const a=j*SS+k,b=j*SS+(k+1)%SS,c=a+SS,d=b+SS;ix.push(a,c,b,b,c,d);}sg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));sg.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));sg.setIndex(ix);for(const k in B.at)sg.setAttribute(k,B.at[k]);sg.instanceCount=0;}B.sg=sg;return sg;};shGeo(B0);if(B1)shGeo(B1);if(B2)shGeo(B2);
  const sm=new THREE.ShaderMaterial({uniforms:{uPrC:U.uPrC,uPrD:U.uPrD,uPrK:U.uPrK,uLdir:light,uLook:LOOK},depthWrite:false,transparent:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,
    vertexShader:`${PLUG_ATTR}uniform vec3 uLdir;varying float vSh;
      void main(){${PLUG_CORE}
        ${pressGL('iP','pn','iB.z')}
        float hgt=max(dot(pl,pn)-pSag,0.);vec3 lt=uLdir-pn*dot(uLdir,pn);float ln=max(dot(uLdir,pn),.6);
        vec3 fl=pl-pn*(dot(pl,pn)-pSag)-lt*(min(hgt,.0012)/ln)*.6+pn*.00001;vSh=smoothstep(.00012,.0006,mix(pE*pL,pL,pFree))/(1.+hgt*1500.)*step(.0001,iB.z);   /* ピンセットで持ち上げている角栓（やわらかさ 0）には、かげを付けない */   /* まだ出ていない角栓には、かげを付けない（6角形のかげが、頭のまわりに見えていた） */
        vec4 mv=modelViewMatrix*vec4(iP+prOff+fl*1.12-pn*(pSag*.12),1.);gl_Position=projectionMatrix*mv;${zPull('mv','.0002')}}`,
    fragmentShader:`precision highp float;varying float vSh;void main(){gl_FragColor=vec4(mix(vec3(1.),vec3(.74,.62,.5),.55*vSh),1.);}`});
  const shadowMesh=new THREE.Mesh(B0.sg,sm);shadowMesh.frustumCulled=false;shadowMesh.renderOrder=1.5;
  const shadowMesh1=B1?new THREE.Mesh(B1.sg,sm):null;if(shadowMesh1){shadowMesh1.frustumCulled=false;shadowMesh1.renderOrder=1.5;}
  const shadowMesh2=B2?new THREE.Mesh(B2.sg,sm):null;if(shadowMesh2){shadowMesh2.frustumCulled=false;shadowMesh2.renderOrder=1.5;}

  /* --- 毛まじりの毛（2026-12-04）：角栓のまんなかの線にそった細い管。角栓より長く、頭の先からのぞき、根元より下へものびる（根元のはしは、白い小さなふくろ＝毛根）。
         毛穴の中にいるあいだは、角栓といっしょに出口にたたまれる。根元より下の分は肌の中へ向くので、角栓が抜けるまで見えない。角栓（半透明）より先に描くので、角栓の中の毛は透けて見える --- */
  let BH=null,hairMesh=null;
  if(MH){const HS=4,HR=14,v=[],ix=[];for(let j=0;j<=HR;j++)for(let k=0;k<HS;k++){const a=k/HS*Math.PI*2;v.push(Math.cos(a),j/HR,Math.sin(a));}
    for(let j=0;j<HR;j++)for(let k=0;k<HS;k++){const a=j*HS+k,b=j*HS+(k+1)%HS,c=a+HS,d=b+HS;ix.push(a,b,c,b,d,c);}
    const hg=new THREE.InstancedBufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));hg.setIndex(ix);BH=batch(MH,{pg:hg,nt:ix.length/3},true);
    const hm=new THREE.ShaderMaterial({uniforms:{uPrC:U.uPrC,uPrD:U.uPrD,uPrK:U.uPrK,uLdir:light,uLook:LOOK},side:THREE.DoubleSide,
      vertexShader:`${PLUG_ATTR}attribute vec4 iH;uniform vec3 uLdir;varying vec3 vHc;
        void main(){float hL=iA.y*uLook.y,hW=position.y*(iH.z+hL+iH.y)-iH.z;   /* 角栓の根元からの長さ（負＝根元より下、hL より上＝頭の先） */
          ${plugCore('clamp(hW/hL,0.,1.)')}
          ${pressGL('iP','pn','iB.z')}
          float hb=1.-smoothstep(.0,.05,position.y),hr=iH.w*(1.+1.1*hb)*(1.-.75*smoothstep(.7,1.,position.y));   /* 根元のふくろは太く、毛先は細く */
          if(iH.y<=0.)hr*=smoothstep(.00015,.0006,pE*pL);   /* 毛先がのぞかない設定（部長）：角栓が動きだすまで、毛は1点も描かない */
          vec3 hq=cos(iH.x)*pn1+sin(iH.x)*pn2,hc=pctr+hq*(prad*.5)+ptg*max(hW-hL,0.)*(1.-.72*pIn)+d0*min(hW,0.)+pn*(pPf*pR0*.85+.00002-pSink+pSag)+pt*(pPf*(pR0*2.2+.00022));
          hc+=pn2*(sin(position.y*9.+iB.x*50.)*iH.w*2.2*smoothstep(.0,.3,position.y));   /* 毛のくせ */
          vec3 hn=normalize(position.x*pn1+position.z*pn2);float lt=.55+.45*max(dot(hn,normalize(uLdir)),0.);
          vHc=mix(mix(vec3(.012,.008,.006),vec3(.05,.032,.022),iK.y),vec3(.8,.76,.66),hb*.85)*lt;
          vec4 mv=modelViewMatrix*vec4(iP+prOff+hc+hn*hr,1.);gl_Position=projectionMatrix*mv;${zPull('mv','.0003*pPf')}}`,
      fragmentShader:`precision highp float;varying vec3 vHc;void main(){gl_FragColor=vec4(vHc,1.);
        #include <colorspace_fragment>
      }`});
    hairMesh=new THREE.Mesh(hg,hm);hairMesh.frustumCulled=false;hairMesh.renderOrder=1.8;}

  /* --- 毛穴の板（1つの四角。肌の色に掛け算でのせる） --- */
  const dg=new THREE.InstancedBufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));dg.setIndex([0,1,2,0,2,3]);
  const jP=new Float32Array(N*3),jN=new Float32Array(N*3),jD=new Float32Array(N*4),jE=new Float32Array(N*2),jF=new Float32Array(N);
  const dat={};for(const [k,a,n] of [['jP',jP,3],['jN',jN,3],['jD',jD,4],['jE',jE,2],['jF',jF,1]]){dat[k]=new THREE.InstancedBufferAttribute(a,n);dat[k].setUsage(THREE.DynamicDrawUsage);dg.setAttribute(k,dat[k]);}
  dg.instanceCount=N;
  const dm=new THREE.ShaderMaterial({uniforms:{uPrC:U.uPrC,uPrD:U.uPrD,uPrK:U.uPrK,uLdir:light,uLook:LOOK},depthWrite:false,transparent:false,
    blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
    vertexShader:`attribute vec3 jP,jN;attribute vec4 jD;attribute vec2 jE;attribute float jF;${PRESS_PARS}uniform vec3 uLdir;uniform vec4 uLook;varying vec2 vQ,vL;varying vec4 vD;varying float vF;
      void main(){vec3 n=normalize(jN),t=normalize(cross(vec3(0.,1.,0.),n)),b=cross(n,t);float ro=jD.x*uLook.x,S=jF<0.?ro*3.+.0002:ro*3.4+.0016;   /* 板の大きさ（半分）。技術試作3で小さく（前は +2.4mm。重なって塗る面が大きく、重さのもとだった） */${pressGL('jP','n','jE.x')}
        vQ=position.xy*S*1000.;vF=jF;vL=vec2(dot(uLdir,t),dot(uLdir,b));vD=vec4(ro*1000.,jD.yzw);
        vec4 mv=modelViewMatrix*vec4(jP+prOff+(t*position.x+b*position.y)*S+n*(jF<0.||jF>=2.?.00009:.000015),1.);gl_Position=projectionMatrix*mv;${zPull('mv','S*.5+.0004')}
        if(dot(normalize(normalMatrix*n),normalize(mv.xyz))>.05)gl_Position=vec4(2.,2.,2.,1.);}`   /* 向こうを向いた面の板は描かない（寄せた分で、手前の肌に透けないように） */,   /* ニキビと血の板は大きいので、少し浮かせる（くぼんだ所で肌の三角が突き抜けないように） */
    fragmentShader:`precision highp float;varying vec2 vQ,vL;varying vec4 vD;varying float vF;uniform vec4 uLook;
      /* 血の玉（2026-12-11 夜に作り直し）：bl＝量、mx＝中身（膿）のまじり、rr＝いちばん大きいときの半径（mm）。重力で、少し下へのびた玉。白ニキビのある毛穴でしか呼ばれない */
      void bloodOn(inout vec3 M,float bl,float mx,float rr){float rb=rr*sqrt(bl);vec2 q=(vQ+vec2(0.,rb*.34))/max(rb,1e-3);q.y*=q.y<0.?.8:1.14;
        float qb=length(q),ub=max(0.,1.-qb*qb),e=1.-smoothstep(.88,1.08,qb);vec2 lh=normalize(vL+1e-4);float l0=dot(q/max(qb,1e-4),lh)*min(1.,length(vL)*1.6);
        vec3 Bc=mix(vec3(.62,.07,.07),vec3(.36,.02,.03),ub);Bc*=1.+.3*(2.*qb*ub)*l0;
        if(mx>0.){float sd=fract(vD.x*37.3),st=sin(q.x*4.7+sin(q.y*3.9+sd*30.)*1.8+sd*17.),m=smoothstep(.3,.9,st)*mx*smoothstep(0.,.5,ub);Bc=mix(Bc,vec3(1.08,.95,.62),m*.78);}
        M=mix(M,Bc,e);M+=e*.9*exp(-pow(length(q-lh*.38)/.16,2.))*vec3(1.,.9,.9);}
      void main(){float r=length(vQ),ro=vD.x,aa=fwidth(r)*1.1+.008;vec2 dir=vQ/max(r,1e-5);float ld=dot(dir,normalize(vL+1e-4))*min(1.,length(vL)*1.6);
        /* 白ニキビ（2026-12-11）：口が閉じた白いドーム。vF＝−ふくらみ（1＝まるい、0 に近いほどしぼむ）。粉瘤摘出の acne.js の白の見た目を写したもの */
        if(vF<0.){float a=-vF,q=r/ro,pus=vD.y,red=vD.z;vec3 Mc=vec3(1.);
          /* 2026-12-11 夜、作者の感想から作り直し：まわりが赤ピンクにはれて、頭は白〜黄色（膿）。頭の直径 1〜1.4mm、赤いふちは 3〜3.5mm */
          float hal=exp(-pow(max(q-.7,0.)/1.1,2.))*(.5+.5*red);Mc*=mix(vec3(1.),vec3(1.07,.68,.74),min(1.,hal*.9));
          float bq=q/2.6,bu=max(0.,1.-bq*bq);Mc*=1.+.18*(2.*bq*bu)*ld*(.4+.6*a);   /* はれた所のふくらみ */
          float qh=q/(.55+.45*a),u=max(0.,1.-qh*qh),hd=(1.-smoothstep(.74,1.02,qh))*(.4+.6*a);
          vec3 H=mix(vec3(1.34,1.46,1.52),vec3(1.3,1.32,.92),pus)*(.84+.16*u);H*=1.+.28*(2.*qh*u)*ld*a;Mc=mix(Mc,H,hd);
          Mc*=1.-.14*a*exp(-pow((qh-1.)/.17,2.));   /* 頭のふちのかげ */
          vec2 lh=normalize(vL+1e-4)*.36;Mc+=hd*a*.32*exp(-pow(length(dir*qh-lh)/.17,2.));   /* はった皮膚のつや */
          if(vD.w>.004)bloodOn(Mc,vD.w,1.,ro*.75+.2);   /* しぼむ途中で、頭のてっぺんから血がにじむ（中身が少しまじる） */
          float kc=clamp(max(Mc.r,max(Mc.g,Mc.b))-1.,0.,1.);gl_FragColor=vec4(clamp(Mc-kc,0.,1.),1.-kc);return;}
        float hole=1.-smoothstep(ro-aa,ro+aa,r),dk=vD.y;vec3 M=vec3(1.);
        /* 穴の中：暗い赤茶。光と反対側の壁は、少し明るい */
        vec3 hc=mix(vec3(.62,.44,.4),vec3(.2,.085,.075),dk)*(1.+.5*smoothstep(.3,1.,r/ro)*(-ld));M=mix(M,hc,hole*min(1.,dk*1.3));
        /* 穴のふちのかげと、盛り上がったふち（光の側が明るく、反対が暗い） */
        M*=1.-.2*dk*vD.w*exp(-pow((r-ro)/(ro*.55+.07),2.))*(1.-hole);
        float rw=ro*.8+.14,rim=exp(-pow((r-ro-rw*.55)/rw,2.))*vD.w*(1.-hole);M*=1.+.2*rim*ld;
        /* 赤み */
        /* 深く埋まった角栓：皮膚の下に透ける黒っぽい影（2026-12-08）。vF＝0 なら何も変わらない */
        if(vF>0.&&vF<2.){float sh=vF*exp(-pow(r/(ro*1.5+.85),2.))*(.8+.2*sin(atan(vQ.y,vQ.x)*3.+ro*7.));M*=mix(vec3(1.),vec3(.58,.52,.52),min(1.,sh));}
        float red=vD.z*exp(-pow(r/(ro*2.+.75),2.));M*=mix(vec3(1.),vec3(1.03,.84,.82),min(1.,red));
        /* 血の玉（2026-12-11 夜、白ニキビをつぶしたあと）：vF＝2＋量。まんなかほど厚く暗い赤、光の側につや */
        if(vF>=2.)bloodOn(M,vF>=4.?vF-4.:vF-2.,vF>=4.?1.:0.,ro*1.5+.22);   /* 4以上＝中身がまじっている */
        float k=clamp(max(M.r,max(M.g,M.b))-1.,0.,1.);gl_FragColor=vec4(clamp(M-k,0.,1.),1.-k);}`});
  const poreMesh=new THREE.Mesh(dg,dm);poreMesh.frustumCulled=false;poreMesh.renderOrder=1;

  /* --- 血のたれる筋（2026-12-11 夜。白ニキビがあるときだけ作る） ---
     1つのニキビに1本：ニキビから、重力で肌にそって下へ流れる道すじ（bind で、網の三角形をつたって決める）を、DRIP_K 個の点の帯にする。
     点ごとの濃さ a（0〜1。先が通ると濃くなり、拭くとその点だけ消える）、先のしずく h、かわき dry を、変わったときだけ送る。血がないあいだは描かない（visible＝false）。色は毛穴の板と同じ「肌に掛け算」 */
  const AC=pores.filter(p=>p.acne);let drip=null,adj=null,WP=null,WN=null,VIA='';const burst=[],spurt=[];
  if(AC.length){const DK=DRIP_K,nv=AC.length*DK*2,ix=[],geo=new THREE.BufferGeometry(),A={position:[new Float32Array(nv*3),3],aN:[new Float32Array(nv*3),3],aT:[new Float32Array(nv*3),3],aS:[new Float32Array(nv*4),4],aA:[new Float32Array(nv*3),3]};
    for(let m=0;m<AC.length;m++)for(let j=0;j<DK-1;j++){const a=(m*DK+j)*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}
    for(const k in A){const at=new THREE.BufferAttribute(A[k][0],A[k][1]);if(k==='aA')at.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,at);}geo.setIndex(ix);
    const mat=new THREE.ShaderMaterial({uniforms:{uPrC:U.uPrC,uPrD:U.uPrD,uPrK:U.uPrK,uLdir:light},depthWrite:false,transparent:false,side:THREE.DoubleSide,
      blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
      /* 帯の幅は、どこも「先のしずくの半径」（aT の長さ）。筋はその中に細く描き、先のしずくは丸く描く（点の間がしずくより広いので、帯を太らせると菱形に見えた）。
         aS＝(左右 ±1, 点の番号, やわらかさ, 点の間÷しずくの半径)、aA＝(その点の濃さ, 先の点の番号（しずくがなければ −9）, かわき) */
      vertexShader:`attribute vec3 aN,aT,aA;attribute vec4 aS;${PRESS_PARS}uniform vec3 uLdir;varying vec3 vK;varying vec4 vU;
        void main(){vec3 n=normalize(aN);${pressGL('position','n','aS.z')}
          vU=vec4(aS.x,aS.y,dot(uLdir,normalize(aT)),aS.w);vK=aA;vec4 mv=modelViewMatrix*vec4(position+prOff+aT*aS.x+n*.0001,1.);gl_Position=projectionMatrix*mv;${zPull('mv','.0006')}}`,
      fragmentShader:`precision highp float;varying vec3 vK;varying vec4 vU;
        void main(){float x=vU.x,j=vU.y,a=vK.x,dry=vK.z,dj=(j-vK.y)*vU.w;
          float tw=(.2+.26*a)*(1.-.012*j)*(.86+.14*sin(j*2.7+vU.w*9.))*(1.-.25*dry),xt=x/tw,ct=max(0.,1.-xt*xt);   /* 筋：下へ行くほど少し細い */
          float at=smoothstep(0.,.5,ct)*smoothstep(.03,.3,a)*smoothstep(.35,1.1,j*vU.w)*step(dj,.4);   /* はじめの 0.3mm は玉の下。先より下には描かない */
          float rb=length(vec2(x,dj*.86)),cb=max(0.,1.-rb*rb),ab=vK.y>-1.?(1.-smoothstep(.86,1.,rb))*smoothstep(.3,.9,j*vU.w+.5):0.;   /* 先のしずく */
          float al=max(at,ab);if(al<.004)discard;float cc=ab>at?cb:ct;
          vec3 wet=mix(vec3(.6,.065,.06),vec3(.44,.025,.03),cc),dr=mix(vec3(.6,.21,.16),vec3(.47,.11,.09),cc),Bc=mix(wet,dr,dry);
          vec3 M=mix(vec3(1.),Bc,al*(1.-.32*dry));
          float sp=ab>at?exp(-pow(length(vec2(x-.4*vU.z,dj*.86+.3))/.2,2.))*.85:exp(-pow((xt-.45*vU.z)/.3,2.))*.3;M+=al*(1.-dry)*sp*vec3(1.,.9,.9);
          float k=clamp(max(M.r,max(M.g,M.b))-1.,0.,1.);gl_FragColor=vec4(clamp(M-k,0.,1.),1.-k);}`});
    const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=1.02;mesh.visible=false;
    drip={mesh,geo,A,DK,on:false};AC.forEach((p,m)=>{p.dr={m,a:new Float32Array(DK),f:0,dry:0,n:0,hd:0};});}
  /* 道すじ：p から、下向き（重力）を三角形の面にそわせて、三角形から三角形へつたう。少しだけ左右にゆれる。あごの下など、下を向いた面に来たら止まる */
  function adjInit(pos){adj=new Map();const NV=pos.length/3;for(let t=0;t<I.length;t+=3){const cx=pos[I[t]*3],cy=pos[I[t]*3+1],cz=pos[I[t]*3+2];if(Math.abs(cx)>.06||cy>.07||cy<-.15||cz<.01)continue;
      for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3],k=a<b?a*NV+b:b*NV+a,l=adj.get(k);if(l)l.push(t);else adj.set(k,[t]);}}}
  function trace(p,pos,nrm,soft,len){const NV=pos.length/3,raw=[{x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz,s:p.soft,d:0}];let t=p.tri,px=p.x,py=p.y,pz=p.z,left=len,ek=-1,go=0;
    for(let it=0;it<500&&left>1e-6;it++){const ia=[I[t],I[t+1],I[t+2]],ax=pos[ia[0]*3],ay=pos[ia[0]*3+1],az=pos[ia[0]*3+2],ux=pos[ia[1]*3]-ax,uy=pos[ia[1]*3+1]-ay,uz=pos[ia[1]*3+2]-az,vx=pos[ia[2]*3]-ax,vy=pos[ia[2]*3+1]-ay,vz=pos[ia[2]*3+2]-az;
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz);if(nl<1e-14)break;nx/=nl;ny/=nl;nz/=nl;if(ny<-.6)break;
      let gx=nx*ny,gy=ny*ny-1,gz=nz*ny;const gl=Math.hypot(gx,gy,gz);if(gl<.1)break;gx/=gl;gy/=gl;gz/=gl;
      {const w=.32*Math.sin(go*760+p.seed*50)+.14*Math.sin(go*2300+p.seed*91),c=Math.cos(w),sn=Math.sin(w),bx=ny*gz-nz*gy,by=nz*gx-nx*gz,bz=nx*gy-ny*gx;gx=gx*c+bx*sn;gy=gy*c+by*sn;gz=gz*c+bz*sn;}
      let bs=1e9,be=-1,bu=0;for(let e=0;e<3;e++){const i0=ia[e],i1=ia[(e+1)%3],k=i0<i1?i0*NV+i1:i1*NV+i0;if(k===ek)continue;
        const x0=pos[i0*3],y0=pos[i0*3+1],z0=pos[i0*3+2],ex=pos[i1*3]-x0,ey=pos[i1*3+1]-y0,ez=pos[i1*3+2]-z0,wx=x0-px,wy=y0-py,wz=z0-pz;
        const den=(gy*ez-gz*ey)*nx+(gz*ex-gx*ez)*ny+(gx*ey-gy*ex)*nz;if(Math.abs(den)<1e-16)continue;
        const sv=((wy*ez-wz*ey)*nx+(wz*ex-wx*ez)*ny+(wx*ey-wy*ex)*nz)/den,u=((wy*gz-wz*gy)*nx+(wz*gx-wx*gz)*ny+(wx*gy-wy*gx)*nz)/den;if(sv>1e-8&&u>=-.002&&u<=1.002&&sv<bs){bs=sv;be=e;bu=clamp(u,0,1);}}
      if(be<0)break;const sp=Math.min(bs,left);px+=gx*sp;py+=gy*sp;pz+=gz*sp;left-=sp;go+=sp;
      const i0=ia[be],i1=ia[(be+1)%3];if(sp<bs){raw.push({x:px,y:py,z:pz,nx,ny,nz,s:raw[raw.length-1].s,d:go});break;}
      {let mx=lerp(nrm[i0*3],nrm[i1*3],bu),my=lerp(nrm[i0*3+1],nrm[i1*3+1],bu),mz=lerp(nrm[i0*3+2],nrm[i1*3+2],bu);const ml=Math.hypot(mx,my,mz)||1;raw.push({x:px,y:py,z:pz,nx:mx/ml,ny:my/ml,nz:mz/ml,s:lerp(soft[i0],soft[i1],bu),d:go});}
      ek=i0<i1?i0*NV+i1:i1*NV+i0;const l=adj.get(ek);if(!l)break;const nt=l[0]===t?l[1]:l[0];if(nt===undefined)break;t=nt;}
    return raw;}
  /* 膿のしぶき（2026-12-11）：p から、肌の上を d の向き（世界の向きを三角形の面にそわせる）に len だけすべった所。しぶきが落ちる所に使う（肌の形にそう。あごのふちなどでは手前で止まる） */
  function walk(p,dx,dy,dz,len){if(!WP||!adj||p.tri==null)return null;const pos=WP,nrm=WN,NV=pos.length/3;let t=p.tri,px=p.x,py=p.y,pz=p.z,left=len,ek=-1,ln={x:p.nx,y:p.ny,z:p.nz};
    for(let it=0;it<300&&left>1e-6;it++){const ia=[I[t],I[t+1],I[t+2]],ax=pos[ia[0]*3],ay=pos[ia[0]*3+1],az=pos[ia[0]*3+2],ux=pos[ia[1]*3]-ax,uy=pos[ia[1]*3+1]-ay,uz=pos[ia[1]*3+2]-az,vx=pos[ia[2]*3]-ax,vy=pos[ia[2]*3+1]-ay,vz=pos[ia[2]*3+2]-az;
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz);if(nl<1e-14)break;nx/=nl;ny/=nl;nz/=nl;if(nz<.05)break;   /* 横・うしろを向いた面には行かない */
      const dd=dx*nx+dy*ny+dz*nz;let gx=dx-nx*dd,gy=dy-ny*dd,gz=dz-nz*dd;const gl=Math.hypot(gx,gy,gz);if(gl<.05)break;gx/=gl;gy/=gl;gz/=gl;ln={x:nx,y:ny,z:nz};
      let bs=1e9,be=-1,bu=0;for(let e=0;e<3;e++){const i0=ia[e],i1=ia[(e+1)%3],k=i0<i1?i0*NV+i1:i1*NV+i0;if(k===ek)continue;
        const x0=pos[i0*3],y0=pos[i0*3+1],z0=pos[i0*3+2],ex=pos[i1*3]-x0,ey=pos[i1*3+1]-y0,ez=pos[i1*3+2]-z0,wx=x0-px,wy=y0-py,wz=z0-pz;
        const den=(gy*ez-gz*ey)*nx+(gz*ex-gx*ez)*ny+(gx*ey-gy*ex)*nz;if(Math.abs(den)<1e-16)continue;
        const sv=((wy*ez-wz*ey)*nx+(wz*ex-wx*ez)*ny+(wx*ey-wy*ex)*nz)/den,u=((wy*gz-wz*gy)*nx+(wz*gx-wx*gz)*ny+(wx*gy-wy*gx)*nz)/den;if(sv>1e-8&&u>=-.002&&u<=1.002&&sv<bs){bs=sv;be=e;bu=clamp(u,0,1);}}
      if(be<0)break;const sp=Math.min(bs,left);px+=gx*sp;py+=gy*sp;pz+=gz*sp;left-=sp;if(sp<bs)break;
      const i0=ia[be],i1=ia[(be+1)%3];{let mx=lerp(nrm[i0*3],nrm[i1*3],bu),my=lerp(nrm[i0*3+1],nrm[i1*3+1],bu),mz=lerp(nrm[i0*3+2],nrm[i1*3+2],bu);const ml=Math.hypot(mx,my,mz)||1;ln={x:mx/ml,y:my/ml,z:mz/ml};}
      ek=i0<i1?i0*NV+i1:i1*NV+i0;const l=adj.get(ek);if(!l)break;const nt=l[0]===t?l[1]:l[0];if(nt===undefined)break;t=nt;}
    return {x:px,y:py,z:pz,nx:ln.x,ny:ln.y,nz:ln.z,d:len-left};}
  function dripBind(pos,nrm,soft){if(!drip)return;if(!adj)adjInit(pos);WP=pos;WN=nrm;const DK=drip.DK,position=drip.A.position[0],aN=drip.A.aN[0],aT=drip.A.aT[0],aS=drip.A.aS[0];
    for(const p of AC){const D=p.dr,want=lerp(.0022,.0135,Math.pow(clamp(((p.bt||.7)-.45)/.55,0,1),1.15)),raw=trace(p,pos,nrm,soft,want),tot=raw[raw.length-1].d;D.len=tot;D.n=tot>.0012?1:0;
      const wd=lerp(.00036,.00056,clamp(((p.bt||.7)-.45)/.55,0,1));   /* 先のしずくの半径 */D.fm=Math.max(1,DK-1-1.1*wd/Math.max(1e-6,tot/(DK-1)));let k=0;const P=[];   /* 先のしずくが、帯の終わりで切れない所まで */
      for(let j=0;j<DK;j++){const d=tot*j/(DK-1);while(k<raw.length-2&&raw[k+1].d<d)k++;const a=raw[k],b=raw[Math.min(k+1,raw.length-1)],u=b.d>a.d?clamp((d-a.d)/(b.d-a.d),0,1):0;
        let nx=lerp(a.nx,b.nx,u),ny=lerp(a.ny,b.ny,u),nz=lerp(a.nz,b.nz,u);const nl=Math.hypot(nx,ny,nz)||1;P.push({x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),z:lerp(a.z,b.z,u),nx:nx/nl,ny:ny/nl,nz:nz/nl,s:lerp(a.s,b.s,u)});}
      D.P=P;
      for(let j=0;j<DK;j++){const q=P[j],a=P[Math.max(0,j-1)],b=P[Math.min(DK-1,j+1)];let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;if(Math.hypot(dx,dy,dz)<1e-9){dx=p.tx;dy=p.ty;dz=p.tz;}
        let tx=q.ny*dz-q.nz*dy,ty=q.nz*dx-q.nx*dz,tz=q.nx*dy-q.ny*dx;const tl=Math.hypot(tx,ty,tz)||1;tx*=wd/tl;ty*=wd/tl;tz*=wd/tl;
        for(let sd=0;sd<2;sd++){const o=(D.m*DK+j)*2+sd;position.set([q.x,q.y,q.z],o*3);aN.set([q.nx,q.ny,q.nz],o*3);aT.set([tx,ty,tz],o*3);aS.set([sd?1:-1,j,q.s,tot/(DK-1)/wd],o*4);}}}
    for(const k of ['position','aN','aT','aS'])drip.geo.attributes[k].needsUpdate=true;}
  function dripUp(){if(!drip)return;const DK=drip.DK,aA=drip.A.aA[0];let any=false;
    for(const p of AC){const D=p.dr;for(let j=0;j<DK;j++){const a=D.a[j],o=(D.m*DK+j)*6;if(a>.01)any=true;aA[o]=aA[o+3]=a;aA[o+1]=aA[o+4]=D.hd>.3&&D.f>.6?D.f:-9;aA[o+2]=aA[o+5]=D.dry;}}
    drip.geo.attributes.aA.needsUpdate=true;drip.mesh.visible=any;drip.on=any;}
  /* 筋を拭く：c のまわり R の点だけ、うすくなる。先のしずくを拭いたら、流れは止まる */
  function dripWipe(c,R,k,out){let n=0;for(const p of AC){const D=p.dr;if(!D.P||!(D.f>0))continue;const jm=Math.min(drip.DK-1,Math.ceil(D.f));
      for(let j=0;j<=jm;j++){const q=D.P[j];if(Math.hypot(q.x-c.x,q.y-c.y,q.z-c.z)>R)continue;if(D.a[j]>0){const a0=D.a[j];D.a[j]=Math.max(0,a0-k);n++;if(out)out.push({x:q.x,y:q.y,z:q.z,a:(a0-D.a[j])*.35*(1-.6*D.dry),r:.0006});}if(Math.abs(j-D.f)<1.3&&D.hd>0){const h0=D.hd;D.hd=Math.max(0,h0-k*2.5);p.fb=0;n++;if(out)out.push({x:q.x,y:q.y,z:q.z,a:(h0-D.hd)*.5,r:.0009});}}
      if(!(D.hd>.3)&&!D.a.some(v=>v>.01)){D.f=0;D.dry=0;D.hd=0;}}if(n)dirty=true;return n;}
  function bloodClear(){for(const p of AC){p.bl=0;p.blT=0;p.fb=0;p.mx=0;const D=p.dr;D.a.fill(0);D.f=0;D.hd=0;D.dry=0;}dirty=true;}

  /* --- 中身 --- */
  const g=new THREE.Group();g.add(poreMesh,shadowMesh,plugMesh);if(drip)g.add(drip.mesh);if(B1)g.add(shadowMesh1,plugMesh1);if(B2)g.add(shadowMesh2,plugMesh2);if(hairMesh)g.add(hairMesh);
  const PL=[];   /* 角栓（毛穴の中のもの・折れて残ったもの・抜けて肌の上にねているもの） */
  let softA=null,_p=new V3(),_n=new V3();
  const st={out:0,broke:0,tw:0,long:0,pk:0,pkHead:0,hr:0,su:0};   /* tw＝ピンセットで根元まで抜いた本数、long＝根元まで抜けたいちばん長い1本（m）、pk＝パックで根元までとれた本数、pkHead＝パックが頭だけとった本数 */
  /* いまの形の上の場所と向き（網の点から）。soft＝やわらかさ（aSoft） */
  /* 肌の高さ（肌にねた角栓を、丸みにそわせるため）。頂点を 2mm のます目に分けておき、点のまわりの頂点から読む */
  let VH=null,VP=null;const VC=.002,vkey=(x,y,z)=>((Math.floor(x/VC)+512)*1024+Math.floor(y/VC)+512)*1024+Math.floor(z/VC)+512;
  function vhInit(pos){VP=pos;VH=new Map();for(let i=0;i<pos.length/3;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(Math.abs(x)>.07||y>.08||y<-.16||z<0)continue;const k=vkey(x,y,z),l=VH.get(k);if(l)l.push(i);else VH.set(k,[i]);}}
  function skinH(X,Y,Z,nx,ny,nz,Rq){let sw=0,sz=0;const c=3,ix=Math.floor(X/VC),iy=Math.floor(Y/VC),iz=Math.floor(Z/VC);
    for(let a=-c;a<=c;a++)for(let b=-c;b<=c;b++)for(let d=-c;d<=c;d++){const l=VH.get(((ix+a+512)*1024+iy+b+512)*1024+iz+d+512);if(!l)continue;
      for(const i of l){const dx=VP[i*3]-X,dy=VP[i*3+1]-Y,dz=VP[i*3+2]-Z,h=dx*nx+dy*ny+dz*nz,l2=dx*dx+dy*dy+dz*dz-h*h;if(l2>Rq*Rq||Math.abs(h)>.006)continue;const w=Math.exp(-l2/(Rq*Rq*.3));sw+=w;sz+=w*h;}}
    return sw>1e-6?sz/sw:null;}
  function sagOf(q,p){const lk=LOOK.value,kk=q.kd||q.kap,key=q.tx*7+q.ty*13+q.tz*17+kk+lk.x*3+lk.y*5;if(q.sg&&q.sgk===key)return q.sg;const sg=q.sg||(q.sg=[0,0,0,0]);q.sgk=key;sg[0]=sg[1]=sg[2]=sg[3]=0;if(!VH)return sg;
    const nx=p.nx,ny=p.ny,nz=p.nz,dt=q.tx*nx+q.ty*ny+q.tz*nz;let tx=q.tx-nx*dt,ty=q.ty-ny*dt,tz=q.tz-nz*dt;const tl=Math.hypot(tx,ty,tz);if(tl<1e-6)return sg;tx/=tl;ty/=tl;tz/=tl;
    const sd=q.seed<.5?-1:1,bx=(ny*tz-nz*ty)*sd,by=(nz*tx-nx*tz)*sd,bz=(nx*ty-ny*tx)*sd,pk=kk+.5,R0=q.r*(q.rs||1)*lk.x,L=(q.Ld||q.L)*lk.y,o=R0*2.2+.00022;let h=0;
    for(let j=0;j<4;j++){const a=pk*L*(j+1)/4,f=Math.sin(a)/pk+o,g=(1-Math.cos(a))/pk,X=p.x+tx*f+bx*g,Y=p.y+ty*f+by*g,Z=p.z+tz*f+bz*g;
      const v=skinH(X+nx*h,Y+ny*h,Z+nz*h,nx,ny,nz,.0016);if(v!=null)h=clamp(h+v,-.012,.012);sg[j]=h;}
    return sg;}
  function bind(pos,nrm,soft){softA=soft;vhInit(pos);for(const p of pores){const a=I[p.tri],b=I[p.tri+1],c=I[p.tri+2],u=p.u,v=p.v,w=1-u-v;
      p.x=pos[a*3]*w+pos[b*3]*u+pos[c*3]*v;p.y=pos[a*3+1]*w+pos[b*3+1]*u+pos[c*3+1]*v;p.z=pos[a*3+2]*w+pos[b*3+2]*u+pos[c*3+2]*v;
      _n.set(nrm[a*3]*w+nrm[b*3]*u+nrm[c*3]*v,nrm[a*3+1]*w+nrm[b*3+1]*u+nrm[c*3+1]*v,nrm[a*3+2]*w+nrm[b*3+2]*u+nrm[c*3+2]*v).normalize();p.nx=_n.x;p.ny=_n.y;p.nz=_n.z;
      p.soft=soft[a]*w+soft[b]*u+soft[c]*v;
      /* たれる向き：下向きを肌の面にそわせて、1本ずつ少し回す */
      const d=new V3(0,-1,0).addScaledVector(_n,_n.y).normalize(),bx=new V3().crossVectors(_n,d);d.multiplyScalar(Math.cos(p.ang)).addScaledVector(bx,Math.sin(p.ang));p.tx=d.x;p.ty=d.y;p.tz=d.z;
      p.uvx=T.uv[a*2]*w+T.uv[b*2]*u+T.uv[c*2]*v;p.uvy=T.uv[a*2+1]*w+T.uv[b*2+1]*u+T.uv[c*2+1]*v;}
    dripBind(pos,nrm,soft);}
  function reset(){PL.length=0;st.out=0;st.broke=0;st.tw=0;st.long=0;st.pk=0;st.pkHead=0;st.hr=0;st.su=0;
    for(const p of pores){p.open=0;p.red=p.acne?.85:0;p.dose=0;p.tight=0;p.tv=0;p.aft=0;p.bl=0;p.blT=0;p.plug={p,r:p.r,L:p.L,e:p.e0,e0:p.e0,ph:0,phv:0,free:0,ox:p.ox,hard:p.hard,weak:p.weak,col:p.col,seed:p.seed,kap:p.kap,tx:p.tx,ty:p.ty,tz:p.tz,moved:0,vis:p.kind==='deep'||p.acne?0:1,big:p.big||0,kind:p.kind||0,hair:p.hair||null,hd:p.kind==='hard'?1:0,lo:0,lim:0,lt:-1e9,dp:p.kind==='deep'||p.acne?1:0,dpp:0,weak2:p.weak2||0,ac:p.acne?1:0};PL.push(p.plug);}
    for(const p of AC){p.pk=0;p.brk=0;p.mx=0;p.fb=0;p.dis=0;const D=p.dr;D.a.fill(0);D.f=0;D.hd=0;D.dry=0;}
    dirty=true;}
  let dirty=true;
  function put(B,q,p,h){const n=B.n,o3=n*3,o4=n*4,{iP,iN,iT,iC,iA,iB,iK}=B;iP[o3]=p.x;iP[o3+1]=p.y;iP[o3+2]=p.z;iN[o3]=p.nx;iN[o3+1]=p.ny;iN[o3+2]=p.nz;iT[o3]=q.tx;iT[o3+1]=q.ty;iT[o3+2]=q.tz;{const xo=q.col.xm?q.col.xm*2:0;iC[o3]=q.col[0]+xo;iC[o3+1]=q.col[1]+xo;iC[o3+2]=q.col[2]+xo;}
      iA[o4]=q.r*(q.rs||1);iA[o4+1]=q.Ld||q.L;iA[o4+2]=q.ed!=null?q.ed:q.e;iA[o4+3]=q.ph;iB[o4]=q.seed;iB[o4+1]=q.ox;iB[o4+2]=q.at?0:p.soft;iB[o4+3]=q.kd||q.kap;iK[n*2]=q.kind==='soft'?1:0;iK[n*2+1]=h?h.dark:(q.hair?1:0);
      {const iQ=B.iQ;if(q.free&&q.ph>0&&!q.at){const s=sagOf(q,p);iQ[o4]=s[0];iQ[o4+1]=s[1];iQ[o4+2]=s[2];iQ[o4+3]=s[3];}else iQ[o4]=iQ[o4+1]=iQ[o4+2]=iQ[o4+3]=0;}
      if(h){const iH=B.iH;iH[o4]=h.a;iH[o4+1]=h.tip;iH[o4+2]=h.tail;iH[o4+3]=h.r;}B.n++;}
  function upload(){B0.n=0;if(B1)B1.n=0;if(B2)B2.n=0;if(BH)BH.n=0;
    for(const q of PL){if(!q.vis)continue;const p=q.at||q.p,B=q.kind==='soft'&&B1?B1:B2&&q.p.face2&&q.kind!=='soft'?B2:B0;if(B.n<B.M)put(B,q,p);
      if(q.hair&&BH)for(const h of q.hair)if(BH.n<BH.M)put(BH,q,p,h);}
    for(const B of [B0,B1,B2,BH]){if(!B)continue;B.pg.instanceCount=B.n;if(B.sg)B.sg.instanceCount=B.n;for(const k in B.at)B.at[k].needsUpdate=true;}
    for(const p of pores){const i=p.i,q=p.plug;jP[i*3]=p.x;jP[i*3+1]=p.y;jP[i*3+2]=p.z;jN[i*3]=p.nx;jN[i*3+1]=p.ny;jN[i*3+2]=p.nz;
      /* 穴の大きさ：角栓があるあいだは、その太さ。抜けたあとは少し開いたまま（open）、ゆっくりしぼむ */
      /* 仕上げの引きしめ（2026-12-04）：tv＝引きしまった具合（0〜1）。角栓がぬけた毛穴（プッシャー・ピンセット・ティッシュ・パック）だけ、穴が小さく・うすく・ふちがなだらかに。
         角栓が残っている毛穴（折れて残ったものも）は、そのまま。赤みは、たたいた所ぜんぶで引く */
      jF[i]=q&&q.dp>0?(q.ac?-(.04+.96*q.dp):.75+.35*(1-q.dp)):(p.bl>.01?(p.mx>.3?4:2)+Math.min(.999,p.bl):0);   /* 2以上＝血の玉（2026-12-11 夜） */   /* 白ニキビ：マイナスで、閉じた白いドーム（しぼむほど 0 に近い） */   /* 埋まった角栓の影：押しあげるほど濃く */
      const full=q&&q.ac&&q.dp>0?p.ar:p.r*1.08*(q&&q.dp>0?.55:1),tv=p.tv||0,th=tv<HOLE?HOLE:tv;jD[i*4]=q&&q.ac&&q.dp>0?full:q?full*(q.stub?.95:1)*(1+.1*clamp((q.e-q.e0)*3,0,1)):full*lerp(.5,1.1,p.open)*lerp(1,.4,th);jD[i*4+1]=q?(q.stub?.8:.4+.4*clamp((q.e-q.e0)*4,0,1)):lerp(.5,1,p.open)*lerp(1,.2,th);jD[i*4+2]=p.red*(1-.88*tv);jD[i*4+3]=q?.12+1.1*clamp((q.e-q.e0)*2.5,0,1):(.25+.9*p.open)*lerp(1,.3,th);jE[i*2]=p.soft;jE[i*2+1]=p.seed;if(q&&q.ac&&q.dp>0){jD[i*4+1]=p.pus||0;jD[i*4+2]=p.red;jD[i*4+3]=p.bl>.004?Math.min(1,p.bl):0;}}
    for(const k in dat)dat[k].needsUpdate=true;dripUp();dirty=false;}

  /* 押す：c＝プッシャーの輪のまんなか（もとの形の上の点）、P＝押す強さ 0〜1、vlat＝すべらせる速さ m/秒、dir＝すべらせる向き。返り：{move＝出ている速さの合計 mm/秒, pops＝抜けた角栓, breaks＝折れた角栓} */
  const PFLOOR=.3,PRESS_RA=650,RIN=.00068,ROUT=.00145,RFAR=.0009,V0=.0034,VSNAP=.0036;   /* 輪を小さくした（2026-12-03、作者の感想：ピンポイントに押している感じに） */
  /* 指（2026-12-11、枝 hanakakusen-finger）：rin・rout＝効く広さ（指の腹。まんなか rin まではいっぱい、rout で 0）、o＝白ニキビのしぼみ方の倍率 {ac＝針で刺していない, pk＝刺してある}。
     どれも渡さなければ（プッシャー）、前と1つもちがわない */
  function press(c,P,vlat,dir,dt,rin,rout,o){const ev={move:0,pops:[],breaks:[]},now=performance.now(),RI=rin||RIN,RO=rout||ROUT;
    for(const p of pores){const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d>RO+RFAR)continue;
      /* 輪の穴のまんなかがいちばん効く。輪の外へ行くほど弱い */
      const aim=1-ss(RI,RO,d),near=1-ss(RO,RO+RFAR,d);p.dose+=P*aim*dt;p.red=Math.min(1,p.red+P*(.25*near+.75*aim)*dt*.07);
      const q=p.plug;if(!q){dirty=true;continue;}
      const F=P*aim,going=q.e>q.e0+.04,th=(.2+.5*q.hard)*(going?.5:1)*(q.stub?1.18:1);
      /* 埋まった角栓：押しつづけると、少しずつ上がってくる。硬い角栓：ゆるむまで動かない */
      /* 2026-12-08 夜（作者の希望）：輪の穴の中（aim>.6）に当てていれば、どの角栓も必ず少しずつ動く（何秒押しても出てこない、をなくす）。取りにくさは速さで出す */
      const fl=aim>.6&&F>.04?F*PFLOOR:0;
  /* 2026-12-09 夜：硬い・埋まった角栓を押しているあいだも、ふつうの角栓と同じ押す音（ev.move は音と描きなおしにだけ使う）。前はゴリッの間が無音で、カチカチだけ聞こえた */
      if(q.dp>0){const k=Math.max(F-th*.55,fl);if(k>0){q.dpp=1;deepUp(p,q,k*dt*DEEP_K/DEEPM*(o&&q.ac?(p.pk?o.pk:o.ac):1));ev.move+=k*V0*800;}continue;}
      if(q.hd&&q.lo<1){const k=Math.max(F-th*.7,fl);if(k>0){loosen(p,q,k*dt*HARD_K,gt,PRESS_RA);ev.move+=k*V0*800;}continue;}   /* 硬い：押したままでも PRESS_RA ごとに次の1/3へ（ゴリッ） */
      if(F>th||fl>0){const ex=Math.max(F-th,fl);
        /* にゅる、にゅる：でこぼこが出口にかかるたびに、少し引っかかる。根元は細いので、最後はするっと抜ける */
        /* 白くてやわらかい角栓：にゅる……にゅるっ、と波をうって速く出る（太い所が出口を通るたびに、いちど止まりかける） */
        const sf=q.kind==='soft',pulse=sf?.22+.78*Math.pow(.5+.5*Math.sin(q.e*q.L*2300+q.seed*23),1.6):.5+.5*(.5+.5*Math.sin(q.e*q.L*5200+q.seed*40)),fin=1+3.2*ss(.74,1,q.e),soft=1+.5*(1-q.hard);
        const v=ex*V0*pulse*fin*soft*(sf?2.1:1),de=v*dt/q.L,e1=q.e+de;ev.move+=v*1000;q.moved=1;if(sf)ev.soft=1;
        /* 途中で折れる：やわらかい角栓の弱い所を、速く通したとき（強く押しこんで、いきおいよく出した）。または、出かかった所を輪で横にこすったとき */
        const snapFast=((q.weak&&q.e<q.weak&&e1>=q.weak)||(q.weak2&&q.e<q.weak2&&e1>=q.weak2))&&v/pulse>VSNAP*(q.kind==='long'?.34:q.big?.42:1),   /* 大物は、プッシャーだと途中で折れやすい（ピンセットでゆっくり抜くと根元まで） */shear=going&&q.e<.8&&vlat>.012&&d>RI*.9&&Math.random()<(1.1-q.hard)*dt*vlat*140;
        if((snapFast||shear)&&(q.e-q.e0)*q.L>.0004){snap(p,q,dir);ev.breaks.push(p);dirty=true;continue;}
        q.e=e1;if(q.e>=1){q.e=1;release(p,q,dir);ev.pops.push(p);}
        dirty=true;}}
    return ev;}
  /* 新しい種類の共通の動き（2026-12-08）。gori・emerge は main.js が毎コマ drain で受けとって、音とふるえにする */
  const gori=[],emerge=[];
  function loosen(p,q,k,now,ra){if(!(now-q.lt<160)||(ra&&now-(q.la||0)>=ra)){q.lim=Math.min(1,q.lo+HARD_STEP);q.la=now;}q.lt=now;const a=q.lo;q.lo=Math.min(q.lim,q.lo+k);p.red=Math.min(1,p.red+k*.25);
    if(Math.floor(q.lo*3+1e-6)>Math.floor(a*3+1e-6))gori.push({p,k:q.lo});if(q.lo>=1){q.lo=1;q.hard*=.8;}dirty=true;}
  /* 2026-12-11 夜に作り直し（作者の感想：まず血が出る。血といっしょに少し中身が出て、そのあとに芯）：
     ドームがしぼむ途中（ACNE_BRK より下。針で出口をあけてあれば、すぐ）で皮膚がやぶれ（burst＝ぷつっ）、まず血がにじむ（中身が少しまじる p.mx）。しぼむほど血がふえ、玉からあふれた分は下へたれる（p.fb＝たれてよい長さの割合）。
     しぼみきると、血の中から芯（膿）が出る。針で刺してあると（p.pk）、しぼむのが速く、やぶれないので血は少なめ */
  function deepUp(p,q,k){if(q.ac)k*=ACNE_K*(p.pk?1.7:1)*(p.brk?.5:1);q.dp=Math.max(0,q.dp-k);p.red=Math.min(1,p.red+k*(q.ac?.45:.3));
    if(q.ac&&q.dp<(p.pk?ACNE_PK:ACNE_BRK)){const f=1-q.dp/(p.pk?ACNE_PK:ACNE_BRK);if(!p.brk){p.brk=1;burst.push(p);}
      if(BLOOD){p.mx=1;p.blT=Math.max(p.blT,(p.bt||.7)*(p.pk?.34:.62)*(.3+.7*f));if(f>.45&&!p.dis)p.fb=Math.max(p.fb,p.pk?.12:.3);}}
    if(q.dp<=0){q.dp=0;q.vis=1;q.e=q.ac?Math.max(q.e0,ACNE_E):q.e0;if(q.ac){p.red=1;if(BLOOD&&!VIA)spurt.push({p,pk:p.pk?1:0});}emerge.push(p);}   /* しぼみきって芯が出る瞬間に、膿が飛ぶ（ティッシュ・消毒の綿球の下では飛ばない＝VIA） */dirty=true;}   /* 白ニキビ（q.ac）：ドームがしぼむのが速く、芯は少し出た所から（にゅっ） */
  /* 白ニキビ：ティッシュでこすっても、少しずつしぼむ（どの道具でも反応する決まり）。c＝ティッシュのまんなか、R＝広さ */
  function rub(c,R,k,out){let n=0;   /* out：拭きとった血（場所と量）。ティッシュにうつす */for(const p of pores){if(!p.acne)continue;if(Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)>R)continue;
      if(p.bl>0||p.blT>0){const b0=p.bl;p.bl=Math.max(0,p.bl-k*1.4);p.blT=Math.max(0,p.blT-k*.9);if(p.bl<.3)p.fb=0;dirty=true;if(out&&b0>p.bl)out.push({x:p.x,y:p.y,z:p.z,a:(b0-p.bl)*1.6,r:.0008+.0012*Math.sqrt(b0)});}   /* 血はティッシュで拭ける（拭くと、あとから出る量もへる） */
      const q=p.plug;if(!q||!q.ac||!(q.dp>0))continue;q.dpp=1;VIA='rub';deepUp(p,q,k);VIA='';n++;}if(drip&&drip.on)dripWipe(c,R,k*2.2,out);return n;}
  /* 針（2026-12-11 夜）：c のまわり R でいちばん近い毛穴を、ちょんと刺す。白ニキビ＝出口があく（p.pk。少ししぼんで、血の点がひとつ）。そのあと押す・つまむと、速くしぼんで出やすい。
     ふつうの角栓＝少しうく、硬い＝ひとゆるみ、埋まった＝少し上がる（どの道具でも必ず反応する決まり）。返り：'acne'｜'again'（もう刺してある）｜'plug'｜''（何もない） */
  function pierce(c,R){let best=null,bd=1e9;for(const p of pores){const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)-(p.acne?p.ar:0);if(d<R&&d<bd&&(p.plug||p.acne)){bd=d;best=p;}}if(!best)return '';const p=best,q=p.plug;
    if(p.acne&&q&&q.ac&&q.dp>0){if(p.pk){deepUp(p,q,.03);return 'again';}p.pk=1;p.red=Math.min(1,p.red+.15);deepUp(p,q,.028);if(BLOOD)p.blT=Math.max(p.blT,.07);dirty=true;return 'acne';}
    if(!q||q.held||q.tug)return p.acne?'again':'';if(q.dp>0){q.dpp=1;deepUp(p,q,.22/DEEPM);return 'plug';}if(q.hd&&q.lo<1){loosen(p,q,HARD_STEP,gt,1);return 'plug';}
    if(q.e<.5){q.e=Math.min(.5,q.e+.07);q.moved=1;p.red=Math.min(1,p.red+.08);dirty=true;}return 'plug';}
  /* 消毒の綿球（2026-12-11 夜）：c のまわり R。血は綿にすわれ、たれた筋もとれる。消毒した所（p.dis）は、赤みが早く引き、血はもう出ない。つぶす前のニキビは、当てると少しずつしぼむ */
  function swab(c,R,k){let n=0;for(const p of pores){const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d>R)continue;const f=1-ss(R*.55,R,d);
      if(p.red>.02){p.red=Math.max(0,p.red-f*k*(p.acne?.5:.9)*p.red);dirty=true;}if(!p.acne)continue;
      if(p.bl>0||p.blT>0){p.bl=Math.max(0,p.bl-f*k*2.2);p.blT=Math.max(0,p.blT-f*k*2.6);dirty=true;n++;}
      const q=p.plug;if(q&&q.ac&&q.dp>0){q.dpp=1;VIA='swab';deepUp(p,q,f*k*.25);VIA='';}else if(!q||!q.ac||!(q.dp>0)){if(p.dis<1){p.dis=Math.min(1,p.dis+f*k*2.4);n++;}if(p.dis>.5)p.fb=0;}}
    if(drip&&drip.on&&dripWipe(c,R,k*3))n++;return n;}
  /* 抜けた：その場でたおれて、肌の上にねる。毛穴は開いたまま */
  function release(p,q,dir){q.free=1;q.phv=0;q.ph=.002;if(dir&&dir.lengthSq()>1e-10){const t=new V3(dir.x,dir.y,dir.z).addScaledVector(new V3(p.nx,p.ny,p.nz),-(dir.x*p.nx+dir.y*p.ny+dir.z*p.nz));if(t.lengthSq()>1e-10){t.normalize();q.tx=lerp(q.tx,t.x,.6);q.ty=lerp(q.ty,t.y,.6);q.tz=lerp(q.tz,t.z,.6);}}
    p.plug=null;p.open=1;p.red=Math.min(1,p.red+.3);st.out++;st.long=Math.max(st.long,q.L);after(p);}
  /* あとから出る白（大物が抜けたあと、同じ毛穴の奥から、白くてやわらかいのがもう1本。押しつづけると、にゅるにゅる出てくる） */
  /* 角栓がぬけた瞬間（押し出す・ティッシュ・ピンセット・パック・ヘラのどれも、ここを通る）。
     2026-12-06 に一度、ぬけた所で引きしめ（tight・tv）を 0 にもどした（ご意見箱「途中で引きしめてから取った毛穴も、引きしまっている」）。
     2026-12-08、作者の判断でやめた：化粧水・シートマスクで先に引きしめてから取りにもどると、取ったあとも毛穴が目立たない、のが公開したての動きで、
     遊びこむ人に好評だった。cool・soakCool は角栓の残っている毛穴にもたまり、ぬけた瞬間にその引きしめのまま見える（数えるのは plugs.cooled、ぬけた毛穴だけ） */
  function after(p){if(p.acne){p.mx=0;if(BLOOD&&!(p.dis>.5)){p.blT=Math.max(p.blT,(p.bt||.7)*(p.pk?.62:1));p.fb=p.pk?.42:1;}}   /* 針で出口をあけてあれば、血は少なめ */const a=p.after;if(!a||p.aft)return;p.aft=1;const q={p,r:a.r,L:a.L,e:a.e0,e0:a.e0,ph:0,phv:0,free:0,ox:a.ox,hard:a.hard,weak:0,col:a.col,seed:a.seed,kap:a.kap,tx:p.tx,ty:p.ty,tz:p.tz,moved:0,vis:1,big:0,kind:'soft',hair:null,aft:1};p.plug=q;PL.push(q);dirty=true;}
  /* 折れた：出ていた分だけがたおれてねる。のこりは毛穴の中（頭は黒くない、短い角栓） */
  function snap(p,q,dir){const k=q.e;const top={p,r:q.r,L:q.L*k,e:1,e0:0,ph:.002,phv:0,free:1,ox:q.ox,hard:q.hard,weak:0,col:q.col,seed:q.seed,kap:q.kap*1.3,tx:q.tx,ty:q.ty,tz:q.tz,vis:1,piece:1,kind:q.kind};
    /* 折れたかけらは、根元側の太さが残りの出口と同じになるよう、太さはそのまま（先細りの式は s から作るので、短くなったぶん少し細く見える） */
    PL.push(top);q.L=q.L*(1-k);q.r*=.92;q.e=.02;q.e0=.02;q.ox=0;q.weak=0;q.stub=1;q.seed=(q.seed*7.13+.31)%1;st.broke++;p.red=Math.min(1,p.red+.25);}
  /* 毎コマ：たおれる動き、毛穴がしぼむ、赤みが引く */
  let gt=0;   /* ゲームの時計（ミリ秒）。硬い角栓のゆるみは、これで数える（画面のコマ数にかかわらず同じに） */
  function step(dt){gt+=dt*1000;let live=false;
    for(const p of pores){const q=p.plug;if(q&&q.dp>0&&q.dp<1&&!q.ac){if(q.dpp)q.dpp=0;else q.dp=Math.min(1,q.dp+dt*DEEP_BACK);live=true;}}   /* 埋まった角栓：はなすと、少しずつ沈みもどる */
    for(const q of PL){if(q.free&&!q.held&&q.ph<1){q.phv+=(1-q.ph)*90*dt-q.phv*9*dt;q.ph=Math.min(1,q.ph+q.phv*dt*6+dt*1.6);live=true;}}
    for(const p of pores){if(p.tv<p.tight){p.tv=Math.min(p.tight,p.tv+(p.tight-p.tv)*(1-Math.exp(-dt*4.5))+dt*.05);live=true;}   /* 引きしめ：たたいてから 0.5秒ほどで、じわっと引きしまる */
      if(!p.plug&&p.open>.42){p.open=Math.max(.42,p.open-dt*p.open*.045);live=true;}if(p.red>.002&&!(p.acne&&p.plug&&p.plug.dp>0)){p.red*=Math.exp(-dt/(p.acne?140:p.plug?26:48));live=true;}
      if(p.blT>p.bl+.002){p.bl+=(p.blT-p.bl)*(1-Math.exp(-dt*(p.plug&&p.plug.dp>0?2.2:.9)));live=true;}else if(p.bl>p.blT+.004){p.bl=Math.max(p.blT,p.bl-dt*.06);live=true;}   /* 血：じわっと玉になる（しぼんでいるあいだは、押した分だけすぐ）。たれた分だけ、ゆっくりへる */
      if(p.acne){const D=p.dr;if(!BLOOD){if(p.bl>0||p.blT>0||D.f>0){bloodClear();live=true;}continue;}
        if(p.dis>0&&p.red>.002){p.red*=Math.exp(-dt*p.dis/9);live=true;}   /* 消毒した所は、赤みが早く落ち着く */
        /* たれる：玉が大きくなると、下のふちからあふれて、肌にそって流れる。はじめは速く、だんだんゆっくり。流れた分だけ玉は少しへる。止まると、20秒ほどでかわいて黒っぽくなる */
        const DK=drip.DK,tg=D.n?Math.min(D.fm,p.fb*(DK-1)):0;if(tg>D.f+.01&&p.bl>.3){const v=(DK-1)/D.len*.0042*(.3+.7*p.bl)*(1-.72*D.f/(DK-1));D.f=Math.min(tg,D.f+v*dt);D.hd=1;D.dry=0;
            for(let j=0;j<=Math.min(DK-1,Math.ceil(D.f));j++){const a=lerp(1,.62,j/(DK-1));if(D.a[j]<a)D.a[j]=a;}p.blT=Math.max((p.bt||.7)*.55,p.blT-dt*.035);live=true;}
        else if(D.f>0&&D.dry<1){D.dry=Math.min(1,D.dry+dt/20);live=true;}}}
    if(live)dirty=true;if(dirty)upload();return live;}
  /* ふきとる：肌の上にねている角栓をかたづける */
  function wipe(){let n=0;for(let i=PL.length-1;i>=0;i--)if(PL[i].free&&!PL[i].held){PL.splice(i,1);n++;}dirty=true;return n;}
  /* ウェットティッシュで拭きとる（技術試作4）：肌の上にねている角栓と、半分より出ている角栓のうち、fn(q,p) が true のものを外して返す。出かけの角栓は、そのまま抜ける */
  function take(fn){const out=[];for(let i=PL.length-1;i>=0;i--){const q=PL[i],p=q.p;if(q.held||q.tug||!q.vis)continue;if(!(q.free||(!q.stub&&q.e>.45)))continue;if(!fn(q,p))continue;PL.splice(i,1);
      if(!q.free){p.plug=null;p.open=1;p.red=Math.min(1,p.red+.2);st.out++;st.long=Math.max(st.long,q.L);after(p);}out.push(q);}if(out.length)dirty=true;return out;}
  /* ===== ピンセット（2026-12-03 アップデート） =====
     つまめる：まだ毛穴の中にいる角栓は、ぜんぶ（2026-12-03、作者の希望：初めての人はピンセットで全部とれると思うので、つまめる・つまめないの差はつけない） */
  const GRAB_MIN=0;
  const grabbable=q=>q&&!q.free&&!q.held;   /* 2026-12-08 夜：埋まった角栓も、つまめる（引くと頭が上がってくる） */
  /* c のまわり R の中で、いちばん近い、つまめる角栓の毛穴 */
  function nearGrab(c,R){let best=null,bd=R;for(const p of pores){const q=p.plug;if(!grabbable(q))continue;const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d<bd){bd=d;best=p;}}return best;}
  /* 引く：d＝ピンセットの先の、毛穴からの距離（m）、dir＝毛穴からピンセットの先への向き（ワールド）。
     角栓は、引いた距離と出ている長さの差（はり T）に合わせて、すこしずつ出てくる。はりがあるあいだは、のびて細く見える。
     速く引きすぎて、はりが強すぎると途中で折れる（やわらかい角栓・弱い所ほど折れやすい）。根元は細いので、最後はするっと抜ける。
     返り：{v＝出てきた速さ mm/秒, T＝はり, res＝''｜'out'（根元まで）｜'broke'（折れた。piece＝ピンセットに残ったかけら）} */
  const _dn=new V3(),_dt=new V3();
  /* nb（2026-12-15、設定の「ピンセットでちぎれる　なし」）：折れない。はりが NB_T をこえる分は、そのまま角栓が出てくる（どんな速さで引いても、ついてきて根元まで抜ける）。nb がないときは前とまったく同じ */
  const NB_T=.0007,LXK=.05;
  function tug(p,d,dir,dt,nb){const q=p.plug,ev={v:0,T:0,res:'',piece:null};if(!q)return ev;
    /* 2026-12-08 夜（作者の希望：つかめないと、初めての人は不具合と思う）：どの角栓も、つまめば必ず動く。取りにくさは、出てくる遅さと途中でちぎれやすさで出す */
    if(q.dp>0){ev.T=Math.min(d,.0012);q.dpp=1;deepUp(p,q,Math.max(.0004,Math.min(d,.0015))*dt*700/DEEPM);if(q.dp<=0)q.gr=.6;return ev;}   /* 埋まった：引くと頭が上がってくる（約1秒） */
    const hd=q.hd&&q.lo<1;if(hd){const T0=Math.max(0,d-q.e*q.L);if(T0>.0002)loosen(p,q,Math.min(T0,.0012)*dt*900,gt,500);}   /* 硬い：ゴリッといいながら、ゆっくり出てくる。ちぎれやすい */
    q.tug=1;
    if(q.tx0===undefined){q.tx0=q.tx;q.ty0=q.ty;q.tz0=q.tz;}
    const out=q.e*q.L;let T=Math.max(0,d-out);ev.T=T;
    /* 出てくる速さ（はり 1m あたり、毎秒）。大物は重く、ゆっくりしか出てこない */
    const fin=1+2.4*ss(.8,1,q.e),soft=1+.5*(1-q.hard),k=4.6*fin*soft/(.35+q.hard)*(q.big?.8:1)*(hd?.45:1);
    let dOut=Math.min(T,T*k*dt);if(nb&&T>NB_T)dOut=Math.max(dOut,T-NB_T);
    /* 折れるはり：かたい角栓ほど強い。弱い所を通るあいだは、8割に。
       目安（いつもの見え方で 1px＝約0.135mm）：ふつうの角栓は 毎秒60px くらいまでなら抜ける、大物は弱い所で 毎秒45px くらいまで（長いので、引く距離も長い） */
    let Tb=lerp(.0009,.0016,q.kind==='soft'?Math.max(q.hard,.4):q.hard)*(q.big?1.3:1);   /* やわらかい角栓は、のびるので、ふつうの角栓なみにはちぎれない */if(q.weak&&q.e>q.weak-.25&&q.e<q.weak+.06)Tb*=.8;if(q.weak2&&q.e>q.weak2-.2&&q.e<q.weak2+.05)Tb*=.8;if(q.kind==='long')Tb*=.85;if(q.stub)Tb*=.85;if(hd)Tb*=.6;if(p.lx>1)Tb*=1+LXK*(p.lx-1);   /* 長さ 100 より上でのばした角栓は、のばした分だけ少し強く（2026-12-15。のばすと折れる割合が 2〜5 ポイント上がっていたので、長さ 100 と同じくらいにもどす。tools/kakusen/nobreak_rate.py） */if(q.gr>0){q.gr-=dt;Tb*=4;}   /* 頭が上がった直後は、すぐにはちぎれない */
    if(!nb&&T>Tb&&out>.0003){ev.piece=tsnap(p,q);ev.res='broke';dirty=true;return ev;}
    q.e+=dOut/q.L;ev.v=dt>0?dOut/dt*1000:0;
    if(q.e>=.999){q.e=1;pluck(p,q);ev.res='out';dirty=true;return ev;}
    /* 見た目：はりのぶん長く・細く。外に出た分は、ピンセットの先の向きにかたむける */
    _dn.set(p.nx,p.ny,p.nz);const cs=clamp(dir.x*_dn.x+dir.y*_dn.y+dir.z*_dn.z,-1,1),a=Math.min(1.35,Math.acos(cs));
    _dt.copy(dir).addScaledVector(_dn,-cs);if(_dt.lengthSq()>1e-10){_dt.normalize();q.tx=_dt.x;q.ty=_dt.y;q.tz=_dt.z;}
    if(nb){T=Math.min(T,NB_T);ev.T=T;}
    q.ph=-a/1.5708;const Ld=q.L+T,dd=Math.max(d,out);q.Ld=Ld;q.ed=Math.min(1,dd/Ld);q.rs=Math.sqrt(clamp(out/(out+T*1.6),.32,1));q.kd=Math.min(q.kap,40);dirty=true;return ev;}
  /* はなした（途中まで）：出た分はそのまま、毛穴から立ったまま */
  function untug(p){const q=p&&p.plug;if(!q)return;q.tug=0;delete q.pe0;q.ph=0;q.Ld=null;q.ed=null;q.rs=null;q.kd=null;if(q.tx0!==undefined){q.tx=q.tx0;q.ty=q.ty0;q.tz=q.tz0;}dirty=true;}
  /* 根元まで抜けた：毛穴は開いたまま。角栓はピンセットの先にぶら下がる（held。場所 at は main.js が毎コマ決める） */
  function pluck(p,q){p.plug=null;p.open=1;p.red=Math.min(1,p.red+.32);st.out++;st.tw++;st.long=Math.max(st.long,q.L);after(p);
    q.free=1;q.held=1;q.tug=0;q.ph=0;q.e=1;q.Ld=null;q.ed=null;q.rs=null;q.kd=Math.min(q.kap,60);q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};}
  /* 引いていて折れた：出ていた分はピンセットに残り、のこりは毛穴の中（頭が黒くない、短い角栓） */
  function tsnap(p,q){const k=q.e,piece={p,r:q.r,L:q.L*k,e:1,e0:0,ph:0,phv:0,free:1,held:1,ox:q.ox,hard:q.hard,weak:0,col:q.col,seed:q.seed,kap:q.kap*1.3,kd:50,tx:q.tx,ty:q.ty,tz:q.tz,vis:1,piece:1,kind:q.kind,at:{x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz}};
    PL.push(piece);untug(p);q.L=q.L*(1-k);q.r*=.92;q.e=.02;q.e0=.02;q.ox=0;q.weak=0;q.stub=1;q.seed=(q.seed*7.13+.31)%1;delete q.tx0;st.broke++;p.red=Math.min(1,p.red+.3);return piece;}

  /* ===== 毛穴パック（2026-12-03 アップデート） =====
     パックについた角栓は、パックが持ちあがるにつれて毛穴からのびて出てくる。d＝毛穴からパックのついた所までの距離（m）、dir＝その向き。
     full＝根元まで抜ける角栓（d が角栓の長さに届くと抜けて、パックにつく）。そうでないものは、d が snapD に届いたところで折れて、出た分だけパックにつく（のこりは毛穴の中）。
     はりや速さでは決めない（どれが抜けるかは、はがし始めたときに main.js が決める。ゆっくりはがすほど、蒸しタオルをするほど、抜けやすい）
     返り：{res＝''｜'out'｜'broke', piece＝パックについた角栓} */
  function ptug(p,d,dir,full,snapD){const q=p.plug,ev={res:'',piece:null};if(!q)return ev;if(q.dp>0){deepUp(p,q,q.dp);return ev;}   /* 埋まった：はがれ目が通ると、頭が出てくる（2026-12-08 夜） */if(q.hd&&q.lo<1){full=false;snapD=Math.min(snapD,(q.pe0===undefined?q.e:q.pe0)*q.L+.0003);}q.tug=1;if(q.tx0===undefined){q.tx0=q.tx;q.ty0=q.ty;q.tz0=q.tz;}if(q.pe0===undefined)q.pe0=q.e;
    const L=q.L;
    if(full&&d>=L*.995){p.plug=null;p.open=1;p.red=Math.min(1,p.red+.3);st.out++;st.pk++;st.long=Math.max(st.long,L);after(p);
      q.free=1;q.held=1;q.tug=0;q.ph=0;q.e=1;q.Ld=null;q.ed=null;q.rs=null;q.kd=null;q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};delete q.tx0;delete q.pe0;ev.res='out';ev.piece=q;dirty=true;return ev;}
    if(!full&&d>=snapD){q.e=clamp(d/L,.02,.97);ev.piece=psnap(p,q);ev.res='broke';dirty=true;return ev;}
    q.e=Math.max(q.pe0,Math.min(.995,d/L));
    /* 見た目：出た分（d）だけのびて、パックの向きへかたむく。折れる角栓は、折れる前に少し細くなる */
    _dn.set(p.nx,p.ny,p.nz);const cs=clamp(dir.x*_dn.x+dir.y*_dn.y+dir.z*_dn.z,-1,1),a=Math.min(1.35,Math.acos(cs));
    _dt.copy(dir).addScaledVector(_dn,-cs);if(_dt.lengthSq()>1e-10){_dt.normalize();q.tx=_dt.x;q.ty=_dt.y;q.tz=_dt.z;}
    q.ph=-a/1.5708;q.Ld=L;q.ed=Math.min(1,Math.max(d,1e-5)/L);const o0=q.pe0*L,k=full?0:clamp((d-o0)/Math.max(1e-5,snapD-o0),0,1);q.rs=Math.sqrt(clamp(1-.55*k*k*k,.4,1));q.kd=Math.min(q.kap,40);dirty=true;return ev;}
  /* パックで折れた：出ていた分がパックにつき、のこりは毛穴の中（頭が黒くない、短い角栓）。「途中で折れた」には数えない（パックは頭をとるもの） */
  function psnap(p,q){const k=q.e,piece={p,r:q.r,L:q.L*k,e:1,e0:0,ph:0,phv:0,free:1,held:1,ox:q.ox,hard:q.hard,weak:0,col:q.col,seed:q.seed,kap:q.kap*1.3,kd:50,tx:q.tx,ty:q.ty,tz:q.tz,vis:1,piece:1,kind:q.kind,at:{x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz}};
    PL.push(piece);untug(p);q.L=q.L*(1-k);q.r*=.92;q.e=.02;q.e0=.02;q.ox=0;q.weak=0;q.stub=1;q.seed=(q.seed*7.13+.31)%1;delete q.tx0;st.pkHead++;p.red=Math.min(1,p.red+.22);return piece;}
  /* ===== ヘラ（2026-12-05、技術試作。ご意見箱の「一気に出す道具」から） =====
     ヘラの刃が近づくと、毛穴の角栓が押し出される（歯みがきのチューブを、根元からしごくのと同じ。どこまで出すかは main.js が決めて、hsqueeze で進める）。
     刃が通りすぎたとき、根元まで出ていた角栓は、刃の上にすくわれる（hlift。held＝場所 at は main.js が毎コマ決める）。
     途中までの角栓は、出ていた分だけ刃先でこそげとられて刃にのり、のこりは毛穴の中（hsnap。頭が黒くない、短い角栓。パックと同じく「途中で折れた」には数えない）。
     肌の上にねている角栓（プッシャーで抜けたもの・折れたかけら）も、刃ですくえる（hscoop） */
  function hsqueeze(p,e,o){const q=p.plug;if(!q||q.held||q.tug)return 0;   /* o＝{ra 当てつづけたとき次のひとゆるみまでのミリ秒, dk 埋まったのが上がる速さの倍}（吸引器・ヘラ） */
    if(q.dp>0){q.dpp=1;deepUp(p,q,HS_DEEP*(o&&o.dk||1)/DEEPM);return 0;}   /* 埋まった角栓：ヘラ・吸引器を当てつづけると上がってくる */
    if(q.hd&&q.lo<1){if(e>q.e)loosen(p,q,HS_HARD,gt,o&&o.ra);return 0;}   /* 硬い角栓：通すたびに少しずつゆるむ */
    if(e<=q.e)return 0;const d=(Math.min(1,e)-q.e)*q.L;q.e=Math.min(1,e);q.moved=1;p.red=Math.min(1,p.red+d*26);dirty=true;return d;}
  function hlift(p){const q=p.plug;if(!q||q.held||q.tug||q.dp>0||(q.hd&&q.lo<1))return null;p.plug=null;p.open=1;p.red=Math.min(1,p.red+.22);st.out++;st.hr++;st.long=Math.max(st.long,q.L);after(p);
    q.free=1;q.held=1;q.ph=0;q.e=1;q.Ld=null;q.ed=null;q.rs=null;q.kd=null;q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};dirty=true;return q;}
  function hsnap(p){const q=p.plug;if(!q||q.held||q.tug||q.dp>0||(q.hd&&q.lo<1))return null;const k=q.e,piece={p,r:q.r,L:q.L*k,e:1,e0:0,ph:0,phv:0,free:1,held:1,ox:q.ox,hard:q.hard,weak:0,col:q.col,seed:q.seed,kap:q.kap*1.3,kd:50,tx:q.tx,ty:q.ty,tz:q.tz,vis:1,piece:1,kind:q.kind,at:{x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz}};
    PL.push(piece);q.L=q.L*(1-k);q.r*=.92;q.e=.02;q.e0=.02;q.ox=0;q.weak=0;q.stub=1;q.seed=(q.seed*7.13+.31)%1;p.red=Math.min(1,p.red+.18);dirty=true;return piece;}
  function hscoop(q){if(!q||!q.free||q.held)return null;const p=q.p;q.held=1;q.ph=0;q.phv=0;q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};st.hr++;dirty=true;return q;}
  /* ピンセットから離した（ティッシュに置いた） */
  /* 吸引器（2026-12-07）：根元まで吸い出された角栓を、ノズルの中へ（slift。hlift と同じで、数える先が st.su）。肌の上にねている角栓も吸える（sscoop） */
  function slift(p){const q=p.plug;if(!q||q.held||q.tug||q.dp>0||(q.hd&&q.lo<1))return null;p.plug=null;p.open=1;p.red=Math.min(1,p.red+.22);st.out++;st.su++;st.long=Math.max(st.long,q.L);after(p);
    q.free=1;q.held=1;q.ph=0;q.e=1;q.Ld=null;q.ed=null;q.rs=null;q.kd=null;q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};dirty=true;return q;}
  function sscoop(q){if(!q||!q.free||q.held)return null;const p=q.p;q.held=1;q.ph=0;q.phv=0;q.at={x:p.x,y:p.y,z:p.z,nx:p.nx,ny:p.ny,nz:p.nz};st.su++;dirty=true;return q;}
  function drop(q){const i=PL.indexOf(q);if(i>=0)PL.splice(i,1);dirty=true;}
  /* ===== 仕上げの引きしめ（2026-12-04） =====
     冷やしたコットンでたたいた：c のまわり R の毛穴が引きしまる（まんなかの半分はいっぺんに、ふちへ行くほど少し）。返り：引きしまった割合が増えた毛穴の数 */
  /* 2026-12-04 ご意見箱（仕上げが大不評）：ふちの毛穴も1〜2回で引きしまるように強め、数えるのは「角栓がぬけた毛穴」だけ（角栓が残っている毛穴は、コットンでは変わらないので数えない）。
     cooled＝ぬけた毛穴のうち、引きしまったものの割合（ぬけた毛穴がなければ 1）。coolAll＝のこりを、ぜんぶ引きしめる（仕上がりの光といっしょに） */
  function cool(c,R,k=1){let n=0;for(const p of pores){const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d>R)continue;const f=1-ss(R*.6,R,d);if(p.bl>0||p.blT>0){p.bl=Math.max(0,p.bl-f*k*.5);p.blT=Math.max(0,p.blT-f*k*.5);if(p.bl<.3)p.fb=0;dirty=true;}const t=Math.min(1,p.tight+f*1.6*k);if(t>p.tight){p.tight=t;n++;}}if(drip&&drip.on)dripWipe(c,R,k*.6);if(n)dirty=true;return n;}
  /* シートマスクの下：ゆっくり引きしまる（2026-12-05）。list＝[[毛穴, 1秒あたりの量]...] */
  function soakCool(list,dt){let n=0;for(const [p,r] of list){if(p.tight>=1)continue;p.tight=Math.min(1,p.tight+r*dt);n++;}if(n)dirty=true;return n;}
  function coolAll(){let n=0;for(const p of pores){if(p.plug)continue;if(p.tight<1){p.tight=1;n++;}}if(n)dirty=true;return n;}
  /* 鼻ぜんぶのうち、引きしめた毛穴の割合（0〜1。tight が 0.75 以上を数える） */
  const cooled=()=>{let a=0,n=0;for(const p of pores){if(p.plug)continue;n++;if(p.tight>=.75)a++;}return n?a/n:1;};
  function setTint(c,o){TINT.value.set(c,o);}
  const left=()=>pores.reduce((a,p)=>a+(p.plug?1:0),0);
  function setLook(size,len,colr,oil){LOOK.value.set(size,len,colr,oil);}
  reset();
  return {g,plugMesh,poreMesh,pores,PL,st,bind,reset,press,step,rub,skinH,drainGori:()=>gori.splice(0),setDeep:m=>{DEEPM=m;},drainEmerge:()=>emerge.splice(0),drainBurst:()=>burst.splice(0),drainSpurt:()=>spurt.splice(0),walk,pierce,swab,acneN:AC.length,dripOn:()=>!!(drip&&drip.on),wipe,take,left,setLook,setTint,LOOK,TINT,upload:()=>{dirty=true;},tris:()=>[B0,B1,BH].reduce((a,B)=>a+(B?B.n*B.nt:0),0)+(drip&&drip.on?AC.length*(DRIP_K-1)*2:0),kinds:()=>({std:B0.n,soft:B1?B1.n:0,hair:BH?BH.n:0}),
    grabbable,nearGrab,tug,untug,drop,GRAB_MIN,ptug,cool,cooled,coolAll,soakCool,hsqueeze,hlift,hsnap,hscoop,slift,sscoop};
}
