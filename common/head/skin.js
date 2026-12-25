/* 共通の頭：肌（段階4）
   1. 肌の絵（色／高さ・つや・ひげ）を、その人の数字から、展開図の上に「焼く」（GPU で1回だけ描く。three.js の描画先に入る）
      - 絵は、点の本当の場所（x・y・z）と、網の決まった輪（くちびる・まぶたのふち・耳）から計算する。展開図の切れ目で絵がずれない
      - 顔の正面の色むら・赤み・くすみの置き方と数字は、今の顔（アイメイク・眉毛サロン・まつげサロンの face.js の colorTex・reliefTex）と同じ。今の顔のファイルは読まない（数字を写しただけ）
   2. 光の計算（three.js の MeshStandardMaterial に差しこむ）
      - 下で散る光：肌の丸み（曲がり具合）と、光の当たる角度から、前もって計算した表を引く（Penner 2011 の pre-integrated skin。肌の中での光のひろがり方は d'Eon ほか 2007 の数字）
      - 透ける光：うすい所（耳・小鼻）を、光がうしろから通りぬける（かげの地図の奥行きから、厚みを出す）
      - つやを2つ：鋭いつやと、やわらかいつやの重ね合わせ
      - 毛穴ときめ：くり返しの細かい絵を、3つの向きから貼る（展開図ののびに関係なく、どこでも同じ細かさ）
   使い方（確認用ページ lab4.js を見る）：
     const skin=createSkin(THREE,renderer,T); const A=skin.attrs(pos); geometry に A の属性を付ける; const tex=skin.bake(who,geometry,meta); const mat=skin.material(tex);
   メイクの層は、まだない（段階6）。差しこみ口：material の色を読んだ直後（「メイク（段階6で…」と書いてある所） */
import {LIPQ} from './topo.js?v=4';

/* ===== 人ごとの肌の数字（今の顔の WHO と同じ値） =====
   base 地の色／d くすみ・赤み・色むらの濃さ／wr しわ／under 目の下／naso ほうれい線の色／spot しみの数／beard ひげの青みとそりあと／lip くちびるの色と濃さ
   pore 目立つ毛穴／detail きめの深さ／rosy ほおの血色／nostril 鼻の穴の暗さ／mole ほくろ [x, y（形の式の高さ）, 大きさ, 濃さ]
   fold 二重の線 [閉じたまぶたの線からの高さ（目頭・目尻）, まんなかで足す分, 濃さ]／dax 小鼻の横の位置のずれ／my・mw 口の高さ（形の式の高さ）と幅の半分／yk 顔の下半分の縮み */
export const SKINS={
  senpai:{base:[239,210,197],d:.3,wr:0,under:.1,naso:.04,spot:0,beard:0,lip:[205,130,130],lipA:.5,pore:.5,detail:.78,rosy:1.2,nostril:.7,mole:[[.041,-.0262,.00085,.7]],fold:[.0024,.0032,1],dax:-.0013,my:-.068,mw:.0218,yk:.87},
  shin:{base:[232,201,183],d:.36,wr:0,under:.2,naso:.12,spot:0,beard:.26,lip:[184,118,112],lipA:.6,pore:1,detail:1,rosy:0,nostril:1,mole:[[-.0415,-.0405,.00125,.85]],fold:[.004,.0052,1],dax:0,my:-.0695,mw:.0245,yk:.92},
  boss:{base:[210,174,151],d:.5,wr:.8,under:.7,naso:.8,spot:7,beard:.5,lip:[158,104,98],lipA:.6,pore:1,detail:1,rosy:0,nostril:1,mole:[[-.0415,-.0405,.00125,.85],[.052,-.071,.0009,.6]],fold:[.004,.0052,1],dax:.0026,my:-.0712,mw:.0278,yk:.92}};
const EX=.0322,EW=.0134;

/* ===== 点ごとの数字（網の輪と、その人の点の場所から） =====
   aLip＝[口の横の場所 t（右の口角 1 〜 左の口角 −1）, くちびるの中か（0＝外 〜 1＝赤い所のふち 〜 2＝合わせ目）, 上くちびる 1・下くちびる −1]
   aEye＝[目の横の場所 t（目頭 0 〜 目尻 1）, まぶたのふちからの長さ mm（肌にそって）, 上まぶた 1・下まぶた −1]
   aReg＝[耳, 首, 髪の生える所, （あき）]
   aCurv＝丸み（曲がり具合。1/半径 mm を、表の目もり 0〜1 にしたもの） */
export const CURV_MAX=.5;   /* 表のいちばん上の曲がり具合（1/mm）＝半径 2mm */
export function skinAttrs(T,pos,normalsOf){const nv=T.nv,N=T.N,D=T.dims,PT=T.PART,W=T.weld;
  const aLip=new Float32Array(nv*3),aEye=new Float32Array(nv*3),aReg=new Float32Array(nv*4),aCurv=new Float32Array(nv);
  const dist=(a,b)=>Math.hypot(pos[a*3]-pos[b*3],pos[a*3+1]-pos[b*3+1],pos[a*3+2]-pos[b*3+2]),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  for(let i=0;i<nv;i++)aEye[i*3+1]=99;
  for(const R of [T.rings.RER,T.rings.REL]){const n=R[0].length,K=D.KE,Q=N.QE;for(let s=0;s<n;s++){let d=0;const t=s<=K?s/K:(n-s)/K,u=s>0&&s<K?1:s>K?-1:0;
    for(let q=Q;q>=0;q--){const i=R[q][s];if(q<Q)d+=dist(i,R[q+1][s])*1000;aEye[i*3]=t;aEye[i*3+1]=d;aEye[i*3+2]=u;}}}
  {const R=T.rings.RM,n=R[0].length,K=D.KM,Q=N.QM;for(let s=0;s<n;s++){const t=s<=K?1-2*s/K:-1+2*(s-K)/K,u=s>0&&s<K?1:s>K?-1:0;
    for(let q=0;q<=Q;q++){const i=R[q][s];aLip[i*3]=t;aLip[i*3+1]=q<=LIPQ?q/LIPQ:1+(q-LIPQ)/(Q-LIPQ);aLip[i*3+2]=u;}}}
  for(const R of [T.rings.RAR,T.rings.RAL])for(let q=0;q<=N.QA;q++)for(const i of R[q])aReg[i*4]=ss(1,6,q);
  for(let i=0;i<nv;i++){const p=T.part[i],b=T.pb[i];let row=-1;if(p===PT.L)row=b;else if(p===PT.D)row=D.LR+2+b;else if(p===PT.Y)row=D.LR+1;else if(p===PT.S&&b>=2)row=D.LR+1;
    if(row>=0)aReg[i*4+1]=ss(D.LJ+1,D.LK+2,row);
    aReg[i*4+2]=p===PT.U||p===PT.C||p===PT.X||(p===PT.S&&b<2)?1:p===PT.L?1-ss(0,7,b):0;}
  /* 丸み：となりの点との「向きの差 ÷ 距離」の平均（1/mm）。2回ならす */
  const nr=normalsOf(T,pos,true),Q4=T.quads,sum=new Float64Array(nv),cnt=new Float64Array(nv),seen=new Set(),E=[];
  for(let i=0;i<Q4.length;i+=4)for(let k=0;k<4;k++){const a=W[Q4[i+k]],b=W[Q4[i+(k+1)%4]];if(a===b)continue;const key=a<b?a*nv+b:b*nv+a;if(seen.has(key))continue;seen.add(key);E.push(a,b);
    const l=dist(a,b)*1000;if(l<1e-4)continue;const c=Math.hypot(nr[a*3]-nr[b*3],nr[a*3+1]-nr[b*3+1],nr[a*3+2]-nr[b*3+2])/l;sum[a]+=c;sum[b]+=c;cnt[a]++;cnt[b]++;}
  let cur=new Float64Array(nv);for(let i=0;i<nv;i++)cur[i]=cnt[i]?sum[i]/cnt[i]:0;
  for(let it=0;it<2;it++){const s2=new Float64Array(nv),c2=new Float64Array(nv);for(let e=0;e<E.length;e+=2){const a=E[e],b=E[e+1];s2[a]+=cur[b];s2[b]+=cur[a];c2[a]++;c2[b]++;}const nx=new Float64Array(nv);for(let i=0;i<nv;i++)nx[i]=c2[i]?(cur[i]+s2[i]/c2[i])/2:cur[i];cur=nx;}
  for(let i=0;i<nv;i++)aCurv[i]=Math.sqrt(Math.min(1,cur[W[i]]/CURV_MAX));
  /* 同じ場所の点（展開図の切れ目）は、同じ数字に。目・口のすきまの上下は別のまま */
  return {aLip,aEye,aReg,aCurv,normal:nr};}

/* ===== 下で散る光の表（横＝光の当たる角度 cos −1〜1、たて＝丸み 0〜1（√(曲がり具合÷CURV_MAX)）） =====
   丸い面の上のある点に、まわりの点に当たった光が、肌の中を通って届く分を、前もって足し合わせたもの。値は平方根で入れてある */
function sssLut(THREE){const Wd=64,Hd=32,d=new Uint8Array(Wd*Hd*4),V=[.0064,.0484,.187,.567,1.99,7.41],WT=[[.233,.1,.118,.113,.358,.078],[.455,.336,.198,.007,.004,0],[.649,.344,0,.007,0,0]],NS=96;
  for(let j=0;j<Hd;j++){const y=(j+.5)/Hd,invR=y*y*CURV_MAX,r=1/Math.max(invR,1e-5);
    for(let i=0;i<Wd;i++){const th=Math.acos(Math.max(-1,Math.min(1,(i+.5)/Wd*2-1))),Dk=[];
      for(let k=0;k<6;k++){const sg=Math.sqrt(V[k])/r,lim=Math.min(Math.PI,5*sg);let a=0,n=0;for(let m=0;m<NS;m++){const x=-lim+(m+.5)/NS*2*lim,ds=2*r*Math.sin(x/2),w=Math.exp(-ds*ds/(2*V[k]));a+=Math.max(0,Math.cos(th+x))*w;n+=w;}Dk.push(a/n);}
      for(let c=0;c<3;c++){let a=0,n=0;for(let k=0;k<6;k++){const w=WT[c][k]/Math.sqrt(V[k]);a+=w*Dk[k];n+=w;}d[(j*Wd+i)*4+c]=Math.round(255*Math.sqrt(Math.max(0,a/n)));}d[(j*Wd+i)*4+3]=255;}}
  const t=new THREE.DataTexture(d,Wd,Hd,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;return t;}

/* ===== きめ と 毛穴（くり返しの絵を2枚。R・G＝高さの傾き、B＝高さ） =====
   きめ＝皮ふの細い溝の網。溝で区切られた小さな丘（0.3〜0.5mm）が、三角・ひし形・五角形に並ぶ。溝は、深いものと浅いものがまざる
   毛穴＝丸いへこみ。どこにどれだけ出すかは、焼いた絵（tSkinR の A）で決める（小鼻・ほおに多い） */
function scatter(rnd,S,rmin,max){const cs=rmin/Math.SQRT2,G=Math.ceil(S/cs),grid=new Int32Array(G*G).fill(-1),pts=[];   /* まわりこむ絵の上に、たがいに近すぎない点をばらまく */
  for(let k=0;k<max*40&&pts.length<max;k++){const x=rnd()*S,y=rnd()*S,gi=Math.min(G-1,Math.floor(x/S*G)),gj=Math.min(G-1,Math.floor(y/S*G));let ok=true;
    for(let dj=-2;dj<=2&&ok;dj++)for(let di=-2;di<=2;di++){const q=grid[((gj+dj+G)%G)*G+(gi+di+G)%G];if(q<0)continue;let dx=pts[q][0]-x,dy=pts[q][1]-y;dx-=Math.round(dx/S)*S;dy-=Math.round(dy/S)*S;if(dx*dx+dy*dy<rmin*rmin){ok=false;break;}}
    if(ok){grid[gj*G+gi]=pts.length;pts.push([x,y]);}}
  return pts;}
function packDetail(THREE,h,S,aniso){const at=(a,x,y)=>a[((y%S+S)%S)*S+((x%S+S)%S)],b=new Float32Array(S*S);   /* 少しぼかして、傾きを出す */
  for(let y=0;y<S;y++)for(let x=0;x<S;x++)b[y*S+x]=(4*at(h,x,y)+2*(at(h,x-1,y)+at(h,x+1,y)+at(h,x,y-1)+at(h,x,y+1))+at(h,x-1,y-1)+at(h,x+1,y-1)+at(h,x-1,y+1)+at(h,x+1,y+1))/16;
  const d=new Uint8Array(S*S*4);let mx=1e-6;const gx=new Float32Array(S*S),gy=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=y*S+x;gx[o]=(at(b,x+1,y)-at(b,x-1,y))/2;gy[o]=(at(b,x,y+1)-at(b,x,y-1))/2;mx=Math.max(mx,Math.abs(gx[o]),Math.abs(gy[o]));}
  for(let o=0;o<S*S;o++){d[o*4]=Math.round(127.5+127.5*gx[o]/mx);d[o*4+1]=Math.round(127.5+127.5*gy[o]/mx);d[o*4+2]=Math.round(255*Math.max(0,Math.min(1,b[o])));d[o*4+3]=255;}
  const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=aniso;t.needsUpdate=true;
  return {t,slope:mx*S};}   /* slope＝絵の横ぜんぶ（=1）あたりの、高さの傾きのいちばん大きい値 */
function kimeTex(THREE,aniso){const S=512,PX=S/8;let sd=0x9E3779;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};   /* 絵の横ぜんぶ＝8mm（1mm＝64点） */
  const R0=.3*PX,pts=scatter(rnd,S,R0,4000),G=Math.floor(S/R0),cell=S/G,bk=Array.from({length:G*G},()=>[]);pts.forEach((q,i)=>bk[Math.min(G-1,Math.floor(q[1]/cell))*G+Math.min(G-1,Math.floor(q[0]/cell))].push(i));
  const h=new Float32Array(S*S),N=11,g=new Float32Array(N*N);for(let i=0;i<N*N;i++)g[i]=rnd();const ga=(i,j)=>g[((j%N+N)%N)*N+((i%N+N)%N)];
  const eh=(i,j)=>{const a=Math.min(i,j),b=Math.max(i,j);let v=(Math.imul(a+1,73856093)^Math.imul(b+7,19349663))>>>0;v=Math.imul(v^(v>>>15),2246822519)>>>0;v=(v^(v>>>13))>>>0;return v/4294967296;},w=PX*.036,wd=PX*.12;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const ci=Math.floor(x/cell),cj=Math.floor(y/cell);let d1=1e9,d2=1e9,i1=-1,i2=-1;
    for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++)for(const i of bk[((cj+dj+G)%G)*G+(ci+di+G)%G]){let dx=pts[i][0]-x,dy=pts[i][1]-y;dx-=Math.round(dx/S)*S;dy-=Math.round(dy/S)*S;const dd=dx*dx+dy*dy;if(dd<d1){d2=d1;i2=i1;d1=dd;i1=i;}else if(dd<d2){d2=dd;i2=i;}}
    let ex=pts[i2][0]-pts[i1][0],ey=pts[i2][1]-pts[i1][1];ex-=Math.round(ex/S)*S;ey-=Math.round(ey/S)*S;const de=(d2-d1)/(2*Math.hypot(ex,ey)),e=eh(i1,i2),dep=e<.3?.18:.3+.7*(e-.3)/.7;
    const fx=x/S*N,fy=y/S*N,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),und=(ga(i,j)*(1-su)+ga(i+1,j)*su)*(1-sv)+(ga(i,j+1)*(1-su)+ga(i+1,j+1)*su)*sv-.5;
    h[y*S+x]=Math.max(0,Math.min(1,.78+.2*(1-Math.exp(-((de/wd)**2)))-.72*dep*Math.exp(-((de/w)**2))+.12*und));}
  return packDetail(THREE,h,S,aniso);}
function poreTex(THREE,aniso){const S=512,PX=S/12;let sd=0x51A7E5;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};   /* 絵の横ぜんぶ＝12mm */
  const h=new Float32Array(S*S).fill(1),W=(x,y)=>((y%S+S)%S)*S+((x%S+S)%S);
  for(const [px,py] of scatter(rnd,S,.34*PX,560)){const q=rnd(),r=PX*(.05+.065*q*q),dep=.22+.78*Math.pow(rnd(),1.6),R=Math.ceil(r*2.6),ax=.78+.44*rnd(),ar=rnd()*Math.PI,ca=Math.cos(ar),sa=Math.sin(ar),x=Math.round(px),y=Math.round(py);
    for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const u=(dx*ca+dy*sa)*ax,v=(-dx*sa+dy*ca)/ax,o=W(x+dx,y+dy);h[o]=Math.min(h[o],1-dep*Math.exp(-(u*u+v*v)/(r*r)));}}
  return packDetail(THREE,h,S,aniso);}

/* ===== しわの線・しみ（顔の正面に、まっすぐ前から貼る小さな絵。R＝高さ（溝は暗く）、G＝線の色の濃さ、B＝しみの濃さ） =====
   線の道すじは、今の顔（face.js の LINES）と同じ。ほうれい線・小鼻のわきは、形（段階3）で作ってあるので、ここでは色だけうっすら */
const LTX0=-.08,LTY0=-.13,LTW=.16,LTH=.22,LPX=6400,LW=1024,LH=1408;
function linesCanvas(K){const c=document.createElement('canvas');c.width=LW;c.height=LH;const g=c.getContext('2d'),tx=x=>(x-LTX0)*LPX,ty=y=>(LTY0+LTH-y)*LPX,lerp=(a,b,k)=>a+(b-a)*k;
  g.fillStyle='rgb(128,0,0)';g.fillRect(0,0,LW,LH);g.globalCompositeOperation='source-over';
  const wav=(y0,x0,x1,amp,fr,ph)=>{const p=[];for(let i=0;i<=40;i++){const x=lerp(x0,x1,i/40);p.push([x,y0+amp*Math.sin(x*fr+ph)+.0012*Math.cos(x*40)]);}return p;};
  const L={fore:[wav(.043,-.033,.03,.0011,95,.4),wav(.0535,-.04,.038,.0013,80,1.9),wav(.064,-.034,.036,.001,88,3.1)],
    glab:[[[.0052,.013],[.0046,.02],[.0054,.027],[.006,.031]],[[.0105,.016],[.0112,.022],[.0108,.026]]],
    crow:[[[.048,.002],[.052,.0036],[.0555,.0056]],[[.0485,-.0002],[.053,-.0006],[.057,-.0002]],[[.048,-.0026],[.052,-.0046],[.055,-.007]]],
    under:[[[.0215,-.0088],[.027,-.0116],[.034,-.0124],[.041,-.0104]],[[.023,-.015],[.029,-.0185],[.037,-.0192],[.044,-.0162]]],
    naso:[[[.019,-.04],[.0225,-.048],[.0275,-.058],[.0325,-.07],[.0345,-.078]]],mario:[[[.0265,-.0745],[.0285,-.082],[.029,-.09]]],
    alar:[[[.0195+K.dax,-.036],[.0212+K.dax,-.041],[.0198+K.dax,-.0455]]]};
  /* 目の位置（計画の6の2）：目尻のしわ・目の下のしわは、目といっしょに動く（K.eyeD＝[横, 上下] m。なければ今までのまま） */
  if(K.eyeD&&(K.eyeD[0]||K.eyeD[1]))for(const k of ['crow','under'])L[k]=L[k].map(l=>l.map(p=>[p[0]+K.eyeD[0],p[1]+K.eyeD[1]]));
  /* 1つの色の成分だけに描く（lighter で足す・multiply で引く、のかわりに、成分ごとの色で source-over） */
  const stroke=(pts,wM,col,a,mir=true)=>{g.lineCap='round';g.lineJoin='round';g.lineWidth=Math.max(.6,wM*LPX);g.strokeStyle=col.replace('A',a.toFixed(4));for(const s of mir?[1,-1]:[1]){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(tx(p[0]*s),ty(p[1])):g.moveTo(tx(p[0]*s),ty(p[1])));g.stroke();}};
  const groove=(pts,wM,a,col,mir=true)=>{for(const [k,al] of [[2.6,.22],[1.7,.34],[1,.5],[.5,.7]])stroke(pts,wM*k,col,a*al,mir);};
  /* 高さ（R）：溝＝暗く。G・B にはさわらないように、screen／multiply を使う */
  const dark=(pts,wM,a,mir)=>{g.globalCompositeOperation='multiply';groove(pts,wM,a,'rgba(0,255,255,A)',mir);g.globalCompositeOperation='source-over';};
  const lite=(pts,wM,a,mir)=>{g.globalCompositeOperation='lighter';stroke(pts,wM,'rgba(255,0,0,A)',a,mir);g.globalCompositeOperation='source-over';};
  const tint=(pts,wM,a,mir)=>{g.globalCompositeOperation='lighter';groove(pts,wM,a,'rgba(0,255,0,A)',mir);g.globalCompositeOperation='source-over';};
  const w=K.wr;if(w>0){for(const l of L.fore){dark(l,.0013,.5*w,false);lite(l.map(p=>[p[0],p[1]+.0017]),.0016,.05*.5,false);tint(l,.0011,.05*w,false);}
    for(const l of L.glab){dark(l,.001,.5*w);tint(l,.0008,.09*w);}for(const l of L.crow){dark(l,.0007,.3*w);tint(l,.0006,.06*w);}}
  for(const l of L.under){dark(l,.0012,.26*K.under);tint(l,.0009,.05*K.under);}
  for(const l of L.naso)tint(l,.0022,.11*K.naso);for(const l of L.mario){dark(l,.0014,.3*K.naso);tint(l,.0012,.07*K.naso);}for(const l of L.alar)tint(l,.0009,.05);
  /* しみ（B） */
  let sd=0xB055;const rr=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};g.globalCompositeOperation='lighter';
  for(let i=0;i<K.spot;i++){const x=rr(.03,.066)*(rr()<.5?-1:1),y=rr(-.045,.03),rx=rr(.0012,.0032),ry=rr(.001,.0026),a=rr(.1,.3),rot=rr(0,3);g.save();g.translate(tx(x),ty(y));g.rotate(-rot);g.scale(rx*LPX,ry*LPX);const gr=g.createRadialGradient(0,0,0,0,0,1);
    for(const [s,k] of [[0,1],[.3,.72],[.6,.27],[.85,.05],[1,0]])gr.addColorStop(s,`rgba(0,0,255,${(a*k).toFixed(4)})`);g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();}
  g.globalCompositeOperation='source-over';return c;}

/* ===== 遊ぶ人がえらぶ肌（顔ぜんぶのメイク、試作2） =====
   over＝{base 地の色, pore・detail 毛穴ときめ, under 目の下, spot しみの数, red 赤み, dull くすみ, kuma くま, acne ニキビの数, acneS ニキビの大きさ（1＝今まで）, acneZ ニキビの場所（0 顔ぜんぶ＝今まで・1 おでこ・2 ほお・3 あご）, shine てかり, kuro 鼻の黒ずみ, wr しわ, naso ほうれい線（計画の6の3-B）, eyeD 目の位置 [横, 上下] m（計画の6の2。目のまわりの色・目尻と目の下のしわを動かす）}。書いていないものは、その人のまま
   base を変えたときは、顔の赤み・かげ・くちびるの色も、同じ割合で明るく・暗くする（tone）。over がなければ tone＝1 で、絵は今までと同じ */
export function skinOf(who,over){const K0=SKINS[who]||SKINS.shin,K={...K0,...(over||{}),tone:[1,1,1]};
  if(over&&over.base){K.tone=over.base.map((v,i)=>v/K0.base[i]);if(!over.lip)K.lip=K0.lip.map((v,i)=>Math.round(Math.min(255,v*Math.pow(K.tone[i],.85))));}
  return K;}
/* ニキビ（R＝まわりの赤み、G＝ふくらみ、B＝白い先）。しわの線と同じ、顔の正面に貼る絵 */
function troubleCanvas(K){const c=document.createElement('canvas');c.width=LW;c.height=LH;const g=c.getContext('2d'),tx=x=>(x-LTX0)*LPX,ty=y=>(LTY0+LTH-y)*LPX;
  g.fillStyle='#000';g.fillRect(0,0,LW,LH);g.globalCompositeOperation='lighter';
  let sd=0xAC4E;const rr=(a,b)=>{sd=(sd*1664525+1013904223)>>>0;const r=sd/4294967296;return a===undefined?r:a+(b-a)*r;};
  const ZK=[null,[3,0,0,0,0,1.2],[0,0,1,2,1,0],[0,2.5,2.5,0,0,0]][K.acneZ|0],Z=[[0,.046,.03,.011,3],[0,-.1,.017,.011,2.5],[.05,-.084,.011,.016,2.5],[.044,-.036,.014,.014,2],[.022,-.03,.004,.008,1],[.057,.028,.008,.012,1]].map((z,i)=>ZK?[z[0],z[1],z[2],z[3],ZK[i]]:z),ZW=Z.reduce((a,z)=>a+z[4],0),SZ=K.acneS||1;   /* 場所（計画の6の3-B）：その所だけの重み。顔ぜんぶ（0）は今までと同じ。大きさ SZ は半径に掛けるだけ（乱数の並びは変えない） */
  const dot=(x,y,r,col,a,st=[[0,1],[.4,.75],[.75,.25],[1,0]])=>{const gr=g.createRadialGradient(tx(x),ty(y),0,tx(x),ty(y),Math.max(1,r*LPX));for(const [s,k] of st)gr.addColorStop(s,col.replace('A',(a*k).toFixed(4)));g.fillStyle=gr;g.fillRect(tx(x)-r*LPX,ty(y)-r*LPX,2*r*LPX,2*r*LPX);};
  const at=()=>{let w=rr()*ZW,z=Z.find(q=>q[4]>0);for(const q of Z){if(q[4]<=0)continue;if((w-=q[4])<=0){z=q;break;}}const sg=z[0]===0?1:rr()<.5?-1:1,a=rr()*Math.PI*2,k=Math.sqrt(rr());return [(z[0]+Math.cos(a)*z[2]*k)*sg,z[1]+Math.sin(a)*z[3]*k];};
  for(let i=0;i<K.acne;i++){const [x,y]=at(),big=rr();
    dot(x,y,rr(.0016,.0028)*(.8+.5*big)*SZ,'rgba(255,0,0,A)',rr(.45,.75));dot(x,y,rr(.0008,.0013)*(.8+.4*big)*SZ,'rgba(0,255,0,A)',rr(.45,.8),[[0,1],[.5,.7],[1,0]]);
    if(rr()<.35)dot(x,y,rr(.00028,.0004)*SZ,'rgba(0,0,255,A)',rr(.6,.9),[[0,1],[.6,.6],[1,0]]);}
  for(let i=0;i<Math.round(K.acne*.6);i++){const [x,y]=at();dot(x,y,rr(.0012,.002)*SZ,'rgba(255,0,0,A)',rr(.18,.3));}   /* 治りかけのあと（平らで、うすく赤い） */
  g.globalCompositeOperation='source-over';return c;}

/* ===== 焼くときのシェーダー ===== */
const BAKE_VS=`
attribute vec3 aLip,aEye;attribute vec4 aReg;uniform vec2 uOff;
varying vec3 vP,vN,vLip,vEye;varying vec4 vReg;
void main(){vP=position;vN=normal;vLip=aLip;vEye=aEye;vReg=aReg;gl_Position=vec4((uv+uOff)*2.-1.,0.,1.);}`;
const BAKE_FS=`
precision highp float;
varying vec3 vP,vN,vLip,vEye;varying vec4 vReg;
uniform int uMode;uniform vec3 uBase,uLipC,uNoC,uNoR,uFold;uniform float uD,uUnder,uBeard,uRosy,uNost,uYK,uDAX,uMY,uMK,uLipA,uPore,uNaso;uniform vec4 uMole[4];uniform sampler2D tLines,tTrb;uniform vec3 uTone;uniform float uRed,uDull,uKuma,uShine,uKuro;uniform vec2 uEyeD;
/* 色の決まり。uTone＝えらんだ肌の色 ÷ その人のもとの地の色（えらんでいなければ 1。式は今までと同じ） */
vec3 RED,ROSE,YEL,BROWN,DARK,BLUE,PURPLE;
void tones(){RED=vec3(196.,112.,104.)/255.*uTone;ROSE=vec3(220.,146.,134.)/255.*uTone;YEL=vec3(232.,204.,170.)/255.*uTone;BROWN=vec3(150.,112.,92.)/255.*uTone;DARK=vec3(66.,42.,34.)/255.*uTone;BLUE=vec3(132.,138.,150.)/255.*uTone;PURPLE=vec3(150.,122.,130.)/255.*uTone;}
float G(float r){return r<.3?mix(1.,.72,r/.3):r<.6?mix(.72,.27,(r-.3)/.3):r<.85?mix(.27,.05,(r-.6)/.25):r<1.?mix(.05,0.,(r-.85)/.15):0.;}
float bl(vec2 q,float x,float y,float rx,float ry){return G(length((q-vec2(x,y))/vec2(rx,ry)));}
void B(inout vec3 c,vec2 q,float x,float y,float rx,float ry,vec3 col,float a){c=mix(c,col,a*bl(q,x,y,rx,ry));}
void B2(inout vec3 c,vec2 q,float x,float y,float rx,float ry,vec3 col,float a){B(c,q,x,y,rx,ry,col,a);B(c,q,-x,y,rx,ry,col,a);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash3(vec3 p){p=fract(p*vec3(443.897,441.423,437.195));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){tones();
  vec2 q=vec2(vP.x,vP.y<0.?vP.y/uYK:vP.y);                 /* 今の顔の絵と同じものさし（顔の下半分は、縮める前の高さ） */
  float wF=smoothstep(-.004,.02,vP.z);                     /* 顔の正面だけにのせる絵の、かかり具合 */
  float ex=${EX.toFixed(4)}+uEyeD.x,ey=uEyeD.y,D=uD,MY=uMY,MK=uMK;
  float lipIn=smoothstep(.7,1.2,vLip.y),lipT=vLip.x,seam=smoothstep(1.82,1.99,vLip.y);
  float ed=vEye.y,eu=vEye.z,et=vEye.x,up=smoothstep(.15,.7,eu),lo=smoothstep(-.15,-.7,eu);
  float crT=clamp((et-.09)/.97,0.,1.),crD=(uFold.x+.0002+uFold.y*pow(max(sin(3.14159265*clamp(crT*.95+.03,0.,1.)),0.),.8))*1000.,crease=up*uFold.z*smoothstep(.03,.16,et)*smoothstep(.99,.84,et)*exp(-pow((ed-crD)/.6,2.));
  float nost=G(length((vP-uNoC*vec3(sign(vP.x),1.,1.))/(uNoR*1.5)));
  vec4 ln=vec4(.5,0.,0.,1.),tb=vec4(0.);{vec2 lu=vec2((q.x-(${LTX0}))/${LTW},(q.y-(${LTY0}))/${LTH});if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.){ln=mix(ln,texture2D(tLines,lu),wF);tb=texture2D(tTrb,lu)*wF;}}
  if(uMode==0){
    vec3 c=uBase,f=uBase;
    /* 顔の正面：額の明るさ、こめかみ・あごの横のかげ、ほお・鼻・あごの赤み、目のくぼみ、まぶた、目の下、ひげの青み */
    B(f,q,0.,.05,.06,.035,YEL,.16);B2(f,q,.062,.03,.03,.06,BROWN,.2*D);B2(f,q,.06,-.07,.03,.05,BROWN,.16*D);
    B2(f,q,.046,-.03,.036,.03,RED,.3*D);B(f,q,0.,-.034,.018,.018,RED,.22*D);B2(f,q,.016+uDAX,-.041,.011,.01,RED,.26*D);B(f,q,0.,-.1,.03,.018,RED,.12*D);B(f,q,0.,.02,.02,.016,RED,.08*D);
    B2(f,q,ex,.005+ey,.03,.02,BROWN,.34*D);B2(f,q,ex-.011,.001+ey,.012,.014,DARK,.2*D);B2(f,q,ex,.007+ey,.016,.007,ROSE,.2);
    B2(f,q,.031+uEyeD.x,-.012+ey,.021,.0085,PURPLE,.3*D*uUnder);B2(f,q,.03+uEyeD.x,-.0165+ey,.02,.0045,BROWN,.2*D*uUnder);
    B(f,q,0.,-.0565,.036,.011,BLUE,.3*uBeard);B(f,q,0.,-.098,.04,.03,BLUE,.3*uBeard);B2(f,q,.04,-.086,.034,.034,BLUE,.24*uBeard);B2(f,q,.054,-.06,.02,.04,BLUE,.14*uBeard);
    if(uRosy>0.)B2(f,q,.044,-.034,.03,.022,ROSE,.2*uRosy);
    for(int i=0;i<4;i++){vec4 m=uMole[i];if(m.w>0.)f=mix(f,DARK,m.w*G(length((q-m.xy)/vec2(m.z*1.04,m.z*.96))));}
    f=mix(f,BROWN,ln.b);f=mix(f,mix(BROWN,DARK,.35),min(1.,ln.g));
    /* 肌の悩み（えらんだときだけ。0 なら何もしない）：赤み、くま、ニキビ（赤い所・白い先） */
    if(uRed>0.){float cap=.72+.28*smoothstep(.3,.8,vnoise(vP*240.));B2(f,q,.043,-.03,.03,.024,RED,.42*uRed*cap);B2(f,q,.017+uDAX,-.041,.012,.011,RED,.4*uRed);B(f,q,0.,-.034,.014,.013,RED,.3*uRed);B(f,q,0.,-.098,.022,.016,RED,.22*uRed);B(f,q,0.,.003,.012,.01,RED,.18*uRed);}
    if(uKuma>0.){B2(f,q,.031+uEyeD.x,-.0125+ey,.022,.0095,PURPLE,.5*uKuma);B2(f,q,.03+uEyeD.x,-.0165+ey,.02,.0055,BROWN,.36*uKuma);B2(f,q,.0215+uEyeD.x,-.0115+ey,.008,.007,DARK,.16*uKuma);}
    /* 鼻の黒ずみ（計画の6の3-B）：鼻すじ・鼻先・小鼻のまわりの毛穴に、小さな黒い点。0.42mm のます目ごとに、出るかどうかと場所を決める */
    if(uKuro>0.){vec2 aq=vec2(abs(q.x),q.y);float w=min(1.,G(length((q-vec2(0.,-.031))/vec2(.0095,.02)))+G(length((aq-vec2(.0165+uDAX,-.041))/vec2(.0085,.0075))));
      vec2 cq=q*2400.,ci=floor(cq),co=vec2(hash(ci+1.3),hash(ci+5.1))*.5+.25;float pk=step(1.-.85*w*uKuro,hash(ci+3.7))*(1.-smoothstep(.1,.26,length(fract(cq)-co)))*(.6+.4*hash(ci+8.2));
      f=mix(f,DARK*.7,min(1.,pk*(.6+.4*uKuro)));f=mix(f,BROWN,.1*uKuro*w);}
    /* てかり（計画の6の3-B）：皮脂のつやを、色にも少し焼く（Tゾーン・鼻すじ・小鼻・ほおの高い所・あご先）。顔ぜんぶが見える遠さでは、つや（高さの絵の G）だけだと見えないため */
    if(uShine>0.){vec3 tz=vec3(0.),O=vec3(1.);B(tz,q,0.,.048,.05,.03,O,1.);B(tz,q,0.,-.016,.0085,.04,O,1.);B2(tz,q,.016+uDAX,-.04,.008,.008,O,.9);B2(tz,q,.04,-.018,.018,.014,O,.55);B(tz,q,0.,-.1,.018,.012,O,.7);
      float s=uShine*min(1.,tz.r)*(.75+.5*vnoise(vP*300.));f=mix(f,min(vec3(1.),f*1.16+.07),.6*s);}
    if(tb.r>0.)f=mix(f,mix(RED,vec3(.62,.2,.2)*uTone,.35),min(1.,tb.r));if(tb.b>0.)f=mix(f,vec3(.93,.88,.76)*mix(vec3(1.),uTone,.5),min(1.,tb.b));
    c=mix(c,f,wF);
    /* 頭ぜんぶ：色むら（赤・黄・茶の、ぼんやりした斑）。耳は赤く、首はほんの少し黄色く */
    {float n1=vnoise(vP*210.),n2=vnoise(vP*210.+17.3),n3=vnoise(vP*95.+5.1);c=mix(c,RED,D*.11*smoothstep(.55,.9,n1));c=mix(c,YEL,D*.09*smoothstep(.6,.92,n2));c=mix(c,BROWN,D*.08*smoothstep(.58,.9,n3));}
    c=mix(c,RED,vReg.x*(.1+.16*D));c=mix(c,YEL,vReg.y*.05);
    /* くすみ：少し灰色がかって、黄みと茶のむらがふえる */
    if(uDull>0.){float L=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(L)*vec3(1.04,.99,.88),.32*uDull);c*=1.-.07*uDull;c=mix(c,BROWN,uDull*.12*smoothstep(.45,.85,vnoise(vP*150.+2.3)));}
    /* 鼻の穴 */
    c=mix(c,DARK,.8*uNost*nost);
    /* くちびる：赤い所（網の輪でぴったり）、下くちびるのまんなかの明るさ、たての細い筋、合わせ目の線 */
    {vec3 lc=mix(uLipC,uLipC*vec3(.86,.78,.8),smoothstep(1.35,1.95,vLip.y));c=mix(c,lc,min(.82,uLipA*1.3)*lipIn);
      c=mix(c,ROSE,.2*lipIn*smoothstep(-.2,-.8,vLip.z)*exp(-pow(lipT/.55,2.))*exp(-pow((vLip.y-1.45)/.3,2.)));
      float tt=lipT*15.+.55*sin(lipT*17.)+.3*sin(vLip.y*5.+lipT*4.),sid=floor(tt),sl=1.-smoothstep(.0,max(.3,1.3*fwidth(tt)),abs(fract(tt)-.5));c=mix(c,DARK,lipIn*sl*.13*smoothstep(.3,.9,hash(vec2(sid,3.7)))*smoothstep(1.98,1.75,vLip.y));
      c=mix(c,DARK,.62*seam*smoothstep(1.02,.9,abs(lipT)));}
    /* まぶた：まつげのきわの線、その下のうすいかげ、二重（上まぶたのたるみ）の線 */
    if(ed<20.){c=mix(c,DARK,.2*exp(-pow((ed-1.)/1.6,2.))*lo*smoothstep(.03,.12,et)*smoothstep(1.,.9,et));c=mix(c,vec3(44.,24.,18.)/255.,.9*(1.-smoothstep(.2,.55,ed))*smoothstep(-.02,.03,et)*smoothstep(1.02,.97,et));c=mix(c,BROWN,.24*crease);}
    /* 1点ずつの細かな色むら */
    {float n=(hash(gl_FragCoord.xy*1.3)-.5)*3.;c+=vec3(n,n*.82,n*.7)/255.;}
    gl_FragColor=vec4(clamp(c,0.,1.),1.);
  }else{
    /* 高さ（R）：0.5 がもとの面。しわの線、まぶたのふち、二重の線、まぶたのちりめんじわ、くちびるの筋、目立つ毛穴 */
    float h=ln.r;
    if(ed<20.){h-=.4*(1.-smoothstep(.0,.5,ed))*smoothstep(-.02,.03,et)*smoothstep(1.02,.97,et);h+=.06*up*exp(-pow((ed-1.3)/.7,2.));h-=.11*crease;
      float kk=et*24.+2.*sin(et*29.),ki=floor(kk);h-=up*(.03+.05*hash(vec2(ki,9.1)))*(1.-smoothstep(0.,max(.32,1.3*fwidth(kk)),abs(fract(kk)-.5)))*smoothstep(.8,1.6,ed)*smoothstep(5.5,3.5,ed)*step(.45,hash(vec2(ki,2.2)));}
    {float tt=lipT*15.+.55*sin(lipT*17.)+.3*sin(vLip.y*5.+lipT*4.),sid=floor(tt),sl=1.-smoothstep(.0,max(.34,1.3*fwidth(tt)),abs(fract(tt)-.5));h-=lipIn*sl*.13*smoothstep(.3,.9,hash(vec2(sid,3.7)))*smoothstep(1.98,1.7,vLip.y);h-=.3*seam*smoothstep(1.02,.9,abs(lipT));}
    h+=.5*tb.g;
    float pm=0.;{float w=exp(-pow(q.x/.02,2.)-pow((q.y+.035)/.02,2.))+.5*exp(-pow((abs(q.x)-.035)/.02,2.)-pow((q.y+.03)/.022,2.));
      pm=uPore*(1.-lipIn)*clamp(.24+.8*w*wF,0.,1.)*(1.-.75*exp(-ed*ed/40.))*(1.-.5*vReg.x);}
    /* つや（G）：小さいほど、つやがある。額・鼻すじ・小鼻・ほおの高い所・まぶた・下くちびる・あご先。ひげの所は、ざらつく */
    vec3 gg=vec3(150./255.);vec3 K=vec3(0.),Wh=vec3(1.);
    B(gg,q,0.,.05,.05,.03,K,.3*wF);B(gg,q,0.,-.015,.014,.04,K,.36*wF);B2(gg,q,.016+uDAX,-.041,.01,.009,K,.3*wF);B2(gg,q,.045,-.02,.02,.016,K,.16*wF);B2(gg,q,ex,.006+ey,.016,.008,K,.2*wF);B(gg,q,0.,-.1,.02,.012,K,.14*wF);
    if(uBeard>0.){B(gg,q,0.,-.0565,.036,.011,Wh,.16*wF);B2(gg,q,.04,-.086,.034,.034,Wh,.16*wF);}
    float gl=mix(gg.r,.34,lipIn*.75);gl=mix(gl,.5,vReg.x*.3);gl+=.1*uDull*(1.-lipIn);gl=mix(gl,.3,min(1.,tb.g*2.));
    /* てかり（計画の6の3-B）：額・鼻すじ・小鼻・ほおの高い所・あご先（Tゾーンが強い）。小さいほど、つやがある */
    if(uShine>0.){vec3 tz=vec3(0.);B(tz,q,0.,.048,.055,.034,Wh,1.);B(tz,q,0.,-.018,.014,.048,Wh,1.);B2(tz,q,.017+uDAX,-.04,.013,.012,Wh,.95);B2(tz,q,.042,-.02,.026,.022,Wh,.65);B(tz,q,0.,-.1,.024,.016,Wh,.8);
      float a=uShine*wF*(1.-lipIn);gl=mix(gl,.12,a*min(1.,tz.r*1.15));gl=mix(gl,.3,.35*a*(1.-min(1.,tz.r)));}
    /* ひげの生える所（B） */
    vec3 bb=vec3(0.);B(bb,q,0.,-.0555,.038,.0115,Wh,.95);B(bb,q,0.,-.1,.042,.034,Wh,.95);B2(bb,q,.04,-.088,.036,.036,Wh,.85);B2(bb,q,.056,-.06,.02,.042,Wh,.5);
    gl_FragColor=vec4(clamp(h,0.,1.),gl,bb.r*wF*(1.-smoothstep(.45,1.,vLip.y))*step(0.,uBeard-.001),pm);
  }
}`;

/* ===== 肌 ===== */
/* ===== 段階5：メイクの層（material(tex,{makeup}) のときだけ、式に入る） =====
   base（ファンデ・コンシーラー）→ color（チーク・リップなど）の順に、肌の色の上へのせる。
   のせる色には、焼いた肌の明るさ（地の色との比）を少し残す：しわ・くま・くちびるの筋が、塗っても少し見える（ファンデは 0.5 乗、色は半分）。
   ファンデは、のっている量だけ、毛穴・きめを浅く見せる（gFd）。finish（4つの値、2026-11-27〜）の r＝つや〜マット（0.5＝ふつう）・g＝パール・b＝ラメ・a＝グリッターで、
   つやの粗さと光の粒が変わる。gFin は前と同じ（つや, マット, パール）にして、目もとの層（eyemk.js）もそこへ足す。gMkL＝顔のラメ・グリッター */
const MK_PARS=`uniform sampler2D tMkB,tMkC,tMkF,tMkS;uniform vec4 uMkS,uMkCur,uMkSF;uniform vec3 uMkSC,uSkinBase;uniform float uMkOn,uMkLame;float gFd=0.;vec3 gFin=vec3(0.),gMkC=vec3(1.);vec2 gMkL=vec2(0.);vec3 gMkG=vec3(0.),gMkPL=vec3(0.),gMkPG=vec3(0.),gMkPP=vec3(0.);
        float mkH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}`;
const MK_MAP=`if(uMkOn>.5){vec4 mb=texture2D(tMkB,vSUv),mc=texture2D(tMkC,vSUv),mf=texture2D(tMkF,vSUv);
              /* いま引いている線（指をはなす前）も、同じ式でのせて見せる */
              if(uMkS.w>.5){float s=texture2D(tMkS,vSUv).r,a=s*uMkS.y,af=s*uMkS.z;
                if(uMkS.x<.5)mb=mb*(1.-a)+vec4(uMkSC*a,a);else if(uMkS.x<1.5)mc=mc*(1.-a)+vec4(uMkSC*a,a);else if(uMkS.x<2.5){mb*=1.-a;mc*=1.-a;mf=mix(mf,vec4(.5,0.,0.,0.),min(1.,a));}
                if(uMkS.x<1.5||(uMkS.x>2.5&&uMkS.x<3.5))mf=mix(mf,uMkSF,min(1.,af));}
              vec3 LW=vec3(.2126,.7152,.0722);float L0=max(dot(uSkinBase,LW),1e-3);
              if(mb.a>.003){vec3 fc=pow(clamp(mb.rgb/mb.a,0.,1.),vec3(2.2));float sk=clamp(dot(diffuseColor.rgb,LW)/L0,.3,1.5);diffuseColor.rgb=mix(diffuseColor.rgb,fc*pow(sk,.5),min(1.,mb.a)*.93);gFd=min(1.,mb.a);}
              if(mc.a>.003){vec3 cc=pow(clamp(mc.rgb/mc.a,0.,1.),vec3(2.2));float sk=clamp(dot(diffuseColor.rgb,LW)/L0,.3,1.5);diffuseColor.rgb=mix(diffuseColor.rgb,cc*pow(sk,.4),min(1.,mc.a));gMkC=cc;}
              float fs=mf.r*2.-1.;gFin=vec3(max(0.,fs),max(0.,-fs),mf.g);gMkL=mf.ba;
              diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.05+vec3(.03,.027,.02),min(1.,gMkL.x*.45+gMkL.y*.25));}`;   /* ラメ：粒のあいだも少し明るく */
const MK_ROUGH=`
          roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.82),gFin.g);   /* マット：粗く */
          roughnessFactor=mix(roughnessFactor,mix(.36,.09,gFin.r),min(1.,gFin.r*1.5));   /* つや：なめらかに（グロスでいちばん） */`;
/* 粒（パール・ラメ・グリッター）の場所と向き：光によらないので、光ごとではなく1点に1回だけ決める（2026-11-27〜、重さの直し。前は光ごとに毎回 15 回ほど乱数を計算していた）。
   メイクの層（MK_MAP）と目もとの層（eyemk の map）のあと、光の前に置く。粒にかからない点は、ここで終わり。光り方は前と同じ式 */
const MK_GRAIN=`
            if(gFin.b>.01){vec3 id=floor(vec3(abs(vP0.x),vP0.yz)*7000.);if(mkH(id)<=.5){gMkG.z=1.;gMkPP=.7*(vec3(mkH(id+3.1),mkH(id+7.7),mkH(id+1.3))-.5);if(vP0.x<0.){vec3 mx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz);gMkPP-=2.*dot(gMkPP,mx)*mx;}}}
            if(gMkL.x>.01){vec3 p=vec3(abs(vP0.x),vP0.yz)*2300.,id=floor(p),f=fract(p)-.5;if(mkH(id+1.7)<=.28+.6*gMkL.x){vec3 o=vec3(mkH(id+9.1),mkH(id+4.7),mkH(id+2.3))-.5;float m=smoothstep(.5,.16,length(f-o*.4));
              if(m>0.){gMkG.x=m;gMkPL=.9*(vec3(mkH(id+3.1),mkH(id+7.7),mkH(id+1.3))-.5);if(vP0.x<0.){vec3 mx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz);gMkPL-=2.*dot(gMkPL,mx)*mx;}}}}
            if(gMkL.y>.01){vec3 p=vec3(abs(vP0.x),vP0.yz)*950.,id=floor(p),f=fract(p)-.5;if(mkH(id+11.3)<=.2+.55*gMkL.y){vec3 o=vec3(mkH(id+5.1),mkH(id+2.9),mkH(id+8.3))-.5;float m=smoothstep(.42,.2,length(f-o*.4));
              if(m>0.){gMkG.y=m;gMkPG=1.3*(vec3(mkH(id+4.4),mkH(id+8.2),mkH(id+6.6))-.5);if(vP0.x<0.){vec3 mx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz);gMkPG-=2.*dot(gMkPG,mx)*mx;}}}}`;   /* 粒の並びは左右で鏡うつし（x の絶対値で決める。2026-11-30、左右でキラキラの度合いがちがった） */
const MK_SHIMMER=`
          /* パール：やわらかい広いつやと、0.15mm ほどの細かい光の粒 */
          if(gFin.b>.01){PhysicalMaterial m3=material;m3.roughness=.34;vec3 s3=BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,m3);float sp=0.;
            if(gMkG.z>0.){vec3 Hh=normalize(directLight.direction+geometryViewDir),mxP=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),HmP=Hh-2.*dot(Hh,mxP)*mxP;vec3 fn=normalize(geometryNormal+gMkPP);sp=max(pow(max(0.,dot(fn,Hh)),30.),pow(max(0.,dot(fn,HmP)),30.));}   /* パールの粒も左右でそろえる（2026-11-30） */
            reflectedLight.directSpecular+=irradiance*gFin.b*(s3*1.3*vec3(1.,.97,.92)+sp*.07*mix(vec3(1.,.95,.88),gMkC,.3));}
          /* 顔のラメ（0.43mm の粒）・グリッター（1mm の粒）：目もとの式（eyemk.js の spark）を、頭のもとの形の3Dのますで。粒は面とますの交わりなので、大きさがまちまちになる */
          if(gMkG.x>0.||gMkG.y>0.){vec3 Hh=normalize(directLight.direction+geometryViewDir),mxK=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),HmK=Hh-2.*dot(Hh,mxK)*mxK;   /* 左右で粒の光り方をそろえる（2026-11-30、目もとの spark と同じ） */
            if(gMkG.x>0.){vec3 fn=normalize(geometryNormal+gMkPL);float sp=max(pow(max(0.,dot(fn,Hh)),30.),pow(max(0.,dot(fn,HmK)),30.))*gMkG.x;
              reflectedLight.directSpecular+=directLight.color*mix(vec3(1.,.95,.86),clamp(gMkC*1.5,0.,1.),.4)*sp*gMkL.x*1.05*uMkLame;}
            if(gMkG.y>0.){vec3 fn=normalize(geometryNormal+gMkPG);float sp=max(pow(max(0.,dot(fn,Hh)),14.),pow(max(0.,dot(fn,HmK)),14.))*gMkG.y;
              reflectedLight.directSpecular+=directLight.color*mix(vec3(1.,.96,.88),clamp(gMkC*1.6,0.,1.),.55)*sp*gMkL.y*1.3*uMkLame;}}`;
/* 筆の輪（マウスで見ているときだけ。頭の上の場所と半径） */
const MK_CUR=`if(uMkCur.w>0.){float dc=length(vP0-uMkCur.xyz),fw=max(fwidth(dc)*1.4,1e-6);outgoingLight=mix(outgoingLight,vec3(1.),.75*(1.-smoothstep(0.,fw,abs(dc-uMkCur.w))));}
`;

/* ===== 目の形（顔ぜんぶのメイクの計画の1、2026-11-25〜。material(tex,{eye:face}) のときだけ、式に入る） =====
   二重の線・折れこみのかげ・涙袋の明るさとかげ・面の向き（eyeH）は、今の顔（eye/face.js の eyeSkinGL）と同じ式。
   ちがう所：①帯（きわ〜二重の線）をのばして読む肌の絵は、展開図の上で読む（正面の y にそって動いたとき、展開図の場所がどう動くかを、画面の上の微分から出す gDuvDy）
   ②焼いた肌に描いてある「たるみの線（uFold）」を、二重を形で作っているあいだ引き算する（unCr。色は焼いた式の逆、高さは面の向きで打ち消す） */
const EYE_PARS=`uniform vec3 uFoldL;varying vec3 vEyeA;float gKc=0.,gCw=0.,gYp=0.,gDedDy=0.;vec2 gDuvDy=vec2(0.),gDUx=vec2(0.),gDUy=vec2(0.);
        float crW(float et,float ed){float crT=clamp((et-.09)/.97,0.,1.),crD=(uFoldL.x+.0002+uFoldL.y*pow(max(sin(3.14159265*clamp(crT*.95+.03,0.,1.)),0.),.8))*1000.;return uFoldL.z*smoothstep(.03,.16,et)*smoothstep(.99,.84,et)*exp(-pow((ed-crD)/.6,2.));}
        vec3 skShift(float dy){return pow(textureGrad(tSkinC,vSUv+gDuvDy*dy,gDUx,gDUy).rgb,vec3(2.2));}
        vec3 unCr(vec3 col,float ax,float yy,float kc){if(vEyeA.z<.5)return col;float m=.24*crW(vEyeA.x,vEyeA.y+(yy-gYp)*gDedDy);if(m<.002)return col;vec3 sc=(l2s(col)-m*vec3(150.,112.,92.)/255.)/(1.-m);return mix(col,s2l(clamp(sc,0.,1.)),kc);}`;
const EYE_PRE=YK=>`{vXY=vP0.xy;vec2 dXx=dFdx(vXY),dXy=dFdy(vXY);gDUx=dFdx(vSUv);gDUy=dFdy(vSUv);float dj=dXx.x*dXy.y-dXx.y*dXy.x,eA=dFdx(vEyeA.y),eB=dFdy(vEyeA.y);if(abs(dj)>1e-16){gDuvDy=(dXx.x*gDUy-dXy.x*gDUx)/dj;gDedDy=(dXx.x*eB-dXy.x*eA)/dj;}
            gYp=vXY.y<0.?vXY.y/${YK}:vXY.y;gKc=uFm.z*max(smoothstep(.55,1.,uEye),uFm.w);gCw=vEyeA.z>.5&&vEyeA.y<20.?crW(vEyeA.x,vEyeA.y):0.;}`;
/* 焼いた「たるみの線」の高さ（-.11）を、面の向きで打ち消す */
const EYE_UNBUMP=`{vec2 dC=uBump*.11*gKc*vec2(dFdx(gCw),dFdy(gCw));vec3 sp=-vViewPosition,sX=dFdx(sp),sY=dFdy(sp),R1=cross(sY,normal),R2=cross(normal,sX);float fd=dot(sX,R1)*faceDirection;normal=normalize(abs(fd)*normal-sign(fd)*(dC.x*R1+dC.y*R2));}`;

/* ===== 肌が沈む・弾む（顔ぜんぶのメイク、試作2。material(tex,{press:true}) のときだけ、式に入る） =====
   uPrC＝ふれている所（頭の座標）と広がりの半径、uPrD＝横へ引っぱる分（xyz）と、沈む深さ（w、マイナスで ふくらむ）。aSoft＝その点のやわらかさ（目のまわりは 0）
   面の向きも、沈んだ形に合わせてかたむける（光のかげで、へこみが見える）。かげの地図・選ぶ所（pick）は、もとの形のまま */
const PRESS_PARS='attribute float aSoft;uniform vec4 uPrC,uPrD;varying float vPr;';
/* 押された所は血の気がひいて少し白く、はなしてふくらむ所は、ほんのり赤く */
const PRESS_MAP='{float bl=clamp(vPr,-1.,1.);if(bl>0.)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.07,1.03,1.01)+.008,bl*.7);else if(bl<0.)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.03,.92,.9),-bl*.8);}';
const PRESS_N=`
  vec3 prOff=vec3(0.);vPr=0.;if(uPrC.w>0.&&aSoft>0.){vec3 dp=position-uPrC.xyz;float R2=uPrC.w*uPrC.w,r2=dot(dp,dp)/R2;if(r2<9.){float f=exp(-r2)*aSoft;vec3 n0=objectNormal;
    prOff=-n0*uPrD.w*f+uPrD.xyz*f;vPr=f*uPrD.w/.0016;vec3 gr=f*(-2.*dp/R2);gr-=n0*dot(gr,n0);objectNormal=normalize(n0+uPrD.w*gr);}}`;
/* ===== 眉の道具（顔ぜんぶのメイク 計画の3、2026-11-26〜。material(tex,{salon:true}) のときだけ、式に入る） =====
   眉毛サロンの肌の式から写したもの：毛抜きで引っぱる・ストリップで持ち上がる・まぶたのぴくつき（skinDisp。今の顔 eye/face.js の DISP と同じ式。目の場所は uTwC）、
   毛の根元のかげ（tShade）・剥がしたあとの赤み（tRed と、抜いた所の点 uSpot）・ワックス（tWax）。絵は、今の顔の正面の場所（aXY＝その人のもとの形の x・y）で読む
   （毛も、同じ場所に結んであるので、つまみで形を動かしても、かげと毛はずれない） */
const SALON_VP=`attribute vec2 aXY;varying vec2 vXYs;uniform vec3 uPullC,uPullV;uniform vec4 uPeelSeg;uniform vec3 uPeelV;uniform float uPeelR;uniform vec4 uTw;uniform vec2 uTwC;
vec3 skinDisp(vec3 p){vec3 d=vec3(0.);
  vec2 q=p.xy-uPullC.xy;d+=uPullV*exp(-dot(q,q)/(uPullC.z*uPullC.z));
  {vec2 a=uPeelSeg.xy,b=uPeelSeg.zw,ab=b-a;float t=clamp(dot(p.xy-a,ab)/max(dot(ab,ab),1e-9),0.,1.);vec2 c=p.xy-(a+ab*t);d+=uPeelV*exp(-dot(c,c)/(uPeelR*uPeelR));}
  float sx=p.x<0.?uTw.x:uTw.y;vec2 e=vec2(abs(p.x)-uTwC.x,p.y-uTwC.y);
  float g=exp(-(e.x*e.x)/(.019*.019)-(e.y*e.y)/(.011*.011));d.y+=-clamp(e.y/.004,-1.,1.)*.0007*g*sx;
  float gc=exp(-(e.x*e.x)/(.022*.022)-pow((p.y+.022)/.014,2.));d.y+=.0009*gc*sx;
  float gb=exp(-pow((abs(p.x)-.02)/.016,2.)-pow((p.y-.02)/.011,2.));d.y-=.0008*gb*(sx*.6+uTw.z);d.x-=sign(p.x)*.0006*gb*uTw.z;
  return d;}`;
const SALON_FP='varying vec2 vXYs;uniform sampler2D tShade,tWax,tRed;uniform vec4 uSpot[6];uniform vec4 uBrowB;float gWax=0.;';
/* 今の顔の「顔ぜんぶ」の絵（face.BX0・BY0・BWM・BHM）の場所。毛のかげ・ワックス・赤みは、ここに描いてある */
const SALON_MAP=`{vec2 bu=vec2((vXYs.x-uBrowB.x)/uBrowB.z,(vXYs.y-uBrowB.y)/uBrowB.w);float gIn=step(0.,bu.x)*step(bu.x,1.)*step(0.,bu.y)*step(bu.y,1.)*smoothstep(-.03,-.01,vP0.z);   /* うしろ頭は同じ x・y でも読まない（ターバンを外すと、眉のかげがうしろ頭に写っていた） */
            float sh_=texture2D(tShade,bu).r*gIn;diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.46),sh_);
            float rd=texture2D(tRed,bu).r*gIn;for(int i=0;i<6;i++){vec2 q=vXYs-uSpot[i].xy;rd+=uSpot[i].w*exp(-dot(q,q)/(uSpot[i].z*uSpot[i].z));}rd=min(rd,1.);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.6,.58)+vec3(.05,0.,0.),rd*.75);
            float w=texture2D(tWax,bu).r*gIn;gWax=smoothstep(.22,.42,w);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.95,.66,.3)*mix(1.,.62,smoothstep(.3,1.,w)),gWax*.92);}`;
export function createSkin(THREE,renderer,T,{size=2048}={}){
  const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()),lut=sssLut(THREE),det=kimeTex(THREE,aniso),por=poreTex(THREE,aniso);
  /* 見るときの数字（確認用ページから動かせる）。uSSS＝下で散る光、uDual＝つやを2つ、uPoreK＝毛穴ときめの深さ、uTrans＝透ける光、uSssK＝丸みを何倍に見るか（大きいほど、光がよく回りこむ） */
  const U={uTint:{value:new THREE.Vector3(1,1,1)}/* 肌の色を色の輪で動かしているあいだだけの見本（焼いた色への掛け算。焼き直したら 1 にもどす） */,tSkinC:{value:null},tSkinR:{value:null},tDet:{value:det.t},tPore:{value:por.t},uPoreA:{value:.00009},uSkinSize:{value:size},tLut:{value:lut},uSSS:{value:1},uDual:{value:1},uPoreK:{value:1},uTrans:{value:1},uSssK:{value:2.2},uBump:{value:.0011},uDetail:{value:.000036},uStubble:{value:0},uEye:{value:0},uShRange:{value:1.1},uRough:{value:1},uAO:{value:1},uFuzz:{value:1},uDbg:{value:0},uSkinBase:{value:new THREE.Vector3(.7,.5,.4)},uFoldL:{value:new THREE.Vector3()},uPrC:{value:new THREE.Vector4()},uPrD:{value:new THREE.Vector4()},
    uPullC:{value:new THREE.Vector3(0,0,.006)},uPullV:{value:new THREE.Vector3()},uPeelSeg:{value:new THREE.Vector4()},uPeelV:{value:new THREE.Vector3()},uPeelR:{value:.004},uTw:{value:new THREE.Vector4()},uTwC:{value:new THREE.Vector2(.032,.005)},uSpot:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,0,.001,0))},tShade:{value:null},tWax:{value:null},tRed:{value:null},uBrowB:{value:new THREE.Vector4(-.08,-.125,.16,.215)}};   /* uPull〜tRed・uBrowB：眉の道具（salon）。facemake が、お客さまの今の顔の値をつなぐ */   /* uDbg：点検用（1＝光が通ってきた厚み、2＝かげ、3＝丸み、4＝つやの粗さ、5＝まわりからの光のさえぎり） */
  const bakeMat=new THREE.ShaderMaterial({vertexShader:BAKE_VS,fragmentShader:BAKE_FS,side:THREE.DoubleSide,depthTest:false,depthWrite:false,
    uniforms:{uMode:{value:0},uOff:{value:new THREE.Vector2()},uBase:{value:new THREE.Vector3()},uLipC:{value:new THREE.Vector3()},uNoC:{value:new THREE.Vector3(.008,-.045,.1)},uNoR:{value:new THREE.Vector3(.004,.003,.005)},uFold:{value:new THREE.Vector3()},
      uD:{value:0},uUnder:{value:0},uBeard:{value:0},uRosy:{value:0},uNost:{value:1},uYK:{value:.92},uDAX:{value:0},uMY:{value:-.0695},uMK:{value:1},uLipA:{value:.6},uPore:{value:1},uNaso:{value:0},uMole:{value:[0,1,2,3].map(()=>new THREE.Vector4())},tLines:{value:null},tTrb:{value:null},uTone:{value:new THREE.Vector3(1,1,1)},uRed:{value:0},uDull:{value:0},uKuma:{value:0},uShine:{value:0},uKuro:{value:0},uEyeD:{value:new THREE.Vector2()}}});
  const noTrb=new THREE.DataTexture(new Uint8Array(4),1,1);noTrb.needsUpdate=true;
  const bakeScene=new THREE.Scene(),bakeCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),bakeMesh=new THREE.Mesh(new THREE.BufferGeometry(),bakeMat);bakeMesh.frustumCulled=false;bakeScene.add(bakeMesh);
  const mkRT=()=>{const rt=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,type:THREE.UnsignedByteType,format:THREE.RGBAFormat,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});rt.texture.anisotropy=aniso;rt.texture.colorSpace=THREE.NoColorSpace;return rt;};

  /* 焼く：geometry（position・normal・uv・aLip・aEye・aReg・index を持つ。position はその人のもとの形）→ {color, relief}（絵）。meta＝data/<人>.json（鼻の穴の場所を読む）。前に焼いた絵を tex に渡すと、同じ描画先に描きなおす */
  function bake(who,geometry,meta,tex,over){const K=skinOf(who,over),u=bakeMat.uniforms,c3=(v,a)=>v.set(a[0]/255,a[1]/255,a[2]/255);
    c3(u.uBase.value,K.base);c3(u.uLipC.value,K.lip);u.uD.value=K.d;u.uUnder.value=K.under;u.uBeard.value=K.beard;u.uRosy.value=K.rosy;u.uNost.value=K.nostril;u.uYK.value=K.yk;u.uDAX.value=K.dax;u.uMY.value=K.my;u.uMK.value=K.mw/.0245;u.uLipA.value=K.lipA;u.uPore.value=K.pore;u.uNaso.value=K.naso;u.uFold.value.set(K.fold[0],K.fold[1],K.fold[2]);
    u.uTone.value.set(...K.tone);u.uRed.value=K.red||0;u.uDull.value=K.dull||0;u.uKuma.value=K.kuma||0;u.uShine.value=K.shine||0;u.uKuro.value=K.kuro||0;{const e=K.eyeD||[0,0];u.uEyeD.value.set(e[0],e[1]);}
    const tc=K.acne?new THREE.CanvasTexture(troubleCanvas(K)):null;if(tc){tc.colorSpace=THREE.NoColorSpace;tc.generateMipmaps=false;tc.minFilter=tc.magFilter=THREE.LinearFilter;}u.tTrb.value=tc||noTrb;
    u.uMole.value.forEach((v,i)=>{const m=K.mole[i];if(m)v.set(m[0],m[1],m[2],m[3]);else v.set(0,0,1,0);});
    {const h=meta&&meta.skin&&meta.skin.nostril;if(h){u.uNoC.value.fromArray(h.c);u.uNoR.value.fromArray(h.r);}}
    const lc=new THREE.CanvasTexture(linesCanvas(K));lc.colorSpace=THREE.NoColorSpace;lc.generateMipmaps=false;lc.minFilter=lc.magFilter=THREE.LinearFilter;u.tLines.value=lc;
    const out=tex||{color:mkRT(),relief:mkRT(),who};out.who=who;bakeMesh.geometry=geometry;
    const old={rt:renderer.getRenderTarget(),ac:renderer.autoClear,cc:renderer.getClearColor(new THREE.Color()),ca:renderer.getClearAlpha(),tm:renderer.toneMapping};renderer.autoClear=false;renderer.toneMapping=THREE.NoToneMapping;
    for(const [mode,rt,clear] of [[0,out.color,new THREE.Color(K.base[0]/255,K.base[1]/255,K.base[2]/255)],[1,out.relief,new THREE.Color(.5,150/255,0)]]){u.uMode.value=mode;renderer.setRenderTarget(rt);renderer.setClearColor(clear,mode?.2*K.pore:1);renderer.clear();
      /* 島のふちの外へ、数点ぶんにじませる（縮めた絵・ななめから見たとき、ふちに地の色がまざらないように）。そのあと、本当の場所に描く */
      for(const r of [5,2.5,1])for(let k=0;k<8;k++){const a=k*Math.PI/4;u.uOff.value.set(Math.cos(a)*r/size,Math.sin(a)*r/size);renderer.render(bakeScene,bakeCam);}
      u.uOff.value.set(0,0);renderer.render(bakeScene,bakeCam);}
    renderer.setRenderTarget(old.rt);renderer.autoClear=old.ac;renderer.setClearColor(old.cc,old.ca);renderer.toneMapping=old.tm;lc.dispose();u.tLines.value=null;if(tc)tc.dispose();u.tTrb.value=null;
    out.K=K;return out;}

  /* 肌の材質。geometry には position・normal・uv のほか aCurv・aReg（と、目を開けるなら aOpen・aOpenN）を付ける */
  function material(tex,{open=false,makeup=null,eye=null,press=false,salon=false,eyemk=null}={}){const mk=!!makeup,EM=mk&&eyemk?eyemk.gl:null,E=eye&&open?eye.eyeSkinGL(dy=>`skShift(${dy})`):null;   /* eye＝eye/face.js の createFace の返り（目の形。目を開けるときだけ） */   /* makeup＝makeup.js の createMakeup の返り（段階5）。渡さなければ、段階4の肌のまま（式も同じ） */   /* eyemk＝eyemk.js の createEyeMakeup の返り（計画の4、目もとの塗る道具）。makeup といっしょのときだけ。渡さなければ、今までと同じ式 */const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:.8});
    m.shadowSide=THREE.FrontSide;   /* かげの地図には、光のほうを向いた面を描く（ふつうは裏の面）。光から見ていちばん手前の面までの奥行きが入るので、その差から「光が通ってきた厚み」が分かる（透ける光） */
    const C=THREE.ShaderChunk;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,mk?makeup.U:{},E?E.uniforms:{},EM?eyemk.U:{});
      sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
        attribute float aCurv,aAO;attribute vec4 aReg;varying vec2 vSUv;varying vec3 vP0,vN0;varying float vCurv,vEar,vAO;${open?'attribute vec3 aOpen,aOpenN;uniform float uEye;':''}${E?'attribute vec3 aEyeS,aEye;varying vec3 vEyeS,vEyeA;':''}${press?PRESS_PARS:''}${salon?SALON_VP:''}${EM?(salon?EM.vpars:EM.vparsA):''}`)
        .replace('#include <beginnormal_vertex>',(open?'vec3 objectNormal=uEye>0.?normalize(mix(normal,aOpenN,uEye)):vec3(normal);':'#include <beginnormal_vertex>')+(press?PRESS_N:''))
        .replace('#include <shadowmap_vertex>',press?'#ifdef USE_SHADOWMAP\nworldPosition.xyz-=(modelMatrix*vec4(prOff,0.)).xyz;\n#endif\n   /* かげの地図は、もとの形で描いてある。沈んだ所が、自分のかげに入らないように */\n#include <shadowmap_vertex>':'#include <shadowmap_vertex>')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          ${open?'if(uEye>0.)transformed+=aOpen*uEye+vec3(0.,0.,dot(aOpen,aOpen)*45.*uEye*(1.-uEye));':''}${press?'transformed+=prOff;':''}${salon?'transformed+=skinDisp(vec3(aXY,0.));vXYs=aXY;':''}${EM?EM.vmain:''}vSUv=uv;vP0=position;vN0=normal;vCurv=aCurv;vEar=aReg.x;vAO=aAO;${E?'vEyeS=aEyeS;vEyeA=aEye;':''}`);
      let fs=sh.fragmentShader.replace('#include <common>',`#include <common>
        varying vec2 vSUv;varying vec3 vP0,vN0;varying float vCurv,vEar,vAO;uniform float uAO,uFuzz;
        uniform sampler2D tSkinC,tSkinR,tDet,tPore,tLut;uniform vec3 uTint;uniform float uPoreA,uSkinSize,uSSS,uDual,uPoreK,uTrans,uSssK,uBump,uDetail,uStubble,uShRange,uRough,uDbg;float dThick=1.,dSh=1.;
        vec3 gNs;vec4 gRel;float gCurv=0.,gSh=1.,gThick=1.,gCav=1.;vec3 gLightRaw=vec3(0.);
        float skHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}${press?'varying float vPr;':''}${salon?SALON_FP:''}${mk?MK_PARS:''}${EM?EM.fpars:''}${E?E.pars+EYE_PARS:''}
        /* 毛穴ときめ：3つの向きから貼って、面の向きでまぜる。返すのは「高さの傾き（頭の座標で）」と、高さ */
        void skDetail(vec3 p,vec3 n,out vec3 g,out vec3 gp,out vec2 hh){vec3 w=pow(abs(n),vec3(6.));w/=(w.x+w.y+w.z);g=vec3(0.);gp=vec3(0.);hh=vec2(0.);const float K1=125.,K2=83.33;
          if(w.z>.02){vec4 a=texture2D(tDet,p.xy*K1),b=texture2D(tPore,p.xy*K2+.37);vec2 d=(a.xy*2.-1.)*K1,e=(b.xy*2.-1.)*K2;g+=w.z*vec3(d,0.);gp+=w.z*vec3(e,0.);hh+=w.z*vec2(a.z,b.z);}
          if(w.x>.02){vec4 a=texture2D(tDet,p.zy*K1+.21),b=texture2D(tPore,p.zy*K2+.61);vec2 d=(a.xy*2.-1.)*K1,e=(b.xy*2.-1.)*K2;g+=w.x*vec3(0.,d.y,d.x);gp+=w.x*vec3(0.,e.y,e.x);hh+=w.x*vec2(a.z,b.z);}
          if(w.y>.02){vec4 a=texture2D(tDet,p.xz*K1+.53),b=texture2D(tPore,p.xz*K2+.17);vec2 d=(a.xy*2.-1.)*K1,e=(b.xy*2.-1.)*K2;g+=w.y*vec3(d.x,0.,d.y);gp+=w.y*vec3(e.x,0.,e.y);hh+=w.y*vec2(a.z,b.z);}}`)
        .replace('#include <map_fragment>',`#include <map_fragment>
          {vec3 sc=texture2D(tSkinC,vSUv).rgb;diffuseColor.rgb=pow(sc,vec3(2.2))*uTint;gRel=texture2D(tSkinR,vSUv);
            /* ひげのそりあと：0.4mm のますに1つ、皮ふの下の毛の点 */
            if(uStubble>0.&&gRel.b>.01){vec3 an=abs(vN0);vec2 pp=(an.z>.55?vP0.xy:an.x>an.y?vP0.zy:vP0.xz)*2400.;vec2 id=floor(pp),f=fract(pp);float rnd=skHash(id);vec2 cc=.5+.34*(vec2(skHash(id+7.1),skHash(id+3.7))-.5)*2.;float aa=max(fwidth(pp.x),.06);
              float dot_=smoothstep(.2+aa,.2-aa*.5,length(f-cc))*step(rnd,gRel.b*.9)*min(1.,.5/aa+.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.17),dot_*.6*uStubble);}
            ${E?EYE_PRE(E.lid.YK)+E.map:''}
            ${press?PRESS_MAP:''}
            ${mk?MK_MAP:'/* メイク（段階6で、ここに層をのせる） */'}${EM?'\n            '+EM.map:''}${mk?MK_GRAIN:''}
            ${salon?SALON_MAP:''}}`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          {gNs=normal;gCurv=clamp(vCurv*sqrt(uSssK),0.,1.)*mix(.45,1.,vAO);   /* 鼻の穴・耳の奥のような くぼみ では、光の回りこみを控える（ふちが赤く光りすぎるため） */
            vec2 dSx=dFdx(vSUv),dSy=dFdy(vSUv);float kx=max(1.,1./max(length(dSx)*uSkinSize,1e-6)),ky=max(1.,1./max(length(dSy)*uSkinSize,1e-6));   /* 寄ったときは、絵の1点ぶん離して両がわを読む（絵のます目が、かげに出ないように） */
            vec2 dH=uBump*vec2((texture2D(tSkinR,vSUv+dSx*kx).r-texture2D(tSkinR,vSUv-dSx*kx).r)/(2.*kx),(texture2D(tSkinR,vSUv+dSy*ky).r-texture2D(tSkinR,vSUv-dSy*ky).r)/(2.*ky));
            vec3 gk,gp;vec2 hh;skDetail(vP0,normalize(vN0),gk,gp,hh);float pm=gRel.a*uPoreK${mk?'*(1.-.65*gFd)':''};gCav=hh.x*(1.-min(1.,pm*1.6)*(1.-hh.y));
            diffuseColor.rgb*=mix(1.,clamp(.86+.15*gCav,0.,1.02),uPoreK${mk?'*(1.-.55*gFd)':''});   /* きめの溝と毛穴は、少し暗い */
            vec3 go=gk*uDetail*uPoreK${mk?'*(1.-.4*gFd)':''}*${(det.slope).toFixed(2)}+gp*uPoreA*pm*${(por.slope).toFixed(2)};dH+=vec2(dot(go,dFdx(vP0)),dot(go,dFdy(vP0)));
            vec3 sp=-vViewPosition,sX=dFdx(sp),sY=dFdy(sp),R1=cross(sY,normal),R2=cross(normal,sX);float fd=dot(sX,R1)*faceDirection;normal=normalize(abs(fd)*normal-sign(fd)*(dH.x*R1+dH.y*R2));}${E?EYE_UNBUMP+'{vec3 nE0=normal;'+E.normal+'gNs=normalize(gNs+normal-nE0);}':''}`)   /* 二重・涙袋の形の向きは、光の回りこみ（gNs）にも入れる（入れないと、折れこみの奥だけ赤が残って、だいだい色の線になった） */
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=gRel.g;`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>${E?'\ntotalEmissiveRadiance+=diffuseColor.rgb*gFill;':''}`)
        .replace('#include <lights_physical_fragment>',`
          roughnessFactor=clamp((roughnessFactor+(.88-gCav)*.3*uPoreK${mk?'*(1.-.6*gFd)':''})*uRough,.22,1.);${EM?EM.rough:''}${mk?MK_ROUGH:''}${salon?'roughnessFactor=mix(roughnessFactor,.1,gWax);':''}
          #include <lights_physical_fragment>
          material.specularColor=vec3(${mk?'mix(.028,.05,gFin.r)*(1.-.3*gFin.g)':'.028'});material.specularF90=1.;`)
        /* 光1つぶんの計算：ひろがる光（下で散る光の表）＋ 透ける光 ＋ つや2つ */
        .replace('#include <lights_physical_pars_fragment>',C.lights_physical_pars_fragment.replace(/void RE_Direct_Physical\([^{]*\{[\s\S]*?\n\}/,m0=>m0.replace(/\{[\s\S]*\}$/,`{
          float ndl=dot(geometryNormal,directLight.direction),ndlS=dot(gNs,directLight.direction),dotNL=saturate(ndl);
          vec3 lam=vec3(dotNL)*directLight.color;
          vec3 lt=texture2D(tLut,vec2(ndlS*.5+.5,gCurv)).rgb;lt*=lt;float kd=clamp((ndl+.35)/(max(ndlS,0.)+.35),0.,1.6);
          /* かげ：光のほうを向いていない面（回りこんだ光だけが届く所）は、かげの地図を見ない（見ると、回りこむ光が、自分のかげでぷつんと切れる）。ただし、光が厚い所を通ってくる（gThick が大きい）なら、かげのまま。かげのふちは、赤がいちばん遠くまでにじむ */
          float tq=gThick/.011,shD=mix(gSh,1.,smoothstep(.1,-.05,ndlS)*exp(-tq*tq));vec3 shc=pow(vec3(shD),vec3(.55,.82,1.));
          vec3 sss=lt*mix(vec3(1.),vec3(kd),vec3(.25,.6,.85))*gLightRaw*shc;
          vec3 irrD=mix(lam,sss,uSSS);
          /* 透ける光：光に背を向けた面でも、うすい所（厚み gThick）は、うしろからの光が赤く通る */
          {vec3 tk=gThick/vec3(.0046,.0017,.0012);irrD+=uTrans*uSSS*gLightRaw*exp(-tk*tk)*vec3(1.,.5,.38)*(1.-gSh)*smoothstep(-.25,-.65,ndlS)*.42*mix(1.,vAO,.75);}
          vec3 irradiance=dotNL*directLight.color;
          vec3 s1=BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material);
          PhysicalMaterial m2=material;m2.roughness=max(.1,material.roughness*.6);
          vec3 s2=BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,m2);
          reflectedLight.directSpecular+=irradiance*mix(s1,mix(s1,s2,.26)*1.2,uDual)*mix(1.,.45+.6*gCav,uPoreK);${mk?MK_SHIMMER:''}${EM?EM.spark:''}
          /* うぶ毛：ふちのほうで、白っぽくやわらかく光る */
          reflectedLight.directSpecular+=uFuzz*vec3(.03)*pow(1.-saturate(dot(gNs,geometryViewDir)),4.)*saturate(ndlS*.6+.4)*gLightRaw*shc;
          reflectedLight.directDiffuse+=irrD*BRDF_Lambert(material.diffuseColor);
        }`)))
        /* かげ：かげの濃さ（gSh）と、光から見た厚み（gThick。かげの地図の奥行きとの差）を、光の計算へわたす */
        .replace('#include <lights_fragment_begin>',C.lights_fragment_begin
          .replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );gSh=1.;gThick=1.;gLightRaw=directLight.color;')
          .replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );gSh=1.;gThick=1.;gLightRaw=directLight.color;').replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight );gSh=1.;gThick=1.;gLightRaw=directLight.color;')
          .replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',`{vec3 sc3=vDirectionalShadowCoord[ i ].xyz/vDirectionalShadowCoord[ i ].w;if(sc3.x>0.&&sc3.x<1.&&sc3.y>0.&&sc3.y<1.){vec2 ts=1.6/directionalLightShadows[ i ].shadowMapSize;float dm=min(min(unpackRGBAToDepth(texture2D(directionalShadowMap[ i ],sc3.xy+vec2(ts.x,ts.y))),unpackRGBAToDepth(texture2D(directionalShadowMap[ i ],sc3.xy+vec2(-ts.x,ts.y)))),min(unpackRGBAToDepth(texture2D(directionalShadowMap[ i ],sc3.xy+vec2(ts.x,-ts.y))),unpackRGBAToDepth(texture2D(directionalShadowMap[ i ],sc3.xy-ts))));gThick=max(0.,(sc3.z-dm)*uShRange-.0006);}}
            gSh = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]`)
          .replace('vDirectionalShadowCoord[ i ] ) : 1.0;','vDirectionalShadowCoord[ i ] ) : 1.0;directLight.color*=gSh;if(UNROLLED_LOOP_INDEX==0){dThick=gThick;dSh=gSh;}')
          );
      /* まわりからの光のさえぎり：空からの光と、映りこみを弱める。赤は、さえぎられた所にも少し回りこむ */
      fs=fs.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {vec3 aoc=pow(vec3(vAO),vec3(.7,.92,1.));reflectedLight.indirectDiffuse*=mix(vec3(1.),aoc,uAO);reflectedLight.indirectSpecular*=mix(1.,vAO*vAO,uAO);}`);
      fs=fs.replace('#include <opaque_fragment>',`${mk?MK_CUR:''}if(uDbg>.5){outgoingLight=uDbg<1.5?vec3(dThick*20.,dThick*100.,dThick*500.):uDbg<2.5?vec3(dSh):uDbg<3.5?vec3(gCurv):uDbg<4.5?vec3(material.roughness):vec3(vAO);}
#include <opaque_fragment>`);
      sh.fragmentShader=fs;};
    m.customProgramCacheKey=()=>'cskin'+(open?1:0)+(mk?'m':'')+(E?'e'+E.key:'')+(press?'p':'')+(salon?'s':'')+(EM?'E':'');m.userData.U=U;return m;}
  /* 絵と、その人の数字を、材質につなぐ（お客さまを切りかえたとき） */
  function use(tex){U.uSkinBase.value.set(...tex.K.base.map(v=>Math.pow(v/255,2.2)));U.tSkinC.value=tex.color.texture;U.tSkinR.value=tex.relief.texture;U.uStubble.value=tex.K.beard;U.uDetail.value=.000036*tex.K.detail;U.uFoldL.value.set(tex.K.fold[0],tex.K.fold[1],tex.K.fold[2]);}
  return {U,bake,material,use,attrs:(pos,normalsOf)=>skinAttrs(T,pos,normalsOf),size,lut,det:det.t};}
