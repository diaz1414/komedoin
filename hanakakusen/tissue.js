/* 角栓除去（技術試作4、2026-12-03）：ウェットティッシュ
   作者の感想「ウェットティッシュ的なもので自分で拭く。拭いたら、そのティッシュに乗っている角栓をひっくり返して一回見る。拭きました。ひっくり返してみます。終わり」から。
   ティッシュの形：指に巻いた1枚。まんなか（指の腹）だけが肌にそい、まわりは指に巻かれて浮き上がる。
   置き方（ティッシュの中の座標）：原点＝まんなか、x・y＝ティッシュの面、+z＝肌の外向き（指の側）。とれた角栓は肌の側（−z）にくっつく。
   段（ph）：idle＝出ていない → wipe＝指でなぞっている → fly＝浮いて裏返る → show＝カメラの前で見せる → away＝しまう → idle
   文字は出さない（作者の判断） */
/* o（技術試作6）：蒸しタオルにも使う。W・H＝大きさ、RX・RY＝肌にそう所、fr＝指の腹の丸み（大きいほど平ら）、towel＝タオルの絵（パイル地、まっすぐなへり） */
export function createTissue(THREE,o={}){
  const W=o.W||.024,H=o.H||.019,NX=o.NX||(o.towel?33:25),NY=o.NY||(o.towel?25:20),FR=o.fr||.0075,TOWEL=!!o.towel,NV=NX*NY,lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const RX=o.RX||.0078,RY=o.RY||.0062;   /* 肌にそう所（指の腹）の大きさ（半分）。ここに入った角栓がとれる */
  const geo=new THREE.PlaneGeometry(W,H,NX-1,NY-1),pa=geo.attributes.position,X0=new Float32Array(NV),Y0=new Float32Array(NV);
  for(let i=0;i<NV;i++){X0[i]=pa.getX(i);Y0[i]=pa.getY(i);}
  const hD=new Float32Array(NV),hS=new Float32Array(NV),hC=new Float32Array(NV);   /* 高さ：肌にそった形・見せる形・いまの形 */
  /* 見せる形：まんなかが少しふくらみ（指の腹の形のまま）、まわりはカメラから遠い側へ反る。しわを少し */
  for(let i=0;i<NV;i++){const x=X0[i]/(W/2),y=Y0[i]/(H/2),e=Math.hypot(X0[i]/RX,Y0[i]/RY);hS[i]=.0026*(x*x*.8+y*y)+.00035*Math.max(0,e-1)*Math.sin(Math.atan2(y,x)*5+1.3)+.00012*Math.sin(x*9.1+y*4.3);}
  const lift=(X,Y)=>{const e=Math.hypot(X/RX,Y/RY),o=Math.max(0,e-.92);return .0042*o*o+.00032*o*Math.sin(Math.atan2(Y,X)*5+.7);};

  /* --- 絵：白い不織布（繊維のむら、ウェットティッシュの細かい凹凸の模様）。よごれは別の層にためて、重ねる --- */
  const CW=512,CH=Math.round(512*H/W),base=document.createElement('canvas'),cv=document.createElement('canvas'),bump=document.createElement('canvas'),dirt=document.createElement('canvas');
  for(const c of [base,cv,bump,dirt]){c.width=CW;c.height=CH;}
  if(TOWEL){const g=base.getContext('2d'),b=bump.getContext('2d');g.fillStyle='#f4efe6';g.fillRect(0,0,CW,CH);b.fillStyle='#606060';b.fillRect(0,0,CW,CH);
    let s=5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    /* パイル：小さな輪をすきまなく。輪のてっぺんが明るく、すきまが暗い */
    for(let i=0;i<9000;i++){const x=rnd()*CW,y=rnd()*CH,r=2+rnd()*2.2;const gr=b.createRadialGradient(x,y-.6,0,x,y,r);gr.addColorStop(0,'rgba(235,235,235,.9)');gr.addColorStop(1,'rgba(235,235,235,0)');b.fillStyle=gr;b.fillRect(x-r,y-r,r*2,r*2);
      g.fillStyle=rnd()<.5?`rgba(255,255,255,${.25+rnd()*.3})`:`rgba(200,190,175,${.12+rnd()*.15})`;g.beginPath();g.arc(x,y,r*.8,0,7);g.fill();}
    /* へり（ぬい目の帯） */
    for(const y0 of [10,CH-22]){g.fillStyle='rgba(205,196,182,.55)';g.fillRect(0,y0,CW,12);b.fillStyle='#a0a0a0';b.fillRect(0,y0,CW,12);g.fillStyle='rgba(160,150,135,.5)';for(let x=0;x<CW;x+=6)g.fillRect(x,y0+5,3,1.5);}
    }else{const g=base.getContext('2d'),b=bump.getContext('2d');g.fillStyle='#f3f1ec';g.fillRect(0,0,CW,CH);b.fillStyle='#808080';b.fillRect(0,0,CW,CH);
    let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    /* 繊維：細い線をたくさん */
    for(let i=0;i<2600;i++){const x=rnd()*CW,y=rnd()*CH,a=rnd()*Math.PI,l=6+rnd()*22,c=rnd();g.strokeStyle=c<.5?`rgba(255,255,255,${.25+rnd()*.35})`:`rgba(205,200,190,${.12+rnd()*.2})`;g.lineWidth=.6+rnd()*.7;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
      b.strokeStyle=`rgba(${c<.5?200:60},${c<.5?200:60},${c<.5?200:60},.25)`;b.lineWidth=1;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);b.stroke();}
    /* 凹凸の模様（ひし形の点の並び）。指で引っぱったように少しゆがめる */
    const P=13;for(let j=-1;j<CH/P+1;j++)for(let i=-1;i<CW/P+1;i++){const x=i*P+(j%2?P/2:0)+Math.sin(j*.7)*1.5,y=j*P+Math.sin(i*.5)*1.2;const gr=b.createRadialGradient(x,y,0,x,y,4.2);gr.addColorStop(0,'rgba(30,30,30,.55)');gr.addColorStop(1,'rgba(30,30,30,0)');b.fillStyle=gr;b.fillRect(x-5,y-5,10,10);
      g.fillStyle='rgba(180,174,164,.13)';g.beginPath();g.arc(x,y,2.6,0,7);g.fill();}
    /* 湿っているむら */
    for(let i=0;i<40;i++){const x=rnd()*CW,y=rnd()*CH,r=20+rnd()*60,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(200,196,188,.10)');gr.addColorStop(1,'rgba(200,196,188,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}}
  /* はしは、不織布のけばだった切り口（四角いままだと紙に見えた）。絵の透明な所は描かない（alphaTest） */
  if(!TOWEL){const g=base.getContext('2d');g.globalCompositeOperation='destination-out';let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    const edge=(len,f)=>{for(let i=0;i<len;i+=2){const d=3+rnd()*5+Math.sin(i*.07)*2;f(i,d);}};g.fillStyle='#000';
    edge(CW,(i,d)=>{g.fillRect(i,0,2,d);g.fillRect(i,CH-d,2,d);});edge(CH,(i,d)=>{g.fillRect(0,i,d,2);g.fillRect(CW-d,i,d,2);});
    for(let i=0;i<500;i++){const side=rnd()*4|0,t=rnd(),x=side<2?t*CW:(side===2?rnd()*9:CW-rnd()*9),y=side>=2?t*CH:(side===0?rnd()*9:CH-rnd()*9);g.fillRect(x,y,1.5,1.5);}
    g.globalCompositeOperation='source-over';}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const btex=new THREE.CanvasTexture(bump);
  const mat=new THREE.MeshStandardMaterial({alphaTest:.5,map:tex,bumpMap:btex,bumpScale:TOWEL?3:1.2,roughness:TOWEL?.9:.72,metalness:0,side:THREE.DoubleSide,envMapIntensity:.9});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;
  const toPx=(X,Y)=>[(X/W+.5)*CW,(.5-Y/H)*CH];
  function compose(){const g=cv.getContext('2d');g.globalCompositeOperation='copy';g.drawImage(base,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=1;g.save();g.globalCompositeOperation='multiply';g.drawImage(dirt,0,0);g.restore();g.globalCompositeOperation='destination-in';g.drawImage(base,0,0);g.globalCompositeOperation='source-over';tex.needsUpdate=true;}
  /* よごれ：皮脂がうつった、うすい黄ばみ（なぞった長さぶん、指の腹の所に）と、角栓のまわりの油じみ */
  function smear(k,vx,vy){const g=dirt.getContext('2d'),[cx,cy]=toPx(0,0),rx=RX/W*CW,ry=RY/H*CH;g.save();g.translate(cx,cy);g.scale(1,ry/rx);
    const gr=g.createRadialGradient(0,0,rx*.2,0,0,rx*1.05);gr.addColorStop(0,`rgba(214,196,160,${.05*k})`);gr.addColorStop(1,'rgba(214,196,160,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,rx*1.05,0,7);g.fill();
    /* なぞった向きの、うすいすじ */
    const a=Math.atan2(-vy,vx);g.rotate(a);for(let i=0;i<3;i++){const y=(Math.random()*2-1)*rx*.7;g.strokeStyle=`rgba(190,170,130,${.035*k})`;g.lineWidth=1+Math.random()*2;g.beginPath();g.moveTo(-rx*.8,y);g.lineTo(rx*.8,y+(Math.random()-.5)*4);g.stroke();}g.restore();}
  function spot(X,Y,r,ox,ang){const g=dirt.getContext('2d'),[x,y]=toPx(X,Y),pr=r/W*CW;g.save();g.translate(x,y);g.rotate(-ang);g.scale(1,.55);
    const R=pr*7+6,gr=g.createRadialGradient(0,0,0,0,0,R);gr.addColorStop(0,'rgba(196,158,95,.6)');gr.addColorStop(.55,'rgba(214,186,135,.28)');gr.addColorStop(1,'rgba(225,205,165,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,R,0,7);g.fill();
    if(ox>.4){g.fillStyle=`rgba(110,80,55,${.12*ox})`;g.beginPath();g.arc(pr*3,0,pr*2.2+1.5,0,7);g.fill();}g.restore();}

  /* 毛まじりの角栓（2026-12-04）：角栓といっしょに抜けた毛を、ティッシュの絵に細い線で描く（角栓より長く、根元のはしに白い小さなふくろ） */
  function hairs(q){const g=dirt.getContext('2d'),[x,y]=toPx(q.X,q.Y),k=CW/W;g.save();g.translate(x,y);g.rotate(-q.ang);g.lineCap='round';
    for(const h of q.hair){const a=-q.L*.5*k-h.tail*k,b=q.L*.5*k+Math.max(h.tip,.0004)*k,o=(h.o-.25)*q.r*k*3,bend=(h.dark-.5)*10;
      g.strokeStyle='rgba(38,26,20,.92)';g.lineWidth=Math.max(1,h.r*2*k*1.3);g.beginPath();g.moveTo(a,o);g.quadraticCurveTo((a+b)/2,o+bend,b,o-bend*.4);g.stroke();
      g.fillStyle='rgba(215,205,185,.95)';g.beginPath();g.arc(a,o,Math.max(1.2,h.r*k*2.6),0,7);g.fill();g.strokeStyle='rgba(120,100,80,.5)';g.lineWidth=.6;g.stroke();}
    g.restore();}

  /* --- とれた角栓：つぶれた小さな管（半透明の油）。黒い頭のものは、先に小さな黒い点 --- */
  const MAXN=160;
  /* 1本の形：ゆるく曲がった、先（頭、+x）が太く根元が細い管。長さの向き x は −1〜1、太さは 1。まっすぐなカプセルだと棒に見えた */
  const cg=(()=>{const NS=16,NR=10,v=[],ix=[];for(let i=0;i<=NS;i++){const t=i/NS,x=t*2-1,y=1.3*(t-.5)*(t-.5)*4-.65,r=Math.pow(Math.sin(Math.PI*Math.min(.999,Math.max(.001,t))),.45)*(.62+.45*t),dx=2,dy=1.3*8*(t-.5),l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
      for(let k=0;k<NR;k++){const a=k/NR*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);v.push(x+nx*r*ca,y+ny*r*ca,r*sa);}}
    for(let i=0;i<NS;i++)for(let k=0;k<NR;k++){const a=i*NR+k,b2=i*NR+(k+1)%NR,c=a+NR,d=b2+NR;ix.push(a,c,b2,b2,c,d);}
    const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));gg.setIndex(ix);gg.computeVertexNormals();return gg;})();
  const pm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.14,metalness:0,transparent:true,opacity:.8,side:THREE.DoubleSide,envMapIntensity:1.6,depthWrite:true});
  const im=new THREE.InstancedMesh(cg,pm,MAXN);im.count=0;im.frustumCulled=false;im.renderOrder=4;
  const tm=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:0,envMapIntensity:1.2}),MAXN);tm.count=0;tm.frustumCulled=false;tm.renderOrder=4;
  for(let i=0;i<MAXN;i++){im.setColorAt(i,new THREE.Color(1,1,1));tm.setColorAt(i,new THREE.Color(1,1,1));}
  const got=[];   /* {X,Y,ang,r,L,ox,col:[r,g,b]} */

  const g=new THREE.Group();g.add(mesh,im,tm);g.visible=false;
  const T={g,mesh,got,ph:'idle',k:0,W,H,RX,RY,
    /* 肌にそった形を入れる。hAt(X,Y)＝その場所の肌の高さ（なければ null） */
    /* 指の腹の形（F）と、肌（＋すきま）の高いほう。指の腹は、まんなかで少しへこんで凸の鼻にそい、肌にそう所の外では指に巻かれて浮き上がる。
       肌の高さが取れない所（はし）は、指の腹の形だけ（前は 0 にしていて、はしがのこぎりの歯のようにとがった） */
    drape(hAt){for(let i=0;i<NV;i++){const X=X0[i],Y=Y0[i];
        const rr=Math.min(Math.hypot(X,Y),Math.hypot(RX,RY)*.8),F=-rr*rr/(2*FR)+lift(X,Y)*(TOWEL?.5:1),h=hAt(X,Y);hD[i]=h===null?F:Math.max(h+(TOWEL?.0012:.00022),F);}
      /* タオルは厚いので、まわりのいちばん高い所にかぶせる（小鼻のふちなどの尾根が、目のあいだから突き出ないように） */
      if(TOWEL){const t=hD.slice();for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){let m=-1;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=x+i,yy=y+j;if(xx>=0&&yy>=0&&xx<NX&&yy<NY)m=Math.max(m,t[yy*NX+xx]);}hD[y*NX+x]=m;}}
      /* 顔ぜんぶのタオル（o.smooth）：目・鼻のわきのくぼみに入りこまないように、ならす（肌より下には行かない） */
      for(let it=0;it<(o.smooth||0);it++){const t=hD.slice();for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){let m=0,n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=x+i,yy=y+j;if(xx>=0&&yy>=0&&xx<NX&&yy<NY){m+=t[yy*NX+xx];n++;}}hD[y*NX+x]=Math.max(t[y*NX+x],m/n+.0004);}}
      return T;},
    /* いまの形（m＝0 肌にそった形 → 1 見せる形） */
    shape(m){for(let i=0;i<NV;i++){hC[i]=lerp(hD[i],hS[i],m);pa.setXYZ(i,X0[i],Y0[i],hC[i]);}pa.needsUpdate=true;geo.computeVertexNormals();place();},
    add(list,col){for(const q of list){if(got.length>=MAXN)break;got.push(q);spot(q.X,q.Y,q.r,q.ox,q.ang);if(q.hair)hairs(q);}compose();},
    smear(k,vx,vy){smear(k,vx,vy);compose();},
    /* 拭きとった血（2026-12-11 夜）：list＝[{X,Y,a 量,r 広さ(m)}]。赤いしみが、紙にしみて少し広がる。重ねるほど濃い */
    blood(list){const g=dirt.getContext('2d'),k=CW/W;for(const q of list){const [x,y]=toPx(q.X,q.Y),R=Math.max(3,q.r*k*1.5),a=Math.min(.85,q.a);if(a<.004)continue;
        const jx=(Math.random()-.5)*R*.5,jy=(Math.random()-.5)*R*.5,gr=g.createRadialGradient(x+jx,y+jy,0,x+jx,y+jy,R);gr.addColorStop(0,`rgba(150,22,26,${a})`);gr.addColorStop(.55,`rgba(176,44,40,${a*.55})`);gr.addColorStop(1,'rgba(200,90,80,0)');
        g.fillStyle=gr;g.beginPath();g.arc(x+jx,y+jy,R,0,7);g.fill();}compose();},
    pus(list){const g=dirt.getContext('2d'),k=CW/W;for(const q of list){const [x,y]=toPx(q.X,q.Y),R=Math.max(3,q.r*k*1.6),a=Math.min(.8,q.a);if(a<.004)continue;   /* 膿：黄色いしみ（2026-12-11） */
        const c=q.col||[.95,.82,.42],C=(m,v)=>Math.round(255*Math.min(1,c[m]*v)),jx=(Math.random()-.5)*R*.5,jy=(Math.random()-.5)*R*.5,gr=g.createRadialGradient(x+jx,y+jy,0,x+jx,y+jy,R);
        gr.addColorStop(0,`rgba(${C(0,.95)},${C(1,.9)},${C(2,.7)},${a})`);gr.addColorStop(.6,`rgba(${C(0,1)},${C(1,.96)},${C(2,.82)},${a*.5})`);gr.addColorStop(1,`rgba(${C(0,1)},${C(1,1)},${C(2,1)},0)`);
        g.fillStyle=gr;g.beginPath();g.arc(x+jx,y+jy,R,0,7);g.fill();}compose();},
    clear(){got.length=0;im.count=0;tm.count=0;const d=dirt.getContext('2d');d.fillStyle='#fff';d.fillRect(0,0,CW,CH);compose();},
    hAt(X,Y){const fx=clamp((X/W+.5)*(NX-1),0,NX-1.001),fy=clamp((.5-Y/H)*(NY-1),0,NY-1.001),ix=fx|0,iy=fy|0,ux=fx-ix,uy=fy-iy,a=iy*NX+ix;return lerp(lerp(hC[a],hC[a+1],ux),lerp(hC[a+NX],hC[a+NX+1],ux),uy);}};
  const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color(),_z=new THREE.Vector3(0,0,1),_xa=new THREE.Vector3(1,0,0),_qy=new THREE.Quaternion();
  /* とれた角栓を、ティッシュの肌の側の面に置く（形が変わるたびに） */
  function place(){let n=0;for(const q of got){const h=T.hAt(q.X,q.Y),rr=q.r*1.15,len=Math.max(q.L,rr*2.2);
      _q.setFromAxisAngle(_z,q.ang);if(Math.abs(q.ang*997)%2>1)_q.multiply(_qy.setFromAxisAngle(_xa,Math.PI));   /* 管は x の向きにのびる。ang の向きへ寝かせる。曲がる向きは1本ずつ（x のまわりに半回転。鏡にすると面がうらになって暗くなった） */
      _p.set(q.X,q.Y,h-.00006-rr*.4);_s.set(len/2,rr,rr*.6);_m.compose(_p,_q,_s);im.setMatrixAt(n,_m);
      _c.setRGB(q.col[0],q.col[1],q.col[2],THREE.SRGBColorSpace);im.setColorAt(n,_c);
      const tr=q.ox>.4?rr*(.38+.25*q.ox):0,ca=Math.cos(q.ang),sa=Math.sin(q.ang),o=len*.5-rr*.6;_p.set(q.X+ca*o,q.Y+sa*o,h-.00006-rr*.75);_s.set(tr,tr,tr*.6);_m.compose(_p,_q.identity(),_s);tm.setMatrixAt(n,_m);
      _c.setRGB(lerp(.42,.16,q.ox),lerp(.3,.11,q.ox),lerp(.2,.08,q.ox),THREE.SRGBColorSpace);tm.setColorAt(n,_c);n++;}
    im.count=n;tm.count=n;im.instanceMatrix.needsUpdate=true;tm.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(tm.instanceColor)tm.instanceColor.needsUpdate=true;}
  T.clear();
  return T;
}
