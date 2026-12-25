/* 鼻の角栓除去：吸引器の「取り出す」の紙（2026-12-08、作者の希望：角栓がつまった吸引器をずっと持っているのが気持ち悪い人がいる。タンクを外して、中の角栓を紙の上に出して眺める）
   形：やわらかい白い紙（ティッシュより少しかたい、うすい和紙のような紙）。ほんの少し波うつ。文字・ロゴ・模様はない
   置き方（紙の中の座標）：原点＝まんなか、x・y＝紙の面（x 幅 W・y たて H）、+z＝紙の上（角栓がのる側）
   角栓は main.js が角栓の絵のまま（q.at）この座標の上に置く。紙には、角栓が落ちた所に小さな油じみを描く（stain） */
export function createPaper(THREE){
  const W=.03,H=.024,NX=24,NY=19,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const geo=new THREE.PlaneGeometry(W,H,NX-1,NY-1),pa=geo.attributes.position;
  /* ほんの少し波うつ（ふちがわずかに反る・ゆるいしわ）。角栓をのせる高さ（hAt）も同じ式 */
  const hAt=(x,y)=>{const u=x/(W/2),v=y/(H/2);return .0006*(u*u*.6+v*v*.4)+.00012*Math.sin(u*5.3+v*2.1)+.00008*Math.sin(v*7.7-u*1.3);};
  for(let i=0;i<pa.count;i++)pa.setZ(i,hAt(pa.getX(i),pa.getY(i)));geo.computeVertexNormals();
  /* 絵：白い紙の繊維のむら＋油じみの層 */
  const CW=512,CH=Math.round(512*H/W),base=document.createElement('canvas'),cv=document.createElement('canvas');for(const c of [base,cv]){c.width=CW;c.height=CH;}
  {const g=base.getContext('2d');g.fillStyle='#f7f5f0';g.fillRect(0,0,CW,CH);let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<2600;i++){const x=rnd()*CW,y=rnd()*CH,l=4+rnd()*18,a=rnd()*Math.PI;g.strokeStyle=`rgba(${rnd()<.5?'214,208,198':'255,255,252'},${.12+rnd()*.18})`;g.lineWidth=.6+rnd()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
    for(let i=0;i<90;i++){const x=rnd()*CW,y=rnd()*CH,r=8+rnd()*30,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(226,221,212,.22)');gr.addColorStop(1,'rgba(226,221,212,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.86,metalness:0,side:THREE.DoubleSide,envMapIntensity:.85});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.castShadow=false;mesh.receiveShadow=false;
  const g=new THREE.Group();g.add(mesh);g.visible=false;
  const X=cv.getContext('2d');
  function clear(){X.clearRect(0,0,CW,CH);X.drawImage(base,0,0);tex.needsUpdate=true;}
  /* 油じみ：(x,y) を中心に、長さ L・向き ang（紙の座標、メートル）の、うすい黄みのしみ */
  function stain(x,y,ang,L,r,k=1){const px=(x/W+.5)*CW,py=(.5-y/H)*CH,s=CW/W,l=Math.max(r*3,L)*s*.55,w=Math.max(r*2.6,.0007)*s;
    X.save();X.translate(px,py);X.rotate(-ang);X.scale(1,w/l);const gr=X.createRadialGradient(0,0,0,0,0,l);gr.addColorStop(0,`rgba(214,186,128,${.22*k})`);gr.addColorStop(.6,`rgba(222,200,150,${.12*k})`);gr.addColorStop(1,'rgba(230,214,176,0)');X.fillStyle=gr;X.beginPath();X.arc(0,0,l,0,Math.PI*2);X.fill();X.restore();tex.needsUpdate=true;}
  clear();
  return {g,mesh,W,H,hAt,clear,stain};
}
