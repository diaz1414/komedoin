/* 共通の頭：決まった網（段階2）
   ここにあるのは「点の数・並び・展開図・目印」だけ。点の位置（形）は入っていない（位置は data/<人>.bin。作るのは tools/head/build.mjs）。
   **ここの数字を変えると、網が変わる**（メイクの層・毛の根元・髪の生える場所は、この網と展開図の上に置くので、全部やり直しになる）。
   変わっていないことは、node tools/head/check.mjs が tools/head/topo.lock.json と突きあわせて確かめる。three.js は使わない（node でも動く）。

   並びの考え方（プロの顔の網にならう。くわしくはプロジェクトの「共通の頭_段階2.md」）：
   - 帯：頭をぐるりと回る列（まんなかが顔の正面、背中側のまんなかが展開図の切れ目）× 上から下への段。顔の正面は細かく、うしろは粗い
   - ふた：頭のてっぺんは、四角います目でふさぐ（つむじのあたりに、線が1点に集まる所を作らない）
   - つなぎ：おでこの上（生えぎわより上）と、あごの線のすぐ下の2か所で、列を3本→1本に減らす（顔の細かい列を、頭のてっぺんと首まで持っていかない。首は細いので、そのままだと列が 0.4mm おきに詰まる）。2段に分けて、減らす所を互いちがいに置く（1つの点に線が6本集まらないように。集まるのは3本か5本だけ）
   - 輪：目（左右）と口は、帯に四角い穴をあけて、すきま（まぶたのふち・くちびるの合わせ目）を中心にした輪でうめる。すきまの上下は別の点（開けられる）
   - 耳：帯に四角い穴をあけて、耳のつけ根から、耳のうら → ふち → おもて → 耳のあな、と進む輪でうめる（展開図の上では、耳だけ別の島。ふたの左右に置く）
   - どこも四角だけ。左右は同じ（右半分を作って、写す）。右＝x の正の側（画面の右） */

import {EAR_UV,EAR_RU,EAR_RV,EAR_N,EAR_Q} from './topo_ear.js?v=1';

export const N={
  /* 列（片側）：CEN＝鼻すじ〜目頭、MID＝目〜ほお、SIDE＝ほおの横〜耳のうしろ、BACK＝うしろ頭 */
  CEN:18,MID:33,SIDE:39,BACK:23,
  /* つなぎ（列を減らす所）：まんなかの RC0 列はそのまま、そこから 6列ずつ RG 組を、3本→1本に（RC0+6*RG は CEN+MID+SIDE まで） */
  RC0:3,RG:14,
  /* 段（上から）：NU＝ふたのふち〜つなぎ、FORE＝おでこ、EYE＝目の高さ、NOSE＝鼻、MC＝口とあご（あごの線まで）、SUB＝あごの下、NECK＝首 */
  NU:2,FORE:29,EYE:20,NOSE:24,MC:30,SUB:12,NECK:18,JX:3,   /* JX＝あごの線より下の、列を減らす前の段の数（あごのふちの丸みの上では減らさない） */
  /* ふた：NCA＝左右、NCB＝前後（NCA/2+NCB+NCA/2 ＝ 上の帯の片側の列の数） */
  NCA:32,NCB:25,
  /* 穴（列・段は、はしの点の番号）。目：列 EC0〜EC1（段は EYE の全部）。口：列 ±MC0、段は MC の上から MR 段。耳：列 AC0〜AC1、段 AL0〜AL1 */
  EC0:6,EC1:41,MC0:23,MR:16,AC0:68,AC1:81,AL0:26,AL1:74,
  /* 輪の数：目 QE、口 QM、耳 QA */
  QE:18,QM:14,QA:26,
  /* 輪の間隔：すきま（ふち）から外へ、1つごとに何倍に広がるか（目・口） */
  GE:1.10,GM:1.15,
};

/* 展開図の、ますの大きさ（単位は「顔の正面で 1＝1mm」）。顔の正面は実寸に近い。
   段階4の前に配りなおした（2026-11-25。首に細かい絵＝タトゥーなどをのせると決まったため。くわしくはプロジェクトの「共通の頭_段階4.md」）：
   首（NECK）とあごの下（SUB）の段を高く、顔の横（SIDE）とうしろ（BACK）の列を広く、ふたとそのまわり（CAPW・UP）を大きく。展開図はちょうど正方形に収まる（余った高さは、ふたの下のすきま）。
   配りなおす前は、首の正面が「横に3倍細かく、たてに2倍粗い」、首のうしろが「横に4倍粗い」だった。いまは、首はどの向きも 1mm が 0.6〜0.9 目もり（顔の正面は 0.8〜1 目もり） */
const UW={CEN:1.25,MID:1.75,SIDE:1.6,BACK:1.8},UH={UP:4,EYE:30/N.EYE,NOSE:32/24,MC:55/30,SUB:3,NECK:3.5},CAPW=2,MG=.006;
/* 首の列の幅（まんなか＝0 〜 うしろのまんなか＝1。下の帯の列 d ごと）。3人（先輩・新卒・部長）の首で、列のあいだの実物の長さを測って平均し、ならした表。
   顔の列は正面が細かい（角度で配っている）ので、そのまま首まで下ろすと、首の正面だけ細かく、うしろが粗くなる。首では、実物の長さに比例して配りなおす。
   首のはじまりの少し上（段 NECKL1）から下のはしまでかけて、少しずつ、顔の配り方 → 首の配り方へ移る（実物でも、列は首へ向かってすぼまっていく。あごの角の下は段が詰まっているので、そこで一気に移すと、絵がななめにのびる）。
   NECKK＝どこまで移るか（1＝下のはしで、ちょうど実物の長さに比例。0.7 にしてあるのは、移る量が大きいほど首の横がななめにのびるので、そのつりあい） */
const NECKU=[0,.002,.0041,.0075,.0134,.0192,.0251,.0312,.0379,.0456,.054,.0627,.0715,.0806,.0898,.0994,.1096,.1214,.1356,.1525,.1707,.1891,.2076,.2268,.2476,.2703,.2952,.3224,.3521,.3841,.4181,.4538,.4659,.4788,.4945,.5145,.5372,.5603,.583,.6052,.6271,.6487,.6702,.6917,.7134,.7351,.757,.7789,.8008,.8228,.8449,.867,.8891,.9113,.9334,.9556,.9778,1],NECKL1=113,NECKK=.7;
/* あごの線より下の、段の高さ（細かい列 0〜113 ごと。単位は展開図の目もり）。VJ＝段 VL0 から あごの線（段 LJ）まで、VK＝段 VL0 から 首のはじまり（段 LK）まで。
   段は頭をぐるりと回るので、同じ段でも、実物の長さは場所でちがう（あごの角の下では、あごの下の12段が 1cm に詰まっていて、首の18段は 11cm ある。うしろは逆に、えり足までが長い）。
   そこで、段 VL0 より下は、段を水平な線にしないで、列ごとに、実物の長さに比例した高さに置く（展開図の上で、あごの線は、耳へ向かって上がる線になる）。3人の実物の長さを測って平均し、ならした表。
   あごの下は、実物より少し詰めてある（正面は 32 目もり。あごの下は絵をのせることが少ないので、そのぶんを首にまわした）。
   正面（列 26 まで）の、あごの線より上は、もとのまま（口のまわりの輪に、ずれを作らない）。耳の穴（段 AL1 まで）より下からはじめる */
const VL0=76,VJ=[49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.5,49.4,49.1,48.7,48.1,47.2,46,45,44,42.8,41.6,40.4,39.1,37.8,36.5,35.3,34.1,33.1,32.2,31.4,30.7,30.1,29.4,28.6,27.8,26.9,26.1,25.2,24.3,23.6,22.8,22.1,21.5,21,20.6,20.5,20.5,20.7,21,21.3,21.7,22.1,22.7,23.4,24.2,25.2,26.4,27.6,29.1,30.7,32.4,34.3,36.2,38.2,40.2,42.2,44.2,46.1,48.1,50,51.8,53.8,55.8,58,60.5,62.9,65.2,67.1,68.5,69.5,70,70.2,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3,70.3],
  VK=[81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.5,81.4,81.3,81,80.6,80.1,79.3,78.4,77.4,76.2,74.8,73.4,71.8,70.1,68.4,66.6,64.8,63,61.2,59.4,57.6,55.7,53.6,51.6,49.5,47.6,46,44.7,43.6,42.6,41.7,40.9,40.1,39.4,38.7,38.2,37.8,37.7,37.7,38,38.3,38.8,39.3,39.9,40.6,41.4,42.4,43.5,44.7,46.1,47.7,49.4,51.2,53.1,55.2,57.5,59.9,62.5,65.1,67.8,70.5,73.1,75.7,78.4,81.3,84.4,87.8,91.2,94.4,97,99,100.4,101.1,101.5,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6,101.6];
/* おでこの段の高さ（mm。上ほど粗い）。build.mjs も同じ表を使う */
export const FORE_DY=(()=>{const n=N.FORE,a=[];let s=0;for(let i=0;i<n;i++){const v=3.15-1.15*i/(n-1);a.push(v);s+=v;}return a.map(v=>v*74/s);})();
/* 口の輪のうち、くちびるの赤い所のふちにあたる輪（0＝穴のふち、N.QM＝合わせ目）。段階3で決めた（点の並びは変えていない。「どの輪か」の名前だけ）。
   点の場所は tools/head/build.mjs が、だれの顔でも、この輪が赤い所のふちに乗るように置く。口紅などは、この輪より内がわ（LIPQ〜N.QM）に塗る */
export const LIPQ=4;
/* 目・口のすきまの、展開図の上の場所（列の番号で。小数でよい）。目頭〜目尻、口角 */
const SLIT={eye:[14.7,32.7],mouth:17.1};

export function buildTopo(){
  const HALF=N.CEN+N.MID+N.SIDE+N.BACK,RE=N.RC0+6*N.RG,HU=N.RC0+2*N.RG+HALF-RE,LN=N.FORE+N.EYE+N.NOSE,LJ=LN+N.MC,LK=LJ+N.SUB,NL=LK+N.NECK,LR=LJ+N.JX,ND=NL-LR-2;   /* LR＝細かい列のままの、いちばん下の段。ND＝あごの下のつなぎより下の段の数（下の帯 D）。D の段 r は、通しの段 LR+2+r にあたる */
  if(RE>N.CEN+N.MID+N.SIDE||N.NCA/2+N.NCB+N.NCA/2!==HU||N.NCA%2||N.EYE%2||N.MR%2)throw new Error('topo: 数が合わない');
  const EL0=N.FORE,EL1=N.FORE+N.EYE,ML0=LN,ML1=LN+N.MR;
  const inHoleV=(c,l)=>{const a=Math.abs(c);return (a>N.EC0&&a<N.EC1&&l>EL0&&l<EL1)||(a<N.MC0&&l>ML0&&l<ML1)||(a>N.AC0&&a<N.AC1&&l>N.AL0&&l<N.AL1);};
  const inHoleC=(c,l)=>(c>=N.EC0&&c<N.EC1&&l>=EL0&&l<EL1)||(c<N.MC0&&l>=ML0&&l<ML1)||(c>=N.AC0&&c<N.AC1&&l>=N.AL0&&l<N.AL1);   /* 右半分のます (c〜c+1, l〜l+1) が穴の中か */

  /* ---- 点の台帳 ---- */
  const key=new Map(),part=[],pa=[],pb=[],uv=[],mir=[],weld=[],side=[],twin=[];
  const PART={L:0,U:1,S:2,C:3,ER:4,EL:5,M:6,AR:7,AL:8,X:9,Y:10,D:11};
  const V=(p,a,b)=>{const k=p+','+a+','+b;let i=key.get(k);if(i===undefined){i=part.length;key.set(k,i);part.push(PART[p]);pa.push(a);pb.push(b);uv.push(0,0);mir.push(-1);weld.push(i);side.push(0);twin.push(-1);}return i;};
  const has=(p,a,b)=>key.get(p+','+a+','+b);

  /* ---- 展開図のものさし ---- */
  const cumU=[0];for(let i=0;i<HALF;i++)cumU.push(cumU[i]+(i<N.CEN?UW.CEN:i<N.CEN+N.MID?UW.MID:i<N.CEN+N.MID+N.SIDE?UW.SIDE:UW.BACK));
  const W=cumU[HALF]*2,SC=(1-2*MG)/W;
  const uOf=c=>{const a=Math.abs(c),i=Math.min(HALF-1,Math.floor(a)),f=a-i,w=cumU[i]+(cumU[i+1]-cumU[i])*f;return .5+Math.sign(c)*w*SC;};
  const cumV=[0];for(let l=0;l<NL;l++)cumV.push(cumV[l]+(l<N.FORE?FORE_DY[l]:l<EL1?UH.EYE:l<LN?UH.NOSE:l<LJ?UH.MC:l<LK?UH.SUB:UH.NECK));
  const HL=cumV[NL],HUP=(N.NU+2)*UH.UP,vL=l=>{const i=Math.min(NL-1,Math.floor(l)),f=l-i;return MG+(HL-(cumV[i]+(cumV[i+1]-cumV[i])*f))*SC;},vU=u=>MG+(HL+HUP-u*UH.UP)*SC,vX=MG+(HL+UH.UP)*SC;
  /* 上の帯の列 d が、下の帯のどの列の真上か */
  const d2c=d=>{const a=Math.abs(d),s=Math.sign(d);if(a<=N.RC0)return d;if(a>N.RC0+2*N.RG)return s*(RE+a-N.RC0-2*N.RG);const k=a-N.RC0-1,g=k>>1;return s*(N.RC0+6*g+(k&1?6:3));};
  /* つなぎのまんなかの段（X）にある列 */
  const xCols=[];for(let c=0;c<=HALF;c++){if(c<=N.RC0||c>=RE){xCols.push(c);continue;}const r=(c-N.RC0)%6;if(r<=3)xCols.push(c);}
  const tab=(A,c)=>{const a=Math.abs(c),i=Math.min(HALF-1,Math.floor(a));return A[i]+(A[i+1]-A[i])*(a-i);},VTOT=cumV[NL]-cumV[VL0];
  if(VL0<=N.AL1||VJ.length!==HALF+1||VK.length!==HALF+1||Math.abs(VJ[0]-(cumV[LJ]-cumV[VL0]))>.05)throw new Error('topo: 段の高さの表が合わない');
  /* 段 l（小数でよい）・細かい列 c の点の、たての場所。段 VL0 までは、どの列も同じ高さ */
  const vLow=(c,l)=>{if(l<=VL0)return vL(l);const j=tab(VJ,c),k=tab(VK,c),h=l<=LJ?j*(l-VL0)/(LJ-VL0):l<=LK?j+(k-j)*(l-LJ)/(LK-LJ):k+(VTOT-k)*(l-LK)/(NL-LK);return vL(VL0)-h*SC;};
  const GAP=W-(HL+HUP+N.NCB*CAPW);if(GAP<6||NECKU.length!==HU+1)throw new Error('topo: 展開図が正方形に収まらない');   /* ふたの下のすきま（目もり）。展開図の高さが、ちょうど幅と同じになるように */
  const capU0=.5-N.NCA/2*CAPW*SC,capV0=vU(0)+GAP*SC;
  const c2d=c=>c<=N.RC0?c:c>=RE?N.RC0+2*N.RG+c-RE:N.RC0+(c-N.RC0)/3,nk=d=>{const i=Math.min(HU-1,Math.floor(d));return NECKU[i]+(NECKU[i+1]-NECKU[i])*(d-i);};
  const uLow=(c,l)=>{const t=Math.max(0,Math.min(1,(l-NECKL1)/(NL-NECKL1))),w=NECKK*t*t*(3-2*t);return uOf(c)*(1-w)+(.5+Math.sign(c)*nk(c2d(Math.abs(c)))*(.5-MG))*w;};   /* あごの線より下の点の、横の場所（c＝細かい列の番号。小数でよい） */

  /* ---- 帯の点 ---- */
  const L=(c,l)=>V('L',c,l),U=(d,u)=>V('U',d,u);
  const Dn=(d,r)=>V('D',d,r);
  for(let l=0;l<=LR;l++)for(let c=-HALF;c<=HALF;c++){if(inHoleV(c,l))continue;const i=L(c,l);uv[i*2]=l>LJ?uLow(c,l):uOf(c);uv[i*2+1]=vLow(c,l);}
  for(let r=0;r<=ND;r++)for(let d=-HU;d<=HU;d++){const i=Dn(d,r);uv[i*2]=uLow(d2c(d),LR+2+r);uv[i*2+1]=vLow(d2c(d),LR+2+r);}
  for(let u=0;u<=N.NU;u++)for(let d=-HU;d<=HU;d++){const i=U(d,u);uv[i*2]=uOf(d2c(d));uv[i*2+1]=vU(u);}
  for(const c of xCols)for(const sg of c?[1,-1]:[1]){let i=V('X',sg*c,0);uv[i*2]=uOf(sg*c);uv[i*2+1]=vX;i=V('Y',sg*c,0);uv[i*2]=uLow(sg*c,LR+1);uv[i*2+1]=vLow(sg*c,LR+1);}
  /* 3本→1本のます目の、中の2点。S(c,0)＝下の段（列 c〜c+3 を1つに）、S(c,1)＝上の段。a＝左の点の列（右半分）、左半分は写し */
  const sU=(c,lay,k,sg)=>{const i=V('S',sg*(c+1+k),lay);uv[i*2]=lay<2?uOf(sg*(c+1+k)):uLow(sg*(c+1+k),LR+(lay===2?.5:1.5));uv[i*2+1]=[(vX+vL(0))/2,(vU(N.NU)+vX)/2,vLow(sg*(c+1+k),LR+.5),vLow(sg*(c+1+k),LR+1.5)][lay];return i;};   /* lay：0・1＝おでこの上（下の段・上の段）、2・3＝あごの下（上の段・下の段） */
  for(let g=0;g<N.RG;g++){const c0=N.RC0+6*g;for(const sg of [1,-1])for(let k=0;k<2;k++){sU(c0+3,0,k,sg);sU(c0,1,k,sg);sU(c0+3,2,k,sg);sU(c0,3,k,sg);}}
  for(let b=0;b<=N.NCB;b++)for(let a=0;a<=N.NCA;a++){const i=V('C',a,b);uv[i*2]=capU0+a*CAPW*SC;uv[i*2+1]=capV0+b*CAPW*SC;}
  /* 左右の写し */
  for(let l=0;l<=LR;l++)for(let c=-HALF;c<=HALF;c++){const i=has('L',c,l);if(i!==undefined)mir[i]=has('L',-c,l);}
  for(let r=0;r<=ND;r++)for(let d=-HU;d<=HU;d++)mir[Dn(d,r)]=Dn(-d,r);
  for(let u=0;u<=N.NU;u++)for(let d=-HU;d<=HU;d++)mir[U(d,u)]=U(-d,u);
  for(const [k,i] of key){const p=k.split(',');if(p[0]==='S'||p[0]==='X'||p[0]==='Y')mir[i]=key.get(p[0]+','+(-p[1])+','+p[2]);}
  for(let b=0;b<=N.NCB;b++)for(let a=0;a<=N.NCA;a++)mir[V('C',a,b)]=V('C',N.NCA-a,b);
  /* 同じ場所の点（展開図の切れ目）：うしろのまんなか、ふたのふち */
  for(let l=0;l<=LR;l++)weld[L(-HALF,l)]=L(HALF,l);
  for(let r=0;r<=ND;r++)weld[Dn(-HU,r)]=Dn(HU,r);weld[V('Y',-HALF,0)]=V('Y',HALF,0);
  for(let u=0;u<=N.NU;u++)weld[U(-HU,u)]=U(HU,u);
  weld[V('X',-HALF,0)]=V('X',HALF,0);
  const capRim=(a,b)=>{let d;if(b===0)d=a-N.NCA/2;else if(a===N.NCA)d=N.NCA/2+b;else if(b===N.NCB)d=N.NCA/2+N.NCB+(N.NCA-a);else if(a===0)d=-(N.NCA/2+b);else return null;return d>HU?d-2*HU:d;};   /* ふたのふちの点 (a,b) が、上の帯のどの列か（ふちでなければ null） */
  for(let b=0;b<=N.NCB;b++)for(let a=0;a<=N.NCA;a++){const d=capRim(a,b);if(d!==null)weld[V('C',a,b)]=weld[U(d,0)];}

  /* ---- 輪（目・口・耳） ---- */
  const frac=(q,Q,g)=>(Math.pow(g,Q-q)-1)/(Math.pow(g,Q)-1);   /* 輪 q（0＝穴のふち、Q＝すきま）の、すきまからの遠さ（1＝穴のふち、0＝すきま） */
  /* 穴のふちを一周する点（s＝0 は、内側のたての辺のまんなか。そこから上 → 上の辺 → 外側の辺 → 下の辺 → もどる） */
  const rimLoop=(c0,c1,l0,l1,sg)=>{const m=c1-c0,nh=l1-l0,lm=(l0+l1)/2,B=[];
    for(let j=0;j<nh/2;j++)B.push([c0,lm-j]);for(let j=0;j<m;j++)B.push([c0+j,l0]);for(let j=0;j<nh;j++)B.push([c1,l0+j]);for(let j=0;j<m;j++)B.push([c1-j,l1]);for(let j=0;j<nh/2;j++)B.push([c0,l1-j]);
    return B.map(([c,l])=>L(sg*c,l));};
  const lerp=(a,b,k)=>a+(b-a)*k;
  const slitRing=(name,B,Q,K,slitUV,gr)=>{const n=B.length,R=[B];
    for(let q=1;q<=Q;q++){const row=[];for(let s=0;s<n;s++){const i=V(name,s,q),b=B[s],g=1-frac(q,Q,gr),t=s<=K?s/K:(n-s)/K,su=slitUV(t);uv[i*2]=lerp(uv[b*2],su[0],g);uv[i*2+1]=lerp(uv[b*2+1],su[1],g);row.push(i);}R.push(row);}
    for(let s=1;s<K;s++){const a=R[Q][s],b=R[Q][n-s];side[a]=1;side[b]=-1;twin[a]=b;twin[b]=a;}return R;};
  /* 目 */
  const KE=(N.EC1-N.EC0)+N.EYE,eyeV=vL((EL0+EL1)/2);
  const BER=rimLoop(N.EC0,N.EC1,EL0,EL1,1),BEL=rimLoop(N.EC0,N.EC1,EL0,EL1,-1);
  const RER=slitRing('ER',BER,N.QE,KE,t=>[uOf(lerp(SLIT.eye[0],SLIT.eye[1],t)),eyeV],N.GE),REL=slitRing('EL',BEL,N.QE,KE,t=>[uOf(-lerp(SLIT.eye[0],SLIT.eye[1],t)),eyeV],N.GE);
  for(let q=1;q<=N.QE;q++)for(let s=0;s<BER.length;s++){mir[RER[q][s]]=REL[q][s];mir[REL[q][s]]=RER[q][s];}
  /* 口（左右にまたがる。s＝0 は右の口角の側。上くちびるは右 → 左、下くちびるは左 → 右） */
  const mM=2*N.MC0,KM=mM+N.MR,nM=2*KM,BM=[];{const lm=(ML0+ML1)/2;
    for(let j=0;j<N.MR/2;j++)BM.push(L(N.MC0,lm-j));for(let j=0;j<mM;j++)BM.push(L(N.MC0-j,ML0));for(let j=0;j<N.MR;j++)BM.push(L(-N.MC0,ML0+j));for(let j=0;j<mM;j++)BM.push(L(-N.MC0+j,ML1));for(let j=0;j<N.MR/2;j++)BM.push(L(N.MC0,ML1-j));}
  const RM=slitRing('M',BM,N.QM,KM,t=>[uOf(lerp(SLIT.mouth,-SLIT.mouth,t)),vL((ML0+ML1)/2)],N.GM);
  const mirM=s=>s<=KM?KM-s:3*KM-s;for(let q=1;q<=N.QM;q++)for(let s=0;s<nM;s++)mir[RM[q][s]]=RM[q][mirM(s)];
  /* 耳（まんなかは、はしご形にとじる） */
  const BAR=rimLoop(N.AC0,N.AC1,N.AL0,N.AL1,1),BAL=rimLoop(N.AC0,N.AC1,N.AL0,N.AL1,-1),nA=BAR.length;
  /* 耳は、展開図の上では、ふたの左右のあき地に置く「島」にする（段階4の前に変えた。帯にあけた穴の中に押しこむと、穴がせまくて、耳の絵が横に 4〜20倍も粗くなる）。
     輪 0 は、穴のふち（帯の点）と同じ場所の、耳の島の側の点（同じ場所の点。ふたのふちと同じ扱い）。
     島の中の点の場所は、式ではなく表（topo_ear.js）：耳は、おもてとうらが二重になった板なので、3人の耳の形の平均を、計算で平らにのばした（tools/head/earuv.mjs）。
     耳の穴はたてに長く、あき地は横に長いので、島の中では、耳は 90度回っている（顔の側が下、頭のてっぺんの側が左） */
  const EARI={cu:(N.NCA/2*CAPW+8+EAR_RU)*SC,cv:vU(0)+(GAP+N.NCB*CAPW-3-EAR_RV)*SC,ru:EAR_RU*SC,rv:EAR_RV*SC};
  if(EAR_N!==nA||EAR_Q!==N.QA||EARI.cu+EARI.ru>.5-MG)throw new Error('topo: 耳の島の表が合わない');
  const earTab=(()=>{const b=atob(EAR_UV),u=new Uint16Array(b.length/2);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i*2)|(b.charCodeAt(i*2+1)<<8);return u;})();
  const earRing=(name,B,sg)=>{const R=[];
    for(let q=0;q<=N.QA;q++){const row=[];for(let s=0;s<nA;s++){const i=V(name,s,q),k=(q*nA+s)*2;if(!q)weld[i]=weld[B[s]];
      uv[i*2]=.5+sg*(EARI.cu+EARI.ru*(earTab[k]/65535*2-1));uv[i*2+1]=EARI.cv+EARI.rv*(earTab[k+1]/65535*2-1);row.push(i);}R.push(row);}return R;};
  const RAR=earRing('AR',BAR,1),RAL=earRing('AL',BAL,-1);
  for(let q=0;q<=N.QA;q++)for(let s=0;s<nA;s++){mir[RAR[q][s]]=RAL[q][s];mir[RAL[q][s]]=RAR[q][s];}

  /* ---- 四角（右半分を作って、左へ写す） ---- */
  const Q4=[],QF=[];const quad=(a,b,c,d,f=0)=>{Q4.push(a,b,c,d);QF.push(f);};   /* f＝対角線の指定（0 おまかせ、1 a–c、2 b–d） */
  for(let l=0;l<LR;l++)for(let c=0;c<HALF;c++){if(inHoleC(c,l))continue;quad(L(c,l),L(c,l+1),L(c+1,l+1),L(c+1,l));}
  for(let r=0;r<ND;r++)for(let d=0;d<HU;d++)quad(Dn(d,r),Dn(d,r+1),Dn(d+1,r+1),Dn(d+1,r));
  {const Y=c=>V('Y',c,0),unit=(a,b,c,e,A,D,p,q)=>{quad(a,A,p,b);quad(b,p,q,c);quad(c,q,D,e);quad(p,A,D,q);};   /* あごの下のつなぎ（細かい列が上） */
    for(let i=0;i+1<xCols.length;i++){const c=xCols[i],e=xCols[i+1];if(e-c===3)unit(L(c,LR),L(c+1,LR),L(c+2,LR),L(e,LR),Y(c),Y(e),V('S',c+1,2),V('S',c+2,2));else quad(L(c,LR),Y(c),Y(e),L(e,LR));}
    for(let d=0;d<HU;d++){const c=d2c(d),e=d2c(d+1),A=Dn(d,0),D=Dn(d+1,0);if(e-c===3&&c>=N.RC0&&e<=RE&&(c-N.RC0)%6===0)unit(Y(c),Y(c+1),Y(c+2),Y(e),A,D,V('S',c+1,3),V('S',c+2,3));else quad(Y(c),A,D,Y(e));}}
  for(let u=0;u<N.NU;u++)for(let d=0;d<HU;d++)quad(U(d,u),U(d,u+1),U(d+1,u+1),U(d+1,u));
  {const X=c=>V('X',c,0),unit=(A,D,a,b,c,e,p,q)=>{quad(A,a,b,p);quad(p,b,c,q);quad(q,c,e,D);quad(A,p,q,D);};
    /* 下の段：X（上）と L の段0（下）のあいだ */
    for(let i=0;i+1<xCols.length;i++){const c=xCols[i],e=xCols[i+1];if(e-c===3)unit(X(c),X(e),L(c,0),L(c+1,0),L(c+2,0),L(e,0),V('S',c+1,0),V('S',c+2,0));else quad(X(c),L(c,0),L(e,0),X(e));}
    /* 上の段：U の段 NU（上）と X（下）のあいだ */
    for(let d=0;d<HU;d++){const c=d2c(d),e=d2c(d+1),A=U(d,N.NU),D=U(d+1,N.NU);if(e-c===3&&c>=N.RC0&&e<=RE&&(c-N.RC0)%6===0)unit(A,D,X(c),X(c+1),X(c+2),X(e),V('S',c+1,1),V('S',c+2,1));else quad(A,X(c),X(e),D);}}
  for(let b=0;b<N.NCB;b++)for(let a=N.NCA/2;a<N.NCA;a++)quad(V('C',a,b),V('C',a+1,b),V('C',a+1,b+1),V('C',a,b+1));
  /* 目：上まぶたの目頭側の半分だけ b–d（目を開けると、上まぶたは黒目の上ほど高く上がる。その傾きで三角が裏返らない向き。tools/head/check.mjs の openCheck） */
  {const n=BER.length;for(let q=0;q<N.QE;q++)for(let s=0;s<n;s++)quad(RER[q][s],RER[q+1][s],RER[q+1][(s+1)%n],RER[q][(s+1)%n],s<KE/2?2:1);}
  for(let q=0;q<N.QM;q++){for(let s=0;s<KM/2;s++)quad(RM[q][s],RM[q][s+1],RM[q+1][s+1],RM[q+1][s]);for(let s=3*KM/2;s<nM;s++)quad(RM[q][s],RM[q][(s+1)%nM],RM[q+1][(s+1)%nM],RM[q+1][s]);}
  for(let q=0;q<N.QA;q++)for(let s=0;s<nA;s++)quad(RAR[q][s],RAR[q+1][s],RAR[q+1][(s+1)%nA],RAR[q][(s+1)%nA]);
  {const s0=(N.AL1-N.AL0)/2+Math.floor((N.AC1-N.AC0)/2),v=j=>RAR[N.QA][((j+s0)%nA+nA)%nA];for(let j=0;j<=nA/2-2;j++)quad(v(nA-j-1),v(j+2),v(j+1),v(nA-j));}
  const nq=Q4.length/4;for(let i=0;i<nq;i++){const a=Q4[i*4],b=Q4[i*4+1],c=Q4[i*4+2],d=Q4[i*4+3];quad(mir[a],mir[d],mir[c],mir[b],QF[i]);}   /* 写した四角 (a',b',c',d')＝(a,d,c,b) の写し。a–c の写しは a'–c'、b–d の写しは b'–d' */

  const nv=part.length;for(let i=0;i<nv;i++)if(mir[i]<0||mir[i]===undefined)throw new Error('topo: 写しのない点 '+i);
  /* 三角（四角を対角線で2つに）。ふつうは a–c（左半分は b–d。左右で対角線の向きをそろえて、顔のまんなかに筋を作らない）。展開図の上で、細長い三角ができる四角（目頭・目尻・口角のすぐ外）だけ、もう一方の対角線 */
  const quads=new Uint32Array(Q4),index=new Uint32Array(quads.length/4*6),ar=(a,b,c)=>Math.abs((uv[b*2]-uv[a*2])*(uv[c*2+1]-uv[a*2+1])-(uv[c*2]-uv[a*2])*(uv[b*2+1]-uv[a*2+1]));
  for(let i=0,o=0;i<quads.length;i+=4){const a=quads[i],b=quads[i+1],c=quads[i+2],d=quads[i+3],m0=Math.min(ar(a,b,c),ar(a,c,d)),m1=Math.min(ar(b,c,d),ar(b,d,a)),left=i/4>=nq,f=QF[i/4];
    if(m1>m0*2.5?true:m0>m1*2.5?false:f?f===2:left){index[o++]=b;index[o++]=c;index[o++]=d;index[o++]=b;index[o++]=d;index[o++]=a;}else{index[o++]=a;index[o++]=b;index[o++]=c;index[o++]=a;index[o++]=c;index[o++]=d;}}

  /* ---- 目印（どのゲームも、ここを見て道具を置く。座標を直接書かない） ---- */
  const KA=n=>Array.from({length:n},(_,i)=>i);
  const lm={
    eyeR:{upper:KA(KE+1).map(s=>RER[N.QE][s]),lower:KA(KE+1).map(s=>RER[N.QE][(BER.length-s)%BER.length]),rim:BER},   /* まぶたのふち（目頭 → 目尻）。rim＝目のまわりの輪のいちばん外 */
    eyeL:{upper:KA(KE+1).map(s=>REL[N.QE][s]),lower:KA(KE+1).map(s=>REL[N.QE][(BEL.length-s)%BEL.length]),rim:BEL},
    mouth:{upper:KA(KM+1).map(s=>RM[N.QM][s]),lower:KA(KM+1).map(s=>RM[N.QM][(nM-s)%nM]),rim:BM,   /* くちびるの合わせ目（右の口角 → 左の口角） */
      borderU:KA(KM+1).map(s=>RM[LIPQ][s]),borderL:KA(KM+1).map(s=>RM[LIPQ][(nM-s)%nM]),cornerR:RM[N.QM][0],cornerL:RM[N.QM][KM]},   /* 段階3：赤い所のふち（上・下。右の口角の外 → 左の口角の外）と、口角の点 */
    earR:{rim:BAR},earL:{rim:BAL},
    midFront:KA(LR+1).map(l=>has('L',0,l)).filter(i=>i!==undefined).concat([V('Y',0,0)],KA(ND+1).map(r=>Dn(0,r))),midBack:KA(LR+1).map(l=>L(HALF,l)).concat([V('Y',HALF,0)],KA(ND+1).map(r=>Dn(HU,r))),   /* 正面・うしろのまんなかの線（口の中は、口の輪の点） */
    loopTop:KA(2*HU).map(d=>U(d-HU+1,0)),loopHair:KA(2*HALF).map(c=>L(c-HALF+1,0)),loopNose:KA(2*HALF).map(c=>has('L',c-HALF+1,LN)).filter(i=>i!==undefined),
    loopJaw:KA(2*HALF).map(c=>L(c-HALF+1,LJ)),loopNeck:KA(2*HU).map(d=>Dn(d-HU+1,LK-LR-2)),loopCut:KA(2*HU).map(d=>Dn(d-HU+1,ND)),
  };
  return {N,nv,quads,index,uv:new Float32Array(uv),part:new Uint8Array(part),pa:new Int16Array(pa),pb:new Int16Array(pb),mir:new Int32Array(mir),weld:new Int32Array(weld),side:new Int8Array(side),twin:new Int32Array(twin),
    lm,rings:{RER,REL,RM,RAR,RAL},id:{D:(d,r)=>has('D',d,r),Y:c=>has('Y',c,0),L:(c,l)=>has('L',c,l),U:(d,u)=>has('U',d,u),S:(c,k)=>has('S',c,k),X:c=>has('X',c,0),C:(a,b)=>has('C',a,b)},xCols,
    dims:{HALF,RE,HU,LN,LJ,LK,NL,ND,LR,EL0,EL1,ML0,ML1,KE,KM,nA,d2c},frac,uOf,vL,PART,capRim,UVSC:SC,
    /* 展開図の上の、決まった四角（uv）：目のまわり・口のまわり・耳・ふた */
    rect:{eyeR:[uOf(N.EC0),vL(EL1),uOf(N.EC1),vL(EL0)],eyeL:[uOf(-N.EC1),vL(EL1),uOf(-N.EC0),vL(EL0)],mouth:[uOf(-N.MC0),vL(ML1),uOf(N.MC0),vL(ML0)],earR:[.5+EARI.cu-EARI.ru,EARI.cv-EARI.rv,.5+EARI.cu+EARI.ru,EARI.cv+EARI.rv],earL:[.5-EARI.cu-EARI.ru,EARI.cv-EARI.rv,.5-EARI.cu+EARI.ru,EARI.cv+EARI.rv],earHoleR:[uOf(N.AC0),vL(N.AL1),uOf(N.AC1),vL(N.AL0)],cap:[capU0,capV0,capU0+N.NCA*CAPW*SC,capV0+N.NCB*CAPW*SC]}};
}
/* 並びの指紋（点の数・四角の並び・展開図・三角の割り方）。これが変わったら、網が変わっている */
export function topoHash(T){let h=2166136261>>>0;const mix=v=>{h^=v;h=Math.imul(h,16777619)>>>0;};mix(T.nv);for(let i=0;i<T.quads.length;i++)mix(T.quads[i]);for(let i=0;i<T.uv.length;i++)mix(Math.round(T.uv[i]*65535));for(let i=0;i<T.nv;i++)mix(T.twin[i]+1);for(let i=0;i<T.index.length;i++)mix(T.index[i]);return ('00000000'+h.toString(16)).slice(-8)+'-'+T.nv+'-'+T.quads.length/4;}
