/* サンタのひげと帽子（2026-12-18、枝 hanakakusen-santa）。見た目だけ（抜く・剃るはできない）なので、軽い作りにした：
   - ひげ：毛を1本ずつ描かない。①ひげのかたまりの形（下地、毛の絵つき）の上に、②毛束の絵を貼った板（うねった巻き毛の絵が6種類）を数百枚かさねる。鼻の真下の口ひげ〜ほお〜あご〜胸まで
   - 帽子：頭にそう所は dress.js のターバンの形（ふちを眉のすぐ上まで下げたもの）を赤くして使い、その上に、先のとがった三角の布（重さで横へ折れて垂れる）、太い白いふち、先の白い玉
   絵は1枚（1024四方）だけ。肌の材質・肌の絵にはさわらない。数字は Claude の下書き（作者が見て決める） */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function rng(seed){let s=seed>>>0;return (a=0,b=1)=>{s=(s*1664525+1013904223)>>>0;return a+(b-a)*s/4294967296;};}

/* 毛束の絵：横4×たて2の8ます（1ます 256×512）。0〜5＝うねった束、6＝まばらな毛（ふちのなじませ）、7＝ふわふわ（帽子のふち・玉） */
function hairAtlas(THREE){const S=1024,TW=256,TH=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true}),r=rng(4127);g.lineCap='round';g.lineJoin='round';
  const tone=(v,a)=>{const k=clamp(v,0,1);return `rgba(${Math.round(lerp(104,255,k))},${Math.round(lerp(100,253,k))},${Math.round(lerp(94,248,k))},${a})`;};
  /* 1本の毛：点の列を、根元から先へ細く。明るさ v */
  const hair=(pts,w,v,a)=>{g.strokeStyle=tone(v,a);const n=pts.length-1,cut=Math.max(1,Math.floor(n*.6));for(const [i0,i1,k] of [[0,cut,1],[cut,n,.6]]){if(i1<=i0)continue;g.lineWidth=w*k;g.beginPath();g.moveTo(pts[i0][0],pts[i0][1]);for(let i=i0+1;i<=i1;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke();}};
  for(let t=0;t<8;t++){const ox=(t%4)*TW,oy=(t>>2)*TH;g.save();g.beginPath();g.rect(ox+2,oy+2,TW-4,TH-4);g.clip();
    if(t===7){/* ふわふわ：根元（上）から、ほうぼうへ広がる細い毛 */
      for(let i=0;i<520;i++){const a0=r(-.42,.42)+r(-.12,.12),l=r(190,480)*(1-.35*Math.abs(a0)),bd=r(-.7,.7),pts=[];let x=ox+TW/2+r(-38,38),y=oy+8,a=a0;for(let k=0;k<=9;k++){pts.push([x,y]);a+=bd/9;x+=Math.sin(a)*l/9;y+=Math.cos(a)*l/9;}hair(pts,r(.9,1.7),clamp(.5+.4*i/520+r(-.22,.2),0,1),.8);}
      g.restore();continue;}
    if(t===6){/* まばらな短い毛 */for(let i=0;i<120;i++){const x0=ox+TW/2+r(-100,100),l=r(200,480),c1=r(-30,30),p0=r(0,6.28),q0=r()<.5?r(0,30):r(0,130),pts=[];for(let k=0;k<=12;k++){const u=k/12;pts.push([x0+c1*u*u+Math.sin(u*5+p0)*7*u,oy+6+q0+u*(l-q0)]);}hair(pts,r(1,1.6),r(.5,1),.9);}g.restore();continue;}
    /* うねった巻き毛の束：まんなかの線が左右へ大きくうねり、先でくるっと巻く。毛は1本ずつ、うねりの大きさ・ずれ・終わりの場所がちがう（太いひもに見えないように、はみ出す毛を多く） */
    const wav=[2.2,2.7,1.8,3.1,2.4,2.9][t],amp=[46,38,54,34,44,40][t],ph=r(0,6.28),cu=[1,-1,1,-1,-1,1][t];
    const line=(o,dA,dP,dY,end,fz,fp)=>{const pts=[],N=34;let cx=0,cy=0;for(let k=0;k<=N;k++){const u=k/N*end,s1=Math.sin(u*Math.PI*wav+ph+dP),nar=.6+.5*Math.sin(Math.min(1,u*1.2)*2.5),x=(s1-Math.sin(ph+dP)*(1-u))*amp*dA*(.4+.6*u)+o*nar*(1+.35*Math.cos(u*Math.PI*wav*2)),y=14+dY+u*385+Math.cos(u*Math.PI*wav+ph)*o*.22;pts.push([ox+TW/2+(x+Math.sin(u*21+fp)*fz*u)*.86,oy+y]);cx=x*.86;cy=y;}
      if(end>.97){const R=r(20,38);for(let k=1;k<=14;k++){const a=k/14*r(4.3,5),q=R*(1-.5*k/14);pts.push([ox+TW/2+cx+cu*Math.sin(a)*q,oy+cy+(1-Math.cos(a))*q]);}}return pts;};
    for(let i=0;i<620;i++){const L=i/620,o=(r()+r()-1)*74,fly=r()<.14,e=r()<.5?1:r(.6,1),pts=line(o,r(.82,1.2),r(-.22,.22)*(fly?3:1),r(0,34),e,fly?r(5,12):r(0,4),r(0,6.28));
      hair(pts,r(.9,1.7),clamp(.36+.4*L+r(-.3,.3)+.16*Math.sin(o*.13+t*2)+.14*(1-Math.abs(o)/74),0,1),.85);}
    g.restore();}
  /* 透けている所の色を、まわりの毛の色でうめる（縮めたときに、ふちが黒くならないように）。canvas は透けた所の色を覚えないので、画素で持つ */
  const im=g.getImageData(0,0,S,S).data,out=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){const a=im[i*4+3];if(a>40){out[i*4]=im[i*4];out[i*4+1]=im[i*4+1];out[i*4+2]=im[i*4+2];}else{out[i*4]=222;out[i*4+1]=218;out[i*4+2]=208;}out[i*4+3]=a;}
  /* 1ますの横1列ごとに、毛のある所の絵を、外へ折り返してうつす（下地は透けさせないので、絵のどこを使っても毛に見える） */
  for(let ty=0;ty<S;ty++)for(let q=0;q<4;q++){const b=ty*S+q*TW;let a0=-1,a1=-1;for(let x=0;x<TW;x++)if(im[(b+x)*4+3]>120){if(a0<0)a0=x;a1=x;}if(a0<0||a1-a0<24)continue;const w=a1-a0;for(let x=0;x<TW;x++){const i=(b+x)*4;if(im[i+3]>40)continue;let z=x<a0?a0+(a0-x)%w:x>a1?a1-(x-a1)%w:x,g0=0;while(im[(b+z)*4+3]<=40&&g0++<w)z=z+1>a1?a0:z+1;const j=(b+z)*4;out[i]=im[j];out[i+1]=im[j+1];out[i+2]=im[j+2];}}
  const tx=new THREE.DataTexture(out,S,S,THREE.RGBAFormat);tx.colorSpace=THREE.SRGBColorSpace;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.flipY=false;tx.anisotropy=4;tx.needsUpdate=true;return tx;}

/* 板をためる入れ物（場所・向き・絵の場所・明るさ） */
function Buf(THREE){const p=[],n=[],uv=[],c=[],ix=[];return {p,n,uv,c,ix,count:()=>p.length/3,
  v(P,N,u,w,s,w2=1,b2=1){p.push(P.x,P.y,P.z);n.push(N.x,N.y,N.z);uv.push(u,w);c.push(s,s*w2,s*b2);return p.length/3-1;},
  mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);const m=new THREE.Mesh(g,mat);m.frustumCulled=false;return m;}};}

export function createSanta(THREE,{T,pos,nor,my,sn,pg,C,edge,dress}){
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),g=new THREE.Group(),r=rng(20261224),tex=hairAtlas(THREE);g.name='santa';
  /* ===== ひげの上のふち（顔のまんなかからの横の長さ ax → 高さ）。まんなかは鼻の真下、ほおは小鼻の横を下がってから、もみあげへ上がる ===== */
  const TOP=[[0,sn-.0022],[.012,sn-.0026],[.02,sn-.0042],[.028,sn-.0062],[.038,sn-.0068],[.048,sn-.004],[.057,sn+.006],[.066,sn+.026],[.074,sn+.056],[.09,sn+.09]];
  const topY=ax=>{let i=0;while(i<TOP.length-2&&ax>TOP[i+1][0])i++;const [a,b]=TOP[i],[c,d]=TOP[i+1],k=clamp((ax-a)/(c-a),0,1);return lerp(b,d,k);};
  const under=(x,y,z,m=0)=>z>-.04&&y<topY(Math.abs(x))+m;

  /* ===== 顔の面：たての軸（x=0,z=Z0）のまわりの半径の地図（向き t×高さ y） ===== */
  const Z0=.0,NT=121,NY=96,Y0=-.2,Y1=.06,TM=1.95,R=new Float32Array(NT*NY);
  for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2]-Z0;if(y<Y0||y>Y1)continue;const t=Math.atan2(x,z);if(Math.abs(t)>TM)continue;const a=Math.round((t+TM)/(2*TM)*(NT-1)),b=Math.round((y-Y0)/(Y1-Y0)*(NY-1)),q=Math.hypot(x,z);if(q>R[b*NT+a])R[b*NT+a]=q;}
  for(let k=0;k<20;k++){const o=R.slice();let e=0;for(let j=0;j<NY;j++)for(let i=0;i<NT;i++){if(o[j*NT+i]>0)continue;let m=0,w=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>=NT||b>=NY)continue;const v=o[b*NT+a];if(v>0){m+=v;w++;}}if(w)R[j*NT+i]=m/w;else e++;}if(!e)break;}
  const rad=(t,y)=>{const u=clamp((t+TM)/(2*TM)*(NT-1),0,NT-1.001),v=clamp((y-Y0)/(Y1-Y0)*(NY-1),0,NY-1.001),i=u|0,j=v|0,fu=u-i,fv=v-j,k=j*NT+i;return lerp(lerp(R[k],R[k+1],fu),lerp(R[k+NT],R[k+NT+1],fu),fv);};

  /* ===== ひげのかたまり：向き t（左右 ±105°）× 上から下 v（0〜1） ===== */
  const TB=1.83,yTop=t=>{let y=topY(0);for(let k=0;k<6;k++)y=topY(Math.abs(Math.sin(t))*rad(t,clamp(y,Y0,Y1)));return y;};
  const yBot=t=>lerp(-.285,-.15,Math.pow(Math.abs(t)/TB,1.6));
  const hull=(t,v)=>{const yt=yTop(t),yb=yBot(t),y=lerp(yt,yb,v),d=yt-y,c=Math.cos(t);
    /* もとの半径：あごより下は、首へひっこまないように あごの高さの半径のまま */
    const yr=Math.max(y,pg+.006),r0=Math.max(rad(t,yr),y<my?rad(t,Math.max(yr,my-.006))*.985:0),side=ss(.5,1.3,Math.abs(t));
    const th=.0012+lerp(.02,.034,side)*ss(0,.045,d)+.012*ss(.03,.11,d)-.006*ss(.14,.25,d),tail=1-.3*ss(.5,1,v)*(.4+.6*Math.abs(t)/TB);
    const q=(r0+th)*tail;return V(Math.sin(t)*q,y,Z0+c*q*(1-.04*ss(.1,.2,d)));};
  const hullN=(t,v)=>{const e=.01,a=hull(t-e,v),b=hull(t+e,v),c=hull(t,Math.max(0,v-e)),d=hull(t,Math.min(1,v+e));return V().crossVectors(b.sub(a),c.sub(d)).normalize();};
  const matH=new THREE.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.78,envMapIntensity:.8,side:THREE.DoubleSide}),matC=matH.clone();matC.alphaTest=.34;
  /* 板は裏から見ても同じ明るさに（裏返しの法線だと、板の半分が黒くなる） */
  matC.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};matC.customProgramCacheKey=()=>'santa-hair1';
  const tile=(k,u,v)=>[((k%4)+lerp(.03,.97,u))/4,((k>>2)+lerp(.015,.985,v))/2];
  {const b=Buf(THREE),NA=48,NB=30;for(let j=0;j<=NB;j++)for(let i=0;i<=NA;i++){const t=lerp(-TB,TB,i/NA),v=Math.max(.014,j/NB),P=hull(t,v),N=hullN(t,v);P.addScaledVector(N,-.004*ss(0,.06,v)+.0012*Math.sin(t*31+v*40)*ss(.05,.12,v));
      const [a,c]=[(.04+.06*((i%8)/8)),.1+.3*((j%6)/6)];b.v(P,N,a+.055,c*.5,.66+.1*Math.sin(t*23)*Math.sin(v*31),1,1.02);}
    for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i;b.ix.push(a,a+NA+1,a+1,a+1,a+NA+1,a+NA+2);}
    const m=b.mesh(matH);m.castShadow=true;m.receiveShadow=false;m.name='beardBase';g.add(m);}

  const bd=Buf(THREE),SEG=5;
  /* 毛束1枚：P0 から、D の向きへ、長さ L・はば W。面の向き N。先へ行くほど下へ垂れ、外へ少し反る */
  function lock(P0,D,N,L,W,k,o={}){const f=r()<.5?1:-1,p=P0.clone(),d=D.clone(),n=N.clone(),s=V(),st=L/SEG,g0=o.g==null?.16:o.g,out=o.out==null?.1:o.out,tw=o.tw||0,sh=o.sh||1,b0=bd.count(),NN=V(),sw=o.sw||0;
    for(let j=0;j<=SEG;j++){const u=j/SEG;s.crossVectors(d,n).normalize();if(tw)s.applyAxisAngle(d,tw*(.4+.6*u));const w=W*.5*(o.w0!=null?lerp(o.w0,1,ss(0,.35,u)):1),lg=sh*lerp(o.s0==null?.72:o.s0,1.03,ss(0,.55,u));
      for(const e of [-1,1]){const [a,c]=tile(k,(e*f+1)/2,u);NN.copy(n).addScaledVector(s,e*.45).addScaledVector(V(0,.22,0),1).normalize();bd.v(V().copy(p).addScaledVector(s,w*e),NN,a,c,lg,1,1.02);}
      if(j<SEG){const a=b0+j*2;bd.ix.push(a,a+1,a+2,a+1,a+3,a+2);p.addScaledVector(d,st);d.addScaledVector(V(0,-1,0),g0).addScaledVector(n,out*(u<.45?1:-.35)).addScaledVector(s,sw*Math.cos(u*5)).normalize();n.addScaledVector(d,-n.dot(d)).normalize();}}}
  /* ほお〜あご〜胸：上の段ほど上にかさなるように、下の段から置く */
  const ROW=13;for(let q=ROW;q>=0;q--){const v0=q/ROW*.86,nn=Math.round(lerp(40,36,ss(0,.3,v0)));for(let i=0;i<nn;i++){const t=clamp(((i+r(-.1,1.1))/nn*2-1)*TB*.99,-TB,TB),v=clamp(v0+r(-.03,.03),.004,.93),P=hull(t,v),N=hullN(t,v),at=Math.abs(t),edge0=v<.05;
      if(edge0&&Math.abs(P.x)<.026)continue;   /* 口ひげの所は、下で別に */
      const L=edge0?r(.024,.036):r(.056,.094)*lerp(1,.9,v),W=edge0?r(.014,.02):r(.034,.052),D=V(Math.sign(t)*.22*ss(0,.8,at)+r(-.35,.35),-1,.1);D.addScaledVector(N,-D.dot(N)).normalize();
      lock(P.addScaledVector(N,edge0?-.0006:r(-.003,.005)),D,N,L,W,Math.floor(r(0,5.999)),{g:.1,out:(edge0?.16:r(.1,.34))*(1-.75*ss(.9,1.4,at)),tw:r(-.5,.5),sh:r(.86,1.04)*lerp(1,.93,v),s0:edge0?.9:.62,w0:.6,sw:r(-.12,.12)});}}
  /* ふちのなじませ：ほおの肌へ、まばらな短い毛 */
  for(let i=0;i<84;i++){const t=r(-1,1)*TB*.97,P=hull(t,.002),N=hullN(t,.012);if(Math.abs(P.x)<.02)continue;const D=V(Math.sign(t)*.2+r(-.4,.4),-1,0);D.addScaledVector(N,-D.dot(N)).normalize();P.y+=r(.0005,.0035);const rr=rad(Math.atan2(P.x,P.z-Z0),P.y)+.0006,tt=Math.atan2(P.x,P.z-Z0);P.x=Math.sin(tt)*rr;P.z=Z0+Math.cos(tt)*rr;lock(P,D,N,r(.014,.022),r(.008,.013),6,{g:.05,out:.1,s0:.95});}
  /* 口ひげ：鼻の真下から左右へ分かれて、ほおの外へ流れ、先がくるっと巻く。下の段から。口はほとんど隠れる */
  for(let q=3;q>=0;q--)for(const sd of [-1,1])for(let i=0;i<19;i++){const u=(i+r(0,1))/19,x=sd*(-.002+u*(.031+.003*q)),y0=topY(Math.abs(x))+.0004-q*.0042-u*.002,t=Math.atan2(x,rad(0,y0)),rr=rad(t,y0),P=V(Math.sin(t)*rr,y0,Z0+Math.cos(t)*rr),N=V(Math.sin(t)*.9,.1-.07*q,Math.cos(t)).normalize();
      const D=V(sd*lerp(.28,1.1,u),-.66-.12*q+.2*u,.42);D.addScaledVector(N,-D.dot(N)*.72).normalize();
      lock(P,D,N,r(.046,.072)*(1-.12*q),r(.022,.032),[0,2,3,4,5,1][Math.floor(r(0,5.999))],{g:.1,out:.36-.05*q,tw:sd*r(-.1,.5),sh:r(.95,1.06),s0:.82,w0:.5,sw:sd*r(0,.16)});}
  /* 鼻のすぐ下のふち：短い毛を2列 */
  for(let i=0;i<90;i++){const x=r(-1,1)*.027,y0=topY(Math.abs(x))+r(-.0008,.0024),t=Math.atan2(x,rad(0,y0)),rr=rad(t,y0),P=V(Math.sin(t)*rr,y0,Z0+Math.cos(t)*rr-.0006),N=V(Math.sin(t)*.8,.25,Math.cos(t)).normalize(),D=V(x*26+r(-.3,.3),-.8,.5);D.addScaledVector(N,-D.dot(N)*.7).normalize();lock(P,D,N,r(.013,.022),r(.008,.013),6,{g:.12,out:.2,s0:.92,sh:1.03});}
  const bm=bd.mesh(matC);bm.name='beard';bm.receiveShadow=false;g.add(bm);

  /* ===== 帽子 ===== */
  const red=new THREE.MeshStandardMaterial({color:0xa8121f,roughness:.92,envMapIntensity:.35,side:THREE.DoubleSide}),fr=Buf(THREE);
  let tb=null;dress.traverse(o=>{if(o.name==='turban')tb=o;if(o.name==='cape'){o.material=o.material.clone();o.material.color.set(0x8c0f1a);o.material.roughness=.9;o.material.envMapIntensity=.3;}});
  /* ふちの輪：ターバンの網（193列×71行。列＝向き、行＝ふち→てっぺん）から、ふちと、そこから上の点を読む */
  const NC=48,loop=[],up=[],outw=[];if(tb){const q=tb.geometry.attributes.position.array,NR=71,at=(i,j)=>V(q[(i*NR+j)*3],q[(i*NR+j)*3+1],q[(i*NR+j)*3+2]);
    for(let k=0;k<=NC;k++){const i=k*4;const e=at(i,0);let j=0,ac=0,pv=e;while(j<NR-1&&ac<.044){const w=at(i,++j);ac+=w.distanceTo(pv);pv=w;}loop.push(e);up.push(pv);outw.push(V(e.x-C[0],0,e.z-C[2]).normalize());}
    /* 頭にそう赤い布：もとの網は細かすぎるので、4列おき・3行おきにへらして作りなおす */
    const p=[],ix=[],RW=24;for(let k=0;k<=NC;k++)for(let j=0;j<=RW;j++){const w=at(k*4,Math.min(NR-1,Math.round(j/RW*(NR-1))));p.push(w.x,w.y,w.z);}for(let k=0;k<NC;k++)for(let j=0;j<RW;j++){const a=k*(RW+1)+j,b=a+RW+1;ix.push(a,b,a+1,b,b+1,a+1);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setIndex(ix);ge.computeVertexNormals();const m=new THREE.Mesh(ge,red);m.castShadow=m.receiveShadow=true;m.name='santaCap';g.add(m);tb.visible=false;}
  const tip=V();
  if(tb){/* とがった布：ふちの輪の少し上から始まり、上へのびて、画面の右へ折れて垂れる */
    const c0=V();for(const w of up)c0.addScaledVector(w,1/up.length);const B=[c0.clone(),V(-.012,c0.y+.12,-.035),V(.075,c0.y+.175,-.03),V(.142,c0.y+.075,-.012),V(.15,c0.y-.035,.018)];
    const bz=u=>{const a=B.map(v=>v.clone());for(let n=a.length-1;n>0;n--)for(let i=0;i<n;i++)a[i].lerp(a[i+1],u);return a[0];},NS=34,p=[],ix=[],Q=new THREE.Quaternion(),U0=V(0,1,0);let pt=U0.clone();const acc=new THREE.Quaternion();
    for(let s=0;s<=NS;s++){const u=s/NS,c=bz(u),t=bz(Math.min(1,u+.02)).sub(bz(Math.max(0,u-.02))).normalize();if(s===0)t.copy(U0).lerp(t,.2).normalize();Q.setFromUnitVectors(pt,t);acc.premultiply(Q);pt=t;const rh=lerp(1.07,.07,Math.pow(u,.74))+.1*Math.sin(Math.min(1,u*2.4)*Math.PI)*(1-u);
      for(let k=0;k<=NC;k++){const a=k/NC*6.2832,w=up[k%NC].clone().sub(c0);w.y*=1-ss(0,.25,u);const wr=1+(.06*Math.sin(a*3+u*9)+.04*Math.sin(a*5-u*17+1)+.045*Math.sin(u*30+a*2+.6)+.02*Math.sin(u*61-a*3))*ss(.08,.3,u);w.multiplyScalar(rh*wr).applyQuaternion(acc).add(c);p.push(w.x,w.y,w.z);}}
    for(let s=0;s<NS;s++)for(let k=0;k<NC;k++){const a=s*(NC+1)+k,b=a+NC+1;ix.push(a,a+1,b,b,a+1,b+1);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setIndex(ix);ge.computeVertexNormals();{const n=ge.attributes.normal.array;for(let s=0;s<=NS;s++)for(let q=0;q<3;q++){const a=s*(NC+1)*3+q,b=a+NC*3,v=(n[a]+n[b])/2;n[a]=n[b]=v;}}
    const m=new THREE.Mesh(ge,red);m.castShadow=m.receiveShadow=true;m.name='santaTail';m.frustumCulled=false;g.add(m);tip.copy(bz(1));}
  /* 白いふち：輪にそった太い帯（たて 約3.6cm・厚み 約2cm）と、ふわふわの板 */
  const tuft=(P,N,L,W,sh)=>{const d=(r()<.34?N.clone().add(V(r(-.55,.55),r(-.6,.6),r(-.55,.55))):N.clone().multiplyScalar(r(.35,.75)).add(V(r(-.35,.35),r(-1,-.5),r(-.3,.3)))).normalize(),s=V().crossVectors(d,N).addScaledVector(V(r(-1,1),r(-1,1),r(-1,1)),.45).normalize(),b0=fr.count(),nn=N.clone().multiplyScalar(.7).add(V(0,.5,.35)).normalize();
    for(let j=0;j<2;j++)for(const e of [-1,1]){const [a,c]=tile(7,(e+1)/2,j?.86:.02);fr.v(P.clone().addScaledVector(d,L*j-.002).addScaledVector(s,W*.5*e),nn,a,c,sh*(j?1.06:.92),1,1.02);}fr.ix.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2);};
  const blob=(fn,A,B2,wrapA,sh)=>{const b0=fr.count();for(let i=0;i<=A;i++)for(let j=0;j<=B2;j++){const [P,N]=fn(i/A,j/B2);const [a,c]=tile(7,.4+.2*((i%4)/4),.2+.25*((j%4)/4));fr.v(P,N.clone().multiplyScalar(.6).add(V(0,.5,.4)).normalize(),a,c,sh,1,1.01);}for(let i=0;i<A;i++)for(let j=0;j<B2;j++){const a=b0+i*(B2+1)+j,b=a+B2+1;fr.ix.push(a,b,a+1,b,b+1,a+1);}};
  if(tb){const ring=(u,w)=>{const f=u*NC,i=Math.min(NC-1,Math.floor(f)),k=f-i,e=loop[i].clone().lerp(loop[i+1],k),t=up[i].clone().lerp(up[i+1],k),o=outw[i].clone().lerp(outw[i+1],k).normalize(),c=e.clone().lerp(t,.5).addScaledVector(o,.004),ax=t.clone().sub(e),h=ax.length();ax.normalize();const n=V().copy(o).addScaledVector(ax,-o.dot(ax)).normalize(),a=w*6.2832,ca=Math.cos(a),sa=Math.sin(a),P=c.addScaledVector(n,ca*.0145).addScaledVector(ax,sa*(h*.5+.003)),N=n.multiplyScalar(ca).addScaledVector(ax,sa*.7).normalize();return [P,N];};
    blob(ring,NC,12,1,.88);
    for(let i=0;i<2100;i++){const u=((i*.6180340)%1),w=(i/2100-.5)*.62+r(-.02,.02),[P,N]=ring(u,w<0?w+1:w);if(P.z<-.05&&r()<.6)continue;tuft(P,N,r(.011,.019),r(.009,.0145),r(.96,1.08));}
    const PR=.0235,pc=tip.clone().add(V(.002,-.014,.004)),sp=(u,v)=>{const a=u*6.2832,b=(v-.5)*Math.PI,N=V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));return [pc.clone().addScaledVector(N,PR),N];};blob(sp,14,9,1,.9);for(let i=0;i<300;i++){const [P,N]=sp(r(),Math.acos(1-2*r())/Math.PI);tuft(P,N,r(.009,.0155),r(.009,.014),r(.98,1.08));}
    const m=fr.mesh(matC);m.castShadow=true;m.name='santaFur';g.add(m);}
  let tris=0;g.traverse(o=>{if(o.isMesh)tris+=o.geometry.index.count/3;});
  return {g,under,topY,tris};}
