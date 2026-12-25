/* 鼻の角栓除去：粉瘤の道具（技術試作1の2、2026-12-20、枝 hanakakusen-cyst-b）。粉瘤摘出（枝 funryu-prototype）の tools.js の createPunch と sac.js の createPlug の写し。
   粉瘤が あり のときだけ読む（main.js の cystLoad）。形・色は粉瘤摘出のまま（実在の商品の形・ロゴはない）
   - createPunch：くり抜きのパンチ（先の丸い刃 直径 5mm＋うすい青の柄）。place(先の場所, 軸, 回り, 画面の右) で置く。先（刃先）が原点、柄は +z
   - createPlug：くり抜いた皮膚の栓（上＝肌と黒い点、横＝切り口の層と血）。パンチの中（sp）に入れて、いっしょに回る */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function createPunch(THREE,R=.0025){
  const g=new THREE.Group(),sp=new THREE.Group();g.add(sp);
  const steel=new THREE.MeshStandardMaterial({color:0xeef0f2,metalness:.95,roughness:.2,envMapIntensity:2.6,side:THREE.DoubleSide}),pla=new THREE.MeshStandardMaterial({color:0xa9cdd6,metalness:0,roughness:.55,envMapIntensity:.7}),pla2=new THREE.MeshStandardMaterial({color:0x8fb9c4,metalness:0,roughness:.6,envMapIntensity:.6});
  const V2=(x,y)=>new THREE.Vector2(x,y),lathe=(pts,m,seg=40)=>{const me=new THREE.Mesh(new THREE.LatheGeometry(pts,seg),m);me.rotation.x=Math.PI/2;sp.add(me);return me;};   /* Lathe は y のまわり → z のまわりに直す */
  /* 刃：外のかべ → 刃先（うすい）→ 内のかべ */
  lathe([V2(R-.00022,.0075),V2(R-.00022,.0006),V2(R-.00003,0),V2(R,.0005),V2(R,.0075)],steel);
  lathe([V2(R,.0075),V2(R+.0007,.0082),V2(R+.0007,.0118),V2(R+.0002,.0124),V2(.0001,.0124)],steel);
  /* 柄：少しくびれた丸い棒。溝を輪で */
  const HL=.082,z0=.0124,prof=[];for(let i=0;i<=24;i++){const t=i/24,z=z0+t*HL,r=.0036+.0006*Math.sin(t*Math.PI)-.0005*Math.exp(-Math.pow((t-.16)/.1,2));prof.push(V2(i===0?.0026:r,z));}prof.push(V2(.0001,z0+HL+.0012));
  lathe(prof,pla,28);
  for(let i=0;i<12;i++){const t=.05+i*.02,r=.0036+.0006*Math.sin(t*Math.PI)-.0005*Math.exp(-Math.pow((t-.16)/.1,2)),m=new THREE.Mesh(new THREE.TorusGeometry(r+.00005,.00016,6,28),pla2);m.position.z=z0+t*HL;sp.add(m);}
  /* 回っているのが分かるように、柄に目印の線（型番の帯のかわり） */
  {const m=new THREE.Mesh(new THREE.BoxGeometry(.0009,.0003,.03),pla2);m.position.set(0,.0041,z0+HL*.62);sp.add(m);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  function place(p,axis,spin,ref){Z.copy(axis).normalize();X.copy(ref||X.set(1,0,0)).addScaledVector(Z,-(ref||X).dot(Z));if(X.lengthSq()<1e-8)X.set(0,1,0).addScaledVector(Z,-Z.y);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);sp.rotation.z=spin||0;}
  return {g,sp,place,R};
}

export function createPlug(THREE,{R=.0024,H=.0036,hairs=[],skin=[.78,.6,.5]}={}){
  const g=new THREE.Group(),S=128,top=document.createElement('canvas'),side=document.createElement('canvas');top.width=top.height=S;side.width=256;side.height=64;let s=5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  {const c=top.getContext('2d'),k=v=>Math.round(clamp(v,0,1)*255);c.fillStyle=`rgb(${k(skin[0])},${k(skin[1])},${k(skin[2])})`;c.fillRect(0,0,S,S);
    for(let i=0;i<260;i++){c.fillStyle=`rgba(${rnd()<.5?120:250},${rnd()<.5?80:225},${rnd()<.5?70:210},${.05+rnd()*.08})`;c.beginPath();c.arc(rnd()*S,rnd()*S,1+rnd()*2.5,0,7);c.fill();}
    /* まんなかの黒い点（袋の口） */
    const gr=c.createRadialGradient(S/2,S/2,0,S/2,S/2,S*.2);gr.addColorStop(0,'rgba(30,22,20,.95)');gr.addColorStop(.45,'rgba(60,40,34,.8)');gr.addColorStop(1,'rgba(120,80,70,0)');c.fillStyle=gr;c.fillRect(0,0,S,S);
    /* ふちの血 */
    const g2=c.createRadialGradient(S/2,S/2,S*.36,S/2,S/2,S*.5);g2.addColorStop(0,'rgba(140,20,18,0)');g2.addColorStop(1,'rgba(140,20,18,.7)');c.fillStyle=g2;c.fillRect(0,0,S,S);}
  {const c=side.getContext('2d'),gr=c.createLinearGradient(0,0,0,64);gr.addColorStop(0,'#c99a86');gr.addColorStop(.07,'#e9cfc8');gr.addColorStop(.5,'#ecc9c0');gr.addColorStop(.62,'#e8cf9a');gr.addColorStop(1,'#e3d6b0');c.fillStyle=gr;c.fillRect(0,0,256,64);
    for(let i=0;i<70;i++){c.fillStyle=`rgba(150,18,16,${.15+rnd()*.4})`;const x=rnd()*256,y=rnd()*64;c.fillRect(x,y,2+rnd()*10,1+rnd()*5);}
    for(let i=0;i<40;i++){c.fillStyle=`rgba(240,220,150,${.3+rnd()*.3})`;c.beginPath();c.arc(rnd()*256,40+rnd()*24,2+rnd()*4,0,7);c.fill();}}
  const tt=new THREE.CanvasTexture(top),ts=new THREE.CanvasTexture(side);tt.colorSpace=ts.colorSpace=THREE.SRGBColorSpace;
  const mS=new THREE.MeshStandardMaterial({map:ts,roughness:.38,metalness:0,envMapIntensity:.8}),mT=new THREE.MeshStandardMaterial({map:tt,roughness:.6,metalness:0,envMapIntensity:.5}),mB=new THREE.MeshStandardMaterial({color:0xe9dfc0,roughness:.4,metalness:0});
  const cyl=new THREE.Mesh(new THREE.CylinderGeometry(R,R*.93,H,28,1,false),[mS,mT,mB]);cyl.rotation.x=Math.PI/2;cyl.position.z=-H/2;g.add(cyl);
  /* 毛：穴の中に生えていた毛を、栓の上にそのまま */
  const hm=new THREE.MeshStandardMaterial({color:0x1c1a1a,roughness:.5}),hv=new THREE.MeshStandardMaterial({color:0xb8a690,roughness:.6,transparent:true,opacity:.6});
  for(const h of hairs){const len=h.kind?Math.min(h.len,.0022):h.len,m=new THREE.Mesh(new THREE.CylinderGeometry(h.w*.25,h.w*.6,len,5),h.kind?hv:hm);if(!h.kind&&h.col[0]>.4)m.material=new THREE.MeshStandardMaterial({color:new THREE.Color(h.col[0],h.col[1],h.col[2]),roughness:.5});
    const k=Math.min(1,R*.9/Math.max(1e-6,Math.hypot(h.x,h.y)));m.position.set(h.x*k,h.y*k,len*.4);m.rotation.set(Math.PI/2-(h.kind?1.1:.5)+rnd()*.3,0,rnd()*6.28,'ZXY');g.add(m);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.renderOrder=3.2;}});
  const dispose=()=>{tt.dispose();ts.dispose();g.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const q of [].concat(m.material))q.dispose();}});};
  return {g,R,H,dispose};
}
