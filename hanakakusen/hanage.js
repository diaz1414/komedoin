/* 鼻の角栓除去：毛を抜く（2026-12-14、枝 hanakakusen-hair。ご意見箱の「毛抜き・鼻毛・ひげ・眉毛」から）
   この中にあるもの（共通の頭のファイルは書きかえない。ここで足す）：
   - 鼻毛（buildNose）：鼻の穴のふちの内側から生えて、穴のふちから数本〜十数本のぞく毛。共通の頭の毛と同じ見た目の作り方（1本ずつ、カメラに向く細い帯、根元が太く先が細い）。部長・専務は白髪まじり
   - つまんでいる毛（live）：ピンセットでつまんで引いているあいだと、抜いたあと先にぶら下げて見せるあいだの、その場で形を作る1本。白い毛根の玉（bulb）と、ときどき毛根鞘（さや）
   - 抜けた所の小さな赤い点（dots）
   毛の形は hairs.js・brows.js と同じ：根元 p0・まんなか pm・毛先 pt を通る弓なり（2次の曲線）。cut＝のこっている長さの割合 */
export function createHairKit(THREE,{U:U0}={}){
const V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
const U={uKeyV:U0&&U0.uKeyV||{value:new V3(0,.4,1).normalize()},uKey:U0&&U0.uKey||{value:new THREE.Color(1,1,1)},uAmb:U0&&U0.uAmb||{value:new THREE.Color(.3,.3,.3)},uPx:U0&&U0.uPx||{value:.001}};
const g=new THREE.Group();

/* ===== 鼻毛 ===== */
const DARK=[.05,.04,.035],MID=[.2,.185,.17],WHITE=[.62,.61,.58];
/* 人ごと：n＝片側の本数の範囲、len＝穴の口から外へ出る長さ（m）、w＝根元の太さ、white・mid＝白い毛・グレーの毛の割合 */
const NOSE={boss:{n:[8,11],len:[.0009,.0052],w:[.00012,.00016],white:.24,mid:.25},senmu:{n:[9,12],len:[.001,.0056],w:[.00013,.00017],white:.38,mid:.25},
  shin:{n:[6,8],len:[.0006,.0036],w:[.00011,.00014],white:0,mid:.06},senpai:{n:[3,4],len:[.0007,.0021],w:[.00008,.0001],white:0,mid:.04},santa:{n:[9,12],len:[.001,.0054],w:[.00013,.00017],white:.9,mid:.08}};
let nose=null;
/* 決まった乱数（毛穴の乱数とは別。鼻毛の並びは、お客さまごとにいつも同じ） */
function rng(s){let a=s>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
/* nostril＝{c 片側（右）の穴の口のまんなか, r [長さ・幅・深さ] の半分}（共通の頭の form.js の hole と同じ。鼻の下の面の傾き 30°、前がまんなかへ寄る角度 40°）。
   2026-12-14 作者の声「ちゃんと鼻の穴の中から出して。ほぼ髭」から：根元は穴の中（口から奥へ、穴の壁の少し奥）に置き、
   毛は穴の口を通って、下・前へ外にのぞく。穴の中の分は肌にかくれて見えない（奥行きの比べ） */
const HOLE_D=.0034;   /* 穴の奥行き（口のまんなかから、いちばん奥まで。網で測った 3.3mm） */
function buildNose(pos,nrm,{nostril,who='boss',seed=0x4A4E5}={}){
  clearNose();if(!nostril)return null;const R=rng(seed),rr=(a=0,b=1)=>a+(b-a)*R(),Q=NOSE[who]||NOSE.boss,hairs=[];
  const [rx,ry]=nostril.r,cb=Math.cos(Math.PI/6),sb=Math.sin(Math.PI/6),ct=Math.cos(40*Math.PI/180),st=Math.sin(40*Math.PI/180);
  for(const side of [-1,1]){
    const c=new V3(nostril.c[0]*side,nostril.c[1],nostril.c[2]),up=new V3(0,cb,-sb),e1=new V3(-st*side,sb*ct,cb*ct),e2=new V3(ct*side,sb*st,cb*st);
    const n=Math.round(rr(Q.n[0],Q.n[1]+.99)-.49);
    for(let k=0;k<n;k++){
      /* 穴の口の楕円の中の場所（まんなかより壁の近く）と、そこでの穴の深さ（網で測った形：深さ ≒ 3.4mm×(1−r²)） */
      const a=rr(0,Math.PI*2),r=Math.sqrt(rr(.12,.62)),u1=Math.cos(a)*r,u2=Math.sin(a)*r,dep=HOLE_D*(1-r*r);
      const rad=e1.clone().multiplyScalar(u1*rx).addScaledVector(e2,u2*ry),rl=rad.length()||1;rad.divideScalar(rl);
      const p0=c.clone().addScaledVector(e1,u1*rx).addScaledVector(e2,u2*ry).addScaledVector(up,dep*rr(.55,.9)+.00015);
      /* 外へ：穴の奥の向きの反対（下・前）に、まんなかから外へ少し開いて、少し下へたれる */
      const d=up.clone().negate().addScaledVector(rad,rr(.12,.34)).add(new V3(rr(-.08,.08),-rr(.05,.2),rr(-.06,.06))).normalize();
      const cos=Math.max(.35,-d.dot(up)),inL=(p0.clone().sub(c).dot(up))/cos,out=rr(Q.len[0],Q.len[1])*(R()<.25?.45:1),len=inL+out,u=R();
      const col=(u<Q.white?WHITE:u<Q.white+Q.mid?MID:DARK).map(v=>clamp(v*rr(.8,1.2),0,1));
      const side2=new V3().crossVectors(d,new V3(0,0,1)).normalize(),curl=rr(-.1,.1);
      const pt=p0.clone().addScaledVector(d,len).add(new V3(0,-len*rr(.04,.14),0)),pm=p0.clone().addScaledVector(d,len*.5).addScaledVector(side2,len*curl);
      hairs.push({i:hairs.length,kind:'nose',side,p0,pm,pt,n:d.clone(),len,l1:0,l2:0,inL,w:col[0]>.5?rr(Q.w[0],Q.w[1])*1.15:rr(Q.w[0],Q.w[1]),col,cut:1,st:0});}}
  nose=mkSet(hairs);return nose;}
/* 毛の並び1組を、帯の毛（1回の描画）にする。setState・setCut は hairs.js と同じ書き方 */
function mkSet(hairs){
  const N=Math.max(1,hairs.length),SEG=8,base=new THREE.InstancedBufferGeometry();
  {const p=[],idx=[];for(let i=0;i<=SEG;i++)p.push(i/SEG,-1,0,i/SEG,1,0);for(let i=0;i<SEG;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}base.setAttribute('position',new THREE.Float32BufferAttribute(p,3));base.setIndex(idx);}
  const aP0=new Float32Array(N*3),aPm=new Float32Array(N*3),aPt=new Float32Array(N*3),aCol=new Float32Array(N*3),aW=new Float32Array(N),aSt=new Float32Array(N),aCut=new Float32Array(N).fill(1);
  if(!hairs.length)aSt[0]=2;
  for(const h of hairs){const o=h.i*3;aP0.set([h.p0.x,h.p0.y,h.p0.z],o);aPm.set([h.pm.x,h.pm.y,h.pm.z],o);aPt.set([h.pt.x,h.pt.y,h.pt.z],o);aCol.set(h.col,o);aW[h.i]=h.w;}
  const at=(nm,a,k)=>{const b=new THREE.InstancedBufferAttribute(a,k);base.setAttribute(nm,b);return b;};
  at('aP0',aP0,3);at('aPm',aPm,3);at('aPt',aPt,3);at('aCol',aCol,3);at('aW',aW,1);const stA=at('aSt',aSt,1),cutA=at('aCut',aCut,1);stA.setUsage(THREE.DynamicDrawUsage);cutA.setUsage(THREE.DynamicDrawUsage);base.instanceCount=N;
  const mesh=new THREE.Mesh(base,ribbonMat());mesh.frustumCulled=false;mesh.renderOrder=2;g.add(mesh);
  return {hairs,mesh,
    setState(h,st){if(h.st===st)return;h.st=st;aSt[h.i]=st;stA.needsUpdate=true;},
    setCut(h,c){if(h.cut===c)return;h.cut=c;aCut[h.i]=c;cutA.needsUpdate=true;},
    set visible(v){mesh.visible=!!v;},get visible(){return mesh.visible;}};
}
function clearNose(){if(!nose)return;g.remove(nose.mesh);nose.mesh.geometry.dispose();nose.mesh.material.dispose();nose=null;}

/* ===== 先輩のうすいひげ（2026-12-14 作者の希望：女性でもひげはあるので、薄くていいので出したい） =====
   共通の頭の先輩はひげの本数が 0（hairs.js は書きかえない）なので、ここで生やす。口の上がいちばん多く、あご・あごの横に少し。
   細く短く、色はうすい茶。くちびるの赤い所（aLip.y＞0.9）と鼻の穴のまわりには生やさない。種類は beard（ひげと同じに抜ける） */
let fuzz=null;
function buildFuzz(pos,nrm,{lip,L,nostril,n=230,seed=0x5E9B1}={}){
  clearFuzz();if(!L||!lip)return null;const R=rng(seed),rr=(a=0,b=1)=>a+(b-a)*R(),hairs=[];
  const G=(x,y,x0,y0,sx,sy)=>Math.exp(-(((Math.abs(x)-x0)/sx)**2)-(((y-y0)/sy)**2)),my=L.my,ny=nostril?nostril.c[1]-.0028:my+.017;
  const cand=[],wt=[];let sum=0;
  for(let i=0,v=0;i<pos.length;i+=3,v++){const x=pos[i],y=pos[i+1];if(nrm[i+2]<.35||lip[v*3+1]>.9||y>ny||y<L.pg-.006||Math.abs(x)>.05)continue;
    const m=Math.max(G(x,y,0,(my+ny)*.5+.001,.02,(ny-my)*.42),.3*G(x,y,0,L.pg+.011,.017,.011),.15*G(x,y,.03,my-.012,.013,.014));if(m<.04)continue;cand.push(i);sum+=m;wt.push(sum);}
  if(!cand.length)return null;
  const T=new V3(),D=new V3(),N=new V3();
  for(let k=0;k<n;k++){const q=rr(0,sum);let lo=0,hi=wt.length-1;while(lo<hi){const m=(lo+hi)>>1;if(wt[m]<q)lo=m+1;else hi=m;}const i=cand[lo];
    N.set(nrm[i],nrm[i+1],nrm[i+2]).normalize();const x=pos[i],y=pos[i+1],side=x<0?-1:1,up=y>my;
    /* 肌にそった向き：口の上は下、あごは下〜外へ */
    D.set(up?rr(-.25,.25):side*(.25+rr(0,.4)),-1,0);D.addScaledVector(N,-D.dot(N)).normalize();T.crossVectors(N,D).normalize();
    const p0=new V3(x,y,pos[i+2]).addScaledVector(T,rr(-.0005,.0005)).addScaledVector(D,rr(-.0005,.0005)).addScaledVector(N,-.00002);
    const len=rr(.0005,.0014),rise=rr(.3,.55),dir=D.clone().multiplyScalar(1-rise*.5).addScaledVector(N,rise).normalize();
    const col=[.3,.24,.2].map(c=>clamp(c*rr(.75,1.25),0,1)),pt=p0.clone().addScaledVector(dir,len),pm=p0.clone().addScaledVector(dir,len*.5).addScaledVector(D,len*.06);
    hairs.push({i:hairs.length,kind:'beard',side,p0,pm,pt,n:N.clone(),len,l1:0,l2:0,w:rr(.000045,.00006),col,cut:1,st:0});}
  fuzz=mkSet(hairs);return fuzz;}
function clearFuzz(){if(!fuzz)return;g.remove(fuzz.mesh);fuzz.mesh.geometry.dispose();fuzz.mesh.material.dispose();fuzz=null;}
/* 鼻毛の帯（hairs.js の材質を、鼻毛に要る所だけにしたもの。肌の沈みにはついていかない） */
function ribbonMat(){return new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 aP0,aPm,aPt,aCol;attribute float aW,aSt,aCut;uniform float uPx;varying vec3 vT,vV,vCol,vK;
  void main(){float t=position.x*aCut,sd=position.y;vec3 Cc=2.*aPm-.5*(aP0+aPt);float it=1.-t;vec3 p=it*it*aP0+2.*it*t*Cc+t*t*aPt;vec3 tg=normalize(2.*it*(Cc-aP0)+2.*t*(aPt-Cc));
    vec4 mv=modelViewMatrix*vec4(p,1.);vec3 tv=normalize((modelViewMatrix*vec4(tg,0.)).xyz),sv=normalize(cross(tv,-mv.xyz));
    float w=aW*(1.-.9*pow(t,2.2)),wMin=(-mv.z)*uPx,fade=clamp(w/wMin,0.,1.);w=max(w,wMin);mv.xyz+=sv*sd*w*.5;
    gl_Position=projectionMatrix*mv;if(aSt>1.5)gl_Position=vec4(2.,2.,2.,1.);vT=tv;vV=-mv.xyz;vCol=aCol;vK=vec3(sd,fade,t);}`,
  fragmentShader:`uniform vec3 uKeyV,uKey,uAmb;varying vec3 vT,vV,vCol,vK;
  void main(){vec3 T=normalize(vT),V=normalize(vV),H=normalize(uKeyV+V);float tl=dot(T,uKeyV),th=dot(T,H);
    float diff=sqrt(max(0.,1.-tl*tl)),spec=pow(sqrt(max(0.,1.-th*th)),70.),rd=sqrt(max(0.,1.-vK.x*vK.x*.85));
    vec3 col=vCol*(uAmb+uKey*diff*.85)*mix(.5,1.,rd)+spec*uKey*.12*(.25+vCol*2.);col*=mix(.55,1.,smoothstep(0.,.3,vK.z));
    gl_FragColor=vec4(col,vK.y);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});}

/* ===== つまんでいる毛（1本だけ、その場で形を作る。眉毛サロンの heldShape と同じ考え） =====
   本体の帯（毛の色）と、毛根鞘の帯（白く半透明、少し太い）。点の色は毛の色、根元の側は鞘の分だけ白へ */
const HN=24,mkRib=()=>{const geo=new THREE.BufferGeometry(),p=new Float32Array((HN+1)*2*3),c=new Float32Array((HN+1)*2*4);geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('color',new THREE.BufferAttribute(c,4));
  const idx=[];for(let i=0;i<HN;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}geo.setIndex(idx);return {geo,p,c};};
const R1=mkRib(),R2=mkRib();
const hairM=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false}),sheathM=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false});
const liveHair=new THREE.Mesh(R1.geo,hairM),liveSheath=new THREE.Mesh(R2.geo,sheathM);
const bulb=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:0xece4d6,roughness:.35,metalness:0,transparent:true,opacity:.94,envMapIntensity:1.2}));
for(const m of [liveHair,liveSheath,bulb]){m.frustumCulled=false;m.visible=false;m.renderOrder=2.6;g.add(m);}liveSheath.renderOrder=2.65;bulb.renderOrder=2.7;
const q1=new V3(),q2=new V3(),q3=new V3(),q4=new V3(),_cam=new V3();
/* pts（根元から毛先への点の列、HN+1 個）を帯にする。w＝根元の太さ、col＝色、sh＝根元から鞘のある長さ（m、0 でなし）、L＝全体の長さ */
function ribbon(R,pts,w,colOf,alphaOf,camPos,wmin){for(let i=0;i<=HN;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(HN,i+1)];q2.subVectors(b,a);if(q2.lengthSq()<1e-16)q2.set(0,1,0);q3.subVectors(camPos,pts[i]);q4.crossVectors(q2,q3).normalize();
  const k=i/HN,w0=w(k),ww=Math.max(w0,wmin);q4.multiplyScalar(ww*.5);const P=pts[i];R.p.set([P.x+q4.x,P.y+q4.y,P.z+q4.z,P.x-q4.x,P.y-q4.y,P.z-q4.z],i*6);const c=colOf(k),al=alphaOf(k)*(wmin>0?Math.min(1,w0/wmin):1);   /* 画面で細すぎる所は、太さのかわりにうすく（hairs.js の fade と同じ） */R.c.set([c[0],c[1],c[2],al,c[0],c[1],c[2],al],i*8);}
  R.geo.attributes.position.needsUpdate=true;R.geo.attributes.color.needsUpdate=true;}
const PTS=Array.from({length:HN+1},()=>new V3());
/* 毛の線（つまんだ所 T まで、そこから先の余り）：S＝根元（肌から出ている所）、B＝曲がりの引き手、T＝ピンセットの先、tail＝余りの向き×長さ。
   sheath＝根元から、鞘の見える長さ。bulbAt＝毛根の玉をつける（根元の、さらに外の点。null でなし）。cam＝カメラの場所、px＝1px の大きさ（m、カメラからの距離で） */
function live(o){if(!o){liveHair.visible=liveSheath.visible=bulb.visible=false;return;}
  const {S,B,T,tail,w,col,sheath=0,bulb:bb=null,cam,px=.00012}=o,a=o.alpha??1;_cam.copy(cam);
  /* 根元→先は、なめらかにつなぐ2次の曲線（S・B・T）の7割、そのあと余りの3割 */
  const split=tail&&tail.lengthSq()>1e-12?.72:1;let L1=0,L2=tail?tail.length():0;
  for(let i=0;i<=HN;i++){const k=i/HN;if(k<=split){const t=k/split,it=1-t;PTS[i].copy(S).multiplyScalar(it*it).addScaledVector(B,2*it*t).addScaledVector(T,t*t);}else{const t=(k-split)/(1-split);PTS[i].copy(T).addScaledVector(tail,t);}}
  for(let i=1;i<=HN;i++)if(i/HN<=split)L1+=PTS[i].distanceTo(PTS[i-1]);const L=L1+L2;
  const sk=L>0?sheath/L:0,dark=col;
  const lit=dark.map(c=>Math.min(1,c*1.25+.012));ribbon(R1,PTS,k=>w*(1-.85*Math.pow(k,2.2)),k=>lit,k=>a,_cam,px);liveHair.visible=true;
  if(sk>.005){const sc=[.93,.89,.82];ribbon(R2,PTS,k=>k<sk?w*lerp(3.2,2.2,k/sk):0,k=>sc,k=>k<sk?a*lerp(.62,.42,k/sk)*(k>sk*.85?(sk-k)/(sk*.15):1):0,_cam,0);liveSheath.visible=true;}else liveSheath.visible=false;
  if(bb){bulb.visible=true;bulb.position.copy(bb.p);q1.copy(bb.d).normalize();bulb.quaternion.setFromUnitVectors(q2.set(0,1,0),q1);bulb.scale.set(bb.r,bb.r*1.45,bb.r);bulb.material.opacity=.94*a;}else bulb.visible=false;}

/* ===== 抜けた所の、小さな赤い点 =====
   2026-12-16（枝 hanakakusen-wax）：ワックスで一度に何百本も抜けるので、64 → 1024 個に。足すときは足した点だけ置きなおす。
   化粧水・シートマスクで消える（heal。ご意見箱「毛を抜いたあと赤い点になるので、化粧水のあとは消えるように」）：f＝のこり（1〜0）、0 で消える */
const DN=1024,dotGeo=new THREE.CircleGeometry(1,14),dotMat=new THREE.MeshBasicMaterial({color:0x8a1a18,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
const dots=new THREE.InstancedMesh(dotGeo,dotMat,DN);dots.count=0;dots.frustumCulled=false;dots.renderOrder=1.6;dots.visible=false;g.add(dots);
const DL=[],_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new V3(),_z=new V3(0,0,1);
function dotSet(i){const d=DL[i],r=d.r*(.55+.45*Math.min(1,d.k))*Math.sqrt(Math.max(0,d.f));_q.setFromUnitVectors(_z,d.n);_s.set(r,r,r);_m.compose(d.p,_q,_s);dots.setMatrixAt(i,_m);}
function addDot(p,n,r=.00016,batch){let all=false;if(DL.length>=DN){DL.shift();all=true;}DL.push({p:p.clone().addScaledVector(n,.00003),n:n.clone().normalize(),r,k:0,f:1});dots.count=DL.length;
  if(all)for(let i=0;i<DL.length;i++)dotSet(i);else dotSet(DL.length-1);dots.instanceMatrix.needsUpdate=true;dots.visible=true;}
/* 赤い点は、0.4秒ほどでにじみ出る */
function step(dt){let ch=false;for(let i=0;i<DL.length;i++){const d=DL[i];if(d.k<1){d.k=Math.min(1,d.k+dt/.4);dotSet(i);ch=true;}}if(ch)dots.instanceMatrix.needsUpdate=true;return ch;}
/* 化粧水・シートマスク：c のまわり R（m）の点を a だけうすく（c が null なら、ぜんぶ）。消えた点は数から外す */
function heal(c,R,a){if(!DL.length)return false;let ch=false;const R2=R*R;
  for(let i=0;i<DL.length;i++){const d=DL[i];if(d.f<=0)continue;if(c&&d.p.distanceToSquared(c)>R2)continue;d.f=Math.max(0,d.f-a);ch=true;}
  if(!ch)return false;let w=0;for(let i=0;i<DL.length;i++)if(DL[i].f>0)DL[w++]=DL[i];DL.length=w;dots.count=w;for(let i=0;i<w;i++)dotSet(i);dots.instanceMatrix.needsUpdate=true;dots.visible=w>0;return true;}
function clearDots(){DL.length=0;dots.count=0;dots.visible=false;}

return {g,U,buildNose,clearNose,get nose(){return nose;},buildFuzz,clearFuzz,get fuzz(){return fuzz;},live,addDot,clearDots,heal,step,get dotN(){return DL.length;}};
}
