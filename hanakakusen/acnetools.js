/* 鼻の角栓除去：白ニキビの道具（2026-12-11 夜。作者の希望：粉瘤摘出の針と消毒の綿球を持ってくる）
   - 針（createNeedle）・消毒の綿球（createSwab）：形は粉瘤摘出（枝 funryu-prototype の public/funryu/acnetools.js・caretools.js）の写し。粉瘤摘出のファイルは読んでいない（写しただけ。向こうを直しても、こちらは変わらない）
     置き方はどちらも：原点＝肌にふれる点（針は先）、+Z＝肌の外向き、+X＝柄（持つ所）の向き
   - 消毒液のしみ（createStain）：綿球を当てた所が、茶色くぬれて、数秒でかわく。小さな丸い板を肌に掛け算でのせる（毛穴の板と同じやり方）。しみがないあいだは描かない
   このファイルは「ニキビ　あり」のときだけ読む（acne.js と同じ） */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};

/* ===== 針（注射針。白ニキビの先を、ちょんと刺して出口をあける）===== */
export function createNeedle(THREE){
  const g=new THREE.Group(),tilt=new THREE.Group();g.add(tilt);
  const steel=new THREE.MeshStandardMaterial({color:0xf2f4f6,metalness:.95,roughness:.18,envMapIntensity:2.8}),hub=new THREE.MeshPhysicalMaterial({color:0xe9a3b8,metalness:0,roughness:.3,transparent:true,opacity:.86,clearcoat:.5,envMapIntensity:1});
  const V2=(x,y)=>new THREE.Vector2(x,y),RS=.00028,LS=.034,lathe=(p,m,seg)=>{const me=new THREE.Mesh(new THREE.LatheGeometry(p,seg),m);me.rotation.z=-Math.PI/2;tilt.add(me);return me;};
  lathe([V2(0,0),V2(RS*.55,.0011),V2(RS,.0024),V2(RS,LS)],steel,10);
  lathe([V2(RS,LS-.0004),V2(.0011,LS),V2(.0013,LS+.004),V2(.0022,LS+.0075),V2(.0023,LS+.021),V2(.0032,LS+.0212),V2(.0032,LS+.0226),V2(.0001,LS+.0226)],hub,18);
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});g.visible=false;
  let TH=.7;const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  /* p＝針の先、n＝肌の向き、hd＝柄の向き、th＝肌から起こす角度 */
  function place(p,n,hd,th){TH=th==null?TH:th;Z.copy(n).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);tilt.rotation.y=-TH;}
  return {g,place,LEN:LS+.0226};
}

/* ===== 消毒の綿球（茶色の消毒液をふくませた綿の玉を、細い鑷子ではさんだもの）===== */
export function createSwab(THREE){
  const R=.0042,geo=new THREE.SphereGeometry(R,22,16),pa=geo.attributes.position,n=pa.count,col=new Float32Array(n*3);
  /* 綿のでこぼこ。下（肌にふれる側）ほど消毒液がしみて茶色、上は白い綿のまま */
  for(let i=0;i<n;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),k=1+.07*(h3(Math.round(x*900),Math.round(y*900),Math.round(z*900))-.5)+.04*Math.sin(x*2100+y*1700+z*1300);pa.setXYZ(i,x*k,y*k,z*k*.92+R*.92);
    const w=ss(R*1.2,R*2.1,z+R)+.14*(h3(x*3000,y*3000,z*3000)-.5),t=clamp(w,0,1),br=[.4+.08*h3(x*5000,y*900,1),.2,.055],wh=[.95,.94,.9];
    for(let c=0;c<3;c++)col[i*3+c]=lerp(br[c],wh[c],t);}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.7}),ball=new THREE.Mesh(geo,mat);
  /* 鑷子：玉の上を、2本の細い棒ではさむ。柄は +X へ、肌から起こして（約58°） */
  const metal=new THREE.MeshStandardMaterial({color:0xeef0f2,metalness:.92,roughness:.24,envMapIntensity:2.6}),g=new THREE.Group(),arm=new THREE.Group(),L=.05,RISE=1.02;
  for(const s of [-1,1]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.00042,.00075,L,8),metal);m.rotation.z=-Math.PI/2;m.position.set(L/2,s*.0016,0);m.rotation.y=s*.03;arm.add(m);}
  {const m=new THREE.Mesh(new THREE.BoxGeometry(.012,.006,.0012),metal);m.position.set(L-.004,0,0);arm.add(m);}
  arm.position.set(0,0,R*1.15);arm.rotation.y=-RISE;g.add(ball,arm);g.visible=false;
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});
  const _m=new THREE.Matrix4(),_x=new THREE.Vector3(),_y=new THREE.Vector3(),_z=new THREE.Vector3();
  /* p＝肌にふれる点、n＝肌の向き、hd＝柄の向き、sq＝押しつぶし 0〜1 */
  function place(p,n,hd,sq=0){_z.copy(n).normalize();_x.copy(hd).addScaledVector(_z,-hd.dot(_z));if(_x.lengthSq()<1e-8)_x.set(1,0,0).addScaledVector(_z,-_z.x);_x.normalize();_y.crossVectors(_z,_x);_m.makeBasis(_x,_y,_z);g.quaternion.setFromRotationMatrix(_m);g.position.copy(p);ball.scale.set(1+.12*sq,1+.12*sq,1-.24*sq);}
  return {g,R,place};
}

/* ===== 消毒液のしみ =====
   add(p,n)：肌の上の点に、しみを1つ置く（近くにもうあれば、それをぬらし直すだけ。重なって濃くなりすぎないように）。step(dt)：かわいていく（WET 秒はぬれたまま、そのあと DRY 秒でうすくなって消える）。
   返り：まだ残っているか（残っていなければ描かない・回さない） */
export function createStain(THREE,{light,N=72}={}){
  const WET=2.2,DRY=3.4,RAD=.0031,GAP=.0015,geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
  const sP=new Float32Array(N*3),sN=new Float32Array(N*3),sD=new Float32Array(N*3),age=new Float32Array(N).fill(1e9),at={};
  for(const [k,a] of [['sP',sP],['sN',sN],['sD',sD]]){at[k]=new THREE.InstancedBufferAttribute(a,3);at[k].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,at[k]);}geo.instanceCount=N;
  const mat=new THREE.ShaderMaterial({uniforms:{uLdir:light||{value:new THREE.Vector3(0,0,1)}},depthWrite:false,transparent:false,
    blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,
    vertexShader:`attribute vec3 sP,sN,sD;uniform vec3 uLdir;varying vec2 vQ,vL;varying vec3 vD;
      void main(){vec3 n=normalize(sN),t=normalize(cross(vec3(0.,1.,0.),n)),b=cross(n,t);vQ=position.xy;vD=sD;vL=vec2(dot(uLdir,t),dot(uLdir,b));
        vec4 mv=modelViewMatrix*vec4(sP+(t*position.x+b*position.y)*sD.x+n*.00016,1.);gl_Position=projectionMatrix*mv;
        {vec4 zq=projectionMatrix*vec4(mv.xyz*(1.-(sD.x*.5+.0004)/length(mv.xyz)),1.);gl_Position.z=zq.z/zq.w*gl_Position.w;}   /* 奥行きだけカメラへ寄せる（丸い肌に、平らなしみが切られないように） */
        if(sD.y<.004||dot(normalize(normalMatrix*n),normalize(mv.xyz))>.05)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`precision highp float;varying vec2 vQ,vL;varying vec3 vD;
      void main(){float a=atan(vQ.y,vQ.x),r=length(vQ)*(1.+.09*sin(a*3.+vD.z*40.)+.05*sin(a*7.+vD.z*90.)),k=vD.y,wet=smoothstep(.55,1.,k);
        float body=(1.-smoothstep(.5,1.,r))*k,edge=exp(-pow((r-.8)/.13,2.))*k*(1.-wet)*.5;   /* かわくと、ふちに色が少し残る */
        vec3 M=mix(vec3(1.),vec3(.88,.66,.4),min(1.,body*.5+edge*.3));
        M+=wet*body*.1*exp(-pow(length(vQ-normalize(vL+1e-4)*.3)/.42,2.));   /* ぬれているあいだの、うすいつや */
        float c=clamp(max(M.r,max(M.g,M.b))-1.,0.,1.);gl_FragColor=vec4(clamp(M-c,0.,1.),1.-c);}`});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=1.01;mesh.visible=false;
  let head=0,live=false;
  function up(){for(let i=0;i<N;i++){const t=age[i];sD[i*3+1]=t<WET?1:t<WET+DRY?1-ss(0,1,(t-WET)/DRY):0;}at.sD.needsUpdate=true;}
  function add(p,n){let j=-1;for(let i=0;i<N;i++){if(age[i]>=WET+DRY)continue;if(Math.hypot(sP[i*3]-p.x,sP[i*3+1]-p.y,sP[i*3+2]-p.z)<GAP){j=i;break;}}
    if(j>=0){age[j]=Math.min(age[j],.0);}else{j=head;head=(head+1)%N;sP.set([p.x,p.y,p.z],j*3);sN.set([n.x,n.y,n.z],j*3);sD[j*3]=RAD*(.85+.3*h3(p.x*9000,p.y*9000,p.z*9000));sD[j*3+2]=h3(p.x*7000,p.z*7000,p.y*5000);age[j]=0;at.sP.needsUpdate=true;at.sN.needsUpdate=true;}
    live=true;mesh.visible=true;up();}
  function step(dt){if(!live)return false;let any=false;for(let i=0;i<N;i++){if(age[i]<WET+DRY){age[i]+=dt;if(age[i]<WET+DRY)any=true;}}up();if(!any){live=false;mesh.visible=false;}return true;}
  function clear(){age.fill(1e9);live=false;mesh.visible=false;up();}
  return {mesh,add,step,clear,on:()=>live,tris:()=>live?N*2:0};
}

/* ===== 膿のしぶき（2026-12-11）=====
   白ニキビがしぼみきって芯が出る瞬間に、黄色い膿が小さく飛び散る。飛んでいるあいだは小さな玉（fly）、落ちたら肌の上の黄色い点（mesh）。
   add(S,n,E,nE,o)：S（肌の上の出る所）・n（そこの肌の向き）から、E（落ちる所）・nE へ1滴。o＝{r 半径m, col [r,g,b], h 山の高さm, T 秒}
   step(dt)：飛んでいる玉を進める（飛んでいるあいだだけ true＝描きなおす）。wipe(c,R,k,out)：c のまわり R の点をうすくする（out に、拭きとった膿＝場所と量と色）
   点は、拭くか clear まで残る。点がないあいだは描かない、飛んでいる玉がないあいだは回さない */
export function createSplat(THREE,{light,N=180,F=48}={}){
  const geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
  const sP=new Float32Array(N*3),sN=new Float32Array(N*3),sT=new Float32Array(N*3),sD=new Float32Array(N*4),sC=new Float32Array(N*3),at={};
  for(const [k,a,w] of [['sP',sP,3],['sN',sN,3],['sT',sT,3],['sD',sD,4],['sC',sC,3]]){at[k]=new THREE.InstancedBufferAttribute(a,w);at[k].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,at[k]);}geo.instanceCount=N;
  /* 肌の上に、ふつうに重ねる（膿は肌より明るく黄色いので、掛け算ではなく上にのせる）。まんなかほど厚く、つやがある */
  const mat=new THREE.ShaderMaterial({uniforms:{uLdir:light||{value:new THREE.Vector3(0,0,1)}},depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,
    vertexShader:`attribute vec3 sP,sN,sT,sC;attribute vec4 sD;uniform vec3 uLdir;varying vec2 vQ,vL;varying vec4 vD;varying vec3 vC;varying float vNl;
      void main(){vec3 n=normalize(sN),t=sT-n*dot(sT,n);t=length(t)>1e-5?normalize(t):normalize(cross(vec3(0.,1.,0.),n));vec3 b=cross(n,t);float e=sD.w;
        vQ=position.xy;vD=sD;vC=sC;vL=vec2(dot(uLdir,t),dot(uLdir,b));vNl=max(0.,dot(uLdir,n));
        vec4 mv=modelViewMatrix*vec4(sP+(t*position.x*e+b*position.y)*sD.x+n*.00018,1.);gl_Position=projectionMatrix*mv;
        {vec4 zq=projectionMatrix*vec4(mv.xyz*(1.-(sD.x*e*.5+.0004)/length(mv.xyz)),1.);gl_Position.z=zq.z/zq.w*gl_Position.w;}   /* 奥行きだけカメラへ寄せる（丸い肌に、平らな点が切られないように） */
        if(sD.y<.004||dot(normalize(normalMatrix*n),normalize(mv.xyz))>.05)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`precision highp float;varying vec2 vQ,vL;varying vec4 vD;varying vec3 vC;varying float vNl;
      void main(){vec2 q=vQ;q.x+=q.x<0.?.12*(1.+q.x):0.;   /* うしろ（出た側）が少しほそい、落ちた向きに少しのびたしずく */
        float a=atan(q.y,q.x),s=vD.z,r=length(q)*(1.+.06*sin(a*3.+s*40.)+.035*sin(a*5.+s*90.));
        float body=1.-smoothstep(.78,1.,r);if(body<.004)discard;
        float dome=sqrt(max(0.,1.-r*r));vec2 g=-q*dome;   /* もり上がりの向き（光の当たり方に） */
        float sh=.78+.22*clamp(.5+.6*dot(normalize(vL+1e-4),g)+.2*dome,0.,1.);
        vec3 C=vC*sh*(.86+.14*vNl)*(1.-.12*smoothstep(.55,1.,r));   /* ふちは少し暗い（うすい所から肌がすける） */
        C+=.5*dome*exp(-pow(length(q-normalize(vL+1e-4)*.33)/.2,2.));   /* 小さな光 */
        gl_FragColor=vec4(C,body*(.55+.4*dome)*vD.y);}`});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=1.015;mesh.visible=false;
  /* 飛んでいる玉 */
  const fg=new THREE.SphereGeometry(1,10,7),fm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:0,envMapIntensity:.9}),fly=new THREE.InstancedMesh(fg,fm,F);
  fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage);fly.frustumCulled=false;fly.castShadow=false;fly.receiveShadow=false;fly.renderOrder=3;fly.count=0;fly.visible=false;
  {const c=new THREE.Color(1,1,1);for(let i=0;i<F;i++)fly.setColorAt(i,c);}
  const D=[],_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_v=new THREE.Vector3(),_s=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0),_c=new THREE.Color();
  let head=0,live=0;
  const alive=()=>{for(let i=0;i<N;i++)if(sD[i*4+1]>.004)return true;return false;};
  function land(d){const j=head;head=(head+1)%N;sP.set([d.E.x,d.E.y,d.E.z],j*3);sN.set([d.nE.x,d.nE.y,d.nE.z],j*3);sT.set([d.E.x-d.S.x,d.E.y-d.S.y,d.E.z-d.S.z],j*3);
    sD[j*4]=d.r*1.35;sD[j*4+1]=1;sD[j*4+2]=Math.random();sD[j*4+3]=1.15+Math.min(.9,d.sp*3);sC.set(d.col,j*3);
    for(const k in at)at[k].needsUpdate=true;mesh.visible=true;}
  function add(S,n,E,nE,o){if(D.length>=F)return;D.push({S:S.clone(),E:E.clone(),n:n.clone(),nE:nE.clone(),r:o.r,col:o.col,h:o.h,T:o.T,t:-(o.dl||0),sp:S.distanceTo(E)});}
  function step(dt){if(!D.length){if(fly.visible){fly.visible=false;fly.count=0;}return false;}
    let k=0;for(let i=D.length-1;i>=0;i--){const d=D[i];d.t+=dt;if(d.t>=d.T){land(d);D.splice(i,1);}}
    for(const d of D){if(d.t<0)continue;const u=d.t/d.T,ar=4*u*(1-u);_p.copy(d.S).lerp(d.E,u).addScaledVector(d.n,d.h*ar);
      _v.subVectors(d.E,d.S).addScaledVector(d.n,d.h*4*(1-2*u));const vl=_v.length();if(vl>1e-7)_q.setFromUnitVectors(_up,_v.multiplyScalar(1/vl));else _q.identity();
      const st=1+.9*(1-u),rr=d.r*.75;_s.set(rr/Math.sqrt(st),rr*st,rr/Math.sqrt(st));_m.compose(_p,_q,_s);fly.setMatrixAt(k,_m);_c.setRGB(d.col[0],d.col[1],d.col[2]);fly.setColorAt(k,_c);k++;}
    fly.count=k;fly.visible=k>0;fly.instanceMatrix.needsUpdate=true;if(fly.instanceColor)fly.instanceColor.needsUpdate=true;return true;}
  function wipe(c,R,k,out){let n=0;for(let i=0;i<N;i++){const a0=sD[i*4+1];if(a0<=.004)continue;const d=Math.hypot(sP[i*3]-c.x,sP[i*3+1]-c.y,sP[i*3+2]-c.z);if(d>R)continue;
      const f=1-ss(R*.6,R,d),a=Math.max(0,a0-k*f*(.5+.5/(1+sD[i*4]*900)));if(a<.03){sD[i*4+1]=0;}else sD[i*4+1]=a;n++;
      if(out)out.push({x:sP[i*3],y:sP[i*3+1],z:sP[i*3+2],a:(a0-sD[i*4+1])*1.3,r:sD[i*4]*1.5,col:[sC[i*3],sC[i*3+1],sC[i*3+2]]});}
    if(n){at.sD.needsUpdate=true;if(!alive())mesh.visible=false;}return n;}
  function clear(){D.length=0;fly.count=0;fly.visible=false;for(let i=0;i<N;i++)sD[i*4+1]=0;at.sD.needsUpdate=true;mesh.visible=false;}
  return {mesh,fly,add,step,wipe,clear,on:()=>mesh.visible,busy:()=>D.length>0,count:()=>{let n=0;for(let i=0;i<N;i++)if(sD[i*4+1]>.004)n++;return n;},tris:()=>(mesh.visible?N*2:0)+(fly.visible?fly.count*fg.index.count/3:0)};
}
