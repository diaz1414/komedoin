/* 共通の頭：アイメイクの hairs.js を写したもの（2026-11-25、本番 main のコミット 812a36c）。
   新しい頭は /eyemake/ を読まない（アイメイクを直しても、こちらは変わらない）。アイメイクの改良を入れたいときは、手で持ってくる。 */
/* 眉毛サロン：毛（眉・むだ毛・まつ毛）。1本ずつ形を持ち、抜く・剥がすが1本ずつ効く
   観察して決めた形の決まり：
   - 眉頭の毛は上向き。眉の中ほどでは、上のふちの毛は外下へ、下のふちの毛は外上へ流れて、まんなかの筋で合わさる。眉尻は外下へ
   - 毛は肌から20〜30度で出て、すぐ寝る。長さは眉頭5〜7mm、中ほど6〜9mm、眉尻4〜5mm。太さは0.1mm前後、先へ細くなる
   - 手入れをしていない眉は、まぶたの上・眉の上・眉間・こめかみ側に、細くて短い毛がまばらに生える
   - 部長は白髪まじり。ときどき、長くて向きのそろわない白い毛が飛び出す
   まつ毛・ひげ・鼻毛・ほくろの毛も、同じ仕組みで1本ずつ抜ける（2026-11-20、作者の希望）
   試作4：毛は1本ずつ、向き（コームでとかす）と長さ（ハサミで切る）を変えられる。切った毛は先が細くならず、切り口のまま */
export const BROW_NAMES={heikou:'平行',futo:'太め',hoso:'細め',arch:'アーチ',usui:'薄め',none:'眉なし'};
export function createHairs(THREE,face,opt={}){
const {P,N,lidY,toY,rr,seed,C,who}=face,{EX,EW,MY,WID}=C,PI=Math.PI,V3=THREE.Vector3;
/* 試作9：毛の決まりを「お客さま」「眉の型」「まつげの型」に分けた。なにも選ばなければ、お客さまのふだんの型（新卒・部長は、前の版と同じ毛になる）
   お客さま HW：white・mid＝白い毛・グレーの毛の割合／wild＝飛び出した長い毛／beard＝ひげの本数／lash＝まつげの本数・長さ（目頭の側〜まんなか）・太さ */
const DARK=[.055,.045,.04],MID=[.2,.185,.17],WHITE=[.66,.65,.62];
const HWS={shin:{white:0,mid:.07,wild:.012,wildCol:DARK,beard:330,beardLong:.006,beardLen:.8,beardWhite:0,beardMid:.05,lash:{n:100,len:[.0026,.0062],w:[.00009,.00012]},brow:'std',lashType:'std'},
  boss:{white:.13,mid:.2,wild:.03,wildCol:WHITE,beard:950,beardLong:.012,beardLen:1,beardWhite:.3,beardMid:.25,odd:true,lash:{n:100,len:[.0026,.0062],w:[.00009,.00012]},brow:'std',lashType:'std'},
  /* 試作9-3（作者の感想：先輩のもとのまつげが長くて、エクステをつけても差が出ない。垢抜けたくて来るお客さまなので、もとは短めでいい）→ 長さだけ新卒と同じに。下向きの型・本数はそのまま */
  senpai:{white:0,mid:.03,wild:0,wildCol:DARK,beard:0,lash:{n:118,len:[.0026,.0062],w:[.000085,.000115],col:[.024,.019,.017]},brow:'heikou',lashType:'down'}};
const HW=HWS[who]||HWS.boss,WH=HW.white,MD=HW.mid;
/* 眉の型：spine＝まんなかの筋／half＝太さの半分／n＝本数／halfK・lenK＝太さ・毛の長さの倍率／noise＝向きのばらつき／vmax＝ふちからはみ出す量／wild＝飛び出した長い毛／stray＝むだ毛の本数（まぶたの上・眉の上・こめかみ・眉間）
   std＝ふつう（今まで）／bosa＝ボサボサ（のび放題。むだ毛だらけ）／neat＝かなり整っている（サロン帰り。ふちがそろって、むだ毛がほぼない）／heikou＝低めの平行眉（自分で整えている。先輩）
   観察：平行眉は、眉頭から眉山までが床と平行で、太さがほぼ一定。眉尻は目尻のカーブにそって、ゆるく下がる */
const SP0=[[.012,.0186],[.016,.0212],[.022,.0236],[.03,.0254],[.038,.026],[.045,.0248],[.051,.0222],[.056,.019],[.06,.016]],HF0=[[.012,.003],[.016,.005],[.022,.0056],[.032,.0052],[.041,.0042],[.049,.003],[.055,.0017],[.06,.0008]];
const BROWS={std:{},
  bosa:{n:650,halfK:1.2,lenK:1.2,noise:.32,vmax:1.32,wild:.08,stray:[150,92,40,70],strayLen:1.3},
  neat:{n:470,halfK:.8,lenK:.76,noise:.06,vmax:.9,wild:0,stray:[4,2,2,0],strayLen:.8},
  heikou:{spine:[[.0135,.0172],[.017,.0183],[.022,.019],[.03,.0195],[.038,.0197],[.045,.0192],[.05,.018],[.054,.0165],[.057,.015]],half:[[.0135,.002],[.017,.0027],[.022,.0029],[.032,.0029],[.041,.0027],[.048,.0022],[.053,.0014],[.057,.0007]],
    n:350,halfK:1,lenK:.78,noise:.06,vmax:.86,wild:0,w:[.000085,.000115],tint:[1.75,1.42,1.2],stray:[0,0,0,0],strayLen:.8}};
/* アイメイクの眉えらび（2026-11-24 夕方、作者の希望：眉を先にえらんでから描き足せるように。眉なしで自分で描く人も）。先輩の平行眉をもとに、形と本数だけ変える
   futo＝太め／hoso＝細め（少しアーチ）／arch＝アーチ（眉山をはっきり）／usui＝薄め（本数を減らして色も淡く）／none＝眉なし（毛を生やさない） */
{const H=BROWS.heikou,bump=(k,p)=>H.spine.map(([x,y])=>{const t=(x-.0135)/(.057-.0135);return [x,y+k*(t<p?Math.sin(Math.PI/2*t/p):Math.cos(Math.PI/2*(t-p)/(1-p)))];}),hk=k=>H.half.map(([x,h])=>[x,h*k]);
  const base={noise:.06,vmax:.86,wild:0,w:H.w,tint:H.tint,stray:[0,0,0,0],strayLen:.8,lenK:.78};
  BROWS.futo=Object.assign({},base,{spine:H.spine,half:hk(1.45),n:540,lenK:.84});
  BROWS.hoso=Object.assign({},base,{spine:bump(.0022,.68),half:hk(.55),n:190,lenK:.7});
  BROWS.arch=Object.assign({},base,{spine:bump(.0042,.66),half:hk(.95),n:340});
  BROWS.usui=Object.assign({},base,{spine:H.spine,half:hk(.9),n:150,lenK:.68,w:[.00007,.0001],tint:[2.7,2.25,1.9]});
  BROWS.none=Object.assign({},base,{spine:H.spine,half:H.half,n:0});}
const BK=opt.brow&&BROWS[opt.brow]?opt.brow:HW.brow,BR=Object.assign({spine:SP0,half:HF0,n:520,halfK:1,lenK:1,noise:.13,vmax:1.12,wild:HW.wild,stray:[62,34,20,44],strayLen:1},BROWS[BK]);
/* まつげの型：std＝すなお（きわから出て、ゆるく上を向く）／down＝逆さぎみ（下を向いて、ほおにそって寝る。目を開けると、黒目にかぶさる）
   c＝閉じた目での形 [まんなかの f, u の地, u×l1, 毛先の f, u の地, u×l2]（f＝きわから外へ、u＝立ち上がる向き）／o＝開けた目での向き（dy 下向き・dz こちら向き・sag まんなかのたるみ・sp ばらつき） */
const LTS={std:{c:[.46,.14,.4,.86,.32,.7],o:{dy:-.3,dz:1,sag:.07,sp:.26}},down:{c:[.5,.03,.1,.96,.04,.16],o:{dy:-.6,dz:.85,sag:-.02,sp:.2}}};
const LK=opt.lash&&LTS[opt.lash]?opt.lash:HW.lashType,LT=LTS[LK];
/* 下まつエク（試作11、2026-11-21 深夜）：下まつげの、閉じた目での形（下まつエクのメニューのあいだだけ使う。lowerMode）
   観察：下まつげは、きわから前（顔の外）・ほおの側へ出て、先はほおの側へ寝る（上まつげを上下に返した形）。寝ているお客さまでは、根元が天井へ少し立って、先がほおへ向かう */
const LTL={c:[.3,.28,.3,.8,.36,.4]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const pl=pts=>x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const a=pts[i],b=pts[i+1];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1));};
const SPINE=pl(BR.spine),HALF0=pl(BR.half),HALF=BR.halfK===1?HALF0:ax=>HALF0(ax)*BR.halfK,HMAX=Math.max(...BR.half.map(q=>q[1]))*BR.halfK;   // 眉のまんなかの筋、太さの半分
const hairs=[];
function add(side,ax,y,ang,len,o={}){const h={i:hairs.length,side,x:side*ax,y,ang,len,w:o.w||rr(.00011,.00015),kind:o.kind||'brow',st:0,l1:o.l1??rr(.14,.26),l2:o.l2??rr(.02,.1),curl:o.curl??rr(-.07,.07)};
  const u=rr();h.col=o.col||(u<(o.white??WH)?WHITE:u<(o.white??WH)+(o.mid??MD)?MID:DARK).map(c=>clamp(c*rr(.75,1.25),0,1));if(h.col[0]>.5&&!o.w)h.w*=1.2;
  h.dx=Math.cos(ang)*side;h.dy=Math.sin(ang);h.tx=h.x+h.dx*len*.94;h.ty=h.y+h.dy*len*.94;h.cut=1;h.dx0=h.dx;h.dy0=h.dy;hairs.push(h);return h;}
seed(0xB70E5);
for(const side of [-1,1]){
  // 眉
  for(let k=0;k<BR.n;k++){let ax;do{ax=rr(.012,.06);}while(rr()>HALF(ax)/HMAX+.06);
    const v=clamp((rr()+rr()+rr()-1.5)/1.5*1.3,-BR.vmax,BR.vmax),t=(ax-.012)/.048,y=SPINE(ax)+v*HALF(ax);
    const phi=Math.atan2(SPINE(ax+.002)-SPINE(ax-.002),.004),flow=phi-.42*v,head=1.5-.5*v*.3;
    let ang=lerp(head,flow,sstep(.02,.3,t))+rr(-BR.noise,BR.noise),len=lerp(.0056,.0082,sstep(0,.35,t))*lerp(1,.6,sstep(.6,1,t))*rr(.75,1.2)*BR.lenK,o=BR.w?{w:rr(BR.w[0],BR.w[1]),col:DARK.map((c,i)=>c*BR.tint[i]*rr(.8,1.2))}:{};
    if(rr()<BR.wild){ang+=rr(-.7,.7);len*=rr(1.3,1.75);o={col:HW.wildCol.map(c=>c*rr(.9,1.15)),l1:rr(.25,.42),l2:rr(.1,.3),curl:rr(-.2,.2),w:.00017};}   // 飛び出した長い毛（部長は白い）
    add(side,ax,y,ang,len,o);}
  // まぶたの上のむだ毛
  for(let k=0;k<BR.stray[0];k++){const ax=rr(.015,.058),lo=lidY(ax)+.0085+.004*Math.sin(PI*clamp((ax-.019)/.027,0,1)),hi=SPINE(ax)-HALF(ax)-.0004;if(hi-lo<.0008)continue;
    add(side,ax,lerp(hi,lo,Math.pow(rr(),1.7)),rr(.15,.95),rr(.0024,.0046)*BR.strayLen,{kind:'stray',w:rr(.00007,.0001),white:WH,mid:MD+.1,l1:rr(.1,.2)});}
  // 眉の上のむだ毛
  for(let k=0;k<BR.stray[1];k++){const ax=rr(.014,.058),y=SPINE(ax)+HALF(ax)+.0003+.0065*Math.pow(rr(),1.8);add(side,ax,y,rr(-.5,.35),rr(.002,.004)*BR.strayLen,{kind:'stray',w:rr(.00006,.00009),white:WH,mid:MD+.2,l1:rr(.08,.18)});}
  // こめかみ側
  for(let k=0;k<BR.stray[2];k++){const ax=rr(.057,.069),y=lerp(.008,.021,rr())-(ax-.057)*.5;add(side,ax,y,rr(-.9,-.2),rr(.002,.0042)*BR.strayLen,{kind:'stray',w:rr(.00006,.00009),white:WH,mid:MD+.2});}
  // まつ毛（閉じたまぶたのきわから、下・前へ）
  // 試作3：本物は上まぶたに90〜120本が5〜6列。目頭の涙の出口より内側には生えない（t＜.12 は毛なし）。
  //   根元は閉じたまぶたの線（下まぶたとの合わせ目）より上だけに置く（下のテープの下にもぐらないように）。列ごとに少し上へずらす
  for(let k=0;k<HW.lash.n;k++){const t=lerp(.12,.97,Math.pow(rr(),.92)),ax=face.axAt(t),row=k%3,len=lerp(HW.lash.len[0],HW.lash.len[1],sstep(.12,.36,t))*lerp(1,.82,sstep(.82,.97,t))*rr(.75,1.1)*.86;
    add(side,ax,lidY(ax)+.00006+row*.00013+rr(0,.00008),-PI/2+(t-.4)*.7+rr(-.2,.2),len,{kind:'lash',w:rr(HW.lash.w[0],HW.lash.w[1])*lerp(.8,1,sstep(.12,.3,t)),col:HW.lash.col||[.045,.035,.03],l1:rr(.16,.26),l2:rr(.14,.3),curl:rr(-.06,.06)});}
}
// 眉間
for(let k=0;k<BR.stray[3];k++){const side=rr()<.5?-1:1,ax=rr(0,.0125),y=rr(.011,.031)-ax*.25;add(side,ax,y,lerp(1.57,.85,ax/.0125)+rr(-.35,.35),rr(.0028,.0056)*BR.strayLen,{kind:'stray',w:rr(.00007,.00011),white:WH,mid:MD+.1});}

/* ひげ（そり残しの短い毛）。口のまわり・あご・あごの横。形の式の高さで場所を決めて、本当の高さに直して置く
   観察：ひげは眉より太く（0.1〜0.15mm）、肌から立って生える。口の上は下向き、あごは下〜外向き。夕方には1〜2mm */
{const G=(x,y,x0,y0,sx,sy)=>Math.exp(-(((Math.abs(x)-x0)/sx)**2)-(((y-y0)/sy)**2)),n=HW.beard;let k=0,guard=0;
  while(k<n&&guard++<60000){const x=rr(-.062,.062),y=rr(-.117,-.047),m=Math.max(.95*G(x,y,0,-.0555,.021,.0062),.95*G(x,y,0,-.1,.024,.018),.8*G(x,y,.04,-.088,.02,.02),.4*G(x,y,.056,-.06,.011,.022));
    if(rr()>m||Math.abs(x)>WID(y)*.9)continue;if(((x/(.0275*(C.MW/.0245)))**2)+(((y-(MY-.0018))/.0082)**2)<1)continue;   // 唇には生えない
    const side=x<0?-1:1,ax=Math.abs(x),long=rr()<HW.beardLong,up=y>-.064;
    add(side,ax,toY(y),-PI/2+(up?rr(-.35,.35):.5*clamp(ax/.04,0,1)+rr(-.4,.4))-(up?0:.0),long?rr(.003,.0052):rr(.0007,.002)*HW.beardLen,{kind:'beard',w:rr(.00011,.00015),white:HW.beardWhite,mid:HW.beardMid,l1:rr(.3,.5),l2:rr(.35,.7),curl:rr(-.05,.05)});k++;}
  if(HW.odd){   // 部長だけ：鼻毛が2本のぞいている。ほくろから長い毛が1本
    add(1,.0092,toY(-.0478),-1.25,.0042,{kind:'nose',w:.00012,col:[.05,.04,.035],l1:.22,l2:.3,curl:.08});add(1,.0081,toY(-.048),-1.75,.003,{kind:'nose',w:.00011,col:[.5,.49,.47],l1:.2,l2:.25,curl:-.06});
    add(-1,.0415,toY(-.0405),-.9,.0105,{kind:'mole',w:.00014,col:[.05,.04,.035],l1:.3,l2:.34,curl:.22});}}

const hs=k=>{const v=Math.sin(k*91.7+3.1)*43758.5453;return v-Math.floor(v);};
/* 下まつげ（試作10、2026-11-21。作者の判断：施術は上まつげだけ。下まつげは見た目として生やす。開けた目と写真で「下まつげのない顔」に見えないように）
   観察：上より短く細く、本数も少ない。目頭の側はまばらで、目尻へ向かって少し長い。下まぶたのきわから、下・外へ向く
   施術のあいだは、下まぶたのテープの下に隠れる（本物どおり。lower(false) で描かない）。道具は、さわらない（kind は lashL）
   ほかの毛の並びを変えないように、いちばん最後に足し、乱数は番号から決める（hs） */
{const LL=Object.assign({n:46,len:[.0015,.0036],w:[.00006,.000085]},HW.lashL||{}),col=(HW.lash.col||[.045,.035,.03]).map(c=>c*1.2);
  for(const side of [-1,1])for(let k=0;k<LL.n;k++){const i=hairs.length,u=q=>hs(i*1.37+q),t=lerp(.16,.95,Math.pow((k+u(.1))/LL.n,.85)),ax=face.axAt(t);
    const len=lerp(LL.len[0],LL.len[1],sstep(.16,.6,t))*lerp(1,.8,sstep(.86,.95,t))*lerp(.7,1.1,u(.2)),ang=-PI/2+(t-.42)*.75+(u(.3)-.5)*.3,y=lidY(ax)-.00022-(k%2)*.00012-u(.4)*.00008;
    const h={i,side,x:side*ax,y,ang,len,w:lerp(LL.w[0],LL.w[1],u(.5)),kind:'lashL',lw:true,st:0,l1:lerp(.1,.18,u(.6)),l2:lerp(.12,.24,u(.7)),curl:(u(.8)-.5)*.1,col,cut:1};
    h.dx=Math.cos(ang)*side;h.dy=Math.sin(ang);h.tx=h.x+h.dx*len*.94;h.ty=h.y+h.dy*len*.94;h.dx0=h.dx;h.dy0=h.dy;hairs.push(h);}}

/* 共通の頭（2026-11-27、計画の5）：アイメイク本番の hairs.js から写した。facemake はいつも opt.inner で作り、見せる・隠すを main.js で決める（h.inr＝目頭の毛）
   目頭まで生やす（2026-11-25 夜、並行作業G。作者の判断：お客さまの画面の「目の形」→「目頭のまつげ」でえらべる形。最初は「ふつう」＝今までと1本も変わらない）
   本物は、目頭の涙の出口より内側には生えない（上は t＜.12、下は t＜.16 は毛なし）。「目頭まで」をえらんだときだけ、そのすきまに短く細い毛を足す（上 片目9本、下 片目6本。目頭の先へ行くほど短く）
   ほかの毛の並び・乱数を変えないように、下まつげのあと＝いちばん最後に足し、乱数は番号から決める（hs）。kind は今までの上まつげ・下まつげと同じ（ビューラー・マスカラ・束感がそのまま効く） */
if(opt.inner){const LL=Object.assign({n:46,len:[.0015,.0036],w:[.00006,.000085]},HW.lashL||{}),c0=HW.lash.col||[.045,.035,.03],cL=c0.map(c=>c*1.2);
  const put=h=>{h.dx=Math.cos(h.ang)*h.side;h.dy=Math.sin(h.ang);h.tx=h.x+h.dx*h.len*.94;h.ty=h.y+h.dy*h.len*.94;h.dx0=h.dx;h.dy0=h.dy;hairs.push(h);};
  for(const side of [-1,1]){
    for(let k=0;k<9;k++){const i=hairs.length,u=q=>hs(i*1.91+q),t=lerp(.03,.118,(k+u(.1))/9),ax=face.axAt(t);
      put({i,side,x:side*ax,y:lidY(ax)+.00006+(k%2)*.00011+u(.3)*.00006,ang:-PI/2+(t-.4)*.7+(u(.4)-.5)*.3,len:HW.lash.len[0]*.86*lerp(.5,1,t/.12)*lerp(.8,1.1,u(.2)),
        w:lerp(HW.lash.w[0],HW.lash.w[1],u(.5))*.72,kind:'lash',inr:1,st:0,l1:lerp(.16,.26,u(.6)),l2:lerp(.14,.3,u(.7)),curl:(u(.8)-.5)*.12,col:c0,cut:1});}
    for(let k=0;k<6;k++){const i=hairs.length,u=q=>hs(i*1.37+q),t=lerp(.05,.155,(k+u(.1))/6),ax=face.axAt(t);
      put({i,side,x:side*ax,y:lidY(ax)-.00022-(k%2)*.00012-u(.4)*.00008,ang:-PI/2+(t-.42)*.75+(u(.3)-.5)*.3,len:LL.len[0]*lerp(.55,1,(t-.05)/.11)*lerp(.75,1.05,u(.2)),
        w:lerp(LL.w[0],LL.w[1],u(.5))*.85,kind:'lashL',lw:true,inr:1,st:0,l1:lerp(.1,.18,u(.6)),l2:lerp(.12,.24,u(.7)),curl:(u(.8)-.5)*.1,col:cL,cut:1});}}}

/* ===== 1本ごとの形を、まとめて描く ===== */
const n=hairs.length,SEG=8,base=new THREE.InstancedBufferGeometry();
{const p=[],idx=[];for(let i=0;i<=SEG;i++){p.push(i/SEG,-1,0,i/SEG,1,0);}for(let i=0;i<SEG;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}base.setAttribute('position',new THREE.Float32BufferAttribute(p,3));base.setIndex(idx);}
const aFz=new Float32Array(n),aRk=new Float32Array(n*3),aP0=new Float32Array(n*3),aPm=new Float32Array(n*3),aPt=new Float32Array(n*3),aN=new Float32Array(n*3),aCol=new Float32Array(n*3),aPar=new Float32Array(n*4),aSt=new Float32Array(n),aCut=new Float32Array(n).fill(1),aOp=new Float32Array(n*3),aDm=new Float32Array(n*3),aDt=new Float32Array(n*3);
const _p=new V3(),_d3=new V3(),_b=new V3();
/* 毛先と、まんなかの通り道を置く（向きを変えたら、ここだけやり直す） */
function place(h){const o=h.i*3;P(h.tx,h.ty,_p);aPt.set([_p.x,_p.y,_p.z],o);h.pt.copy(_p);
  _d3.copy(h.pt).sub(h.p0).normalize();_b.crossVectors(h.n,_d3);P(h.x+h.dx*h.len*.45,h.y+h.dy*h.len*.45,_p).addScaledVector(_b,h.len*h.curl);aPm.set([_p.x,_p.y,_p.z],o);h.pm.copy(_p);}
{const p=new V3(),nn=new V3();
  for(const h of hairs){const o=h.i*3;N(h.x,h.y,nn);P(h.x,h.y,p).addScaledVector(nn,.00004);aP0.set([p.x,p.y,p.z],o);h.p0=p.clone();h.n=nn.clone();aN.set([nn.x,nn.y,nn.z],o);h.pt=new V3();h.pm=new V3();place(h);
    aCol.set(h.col,o);aPar.set([h.w,h.len*h.l1,h.len*h.l2,(rr(),0)],h.i*4);}}
/* 目を開けたとき：毛は、根元の肌といっしょに動く（aOp）。まつ毛は、きわといっしょに上がって、前（こちら）へ向きなおる（aDm・aDt＝閉じた形からのずれ）
   観察：男の人のまっすぐなまつ毛は、正面から見ると短く、下〜外へ少し向いて、黒目の上のふちにかかる。先は少しだけ上へ反る */
const _out=[0,0];
/* まつげサロン：まつ毛の開いた形。自まつ毛は短く下向き。エクステ（h.ext）は長く、カールで上へ。束（h.bun）は、まんなかの毛の先へ寄る */
/* まつげの閉じた形：きわから外へ出て、上へカールする（寝ているお客さまを、ほおの側から見ると、立ち上がって見える）。
   エクステは J＝ゆるく前へのびる、C＝くるんと上へ巻く。h.part＝かき分けで横へよける角度、h.up＝選ばれて浮く、h.glu＝くっついた相手、h.bun＝束のまんなか */
const _t3=new V3(),_s3=new V3(),_d2=new V3(),_cm=new V3(),_ct=new V3();
/* 試作5：エクステの形（横から見た曲線）。[f, u]：f＝きわから外へ、u＝立ち上がる向き。c＝曲がりの引き手、p＝毛先。
   作者の感想（カールが弱い・長すぎて見える）から：カールを強くし、曲線そのものの長さが、ちょうど毛の長さになるように縮める（前は、まっすぐ測って毛の長さ＝曲がった分だけ長かった）
   CURLS＝目を閉じて寝ているとき、OPENS＝目を開けたとき（f＝こちらへ、u＝扇にひらく向き） */
// 試作6：もっと強く（作者の感想：まだゆるやか。動画は目に見えて反っている）。きわからまっすぐ出て、先で急に立ち上がる。D は先が手前へ巻きもどる
const CURLS={J:{c:[.6,.08],p:[.76,.42]},C:{c:[.68,.02],p:[.5,.64]},D:{c:[.7,0],p:[.28,.66]}};
const OPENS={J:{c:[.6,-.08],p:[.8,.3]},C:{c:[.66,-.1],p:[.56,.52]},D:{c:[.68,-.1],p:[.36,.6]}};
function unitShape({c,p}){let L=0,px=0,py=0;for(let i=1;i<=24;i++){const t=i/24,it=1-t,x=2*it*t*c[0]+t*t*p[0],y=2*it*t*c[1]+t*t*p[1];L+=Math.hypot(x-px,y-py);px=x;py=y;}
  const k=1/L;return [(.5*c[0]+.25*p[0])*k,(.5*c[1]+.25*p[1])*k,p[0]*k,p[1]*k];}   // [まんなかの通り道 f,u, 毛先 f,u]
const QC={},QO={};for(const k in CURLS){QC[k]=unitShape(CURLS[k]);QO[k]=unitShape(OPENS[k]);}
/* 下まつげのエクステの形（試作11）。閉じた目 CURLS_L：きわから立って、ほおの側へ寝ていく（C は、先がほおへ巻きおりる）。開けた目 OPENS_L：f＝こちらへ、u＝下へ。前へ出て、下へ巻く
   メーカーのマニュアルは 6〜7mm・やわらかい毛。カールは J（ゆるい）が基本なので、J を先に出す */
const CURLS_L={J:{c:[.3,.5],p:[.8,.5]},C:{c:[.35,.62],p:[.72,.42]}},OPENS_L={J:{c:[.6,.12],p:[.72,.5]},C:{c:[.62,.08],p:[.5,.68]}};
const QCL={},QOL={};for(const k in CURLS_L){QCL[k]=unitShape(CURLS_L[k]);QOL[k]=unitShape(OPENS_L[k]);}
/* 試作7（まつパ）：パーマがかかった自まつげの形。ロッドの丸みが、そのままカールになる（S＝きつい丸み〜L＝ゆるい立ち上げ）。
   エクステとちがって、根元から立ち上がる（動画I・J：ロッドを外すと、きわからまっすぐ立って、先だけ前へ返る）。h.perm＝{k かかり具合 0〜1, curl ロッド, yaw 貼った向き, fz チリチリ} */
/* 試作8-2（作者の感想：ロッドを外した瞬間に、ファサーッと下へ落ちて、もとのまつげに戻って見える。パーマなのだから、ロッドの形のまま反っているはず）：
   目を閉じているときの形を、ロッドの形の「形状記憶」にした。きわからまっすぐ立ち上がって、ロッドの丸みの分だけ、眉の側へ反る（f がマイナス＝眉の側）。
   ロッドがなくなった分だけ、少し開く（丸みの4分の1の円＝90°が、S 77°・M 66°・L 52° に）。前は、立ち上がって先がほおの側へ返る形で、ロッドの上の向きと反対だった */
function permClosed(a1,th,L=.009){const R=a1/th,pt=s=>{if(s<=a1){const a=th*s/a1;return [-R*(1-Math.cos(a)),R*Math.sin(a)];}const r=s-a1;return [-R*(1-Math.cos(th))-Math.sin(th)*r,R*Math.sin(th)+Math.cos(th)*r];},m=pt(L/2),t=pt(L);return [m[0]/L,m[1]/L,t[0]/L,t[1]/L];}
const PERMO={S:{c:[.5,.12],p:[.4,.7]},M:{c:[.52,.06],p:[.54,.6]},L:{c:[.56,0],p:[.7,.44]}};
const PC={S:permClosed(.0030,1.35),M:permClosed(.0039,1.15),L:permClosed(.0050,.9)},PO={};for(const k in PERMO)PO[k]=unitShape(PERMO[k]);
/* 下まつげパーマ（試作13）：ロッドは下まぶたの上。きわから立って、ロッドの丸みの分だけ、ほおの側へ反る（上まつげの形を、上下に返したもの。f がプラス＝ほおの側）。下まつげは短いので、丸みも小さい。
   開けた目（PERMO_L。[こちらへ, 下へ]）：きわから少しこちらへふくらんで、下へそろって流れる（正面から見て、長さがそのまま見えるように。こちらへ出すぎると、正面からは短く見えて、かける前より目立たなくなった） */
const PCL={};{const a={S:[.0016,1.35],M:[.0020,1.15],L:[.0027,.9]};for(const k in a){const q=permClosed(a[k][0],a[k][1],.0027);PCL[k]=[-q[0],q[1],-q[2],q[3]];}}
const PERMO_L={S:{c:[.3,.5],p:[.2,.92]},M:{c:[.2,.5],p:[.1,.98]},L:{c:[.12,.5],p:[.04,1]}},POL={};for(const k in PERMO_L)POL[k]=unitShape(PERMO_L[k]);
const _w3=new V3();
/* 段階2（アイメイク、2026-11-24）：ビューラー。h.cu＝{r 根元の立ち上がり 0〜1, t 毛先までのカール 0〜1}（いま見えている形。curler.js が setCurl で入れる）。h.cu がなければ、今までと1点も変わらない
   形は「はじめの向き th0・全体の曲がり be・長さ L の弧」のまんなかと先（arc）。r は根元の向きを起こし、t は先へ向かって曲げる。閉じた目（CUC）と開けた目（CUO）の両方に入れる（片方だけだと、目を閉じたときにカールが消えて見える。まつパで一度起きたこと）
   数字は Claude の下書き：開けた目で、根元が約 −35° → +19°、曲がりが 0 → 約75°（毛先がほぼ真上）。まつパの M のカール（PERMO.M）に近い形。閉じた目は、曲がりをひかえめに（正面から見て、まつげが短く見えすぎないように。長さの7割強が見える） */
const CUC={ar:.2,br:.12,bt:.75},CUO={ar:.95,br:.2,bt:1.1},_arc=[0,0,0,0];
function arc(th0,be,L){const s0=Math.sin(th0),c0=Math.cos(th0);if(Math.abs(be)<1e-4){_arc[0]=c0*L*.5;_arc[1]=s0*L*.5;_arc[2]=c0*L;_arc[3]=s0*L;return _arc;}
  const k=be/L,a1=th0+be*.5,a2=th0+be;_arc[0]=(Math.sin(a1)-s0)/k;_arc[1]=(c0-Math.cos(a1))/k;_arc[2]=(Math.sin(a2)-s0)/k;_arc[3]=(c0-Math.cos(a2))/k;return _arc;}
const cuW=c=>Math.min(1,(c.r+c.t)*2.2);
function curlQ(q,c){const w=cuW(c);if(!(w>0))return q;const a=arc(Math.atan2(q[3],q[2])+c.r*CUC.ar,c.r*CUC.br+c.t*CUC.bt,Math.hypot(q[2],q[3]));return [lerp(q[0],a[0],w),lerp(q[1],a[1],w),lerp(q[2],a[2],w),lerp(q[3],a[3],w)];}
function calcLash(h,e,m,t){const L=e?e.len:h.len,pm=e?null:h.perm;
  _w3.copy(h.n).multiplyScalar(.4);_w3.z+=.6;_w3.normalize();   // 立ち上がる向き：まぶたの丸みより、天井の向きに寄せる（寝ているお客さまのまつげは、天井へ立つ）
  P(h.x+h.dx*.0006,h.y+h.dy*.0006,_t3).sub(h.p0);_t3.addScaledVector(_w3,-_t3.dot(_w3)).normalize();_s3.crossVectors(_w3,_t3);
  const up=(h.up||0)+(h.bl||0);const lt=h.lw?LTL:LT;let q=e?(h.lw?(QCL[e.curl]||QCL.J):(QC[e.curl]||QC.C)):[lt.c[0],lt.c[1]+h.l1*lt.c[2],lt.c[3],lt.c[4]+h.l2*lt.c[5]];
  if(h.cu&&!e&&!pm&&!h.lw)q=curlQ(q,h.cu);
  if(pm){const qp=h.lw?(PCL[pm.curl]||PCL.M):(PC[pm.curl]||PC.M),k=pm.k,n=q;q=[0,0,0,0];for(const i of [0,2]){const la=Math.hypot(n[i],n[i+1]),lb=Math.hypot(qp[i],qp[i+1]),x=lerp(n[i],qp[i],k),y=lerp(n[i+1],qp[i+1],k),l=Math.hypot(x,y)||1,sc=lerp(la,lb,k)/l;q[i]=x*sc;q[i+1]=y*sc;}}   // かかりが弱い毛は、もとの向きとの間（長さは保つ＝まっすぐ立つ）
  const ys=pm&&q[2]<0?-1:1,yaw=ys*((e?(e.yaw||0):pm?pm.yaw*pm.k:0)+(h.part||0)+(h.sw||0));_d2.copy(_t3).multiplyScalar(Math.cos(yaw)).addScaledVector(_s3,Math.sin(yaw));   // h.sw＝ブラシに押されて横へしなる、h.bl＝ブラシの毛にすくわれて浮く（試作4）。眉の側へ反っている毛は、横の向きが逆になるので合わせる
  m.copy(h.p0).addScaledVector(_d2,q[0]*L).addScaledVector(_w3,(q[1]+up*.16)*L);t.copy(h.p0).addScaledVector(_d2,(q[2]-up*.12)*L).addScaledVector(_w3,(q[3]+up*.34)*L);
  above(m,CLR_M);above(t,CLR_T);}
/* 試作3：まつげは、下まぶたのテープの上に乗る（テープの面より下にもぐらない）。通り道と毛先を、肌から少し上へ押しあげる */
/* 下まつげパーマ（試作13）：下まぶたにロッドがのっているあいだ、貼っていないまつげは、ロッドの上に乗る（overFn＝その場所の、ロッドの高さ。perm.js が入れる。なければ、今までと同じ） */
const CLR_M=.00042,CLR_T=.00056,_sp=new V3(),_sn=new V3();let overFn=null;
function above(v,c){P(v.x,v.y,_sp);N(v.x,v.y,_sn);if(overFn)c+=overFn(v.x,v.y);const d=_sn.dot(_sp.subVectors(v,_sp));if(d<c)v.addScaledVector(_sn,c-d);return v;}
/* 試作5：通り道の途中（4分の1・4分の3の所）も、テープにもぐらないようにする。もぐる分だけ、まんなかの通り道を持ちあげる（目頭の丸みで、根元の近くがテープの下に入って、毛が途中から生えて見えた） */
const _q4=new V3();
/* 試作9-3：8分の1の所も見る（目頭の側のエクステは、根元の近くが肌にそって寝ていて、テープ（肌から0.18mm）の下に入り、まつげが欠けて見えた。作者の指摘） */
function clearMid(h,m,t){for(const [a,w,b,c] of [[.65625,.4375,-.09375,.00025],[.375,.75,-.125,.00022],[-.125,.75,.375,.0004]]){_q4.copy(h.p0).multiplyScalar(a).addScaledVector(m,w).addScaledVector(t,b);
    P(_q4.x,_q4.y,_sp);N(_q4.x,_q4.y,_sn);const d=_sn.dot(_sp.subVectors(_q4,_sp)),cc=overFn?c+overFn(_q4.x,_q4.y):c;if(d<cc)m.addScaledVector(_sn,(cc-d)/w);}}
/* 束のまんなかの毛 c の通り道の上の点（t＝0 根元〜1 毛先）と、毛 h の先が寄る所（c より短い毛は、その長さの所まで） */
const _bz=new V3(),_bc=new V3(),TAU=.32;
function bzc(c,t,out){const it=1-t;_bc.copy(c.cm).multiplyScalar(2).addScaledVector(c.p0,-.5).addScaledVector(c.ct,-.5);return out.copy(c.p0).multiplyScalar(it*it).addScaledVector(_bc,2*it*t).addScaledVector(c.ct,t*t);}
/* アイメイク 段階3（束感、2026-11-24〜）：自まつげの束の寄り方。マスカラを塗っていない毛も束にできるが、ゆるくまとまる（BK_DRY）。マスカラがのるほど、しっかり1本にまとまる（作者と決めたこと）。
   エクステ・コーティング・パーマの毛は、まつげサロンと同じ 1 */
const BK_DRY=.58,BK_MS=.5;
const bunK=h=>(h.bk??1)*(h.ext||h.coat||h.perm?1:BK_DRY+(1-BK_DRY)*Math.min(1,(h.ms?h.ms.k:0)/BK_MS));
function bunS(h,c){const s=h.len/Math.max(c.len,1e-6);return s>.8?1:Math.max(.3,s);}
const clingOK=h=>!h.ext&&!!h.coat&&!!h.cl&&!!h.cl.ext&&!!h.cl.ct;
function closedLash(h){const o=h.i*3;calcLash(h,h.ext,_cm,_ct);(h.cm||(h.cm=new V3())).copy(_cm);(h.ct||(h.ct=new V3())).copy(_ct);
  if(h.glu&&h.glu.ct){_ct.lerp(h.glu.ct,.93);_cm.lerp(h.glu.cm,.7);above(_cm,CLR_M);above(_ct,CLR_T);}
  else if(h.bun&&h.bun.ct){   // 束：まんなかの毛の通り道へ寄せる。試作5：根元から3分の1（TAU）で、もう1本にまとまる（動画B：根元からほぐしながら、まとめる）。
    //   そこから先は、根元のずれの1割ほどが反対側へふくらんで、束に太さが出る。まんなかの毛も同じ通り方にして、束がばらけないようにする
    const c=h.bun,me=c===h,k=bunK(h),s=me?1:bunS(h,c);if(!me){bzc(c,s,_bz);_ct.lerp(_bz,.985*k);}bzc(c,s*TAU,_bz);_cm.lerp(_bz,(me?1:.96)*k);above(_cm,CLR_M);above(_ct,CLR_T);}
  else if(clingOK(h)){const c=h.cl,s=bunS(h,c);bzc(c,s,_bz);_ct.lerp(_bz,.9);bzc(c,s*.5,_bz);_cm.lerp(_bz,.75);above(_cm,CLR_M);above(_ct,CLR_T);}   // 試作6：コーティング剤で、自まつげがとなりのエクステにぴったりそう
  const rk=h.rk||(h.rk=new V3());
  if(h.lf>0&&rodFn){const k=h.lf*h.lf*(3-2*h.lf),f=rodFit(h);mixLen(_cm,f.M,k,h.p0);mixLen(_ct,f.T,k,h.p0);rk.copy(f.K).multiplyScalar(k);}else rk.set(0,0,0);   // 試作7：ロッドへ貼り上げる途中〜貼りついた形。試作8：ロッドの丸みにそわせる（rodFit）
  if(aRk[o]!==rk.x||aRk[o+1]!==rk.y||aRk[o+2]!==rk.z){aRk[o]=rk.x;aRk[o+1]=rk.y;aRk[o+2]=rk.z;rkDirty=true;}
  if(!(h.lf>.5))clearMid(h,_cm,_ct);h.pm.copy(_cm);h.pt.copy(_ct);aPm.set([_cm.x,_cm.y,_cm.z],o);aPt.set([_ct.x,_ct.y,_ct.z],o);aPar[h.i*4+1]=aPar[h.i*4+2]=0;}
/* 試作7：ロッドの上の通り道（perm.js が入れる）。rodFn(h, 根元からの長さ, out) */
let rodFn=null,rodVer=0,rkDirty=false;const _ma=new V3(),_mb=new V3(),_sb=new V3(),_sk=new V3(),_y=new V3();
/* 試作8：ロッドに貼りついたまつげの形。作者の感想（毛先へ行くほど、ロッドに埋もれて見える）から。
   原因：毛は「根元・まんなか・毛先を通る、ひとつの弓なり」でしか描けず、丸み（4分の1の円）→ なだらかな斜面、というロッドの形にそえなかった（測ると、7割の毛が途中でロッドの中を通っていた。深い所で0.36mm）
   直し：毛の形に、S字の成分を1つ足す（aRk。t(t−½)(t−1) の形で、根元・まんなか・毛先は動かさない）。ロッドの上の通り道の9点に、いちばんよく合う「まんなか M」と「S字 K」を決めて、
   それでもロッドの面より下に入る点があれば、その場所の面の外向きへ M を持ちあげる */
const NS=10,RCL=.00004,FT=[];{let sbb=0,sbk=0,skk=0;for(let i=1;i<NS;i++){const t=i/NS,b=4*t*(1-t),k=t*(t-.5)*(t-1);FT.push([t,(1-t)*(1-2*t),b,t*(2*t-1),k]);sbb+=b*b;sbk+=b*k;skk+=k*k;}const det=sbb*skk-sbk*sbk;FT.inv=[skk/det,-sbk/det,sbb/det];}
function rodFit(h){let f=h.rf;if(f&&f.phi===h.phi&&f.ver===rodVer&&f.len===h.len)return f;if(!f)f=h.rf={M:new V3(),K:new V3(),T:new V3(),R:[],Nn:[]};f.phi=h.phi;f.ver=rodVer;f.len=h.len;
  rodFn(h,h.len,f.T);_sb.set(0,0,0);_sk.set(0,0,0);
  for(let i=0;i<FT.length;i++){const [t,a,b,c,k]=FT[i],r=f.R[i]||(f.R[i]=new V3()),nn=f.Nn[i]||(f.Nn[i]=new V3());rodFn(h,h.len*t,r,nn);_y.copy(r).addScaledVector(h.p0,-a).addScaledVector(f.T,-c);_sb.addScaledVector(_y,b);_sk.addScaledVector(_y,k);}
  const [i11,i12,i22]=FT.inv;f.M.copy(_sb).multiplyScalar(i11).addScaledVector(_sk,i12);f.K.copy(_sb).multiplyScalar(i12).addScaledVector(_sk,i22);
  for(let it=0;it<4;it++){let worst=-RCL,wi=-1;for(let i=0;i<FT.length;i++){const [t,a,b,c,k]=FT[i];_y.copy(h.p0).multiplyScalar(a).addScaledVector(f.M,b).addScaledVector(f.T,c).addScaledVector(f.K,k).sub(f.R[i]);const d=_y.dot(f.Nn[i]);if(d<worst){worst=d;wi=i;}}
    if(wi<0)break;f.M.addScaledVector(f.Nn[wi],(-RCL-worst)/FT[wi][2]*1.05);}
  return f;}
function mixLen(v,to,k,p0){_ma.subVectors(v,p0);_mb.subVectors(to,p0);const la=_ma.length(),lb=_mb.length();_ma.lerp(_mb,k);const l=_ma.length();if(l>1e-7)_ma.multiplyScalar(lerp(la,lb,k)/l);v.copy(p0).add(_ma);}   // 長さを保ったまま、向きを移す（まつげが、根元を軸に起きあがって、うしろへ倒れる）
const q2=(a,m,b,t)=>{const it=1-t,c=2*m-.5*(a+b);return it*it*a+2*it*t*c+t*t*b;};   // 根元 a・まんなか m・毛先 b を通る曲線の上の点
/* かぶさる奥二重（face.js の dO。段階3の5）：上まつげの根元は、本当のふち（face.rootMap）。かぶさった皮膚の下にかくれるので、見える分は、皮膚のはしのすぐ下・すぐ奥から出す（根元・まんなか・毛先を、同じだけ下へずらす。閉じた目は変えない） */
const HOOD={dy:.00014,dz:.00012,kf:.9,cl:.00035},_hd=[0,0,0];
function openLash(h){const o=h.i*3;if(!(h.lw||!face.rootMap?face.openMap(h.x,h.y,h.lw?-1:1,_out):face.rootMap(h.x,h.y,1,_out)))return;const ryT=h.p0.y+_out[0];let hk=0;
  if(!h.lw&&face.hoodAt){const ov=face.hoodAt(h.x);if(ov>0){const kb=hk=Math.min(1,ov/.00025),yl=face.lidY(Math.abs(h.x));face.openMap(h.x,yl,1,_hd);
    _out[0]=lerp(_out[0],yl+_hd[0]-HOOD.dy-h.p0.y,kb);_out[1]=lerp(_out[1],face.F(h.x,yl)+_hd[1]-HOOD.dz+face.hoodFwd(h.x)*HOOD.kf-h.p0.z,kb);}}
  aOp[o+1]=_out[0];aOp[o+2]=_out[1];
  const e=h.ext,pmm=e?null:h.perm,src=e||pmm,t=face.tAt(Math.abs(h.x)),rx=h.p0.x,ry=h.p0.y+_out[0],rz=h.p0.z+_out[1];let mx,my,mz,tx,ty,tz;
  if(src){   // 試作5：エクステは、きわからこちらへ出て、上へ巻く。正面から見ると、扇のようにひらく（目尻は外へ、目頭は少し内へ）。試作7：パーマのかかった自まつげも同じ（長さは自まつげのまま）
    let ux=h.side*((t-.42)*1.2+(hs(h.i+.3)-.5)*.07)+(src.yaw||0)*.5,uy=h.lw?-1:1;const ul=Math.hypot(ux,uy);ux/=ul;uy/=ul;
    // 試作6：きわは目の玉の丸みにそっているので、目尻のエクステは外へ、目頭は内へ出てから上へ巻く（正面から見て、反りが見える）。まんなかは少し外へふくらむ
    const ph=(t-.5)*(h.lw?.85:1.15),fx=h.side*Math.sin(ph),fz=Math.cos(ph),q=e?(h.lw?(QOL[e.curl]||QOL.J):(QO[e.curl]||QO.C)):h.lw?(POL[pmm.curl]||POL.M):(PO[pmm.curl]||PO.M),L=e?h.len:h.len*(.9+.12*hs(h.i));
    mx=rx+(fx*q[0]+ux*q[1]+h.side*.035)*L;my=ry+uy*q[1]*L;mz=rz+fz*q[0]*L;tx=rx+(fx*q[2]+ux*q[3])*L;ty=ry+uy*q[3]*L;tz=rz+fz*q[2]*L;}
  if(!e&&h.lw){const L=h.len;   // 下まつげ（自まつげ）：今までの開けた形と同じ（下・こちらへ）
    let dx=h.side*((t-.42)*1.0+(hs(h.i+.3)-.5)*.3),dy=-1,dz=.5+.2*hs(h.i+.6);const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const nmx=rx+dx*L*.45,nmy=ry+dy*L*.45,nmz=rz+dz*L*.45+L*.07,ntx=rx+dx*L*.94,nty=ry+dy*L*.94,ntz=rz+dz*L*.94;
    if(pmm){const k=pmm.k;mx=lerp(nmx,mx,k);my=lerp(nmy,my,k);mz=lerp(nmz,mz,k);tx=lerp(ntx,tx,k);ty=lerp(nty,ty,k);tz=lerp(ntz,tz,k);}else{mx=nmx;my=nmy;mz=nmz;tx=ntx;ty=nty;tz=ntz;}}   /* 試作13：パーマのかかった下まつげは、かかり具合の分だけ、巻いた形へ */
  else if(!e){const L=h.len*(.72+.3*hs(h.i));
    let dx=h.side*((t-.42)*1.25+(hs(h.i+.3)-.5)*.3),dy=LT.o.dy+(hs(h.i+.7)-.5)*LT.o.sp-.2*Math.abs(t-.45),dz=LT.o.dz;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const nmx=rx+dx*L*.45,nmy=ry+dy*L*.45-LT.o.sag*L,nmz=rz+dz*L*.45,ntx=rx+dx*L*.94,nty=ry+dy*L*.94,ntz=rz+dz*L*.94;
    if(pmm){const k=pmm.k;mx=lerp(nmx,mx,k);my=lerp(nmy,my,k);mz=lerp(nmz,mz,k);tx=lerp(ntx,tx,k);ty=lerp(nty,ty,k);tz=lerp(ntz,tz,k);}else{mx=nmx;my=nmy;mz=nmz;tx=ntx;ty=nty;tz=ntz;}
    if(h.cu&&!pmm){const c=h.cu,w=cuW(c);if(w>0){   /* ビューラー（段階2）：きわからこちらへ出て、上へ巻く。正面から見ると、扇のようにひらく（まつパの開けた形と同じ向きの決め方） */
      const hl=Math.hypot(dx,dz)||1,ph=(t-.5)*1.15;let e1x=lerp(dx/hl,h.side*Math.sin(ph),w),e1z=lerp(dz/hl,Math.cos(ph),w);const el=Math.hypot(e1x,e1z)||1;e1x/=el;e1z/=el;
      let ux=h.side*((t-.42)*1.2+(hs(h.i+.3)-.5)*.14)*w,uy=1;const ul=Math.hypot(ux,uy);ux/=ul;uy/=ul;
      const q=arc(Math.atan2(dy,hl)+c.r*CUO.ar,c.r*CUO.br+c.t*CUO.bt,h.len*lerp(.72+.3*hs(h.i),.9+.12*hs(h.i),w)*.94);
      mx=lerp(nmx,rx+e1x*q[0]+ux*q[1],w);my=lerp(nmy,ry+uy*q[1],w);mz=lerp(nmz,rz+e1z*q[0],w);tx=lerp(ntx,rx+e1x*q[2]+ux*q[3],w);ty=lerp(nty,ry+uy*q[3],w);tz=lerp(ntz,rz+e1z*q[2],w);}}}
  if(h.lw){const b1=face.bagAt(mx,ry-my),b2=face.bagAt(tx,ry-ty);if(b1||b2){mz+=b1*1.15;tz+=b2*1.15;}}else{const f1=face.foldAt(mx,my-ryT),f2=face.foldAt(tx,ty-ryT);if(f1||f2){mz+=f1*1.1;tz+=f2*1.1;}}   /* 涙袋を形で作っているとき（face.js の段階3の4）：下まつげのまんなかと毛先を、その下のふくらみの分だけ手前へ（ふくらみに刺さらないように。選んでいなければ 0 で、今までと同じ）。上まつげも、二重を形で作っているときは、ふちより上へ出た所を、丸みの出っぱりの分だけ手前へ */
  if(hk){mz+=hk*HOOD.cl;tz+=hk*HOOD.cl;}   /* かぶさった皮膚の手前を通す */
  if(!h.lw&&face.eye.epi){const k0=face.epiK(t),k=k0<face.EPI.hide?0:k0;if(k<1){mx=lerp(rx,mx,k);my=lerp(ry,my,k);mz=lerp(rz,mz,k);tx=lerp(rx,tx,k);ty=lerp(ry,ty,k);tz=lerp(rz,tz,k);}if(!k)aOp[o+2]=_out[1]-.004;}   /* 蒙古ひだの下にかくれる上まつげは、短く見せる（face.js の epiK。半分より短くなる毛（EPI.hide）は、根元の太い所だけが残って点に見えるので、出さない＝長さ0にして、根元ごと 4mm 奥へ沈める（aOp の z だけ。h.or はもとの根元のまま）。ひだがなければ、何もしない） */
  h.or=[rx,ry,rz];h.om=[mx,my,mz];h.ot=[tx,ty,tz];
  if(h.glu&&h.glu.ot){const c=h.glu.ot,k=.93;tx=lerp(tx,c[0],k);ty=lerp(ty,c[1],k);tz=lerp(tz,c[2],k);}
  else if(h.bun&&h.bun.ot){const c=h.bun,me=c===h,s=me?1:bunS(h,c),k=bunK(h),km=(me?1:.96)*k,B=(i,u)=>q2(c.or[i],c.om[i],c.ot[i],u);   // 目を開けたときも、束はまんなかの毛にそって1本に
    const kt=.985*k,kn=km;   /* アイメイク 段階3：束にするのは自まつげだけなので、自まつげも、まんなかの毛にしっかり寄せる（まつげサロンの「エクステの束の中の自まつげは少しだけ」はなくした）。寄り方の強さは bunK */   // 試作6：束の中の自まつげは、少しだけ寄せる（目を開けたとき、きわに濡れた短い毛が残って、密に見える）
    if(!me){tx=lerp(tx,B(0,s),kt);ty=lerp(ty,B(1,s),kt);tz=lerp(tz,B(2,s),kt);}mx=lerp(mx,B(0,s*TAU),kn);my=lerp(my,B(1,s*TAU),kn);mz=lerp(mz,B(2,s*TAU),kn);}
  else if(clingOK(h)&&h.cl.ot){const c=h.cl,s=bunS(h,c),B=(i,u)=>q2(c.or[i],c.om[i],c.ot[i],u);tx=lerp(tx,B(0,s),.25);ty=lerp(ty,B(1,s),.25);tz=lerp(tz,B(2,s),.25);mx=lerp(mx,B(0,s*.5),.3);my=lerp(my,B(1,s*.5),.3);mz=lerp(mz,B(2,s*.5),.3);}
  aDm.set([mx-h.pm.x,my-h.pm.y-_out[0],mz-h.pm.z-_out[1]],o);aDt.set([tx-h.pt.x,ty-h.pt.y-_out[0],tz-h.pt.z-_out[1]],o);}
/* 下まつげ（自まつげ）の開けた形：開けると、下まぶたといっしょに下がって、下・こちらへ向く。
   アイメイク 段階3の3：下まつげを下げる（h.dn＝0〜1、curler.js が setDown で入れる）。こちらへ出ていた分を下へ向けて、少し扇にひらく（正面から見て、長く・はっきり見える）。h.dn がなければ、今までと1点も変わらない */
const DN={dz:.03,sp:.45,bl:.03};
function openLow(h){if(!face.openMap(h.x,h.y,-1,_out))return;
  const o=h.i*3,t=face.tAt(Math.abs(h.x)),L=h.len,k=h.dn||0;aOp[o+1]=_out[0];aOp[o+2]=_out[1];
  let dx=h.side*((t-.42)*1.0+(hs(h.i+.3)-.5)*.3),dy=-1,dz=.5+.2*hs(h.i+.6);if(k>0){dx*=1+DN.sp*k;dz=lerp(dz,DN.dz+.06*hs(h.i+.6),k);}const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
  const b1=face.bagAt(h.p0.x+dx*L*.45,-dy*L*.45)*1.15,b2=face.bagAt(h.p0.x+dx*L*.94,-dy*L*.94)*1.15,bm=k>0?L*lerp(.07,DN.bl,k):L*.07;   /* 涙袋のふくらみの分だけ手前へ（上の openLash と同じ。選んでいなければ 0） */
  if(!h.bun){aDm.set([h.p0.x+dx*L*.45-h.pm.x-h.n.x*L*h.l1,h.p0.y+dy*L*.45-h.pm.y-h.n.y*L*h.l1,h.p0.z+dz*L*.45+bm-h.pm.z-h.n.z*L*h.l1+b1],o);
    aDt.set([h.p0.x+dx*L*.94-h.pt.x-h.n.x*L*h.l2,h.p0.y+dy*L*.94-h.pt.y-h.n.y*L*h.l2,h.p0.z+dz*L*.94-h.pt.z-h.n.z*L*h.l2+b2],o);}   /* 束にしていなければ、今までと同じ式のまま */
  const ox=0,oy=_out[0],oz=_out[1],nl1=L*h.l1,nl2=L*h.l2;
  /* 段階3（下まつげの束感）：目を開けたときの、根元・まんなか・毛先の場所（頂点シェーダーと同じ。aN の分も足す）。束のまんなかの毛は、これを入れておき、束の中の毛は、まんなかの毛の通り道へ寄せる（上まつげの openLash と同じ寄せ方） */
  let my,mz,tx,ty,tz,mx=h.p0.x+dx*L*.45+ox;my=h.p0.y+dy*L*.45+oy;mz=h.p0.z+dz*L*.45+bm+b1+oz;tx=h.p0.x+dx*L*.94+ox;ty=h.p0.y+dy*L*.94+oy;tz=h.p0.z+dz*L*.94+b2+oz;
  h.or=[h.p0.x+ox,h.p0.y+oy,h.p0.z+oz];h.om=[mx,my,mz];h.ot=[tx,ty,tz];
  if(!h.bun)return;
  if(h.bun.ot){const c=h.bun,me=c===h,s=me?1:bunS(h,c),k=bunK(h),kt=.985*k,kn=(me?1:.96)*k,B=(i,u)=>q2(c.or[i],c.om[i],c.ot[i],u);
    if(!me){tx=lerp(tx,B(0,s),kt);ty=lerp(ty,B(1,s),kt);tz=lerp(tz,B(2,s),kt);}mx=lerp(mx,B(0,s*TAU),kn);my=lerp(my,B(1,s*TAU),kn);mz=lerp(mz,B(2,s*TAU),kn);}
  aDm.set([mx-ox-h.pm.x-h.n.x*nl1,my-oy-h.pm.y-h.n.y*nl1,mz-oz-h.pm.z-h.n.z*nl1],o);aDt.set([tx-ox-h.pt.x-h.n.x*nl2,ty-oy-h.pt.y-h.n.y*nl2,tz-oz-h.pt.z-h.n.z*nl2],o);}
/* 段階3（下まつげの束感）：閉じた目の形も、まんなかの毛の通り道へ寄せる（place で置いたもとの形 pm0・pt0 から）。そのあと、開けた形（openLow）を作り直す */
function lowOne(h){const o=h.i*3;if(!h.pm0){h.pm0=h.pm.clone();h.pt0=h.pt.clone();}
  if(h.bun||h.lowB){h.pm.copy(h.pm0);h.pt.copy(h.pt0);
    if(h.bun){const c=h.bun,me=c===h,s=me?1:bunS(h,c),k=bunK(h),cm=c.pm0||c.pm,ct=c.pt0||c.pt,B=(u,out)=>out.set(q2(c.p0.x,cm.x,ct.x,u),q2(c.p0.y,cm.y,ct.y,u),q2(c.p0.z,cm.z,ct.z,u));
      if(!me){B(s,_bz);h.pt.lerp(_bz,.985*k);}B(s*TAU,_bz);h.pm.lerp(_bz,(me?1:.96)*k);}
    h.lowB=!!h.bun;aPm.set([h.pm.x,h.pm.y,h.pm.z],o);aPt.set([h.pt.x,h.pt.y,h.pt.z],o);}
  openLow(h);}
function lowPose(h){lowOne(h);if(h.bm&&h.bun===h)for(const m of h.bm)if(m!==h&&m.bun===h)lowOne(m);pmA.needsUpdate=ptA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=parA.needsUpdate=true;}
function openAll(first){for(const h of hairs){if(h.kind==='lash'){if(first){h.ll=true;closedLash(h);}openLash(h);}
  else if(h.kind==='lashL'){if(h.ll)openLash(h);else openLow(h);}
  else if(face.openMap(h.x,h.y,0,_out)){aOp[h.i*3+1]=_out[0];aOp[h.i*3+2]=_out[1];}}}
openAll(true);
const aDm0=aDm.slice(),aDt0=aDt.slice();   // 下まつげの、もとの開けた形（下まつエクのメニューから戻すとき）
const at=(name,arr,k)=>{const a=new THREE.InstancedBufferAttribute(arr,k);base.setAttribute(name,a);return a;};
at('aP0',aP0,3);const opA=at('aOp',aOp,3);const rkA=at('aRk',aRk,3);rkA.setUsage(THREE.DynamicDrawUsage);const dmA=at('aDm',aDm,3),dtA=at('aDt',aDt,3);const pmA=at('aPm',aPm,3),ptA=at('aPt',aPt,3);at('aN',aN,3);const colA=at('aCol',aCol,3),parA=at('aPar',aPar,4);const stA=at('aSt',aSt,1),cutA=at('aCut',aCut,1),fzA=at('aFz',aFz,1);fzA.setUsage(THREE.DynamicDrawUsage);for(const a of [pmA,ptA,stA,cutA])a.setUsage(THREE.DynamicDrawUsage);base.instanceCount=n;
const U={...face.U,uPx:{value:.001},uKey:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.3,.3,.3)}};
const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 aP0,aPm,aPt,aN,aCol,aOp,aDm,aDt,aRk;attribute vec4 aPar;attribute float aSt,aCut,aFz;uniform float uPx;varying vec3 vT,vV,vCol;varying vec3 vK;varying float vG;
  ${face.DISP}
  void main(){float t=position.x*aCut,sd=position.y,k=aSt>.5?.1:1.;vec3 d=skinDisp(aP0);
    vec3 e=aOp*uEye+vec3(0.,0.,dot(aOp,aOp)*45.*uEye*(1.-uEye));vec3 P0=aP0+e,P2=aPt+aN*aPar.z*k+e+aDt*uEye,M=aPm+aN*aPar.y*k+e+aDm*uEye,Cc=2.*M-.5*(P0+P2);float it=1.-t;
    vec3 p=it*it*P0+2.*it*t*Cc+t*t*P2+aRk*(t*(t-.5)*(t-1.))+d*(1.-.5*t);vec3 tg=normalize(2.*it*(Cc-P0)+2.*t*(P2-Cc)+aRk*(3.*t*t-3.*t+.5));   // aRk：ロッドの丸みにそうための、S字の成分（試作8）
    if(aFz>0.){float fk=aFz*smoothstep(.38,.9,position.x),fp=aP0.x*7000.+aP0.y*3000.;p+=normalize(cross(tg,aN)+vec3(1e-5))*cos(position.x*25.1327+fp*.0)*fk+aN*sin(position.x*12.566+fp)*fk*.7;}   // 試作7：チリチリ（毛先が、節ごとに折れて縮れる）
    vec4 mv=modelViewMatrix*vec4(p,1.);vec3 tv=normalize((modelViewMatrix*vec4(tg,0.)).xyz),sv=normalize(cross(tv,-mv.xyz));
    float bn=step(1.25,aPar.w),g=aPar.w-.5*bn;vG=g;float w=aPar.x*mix(1.-.9*pow(t,1.7),1.-.94*smoothstep(mix(.42,.62,bn),1.,t),step(.4,g)),wMin=1.0*(-mv.z)*uPx,fade=clamp(w/wMin,0.,1.);w=max(w,wMin);mv.xyz+=sv*sd*w*.5;
    gl_Position=projectionMatrix*mv;if(aSt>1.5)gl_Position=vec4(2.,2.,2.,1.);
    vT=tv;vV=-mv.xyz;vCol=aCol;vK=vec3(sd,fade,t);}`,
  fragmentShader:`uniform vec3 uKeyV,uKey,uAmb;varying vec3 vT,vV,vCol;varying vec3 vK;varying float vG;
  void main(){vec3 T=normalize(vT),V=normalize(vV),H=normalize(uKeyV+V);float tl=dot(T,uKeyV),th=dot(T,H);
    float sn=sqrt(max(0.,1.-th*th)),diff=sqrt(max(0.,1.-tl*tl)),spec=pow(sn,70.),sp2=pow(sn,340.),rd=sqrt(max(0.,1.-vK.x*vK.x*.85));
    vec3 col=vCol*(uAmb+uKey*diff*.85)*mix(.5,1.,rd)+spec*uKey*.12*(.25+vCol*2.);col*=mix(.5,1.,smoothstep(0.,.3,vK.z));
    col+=uKey*(spec*.022+sp2*.13*smoothstep(.5,1.,vG))*vG*rd;   // つや：エクステはうすく、コーティング剤を塗ると、ぬれた細い光が走る
    gl_FragColor=vec4(col,vK.y*mix(1.,.5,smoothstep(.7,1.,vK.z)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const mesh=new THREE.Mesh(base,mat);mesh.frustumCulled=false;mesh.renderOrder=2;
/* 試作3：まつげの影を、下まぶたの白いテープの上に落とす（動画でいちばん本物らしく見えた所）。
   影の地図は細い毛には粗すぎるので、まつげの形を、光の向きにそって根元の面（テープの高さ）へ押しつぶして、うすくぼかして描く。
   毛が面から高い所ほど、影は太く・うすくなる */
const aLash=new Float32Array(n);for(const h of hairs)if(h.kind==='lash')aLash[h.i]=1;const lashA=at('aLash',aLash,1);
const SU={uEye:face.U.uEye,uLW:{value:new THREE.Vector3(-.36,.5,.79).normalize()},uSh:{value:1}};
const shMat=new THREE.ShaderMaterial({uniforms:{...face.U,...SU},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:`attribute vec3 aP0,aPm,aPt,aN;attribute vec4 aPar;attribute float aSt,aCut,aLash;uniform vec3 uLW;uniform float uSh;varying vec2 vK;
  ${face.DISP}
  void main(){if(aLash<.5||aSt>1.5||uSh<.5||uEye>.02){gl_Position=vec4(2.,2.,2.,1.);return;}
    float t=position.x*aCut,sd=position.y;vec3 d=skinDisp(aP0);vec3 P0=aP0,P2=aPt,M=aPm,Cc=2.*M-.5*(P0+P2);float it=1.-t;
    vec3 p=it*it*P0+2.*it*t*Cc+t*t*P2;float hgt=max(0.,dot(p-P0,aN));
    float ln=max(.25,dot(uLW,aN));vec3 q=p-uLW*(hgt/ln)+aN*.00026+d;   // 光の向きにそって、根元の面へ
    vec3 tg=normalize(2.*it*(Cc-P0)+2.*t*(P2-Cc)-uLW*dot(2.*it*(Cc-P0)+2.*t*(P2-Cc),aN)/ln);vec3 sv=normalize(cross(aN,tg));
    float w=aPar.x*(1.-.6*t)*1.5+hgt*.09;q+=sv*sd*w;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);vK=vec2(sd,exp(-hgt/.0035)*(1.-.5*t));}`,
  fragmentShader:`varying vec2 vK;void main(){float a=(1.-vK.x*vK.x)*vK.y*.22;gl_FragColor=vec4(.2,.15,.12,a);}`});
const shadow=new THREE.Mesh(base,shMat);shadow.frustumCulled=false;shadow.renderOrder=1;

/* 根元のかげ（肌の絵に重ねる）。毛がなくなると、かげも消える */
let dirty=true;
function redrawShade(){const {g,c,t}=face.shade,{bx,by}=face,SK=face.BPX/6827;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.lineCap='round';
  for(const h of hairs){if(h.st===2||h.kind==='lash'||h.kind==='lashL'||h.kind==='beard'||h.kind==='nose'||h.kind==='mole')continue;const lum=h.col[0],a=(lum>.5?.2:lum>.2?.34:.5)*(h.kind==='stray'?.6:1),k=Math.min(h.st===1?.7:.42,h.cut);
    g.strokeStyle=`rgba(255,255,255,${a})`;g.lineWidth=h.w/.00013*1.5*SK;g.beginPath();g.moveTo(bx(h.x),by(h.y));g.lineTo(bx(lerp(h.x,h.tx,k)),by(lerp(h.y,h.ty,k)));g.stroke();
    g.fillStyle=`rgba(255,255,255,${a*.9})`;g.beginPath();g.arc(bx(h.x),by(h.y),1.1*SK,0,6.3);g.fill();}
  t.needsUpdate=true;dirty=false;}
function setState(h,st){if(h.st===st)return;h.st=st;aSt[h.i]=st;stA.needsUpdate=true;dirty=true;}
/* 長さ（1＝もとの長さ）と、向き */
function setCut(h,c){if(h.cut===c)return;h.cut=c;aCut[h.i]=c;cutA.needsUpdate=true;dirty=true;}
function setDir(h,dx,dy){const l=Math.hypot(dx,dy)||1;h.dx=dx/l;h.dy=dy/l;h.ang=Math.atan2(h.dy,h.dx*h.side);h.tx=h.x+h.dx*h.len*.94;h.ty=h.y+h.dy*h.len*.94;if(h.ll){pose(h);return;}place(h);pmA.needsUpdate=ptA.needsUpdate=true;dirty=true;}
function pose(h){if(h.kind==='lashL'&&!h.ll){lowPose(h);return;}closedLash(h);openLash(h);if(h.bm&&h.bun===h)for(const m of h.bm)if(m!==h&&m.bun===h){closedLash(m);openLash(m);}   /* 段階3：束のまんなかの毛の形が変わったら（ビューラー・マスカラ）、束の中の毛もいっしょに作り直す */
  if(rkDirty){rkA.needsUpdate=true;rkDirty=false;}pmA.needsUpdate=ptA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=parA.needsUpdate=true;}
let shadeT=-9;
function update(t){if(dirty&&(t==null||t<shadeT||t-shadeT>.06)){redrawShade();shadeT=t??-9;}}   // とかしているあいだは毎コマ変わるので、かげの描きなおしは間をあける
/* (x, y) にいちばん近い、抜ける毛 */
function nearest(x,y,rmax){let best=null,bd=rmax;for(const h of hairs){if(h.st===2)continue;const vx=h.tx-h.x,vy=h.ty-h.y,u=clamp(((x-h.x)*vx+(y-h.y)*vy)/(vx*vx+vy*vy),0,Math.min(.75,h.cut)),d=Math.hypot(x-(h.x+vx*u),y-(h.y+vy*u));if(d<bd){bd=d;best={h,u,d};}}return best;}
/* エクステをつける・外す（e：{len 根元から先までの長さ, curl 'J'|'C', glue 量}。null で外す） */
function look(h){if(h.len0==null){h.len0=h.len;h.w0=h.w;h.col0=h.col;}const e=h.ext,c=h.coat?1:0;const pw=h.perm&&!e&&!c;h.w=(e?(h.lw?.00013:.000165):h.w0)*(c?1.32:pw?(h.lw?1.3:1.08):1)*(h.bun?(e||c||pw?1.6:1.12):1);h.col=e?(c?[.012,.01,.012]:[.02,.017,.02]):(c?h.col0.map(v=>v*.55):pw?h.col0.map(v=>v*(h.lw?.6:.8)):h.col0);   /* 試作13：パーマのかかった下まつげは、もう少しはっきり（細くてうすい毛なので、そのままだと、かけた差が見えない） */   // 試作8-3：パーマのかかった毛は、少しうるおって見える（少し濃く、少し太く、うすいつや）
  let gl=(e?(c?1:.45):(c?.8:pw&&!h.bun?.3:0))+(h.bun&&(e||c||pw)?.5:0);   /* 段階3：束にした自まつげは、少しだけ太く見せる（つやは足さない。.4 より上にすると、先の細り方が変わる） */
  if(h.ms&&!e){const k=h.ms.k,kc=Math.min(1,k*1.5),mc=h.ms.col;h.w*=1+MS_W*k*(h.lw?1.3:1);h.col=[lerp(h.col[0],mc[0],kc),lerp(h.col[1],mc[1],kc),lerp(h.col[2],mc[2],kc)];gl=Math.max(gl,.3*k);}   /* マスカラ（アイメイク 段階2）：太く・マスカラの色に・うすいつや（つやは .4 より下＝先の細り方は自まつげのまま） */
  aCol.set(h.col,h.i*3);aPar[h.i*4]=h.w;aPar[h.i*4+3]=gl;colA.needsUpdate=parA.needsUpdate=true;}
/* マスカラ（アイメイク 段階2）：h.ms＝{k のった量 0〜1, col 色}。太さ・色・つや（look）と、上まつげは長さも少し（MS_L。形を作り直す）。k が 0 なら、もとの毛にもどす */
const MS_W=.9,MS_L=.12;
function setMascara0(h,k,col){if(h.len0==null){h.len0=h.len;h.w0=h.w;h.col0=h.col;}
  if(!(k>0)){if(!h.ms)return;h.ms=null;}else{if(!h.ms)h.ms={k:0,col:[0,0,0]};h.ms.k=k;h.ms.col[0]=col[0];h.ms.col[1]=col[1];h.ms.col[2]=col[2];}
  if(!h.ext&&h.ll){const L=h.len0*(1+MS_L*(h.ms?h.ms.k:0));if(Math.abs(L-h.len)>1e-7){h.len=L;look(h);pose(h);return;}}look(h);if(!h.ll&&h.bun)pose(h.bun);}
/* lashAt：目の開き具合 e のときの、毛の根元 R・まんなか M・毛先 T（頂点シェーダーと同じ式。道具が、毛にふれたかを見るのに使う） */
function lashAt(h,e,R,M,T){const o=h.i*3,p=h.i*4,k=h.st>.5?.1:1,b=(aOp[o]*aOp[o]+aOp[o+1]*aOp[o+1]+aOp[o+2]*aOp[o+2])*45*e*(1-e),ex=aOp[o]*e,ey=aOp[o+1]*e,ez=aOp[o+2]*e+b,a=aPar[p+1]*k,c=aPar[p+2]*k;
  R.set(aP0[o]+ex,aP0[o+1]+ey,aP0[o+2]+ez);M.set(aPm[o]+aN[o]*a+ex+aDm[o]*e,aPm[o+1]+aN[o+1]*a+ey+aDm[o+1]*e,aPm[o+2]+aN[o+2]*a+ez+aDm[o+2]*e);T.set(aPt[o]+aN[o]*c+ex+aDt[o]*e,aPt[o+1]+aN[o+1]*c+ey+aDt[o+1]*e,aPt[o+2]+aN[o+2]*c+ez+aDt[o+2]*e);}
function setExt(h,e){if(h.len0==null){h.len0=h.len;h.w0=h.w;h.col0=h.col;}
  h.ext=e||null;h.cl=null;if(e)h.len=e.len;else{h.len=h.len0;h.bun=null;h.glu=null;h.clump=false;h.coat=0;}look(h);pose(h);}
/* コーティング剤（試作5）：塗った毛は、少し太く・黒く・つやが出る。束は、塗った毛どうしでまとまる */
/* テープの下の毛は、寝かせる（上まぶたのテープから、眉やむだ毛がつき出ないように） */
function flat(h,on){aPar[h.i*4+1]=on?0:h.len*h.l1;aPar[h.i*4+2]=on?0:h.len*h.l2;parA.needsUpdate=true;}
function setFz(h,a){aFz[h.i]=a;fzA.needsUpdate=true;}
function setCoat(h,v){if(h.len0==null){h.len0=h.len;h.w0=h.w;h.col0=h.col;}h.coat=v?1:0;look(h);}
/* 束にする：h の先を、まんなかの毛 c の先へ寄せる（まんなかを先に呼ぶ） */
function bundle(h,c,k){if(h.bun&&h.bun.bm&&h.bun!==c)h.bun.bm.delete(h);h.bun=c||null;h.bk=k??1;if(c)(c.bm||(c.bm=new Set())).add(h);look(h);pose(h);}   /* bm＝その毛をまんなかにした束の毛（pose で、いっしょに作り直す） */   // c なし＝束から外す
/* ビューラー（段階2）：カールを入れる（0,0 でもとの形）。rootAt＝目の開き具合 e（uEye と同じ値）のときの、毛の根元の場所（頂点シェーダーと同じ式） */
function setCurl0(h,r,t){if(!(r>0||t>0)){if(!h.cu)return;h.cu=null;}else{if(!h.cu)h.cu={r:0,t:0};h.cu.r=r;h.cu.t=t;}pose(h);}
/* 共通の頭（2026-11-27、計画の5）：型（kata.js）と手の道具（curler.js）を両立させる。手の分は h.cuH、型の分は h.kcu。見せる形は、大きいほう（もう上がっている毛は、それ以上は上がらない）。
   マスカラも同じく、手の分 h.msH と型の分 h.kms を合わせる（量は重ねた分だけ多く、色は手の分の割合で手の色に寄る）。型をえらび直しても、手の分は残る */
function curlFix(h){const a=h.cuH,b=h.kcu;let r=0,t=0;if(a){r=a[0];t=a[1];}if(b){r=Math.max(r,b[0]);t=Math.max(t,b[1]);}setCurl0(h,r,t);}
function setCurl(h,r,t){h.cuH=r>0||t>0?[r,t]:null;curlFix(h);}
const _mc=[0,0,0];function msFix(h){const a=h.msH,b=h.kms;if(!a&&!b){setMascara0(h,0);return;}if(!b){setMascara0(h,a.k,a.col);return;}if(!a){setMascara0(h,b.k,b.col);return;}
  const k=1-(1-a.k)*(1-b.k),w=a.k/Math.max(1e-6,a.k+b.k*(1-a.k));for(let i=0;i<3;i++)_mc[i]=lerp(b.col[i],a.col[i],w);setMascara0(h,k,_mc);}
function setMascara(h,k,col){h.msH=k>0?{k,col:[col[0],col[1],col[2]]}:null;msFix(h);}
/* 型の分を入れる（cu＝[r,t] か null、ms＝[量, 色] か null） */
function setKata(h,cu,ms){h.kcu=cu?[cu[0],cu[1]]:null;h.kms=ms?{k:ms[0],col:[ms[1][0],ms[1][1],ms[1][2]]}:null;curlFix(h);msFix(h);}
function setDown(h,k){k=k>0?k:0;if((h.dn||0)===k)return;h.dn=k;if(h.ll)return;lowPose(h);if(!h.ll){const o=h.i*3;for(let j=0;j<3;j++){aDm0[o+j]=aDm[o+j];aDt0[o+j]=aDt[o+j];}}dmA.needsUpdate=dtA.needsUpdate=opA.needsUpdate=true;}
function rootAt(h,e,R){const o=h.i*3,b=(aOp[o]*aOp[o]+aOp[o+1]*aOp[o+1]+aOp[o+2]*aOp[o+2])*45*e*(1-e);return R.set(aP0[o]+aOp[o]*e,aP0[o+1]+aOp[o+1]*e,aP0[o+2]+aOp[o+2]*e+b);}
function reset(){for(const h of hairs){h.cuH=h.kcu=h.msH=h.kms=null;if(h.kind==='lashL'&&!h.ll&&(h.bun||h.bm)){h.bun=null;h.bm=null;look(h);lowPose(h);}if(h.ms)setMascara(h,0);if(h.dn)setDown(h,0);if(h.ll){h.cu=null;h.stuck=null;h.tested=false;h.part=0;h.up=0;h.sw=0;h.swv=0;h.bl=0;h.glu=null;h.bun=null;h.bm=null;h.cl=null;h.clump=false;h.lf=0;h.lfT=0;h.phi=0;h.stuck=false;h.mine=false;const pm0=h.perm;h.perm=null;if(aFz[h.i])setFz(h,0);if(h.ext)setExt(h,null);else{if(h.coat||pm0)setCoat(h,0);pose(h);}}setState(h,0);setCut(h,1);if(!h.ll&&(h.dx!==h.dx0||h.dy!==h.dy0))setDir(h,h.dx0,h.dy0);}}
const LOW=hairs.filter(h=>h.kind==='lashL');function lower(on){for(const h of LOW)aSt[h.i]=on?0:2;stA.needsUpdate=true;}   // 下まつげを描く・描かない（テープの下では描かない）
/* 下まつエク（試作11）：上まつげは、テープで上へ留める（描かない）。下まつげを、上まつげと同じ仕組み（1本ずつの形・エクステ・コーティング・束）で動かす。
   lowerMode(true) のあいだだけ、下まつげは「まつげの形」（closedLash・openLash）になる。false で、もとの形に戻す（まつエク・まつパの絵は変えない） */
const UPS=hairs.filter(h=>h.kind==='lash');function upper(on){for(const h of UPS)aSt[h.i]=on?h.st:2;stA.needsUpdate=true;}
function show(list,fn){for(const h of list)aSt[h.i]=fn(h)?h.st:2;stA.needsUpdate=true;}   /* 試作13：1本ずつ、描く・描かない（まつパで下まぶたのロッドを使うあいだ、貼っていない上まつげは、テープで留めたことにして描かない） */
let lowOn=false;
function lowerMode(on){on=!!on;if(on===lowOn)return;lowOn=on;
  for(const h of LOW){const o=h.i*3;
    if(!on){h.perm=null;h.lf=h.lfT=0;h.phi=0;aRk[o]=aRk[o+1]=aRk[o+2]=0;if(h.rk)h.rk.set(0,0,0);if(h.ext)setExt(h,null);h.glu=h.bun=h.cl=null;h.clump=false;h.part=h.up=h.sw=h.swv=h.bl=0;if(h.coat)setCoat(h,0);else if(h.len0!=null)look(h);}
    h.ll=on;aLash[h.i]=on?1:0;
    if(on)pose(h);else{place(h);aPar[h.i*4+1]=h.len*h.l1;aPar[h.i*4+2]=h.len*h.l2;for(let k=0;k<3;k++){aDm[o+k]=aDm0[o+k];aDt[o+k]=aDt0[o+k];}}}
  lashA.needsUpdate=rkA.needsUpdate=pmA.needsUpdate=ptA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=parA.needsUpdate=true;upper(true);lower(true);}
/* reopen：目の形を変えたとき（face.setLook が true を返したとき）に、目を開けたときの毛の位置と向きを作り直す。お客さまの画面（施術の前）でだけ呼ぶ */
function reopen(){openAll(false);for(const h of LOW)if(!h.ll){const o=h.i*3;for(let k=0;k<3;k++){aDm0[o+k]=aDm[o+k];aDt0[o+k]=aDt[o+k];}}opA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=true;}
/* relid：パーマで上まぶたのふちが上がったとき（face.setPerm が true を返したとき）に、目を開けたときの上まつげ・上まぶたの毛の位置を作り直す（段階1）。施術の途中でも呼べる。
   2回まわすのは、束（まんなかの毛の開けた形に寄せる）が、まんなかの毛を先に作り直してから寄るように。下まつげは、上まぶたの高さに関係しないので、さわらない */
function relid(){for(let k=0;k<2;k++)for(const h of hairs){if(h.kind==='lash')openLash(h);else if(h.kind!=='lashL'&&face.openMap(h.x,h.y,0,_out)){aOp[h.i*3+1]=_out[0];aOp[h.i*3+2]=_out[1];}}opA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=true;}
/* 共通の頭（顔ぜんぶのメイク 計画の3、2026-11-26）：根元を置きなおす。face に boundFace（surf.js）を渡したとき、つまみで形を動かしたあとに呼ぶ。
   根元・面の向きと、そこからの形（閉じた目・開けた目）を作り直す。抜いた・切った・カール・束などの状態はそのまま。2回まわすのは、束のまんなかの毛を先に作り直すため */
const p0A=base.attributes.aP0,nA=base.attributes.aN;
function rebind(){for(const h of hairs){const o=h.i*3;N(h.x,h.y,h.n);P(h.x,h.y,h.p0).addScaledVector(h.n,.00004);aP0[o]=h.p0.x;aP0[o+1]=h.p0.y;aP0[o+2]=h.p0.z;aN[o]=h.n.x;aN[o+1]=h.n.y;aN[o+2]=h.n.z;h.rf=null;if(h.pm0){h.pm0=null;h.pt0=null;}}
  for(const h of hairs)if(!h.ll)place(h);
  for(let k=0;k<2;k++)for(const h of hairs){if(h.ll){closedLash(h);openLash(h);}else if(h.kind==='lashL')lowOne(h);}
  for(const h of LOW)if(!h.ll){const o=h.i*3;for(let k=0;k<3;k++){aDm0[o+k]=aDm[o+k];aDt0[o+k]=aDt[o+k];}}
  p0A.needsUpdate=nA.needsUpdate=pmA.needsUpdate=ptA.needsUpdate=dmA.needsUpdate=dtA.needsUpdate=opA.needsUpdate=parA.needsUpdate=rkA.needsUpdate=true;dirty=true;}
p0A.setUsage(THREE.DynamicDrawUsage);nA.setUsage(THREE.DynamicDrawUsage);
return {types:{brow:BK,lash:LK},rebind,setKata,curlFix,msFix,mesh,shadow,SU,hairs,U,lower,upper,show,lowerMode,reopen,relid,setCurl,setDown,rootAt,setMascara,lashAt,setOver:f=>{overFn=f||null;},setState,setCut,setDir,setExt,setCoat,setFz,look,setRod:f=>{rodFn=f;rodVer++;},flat,bundle,pose,calcLash,update,nearest,reset,count:k=>hairs.filter(h=>k==null||h.st===k).length};
}
