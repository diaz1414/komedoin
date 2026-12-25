/* 鼻の角栓除去：ワックスのストリップ（2026-12-16、枝 hanakakusen-wax。ご意見箱「毛をワックスでごそっと抜きたい」「蜜蠟除毛」「wax lông」から）
   2026-12-17、作者の感想（「眉毛サロンと同じでいい。塗って、白いのを貼って剥がす」）から、眉毛サロンの形にした：
   ワックスは main.js が肌に塗る（顔の絵）。これは、その上に貼る白い不織布のストリップ → はしをつまんではがす → 裏返して、ワックスと毛が付いた面を見せる。
   - paintBack(fn)：裏の絵に、ワックスの付いた所（fn(X,Y)＝0〜1）を飴色で描く
   形と動きは毛穴パック（pack.js）と同じ考え：置き方（ワックスの中の座標）は、原点＝まんなか、X＝長さ、Y＝はば、+Z＝肌の外向き。肌につく面は −Z。
   - attach(k)・peel(f,sg,al,R)・keep()・show(m)・sample(X,Y,outP,outN)・drape(hAt,gap,dep)・setLen(L)：pack.js と同じ使い方
   - setSet(t)：塗ってからの秒。ぬれたつやのある、すきとおった飴色 → かたまって、つやが引き、少しにごる（文字は出さない）
   - setHairs(list)・hairStep()：ワックスの中に入った毛（肌にのった毛を、ワックスの中の座標で持つ）。はがれ目が通ると、根元（白い毛根の玉・ときどき毛根鞘）が、のりの面から外へ出る。
     見せるときは、のりの面にびっしり付いた毛が、根元を手前に向けて立つ
   実在の商品の名前・形・絵は写していない */
export function createWax(THREE,o={}){
  let W=o.W||.04;
  const W0=o.W||.04,H0=o.H||.011,NX=o.NX||56,NY=o.NY||25,NV=NX*NY,U0=o.U||null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  /* 形：塗った帯（はしは丸い）。ふちは少しだけ波うつ（へらで塗ったように）。u＝−1〜1（長さ）、v＝−1〜1（はば） */
  /* 形：角を少し丸めた長方形（白い不織布のストリップ）。u＝−1〜1（長さ）、v＝−1〜1（はば） */
  let H=H0;   /* はば（2026-12-17〜、setHt で変えられる） */
  let wob=[.3,1.7,2.9,.8];const RC=.0016;
  const edgeV=u=>{const a=Math.abs(u)*W/2,e=W/2-RC;if(a<=e)return 1;const k=Math.min(1,(a-e)/RC);return (H/2-RC+RC*Math.sqrt(Math.max(0,1-k*k)))/(H/2);};
  function inside(X,Y,m=0){const u=X/(W/2-m);if(Math.abs(u)>=1)return false;return Math.abs(Y)<(H/2)*edgeV(u)-m;}

  const geo=new THREE.PlaneGeometry(W0,H0,NX-1,NY-1),pa=geo.attributes.position,X0=new Float32Array(NV),Y0=new Float32Array(NV),XB=new Float32Array(NV),YB=new Float32Array(NV);
  for(let i=0;i<NV;i++){XB[i]=X0[i]=pa.getX(i);YB[i]=Y0[i]=pa.getY(i);}
  const hD=new Float32Array(NV),P=new Float32Array(NV*3),F0=new Float32Array(NV*3);

  /* --- 絵：おもて＝白い不織布（細い繊維のすじ・小さなむら）、うら＝白い地に、ワックスの付いた所だけ飴色 --- */
  const CW=512,CH=Math.max(96,Math.round(512*Math.max(H0,o.HM||H0)/W0)*2),cv=document.createElement('canvas'),cvB=document.createElement('canvas'),bump=document.createElement('canvas');cv.width=cvB.width=bump.width=CW;cv.height=cvB.height=bump.height=CH;
  const toPx=(X,Y)=>[(X/W+.5)*CW,(.5-Y/H)*CH];
  let backFn=null,pd=0,pW=1,pH=1;
  function outline(){const path=new Path2D(),N=120;
    for(let k=0;k<=N;k++){const u=-1+2*k/N,[x,y]=toPx(u*W/2*.999,(H/2)*edgeV(u*.999));k?path.lineTo(x,y):path.moveTo(x,y);}
    for(let k=N;k>=0;k--){const u=-1+2*k/N,[x,y]=toPx(u*W/2*.999,-(H/2)*edgeV(u*.999));path.lineTo(x,y);}path.closePath();return path;}
  function fabric(g,b,seed){let s=seed;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    g.clearRect(0,0,CW,CH);g.globalCompositeOperation='source-over';g.fillStyle='#f5f2ec';g.fillRect(0,0,CW,CH);
    if(b){b.fillStyle='#808080';b.fillRect(0,0,CW,CH);}
    /* 不織布の繊維：細く短いすじを、向きばらばらに */
    for(let i=0;i<900;i++){const x=rnd()*CW,y=rnd()*CH,a=rnd()*6.28,l=4+rnd()*14,c=rnd()<.55?`rgba(214,206,194,${.25+rnd()*.3})`:`rgba(255,255,255,${.35+rnd()*.4})`;g.strokeStyle=c;g.lineWidth=.6+rnd()*.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
      if(b&&i%3===0){b.strokeStyle=`rgba(${rnd()<.5?150:110},128,128,.5)`;b.lineWidth=1;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);b.stroke();}}
    /* うすいむら */
    for(let i=0;i<40;i++){const x=rnd()*CW,y=rnd()*CH,r=6+rnd()*22,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(225,218,206,${.12+rnd()*.12})`);gr.addColorStop(1,'rgba(225,218,206,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}}
  /* 繊維の絵は、塗りなおす（reshape）ときだけ描いて、とっておく（なぞって長さを変えているあいだは、写すだけ） */
  const FC={seed:-1,f:document.createElement('canvas'),b:document.createElement('canvas'),bp:document.createElement('canvas')};for(const c of [FC.f,FC.b,FC.bp]){c.width=CW;c.height=CH;}
  function paint(){pd=0;pW=W;pH=H;const g=cv.getContext('2d'),b=bump.getContext('2d'),gB=cvB.getContext('2d'),seed=(wob[0]*1000|0)+11;
    if(FC.seed!==seed){FC.seed=seed;fabric(FC.f.getContext('2d'),FC.bp.getContext('2d'),seed);fabric(FC.b.getContext('2d'),null,seed+7);}
    for(const [c,src] of [[g,FC.f],[gB,FC.b],[b,FC.bp]]){c.globalCompositeOperation='copy';c.drawImage(src,0,0);c.globalCompositeOperation='source-over';}
    /* うら：ワックスの付いた所は、飴色（厚い所ほど濃い）。つやは絵の明るさで少しだけ */
    if(backFn){const cs=2;for(let py=0;py<CH;py+=cs)for(let px=0;px<CW;px+=cs){const X=((px+cs/2)/CW-.5)*W,Y=(.5-(py+cs/2)/CH)*H,w=backFn(X,Y);if(w>.18){const k=Math.min(1,(w-.18)/.3);gB.fillStyle=`rgba(${Math.round(196-30*k)},${Math.round(130-24*k)},${Math.round(48-14*k)},${.55+.38*k})`;gB.fillRect(px-.5,py-.5,cs+1,cs+1);}}
      gB.globalCompositeOperation='source-over';}
    const path=outline();
    for(const c of [g,gB]){c.strokeStyle='rgba(190,182,170,.8)';c.lineWidth=3;c.stroke(path);c.globalCompositeOperation='destination-in';c.fillStyle='#000';c.fill(path);c.globalCompositeOperation='source-over';}
    if(typeof texB!=='undefined')texB.needsUpdate=true;
    tex.needsUpdate=true;btex.needsUpdate=true;}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const btex=new THREE.CanvasTexture(bump);const texB=new THREE.CanvasTexture(cvB);texB.colorSpace=THREE.SRGBColorSpace;texB.anisotropy=4;
  const PO={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-10};
  const mat=new THREE.MeshStandardMaterial(Object.assign({map:tex,bumpMap:btex,bumpScale:.5,transparent:true,opacity:.98,depthWrite:false,roughness:.92,metalness:0,side:THREE.FrontSide,envMapIntensity:.6},PO));
  const matB=new THREE.MeshStandardMaterial(Object.assign({map:texB,bumpMap:btex,bumpScale:.3,transparent:true,opacity:.98,depthWrite:false,roughness:.5,metalness:0,side:THREE.BackSide,envMapIntensity:1.1},PO));
  const mesh=new THREE.Mesh(geo,mat),meshB=new THREE.Mesh(geo,matB);for(const m of [mesh,meshB]){m.frustumCulled=false;m.renderOrder=3;}
  /* ぬれ〜かたまる：t＝塗ってからの秒、SET＝かたまるまでの秒 */
  const SET=o.set||3.2;let lastK=-1;
  function setSet(t){T.set=1;}   /* ストリップはかたまるのを待たない（眉毛サロンと同じ）。前の「ぬれ〜かたまる」は 2026-12-17 にやめた */

  const g=new THREE.Group();g.add(mesh,meshB);g.visible=false;
  function commit(){for(let i=0;i<NV;i++)pa.setXYZ(i,P[i*3],P[i*3+1],P[i*3+2]);pa.needsUpdate=true;geo.computeVertexNormals();}
  /* 肌にそった高さ（pack.js の drape と同じ。ワックスは細いので、どこまでも肌にそう） */
  function drape(hAt,gap=.0007){const ok=new Uint8Array(NV);let hmax=-1e9;
    for(let i=0;i<NV;i++){const h=hAt(X0[i],Y0[i]);if(h!==null){hD[i]=h;ok[i]=1;if(h>hmax)hmax=h;}}
    if(hmax<-1e8)hmax=0;
    for(let pass=0;pass<80;pass++){let left=0;for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*NX+x;if(ok[i])continue;let s=0,n=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=NX||yy>=NY)continue;const j=yy*NX+xx;if(ok[j]===1){s+=hD[j];n++;}}if(n){hD[i]=s/n-.0003;ok[i]=2;}else left++;}
      for(let i=0;i<NV;i++)if(ok[i]===2)ok[i]=1;if(!left)break;}
    for(let i=0;i<NV;i++){if(!ok[i])hD[i]=hmax;hD[i]+=gap;}
    /* となりより低くなれるのは、ます目の間かくの 0.4 倍（0.5mm より小さくはしない）。前は いつも 0.5mm で、太いストリップ（行の間が広い）ほど肌から浮き、浮いた所が「はみ出し」として切られて、はばが半分になった（2026-12-17 夜） */
    const sx=W/(NX-1),sy=H/(NY-1),lim=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)lim.push(Math.max(.0005,.4*Math.hypot(i*sx,j*sy)));
    /* くぼみだけ埋める：向かい合う2つのとなりの平均より低い所を、そこまで上げる（ななめに傾いた面はそのまま。見ている向きに下ろすので、横を向いた肌は大きく傾く） */
    const t=hD.slice();for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){let m=-1e9;for(const [i,j] of [[1,0],[0,1],[1,1],[1,-1]]){const xa=x+i,ya=y+j,xb=x-i,yb=y-j;if(xa<0||ya<0||xa>=NX||ya>=NY||xb<0||yb<0||xb>=NX||yb>=NY)continue;m=Math.max(m,(t[ya*NX+xa]+t[yb*NX+xb])/2-lim[(j+1)*3+i+1]);}const k=y*NX+x;hD[k]=Math.max(t[k],m);}
    /* 紙のこわさ（2026-12-17 夜）：鼻の穴・くちびるのすきまのような小さなくぼみには入りこまず、上にわたる。肌より下にはしない（つきぬけない）。
       前は くぼみ1つ1つにそって、太いストリップの はしがしわしわになった */
    {const o=hD.slice(),t=new Float32Array(NV);for(let it=0;it<8;it++){t.set(hD);for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){let sm=0,n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=x+i,yy=y+j;if(xx>=0&&yy>=0&&xx<NX&&yy<NY){sm+=t[yy*NX+xx];n++;}}const k=y*NX+x;hD[k]=Math.max(o[k],sm/n);}}}
    T.hmax=hmax+gap;return T;}
  function hRow(X,row){const fx=clamp((X/W+.5)*(NX-1),0,NX-1.001),ix=fx|0,u=fx-ix,a=row*NX+ix;return lerp(hD[a],hD[a+1],u);}

  /* ===== ワックスの中の毛 =====
     list の1本：{X,Y（根元の、ワックスの中の場所）,dx,dy（ワックスの面の上の毛の向き）,L（毛の長さ）,w,col,sh（毛根鞘の長さ、0 でなし）,root（抜けたとき出る毛根の長さ）,br（毛根の玉の半径）}
     k＝0 ワックスの中（肌にのったまま）〜1 根元まで抜けて、のりの面から外へ出た。brk＝途中で切れた（根元の玉なし、短い） */
  const HM=o.maxHairs||900,SEG=6;
  const hbase=new THREE.InstancedBufferGeometry(),sbase=new THREE.InstancedBufferGeometry();
  for(const base of [hbase,sbase]){const p=[],idx=[];for(let i=0;i<=SEG;i++)p.push(i/SEG,-1,0,i/SEG,1,0);for(let i=0;i<SEG;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}base.setAttribute('position',new THREE.Float32BufferAttribute(p,3));base.setIndex(idx);base.instanceCount=0;}
  const mkA=(base,nm,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(HM*k),k);a.setUsage(THREE.DynamicDrawUsage);base.setAttribute(nm,a);return a;};
  const HA={p0:mkA(hbase,'aP0',3),pm:mkA(hbase,'aPm',3),pt:mkA(hbase,'aPt',3),col:mkA(hbase,'aCol',3),w:mkA(hbase,'aW',1),a:mkA(hbase,'aA',1)};
  const SA={p0:mkA(sbase,'aP0',3),pm:mkA(sbase,'aPm',3),pt:mkA(sbase,'aPt',3),col:mkA(sbase,'aCol',3),w:mkA(sbase,'aW',1),a:mkA(sbase,'aA',1)};
  const V3=THREE.Vector3;
  const U={uKeyV:U0&&U0.uKeyV||{value:new V3(0,.4,1).normalize()},uKey:U0&&U0.uKey||{value:new THREE.Color(1,1,1)},uAmb:U0&&U0.uAmb||{value:new THREE.Color(.32,.3,.29)},uPx:U0&&U0.uPx||{value:.001},uSc:{value:1},uTip:{value:.9}};
  function ribMat(sheath){return new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 aP0,aPm,aPt,aCol;attribute float aW,aA;uniform float uPx,uSc,uTip;varying vec3 vT,vV,vCol,vK;varying float vA;
    void main(){float t=position.x,sd=position.y;vec3 Cc=2.*aPm-.5*(aP0+aPt);float it=1.-t;vec3 p=it*it*aP0+2.*it*t*Cc+t*t*aPt;vec3 tg=normalize(2.*it*(Cc-aP0)+2.*t*(aPt-Cc)+vec3(1e-7));
      vec4 mv=modelViewMatrix*vec4(p,1.);vec3 tv=normalize((modelViewMatrix*vec4(tg,0.)).xyz),sv=normalize(cross(tv,-mv.xyz));
      float w=aW*uSc*${sheath?'mix(1.25,.85,t)':'(1.-uTip*pow(t,2.2))'},wMin=(-mv.z)*uPx,fade=clamp(w/wMin,0.,1.);w=max(w,wMin);mv.xyz+=sv*sd*w*.5;
      gl_Position=projectionMatrix*mv;if(aA<.01)gl_Position=vec4(2.,2.,2.,1.);vT=tv;vV=-mv.xyz;vCol=aCol;vK=vec3(sd,fade,t);vA=aA;}`,
    fragmentShader:`uniform vec3 uKeyV,uKey,uAmb;varying vec3 vT,vV,vCol,vK;varying float vA;
    void main(){vec3 T=normalize(vT),V=normalize(vV),H=normalize(uKeyV+V);float tl=dot(T,uKeyV),th=dot(T,H);
      float diff=sqrt(max(0.,1.-tl*tl)),spec=pow(sqrt(max(0.,1.-th*th)),70.),rd=sqrt(max(0.,1.-vK.x*vK.x*.85));
      vec3 col=vCol*(uAmb+uKey*diff*.85)*mix(.55,1.,rd)+spec*uKey*${sheath?'.25':'.12*(.25+vCol*2.)'};
      gl_FragColor=vec4(col,vK.y*vA${sheath?'*(1.-abs(vK.x)*.5)':''});
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});}
  const hMesh=new THREE.Mesh(hbase,ribMat(false)),sMesh=new THREE.Mesh(sbase,ribMat(true));
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshStandardMaterial({color:0xeee6d8,roughness:.35,metalness:0,envMapIntensity:1.2}),HM);bulbs.count=0;
  for(const m of [hMesh,sMesh,bulbs]){m.frustumCulled=false;g.add(m);}
  hMesh.renderOrder=2.9;sMesh.renderOrder=2.95;bulbs.renderOrder=2.96;
  let HL=[];
  const _p=new V3(),_n=new V3(),_q=new V3(),_m=new V3(),_r=new V3(),_t=new V3(),_d=new V3(),_e=new V3(),_s=new V3(),_mx=new THREE.Matrix4(),_qt=new THREE.Quaternion(),_y=new V3(0,1,0);
  function setHairs(list){HL=list.slice(0,HM);hbase.instanceCount=sbase.instanceCount=HL.length;bulbs.count=HL.length;
    for(let i=0;i<HL.length;i++){const h=HL[i];HA.col.array.set(h.col,i*3);HA.w.array[i]=h.w;SA.col.array.set([.94,.9,.83],i*3);SA.w.array[i]=h.w*3;}
    HA.col.needsUpdate=HA.w.needsUpdate=SA.col.needsUpdate=SA.w.needsUpdate=true;hairStep();}
  /* 毎コマ：いまのワックスの形にそって、毛を置く（ワックスの中の座標）。front＝true のときは、毛をワックスより手前に描く（見せるとき） */
  function hairStep(front){if(!HL.length){hMesh.visible=sMesh.visible=bulbs.visible=false;return;}hMesh.visible=sMesh.visible=bulbs.visible=g.visible;
    const gap=T.gap;hMesh.renderOrder=front?3.2:2.9;sMesh.renderOrder=front?3.25:2.95;bulbs.renderOrder=front?3.3:2.96;U.uSc.value=g.scale.x;
    for(let i=0;i<HL.length;i++){const h=HL[i],o=i*3;
      if(h.hid){HA.a.array[i]=0;SA.a.array[i]=0;_mx.makeScale(0,0,0);bulbs.setMatrixAt(i,_mx);continue;}
      T.sample(h.X,h.Y,_p,_n);const Lp=h.L*.92;T.sample(h.X+h.dx*Lp,h.Y+h.dy*Lp,_q,_d);
      /* 肌の上（ワックスの下の面）：根元 r、毛先 t。毛は肌から少し起きて、ワックスの中を通る */
      _r.copy(_p).addScaledVector(_n,-gap*.95);_t.copy(_q).addScaledVector(_d,-gap*(.25+.35*h.rise));
      const k=h.k;
      if(h.brk){_e.lerpVectors(_r,_t,.35);_m.lerpVectors(_e,_t,.5).addScaledVector(_n,-gap*.1);HA.p0.array.set([_e.x,_e.y,_e.z],o);HA.pm.array.set([_m.x,_m.y,_m.z],o);HA.pt.array.set([_t.x,_t.y,_t.z],o);HA.a.array[i]=1;SA.a.array[i]=0;_mx.makeScale(0,0,0);bulbs.setMatrixAt(i,_mx);continue;}
      if(k<=0){_m.lerpVectors(_r,_t,.5).addScaledVector(_n,-gap*.12);HA.p0.array.set([_r.x,_r.y,_r.z],o);HA.pm.array.set([_m.x,_m.y,_m.z],o);HA.pt.array.set([_t.x,_t.y,_t.z],o);HA.a.array[i]=1;SA.a.array[i]=0;_mx.makeScale(0,0,0);bulbs.setMatrixAt(i,_mx);continue;}
      /* 抜けた：根元が、のりの面から外へ（−n の向き、毛と反対へ少しかたむく）。毛根の玉と、ときどき毛根鞘 */
      _d.subVectors(_t,_r).normalize();const RL=h.root*k;_e.copy(_r).addScaledVector(_n,-RL*.82).addScaledVector(_d,-RL*.42+h.bend*RL);
      HA.p0.array.set([_e.x,_e.y,_e.z],o);_m.copy(_r).addScaledVector(_n,-RL*.05);HA.pm.array.set([_m.x,_m.y,_m.z],o);HA.pt.array.set([_t.x,_t.y,_t.z],o);HA.a.array[i]=1;
      if(h.sh>0){const sk=clamp(h.sh/Math.max(1e-6,RL+.0002),0,1);_s.lerpVectors(_e,_r,sk);_m.lerpVectors(_e,_s,.5);SA.p0.array.set([_e.x,_e.y,_e.z],o);SA.pm.array.set([_m.x,_m.y,_m.z],o);SA.pt.array.set([_s.x,_s.y,_s.z],o);SA.a.array[i]=.55*k;}else SA.a.array[i]=0;
      _s.subVectors(_e,_r);if(_s.lengthSq()<1e-14)_s.copy(_n).negate();_s.normalize();_qt.setFromUnitVectors(_y,_s);const br=h.br*ss(.15,1,k);_mx.compose(_e.addScaledVector(_s,br*.55),_qt,_q.set(br,br*1.5,br));bulbs.setMatrixAt(i,_mx);}
    for(const A of [HA,SA])for(const kk in A)A[kk].needsUpdate=true;bulbs.instanceMatrix.needsUpdate=true;}

  const T={g,mesh,get W(){return W;},get H(){return H;},inside,setSet,drape,set:0,gap:.0007,hmax:0,
    get hairs(){return HL;},setHairs,hairStep,
    paintBack(fn){backFn=fn;paint();backFn=null;return T;},
    /* 塗るたびに、ふちの波うちを変える */
    reshape(seed){let s=(seed|0)||7;const r=()=>{s=(s*48271)%2147483647;return s/2147483647;};wob=[r()*6.28,r()*6.28,r()*6.28,r()];paint();lastK=-1;return T;},
    /* 2026-12-17：はば・長さを変えても、絵はすぐ描きなおさない（なぞっているあいだ1回の動きで何度も描いて、カクカクしていた）。flush か、次の paintBack で1回だけ描く */
    setHt(h){if(Math.abs(h-H)<1e-6)return T;H=h;for(let i=0;i<NV;i++)Y0[i]=YB[i]*h/H0;pd=1;return T;},
    setLen(L){if(Math.abs(L-W)<1e-7)return T;W=L;for(let i=0;i<NV;i++)X0[i]=XB[i]*L/W0;pd=1;return T;},
    flush(loose){if(pd){if(loose&&Math.abs(W/pW-1)<.08&&Math.abs(H/pH-1)<.08)return T;paint();}return T;},   /* loose：なぞっているあいだは、大きさが 8% 以上変わったときだけ描く（絵を GPU へ送りなおすのが重い） */
    attach(k=0){for(let i=0;i<NV;i++){P[i*3]=X0[i];P[i*3+1]=Y0[i];P[i*3+2]=lerp(hD[i],T.hmax,k*k)+.006*k*k;}commit();return T;},
    peel(f,sg,al,R){for(let y=0;y<NY;y++){const hf=hRow(f,y);for(let x=0;x<NX;x++){const i=y*NX+x,X=X0[i],a=sg>0?f-X:X-f;let px=X,pz=hD[i];
        if(a>0){const ar=R*al;let dx,dz;if(a<ar){const ph=a/R;dx=R*Math.sin(ph);dz=R*(1-Math.cos(ph));}else{dx=R*Math.sin(al)+(a-ar)*Math.cos(al);dz=R*(1-Math.cos(al))+(a-ar)*Math.sin(al);}
          const bl=ss(0,.003,a);px=lerp(X,f-sg*dx,bl);pz=lerp(hD[i],hf+dz,bl)+dz*(1-bl);}
        P[i*3]=px;P[i*3+1]=Y0[i];P[i*3+2]=pz;}}commit();return T;},
    keep(){F0.set(P);return T;},
    /* 見せる形：めくった向きのまま、のりの面が +Z を向く、ゆるく反った帯 */
    show(m){for(let i=0;i<NV;i++){const u=X0[i]/(W/2),v=Y0[i]/(H/2),z=-(.003*u*u+.0006*v*v);P[i*3]=lerp(F0[i*3],-X0[i],m);P[i*3+1]=lerp(F0[i*3+1],Y0[i],m);P[i*3+2]=lerp(F0[i*3+2],z,m);}commit();return T;},
    sample(X,Y,outP,outN){const fx=clamp((X/W+.5)*(NX-1),0,NX-1.001),fy=clamp((.5-Y/H)*(NY-1),0,NY-1.001),ix=fx|0,iy=fy|0,ux=fx-ix,uy=fy-iy,a=iy*NX+ix,na=geo.attributes.normal.array;
      const w=[(1-ux)*(1-uy),ux*(1-uy),(1-ux)*uy,ux*uy],id=[a,a+1,a+NX,a+NX+1];let px=0,py=0,pz=0,nx=0,ny=0,nz=0;
      for(let k=0;k<4;k++){const j=id[k]*3;px+=P[j]*w[k];py+=P[j+1]*w[k];pz+=P[j+2]*w[k];nx+=na[j]*w[k];ny+=na[j+1]*w[k];nz+=na[j+2]*w[k];}
      outP.set(px,py,pz);if(outN){outN.set(nx,ny,nz);if(outN.lengthSq()<1e-12)outN.set(0,0,1);outN.normalize();}return outP;},
    clear(){HL=[];hbase.instanceCount=sbase.instanceCount=0;bulbs.count=0;hMesh.visible=sMesh.visible=bulbs.visible=false;}};
  for(let i=0;i<NV;i++)hD[i]=0;paint();T.attach(0);setSet(0);
  return T;
}
