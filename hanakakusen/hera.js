/* 鼻の角栓除去：ヘラ（2026-12-05、技術試作1。ご意見箱の整理 12-04 夜の B2-2「一気に出す道具」「ウォーターピーリング」から）
   形：ステンレスの平たいヘラ（スパチュラ）。刃先はまっすぐで幅 13mm、角は少し丸い。刃は先へ行くほどうすく、手もとへ向かって細くなり、少し反って柄へつづく。
       作者の参考動画（2026-12-05、毛穴スパチュラと、ステンレスのヘラで角栓をこそぐ動画）の、鏡のように映りこむ平たい刃。実在の商品の形・ロゴはない
   置き方：原点＝刃先のまんなか、+x＝手もと（刃がのびる向き）、+y＝刃先にそった向き、+z＝肌の外向き。刃は、刃先を軸に肌から th だけ起きる（tilt）
   刃の上の面（+z の側）に、こそいだ角栓がたまる：
     - 1本ずつの角栓は plugs.js の角栓の絵のまま（main.js が top() で刃の上の場所を出して、毎コマ置く）
     - ペースト（皮脂のかたまり）は、刃先の近くのうすい山（ridge）。deposit() で盛る
   振動（ウォーターピーリング）のとき：柄の小さな灯りがつき、刃先から細かい水のしぶき（mist）が出る。しぶきは場面に直接置く点の群れ（ワールドの座標） */
export function createHera(THREE){
  const g=new THREE.Group(),pv=new THREE.Group(),tilt=new THREE.Group();g.add(pv);pv.add(tilt);
  const bladeM=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:.55,roughness:.26,envMapIntensity:3}),steel=new THREE.MeshStandardMaterial({color:0xeef1f4,metalness:.62,roughness:.24,envMapIntensity:3}),grip=new THREE.MeshStandardMaterial({color:0xdfe3e6,metalness:.6,roughness:.4,envMapIntensity:2.4});   /* 平らで広い面なので、ピンセットと同じ「ほぼ鏡」だと部屋の暗い所だけを映して、ねずみ色の板に見えた。光を受ける分（金属でない分）を少し残して、明るいステンレスに */
  const W=.013,LB=.028,RC=.0016,LH=.064;   /* 刃先の幅・刃の長さ・角の丸み・柄の長さ */
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  /* 刃の形：x（刃先からの距離）→ 半分の幅・厚み・反り（下の面の高さ） */
  const hw=x=>{let h=W/2-(W/2-.0019)*ss(.0075,LB-.001,x);if(x<RC){const u=1-x/RC;h-=RC*(1-Math.sqrt(Math.max(0,1-u*u)))*.9;}return h;};
  const thk=x=>.00009+.00037*ss(0,.0028,x);
  const bow=x=>x<.01?0:6.4*(x-.01)*(x-.01);
  const topZ=x=>bow(x)+thk(x),slope=x=>(topZ(x+.0002)-topZ(Math.max(0,x-.0002)))/(x<.0002?x+.0002:.0004);
  /* --- 刃 --- */
  {const NX=36,NY=12,v=[],ix=[],xs=[];for(let i=0;i<=NX;i++)xs.push(LB*Math.pow(i/NX,1.7));
    const grid=(zf,flip)=>{const o=v.length/3;for(let i=0;i<=NX;i++){const x=xs[i],h=hw(x);for(let j=0;j<=NY;j++)v.push(x,(j/NY*2-1)*h,zf(x));}
      for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const a=o+i*(NY+1)+j,b=a+1,c=a+NY+1,d=c+1;if(flip)ix.push(a,b,c,b,d,c);else ix.push(a,c,b,b,c,d);}};
    grid(topZ,false);grid(bow,true);
    /* わき（左右）と刃先のふち：角をはっきり出すため、点は別に持つ */
    for(const s of [-1,1]){const o=v.length/3;for(let i=0;i<=NX;i++){const x=xs[i],h=hw(x)*s;v.push(x,h,bow(x),x,h,topZ(x));}
      for(let i=0;i<NX;i++){const a=o+i*2,b=a+1,c=a+2,d=a+3;if(s>0)ix.push(a,b,c,b,d,c);else ix.push(a,c,b,b,c,d);}}
    {const o=v.length/3,h=hw(0);for(let j=0;j<=NY;j++){const y=(j/NY*2-1)*h;v.push(0,y,bow(0),0,y,topZ(0));}for(let j=0;j<NY;j++){const a=o+j*2,b=a+1,c=a+2,d=a+3;ix.push(a,b,c,b,d,c);}}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));bg.setIndex(ix);bg.computeVertexNormals();
    /* 平らな鏡は映りこみが1色になり、ねずみ色の板に見える。上と下の面だけ、光の向き（面の向きの数字）を幅の方向へ少し丸めて、磨いた金属の光のうつろいを出す（形は平らなまま） */
    {const N=bg.attributes.normal.array,n2=(NX+1)*(NY+1)*2;for(let i=0;i<n2;i++){const o=i*3,y=v[o+1],x=v[o],sg=N[o+2]>0?1:-1;let nx=N[o]-sg*.05*Math.sin(x*190),ny=N[o+1]+sg*y/.02,nz=N[o+2];const l=Math.hypot(nx,ny,nz);N[o]=nx/l;N[o+1]=ny/l;N[o+2]=nz/l;}bg.attributes.normal.needsUpdate=true;}
    /* 磨いたステンレスの光の帯：幅の方向に、明るいすじを1本（少し片側寄り）。刃先のうすくなる所は少し明るく。色として点に持たせる（平らな面は、映りこみだけでは1色の板に見えるため） */
    {const col=new Float32Array(v.length),nt=(NX+1)*(NY+1)*2;for(let i=0;i<v.length/3;i++){const o=i*3,x=v[o],y=v[o+1],u=y/Math.max(1e-6,hw(x));let b=.8+.24*Math.exp(-Math.pow((u-.22)/.36,2))-.07*u*u+.05*Math.exp(-Math.pow((u+.7)/.16,2));
        if(x<.0028)b*=1.05+.05*(1-x/.0028);b*=1-.1*ss(.012,LB,x);if(i>=nt)b*=.82;const c=Math.pow(Math.min(1,b),2.2);col[o]=c;col[o+1]=c;col[o+2]=c*1.01;}bg.setAttribute('color',new THREE.BufferAttribute(col,3));}
    tilt.add(new THREE.Mesh(bg,bladeM));}
  /* --- 柄：刃のうしろから、同じ反りのまま、まっすぐ。平たい棒（だ円の断面）で、手もとへ少し太くなる --- */
  const ang=Math.atan(slope(LB-.0004)),hx=Math.cos(ang),hz=Math.sin(ang),hb={x:LB-.0006,z:bow(LB)+thk(LB)/2};
  {const NS=22,NR=14,v=[],ix=[];for(let i=0;i<=NS;i++){const t=i/NS,d=t*LH,w=.0019+.0009*ss(0,.3,t)-.0006*ss(.9,1,t),tk=(.00024+.00056*ss(0,.16,t))*(1-.5*ss(.93,1,t)),cx=hb.x+hx*d,cz=hb.z+hz*d;
      for(let k=0;k<NR;k++){const a=k/NR*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=.62,yy=Math.sign(c)*Math.pow(Math.abs(c),e)*w,nn=Math.sign(s)*Math.pow(Math.abs(s),e)*tk;v.push(cx-hz*nn,yy,cz+hx*nn);}}
    for(let i=0;i<NS;i++)for(let k=0;k<NR;k++){const a=i*NR+k,b=i*NR+(k+1)%NR,c=a+NR,d=b+NR;ix.push(a,b,c,b,d,c);}
    const o=v.length/3;v.push(hb.x+hx*LH,0,hb.z+hz*LH);for(let k=0;k<NR;k++)ix.push(NS*NR+k,NS*NR+(k+1)%NR,o);
    const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));hg.setIndex(ix);hg.computeVertexNormals();tilt.add(new THREE.Mesh(hg,grip));
    /* すべり止めの細い筋 */
    {const rb=new THREE.InstancedMesh(new THREE.BoxGeometry(.0006,.0044,.00014),steel,7),o=new THREE.Object3D();for(let i=0;i<7;i++){const d=.026+i*.003;o.position.set(hb.x+hx*d-hz*.00082,0,hb.z+hz*d+hx*.00082);o.rotation.y=-ang;o.updateMatrix();rb.setMatrixAt(i,o.matrix);}tilt.add(rb);}}   /* 7本を1回で描く */
  /* 振動のときの小さな灯り */
  const led=new THREE.Mesh(new THREE.SphereGeometry(.0007,12,8),new THREE.MeshStandardMaterial({color:0x9fd8e6,emissive:0x7fd0e2,emissiveIntensity:1.6,roughness:.3,metalness:0}));
  led.position.set(hb.x+hx*.016-hz*.0008,0,hb.z+hz*.016+hx*.0008);led.scale.z=.45;led.rotation.y=-ang;led.visible=false;tilt.add(led);
  /* --- ペーストの山（刃の上、刃先の近く）：RX×RY の小さな網。高さ H を盛ると、刃の面から盛り上がる。高さ 0 の所は透明 --- */
  const RX=13,RY=31,RX0=.00012,RX1=.0096,RYW=W-.0009,H=new Float32Array(RX*RY),rg=new THREE.BufferGeometry(),rp=new Float32Array(RX*RY*3),rc=new Float32Array(RX*RY*4);
  const rxOf=i=>RX0+(RX1-RX0)*i/(RX-1),ryOf=j=>(j/(RY-1)-.5)*RYW;
  {const ix=[];for(let i=0;i<RX-1;i++)for(let j=0;j<RY-1;j++){const a=i*RY+j,b=a+1,c=a+RY,d=c+1;ix.push(a,c,b,b,c,d);}rg.setIndex(ix);
    rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('color',new THREE.BufferAttribute(rc,4));rg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(RX*RY*3),3));}
  const rm=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,transparent:true,roughness:.3,metalness:0,envMapIntensity:1.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const ridge=new THREE.Mesh(rg,rm);ridge.visible=false;tilt.add(ridge);let rDirty=false,rSum=0;
  function ridgeBuild(){rDirty=false;let any=false;for(let i=0;i<RX;i++)for(let j=0;j<RY;j++){const k=i*RY+j,x=rxOf(i),y=ryOf(j),h=H[k],o=k*3,c=k*4;rp[o]=x;rp[o+1]=y;rp[o+2]=topZ(x)+h+.000012;
      /* 色：クリーム色。厚い所ほど少し黄色く、にごる */
      const t=Math.min(1,h/.0009);rc[c]=Math.pow(.95-.04*t,2.2);rc[c+1]=Math.pow(.89-.08*t,2.2);rc[c+2]=Math.pow(.68-.16*t,2.2);   /* 頂点の色は光の計算の中の値（リニア）なので、見た目の色を 2.2 乗 */rc[c+3]=Math.min(.95,h/.00007);if(h>.00002)any=true;}
    rg.attributes.position.needsUpdate=true;rg.attributes.color.needsUpdate=true;rg.computeVertexNormals();ridge.visible=any;}
  /* 盛る：刃の上の (bx,by) のまわりに、高さ h の小さな山（広がり sx・sy）。高さは 1.5mm まで */
  function deposit(bx,by,h,sx=.0011,sy=.0009){for(let i=0;i<RX;i++){const dx=(rxOf(i)-bx)/sx;if(dx*dx>9)continue;for(let j=0;j<RY;j++){const dy=(ryOf(j)-by)/sy;if(dy*dy>9)continue;const k=i*RY+j,e=1-Math.pow(Math.abs(ryOf(j))/(RYW/2),6);H[k]=Math.min(.0015,H[k]+h*Math.exp(-dx*dx-dy*dy)*Math.max(0,e)*(.7+.6*Math.random()));}}rSum+=h;rDirty=true;}
  /* いまの山の高さ（刃の上の場所 → m） */
  function level(bx,by){const fi=Math.max(0,Math.min(RX-1.001,(bx-RX0)/(RX1-RX0)*(RX-1))),fj=Math.max(0,Math.min(RY-1.001,(by/RYW+.5)*(RY-1))),i=Math.floor(fi),j=Math.floor(fj),u=fi-i,w=fj-j,k=i*RY+j;
    return (H[k]*(1-w)+H[k+1]*w)*(1-u)+(H[k+RY]*(1-w)+H[k+RY+1]*w)*u;}
  function clearGunk(){H.fill(0);rSum=0;rDirty=false;ridge.visible=false;}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;m.renderOrder=3;}});ridge.renderOrder=3.2;led.renderOrder=3.1;
  /* 置く：p＝刃先のまんなか、n＝肌の外向き、hd＝手もとへ向けたい向き（肌の面にそわせて使う）、th＝肌から起こす角度 */
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();let TH=.5;
  function place(p,n,hd,th){if(th!=null)TH=th;Z.copy(n).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);tilt.rotation.y=-TH;pv.position.set(0,0,0);if(rDirty)ridgeBuild();}
  /* 見せるとき：刃を寝かせ（起こす角度 0）、たまった所（刃先から SHOW_X）を群れの原点にする。向き・場所・大きさは main.js が g に入れる */
  const SHOW_X=.0052;
  function showPose(k=1){tilt.rotation.y=-TH*(1-k);pv.position.set(-SHOW_X*k,0,0);if(rDirty)ridgeBuild();}
  /* 刃の上の面の点（刃先から bx、刃先にそって by、面から up だけ上）を、ワールドの場所 outP と、面の外向き outN・刃先から手もとへの向き outX・刃先にそった向き outY に */
  const _l=new THREE.Vector3();
  function top(bx,by,up,outP,outN,outX,outY){tilt.updateWorldMatrix(true,false);const s=slope(bx),il=1/Math.hypot(1,s);_l.set(-s*il,0,il);outP.set(bx,by,topZ(bx)).addScaledVector(_l,up).applyMatrix4(tilt.matrixWorld);
    if(outN)outN.copy(_l).transformDirection(tilt.matrixWorld);if(outX)outX.set(il,0,s*il).transformDirection(tilt.matrixWorld);if(outY)outY.set(0,1,0).transformDirection(tilt.matrixWorld);return outP;}
  /* --- 水のしぶき（振動のときだけ）：刃先から、進む向きの少し上へ飛ぶ細かい白い点。明るい肌の上では、足し算でのせるとほとんど見えなかったので、ふつうに重ねる --- */
  const MN=140,mp=new Float32Array(MN*3),mc=new Float32Array(MN*4),mg=new THREE.BufferGeometry(),ML=[];
  mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.setAttribute('color',new THREE.BufferAttribute(mc,4));
  /* 点の大きさ：three.js の「遠いほど小さく」は画角90°のつもりの式なので、このゲームの望遠（画角12°）では、書いた大きさの約1/9.5 に見える（main.js の湯気も同じ）。0.5mm くらいのしずくに見せるには .0046 */
  const mcv=document.createElement('canvas');mcv.width=mcv.height=32;{const x=mcv.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);}
  const mm=new THREE.PointsMaterial({size:.0046,map:new THREE.CanvasTexture(mcv),sizeAttenuation:true,vertexColors:true,transparent:true,depthWrite:false});
  const mist=new THREE.Points(mg,mm);mist.frustumCulled=false;mist.renderOrder=4.4;mist.visible=false;
  for(let i=0;i<MN;i++)ML.push({t:1,T:1,x:0,y:0,z:0,vx:0,vy:0,vz:0});let mi=0;
  /* 出す：a＝刃先の点、dir＝飛ぶ向き（長さ1）、side＝刃先にそった向き、n 個 */
  function spray(a,dir,side,up,n){for(let k=0;k<n;k++){const q=ML[mi];mi=(mi+1)%MN;const s=(Math.random()-.5)*W*.9,sp=.012+Math.random()*.03,u=.2+Math.random()*.9,j=(Math.random()-.5)*.5;
      q.x=a.x+side.x*s;q.y=a.y+side.y*s;q.z=a.z+side.z*s;q.vx=(dir.x+up.x*u+side.x*j)*sp;q.vy=(dir.y+up.y*u+side.y*j)*sp;q.vz=(dir.z+up.z*u+side.z*j)*sp;q.t=0;q.T=.2+Math.random()*.34;}mist.visible=true;}
  function mistStep(dt){if(!mist.visible)return false;let live=false;for(let i=0;i<MN;i++){const q=ML[i],o=i*3,c=i*4;if(q.t>=q.T){mc[c+3]=0;continue;}q.t+=dt;q.vy-=.05*dt;const dr=Math.exp(-dt*5);q.vx*=dr;q.vy*=dr;q.vz*=dr;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
      mp[o]=q.x;mp[o+1]=q.y;mp[o+2]=q.z;const k=Math.max(0,1-q.t/q.T);mc[c]=.93;mc[c+1]=.97;mc[c+2]=1;mc[c+3]=.92*Math.sqrt(k)*Math.min(1,q.t/.02);live=true;}
    mg.attributes.position.needsUpdate=true;mg.attributes.color.needsUpdate=true;if(!live)mist.visible=false;return live;}
  function mistClear(){for(const q of ML)q.t=q.T;mc.fill(0);mg.attributes.color.needsUpdate=true;mist.visible=false;}
  g.visible=false;
  return {g,mist,place,showPose,top,deposit,level,clearGunk,spray,mistStep,mistClear,W,LB,SHOW_X,RX1,
    get amount(){return rSum;},setVibe(on){led.visible=!!on;},
    /* 刃の下の面の高さ（刃先から x の所。起こす角度をのぞいた、刃そのものの反り） */
    bow,
    /* 2026-12-06：めりこみの確かめに使う、ヘラの下の面の点（起こす前の形、[x, y, z]）。k＝0 刃の先のほう・1 刃のうしろ・2 柄。
       main.js の heraFit が、ここを肌（正面から見た高さの地図）とくらべて、柄・首が肌に入らない角度・向きをさがす */
    pts:(()=>{const l=[];for(const x of [.004,.008,.012,.016,.02,.024,.0275])for(const s of [-.85,0,.85])l.push([x,s*hw(x),bow(x),x<.01?0:1]);
      for(let i=0;i<=8;i++){const t=i/8,d=t*LH,w=.0019+.0009*ss(0,.3,t),tk=.00024+.00056*ss(0,.16,t),cx=hb.x+hx*d,cz=hb.z+hz*d;for(const s of [-1,0,1])l.push([cx+hz*tk,s*w,cz-hx*tk,2]);}return l;})(),
    /* 柄の上の点（刃先から d だけ柄にそった所の、しんの上。持つ所の目安） */
    gripAt(d){d=Math.max(0,d-hb.x);return [hb.x+hx*d,0,hb.z+hz*d];}};
}
