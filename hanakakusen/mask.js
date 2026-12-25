/* 鼻の角栓除去：仕上げのシートマスク（2026-12-05、枝 hanakakusen-skincare。ご意見箱の「保湿パック・シートマスクでケアしたい」「ゆっくり仕上げたい」から）
   化粧水をたっぷりふくんだ、ぬれた白いシート。鼻すじから小鼻・ほおの内がわまでをおおう形（上が細く、下が広い。鼻の穴の所は切りぬき）。
   置き方（シートの中の座標）：原点＝まんなか、X＝横、Y＝たて、+Z＝肌の外向き。
   - drape(hAt)：肌にそわせる（hAt(X,Y)＝その場所の肌の高さ、なければ null）
   - bubbles：貼ったときに入る空気（{X,Y,r,h}）。指でなぞると、h が小さくなって消える（main.js）
   - shape(k,f,sg,al,R)：k＝0 肌についた〜1 上から下りてくるとちゅう。f・sg・al・R＝はがしているとちゅう（毛穴パックと同じ、X にそってめくれる）
   - setSoak(s)：0＝貼ったばかり（白っぽい）〜1＝しみこんだ（すきとおって、つやが出る）
   文字は出さない。実在の商品の名前・形・絵は写していない */
export function createMask(THREE,o={}){
  const W=o.W||.058,H=o.H||.046,NX=o.NX||52,NY=o.NY||44,NV=NX*NY,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const WT=o.WT||.021,NW=o.NW||.0082,NH=o.NH||.0062;   /* 上のはしの幅、鼻の穴の切りぬきの半分の幅・高さ */
  /* 形：上（鼻すじ）は細く、下（小鼻・ほお）は広い。上下のはしは丸く。下のまんなかは鼻の穴の所を切りぬく */
  const hw=u=>lerp(W/2,WT/2,ss(-.35,1,u));
  /* 顔ぜんぶのシート（2026-12-15、作者の希望「鼻しかパックできないので、顔全体に」）：o.sd があれば、形はその距離の地図で決める（main.js の faceSheet が、顔の網から作る。
     sd＝シートの中の座標の格子（sw×sh、W×H をおおう、ます目のまんなか）に、ふちまでの距離（m、中が＋）。目・口・鼻の穴は切りぬき */
  const SD=o.sd||null;
  function sdAt(X,Y){const sw=SD.w,sh=SD.h,fx=clamp((X/W+.5)*sw-.5,0,sw-1.001),fy=clamp((.5-Y/H)*sh-.5,0,sh-1.001),ix=fx|0,iy=fy|0,ux=fx-ix,uy=fy-iy,a=iy*sw+ix,d=SD.d;
    return lerp(lerp(d[a],d[a+1],ux),lerp(d[a+sw],d[a+sw+1],ux),uy);}
  function inside(X,Y,m=0){if(SD){if(Math.abs(X)>=W/2||Math.abs(Y)>=H/2)return false;return sdAt(X,Y)>m;}const u=Y/(H/2);if(Math.abs(u)>=1-m/(H/2))return false;const e=Math.abs(u)>.72?Math.sqrt(Math.max(0,1-((Math.abs(u)-.72)/.28)**2)):1;if(Math.abs(X)>=hw(u)*e-m)return false;
    const nx=X/(NW+m),ny=(Y+H/2)/(NH+m);if(nx*nx+ny*ny<1)return false;return true;}
  const geo=new THREE.PlaneGeometry(W,H,NX-1,NY-1),pa=geo.attributes.position,X0=new Float32Array(NV),Y0=new Float32Array(NV);for(let i=0;i<NV;i++){X0[i]=pa.getX(i);Y0[i]=pa.getY(i);}
  const col=new Float32Array(NV*4);geo.setAttribute('color',new THREE.BufferAttribute(col,4));
  const hD=new Float32Array(NV),P=new Float32Array(NV*3);
  /* 絵：ぬれた不織布（細い繊維の重なり）と、うすい押し目の格子。ふちは切りぬき（外は透明） */
  const CW=SD?768:512,CH=Math.round(CW*H/W),cv=document.createElement('canvas'),bump=document.createElement('canvas');for(const c of [cv,bump]){c.width=CW;c.height=CH;}
  const toPx=(X,Y)=>[(X/W+.5)*CW,(.5-Y/H)*CH];
  {const g=cv.getContext('2d'),b=bump.getContext('2d');let s=41;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    g.fillStyle='#f4f3ef';g.fillRect(0,0,CW,CH);b.fillStyle='#808080';b.fillRect(0,0,CW,CH);
    for(let i=0,nf=SD?7000:2600;i<nf;i++){const x=rnd()*CW,y=rnd()*CH,a=rnd()*Math.PI,l=4+rnd()*14,c=rnd();g.strokeStyle=c<.6?`rgba(255,255,255,${.25+rnd()*.35})`:`rgba(206,206,200,${.1+rnd()*.16})`;g.lineWidth=.5+rnd()*.6;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
      b.strokeStyle=`rgba(${c<.6?190:70},${c<.6?190:70},${c<.6?190:70},.2)`;b.lineWidth=1;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);b.stroke();}
    const Q=CW/40;b.strokeStyle='rgba(60,60,60,.18)';b.lineWidth=1;for(let x=0;x<CW;x+=Q){b.beginPath();b.moveTo(x,0);b.lineTo(x,CH);b.stroke();}for(let y=0;y<CH;y+=Q){b.beginPath();b.moveTo(0,y);b.lineTo(CW,y);b.stroke();}
    /* 形に切りぬく */
    const img=g.getImageData(0,0,CW,CH),d=img.data;for(let j=0;j<CH;j++)for(let i=0;i<CW;i++){const X=((i+.5)/CW-.5)*W,Y=(.5-(j+.5)/CH)*H;let a=0;if(SD){const v=Math.abs(X)<W/2&&Math.abs(Y)<H/2?sdAt(X,Y):-1;a=ss(-.0002,.0006,v);}else if(inside(X,Y))a=inside(X,Y,.0006)?1:.75;d[(j*CW+i)*4+3]=a*255;}g.putImageData(img,0,0);}
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const mat=new THREE.MeshStandardMaterial({map:tex,bumpMap:new THREE.CanvasTexture(bump),bumpScale:.6,vertexColors:true,transparent:true,roughness:.5,metalness:0,envMapIntensity:1.25,side:THREE.DoubleSide,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:SD?-8:-2,polygonOffsetUnits:-10});   /* 顔ぜんぶのシートは、ほおの横の急な所で肌にうもれないように、かたむきに合わせて強く手前へ */
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;
  const g=new THREE.Group();g.add(mesh);g.visible=false;
  let soak=0;const bubbles=[];
  function drape(hAt,gap=.0003){const ok=new Uint8Array(NV);let hmax=-1e9;
    for(let i=0;i<NV;i++){const h=hAt(X0[i],Y0[i]);if(h!==null){hD[i]=h;ok[i]=1;if(h>hmax)hmax=h;}}if(hmax<-1e8)hmax=0;
    for(let pass=0;pass<90;pass++){let left=0;for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*NX+x;if(ok[i])continue;let s=0,n=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=NX||yy>=NY)continue;const j=yy*NX+xx;if(ok[j]===1){s+=hD[j];n++;}}if(n){hD[i]=s/n-.0003;ok[i]=2;}else left++;}
      for(let i=0;i<NV;i++)if(ok[i]===2)ok[i]=1;if(!left)break;}
    for(let i=0;i<NV;i++){if(!ok[i])hD[i]=hmax;hD[i]+=gap;}
    /* みぞ（小鼻のつけ根）の底までは入らない：となりより大きく落ちこむ所は、少し橋わたし */
    const t=hD.slice();for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){let m=-1e9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=x+i,yy=y+j;if(xx>=0&&yy>=0&&xx<NX&&yy<NY)m=Math.max(m,t[yy*NX+xx]);}const k=y*NX+x;hD[k]=Math.max(t[k],m-.0009);}
    M.hmax=hmax+gap;return M;}
  function hRow(X,row){const fx=clamp((X/W+.5)*(NX-1),0,NX-1.001),ix=fx|0,u=fx-ix,a=row*NX+ix;return lerp(hD[a],hD[a+1],u);}
  function bubAt(X,Y){let z=0,w=0;for(const b of bubbles){if(b.h<=1e-6)continue;const d2=((X-b.X)**2+(Y-b.Y)**2)/(b.r*b.r);if(d2>4)continue;const e=Math.exp(-d2);z+=b.h*e;w=Math.max(w,b.h/.0024*e);}return [z,Math.min(1,w)];}
  /* 空気の所は、白く・すきとおらない（肌からはなれている） */
  function colors(){const al=lerp(.64,.46,soak),br=lerp(.88,.84,soak);for(let i=0;i<NV;i++){const [,w0]=bubAt(X0[i],Y0[i]),w=Math.min(1,w0*1.6),q=i*4,c=lerp(br,1.06,w)-.16*Math.max(0,4*w*(1-w)-.6);col[q]=c;col[q+1]=c;col[q+2]=lerp(c,1,.03);col[q+3]=lerp(al,1,w);}geo.attributes.color.needsUpdate=true;}
  /* はがすはし（画面の右）と反対のはし：シートの中の座標。顔ぜんぶのシートは、ほおの高さでいちばん外の所 */
  let X0e=-W/2,X1e=W/2,Ye=-H*.22;
  /* 顔ぜんぶ：シートのいちばん右・左（はしをめくる所が、どの段でもシートの外から始まるように。2026-12-15） */
  if(SD){let r=-1,l=1;for(let Y=-H/2+.002;Y<H/2;Y+=.001){for(let X=W/2-.0005;X>0;X-=.0005)if(inside(X,Y,.003)){if(X>r){r=X;Ye=Y;}break;}for(let X=-W/2+.0005;X<0;X+=.0005)if(inside(X,Y,.003)){if(X<l)l=X;break;}}X0e=l-.001;X1e=r+.001;}
  const M={g,mesh,W,H,inside,drape,bubbles,hmax:0,face:!!SD,X0:X0e,X1:X1e,YE:Ye,PW:SD?X1e-X0e:W*.9,
    /* 空気をランダムに入れる（貼るたびに場所が変わる） */
    seedBubbles(n,rnd){bubbles.length=0;let tries=0;const gap=SD?.022:.012,mg=SD?.008:.006;while(bubbles.length<n&&tries<400){tries++;const X=(rnd()-.5)*W*.85,Y=(rnd()-.5)*H*.8;if(!inside(X,Y,mg))continue;if(bubbles.some(b=>Math.hypot(b.X-X,b.Y-Y)<gap))continue;const k=SD?1.35:1;bubbles.push({X,Y,r:(.0042+rnd()*.0022)*k,h:.0018+rnd()*.0010,h0:0});}for(const b of bubbles)b.h0=b.h;return M;},
    setSoak(s){soak=clamp(s,0,1);mat.roughness=lerp(.5,.24,soak);mat.envMapIntensity=lerp(1.2,1.55,soak);return M;},
    shape(k=0,f=null,sg=1,al=0,R=.003){const pk=f!==null;
      for(let y=0;y<NY;y++){const hf=pk?hRow(f,y):0;for(let x=0;x<NX;x++){const i=y*NX+x,X=X0[i];const [bz]=bubAt(X,Y0[i]);let px=X,pz=lerp(hD[i]+bz,M.hmax,k*k)+.01*k*k;
        if(pk){const a=sg>0?f-X:X-f;if(a>0){const ar=R*al;let dx,dz;if(a<ar){const ph=a/R;dx=R*Math.sin(ph);dz=R*(1-Math.cos(ph));}else{dx=R*Math.sin(al)+(a-ar)*Math.cos(al);dz=R*(1-Math.cos(al))+(a-ar)*Math.sin(al);}
          const bl=ss(0,.004,a);px=lerp(X,f-sg*dx,bl);pz=lerp(hD[i]+bz,hf+dz,bl)+dz*(1-bl);}}
        P[i*3]=px;P[i*3+1]=Y0[i];P[i*3+2]=pz;pa.setXYZ(i,px,Y0[i],pz);}}
      pa.needsUpdate=true;geo.computeVertexNormals();colors();return M;},
    setOpacity(v){mat.opacity=clamp(v,0,1);return M;},
    recolor(){colors();return M;},
    /* いまの形の上の点（シートの中の座標） */
    sample(X,Y,out){const fx=clamp((X/W+.5)*(NX-1),0,NX-1.001),fy=clamp((.5-Y/H)*(NY-1),0,NY-1.001),ix=fx|0,iy=fy|0,ux=fx-ix,uy=fy-iy,a=iy*NX+ix,w=[(1-ux)*(1-uy),ux*(1-uy),(1-ux)*uy,ux*uy],id=[a,a+1,a+NX,a+NX+1];let px=0,py=0,pz=0;
      for(let k=0;k<4;k++){const j=id[k]*3;px+=P[j]*w[k];py+=P[j+1]*w[k];pz+=P[j+2]*w[k];}return out.set(px,py,pz);},
    /* 空気がどれだけ残っているか（0〜1）・その場所の空気の強さ */
    air(){let s=0,s0=0;for(const b of bubbles){s+=b.h;s0+=b.h0;}return s0?s/s0:0;},
    airAt(X,Y){return bubAt(X,Y)[1];}};
  for(let i=0;i<NV;i++)hD[i]=0;M.setSoak(0);M.shape(0);
  return M;
}
