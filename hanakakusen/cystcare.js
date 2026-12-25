/* 鼻の角栓除去：粉瘤の、袋を抜いたあとのケアの部品（技術試作3の4、2026-12-20、枝 hanakakusen-cyst-b）。粉瘤が あり のときだけ読む（main.js の cystLoad）
   決まり（順番・押したときのこと・音）は main.js の CC・SE。ここは形だけ
   - createSew  ：針と糸（持針器ではさんだ、まがった針と、青い糸）。粉瘤摘出にはないので、新しく作ったもの
   - createStitches：縫い目（青い糸が3本と、小さな結び目）。肌の高さ（cyst.js の surfP）にそわせる
   - createOint ：軟膏（縫った線の上の、白いつやのあるうすい層）
   - createPatch：ガーゼと、とめるテープ2本。ガーゼの織り目は粉瘤摘出（枝 funryu-prototype）の tools.js の createGauze の写し
   - ointSwab   ：消毒の綿球（acnetools.js）の先を、白い軟膏の色にする・もどす（形はそのまま。粉瘤摘出の caretools.js の setOint と同じ考え）
   縫う線の向き・縫い目の場所は cyst.js の SEW（穴をふさぐ形と同じ数字を使う） */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const THREAD=0x1a357a;
/* 管：点の列（[x,y,z]…）と太さから、毎コマ作り直せる細い管 */
function mkTube(THREE,n,sg,mat){const g=new THREE.BufferGeometry(),pos=new Float32Array(n*sg*3),nor=new Float32Array(n*sg*3),idx=[];
  for(let i=0;i<n-1;i++)for(let k=0;k<sg;k++){const a=i*sg+k,b=i*sg+(k+1)%sg,c=a+sg,d=b+sg;idx.push(a,b,c,b,d,c);}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setIndex(idx);g.attributes.position.setUsage(THREE.DynamicDrawUsage);g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;
  const t=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),q=new THREE.Vector3();
  m.userData.set=(P,rad)=>{u.set(.31,.87,.38);for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],p=P[i];t.subVectors(b,a);if(t.lengthSq()<1e-16)t.set(1,0,0);t.normalize();u.addScaledVector(t,-u.dot(t));if(u.lengthSq()<1e-6)u.set(1,0,0).addScaledVector(t,-t.x);u.normalize();v.crossVectors(t,u);const r=typeof rad==='function'?rad(i/(n-1)):rad;
      for(let k=0;k<sg;k++){const w=k/sg*Math.PI*2;q.copy(u).multiplyScalar(Math.cos(w)).addScaledVector(v,Math.sin(w));const j=(i*sg+k)*3;pos[j]=p.x+q.x*r;pos[j+1]=p.y+q.y*r;pos[j+2]=p.z+q.z*r;nor[j]=q.x;nor[j+1]=q.y;nor[j+2]=q.z;}}
    g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;};
  return m;}
/* 点の列を、なめらかにつないで n 個に */
function spline(THREE,C,n,out){const c=new THREE.CatmullRomCurve3(C,false,'centripetal');for(let i=0;i<n;i++)c.getPoint(i/(n-1),out[i]);return out;}

/* ===== 針と糸 =====
   針は半径 NR の弧（150°）。弧のまんなかを縫う線の上に置いて回すと、片側から入って、反対側へ出る。th＝回した角度（rad） */
export const NR=.0027,NARC=150*Math.PI/180;
export function createSew(THREE){
  const g=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:0xeef1f4,metalness:.95,roughness:.2,envMapIntensity:2.8}),steel2=new THREE.MeshStandardMaterial({color:0xc6ccd3,metalness:.9,roughness:.32,envMapIntensity:2}),gold=new THREE.MeshStandardMaterial({color:0xd7b36a,metalness:.85,roughness:.35,envMapIntensity:1.6}),th=new THREE.MeshStandardMaterial({color:THREAD,roughness:.42,metalness:0,envMapIntensity:.8});
  /* まがった針 */
  const N=28,np=Array.from({length:N},(_,i)=>{const a=i/(N-1)*NARC;return new THREE.Vector3(Math.cos(a)*NR,0,Math.sin(a)*NR);}),needle=mkTube(THREE,N,8,steel);needle.userData.set(np,u=>.00003+.00017*ss(0,.28,u));const nd=new THREE.Group();nd.add(needle);g.add(nd);
  /* 持針器：先でまっすぐはさむ → 留め具 → 2本の柄と指の輪（+X が手もと） */
  const h=new THREE.Group(),box=(w,d,e,x,y,z,m,ry=0,rz=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,d,e),m);b.position.set(x,y,z);b.rotation.set(0,ry,rz);h.add(b);return b;},cyl=(r1,r2,L,x,y,z,m,rz)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,L,12),m);b.rotation.z=-Math.PI/2+rz;b.position.set(x,y,z);h.add(b);return b;};
  for(const s of [-1,1]){const j=new THREE.Mesh(new THREE.CylinderGeometry(.0013,.00055,.0125,10),steel);j.rotation.z=-Math.PI/2;j.position.set(.0055,s*.00055,0);j.scale.set(1,1,.62);h.add(j);const k=box(.0062,.00035,.0011,.0026,s*.00022,0,gold);k.renderOrder=3;
    cyl(.0016,.0013,.062,.044,s*.0019,0,steel,s*-.036);const r=new THREE.Mesh(new THREE.TorusGeometry(.0078,.0013,8,28),steel);r.position.set(.083,s*.0092,0);h.add(r);}
  {const p=new THREE.Mesh(new THREE.CylinderGeometry(.0024,.0024,.0032,18),steel2);p.rotation.x=Math.PI/2;p.position.set(.0135,0,0);h.add(p);const q=new THREE.Mesh(new THREE.CylinderGeometry(.0009,.0009,.0037,12),gold);q.rotation.x=Math.PI/2;q.position.set(.0135,0,0);h.add(q);}
  h.scale.setScalar(.74);g.add(h);
  /* 糸（針のおしりから） */
  const TN=34,tp=Array.from({length:TN},()=>new THREE.Vector3()),thread=mkTube(THREE,TN,6,th);g.add(thread);
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});g.visible=false;
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4(),A=new THREE.Vector3();
  /* 弧の上の点（世界）。ph＝針の座標での角度（0＝入る側の肌の高さ、−π＝出る側） */
  const arc=(ph,o)=>o.copy(nd.position).addScaledVector(X,Math.cos(ph)*NR).addScaledVector(Z,Math.sin(ph)*NR);
  return {g,nd,h,thread,tp,arc,X,Y,Z,NARC,
    /* 針：c＝弧のまんなか、n＝肌の向き、x＝入る側の向き、t＝回した角度 */
    needle(c,n,x,t){Z.copy(n).normalize();X.copy(x).addScaledVector(Z,-x.dot(Z)).normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);nd.quaternion.setFromRotationMatrix(M).multiply(new THREE.Quaternion().setFromAxisAngle(A.set(0,1,0),t));nd.position.copy(c);},
    /* 持針器：p＝はさむ所、d＝手もとの向き、n＝肌の向き（はさむ面をそろえる） */
    hold(p,d,n){const x=A.copy(d).normalize(),y=new THREE.Vector3().crossVectors(n,x);if(y.lengthSq()<1e-8)y.set(0,1,0);y.normalize();M.makeBasis(x,y,new THREE.Vector3().crossVectors(x,y));h.quaternion.setFromRotationMatrix(M);h.position.copy(p);},
    line(C,r){spline(THREE,C,TN,tp);thread.visible=r>1e-6;if(thread.visible)thread.userData.set(tp,r);}};
}

/* ===== 縫い目：青い糸3本と、小さな結び目 =====
   set(i,k,up)：i 本目。k＝あらわれる 0〜1、up＝まだしまっていない糸のたわみ（m）。place(cy)：肌の形にそわせる */
export function createStitches(THREE,SEW){
  const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:THREAD,roughness:.42,metalness:0,envMapIntensity:.9}),L=[],N=18,R=.00015,E=.0017,a=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Vector3();
  const ld=SEW.ld,pd=[-ld[1],ld[0]];   /* 線の向きと、線をまたぐ向き（粉瘤の面の座標） */
  for(let i=0;i<3;i++){const s=new THREE.Group(),P=Array.from({length:N},()=>new THREE.Vector3()),bar=mkTube(THREE,N,7,mat),T=[0,1].map(()=>({P:Array.from({length:7},()=>new THREE.Vector3()),m:mkTube(THREE,7,6,mat)})),K=[0,1,2].map(()=>new THREE.Mesh(new THREE.SphereGeometry(1,10,8),mat));s.add(bar,...T.map(t=>t.m),...K);s.visible=false;L.push({s,P,bar,T,K,k:0,up:0});}
  /* 描くのは1回にまとめる：部品（糸・先・結び目）は計算だけに使い、点を1つの網に写す（別々に描くと、3針で28回になった） */
  const parts=[];for(const o of L)for(const m of [o.bar,...o.T.map(t=>t.m),...o.K])parts.push({o,m});
  let nv=0;const ix=[];for(const q of parts){q.b=nv;const G=q.m.geometry;for(const v of G.index.array)ix.push(v+nv);nv+=G.attributes.position.count;}
  const MG=new THREE.BufferGeometry(),mp=new Float32Array(nv*3),mn=new Float32Array(nv*3);MG.setAttribute('position',new THREE.BufferAttribute(mp,3).setUsage(THREE.DynamicDrawUsage));MG.setAttribute('normal',new THREE.BufferAttribute(mn,3).setUsage(THREE.DynamicDrawUsage));MG.setIndex(ix);
  const mesh=new THREE.Mesh(MG,mat);mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;mesh.renderOrder=1.5;g.add(mesh);
  function pack(){for(const {o,m,b} of parts){const A=m.geometry.attributes,sp=A.position.array,sn=A.normal.array,on=o.s.visible&&m.visible,z=m.scale.x,c=m.position;for(let i=0;i<sp.length;i+=3){const j=b*3+i;if(!on){mp[j]=mp[j+1]=mp[j+2]=0;continue;}mp[j]=sp[i]*z+c.x;mp[j+1]=sp[i+1]*z+c.y;mp[j+2]=sp[i+2]*z+c.z;mn[j]=sn[i];mn[j+1]=sn[i+1];mn[j+2]=sn[i+2];}}MG.attributes.position.needsUpdate=true;MG.attributes.normal.needsUpdate=true;}
  g.visible=false;
  function place(cy){if(!g.visible)return;for(let i=0;i<3;i++){const o=L[i];if(!o.s.visible)continue;const t=SEW.at[i],sd=1,r=R*Math.min(1,o.k*2),kn=ss(.45,1,o.k);
      const at=(v,lift,out,dx=0)=>{const x=ld[0]*(t+dx)+pd[0]*v,y=ld[1]*(t+dx)+pd[1]*v;cy.surfP(x,y,out,lift);};
      for(let j=0;j<N;j++){const u=j/(N-1),c=Math.cos(Math.PI*u),w=Math.sin(Math.PI*u);at(E*c,-.0004+.00068*Math.pow(w,.35)+o.up*w,o.P[j],.00008*Math.sin(u*9+i));}o.bar.userData.set(o.P,r);
      /* 結び目（線から少しずれた所）と、短く切った糸の先2本 */
      const kv=sd*.00085;for(let j=0;j<3;j++){const m=o.K[j];at(kv+(j-1)*.00024,.00034+(j===1?.00013:0)+o.up*.8,m.position,j===1?0:(j-1)*.00016);const z=(j===1?.00032:.00026)*kn;m.scale.setScalar(Math.max(1e-6,z));m.visible=kn>.02;}
      for(let j=0;j<2;j++){const q2=o.T[j],e=j?1:-1;for(let c=0;c<7;c++){const u=c/6;at(kv+sd*(j?.00105:.00035)*u,.0004+o.up*.8+.0008*u*(1-.4*u),q2.P[c],e*(j?.00042:.00078)*u*kn);}q2.m.visible=kn>.05;if(q2.m.visible)q2.m.userData.set(q2.P,R*.95);}}pack();}
  return {g,place,E,ks:()=>L.map(o=>g.visible&&o.s.visible?1:0),set(i,k,up=0){const o=L[i];o.k=k;o.up=up;o.s.visible=k>.01;g.visible=L.some(z=>z.s.visible);},tris:()=>L.filter(o=>o.s.visible).length*(N*14+2*7*12+3*140)};
}

/* ===== 軟膏：縫った線の上の、白いつやのある層。k＝塗った量 0〜1 ===== */
export function createOint(THREE,SEW){
  const NR2=11,NA=36,n=1+NR2*NA,pos=new Float32Array(n*3),idx=[],Q=[],g=new THREE.BufferGeometry(),p=new THREE.Vector3(),ld=SEW.ld;Q.push([0,0,0]);
  const h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
  for(let i=1;i<=NR2;i++)for(let k=0;k<NA;k++){const r=i/NR2,a=k/NA*Math.PI*2,e=1+.1*Math.sin(a*3+1.2)+.07*Math.sin(a*5+.4)+.04*Math.sin(a*9);Q.push([Math.cos(a)*r*.0047*e,Math.sin(a)*r*.0027*e,r]);}
  const vi=(i,k)=>i===0?0:1+(i-1)*NA+(k%NA);for(let k=0;k<NA;k++)idx.push(0,vi(1,k),vi(1,k+1));for(let i=1;i<NR2;i++)for(let k=0;k<NA;k++)idx.push(vi(i,k),vi(i+1,k),vi(i+1,k+1),vi(i,k),vi(i+1,k+1),vi(i,k+1));
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
  const mat=new THREE.MeshStandardMaterial({color:0xf4f1e6,roughness:.2,metalness:0,envMapIntensity:1.5,transparent:true,opacity:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;m.renderOrder=1.6;m.visible=false;
  let K=0;
  return {g:m,set(k){K=k;m.visible=k>.02;mat.opacity=.5+.42*k;},
    place(cy){if(!m.visible)return;const s=.62+.38*K;for(let j=0;j<n;j++){const a=Q[j],u=a[0]*s,v=a[1]*s,x=ld[0]*u-ld[1]*v,y=ld[1]*u+ld[0]*v,w=.00062*K*Math.pow(Math.max(0,1-a[2]*a[2]),.55)*(.78+.3*Math.sin(u*2600+v*900)*Math.sin(v*3100-1)+.12*h(Math.round(u*4000),Math.round(v*4000)));cy.surfP(x,y,p,a[2]>=1?-.00012:.0001+w);pos[j*3]=p.x;pos[j*3+1]=p.y;pos[j*3+2]=p.z;}g.attributes.position.needsUpdate=true;g.computeVertexNormals();}};
}

/* ===== ガーゼとテープ =====
   粉瘤の面の座標（x＝Tx、y＝Ty、z＝N）で形を作り、g をそこに置く。drape(hAt)：肌の高さ。shape(k,t1,t2,pe)：k＝ガーゼがのった量、t1・t2＝テープがついた量、pe＝はがれた量 */
export const GA=.0102;
export function createPatch(THREE){
  const NX=23,TH=.0012,g=new THREE.Group(),clothNZ=(x,y)=>{const e=Math.max(Math.abs(x),Math.abs(y))/GA;return e>=1?0:TH*(1-.75*Math.pow(e,6));};
  const grid=(nx,ny,hx,hy,oy)=>{const nv=nx*ny,X=new Float32Array(nv),Y=new Float32Array(nv),pos=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=[],H=new Float32Array(nv);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;X[k]=(i/(nx-1)*2-1)*hx;Y[k]=oy+(j/(ny-1)*2-1)*hy;uv[k*2]=i/(nx-1);uv[k*2+1]=j/(ny-1);if(i<nx-1&&j<ny-1)idx.push(k,k+1,k+nx,k+1,k+nx+1,k+nx);}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(pos,3));q.setAttribute('uv',new THREE.BufferAttribute(uv,2));q.setIndex(idx);return {q,X,Y,H,pos,nv};};
  const CW=256,cv=document.createElement('canvas'),bump=document.createElement('canvas');cv.width=cv.height=bump.width=bump.height=CW;
  {const c=cv.getContext('2d'),b=bump.getContext('2d');c.fillStyle='#f4f2ec';c.fillRect(0,0,CW,CW);b.fillStyle='#707070';b.fillRect(0,0,CW,CW);let s=31;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    const P=8;for(let k=0;k<CW/P+1;k++){const o=k*P;for(const hz of [0,1]){c.strokeStyle=`rgba(255,255,255,${.75+rnd()*.25})`;c.lineWidth=3.2+rnd()*.9;b.strokeStyle='rgba(230,230,230,.9)';b.lineWidth=3.2;for(const d of [c,b]){d.beginPath();for(let t=0;t<=CW;t+=8){const w=Math.sin(t*.05+k*1.3)*1.2+(rnd()-.5)*.6;hz?d.lineTo(t,o+w):d.lineTo(o+w,t);}d.stroke();}}}
    for(let j=0;j<CW/P+1;j++)for(let i=0;i<CW/P+1;i++){c.fillStyle='rgba(168,161,150,.55)';c.fillRect(i*P+2.6,j*P+2.6,2.9,2.9);b.fillStyle='rgba(30,30,30,.8)';b.fillRect(i*P+2.6,j*P+2.6,2.9,2.9);}
    for(let i=0;i<24;i++){const x=rnd()*CW,y=rnd()*CW,r=20+rnd()*50,q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(214,210,200,.14)');q.addColorStop(1,'rgba(214,210,200,0)');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);}
    /* 折ったガーゼの、重なりの線（たて・よこに1本ずつ、うすく） */
    c.strokeStyle='rgba(150,144,134,.28)';c.lineWidth=2;for(const z of [[CW*.5,0,CW*.5,CW],[0,CW*.5,CW,CW*.5]]){c.beginPath();c.moveTo(z[0],z[1]);c.lineTo(z[2],z[3]);c.stroke();}}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const bt=new THREE.CanvasTexture(bump);
  const gm=new THREE.MeshStandardMaterial({map:tex,bumpMap:bt,bumpScale:1.5,roughness:.92,metalness:0,envMapIntensity:.6,transparent:true,side:THREE.DoubleSide}),G0=grid(NX,NX,GA,GA,0),gauze=new THREE.Mesh(G0.q,gm);
  /* テープ：うすい不織布。こまかい点の穴があって、下が少し透ける */
  const tc=document.createElement('canvas');tc.width=256;tc.height=48;{const c=tc.getContext('2d');c.fillStyle='#efe4d2';c.fillRect(0,0,256,48);for(let j=0;j<8;j++)for(let i=0;i<43;i++){c.fillStyle='rgba(150,128,100,.28)';c.beginPath();c.arc(3+i*6+(j%2)*3,3+j*6,1,0,7);c.fill();}c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,0,256,1.5);c.fillStyle='rgba(120,100,80,.3)';c.fillRect(0,46.5,256,1.5);}
  const tt=new THREE.CanvasTexture(tc);tt.colorSpace=THREE.SRGBColorSpace;const T=[-1,1].map(s=>{const G=grid(33,6,.0152,.0025,s*.0071),m=new THREE.MeshStandardMaterial({map:tt,roughness:.6,metalness:0,envMapIntensity:.8,transparent:true,side:THREE.DoubleSide}),me=new THREE.Mesh(G.q,m);return {G,m,me};});
  g.add(gauze,...T.map(t=>t.me));g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;}});gauze.renderOrder=2.5;for(const t of T)t.me.renderOrder=2.55;   /* シートマスク（renderOrder 3・奥行きを書かない）より先に描く。あとに描くと、マスクの上に出て見えた */g.visible=false;
  const curl=(x,y,pe)=>{if(pe<=0)return 0;const d=clamp((x*.75+y*.65)/.032+.5,0,1);return .013*d*ss(0,1,pe*1.7-(1-d)*.7);};   /* 右上のかどから、めくれる */
  return {g,
    drape(hAt){for(const G of [G0,T[0].G,T[1].G])for(let k=0;k<G.nv;k++)G.H[k]=hAt(G.X[k],G.Y[k]);},
    shape(k,t1,t2,pe,al){const put=(G,z)=>{for(let j=0;j<G.nv;j++){G.pos[j*3]=G.X[j];G.pos[j*3+1]=G.Y[j];G.pos[j*3+2]=z(j,G.X[j],G.Y[j]);}G.q.attributes.position.needsUpdate=true;G.q.computeVertexNormals();};
      put(G0,(j,x,y)=>lerp(.006+.0006*Math.sin(x*400+1)*Math.sin(y*330),G0.H[j]+.00012+clothNZ(x,y)*(1+.1*Math.sin(x*900)*Math.sin(y*800)),k)+curl(x,y,pe));gm.opacity=al*ss(0,.35,k);
      T.forEach((t,i)=>{const a=i?t2:t1;t.me.visible=a>.01;if(t.me.visible){put(t.G,(j,x,y)=>{const e=Math.abs(x)/.0152,u=ss(0,1,a*1.8-e*.8);return lerp(.0075+.002*e,t.G.H[j]+.00018+(clothNZ(x,y)>0?clothNZ(x,y)*1.12+.00012:0),u)+curl(x,y,pe);});t.m.opacity=.86*al*ss(0,.4,a);}});g.visible=al*k>.01;},
    tris:()=>g.visible?NX*NX*2+2*32*5*2:0};
}

/* 綿球の先の色：on＝白い軟膏、そうでなければもとの茶色の消毒液 */
export function ointSwab(swab,on){const b=swab.g.children[0],c=b&&b.geometry&&b.geometry.attributes.color;if(!c)return;const u=b.userData;if(!u.cA){const n=c.count,p=b.geometry.attributes.position,A=u.cA=new Float32Array(c.array),B=u.cB=new Float32Array(n*3),R=swab.R;u.r0=b.material.roughness;
    for(let i=0;i<n;i++){const t=ss(R*.5,R*1.15,p.getZ(i)),oi=[.97,.95,.88],wh=[.93,.92,.88];for(let k=0;k<3;k++)B[i*3+k]=lerp(oi[k],wh[k],t);}}
  if(u.on===!!on)return;u.on=!!on;c.array.set(on?u.cB:u.cA);c.needsUpdate=true;b.material.roughness=on?.36:u.r0;}
