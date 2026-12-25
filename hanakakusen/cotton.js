/* 鼻の角栓除去：仕上げの引きしめ（2026-12-04、枝 hanakakusen-care）の、冷やした化粧水をふくませたコットン
   作者の言葉：遊ぶ人は、穴があいた状態で終わりたくない。引きしまれば、化粧水でも氷でもなんでもいい。ちゃんと除去して、引きしめて、「やったー」となりたい。
   形：角の丸い四角のコットン（34×26mm くらい。2026-12-15、作者の希望で大きく：顔ぜんぶを拭くのは大変なので。前は 18×14mm）。下の面（肌にふれる側）と上の面を、ふちで閉じたふくらみ。
   置き方（コットンの中の座標）：原点＝まんなか、x・y＝コットンの面、+z＝肌の外向き。下の面は、ふれたときに肌にそう（drape）。浮いているときは、ふっくらした形（pillow）
   毛穴パック（シートを貼ってはがす）とまぎらわしくならないように、厚みのある、ふわっとした白い綿にする。文字は出さない */
export function createCotton(THREE,o={}){
  const A=o.A||.0168,B=o.B||.0128,P=3.4,NR=16,NA=56,T0=o.T||.0033,FR=.021,GAP=.00018,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
  /* 角の丸い四角（超だ円）。角度 a の向きの、ふちまでの長さ */
  const rim=a=>{const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));return Math.pow(Math.pow(c/A,P)+Math.pow(s/B,P),-1/P);};
  const NV=1+NR*NA,X=new Float32Array(NV),Y=new Float32Array(NV),R=new Float32Array(NV);   /* R＝まんなかからの割合（0〜1） */
  X[0]=0;Y[0]=0;R[0]=0;for(let i=1;i<=NR;i++)for(let k=0;k<NA;k++){const a=k/NA*Math.PI*2,s=i/NR,r=rim(a)*s,j=1+(i-1)*NA+k;
    /* ふちは、少しだけ不ぞろい（綿のけば） */
    const f=i===NR?1+.03*Math.sin(a*7+.4)+.02*Math.sin(a*13+1.1):1;X[j]=Math.cos(a)*r*f;Y[j]=Math.sin(a)*r*f;R[j]=s;}
  /* 厚み：まんなかが厚く、ふちへ丸くうすくなる。綿のでこぼこを少し */
  const TH=new Float32Array(NV);for(let j=0;j<NV;j++){const s=R[j];TH[j]=T0*Math.sqrt(Math.max(0,1-Math.pow(s,3.2)))*(1+.07*Math.sin(X[j]*2300+Y[j]*1700)+.05*Math.sin(X[j]*-3100+Y[j]*2900));}
  /* 浮いているときの下の面：ふっくら（まんなかが少しふくらむ） */
  const hP=new Float32Array(NV);for(let j=0;j<NV;j++)hP[j]=-.00045*(1-R[j]*R[j]);
  const hD=new Float32Array(NV),dS=new Float32Array(NV);   /* ふれたときの下の面（肌にそう）と、押してへこむ肌の形（へこみ 1 のとき） */
  hD.set(hP);
  /* 網：上の面（0〜NV-1）と下の面（NV〜2NV-1）。ふちの輪は同じ場所なので、すき間はできない */
  const pos=new Float32Array(NV*2*3),uv=new Float32Array(NV*2*2),idx=[];
  for(let j=0;j<NV;j++)for(const s of [0,1]){const o2=(j+s*NV)*2;uv[o2]=X[j]/(2*A)+.5;uv[o2+1]=Y[j]/(2*B)+.5;}
  const vi=(i,k)=>i===0?0:1+(i-1)*NA+(k%NA);
  for(const [off,flip] of [[0,false],[NV,true]]){
    for(let k=0;k<NA;k++){const a=off+vi(0,0),b=off+vi(1,k),c=off+vi(1,k+1);flip?idx.push(a,c,b):idx.push(a,b,c);}
    for(let i=1;i<NR;i++)for(let k=0;k<NA;k++){const a=off+vi(i,k),b=off+vi(i+1,k),c=off+vi(i+1,k+1),d=off+vi(i,k+1);if(flip)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d);}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);
  /* 絵：白い綿（細い繊維・小さなふくらみ）、うすい押し模様、化粧水がしみた所はほんの少し青みがかって、なめらか */
  const CW=256,base=document.createElement('canvas'),bump=document.createElement('canvas'),rough=document.createElement('canvas');for(const c of [base,bump,rough]){c.width=c.height=CW;}
  {const g=base.getContext('2d'),b=bump.getContext('2d'),r=rough.getContext('2d');g.fillStyle='#f7f6f2';g.fillRect(0,0,CW,CW);b.fillStyle='#808080';b.fillRect(0,0,CW,CW);r.fillStyle='#f0f0f0';r.fillRect(0,0,CW,CW);
    let s=19;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<1600;i++){const x=rnd()*CW,y=rnd()*CW,a=rnd()*Math.PI*2,l=4+rnd()*14,c=rnd();g.strokeStyle=c<.55?`rgba(255,255,255,${.3+rnd()*.4})`:`rgba(214,210,202,${.15+rnd()*.2})`;g.lineWidth=.5+rnd()*.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.8)*l*.5,y+Math.sin(a+.8)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
      b.strokeStyle=c<.55?'rgba(220,220,220,.35)':'rgba(70,70,70,.25)';b.lineWidth=1;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);b.stroke();}
    /* 押し模様（コットンの小さな点の並び） */
    const Q=16;for(let j=0;j<CW/Q+1;j++)for(let i=0;i<CW/Q+1;i++){const x=i*Q+(j%2?Q/2:0),y=j*Q;const gr=b.createRadialGradient(x,y,0,x,y,3.4);gr.addColorStop(0,'rgba(40,40,40,.5)');gr.addColorStop(1,'rgba(40,40,40,0)');b.fillStyle=gr;b.fillRect(x-4,y-4,8,8);g.fillStyle='rgba(200,196,188,.12)';g.beginPath();g.arc(x,y,2.2,0,7);g.fill();}
    /* しみた所（まんなか）：少し青みがかった灰色、つやが少しある */
    const gr=g.createRadialGradient(CW/2,CW/2,CW*.05,CW/2,CW/2,CW*.46);gr.addColorStop(0,'rgba(196,206,214,.42)');gr.addColorStop(.7,'rgba(206,214,220,.2)');gr.addColorStop(1,'rgba(206,214,220,0)');g.fillStyle=gr;g.fillRect(0,0,CW,CW);
    const rr=r.createRadialGradient(CW/2,CW/2,CW*.05,CW/2,CW/2,CW*.46);rr.addColorStop(0,'#9a9a9a');rr.addColorStop(1,'#f0f0f0');r.fillStyle=rr;r.fillRect(0,0,CW,CW);}
  const tex=new THREE.CanvasTexture(base);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const mat=new THREE.MeshStandardMaterial({map:tex,bumpMap:new THREE.CanvasTexture(bump),bumpScale:1.6,roughnessMap:new THREE.CanvasTexture(rough),roughness:1,metalness:0,envMapIntensity:.75,transparent:true,opacity:1,depthWrite:true});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3.5;
  const g=new THREE.Group();g.add(mesh);g.visible=false;
  const C={g,mesh,A,B,GAP,
    /* 肌にそわせる。hAt(X,Y)＝その場所の肌の高さ（なければ null）。dent(X,Y)＝押してへこむ形（へこみ 1 のときの深さ m）。
       綿はやわらかいけれど、紙ほどは巻きつかない（FR）。肌の高さ＋すき間より下には、決して行かない */
    drape(hAt,dent){for(let j=0;j<NV;j++){const x=X[j],y=Y[j],F=-(x*x+y*y)/(2*FR),h=hAt(x,y);hD[j]=h===null?F:Math.max(h+GAP,F);dS[j]=dent?dent(x,y):0;}return C;},
    /* いまの形：lift＝0 肌にふれている（下の面は肌にそう）〜 1 浮いている（ふっくら）。sq＝押しつぶし（0〜1）。dn＝肌のへこみの深さ（m） */
    shape(lift,sq,dn){const l=clamp(lift,0,1),q=clamp(sq||0,0,1);for(let j=0;j<NV;j++){let b=lerp(hD[j]-dS[j]*(dn||0),hP[j],l);const t=TH[j]*(1-.32*q*(1-R[j]*R[j]));
        pos[j*3]=X[j];pos[j*3+1]=Y[j];pos[j*3+2]=b+t;const o3=(j+NV)*3;pos[o3]=X[j];pos[o3+1]=Y[j];pos[o3+2]=b;}
      geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();return C;},
    setVis(v){C.vis=clamp(v,0,1);mat.opacity=C.vis*lerp(1,.93,C.wet);g.visible=v>.02;mesh.renderOrder=3.5;},
    /* 化粧水のしみ具合（2026-12-05、枝 hanakakusen-skincare）：0＝かわいた白い綿 〜 1＝たっぷりしみた（少し灰青で、つやがあり、ほんのり透ける） */
    wet:0,vis:1,setWet(w){C.wet=clamp(w,0,1);const k=C.wet;mat.color.setRGB(lerp(1,.74,k),lerp(1,.8,k),lerp(1,.87,k));mat.roughness=lerp(1,.36,k);mat.envMapIntensity=lerp(.75,1.25,k);mat.bumpScale=lerp(1.6,.7,k);mat.opacity=C.vis*lerp(1,.93,k);}};
  C.shape(1,0,0);
  return C;
}
