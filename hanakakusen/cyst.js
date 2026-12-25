/* 鼻の角栓除去：粉瘤（技術試作1、2026-12-19、枝 hanakakusen-cyst-b）。粉瘤摘出（枝 funryu-prototype の public/funryu/cyst.js）を写して、いまの角栓除去に合わせて作り直したもの
   使うときだけ読む（main.js の cystLoad。#cyst1 のない人・部長でない人・「粉瘤　なし」の人は読まない）。

   ■ 考え方（粉瘤摘出と同じ）：粉瘤のための座標（原点 C＝粉瘤のまんなかの肌、x・y＝肌の面、+z＝肌の外向き N）を1つ決めて、
     肌の高さを「もとの肌の高さ（格子 BH）＋変形 D(x,y)」で持つ。肌の網・重ねる絵（黒い点・赤み・血）・穴の中は、ぜんぶこの高さを読む。

   ■ 角栓除去の「押すと沈む肌」との組み合わせ方（ここが粉瘤摘出とちがう）
     角栓除去は、沈みを頂点シェーダーで足している（skin.js の PRESS_N を main.js の ringPatch が輪の形に入れかえた式。plugs.js の pressGL も同じ式）。
     粉瘤のまわりの点（ids、半径 27mm・約860点）だけ、その沈みを「こちら（CPU）で同じ式を計算して、点の位置と向きに書きこむ」形に切りかえる：
       - その点の aSoft（シェーダーが読むやわらかさ）を 0 にする → シェーダーは沈めない（二重に沈まない）
       - 本当のやわらかさ（soft）で、シェーダーと同じ式（輪の沈み・横への引っぱり・面の向きのかたむき）を skinUpdate が計算して足す
     まわりの点（シェーダーが沈める）と式が同じなので、さかい目に段はできない。重ねる絵は肌の三角形に結んであるので、沈んだ肌にそのままついてくる（欠けない）。
     穴の中・道具が読む高さ（surf）にも、同じ沈みを粉瘤の面の向きで足してある（pressAt）。

   ■ 道具がめりこまないように：main.js の道具は、肌の形を P.base・P.A.normal（もとの形の配列）から読む。
     ここに「道具で押した沈みをのぞいた、いまの粉瘤の形」（ふくらみ・しぼみ・穴のまわり）を書きこむ（live）。押した沈みまで入れると、道具が自分のへこみにもう一度沈む。
     毛穴・白ニキビを置くときは、動かす前の形（base＝main.js の P.base0）を使う（ほかの毛穴の場所・乱数が変わらないように）。

   ■ 共通の頭のファイルは変えない。網の並び（指紋 adcc4f2f-38237-37514）は同じ。動かすのは点の位置・向きと aSoft の中身だけ。off() で、ぜんぶもとにもどる。 */
export const RH=.0025;   /* パンチの穴の半径（5mm のパンチ） */
/* 置ける場所（2026-12-20、作者の声「1個じゃ寂しい。おでこ・反対のほお・あごも、えらべるように」）。正面から見た x・y（m）。画面の右＝部長の左のほお（粉瘤摘出と同じ場所）。
   決め方：部長の頭で、まわり 18mm に目・くちびる・眉・髪・ターバン・ほくろがなく、肌の向きが裏返らない所。場所どうしは 54mm 以上はなす（それぞれ半径 27mm の点を動かすので、重なると取り合いになる）
   名前は本番のスマホに覚える（kakusen_cyst_at）ので、変えない。足すときは CYST_MAX も */
export const CYST_SITES={chkr:[.047,-.05],chkl:[-.05,-.06],fore:[-.016,.049],chin:[.012,-.094]},CYST_MAX=4;
export const CLEAR_R=.02;   /* このまわりの毛穴・白ニキビは、粉瘤があるときだけどける（重ねる絵の広さ 17mm＋ふち） */
/* 縫う（技術試作3の4）：穴を、SEW.ld の向きの1本の線に閉じる。st.cl＝3針それぞれの寄った量（0〜1。SEW.at の場所。まんなか → 両はし）
   穴の形：線にそった場所 lx での半分の幅 w(lx)＝円の幅 × Π(1−寄った量)。線の長さは、寄せるほど少しのびる（A）。肌の点も、線へ向かって寄せる（cloD） */
export const SEW={ld:[Math.cos(-.88),Math.sin(-.88)],at:[0,-.0021,.0021],s:.0015};
/* 粉瘤どうしで分けあうもの（肌の網は1つなので）：肌のやわらかさの写し・動いた分・かげの材質・肌の材質に足す数字（場所の数だけの並び）。1回だけ作る */
export function createCystShared(THREE,{geo,soft,T}){
  const sa=geo.attributes.aSoft,softArr=new Float32Array(soft),offA=new THREE.BufferAttribute(new Float32Array(T.nv*3),3);offA.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aCyOff',offA);if(sa)sa.array=softArr;
  const depthMat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});depthMat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec3 aCyOff;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed-=aCyOff;');};
  const L=f=>({value:Array.from({length:CYST_MAX},f)}),V3=()=>new THREE.Vector3();
  const HU={uCyHoleV:L(()=>new THREE.Vector4()),uCyHoleAx:L(()=>new THREE.Vector3(0,0,1)),uCyC:L(V3),uCyTx:L(()=>new THREE.Vector3(1,0,0)),uCyTy:L(()=>new THREE.Vector3(0,1,0)),uCyDome:L(()=>new THREE.Vector4()),uCyCl:L(V3)};   /* uCyDome＝(高さ, 半径, 0, あり) */
  /* 肌の材質に、穴（描かない所）を足す。絵（テクスチャ）は足さない（数字だけ）。もとの式が変わっていたら、何もしない（穴の上に肌が残るだけで、止まらない） */
  function patch(mat){if(mat.userData.cyPatched)return mat;mat.userData.cyPatched=1;const ob=mat.onBeforeCompile,ck=mat.customProgramCacheKey,key='#include <clipping_planes_fragment>',nk='#include <normal_fragment_begin>',sk='worldPosition.xyz-=(modelMatrix*vec4(prOff,0.)).xyz;',NC=CYST_MAX;
    mat.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);Object.assign(sh.uniforms,HU);
      if(sh.vertexShader.includes(sk))sh.vertexShader='attribute vec3 aCyOff;\n'+sh.vertexShader.replace(sk,sk+'worldPosition.xyz-=(modelMatrix*vec4(aCyOff,0.)).xyz;').replace('vP0=position;','vP0=position-aCyOff;');   /* vP0＝肌の模様（毛穴の点など）を置く場所。ふくらむ前の場所で読む（ふくらみの横の面で、毛穴の点が横にのびて線になった） */
      else console.warn('粉瘤：かげを読む場所を直せませんでした');
      if(sh.fragmentShader.includes(key))sh.fragmentShader=sh.fragmentShader.replace('void main() {',`uniform vec4 uCyHoleV[${NC}],uCyDome[${NC}];uniform vec3 uCyHoleAx[${NC}],uCyC[${NC}],uCyTx[${NC}],uCyTy[${NC}],uCyCl[${NC}];\n`+CLG+'\nvoid main() {')
        .replace(nk,nk+`\nfor(int ci=0;ci<${NC};ci++){if(uCyDome[ci].w>0.){vec3 cq=-vViewPosition-uCyC[ci];if(dot(cq,cq)<.0009&&abs(dot(cq,uCyHoleAx[ci]))<.02){float cx_=dot(cq,uCyTx[ci]),cy_=dot(cq,uCyTy[ci]),cs=(cx_*cx_+cy_*cy_)/(uCyDome[ci].y*uCyDome[ci].y);if(cs<1.){float cu=1.-cs,ck=uCyDome[ci].x*(-2.*cu*(1.+.6*cs)+.6*cu*cu)*2./(uCyDome[ci].y*uCyDome[ci].y);normal=normalize(normal-(uCyTx[ci]*cx_+uCyTy[ci]*cy_)*ck);}}}}`)
        .replace(key,key+`\nfor(int ci=0;ci<${NC};ci++){if(uCyHoleV[ci].w>0.){vec3 hd=-vViewPosition-uCyHoleV[ci].xyz;float ha=dot(hd,uCyHoleAx[ci]);hd-=uCyHoleAx[ci]*ha;if(abs(ha)<.012&&dot(hd,hd)<.0001){if(uCyCl[ci].x+uCyCl[ci].y+uCyCl[ci].z>.001){vec2 hq=vec2(dot(hd,uCyTx[ci]),dot(hd,uCyTy[ci]));float hA,hx=dot(hq,`+LDG+');if(abs(dot(hq,vec2(-'+LDG+'.y,'+LDG+'.x)))<cyW(hx,uCyCl[ci],hA))discard;}else if(dot(hd,hd)<uCyHoleV[ci].w*uCyHoleV[ci].w)discard;}}}');
      else console.warn('粉瘤：肌の式に穴を足せませんでした');};
    mat.customProgramCacheKey=()=>(ck?ck.call(mat):'')+'-cyst3';mat.needsUpdate=true;return mat;}
  return {softArr,offA,sa,depthMat,HU,patch};}
/* 穴の半分の幅（createCyst の clO・clA と同じ式。肌の穴と、重ねる絵の両方で使う） */
const CLG=`float cyW(float lx,vec3 c,out float A){float m=(c.x+c.y+c.z)/3.;A=${RH.toFixed(5)}*(1.+.36*m);if(abs(lx)>=A)return 0.;vec3 d=(vec3(lx)-vec3(${SEW.at.map(v=>v.toFixed(5)).join(',')}))/${SEW.s.toFixed(5)},o=1.-c*exp(-d*d);return ${RH.toFixed(5)}*sqrt(max(0.,1.-lx*lx/(A*A)))*o.x*o.y*o.z*(1.-smoothstep(.6,1.,m));}`,LDG=`vec2(${SEW.ld.map(v=>v.toFixed(5)).join(',')})`;
/* sh＝createCystShared、k＝何番目か（肌の材質の数字の並びの中の場所） */
export function createCyst(THREE,{T,base,normal,soft,geo,live,U,PRM,cx,cy,light,sh,k:K0=0}){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const I=T.index,nv=T.nv,A0=.0052,RD=.0105,RG=.027,GH=.03,STEP=.0005,NG=Math.round(GH*2/STEP)+1,NS=8;
  /* --- まんなかの点 C と向き N --- */
  const C=new THREE.Vector3(),N=new THREE.Vector3(),Tx=new THREE.Vector3(),Ty=new THREE.Vector3();
  {let bz=-1e9;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(base[a+2]<0)continue;
      const d=(base[b+1]-base[c+1])*(base[a]-base[c])+(base[c]-base[b])*(base[a+1]-base[c+1]);if(Math.abs(d)<1e-14)continue;
      const u=((base[b+1]-base[c+1])*(cx-base[c])+(base[c]-base[b])*(cy-base[c+1]))/d,v=((base[c+1]-base[a+1])*(cx-base[c])+(base[a]-base[c])*(cy-base[c+1]))/d,w=1-u-v;if(u<0||v<0||w<0)continue;
      const z=base[a+2]*u+base[b+2]*v+base[c+2]*w;if(z>bz){bz=z;C.set(cx,cy,z);}}
    for(let i=0;i<nv;i++){const dx=base[i*3]-C.x,dy=base[i*3+1]-C.y,dz=base[i*3+2]-C.z;if(dx*dx+dy*dy+dz*dz<.011*.011){N.x+=normal[i*3];N.y+=normal[i*3+1];N.z+=normal[i*3+2];}}
    N.normalize();Tx.set(0,1,0).cross(N).normalize();Ty.crossVectors(N,Tx).normalize();}
  const toL=(px,py,pz,o)=>{const x=px-C.x,y=py-C.y,z=pz-C.z;o[0]=x*Tx.x+y*Tx.y+z*Tx.z;o[1]=x*Ty.x+y*Ty.y+z*Ty.z;o[2]=x*N.x+y*N.y+z*N.z;return o;};
  /* --- もとの肌の高さの格子（三角形を、粉瘤の面に写して塗る）と、動かす点 --- */
  const BH=new Float32Array(NG*NG).fill(-1e9),ids=[],rt=[],L=[0,0,0],lA=[0,0,0],lB=[0,0,0],lC=[0,0,0];
  for(let i=0;i<nv;i++){toL(base[i*3],base[i*3+1],base[i*3+2],L);if(Math.abs(L[0])<RG&&Math.abs(L[1])<RG&&Math.abs(L[2])<.022&&Math.hypot(L[0],L[1])<RG&&normal[i*3]*N.x+normal[i*3+1]*N.y+normal[i*3+2]*N.z>.2)ids.push(i);}
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];toL(base[a*3],base[a*3+1],base[a*3+2],lA);if(Math.abs(lA[0])>GH+.004||Math.abs(lA[1])>GH+.004||Math.abs(lA[2])>.03)continue;
    if(normal[a*3]*N.x+normal[a*3+1]*N.y+normal[a*3+2]*N.z<.1)continue;toL(base[b*3],base[b*3+1],base[b*3+2],lB);toL(base[c*3],base[c*3+1],base[c*3+2],lC);
    const d=(lB[1]-lC[1])*(lA[0]-lC[0])+(lC[0]-lB[0])*(lA[1]-lC[1]);if(Math.abs(d)<1e-16)continue;rt.push(a,b,c,lA[0],lA[1],lB[0],lB[1],lC[0],lC[1],lA[2]+lB[2]+lC[2]);
    const i0=Math.max(0,Math.ceil((Math.min(lA[0],lB[0],lC[0])+GH)/STEP)),i1=Math.min(NG-1,Math.floor((Math.max(lA[0],lB[0],lC[0])+GH)/STEP)),j0=Math.max(0,Math.ceil((Math.min(lA[1],lB[1],lC[1])+GH)/STEP)),j1=Math.min(NG-1,Math.floor((Math.max(lA[1],lB[1],lC[1])+GH)/STEP));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=-GH+i*STEP,y=-GH+j*STEP,u=((lB[1]-lC[1])*(x-lC[0])+(lC[0]-lB[0])*(y-lC[1]))/d,v=((lC[1]-lA[1])*(x-lC[0])+(lA[0]-lC[0])*(y-lC[1]))/d,w=1-u-v;if(u<-1e-4||v<-1e-4||w<-1e-4)continue;
      const h=lA[2]*u+lB[2]*v+lC[2]*w;if(h>BH[j*NG+i])BH[j*NG+i]=h;}}
  /* 中身（膿）が行ってよい所の地図 EG（m。ふちまでの距離。2026-12-20 夜、ご意見箱「首や服についた膿が取れず、先へ進めない」から）：
     あごの下・ほおの輪郭の外には肌がなく、高さの格子が 0（＝粉瘤のまんなかと同じ高さの、何もない空中）のままだった。膿はそこへ流れ出て宙に浮き、首や服についたように見え、ティッシュも届かなかった。
     肌がない所・深く落ちこむ所・向こうを向いた所を「行けない所」にして、edge が、ふち EDGE の内側へ押しもどす方向を返す（cystooze.js の step が使う） */
  const EG=new Float32Array(NG*NG),EDGE=.0022;
  {for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const k=j*NG+i,h=BH[k];let no=h<-.0165||h>.0165;if(!no&&i&&j&&i<NG-1&&j<NG-1){const a=BH[k-1],b=BH[k+1],c=BH[k-NG],d=BH[k+NG];no=Math.min(a,b,c,d)<-.02||Math.hypot(b-a,d-c)>STEP*2*1.9;}EG[k]=no?0:1;}
   const D2=STEP*Math.SQRT2;for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const k=j*NG+i;if(EG[k]===0)continue;let v=1;if(i)v=Math.min(v,EG[k-1]+STEP);if(j){v=Math.min(v,EG[k-NG]+STEP);if(i)v=Math.min(v,EG[k-NG-1]+D2);if(i<NG-1)v=Math.min(v,EG[k-NG+1]+D2);}EG[k]=v;}
   for(let j=NG-1;j>=0;j--)for(let i=NG-1;i>=0;i--){const k=j*NG+i;if(EG[k]===0)continue;let v=EG[k];if(i<NG-1)v=Math.min(v,EG[k+1]+STEP);if(j<NG-1){v=Math.min(v,EG[k+NG]+STEP);if(i<NG-1)v=Math.min(v,EG[k+NG+1]+D2);if(i)v=Math.min(v,EG[k+NG-1]+D2);}EG[k]=v;}}
  const eg=(x,y)=>{const fx=clamp((x+GH)/STEP,0,NG-1.001),fy=clamp((y+GH)/STEP,0,NG-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,o=j*NG+i;return (EG[o]*(1-u)+EG[o+1]*u)*(1-v)+(EG[o+NG]*(1-u)+EG[o+NG+1]*u)*v;};
  /* 行けない所に近ければ、もどす分（dx, dy）を o に入れて true */
  function edge(x,y,o){const d=eg(x,y);if(d>=EDGE)return false;const e=STEP*2;let gx=eg(x+e,y)-eg(x-e,y),gy=eg(x,y+e)-eg(x,y-e),l=Math.hypot(gx,gy);if(l<1e-7){gx=-x;gy=-y;l=Math.hypot(x,y)||1;}const k=(EDGE-d+(d<=0?STEP:0))/l;o[0]=gx*k;o[1]=gy*k;return true;}
  for(let k=0;k<BH.length;k++)if(BH[k]<-1)BH[k]=0;
  const bh=(x,y)=>{const fx=clamp((x+GH)/STEP,0,NG-1.001),fy=clamp((y+GH)/STEP,0,NG-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,o=j*NG+i;return (BH[o]*(1-u)+BH[o+1]*u)*(1-v)+(BH[o+NG]*(1-u)+BH[o+NG+1]*u)*v;};

  /* --- いまの様子 --- */
  const st={on:true,fill:new Float32Array(NS).fill(1),fm:1,wall:1,amp:1,dents:[{x:0,y:0,d:0,s:.005},{x:0,y:0,d:0,s:.005},{x:0,y:0,d:0,s:.012}],bulge:{x:0,y:0,b:0},td:{x:0,y:0,d:0,s:.0052},tb:{x:0,y:0,b:0},su:{x:0,y:0,h:0,r:.0034},pd:0,tent:0,tw:0,hole:0,cut:0,punct:1,red:0,trauma:0,heal:0,calm:0,mark:0,cl:[0,0,0],shut:0,pad:0,thr:0,ver:0,dirty:true};
  /* 変形（m）。ふくらみは、中身が減るとしぼみ、袋（wall）が残っているあいだは少しだけ残る。rest＝true なら、指のへこみ（dents）をのぞいた形（道具が読む形）
     td・tb＝道具（プッシャーなど）でふくらみを押したときの、広いへこみと、中身が逃げたふくらみ（pre が決める。道具もいっしょに沈むので、道具が読む形にも入れる） */
  function D(x,y,rest){const r2=x*x+y*y;let h=0;const R=RD*(.7+.3*st.fm),s2=r2/(R*R);
    if(s2<1){let f=st.fm;const s=Math.sqrt(s2);if(s>.1){let a=Math.atan2(y,x)/(Math.PI*2)*NS;if(a<0)a+=NS;const i=a|0,u=a-i,w=u*u*(3-2*u),ft=st.fill[i%NS]*(1-w)+st.fill[(i+1)%NS]*w;f=lerp(st.fm,ft,ss(.1,.6,s));}
      const u=1-s2;h+=A0*st.amp*u*u*(1+.6*s2)*(st.wall*.13+.87*Math.pow(f,.85));}
    const b=st.bulge;if(b.b!==0){const dx=x-b.x,dy=y-b.y;h+=b.b*Math.exp(-(dx*dx+dy*dy)/2.0e-5);}
    {const t=st.td;if(t.d!==0){const dx=x-t.x,dy=y-t.y;h-=t.d*Math.exp(-(dx*dx+dy*dy)/(t.s*t.s));}const q=st.tb;if(q.b!==0){const dx=x-q.x,dy=y-q.y;h+=q.b*Math.exp(-(dx*dx+dy*dy)/2.6e-5);}}
    if(!rest)for(let k=0;k<3;k++){const d=st.dents[k];if(d.d!==0){const dx=x-d.x,dy=y-d.y;h-=d.d*Math.exp(-(dx*dx+dy*dy)/(d.s*d.s));}}
    if(st.su.h!==0)h+=suD(x,y);
    if(st.pd!==0)h-=st.pd*Math.exp(-r2/1.76e-5);
    if(st.tent!==0)h+=st.tent*Math.exp(-r2/1.2e-5);
    if(clM()>0)h+=cloH(x,y);
    return st.heal>0?h*(1-st.heal):h;}
  /* 吸引器に吸いこまれた肌（2026-12-22）：ノズルの内側（半径 su.r）だけが、su.h だけ持ちあがる。ふちの外は、引っぱられて少しへこむ。main.js の cySuB が決める */
  function suD(x,y){const u=st.su,dx=x-u.x,dy=y-u.y,q=(dx*dx+dy*dy)/(u.r*u.r);if(q<1){const k=1-q;return u.h*k*k*(1+1.1*q);}const e=(Math.sqrt(q)-1)*u.r/.0022;return e<3?-.13*u.h*e*Math.exp(1-e*e):0;}
  /* --- 穴を閉じる形（縫う） --- */
  const clM=()=>(st.cl[0]+st.cl[1]+st.cl[2])/3,clA=()=>RH*(1+.36*clM()),clO=lx=>{let o=1;for(let i=0;i<3;i++){const d=(lx-SEW.at[i])/SEW.s;o*=1-st.cl[i]*Math.exp(-d*d);}return o*(1-ss(.6,1,clM()));};
  /* 穴のふちの点（円の上・中）→ 閉じた形 */
  function clMap(x,y,o){const m=clM();if(m<=0){o[0]=x;o[1]=y;return o;}const ld=SEW.ld,lx=(x*ld[0]+y*ld[1])*clA()/RH,ly=(-x*ld[1]+y*ld[0])*clO(lx);o[0]=lx*ld[0]-ly*ld[1];o[1]=lx*ld[1]+ly*ld[0];return o;}
  /* 肌の点の、線へ寄る動き（面の中。粉瘤の座標での dx, dy） */
  function cloD(x,y,o){const ld=SEW.ld,lx=x*ld[0]+y*ld[1],ly=-x*ld[1]+y*ld[0],q=lx/.003,p=RH*Math.exp(-q*q)*(1-clO(lx)),e=Math.max(0,Math.abs(ly)-.0022)/.0048,d=-clamp(ly/.0022,-1,1)*p*Math.exp(-e*e);o[0]=-d*ld[1];o[1]=d*ld[0];return o;}
  /* 寄せた肌は、線にそって少しもり上がる */
  const cloH=(x,y)=>{const ld=SEW.ld,lx=x*ld[0]+y*ld[1],ly=-x*ld[1]+y*ld[0];return .00042*clM()*Math.exp(-(lx*lx)/2.2e-5-(ly*ly)/5.5e-6);};
  /* 道具が読む形だけに足す厚み：当てたガーゼ（pad）と、縫った糸（thr）。道具がガーゼ・糸にめりこまない */
  const padH=(x,y)=>{let h=0;if(st.pad>0){const m=Math.max(Math.abs(x),Math.abs(y));h=.0019*st.pad*(1-(st.pad>1?ss(.0152,.0182,m):ss(.0118,.0142,m)));}if(st.thr>0){const r=Math.hypot(x,y);h=Math.max(h,.0006*st.thr*(1-ss(.0034,.0052,r)));}return h;};
  /* ふくらみの「まるい分」（中身の量を8つの向きでならしたもの）。この分の面の向きは、肌のシェーダーが画素ごとに式から作る（patch の uCyDome）。
     点ごとの向き（網の目 約2mm）だけだと、ふくらみのすその明るい・暗いのさかい目が、網の目の形にギザギザになった。点の向きには、のこり（D−Dm）のかたむきだけを入れる */
  const domeA=()=>A0*st.amp*(st.wall*.13+.87*Math.pow(st.fm,.85))*(1-st.heal),domeR=()=>RD*(.7+.3*st.fm);
  function Dm(x,y){const R=domeR(),s2=(x*x+y*y)/(R*R);if(s2>=1)return 0;const u=1-s2;return domeA()*u*u*(1+.6*s2);}
  const gradM=(x,y,o)=>{const R=domeR(),s2=(x*x+y*y)/(R*R);if(s2>=1){o[0]=o[1]=0;return o;}const u=1-s2,k=domeA()*(-2*u*(1+.6*s2)+.6*u*u)*2/(R*R);o[0]=k*x;o[1]=k*y;return o;};
  /* 道具で押した沈み（角栓除去の式）。PR＝いま効いている押し（なければ w＝0）。粉瘤の面の座標で持っておく */
  const PR={w:0,R:1,K:1,lx:0,ly:0,lz:0,cx:0,cy:0,cz:0,dx:0,dy:0,dz:0,sig:''},softC=(()=>{let s=0,n=0;for(const i of ids){s+=soft[i];n++;}return n?s/n:.6;})();
  function pressAt(x,y,h){if(PR.w===0)return 0;const dx=x-PR.lx,dy=y-PR.ly,dz=h-PR.lz,r2=(dx*dx+dy*dy+dz*dz)/(PR.R*PR.R);if(r2>=9)return 0;return -PR.w*(Math.exp(-r2)-PR.K*Math.exp(-r2*PRM))*softC;}
  const surf=(x,y)=>{const h=bh(x,y)+D(x,y);return h+pressAt(x,y,h);},surfR=(x,y)=>bh(x,y)+D(x,y,true),E=.0005;
  function surfP(x,y,o,lift=0){const h=surf(x,y)+lift;return o.set(C.x+Tx.x*x+Ty.x*y+N.x*h,C.y+Tx.y*x+Ty.y*y+N.y*h,C.z+Tx.z*x+Ty.z*y+N.z*h);}
  function surfN(x,y,o){const gx=(surf(x+E,y)-surf(x-E,y))/(2*E),gy=(surf(x,y+E)-surf(x,y-E))/(2*E);return o.set(N.x-Tx.x*gx-Ty.x*gy,N.y-Tx.y*gx-Ty.y*gy,N.z-Tx.z*gx-Ty.z*gy).normalize();}
  const gradD=(x,y,o,rest)=>{o[0]=(D(x+E,y,rest)-D(x-E,y,rest))/(2*E);o[1]=(D(x,y+E,rest)-D(x,y-E,rest))/(2*E);return o;};
  const loc=(p,o)=>toL(p.x,p.y,p.z,o),wld=(x,y,z,o)=>o.set(C.x+Tx.x*x+Ty.x*y+N.x*z,C.y+Tx.y*x+Ty.y*y+N.y*z,C.z+Tx.z*x+Ty.z*y+N.z*z),dirW=(x,y,z,o)=>o.set(Tx.x*x+Ty.x*y+N.x*z,Tx.y*x+Ty.y*y+N.y*z,Tx.z*x+Ty.z*y+N.z*z);
  /* 頭の座標の点が、粉瘤のまんなかから r より近いか（毛穴・白ニキビをどける、当たりを広げる） */
  const nearP=(x,y,z,r)=>{toL(x,y,z,L);return Math.abs(L[2])<.022&&L[0]*L[0]+L[1]*L[1]<r*r;};

  /* --- 肌の網の点（粉瘤のまわりだけ） --- */
  const nI=ids.length,lx=new Float32Array(nI),ly=new Float32Array(nI),pa=geo.attributes.position,na=geo.attributes.normal,sa=sh.sa,g2=[0,0],g3=[0,0];let vmin=1e9,vmax=0;
  for(let k=0;k<nI;k++){const i=ids[k];toL(base[i*3],base[i*3+1],base[i*3+2],L);lx[k]=L[0];ly[k]=L[1];if(i<vmin)vmin=i;if(i>vmax)vmax=i;}
  /* シェーダーの沈みを、粉瘤のまわりの点だけ止める（aSoft を 0 に。本当のやわらかさ soft は main.js の P.soft のまま）。写し sh.softArr は、どの粉瘤も同じものを使う（createCystShared）。自分の点だけ書きかえる */
  const softArr=sh.softArr,softSet=on=>{for(let k=0;k<nI;k++)softArr[ids[k]]=on?0:soft[ids[k]];if(sa)sa.needsUpdate=true;};
  /* かげの地図は、ふくらむ前の形で描く・読む（aCyOff＝その点が粉瘤で動いた分。粉瘤のまわりのほかは 0）。
     ふくらみを かげの地図に入れると、網の目（約2mm）の形のギザギザのかげが、ふくらみのすそに落ちた。ふくらみの丸みは、面の向き（式から作る）の光のあたり方で見せる */
  const offA=sh.offA;
  function range(a){if(a.updateRanges&&a.addUpdateRange){if(!a.updateRanges.some(r=>r.start===vmin*3))a.addUpdateRange(vmin*3,(vmax-vmin+1)*3);}a.needsUpdate=true;}
  function skinUpdate(){const P=pa.array,Q=na.array,LP=live&&live.pos,LQ=live&&live.nor,pw=PR.w,R2=PR.R*PR.R,K=PR.K,sewn=clM()>0;
    for(let k=0;k<nI;k++){const i=ids[k]*3,x=lx[k],y=ly[k];
      /* 道具が読む形（道具の押した沈みなし。指ではさんだへこみ dents は入れる＝手がへこみの底にのる。2026-12-20、指でしぼる） */
      if(LP){const d0=D(x,y)+padH(x,y);gradD(x,y,g2);LP[i]=base[i]+N.x*d0;LP[i+1]=base[i+1]+N.y*d0;LP[i+2]=base[i+2]+N.z*d0;
        const ax=normal[i]-Tx.x*g2[0]-Ty.x*g2[1],ay=normal[i+1]-Tx.y*g2[0]-Ty.y*g2[1],az=normal[i+2]-Tx.z*g2[0]-Ty.z*g2[1],l=Math.hypot(ax,ay,az)||1;LQ[i]=ax/l;LQ[i+1]=ay/l;LQ[i+2]=az/l;}
      const d=D(x,y);gradD(x,y,g2);gradM(x,y,g3);g2[0]-=g3[0];g2[1]-=g3[1];let px=base[i]+N.x*d,py=base[i+1]+N.y*d,pz=base[i+2]+N.z*d;
      /* パンチのねじれ（st.tw、rad）：まんなかほど大きく回る。面の中で動かすだけ（高さはそのまま） */
      if(st.tw!==0){const tr=(x*x+y*y)/3.2e-5;if(tr<9){const a=st.tw*Math.exp(-tr),c=Math.cos(a)-1,s=Math.sin(a),ox=x*c-y*s,oy=x*s+y*c;px+=Tx.x*ox+Ty.x*oy;py+=Tx.y*ox+Ty.y*oy;pz+=Tx.z*ox+Ty.z*oy;}}
      let ax=normal[i]-Tx.x*g2[0]-Ty.x*g2[1],ay=normal[i+1]-Tx.y*g2[0]-Ty.y*g2[1],az=normal[i+2]-Tx.z*g2[0]-Ty.z*g2[1];{const l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;}
      if(sewn){cloD(x,y,g2);px+=Tx.x*g2[0]+Ty.x*g2[1];py+=Tx.y*g2[0]+Ty.y*g2[1];pz+=Tx.z*g2[0]+Ty.z*g2[1];}
      /* 押した沈み：シェーダー（skin.js の PRESS_N＋ringPatch）と同じ式 */
      const sf=soft[ids[k]];if(pw!==0&&sf>0){const qx=px-PR.cx,qy=py-PR.cy,qz=pz-PR.cz,r2=(qx*qx+qy*qy+qz*qz)/R2;if(r2<9){const e1=Math.exp(-r2),e2=Math.exp(-r2*PRM),f=(e1-K*e2)*sf,gk=sf*(e1-K*PRM*e2)*(-2/R2);
          let gx=gk*qx,gy=gk*qy,gz=gk*qz;const gn=gx*ax+gy*ay+gz*az;gx-=ax*gn;gy-=ay*gn;gz-=az*gn;
          px+=-ax*pw*f+PR.dx*f;py+=-ay*pw*f+PR.dy*f;pz+=-az*pw*f+PR.dz*f;ax+=pw*gx;ay+=pw*gy;az+=pw*gz;const l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;}}
      P[i]=px;P[i+1]=py;P[i+2]=pz;Q[i]=ax;Q[i+1]=ay;Q[i+2]=az;const O=offA.array;O[i]=px-base[i];O[i+1]=py-base[i+1];O[i+2]=pz-base[i+2];}
    range(pa);range(na);range(offA);}

  /* --- 肌に重ねる絵（黒い点・赤み・白くなる・切れ目・血・つや）。肌の色への掛け算（1より明るくもできる：dst×(rgb+a)）。肌そのものは、いつもの肌の材質のまま --- */
  const RDEC=.017,NR=44,NA=80,dn=1+NR*NA,dpos=new Float32Array(dn*3),dnor=new Float32Array(dn*3),dq=new Float32Array(dn*2),didx=[];
  {dq[0]=0;dq[1]=0;for(let i=1;i<=NR;i++)for(let k=0;k<NA;k++){const j=1+(i-1)*NA+k,t=i/NR,r=RDEC*(t<.3?t*.62:.186+(t-.3)*1.163),a=k/NA*Math.PI*2;dq[j*2]=Math.cos(a)*r;dq[j*2+1]=Math.sin(a)*r;}   /* まんなか（穴のまわり）を細かく */
    const vi=(i,k)=>i===0?0:1+(i-1)*NA+(k%NA);for(let k=0;k<NA;k++)didx.push(0,vi(1,k),vi(1,k+1));for(let i=1;i<NR;i++)for(let k=0;k<NA;k++)didx.push(vi(i,k),vi(i+1,k),vi(i+1,k+1),vi(i,k),vi(i+1,k+1),vi(i,k+1));}
  /* 重ねる絵の点は、肌の網の三角形に結ぶ（どの三角形の、どこか）。式の高さで置くと、網のあらさ（約2mm）の分だけ肌の下にもぐって、まだらに欠けた（粉瘤摘出の教訓） */
  const dT=new Int32Array(dn*3),dW=new Float32Array(dn*3);
  for(let j=0;j<dn;j++){const x=dq[j*2],y=dq[j*2+1];let best=-1,bh2=-1e9,bu=0,bv=0;for(let k=0;k<rt.length;k+=10){const ax=rt[k+3],ay=rt[k+4],bx=rt[k+5],by=rt[k+6],cx2=rt[k+7],cy2=rt[k+8],d=(by-cy2)*(ax-cx2)+(cx2-bx)*(ay-cy2),u=((by-cy2)*(x-cx2)+(cx2-bx)*(y-cy2))/d,v=((cy2-ay)*(x-cx2)+(ax-cx2)*(y-cy2))/d;if(u<-1e-3||v<-1e-3||u+v>1.001)continue;if(rt[k+9]>bh2){bh2=rt[k+9];best=k;bu=u;bv=v;}}
    if(best<0){dT[j*3]=dT[j*3+1]=dT[j*3+2]=ids[0];dW[j*3]=1;}else{dT[j*3]=rt[best];dT[j*3+1]=rt[best+1];dT[j*3+2]=rt[best+2];dW[j*3]=bu;dW[j*3+1]=bv;dW[j*3+2]=1-bu-bv;}}
  const dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));dgeo.setAttribute('normal',new THREE.BufferAttribute(dnor,3));dgeo.setAttribute('aQ',new THREE.BufferAttribute(dq,2));dgeo.setIndex(didx);
  /* 血の地図（粉瘤の面の ±17mm を 128px）。R＝血の量 */
  const BS=128,bcv=document.createElement('canvas');bcv.width=bcv.height=BS;const bg=bcv.getContext('2d',{willReadFrequently:false});bg.fillStyle='#000';bg.fillRect(0,0,BS,BS);
  const btex=new THREE.CanvasTexture(bcv);btex.minFilter=btex.magFilter=THREE.LinearFilter;btex.generateMipmaps=false;
  const bpx=(x,y)=>[(x/RDEC*.5+.5)*BS,(.5-y/RDEC*.5)*BS],bk=BS/(2*RDEC);
  /* 血の量の控え（1mm のます目）。地図（canvas）を読みもどすのは重いので、ティッシュに血をうつすときは、こちらを読む（soak） */
  const BN=34,BA=new Float32Array(BN*BN),bi=(x,y)=>{const i=Math.floor((x/RDEC*.5+.5)*BN),j=Math.floor((y/RDEC*.5+.5)*BN);return i<0||j<0||i>=BN||j>=BN?-1:j*BN+i;};
  function soak(x,y,R,k,out){let n=0;for(let j=0;j<BN;j++)for(let i=0;i<BN;i++){const q=j*BN+i,v=BA[q];if(v<.02)continue;const X=((i+.5)/BN*2-1)*RDEC,Y=((j+.5)/BN*2-1)*RDEC;if((X-x)**2+(Y-y)**2>R*R)continue;const t=v*k;BA[q]=v-t<.02?0:v-t;n++;if(out)out.push({x:X,y:Y,a:t,r:.0008+.0009*Math.min(1,v)});}return n;}
  function bleed(x,y,r,a){{const q=bi(x,y);if(q>=0)BA[q]=Math.min(1.5,BA[q]+a*Math.min(2,r/.0007));}const [px,py]=bpx(x,y),R=Math.max(1.2,r*bk),g=bg.createRadialGradient(px,py,0,px,py,R);g.addColorStop(0,`rgba(255,0,0,${a})`);g.addColorStop(.6,`rgba(255,0,0,${a*.6})`);g.addColorStop(1,'rgba(255,0,0,0)');bg.globalCompositeOperation='lighter';bg.fillStyle=g;bg.fillRect(px-R,py-R,R*2,R*2);btex.needsUpdate=true;}
  function bleedRing(k,a){for(let i=0;i<26;i++){const t=Math.random()*Math.PI*2,q=Math.random(),r=RH+(q*q*1.3-.12)*.0008;if(Math.random()<k)bleed(Math.cos(t)*r,Math.sin(t)*r,.0003+Math.random()*.0007,a*(.3+.45*Math.random())*(1-.5*q));}}   /* 2026-12-20：10こ→26こで、こまかく（血が何度もにじむと、花びらのように丸が並んで見えた） */
  function unbleed(x,y,r,a){const [px,py]=bpx(x,y),R=r*bk,g=bg.createRadialGradient(px,py,R*.3,px,py,R);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(1,'rgba(0,0,0,0)');bg.globalCompositeOperation='source-over';bg.fillStyle=g;bg.fillRect(px-R,py-R,R*2,R*2);btex.needsUpdate=true;}
  function fadeBlood(a){for(let k=0;k<BA.length;k++)BA[k]*=1-a;bg.globalCompositeOperation='source-over';bg.fillStyle=`rgba(0,0,0,${a})`;bg.fillRect(0,0,BS,BS);btex.needsUpdate=true;}
  const DU={uHole:{value:0},uCut:{value:0},uPunct:{value:1},uRed:{value:.5},uDome:{value:1},uTrauma:{value:0},uF1:{value:new THREE.Vector3()},uF2:{value:new THREE.Vector3()},uF3:{value:new THREE.Vector4(0,0,1,0)},tBlood:{value:btex},uLdir:light,uBloodK:{value:1},uShine:{value:1},uHeal:{value:0},uCalm:{value:0},uMark:{value:0},uO:{value:C},uX:{value:Tx},uY:{value:Ty},uCl:{value:new THREE.Vector3()},uPad:{value:0}};
  const dmat=new THREE.ShaderMaterial({uniforms:DU,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.SrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
    vertexShader:`attribute vec2 aQ;uniform vec3 uO,uX,uY;varying vec2 vQ,vR;varying vec3 vN,vV;void main(){vQ=aQ;vR=vec2(dot(position-uO,uX),dot(position-uO,uY));vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-mv.xyz;
      /* 奥行きだけ、カメラへ 0.25mm 寄せる（画面の上の場所は変えない。plugs.js の zPull と同じ考え。ななめから見たとき、肌の三角に切られないように）。向こうを向いた面は、画素ごとに描かない（下の discard）。
         2026-12-22 まで、点ごとに画面の外 vec4(2,2,2,1) へ飛ばしていた。顔の輪郭にかかると、片側だけ飛んだ三角が、画面の外へ伸びる赤い線・帯になった（ご意見箱） */
      vec4 q=projectionMatrix*mv;vec4 q2=projectionMatrix*vec4(mv.xyz*(1.-.00025/max(1e-4,length(mv.xyz))),1.);q.z=q2.z*q.w/q2.w;gl_Position=q;}`,
    fragmentShader:`precision highp float;uniform float uHole,uCut,uPunct,uRed,uDome,uTrauma,uBloodK,uShine,uHeal,uCalm,uMark;uniform vec3 uF1,uF2,uLdir;uniform vec4 uF3;uniform sampler2D tBlood;uniform vec3 uCl;uniform float uPad;varying vec2 vR;varying vec2 vQ;varying vec3 vN,vV;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
      ${CLG}
      void main(){if(dot(normalize(vN),normalize(vV))<.02)discard;float r=length(vQ),sm=uCl.x+uCl.y+uCl.z,lx=dot(vR,${LDG}),ly=abs(dot(vR,vec2(-${LDG}.y,${LDG}.x))),A=0.,sw=0.,re=r-${RH.toFixed(5)};
        if(sm>.001){sw=cyW(lx,uCl,A);if(uHole>.5&&ly<sw-.00002)discard;re=length(vec2(max(0.,abs(lx)-A),max(0.,ly-sw)));}else if(uHole>.5&&r<${RH.toFixed(5)})discard;float edge=1.-smoothstep(.0135,.0168,r),ng=vn(vQ*900.)*.6+vn(vQ*2300.)*.4;
        vec3 f=vec3(1.);
        /* ふくらみ：のびた皮膚は少し白っぽく黄みがかり、すそは赤い。中の袋が青黒くうっすら透ける */
        float dome=uDome*(1.-smoothstep(.003,.0112,r)),foot=uDome*exp(-pow((r-.0092)/.0034,2.));
        f*=mix(vec3(1.),vec3(1.05,1.0,.9),dome*.5);f*=mix(vec3(1.),vec3(.93,.95,1.0),dome*uDome*.22*(1.-smoothstep(.0,.006,r)));
        f*=mix(vec3(1.),vec3(1.05,.88,.86),clamp(foot*(.2+.75*uRed)*(.7+.6*ng),0.,1.));
        /* さわったあとの赤み（穴のまわり） */
        f*=mix(vec3(1.),vec3(1.08,.74,.72),clamp(uTrauma*(1.-.8*uCalm)*exp(-r*r/5.5e-5)*(.6+.8*ng),0.,.85));
        /* まんなかの黒い点（袋の口）：小さなくぼみに、黒っぽい栓 */
        float pk=uPunct*(1.-smoothstep(.00034,.00066,r+.00012*(ng-.5)));f*=mix(vec3(1.),vec3(.2,.15,.13),pk*.92);f*=mix(vec3(1.),vec3(.8,.66,.6),uPunct*exp(-pow((r-.00095)/.00035,2.))*.6);
        /* 押して血がひく（白くなる）。uF1・uF2＝指、uF3＝道具（xy＝場所、z＝広さ、w＝強さ。角栓除去の肌の「押すと白っぽく」と同じ色） */
        float bl=uF1.z*exp(-dot(vQ-uF1.xy,vQ-uF1.xy)/2.6e-5)+uF2.z*exp(-dot(vQ-uF2.xy,vQ-uF2.xy)/2.6e-5);f=mix(f,f*vec3(1.1,1.12,1.1)+.02,clamp(bl,0.,1.)*.55);
        {vec2 q3=vQ-uF3.xy;float b3=uF3.w*exp(-dot(q3,q3)/(uF3.z*uF3.z));f=mix(f,f*vec3(1.05,1.1,1.1)+.012,clamp(b3*1.25,0.,1.));}
        /* パンチの切れ目 */
        float cw=.00013+.00013*uCut,ct=smoothstep(0.,.1,uCut)*(.5+.5*uCut)*(1.-uHole)*exp(-pow((r-${RH.toFixed(5)})/cw,2.));f*=mix(vec3(1.),mix(vec3(.82,.42,.38),vec3(.38,.07,.06),uCut),clamp(ct,0.,1.));   /* はじめは細いうす赤い線 → 深くなるほど太く、暗く */
        f=mix(f,f*vec3(1.07,1.0,.98)+.015,uCut*(1.-uHole)*exp(-pow((r-${(RH+.0006).toFixed(5)})/.0003,2.))*.5);   /* 切れ目の外のふちが、少し盛り上がって見える */
        /* 穴のふち：切り口の白い輪と、その外の赤 */
        float op=sm>.001?smoothstep(.00015,.0007,sw):1.,rim=uHole*op*exp(-pow((re-.00018)/.0002,2.));f=mix(f,vec3(1.12,.98,.95),rim*.5);f*=mix(vec3(1.),vec3(.9,.5,.48),uHole*exp(-pow((re-.0007)/.0005,2.))*.55*(1.-.6*uCalm)*(.45+.55*op));
        /* 縫った所：閉じた線、寄せた肌のふち、糸が入る点と赤み、糸の下のかげ */
        float ink=0.;if(sm>.001){float cz=1.-smoothstep(.00006,.0004,sw),ir=1.-smoothstep(A*.84,A*1.03,abs(lx));
          float lip=cz*ir*exp(-pow((ly-.00062)/.0004,2.));f=mix(f,f*vec3(1.1,.95,.92)+.02,lip*.6);
          f*=mix(vec3(1.),vec3(1.03,.78,.75),cz*ir*exp(-pow(ly/.0017,2.))*(.75-.35*uCalm));
          vec3 ld3=abs(vec3(lx)-vec3(${SEW.at.map(v=>v.toFixed(5)).join(',')}));for(int i=0;i<3;i++){float c=i==0?uCl.x:i==1?uCl.y:uCl.z,dx=i==0?ld3.x:i==1?ld3.y:ld3.z,d=length(vec2(dx,ly-.0017));
            f*=mix(vec3(1.),vec3(1.04,.74,.7),c*exp(-pow(d/.0008,2.))*(.6-.25*uCalm));ink=max(ink,c*(1.-smoothstep(.00014,.0004,d)));
            f*=1.-.34*c*exp(-pow(dx/.00042,2.))*(1.-smoothstep(.0013,.0019,ly));}
          float ln=cz*ir*exp(-pow(ly/.00015,2.));ink=max(ink,ln);f*=mix(vec3(1.),uBloodK>0.?vec3(.34,.1,.09):vec3(.5,.3,.26),clamp(ink,0.,1.)*.92);}
        /* 当てたガーゼのまわりの、うすいかげ */
        if(uPad>0.){float gb=max(max(abs(vR.x),abs(vR.y))-.0100,0.);f*=1.-.3*uPad*exp(-pow(gb/.0013,2.));}
        /* 血 */
        vec2 buv=vQ/${(RDEC*2).toFixed(5)}+.5;float b=texture2D(tBlood,vec2(buv.x,buv.y)).r*uBloodK;float bw=smoothstep(.1,.5,b+(ng-.5)*.12),bt=smoothstep(.5,1.,b);
        f=mix(f,mix(vec3(.74,.13,.1),vec3(.42,.035,.03),bt),bw*.95);
        /* つや：のびた皮膚と、ぬれた血 */
        vec3 n=normalize(vN),v=normalize(vV),l=normalize((viewMatrix*vec4(uLdir,0.)).xyz),hh=normalize(l+v);float nh=max(dot(n,hh),0.),sp=pow(nh,42.)*.1*dome*uShine+pow(nh,160.)*1.1*bw;
        edge*=1.-uHeal;f=mix(vec3(1.),f,edge);sp*=edge;
        f*=mix(vec3(1.),vec3(1.06,.74,.72),uMark*(1.-smoothstep(.0018,.0046,r+.0006*(ng-.5)))*(.55+.3*ng));
        float a=clamp(max(max(max(f.r,f.g),f.b)-1.,0.)+sp,0.,1.);gl_FragColor=vec4(max(f+sp-a,0.),a);}`});
  const decal=new THREE.Mesh(dgeo,dmat);decal.frustumCulled=false;decal.renderOrder=1;
  const _p=new THREE.Vector3();
  function decalUpdate(){const P=pa.array,Q=na.array;for(let j=0;j<dn;j++){const a=dT[j*3]*3,b=dT[j*3+1]*3,c=dT[j*3+2]*3,u=dW[j*3],v=dW[j*3+1],w=dW[j*3+2];let nx=Q[a]*u+Q[b]*v+Q[c]*w,ny=Q[a+1]*u+Q[b+1]*v+Q[c+1]*w,nz=Q[a+2]*u+Q[b+2]*v+Q[c+2]*w;let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      dpos[j*3]=P[a]*u+P[b]*v+P[c]*w+nx*.00004;dpos[j*3+1]=P[a+1]*u+P[b+1]*v+P[c+1]*w+ny*.00004;dpos[j*3+2]=P[a+2]*u+P[b+2]*v+P[c+2]*w+nz*.00004;gradM(dq[j*2],dq[j*2+1],g3);nx-=Tx.x*g3[0]+Ty.x*g3[1];ny-=Tx.y*g3[0]+Ty.y*g3[1];nz-=Tx.z*g3[0]+Ty.z*g3[1];l=Math.hypot(nx,ny,nz)||1;dnor[j*3]=nx/l;dnor[j*3+1]=ny/l;dnor[j*3+2]=nz/l;}dgeo.attributes.position.needsUpdate=true;dgeo.attributes.normal.needsUpdate=true;}

  /* --- 穴の中（切り口のかべ＋底）。かべの上のふちは、いまの肌の高さにそわせる --- */
  const WA=40,WZ=7,WD=.0052,wn=WA*WZ+1+WA,wpos=new Float32Array(wn*3),wat=new Float32Array(wn*2),widx=[];   /* aW＝(深さ 0〜1, 種類 0 かべ／1 底) */
  for(let z=0;z<WZ-1;z++)for(let k=0;k<WA;k++){const a=z*WA+k,b=z*WA+(k+1)%WA,c=a+WA,d=b+WA;widx.push(a,c,b,b,c,d);}
  {const c0=WA*WZ;for(let k=0;k<WA;k++)widx.push(c0,c0+1+k,c0+1+(k+1)%WA);}
  const wgeo=new THREE.BufferGeometry();wgeo.setAttribute('position',new THREE.BufferAttribute(wpos,3));wgeo.setAttribute('aW',new THREE.BufferAttribute(wat,2));wgeo.setIndex(widx);
  const WU={uLdir:light,uAx:{value:N},uCol:{value:new THREE.Color(.93,.88,.72)},uWet:{value:.5},uBlood:{value:0},uClose:{value:0}};
  const wmat=new THREE.ShaderMaterial({uniforms:WU,side:THREE.DoubleSide,
    vertexShader:`attribute vec2 aW;varying vec2 vW;varying vec3 vP,vV;void main(){vW=aW;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`precision highp float;uniform vec3 uLdir,uAx,uCol;uniform float uWet,uBlood,uClose;varying vec2 vW;varying vec3 vP,vV;
      float h31(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1.,0.,0.)),f.x),mix(h31(i+vec3(0.,1.,0.)),h31(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h31(i+vec3(0.,0.,1.)),h31(i+vec3(1.,0.,1.)),f.x),mix(h31(i+vec3(0.,1.,1.)),h31(i+1.),f.x),f.y),f.z);}
      vec3 S(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}   /* 色は見た目（sRGB）の数字で書く */
      void main(){float d=vW.x,ns=vn3(vP*5200.),lp=vn3(vP*1700.)*.6+vn3(vP*4100.+7.)*.4;vec3 col;
        if(vW.y<.5){   /* かべ：表皮（うすい肌色の線）→ 真皮（白っぽい桃色）→ 脂肪（黄）→ 奥は赤黒い。血がにじむ */
          col=mix(S(.8,.6,.5),S(.94,.72,.7),smoothstep(.0,.07,d));col=mix(col,S(.93,.78,.52),smoothstep(.3,.5,d)*.55);col=mix(col,S(.62,.14,.12),smoothstep(.42,.9,d));
          col=mix(col,S(.6,.07,.06),clamp(uBlood*(.3+.7*lp)*smoothstep(.0,.15,d),0.,1.));
          float lit=.5+.5*clamp(dot(normalize(uLdir),uAx)*1.2,0.,1.);col*=lit*mix(1.,.3,smoothstep(.1,1.,d));}
        else{float rr=clamp(vW.y-1.,0.,1.);col=pow(uCol,vec3(2.2))*(.7+.36*lp)*mix(.95,.4,d)*mix(1.,.5,rr*rr);col=mix(col,S(.42,.04,.04),clamp(uBlood*(.5+.5*lp),0.,1.));
          vec3 v=normalize(vV),l=normalize((viewMatrix*vec4(uLdir,0.)).xyz),a=normalize((viewMatrix*vec4(uAx,0.)).xyz);a=normalize(a+(vec3(lp,ns,0.)-.5)*.5);col+=pow(max(dot(a,normalize(l+v)),0.),50.)*uWet*.35;}
        col=mix(col,S(.3,.03,.035),uClose*smoothstep(-.02,.22,d));   /* 縫って寄せるほど、中は暗く見えなくなる */
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const well=new THREE.Mesh(wgeo,wmat);well.frustumCulled=false;well.visible=false;well.renderOrder=.5;
  let wLevel=.0011;   /* 底（中身の面）の深さ */
  function wellUpdate(){if(!st.hole||st.shut)return;const R=RH+.00006;let top=0;
    for(let k=0;k<WA;k++){const a=k/WA*Math.PI*2,mp=clMap(Math.cos(a)*R,Math.sin(a)*R,g3),x=mp[0],y=mp[1],h=surf(x,y)+.00004;top+=h/WA;for(let z=0;z<WZ;z++){const j=z*WA+k,dz=z===0?0:WD*z/(WZ-1);wld(x,y,h-dz,_p);wpos[j*3]=_p.x;wpos[j*3+1]=_p.y;wpos[j*3+2]=_p.z;wat[j*2]=z/(WZ-1);wat[j*2+1]=0;}}
    const c0=WA*WZ,lv=Math.min(WD*.98,wLevel);wld(0,0,top-lv+.00025,_p);wpos[c0*3]=_p.x;wpos[c0*3+1]=_p.y;wpos[c0*3+2]=_p.z;wat[c0*2]=lv/WD;wat[c0*2+1]=1;
    for(let k=0;k<WA;k++){const a=k/WA*Math.PI*2,j=c0+1+k,mp=clMap(Math.cos(a)*R,Math.sin(a)*R,g3);wld(mp[0],mp[1],top-lv,_p);wpos[j*3]=_p.x;wpos[j*3+1]=_p.y;wpos[j*3+2]=_p.z;wat[j*2]=lv/WD;wat[j*2+1]=2;}
    wgeo.attributes.position.needsUpdate=true;wgeo.attributes.aW.needsUpdate=true;st.top=top;}

  const g=new THREE.Group();g.add(decal,well);
  function update(){if(!st.on)return;st.fm=0;for(let k=0;k<NS;k++)st.fm+=st.fill[k]/NS;skinUpdate();decalUpdate();wellUpdate();
    DU.uHole.value=st.hole;DU.uCut.value=st.cut;DU.uPunct.value=st.punct;DU.uDome.value=clamp(st.amp*(st.wall*.13+.87*Math.pow(st.fm,.85)),0,1.2);DU.uTrauma.value=st.trauma;DU.uHeal.value=st.heal;DU.uCalm.value=st.calm;DU.uMark.value=st.mark;decal.visible=st.heal<1||st.mark>0;DU.uCl.value.set(st.cl[0],st.cl[1],st.cl[2]);DU.uPad.value=Math.min(1,st.pad);WU.uClose.value=ss(0,.3,clM())*.9;st.shut=clM()>.985?1:0;well.visible=!!st.hole&&!st.shut;st.ver++;st.dirty=false;}
  function reset(){st.fill.fill(1);st.wall=1;st.pd=st.tent=st.tw=0;st.hole=0;st.cut=0;st.punct=1;st.trauma=0;st.heal=st.calm=st.mark=0;st.cl[0]=st.cl[1]=st.cl[2]=0;st.shut=st.pad=st.thr=0;st.bulge.b=0;st.su.h=0;for(const d of st.dents)d.d=0;BA.fill(0);bg.globalCompositeOperation='source-over';bg.fillStyle='#000';bg.fillRect(0,0,BS,BS);btex.needsUpdate=true;wLevel=.0012;WU.uBlood.value=0;st.dirty=true;}
  /* 穴のまんなか（肌の高さ）の場所 */
  const holeP=(o,lift=0)=>surfP(0,0,o,lift);
  /* 吸引器のノズルを置く所：穴のまんなかの、吸いこまれる前の高さ */
  const seatP=o=>{const h=bh(0,0)+D(0,0)-(st.su.h!==0?suD(0,0):0);return wld(0,0,h,o);};
  const HV={};for(const n in sh.HU)HV[n]=sh.HU[n].value[K0];sh.HU.uCyCl.value[K0]=DU.uCl.value;   /* 肌の材質の数字（この粉瘤の分） */
  const _c=new THREE.Vector3();
  function view(cam){const m=cam.matrixWorldInverse;holeP(_c).applyMatrix4(m);HV.uCyHoleV.set(_c.x,_c.y,_c.z,st.on&&st.hole&&!st.shut?RH:0);HV.uCyHoleAx.copy(N).transformDirection(m);
    HV.uCyC.copy(C).applyMatrix4(m);HV.uCyTx.copy(Tx).transformDirection(m);HV.uCyTy.copy(Ty).transformDirection(m);HV.uCyDome.set(domeA(),domeR(),0,st.on?1:0);}
  /* 描く前に毎コマ呼ぶ：道具の押し（main.js の PU＝uPrC・uPrD・uPrK）が変わっていたら、肌を作り直す。押していない・遠いときは、何もしない */
  function pre(cam){if(!st.on)return;const c=U.uPrC.value,d=U.uPrD.value;let sig='0';
    if(c.w>0&&(d.w!==0||d.x!==0||d.y!==0||d.z!==0)){toL(c.x,c.y,c.z,L);if(Math.hypot(L[0],L[1])<RG+3*c.w&&Math.abs(L[2])<.03+3*c.w)sig=c.x+','+c.y+','+c.z+','+c.w+','+d.x+','+d.y+','+d.z+','+d.w+','+U.uPrK.value;}
    if(sig!==PR.sig){PR.sig=sig;if(sig==='0'){PR.w=0;PR.dx=PR.dy=PR.dz=0;DU.uF3.value.w=0;st.td.d=0;st.tb.b=0;}
      else{PR.R=c.w;PR.K=U.uPrK.value;PR.cx=c.x;PR.cy=c.y;PR.cz=c.z;PR.lx=L[0];PR.ly=L[1];PR.lz=L[2];PR.dx=d.x;PR.dy=d.y;PR.dz=d.z;PR.w=d.w;if(PR.w===0&&(d.x||d.y||d.z))PR.w=1e-12;
        /* ふくらみの上を押したとき：輪の沈みだけでは小さくて見えないので、中身ごと広くへこみ、反対側が少しふくらむ（中に詰まったものが動く感じ）。しぼむほど小さく */
        const r=Math.hypot(L[0],L[1]),k=(1-ss(RD*.75,RD*1.25,r))*(.3+.7*st.fm)*(1-st.heal),t=st.td,q=st.tb;t.x=L[0];t.y=L[1];t.d=Math.max(0,d.w)*1.7*k;
        if(r>1e-5){const m=Math.min(.0075,RD*.9+r)/r;q.x=L[0]-L[0]*m;q.y=L[1]-L[1]*m;q.b=t.d*.3*ss(.0012,.004,r);}else q.b=0;
        DU.uF3.value.set(L[0],L[1],Math.max(.001,c.w)+.004*k,clamp(d.w/.0016,0,1)*softC);}
      st.dirty=true;}
    if(st.dirty)update();view(cam);}
  /* なしにする：点の位置・向き・やわらかさを、もとにもどす。ありにもどす：on() */
  function off(){if(!st.on)return;st.on=false;const P=pa.array,Q=na.array;for(let k=0;k<nI;k++){const i=ids[k]*3;for(let j=0;j<3;j++){P[i+j]=base[i+j];Q[i+j]=normal[i+j];if(live){live.pos[i+j]=base[i+j];live.nor[i+j]=normal[i+j];}}}for(let k=0;k<nI;k++){const i=ids[k]*3;offA.array[i]=offA.array[i+1]=offA.array[i+2]=0;}range(pa);range(na);range(offA);softSet(false);g.visible=false;HV.uCyHoleV.w=0;HV.uCyDome.w=0;PR.sig='';}
  function on(){if(st.on)return;st.on=true;softSet(true);g.visible=true;st.dirty=true;PR.sig='';update();}
  softSet(true);
  return {g,decal,st,C,N,Tx,Ty,A0,RD,RG,RH,NS,D,edge,eg,surf,surfR,surfP,surfN,gradD,loc,wld,dirW,bh,nearP,update,reset,view,pre,on,off,holeP,seatP,bleed,bleedRing,unbleed,soak,fadeBlood,DU,WU,ids,softC,
    set level(v){wLevel=v;},get level(){return wLevel;},get count(){return nI;},tris:didx.length/3+widx.length/3};
}
