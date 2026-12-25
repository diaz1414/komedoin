/* 共通の頭：眉（顔ぜんぶのメイク 計画の3、2026-11-26〜）
   眉毛サロンの hairs.js（本番 main、2026-11-26 の版）の「眉・むだ毛」だけを写したもの。まつげ・ひげ・鼻毛は入れない（まつげは eye/hairs.js）。
   眉毛サロンを直しても、こちらは変わらない。ほしい直しは、手で持ってくる。
   ちがう所：
   - face には boundFace（surf.js）を渡す。毛の根元は新しい頭の網に結ばれていて、つまみで形を動かしたら rebind() で置きなおす（抜いた・切った・とかした状態はそのまま）
   - 根元のかげは、この中の絵（shade。今の顔の正面の場所で描く）に描く。新しい肌（skin.js の material の salon）が読む
   - 下書きのペン（眉毛サロンの tPen）は入れない。眉ペンはメイクの層（makeup.js の browpen）
   - 眉の型に「眉なし」（アイメイクの none）を足した
   眉毛サロンの決まり：
   - 眉頭の毛は上向き。眉の中ほどでは、上のふちの毛は外下へ、下のふちの毛は外上へ流れて、まんなかの筋で合わさる。眉尻は外下へ
   - 毛は肌から20〜30度で出て、すぐ寝る。長さは眉頭5〜7mm、中ほど6〜9mm、眉尻4〜5mm。太さは0.1mm前後、先へ細くなる
   - 手入れをしていない眉は、まぶたの上・眉の上・眉間・こめかみ側に、細くて短い毛がまばらに生える
   - 部長は白髪まじり。ときどき、長くて向きのそろわない白い毛が飛び出す
   spine＝まんなかの筋／half＝太さの半分／n＝片側の本数／halfK・lenK・wK＝太さ・毛の長さ・毛の太さの倍率／noise＝向きのばらつき／vmax＝ふちからはみ出す量／wild＝飛び出した長い毛の割合
   stray＝むだ毛の本数（まぶたの上・眉の上・こめかみ・眉間）／strayLen＝むだ毛の長さの倍率／tint＝黒い毛の色の倍率（白髪・グレーの毛にはかけない）／l1＝根元の立ち上がり
   gap＝まばらにする強さ／bridge＝眉間のつながる毛の本数／regrow＝片側の、生え直しの短い毛の本数 */
const SP0=[[.012,.0186],[.016,.0212],[.022,.0236],[.03,.0254],[.038,.026],[.045,.0248],[.051,.0222],[.056,.019],[.06,.016]],HF0=[[.012,.003],[.016,.005],[.022,.0056],[.032,.0052],[.041,.0042],[.049,.003],[.055,.0017],[.06,.0008]];
export const BROWS={
  std:{name:'ふつう',share:'眉'},
  bosa:{name:'ボサボサ',share:'ボサボサの眉',n:650,halfK:1.2,lenK:1.2,noise:.32,vmax:1.32,wild:.08,stray:[150,92,40,70],strayLen:1.3},
  gou:{name:'剛毛',share:'剛毛の眉',n:620,halfK:1.12,lenK:1.32,wK:1.5,l1:[.26,.44],noise:.2,vmax:1.22,wild:.06,tint:[.78,.78,.78],stray:[84,48,24,56],strayLen:1.15,strayW:1.4},
  tsuna:{name:'つながり',share:'つながり眉',n:580,halfK:1.08,stray:[62,34,20,30],bridge:170},
  futo:{name:'太眉',share:'太眉',n:820,halfK:1.5,lenK:1.06,stray:[66,38,22,48]},
  heikou:{name:'平行',share:'平行眉',spine:[[.012,.0195],[.016,.0205],[.022,.021],[.03,.0213],[.038,.0215],[.045,.021],[.05,.0198],[.055,.018],[.06,.0158]],
    half:[[.012,.0034],[.016,.0046],[.022,.005],[.032,.005],[.041,.0047],[.048,.0038],[.054,.0022],[.06,.0009]],n:540,lenK:.95,noise:.1,stray:[50,28,16,36]},
  arch:{name:'アーチ',share:'アーチ眉',spine:[[.012,.0172],[.016,.0198],[.022,.0228],[.03,.0262],[.037,.0283],[.043,.0284],[.049,.0262],[.055,.0215],[.06,.0168]],
    half:[[.012,.0028],[.016,.0044],[.022,.0048],[.032,.0045],[.041,.0038],[.049,.0026],[.055,.0015],[.06,.0007]],n:470,stray:[56,30,18,40]},
  agari:{name:'上がり',share:'上がり眉',spine:[[.012,.0166],[.016,.0182],[.022,.0204],[.03,.0232],[.038,.0258],[.045,.0278],[.05,.0286],[.055,.0276],[.06,.0255]],
    half:[[.012,.0034],[.016,.0049],[.022,.0054],[.032,.005],[.041,.0042],[.049,.003],[.055,.0017],[.06,.0008]]},
  sagari:{name:'下がり',share:'下がり眉',spine:[[.012,.0232],[.016,.0242],[.021,.0246],[.027,.0242],[.034,.0228],[.041,.0205],[.047,.0178],[.053,.0143],[.06,.0102]],
    half:[[.012,.003],[.016,.0047],[.022,.0052],[.032,.005],[.041,.0043],[.049,.0032],[.055,.0019],[.06,.0009]],stray:[40,34,20,44]},
  hoso:{name:'細眉',share:'細眉',spine:[[.0135,.0192],[.018,.0222],[.024,.025],[.031,.0272],[.038,.0283],[.044,.0275],[.05,.0246],[.055,.0206],[.059,.0168]],
    half:[[.0135,.0016],[.018,.002],[.024,.002],[.032,.0019],[.041,.0017],[.048,.0013],[.054,.0008],[.059,.0004]],n:240,lenK:.82,noise:.07,vmax:.95,wild:0,regrow:240,stray:[40,24,14,30]},
  usui:{name:'薄い',share:'薄い眉',n:300,halfK:.95,lenK:.84,wK:.66,tint:[1.9,1.7,1.55],gap:.5,wild:0,stray:[28,16,10,22],strayLen:.8},
  neat:{name:'整った',share:'整った眉',n:470,halfK:.8,lenK:.76,noise:.06,vmax:.9,wild:0,stray:[4,2,2,0],strayLen:.8},
  none:{name:'眉なし',share:'眉のない顔',n:0,stray:[0,0,0,0],wild:0}};   /* 眉なし（アイメイクの none）：毛を生やさない。眉ペンで描く人に */
export const BROW_KEYS=Object.keys(BROWS);
/* 眉の色（眉毛サロンと同じ）。眉のまわりの毛（眉・むだ毛）だけ変える。c＝毛の色（光の計算の値＝リニア） */
export const BROW_COL={ji:{name:'地毛',share:''},cha:{name:'茶色',share:'茶色の',c:[.0802,.0369,.0194]},akacha:{name:'明るい茶色',share:'明るい茶色の',c:[.2159,.107,.0578]},
  kin:{name:'金髪',share:'金色の',c:[.491,.3231,.162]},gray:{name:'グレー',share:'グレーの',c:[.1878,.1746,.1559],w:[.6105,.5776,.5271],mix:.5}};
/* 好きな色（計画の6の3-A、2026-11-28、作者の決まり：色をえらべる所はぜんぶ色の板）：BROW_COL の名前のほかに '#rrggbb' もわたせる。
   毛の色は、見本の色（sRGB）をリニアにしたもの（茶色・明るい茶色・金髪の c も、見本の色をリニアにした値と同じ） */
const hexOK=h=>/^#[0-9a-f]{6}$/i.test(h||''),lin1=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
export const browColOf=ck=>BROW_COL[ck]||(hexOK(ck)?{name:'つくった色',share:'',c:[1,3,5].map(i=>lin1(parseInt(ck.slice(i,i+2),16)))}:null);
/* 眉の位置（眉毛サロンと同じ）。dy＝上下にずらす量（m）。眉尻へ行くほど3割ゆるめる */
export const BROW_POS={near:{name:'目に近い',share:'目に近い',dy:-.0075},mid:{name:'ふつう',share:'',dy:0},high:{name:'高め',share:'高い位置の',dy:.004}};
/* お客さまのふだんの眉（眉毛サロンの BROW0） */
export const BROW0={senpai:'heikou',shin:'std',boss:'std'};
export function createBrows(THREE,face,opt={}){
const {P,N,lidY,rr,seed,who}=face,PI=Math.PI,V3=THREE.Vector3,SEN=who==='senpai',BOSS=who!=='shin'&&!SEN;
const WH=BOSS?.13:0,MD=BOSS?.2:SEN?.03:.07;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const pl=pts=>x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const a=pts[i],b=pts[i+1];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1));};
const DARK=[.055,.045,.04],MID=[.2,.185,.17],WHITE=[.66,.65,.62];
const U={...face.U,uPx:{value:.001},uKey:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.3,.3,.3)}};
const MAT=makeMat();
/* 根元のかげ：今の顔の正面の場所（face.bx・by）で描く絵。新しい肌が読む */
const shade=(()=>{const c=document.createElement('canvas');c.width=face.BW;c.height=face.BH;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return {c,g,t};})();
function build(BK,POS,COL){
const BR=Object.assign({spine:SP0,half:HF0,n:520,halfK:1,lenK:1,wK:1,noise:.13,vmax:1.12,wild:BOSS?.03:SEN?.004:.012,stray:[62,34,20,44],strayLen:1,strayW:1,tint:null,l1:null,gap:0,bridge:0,regrow:0},BROWS[BK]);
if(SEN){BR.halfK*=.82;BR.n=Math.round(BR.n*.85);}
const DY=(BROW_POS[POS]||BROW_POS.mid).dy,dyAt=ax=>DY*(1-.3*sstep(.045,.06,ax)),SP1=pl(BR.spine);
const FLOOR=ax=>lidY(ax)+.0125-.7*Math.max(0,ax-.043),smax=(a,b)=>{const d=a-b;return (a+b+Math.sqrt(d*d+1.44e-6))/2;};
const SPINE=DY?ax=>smax(SP1(ax)+dyAt(ax),FLOOR(ax)):SP1,HALF0=pl(BR.half),HALF=BR.halfK===1?HALF0:ax=>HALF0(ax)*BR.halfK,HMAX=Math.max(...BR.half.map(q=>q[1]))*BR.halfK;
const X0=BR.spine[0][0],X1=BR.spine[BR.spine.length-1][0],XS=X1-X0;
const SPs0=pl(SP0),SPs=DY?ax=>SPs0(ax)+dyAt(ax):SPs0,HFs=pl(HF0);
const holes=(side,ax)=>{const a=Math.sin(ax*930+side*1.7+.4)*Math.sin(ax*377+side*.9+2.1);return clamp(.5+.8*a,0,1);};
const hairs=[];
function add(side,ax,y,ang,len,o={}){const h={i:hairs.length,side,x:side*ax*(SEN&&(!o.kind||o.kind==='stray')?.95:1),y,ang,len,w:o.w||rr(.00011,.00015),kind:o.kind||'brow',st:0,l1:o.l1??rr(.14,.26),l2:o.l2??rr(.02,.1),curl:o.curl??rr(-.07,.07)};
  const u=rr();h.col=o.col||(u<(o.white??WH)?WHITE:u<(o.white??WH)+(o.mid??MD)?MID:DARK).map(c=>clamp(c*rr(.75,1.25),0,1));if(h.col[0]>.5&&!o.w)h.w*=1.2;
  h.dx=Math.cos(ang)*side;h.dy=Math.sin(ang);h.tx=h.x+h.dx*len*.94;h.ty=h.y+h.dy*len*.94;h.cut=1;h.dx0=h.dx;h.dy0=h.dy;hairs.push(h);return h;}
function look(h,wK,stray){if(wK!==1)h.w*=wK;if(BR.tint&&h.col[0]<.3)h.col=h.col.map((c,i)=>clamp(c*BR.tint[i],0,1));if(BR.l1&&!stray)h.l1=rr(BR.l1[0],BR.l1[1]);return h;}
seed(0xB70E5);
for(const side of [-1,1]){
  for(let k=0;k<BR.n;k++){let ax;do{ax=rr(X0,X1);}while(rr()>HALF(ax)/HMAX+.06||(BR.gap&&rr()<BR.gap*holes(side,ax)));
    const v=clamp((rr()+rr()+rr()-1.5)/1.5*1.3,-BR.vmax,BR.vmax),t=(ax-X0)/XS,y=SPINE(ax)+v*HALF(ax);
    const phi=Math.atan2(SPINE(ax+.002)-SPINE(ax-.002),.004),flow=phi-.42*v,head=1.5-.5*v*.3;
    let ang=lerp(head,flow,sstep(.02,.3,t))+rr(-BR.noise,BR.noise),len=lerp(.0056,.0082,sstep(0,.35,t))*lerp(1,.6,sstep(.6,1,t))*rr(.75,1.2)*BR.lenK,o={},wild=false;
    if(rr()<BR.wild){wild=true;ang+=rr(-.7,.7);len*=rr(1.3,1.75);o={col:(BOSS?WHITE:DARK).map(c=>c*rr(.9,1.15)),l1:rr(.25,.42),l2:rr(.1,.3),curl:rr(-.2,.2),w:.00017};}
    const h=add(side,ax,y,ang,len,o);if(!wild)look(h,BR.wK);}
  for(let k=0;k<BR.stray[0];k++){const ax=rr(.015,.058),lo=lidY(ax)+.0085+.004*Math.sin(PI*clamp((ax-.019)/.027,0,1)),hi=SPINE(ax)-HALF(ax)-.0004;if(hi-lo<.0008)continue;
    look(add(side,ax,lerp(hi,lo,Math.pow(rr(),1.7)),rr(.15,.95),rr(.0024,.0046)*BR.strayLen,{kind:'stray',w:rr(.00007,.0001),white:WH,mid:MD+.1,l1:rr(.1,.2)}),BR.strayW,true);}
  for(let k=0;k<BR.stray[1];k++){const ax=rr(.014,.058),y=SPINE(ax)+HALF(ax)+.0003+.0065*Math.pow(rr(),1.8);look(add(side,ax,y,rr(-.5,.35),rr(.002,.004)*BR.strayLen,{kind:'stray',w:rr(.00006,.00009),white:WH,mid:MD+.2,l1:rr(.08,.18)}),BR.strayW,true);}
  for(let k=0;k<BR.stray[2];k++){const ax=rr(.057,.069),y=lerp(.008,.021,rr())-(ax-.057)*.5;look(add(side,ax,y,rr(-.9,-.2),rr(.002,.0042)*BR.strayLen,{kind:'stray',w:rr(.00006,.00009),white:WH,mid:MD+.2}),BR.strayW,true);}
  for(let k=0;k<BR.regrow;k++){const ax=rr(.012,.06),y=SPs(ax)+rr(-1.1,1.1)*HFs(ax);if(Math.abs(y-SPINE(ax))<HALF(ax)*.9)continue;
    const t=(ax-.012)/.048,flow=lerp(1.45,-.35,sstep(.05,.95,t));look(add(side,ax,y,flow+rr(-.9,.9),rr(.0007,.0022),{kind:'stray',w:rr(.00008,.00012),l1:rr(.26,.42),l2:rr(.15,.4),mid:MD+.05}),1,true);}
}
for(let k=0;k<BR.stray[3];k++){const side=rr()<.5?-1:1,ax=rr(0,.0125),y=rr(.011,.031)-ax*.25;look(add(side,ax,y,lerp(1.57,.85,ax/.0125)+rr(-.35,.35),rr(.0028,.0056)*BR.strayLen,{kind:'stray',w:rr(.00007,.00011),white:WH,mid:MD+.1}),BR.strayW,true);}
for(let k=0;k<BR.bridge;k++){const side=rr()<.5?-1:1,ax=rr(0,X0+.002),q=ax/(X0+.002),hw=lerp(.0024,HALF(X0)*.95,q*q),y=lerp(SPINE(X0)-.0012,SPINE(X0),q)+(rr()+rr()-1)*hw;
  look(add(side,ax,y,lerp(1.5,1.25,q)+rr(-.3,.3),rr(.0034,.0062)*lerp(.8,1,q)*BR.lenK,{kind:'stray',w:rr(.0001,.00014),l1:rr(.14,.26)}),BR.wK,true);}
if(SEN)for(const h of hairs){if(h.kind==='brow')h.w*=.8;if(h.col[0]<.3)h.col=h.col.map((c,i)=>clamp(c*[1.6,1.35,1.18][i],0,1));}
for(const h of hairs)h.col0=h.col;
const hsh=k=>{const v=Math.sin(k*127.1+7.7)*43758.5453;return v-Math.floor(v);};
function tint(h,ck){const C2=browColOf(ck);if(!C2||!C2.c){h.col=h.col0;return;}const base=C2.mix&&hsh(h.i+.31)<C2.mix?C2.w:C2.c,v=.82+.36*hsh(h.i);h.col=base.map(c=>clamp(c*v,0,1));}
for(const h of hairs)tint(h,COL);
/* ===== 1本ごとの形を、まとめて描く ===== */
const n=Math.max(1,hairs.length),SEG=8,base=new THREE.InstancedBufferGeometry();
{const p=[],idx=[];for(let i=0;i<=SEG;i++){p.push(i/SEG,-1,0,i/SEG,1,0);}for(let i=0;i<SEG;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}base.setAttribute('position',new THREE.Float32BufferAttribute(p,3));base.setIndex(idx);}
const aP0=new Float32Array(n*3),aPm=new Float32Array(n*3),aPt=new Float32Array(n*3),aN=new Float32Array(n*3),aCol=new Float32Array(n*3),aPar=new Float32Array(n*4),aSt=new Float32Array(n),aCut=new Float32Array(n).fill(1),aOp=new Float32Array(n*3);
if(!hairs.length)aSt[0]=2;
const _p=new V3(),_d3=new V3(),_b=new V3();
function place(h){const o=h.i*3;P(h.tx,h.ty,_p);aPt.set([_p.x,_p.y,_p.z],o);h.pt.copy(_p);
  _d3.copy(h.pt).sub(h.p0).normalize();_b.crossVectors(h.n,_d3);P(h.x+h.dx*h.len*.45,h.y+h.dy*h.len*.45,_p).addScaledVector(_b,h.len*h.curl);aPm.set([_p.x,_p.y,_p.z],o);h.pm.copy(_p);}
function root(h){const o=h.i*3;N(h.x,h.y,h.n);P(h.x,h.y,h.p0).addScaledVector(h.n,.00004);aP0.set([h.p0.x,h.p0.y,h.p0.z],o);aN.set([h.n.x,h.n.y,h.n.z],o);}
for(const h of hairs){const o=h.i*3;h.p0=new V3();h.n=new V3();h.pt=new V3();h.pm=new V3();root(h);place(h);aCol.set(h.col,o);aPar.set([h.w,h.len*h.l1,h.len*h.l2,rr()],h.i*4);}
{const out=[0,0];for(const h of hairs){const o=h.i*3;if(face.openMap(h.x,h.y,0,out)){aOp[o+1]=out[0];aOp[o+2]=out[1];}}}
const at=(name,arr,k)=>{const a=new THREE.InstancedBufferAttribute(arr,k);base.setAttribute(name,a);return a;};
const p0A=at('aP0',aP0,3);at('aOp',aOp,3);const pmA=at('aPm',aPm,3),ptA=at('aPt',aPt,3),nA=at('aN',aN,3);const colA=at('aCol',aCol,3),parA=at('aPar',aPar,4);parA.setUsage(THREE.DynamicDrawUsage);const stA=at('aSt',aSt,1),cutA=at('aCut',aCut,1);for(const a of [pmA,ptA,stA,cutA,colA,p0A,nA])a.setUsage(THREE.DynamicDrawUsage);base.instanceCount=n;
const mesh=new THREE.Mesh(base,MAT);mesh.frustumCulled=false;mesh.renderOrder=2;
let dirty=true;
function redrawShade(){const {g,c,t}=shade,{bx,by}=face,SK=face.BPX/6827;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.lineCap='round';
  for(const h of hairs){if(h.st===2)continue;const lum=h.col[0],a=(lum>.5?.2:lum>.2?.34:.5)*(h.kind==='stray'?.6:1),k=Math.min(h.st===1?.7:.42,h.cut);
    g.strokeStyle=`rgba(255,255,255,${a})`;g.lineWidth=h.w/.00013*1.5*SK;g.beginPath();g.moveTo(bx(h.x),by(h.y));g.lineTo(bx(lerp(h.x,h.tx,k)),by(lerp(h.y,h.ty,k)));g.stroke();
    g.fillStyle=`rgba(255,255,255,${a*.9})`;g.beginPath();g.arc(bx(h.x),by(h.y),1.1*SK,0,6.3);g.fill();}
  t.needsUpdate=true;dirty=false;}
function setState(h,st){if(h.st===st)return;h.st=st;aSt[h.i]=st;stA.needsUpdate=true;dirty=true;}
function shave(h,c){if(h.st===2||h.shv)return false;h.shv=1;setCut(h,c);return true;}
function unshave(h,c){h.shv=0;setCut(h,c);}
function setCut(h,c){if(h.cut===c)return;h.cut=c;aCut[h.i]=c;cutA.needsUpdate=true;dirty=true;}
function setDir(h,dx,dy){let l=Math.hypot(dx,dy)||1;if(Math.abs(l-1)<1e-12)l=1;   /* もう長さ1の向き（ここまで保存のもどし・reset の dx0）は、そのまま使う（割ると、いちばん下のけたがずれることがある） */
  h.dx=dx/l;h.dy=dy/l;h.ang=Math.atan2(h.dy,h.dx*h.side);h.tx=h.x+h.dx*h.len*.94;h.ty=h.y+h.dy*h.len*.94;place(h);pmA.needsUpdate=ptA.needsUpdate=true;dirty=true;}
/* つまみで形を動かしたあと：根元・面の向き・通り道を、いまの形で置きなおす */
function rebind(){for(const h of hairs){root(h);place(h);}p0A.needsUpdate=nA.needsUpdate=pmA.needsUpdate=ptA.needsUpdate=true;}
let shadeT=-9;
function update(t){if(dirty&&(t==null||t<shadeT||t-shadeT>.06)){redrawShade();shadeT=t??-9;}}
function nearest(x,y,rmax){let best=null,bd=rmax;for(const h of hairs){if(h.st===2)continue;const vx=h.tx-h.x,vy=h.ty-h.y,u=clamp(((x-h.x)*vx+(y-h.y)*vy)/(vx*vx+vy*vy),0,Math.min(.75,h.cut)),d=Math.hypot(x-(h.x+vx*u),y-(h.y+vy*u));if(d<bd){bd=d;best={h,u,d};}}return best;}
let COLk=COL;
function setCol(ck){if(ck===COLk||!browColOf(ck))return false;COLk=ck;for(const h of hairs){tint(h,ck);aCol.set(h.col,h.i*3);if(h.bms)bmsLook(h);}colA.needsUpdate=true;dirty=true;return true;}
/* 眉マスカラ（2026-11-27、計画の5。アイメイク本番の hairs.js の h.bms と同じ見た目）：h.bms＝{k のった量 0〜1, col 色}。なでた毛だけ、マスカラの色に・少し太く。k が 0 なら、もとの毛にもどす。
   毛の色（setCol）を変えても、のせた分は残る。眉の型を変えると、毛ごと生えかわるので消える */
function bmsLook(h){const o=h.i*3;if(!h.bms){aCol.set(h.col,o);aPar[h.i*4]=h.w;}else{const k=h.bms.k,kc=Math.min(1,k*1.3),c=h.bms.col;aCol[o]=lerp(h.col[0],c[0],kc);aCol[o+1]=lerp(h.col[1],c[1],kc);aCol[o+2]=lerp(h.col[2],c[2],kc);aPar[h.i*4]=h.w*(1+.18*k);}colA.needsUpdate=parA.needsUpdate=true;}
function setBrowMas(h,k,col){if(!(k>0)){if(!h.bms)return;h.bms=null;}else{if(!h.bms)h.bms={k:0,col:[0,0,0]};h.bms.k=k;h.bms.col[0]=col[0];h.bms.col[1]=col[1];h.bms.col[2]=col[2];}bmsLook(h);}
function reset(){for(const h of hairs){h.shv=0;setState(h,0);setCut(h,1);if(h.dx!==h.dx0||h.dy!==h.dy0)setDir(h,h.dx0,h.dy0);}}
return {key:BK,pos:POS,get col(){return COLk;},setCol,setBrowMas,mesh,hairs,setState,shave,unshave,setCut,setDir,update,nearest,reset,rebind,count:k=>hairs.filter(h=>k==null||h.st===k).length};
}
function makeMat(){return new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 aP0,aPm,aPt,aN,aCol,aOp;attribute vec4 aPar;attribute float aSt,aCut;uniform float uPx;varying vec3 vT,vV,vCol;varying vec3 vK;
  ${face.DISP}
  void main(){float t=position.x*aCut,sd=position.y,k=aSt>.5?.1:1.;vec3 d=skinDisp(aP0);
    vec3 e=aOp*uEye+vec3(0.,0.,dot(aOp,aOp)*45.*uEye*(1.-uEye));vec3 P0=aP0+e,P2=aPt+aN*aPar.z*k+e,M=aPm+aN*aPar.y*k+e,Cc=2.*M-.5*(P0+P2);float it=1.-t;
    vec3 p=it*it*P0+2.*it*t*Cc+t*t*P2+d*(1.-.5*t);vec3 tg=normalize(2.*it*(Cc-P0)+2.*t*(P2-Cc));
    vec4 mv=modelViewMatrix*vec4(p,1.);vec3 tv=normalize((modelViewMatrix*vec4(tg,0.)).xyz),sv=normalize(cross(tv,-mv.xyz));
    float w=aPar.x*(1.-.9*pow(t,2.2)),wMin=1.0*(-mv.z)*uPx,fade=clamp(w/wMin,0.,1.);w=max(w,wMin);mv.xyz+=sv*sd*w*.5;
    gl_Position=projectionMatrix*mv;if(aSt>1.5)gl_Position=vec4(2.,2.,2.,1.);
    vT=tv;vV=-mv.xyz;vCol=aCol;vK=vec3(sd,fade,t);}`,
  fragmentShader:`uniform vec3 uKeyV,uKey,uAmb;varying vec3 vT,vV,vCol;varying vec3 vK;
  void main(){vec3 T=normalize(vT),V=normalize(vV),H=normalize(uKeyV+V);float tl=dot(T,uKeyV),th=dot(T,H);
    float diff=sqrt(max(0.,1.-tl*tl)),spec=pow(sqrt(max(0.,1.-th*th)),70.),rd=sqrt(max(0.,1.-vK.x*vK.x*.85));
    vec3 col=vCol*(uAmb+uKey*diff*.85)*mix(.5,1.,rd)+spec*uKey*.12*(.25+vCol*2.);col*=mix(.5,1.,smoothstep(0.,.3,vK.z));
    gl_FragColor=vec4(col,vK.y);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});}
/* 眉の型を変えても、同じ入れ物のまま中身だけ入れかわる */
const grp=new THREE.Group();let B=build(BROWS[opt.brow]?opt.brow:(BROW0[who]||'std'),BROW_POS[opt.pos]?opt.pos:'mid',browColOf(opt.col)?opt.col:'ji');grp.add(B.mesh);
function setBrow(k,p=B.pos){if(!BROWS[k]||!BROW_POS[p]||(k===B.key&&p===B.pos))return false;const old=B;B=build(k,p,B.col);grp.remove(old.mesh);old.mesh.geometry.dispose();grp.add(B.mesh);B.update(null);return true;}
return {mesh:grp,U,shade,get hairs(){return B.hairs;},get brow(){return B.key;},get pos(){return B.pos;},get col(){return B.col;},setBrow,setCol:c=>B.setCol(c),setBrowMas:(h,k,c)=>B.setBrowMas(h,k,c),setState:(h,s)=>B.setState(h,s),shave:(h,c)=>B.shave(h,c),unshave:(h,s)=>B.unshave(h,s),setCut:(h,c)=>B.setCut(h,c),setDir:(h,x,y)=>B.setDir(h,x,y),
  update:t=>B.update(t),nearest:(x,y,r)=>B.nearest(x,y,r),reset:()=>B.reset(),rebind:()=>B.rebind(),count:k=>B.count(k)};
}
