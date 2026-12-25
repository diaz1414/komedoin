/* 顔ぜんぶのメイク（試作1）：ターバン（タオル）とケープ。髪の生えぎわ・耳・うしろ頭と、首から下を隠す
   - 形は、その人の頭の点（共通の頭の data/<人>.bin のもとの形）から作る。頭は人ごとに大きさがちがうので、決まった形は使わない
   - ターバン：頭のまんなか（C）から見た「いちばん外の半径」の地図を作り、それを少しふくらませて、タオルの厚みをのせる。
     顔の所だけあけて、あいたふちは丸く巻いてある（ふちからの距離 d で厚みを決める。アイメイクの room.js のターバンと同じ厚みの式）
   - ケープ：首のまわりの半径の地図から、首にそった立ち襟を作り、肩へ広がって下へ落ちる布にする
   数字はどれも Claude の下書き（作者が見て決める） */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const PI=Math.PI,D2R=PI/180;

/* ターバンのあいたふち：頭の正面からの向き（度）→ そこでのふちの高さ（頭の上の y、m） */
export const TURBAN={C:[0,.015,-.006],yFront:.079,yLow:-.058,yBack:-.064,a1:32,a2:86,dip:.0025,
  capEdge:[[0,.072],[24,.071],[48,.052],[64,.012],[72,.008],[82,.03],[96,.033],[106,.026],[114,-.004],[126,-.04],[150,-.052],[180,-.054]],capCol:'#2e2622'};   /* capEdge：キャップのふち［正面からの向き（度）, 高さ］。こめかみ → もみあげ（耳の前で下がる）→ 耳の上（耳のてっぺん .017 より上）→ 耳のうしろ → えり足 */

/* パイル地（タオル）のくり返しの絵（アイメイクの room.js と同じ作り） */
function terry(THREE){const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,S,S);let s=77;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<2600;i++){const px=r()*S,py=r()*S,rad=1+r()*1.6,v=r();for(const ox of [-S,0,S])for(const oy of [-S,0,S]){x.fillStyle=`rgba(${v>.5?255:0},${v>.5?255:0},${v>.5?255:0},${.12+r()*.2})`;x.beginPath();x.arc(px+ox,py+oy,rad,0,7);x.fill();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
/* パイルの色むら（白地に、うすい影の点） */
function pile(THREE){const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,S,S);let s=91;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<2200;i++){const px=r()*S,py=r()*S,rad=.8+r()*1.4;for(const ox of [-S,0,S])for(const oy of [-S,0,S]){x.fillStyle=`rgba(70,60,50,${.03+r()*.05})`;x.beginPath();x.arc(px+ox,py+oy,rad,0,7);x.fill();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}

/* 球の地図（θ＝正面からの向き −π〜π、φ＝上下 −π/2〜π/2）。点ごとに、いちばん外の半径を入れる */
function sphMap(base,C,NT,NP,yMin){const raw=new Float32Array(NT*NP),n=base.length/3;
  for(let i=0;i<n;i++){if(base[i*3+1]<yMin)continue;const dx=base[i*3]-C[0],dy=base[i*3+1]-C[1],dz=base[i*3+2]-C[2],r=Math.hypot(dx,dy,dz);if(r<1e-4)continue;
    const t=Math.atan2(dx,dz),p=Math.asin(clamp(dy/r,-1,1)),it=((Math.floor((t+PI)/(2*PI)*NT)%NT)+NT)%NT,ip=clamp(Math.floor((p+PI/2)/PI*NP),0,NP-1),k=ip*NT+it;if(r>raw[k])raw[k]=r;}
  fill(raw,NT,NP);return raw;}
/* 空いたます目を、まわりのいちばん外でうめる */
function fill(a,NT,NP){for(let pass=0;pass<NP;pass++){let empty=0;const b=a.slice();
    for(let j=0;j<NP;j++)for(let i=0;i<NT;i++){const k=j*NT+i;if(a[k]>0)continue;let m=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const jj=j+dj;if(jj<0||jj>=NP)continue;const v=a[jj*NT+(i+di+NT)%NT];if(v>m)m=v;}if(m>0)b[k]=m;else empty++;}
    a.set(b);if(!empty)break;}}
function blur(a,NT,NP,passes){let b=new Float32Array(a.length);for(let p=0;p<passes;p++){for(let j=0;j<NP;j++)for(let i=0;i<NT;i++){let s=0,w=0;for(let dj=-1;dj<=1;dj++){const jj=j+dj;if(jj<0||jj>=NP)continue;for(let di=-1;di<=1;di++){const q=(dj?1:2)*(di?1:2);s+=a[jj*NT+(i+di+NT)%NT]*q;w+=q;}}b[j*NT+i]=s/w;}const t=a;a=b;b=t;}return a;}
function dilate(a,NT,NP,R){const b=new Float32Array(a.length);for(let j=0;j<NP;j++)for(let i=0;i<NT;i++){let m=0;for(let dj=-R;dj<=R;dj++){const jj=j+dj;if(jj<0||jj>=NP)continue;for(let di=-R;di<=R;di++){const v=a[jj*NT+(i+di+NT)%NT];if(v>m)m=v;}}b[j*NT+i]=m;}return b;}
/* 列のはじめと終わり（うしろのまんなか）は同じ場所。向きをそろえて、すじが出ないように */
function seam(ge,NC,NR){const n=ge.attributes.normal.array;for(let j=0;j<=NR;j++){const a=j*3,b=(NC*(NR+1)+j)*3;for(let k=0;k<3;k++){const v=(n[a+k]+n[b+k])/2;n[a+k]=n[b+k]=v;}}ge.attributes.normal.needsUpdate=true;}
function sampler(a,NT,NP){return (t,p)=>{let u=(t+PI)/(2*PI)*NT-.5,v=(p+PI/2)/PI*NP-.5;v=clamp(v,0,NP-1.001);const i0=Math.floor(u),j0=Math.floor(v),fu=u-i0,fv=v-j0,I=k=>((k%NT)+NT)%NT,j1=Math.min(NP-1,j0+1);
  return lerp(lerp(a[j0*NT+I(i0)],a[j0*NT+I(i0+1)],fu),lerp(a[j1*NT+I(i0)],a[j1*NT+I(i0+1)],fu),fv);};}

export function createDress(THREE,base,opt={}){
  const g=new THREE.Group(),TB=opt.terry||terry(THREE),Q=Object.assign({},TURBAN,opt.turban||{}),C=Q.C;
  const PL=opt.pile||pile(THREE);
  const cloth=(col,rep)=>{const b=TB.clone();b.repeat.set(rep,rep);b.needsUpdate=true;const m=PL.clone();m.repeat.set(rep,rep);m.needsUpdate=true;return new THREE.MeshStandardMaterial({color:col,map:m,roughness:.97,bumpMap:b,bumpScale:.0014,envMapIntensity:.22,side:THREE.DoubleSide});};

  /* ===== ターバン ===== */
  const NT=144,NP=72,raw=sphMap(base,C,NT,NP,-.095)/* 首のつけ根（うしろへ広がる所）は拾わない */,rS=sampler(blur(raw.slice(),NT,NP,1),NT,NP),rE=sampler(blur(dilate(raw,NT,NP,2),NT,NP,4),NT,NP);
  const yb=t=>{const a=Math.abs(t)/D2R;let y=lerp(Q.yFront-Q.dip*Math.cos(t*2.6)*(a<40?1:0),Q.yLow,ss(Q.a1,Q.a2,a));return lerp(y,Q.yBack,ss(110,170,a));};
  const skinPt=(t,p,r,o)=>{const cp=Math.cos(p);o[0]=C[0]+Math.sin(t)*cp*r;o[1]=C[1]+Math.sin(p)*r;o[2]=C[2]+Math.cos(t)*cp*r;return o;};
  /* その向きで、ふちの高さになる φ（上下）をさがす */
  const phiB=t=>{let lo=-85*D2R,hi=85*D2R;const y=yb(t);for(let k=0;k<40;k++){const m=(lo+hi)/2,ym=C[1]+Math.sin(m)*rS(t,m);if(ym<y)lo=m;else hi=m;}return (lo+hi)/2;};
  const NB=720,B=new Float32Array(NB*3),o=[0,0,0];for(let k=0;k<NB;k++){const t=-PI+(k+.5)/NB*2*PI,p=phiB(t);skinPt(t,p,rS(t,p),o);B[k*3]=o[0];B[k*3+1]=o[1];B[k*3+2]=o[2];}
  const distB=(x,y,z)=>{let m=1e9;for(let k=0;k<NB;k++){const dx=x-B[k*3],dy=y-B[k*3+1],dz=z-B[k*3+2],d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return Math.sqrt(m);};
  let rTop=0;for(let k=0;k<64;k++){const t=-PI+k/64*2*PI;rTop+=Math.max(rS(t,88*D2R),rE(t,88*D2R))/64;}   /* てっぺんは、まわりの平均に寄せる（列ごとの半径のちがいで、とがらないように） */
  {const NC=192,NR=70,pos=[],uv=[],idx=[],sk=[0,0,0];
    for(let i=0;i<=NC;i++){const t=-PI+i/NC*2*PI,p0=phiB(t);
      for(let j=0;j<=NR;j++){const u=j/NR,f=.5*u+.5*u*u,p=lerp(p0,PI/2-.0005,f),rs=rS(t,p);skinPt(t,p,rs,sk);
        const d=j===0?0:distB(sk[0],sk[1],sk[2]),re=rE(t,p),pk=ss(78*D2R,89.9*D2R,p);let r0=lerp(rs,Math.max(rs,re),ss(.004,.03,d));r0=lerp(r0,rTop,pk);
        /* やわらかい大きなしわ（ひと回りに3〜5つ）と、ふちと平行な巻きのしわ */
        const fold=.0019*Math.sin(t*3+p*2.3+.7)*Math.sin(p*3.1+t*.8)+.0012*Math.sin(t*5-p*4+2.1)+.0008*Math.sin(d*260+t*1.7);
        const th=.0009+.0112*ss(0,.0075,d)-.0047*ss(.0085,.021,d)+.0016*ss(.021,.045,d)+fold*ss(.012,.04,d);
        skinPt(t,p,r0+th-fold*ss(.012,.04,d)*pk,sk);pos.push(sk[0],sk[1],sk[2]);uv.push(t*.08*9,p*.08*9);}}
    for(let i=0;i<NC;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(idx);ge.computeVertexNormals();seam(ge,NC,NR);
    const m=new THREE.Mesh(ge,cloth('#e9e3d8',3));m.castShadow=true;m.receiveShadow=true;m.name='turban';g.add(m);}

  /* ===== ケープ：首のまわり（たての軸 x=0, z=ZN）の半径の地図 ===== */
  const ZN=-.03,Y0=-.2,Y1=-.04,NY=54,NA=96,cyl=new Float32Array(NA*NY),n=base.length/3;
  for(let i=0;i<n;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2]-ZN;if(y<Y0||y>=Y1)continue;const r=Math.hypot(x,z),t=Math.atan2(x,z),it=((Math.floor((t+PI)/(2*PI)*NA)%NA)+NA)%NA,iy=clamp(Math.floor((y-Y0)/(Y1-Y0)*NY),0,NY-1),k=iy*NA+it;if(r>cyl[k])cyl[k]=r;}
  fill(cyl,NA,NY);const cR=sampler(blur(cyl,NA,NY,2),NA,NY),cylR=(t,y)=>cR(t,((y-Y0)/(Y1-Y0)-.5)*PI);
  {const yc=t=>lerp(-.146,-.104,(1-Math.cos(t))/2),RX=.19,RZ=.115,NC=128,NR=44,pos=[],uv=[],idx=[];
    for(let i=0;i<=NC;i++){const t=-PI+i/NC*2*PI,y0=yc(t),rc=cylR(t,y0),st=Math.sin(t),ct=Math.cos(t),rsh=1/Math.hypot(st/RX,ct/RZ);
      for(let j=0;j<=NR;j++){const s=j/NR;let y,r;
        if(s<.12){const q=s/.12;y=y0+.013*(1-q)-.002*q;r=rc+.0026+.0022*Math.sin(q*PI);}   /* 立ち襟：首にそって、少しふくらむ */
        else{const q=(s-.12)/.88,a=ss(0,.5,q);y=y0-.002-.04*q-.19*ss(.35,1,q);r=lerp(rc+.0035,rsh,a)+.018*ss(.5,1,q)+q*(.0045*Math.sin(t*9+q*2)+.0028*Math.sin(t*17+1.3)+.002*Math.sin(t*4-.6));}
        pos.push(st*r,y,ZN+ct*r);uv.push(t*.15*26,y*26);}}
    for(let i=0;i<NC;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;idx.push(a,a+1,b,b,a+1,b+1);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(idx);ge.computeVertexNormals();seam(ge,NC,NR);
    const m=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:'#2d2926',roughness:.58,metalness:0,envMapIntensity:.4,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;m.name='cape';g.add(m);}
  /* ===== キャップ（2026-11-28、作者の声：タオルのターバンが「謎のヘルメット」に見える。髪型ができるまでの、うすい頭）=====
     頭にぴったりそう、うすい布。ふちは、おでこの生えぎわ → こめかみ → 耳の上を通って（耳は出す） → うしろは、えり足まで。ふちは細く巻いてある。
     はじめて使うときに作る（ターバンだけの人は、作らない） */
  let cap=null;
  const makeCap=()=>{const K=Q.capEdge,ybC=t=>{const a=Math.abs(t)/D2R;let i=0;while(i<K.length-2&&a>K[i+1][0])i++;const [a0,y0]=K[i],[a1,y1]=K[i+1];return lerp(y0,y1,ss(a0,a1,a));};
    const phiC=t=>{let lo=-85*D2R,hi=85*D2R;const y=ybC(t);for(let k=0;k<40;k++){const m=(lo+hi)/2,ym=C[1]+Math.sin(m)*rS(t,m);if(ym<y)lo=m;else hi=m;}return (lo+hi)/2;};
    const rC=sampler(blur(dilate(raw,NT,NP,1),NT,NP,2),NT,NP);
    const NB2=720,B2=new Float32Array(NB2*3),o2=[0,0,0];for(let k=0;k<NB2;k++){const t=-PI+(k+.5)/NB2*2*PI,p=phiC(t);skinPt(t,p,rS(t,p),o2);B2[k*3]=o2[0];B2[k*3+1]=o2[1];B2[k*3+2]=o2[2];}
    const dB=(x,y,z)=>{let m=1e9;for(let k=0;k<NB2;k++){const dx=x-B2[k*3],dy=y-B2[k*3+1],dz=z-B2[k*3+2],d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return Math.sqrt(m);};
    let rT=0;for(let k=0;k<64;k++){const t=-PI+k/64*2*PI;rT+=rC(t,88*D2R)/64;}
    const NC=192,NR=64,pos=[],uv=[],idx=[],sk=[0,0,0];
    for(let i=0;i<=NC;i++){const t=-PI+i/NC*2*PI,p0=phiC(t);
      for(let j=0;j<=NR;j++){const u=j/NR,f=.5*u+.5*u*u,p=lerp(p0,PI/2-.0005,f),rs=rS(t,p);skinPt(t,p,rs,sk);
        const d=j===0?0:dB(sk[0],sk[1],sk[2]),pk=ss(78*D2R,89.9*D2R,p);let r0=lerp(rs,Math.max(rs,rC(t,p)),ss(.002,.012,d));r0=lerp(r0,rT,pk);
        /* 厚み：ふちの巻き（幅5mmほど）と、うすい布。ほんの少しのしわ */
        const th=.0006+.0016*ss(0,.0025,d)*(1-ss(.0045,.0075,d))+.0007*ss(.004,.01,d)+.00025*Math.sin(t*7+p*5.3)*ss(.01,.03,d);
        skinPt(t,p,r0+th,sk);pos.push(sk[0],sk[1],sk[2]);uv.push(t*.08*16,p*.08*16);}}
    for(let i=0;i<NC;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(idx);ge.computeVertexNormals();seam(ge,NC,NR);
    const bm=TB.clone();bm.repeat.set(9,9);bm.needsUpdate=true;
    const m=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:Q.capCol,roughness:.74,bumpMap:bm,bumpScale:.00035,envMapIntensity:.3,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;m.name='cap';g.add(m);return m;};
  /* 頭の上：towel（タオルのターバン）／cap（キャップ）／none（なにもかぶらない） */
  const turbanM=g.getObjectByName('turban');
  let capC=Q.capCol;const setHead=k=>{turbanM.visible=k==='towel';if(k==='cap'&&!cap){cap=makeCap();cap.material.color.set(capC);}if(cap)cap.visible=k==='cap';};
  const setCapColor=h=>{capC=h;if(cap)cap.material.color.set(h);};
  return {g,terry:TB,pile:PL,setHead,setCapColor,dispose(){g.traverse(q=>{if(q.isMesh){q.geometry.dispose();q.material.dispose();}});}};}
