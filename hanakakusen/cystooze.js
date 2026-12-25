/* 鼻の角栓除去：粉瘤の中身（白〜黄色のどろっとしたもの）。粉瘤摘出（枝 funryu-prototype）の ooze.js の写し（2026-12-20）
   穴から押し出される、太いひも。小さな粒をつないだ鎖として動かす（粉瘤の座標：x・y＝肌の面、z＝肌の外向きの高さ）。
   - いちばん新しい粒は、穴の中から穴の向きへ押し出されている最中（動かせない粒）。1粒ぶん出たら、次の粒が生まれる。うしろから押されるので、先に出た分は肌の上でたわんで、とぐろを巻く
   - 肌のない所（あごの下の空中・輪郭の外）には出ない（cyst.edge。出ると、首や服についたように浮いて、ティッシュが届かなかった。2026-12-20 夜）
   - 肌（cyst.surf＝いまの肌。ふくらみ・指のへこみ・道具の沈みこみ）より下には行かない。ねばるので、肌の上ではほとんどすべらない。自分どうしも重ならない
   - ぬぐう（take）と、その下の粒がなくなり、ひもは切れる
   絵は、粒をつないだ管を毎コマ作る（粒ごとに太さ・色・でこぼこ）。動いていないあいだは、作り直さない
   使うのは cyst の C・N・Tx・Ty・RH・surf だけ。粉瘤が出ているあいだ（cystLoad）だけ読む */
export function createOoze(THREE,{cyst}){
  const _eo=[0,0],MAX=640,SP=.0011,RN=12,RH=cyst.RH,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const px=new Float32Array(MAX),py=new Float32Array(MAX),pz=new Float32Array(MAX),qx=new Float32Array(MAX),qy=new Float32Array(MAX),qz=new Float32Array(MAX),vx=new Float32Array(MAX),vy=new Float32Array(MAX),vz=new Float32Array(MAX),rad=new Float32Array(MAX),col=new Float32Array(MAX*3),sd=new Float32Array(MAX);
  const alive=new Uint8Array(MAX),link=new Uint8Array(MAX),inw=new Uint8Array(MAX),still=new Uint8Array(MAX),cont=new Uint8Array(MAX);   /* link[i]＝1つ前の粒（i-1）とつながっている。inw＝まだ穴の中 */
  let n=0,hs=0,moving=false,seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const S={out:0,alive:0,GR:[0,0,-1]};   /* out＝出た長さ（m）。GR＝重力の向き（粉瘤の座標） */
  function compact(){let j=0;for(let i=0;i<n;i++){if(!alive[i])continue;const lk=link[i]&&i>0&&alive[i-1]?1:0;if(j!==i){px[j]=px[i];py[j]=py[i];pz[j]=pz[i];vx[j]=vx[i];vy[j]=vy[i];vz[j]=vz[i];rad[j]=rad[i];sd[j]=sd[i];col[j*3]=col[i*3];col[j*3+1]=col[i*3+1];col[j*3+2]=col[i*3+2];inw[j]=inw[i];still[j]=still[i];cont[j]=cont[i];}
      alive[j]=1;link[j]=lk;j++;}
    for(let i=j;i<n;i++)alive[i]=0;n=j;}
  function add(x,y,z,r,c,lk){if(n>=MAX-1){compact();if(n>=MAX-1){for(let i=0;i<40;i++)alive[i]=0;compact();}}const i=n++;px[i]=x;py[i]=y;pz[i]=z;vx[i]=vy[i]=vz[i]=0;rad[i]=r;sd[i]=rnd();col[i*3]=Math.pow(c[0],2.2);col[i*3+1]=Math.pow(c[1],2.2);col[i*3+2]=Math.pow(c[2],2.2);alive[i]=1;link[i]=lk?1:0;inw[i]=1;still[i]=0;cont[i]=0;return i;}
  /* 押し出す：v＝出る速さ（m/秒）、d＝向き（粉瘤の座標の単位ベクトル）、r＝太さ（半径）、c＝色。
     穴の中の粒（inw）は、ひとかたまりの柱として、穴の向きへ押し上げられる（自分では動かない）。ふちまで上がった粒から、外の粒になる。柱が1粒ぶん進むと、底に次の粒が生まれる */
  function emit(dt,v,d,r,c){const top=cyst.surf(0,0),oz=top-.002;
    if(v>1e-6){let adv=v*dt;S.out+=adv;moving=true;let low=-1;for(let i=n-1;i>=0;i--)if(alive[i]&&inw[i]){low=i;break;}
      if(low<0){add(0,0,oz,r,c,0);hs=0;}
      while(adv>0){const st=Math.min(adv,SP-hs);for(let i=0;i<n;i++)if(alive[i]&&inw[i]){px[i]+=d[0]*st;py[i]+=d[1]*st;pz[i]+=d[2]*st;}hs+=st;adv-=st;
        if(hs>=SP-1e-9){const lk=n>0&&alive[n-1]&&inw[n-1];add(0,0,oz,r,c,lk);hs=0;}}}
    /* ふちまで来た粒は、外へ（ふくらみがしぼんで、ふちが下がったときも） */
    for(let i=0;i<n;i++){if(!alive[i]||!inw[i])continue;const lim=Math.max(0,RH-rad[i]*.95),r2=px[i]*px[i]+py[i]*py[i];if(r2>lim*lim){const k=lim/Math.sqrt(r2);px[i]*=k;py[i]*=k;}
      if(pz[i]>top-rad[i]*.15){inw[i]=0;still[i]=0;if(d){vx[i]=d[0]*v;vy[i]=d[1]*v;vz[i]=d[2]*v;}moving=true;}}}
  function step(dt){if(!n||!moving)return false;const h=dt/2,G=S.GR;let any=false;
    for(let sub=0;sub<2;sub++){
      for(let i=0;i<n;i++){if(!alive[i]||inw[i])continue;qx[i]=px[i];qy[i]=py[i];qz[i]=pz[i];
        if(still[i]>20){vx[i]=vy[i]=vz[i]=0;continue;}
        const k=Math.exp(-h*7);vx[i]=(vx[i]+G[0]*1.7*h)*k;vy[i]=(vy[i]+G[1]*1.7*h)*k;vz[i]=(vz[i]+G[2]*1.7*h)*k;px[i]+=vx[i]*h;py[i]+=vy[i]*h;pz[i]+=vz[i]*h;}
      for(let it=0;it<5;it++){
        /* つながり：のびには強く、ちぢみにはやわらかく（つぶれて太る感じ）。のびすぎたら切れる */
        for(let i=1;i<n;i++){if(!alive[i]||!link[i]||!alive[i-1])continue;const j=i-1,wi=inw[i]?0:(cont[i]?.14:1),wj=inw[j]?0:(cont[j]?.14:1),ws=wi+wj;if(!ws)continue;let dx=px[i]-px[j],dy=py[i]-py[j],dz=pz[i]-pz[j];const d=Math.hypot(dx,dy,dz)||1e-9;
          if(d>SP*2.4&&!inw[i]&&!inw[j]){link[i]=0;continue;}if(still[i]>20&&still[j]>20&&Math.abs(d-SP)<SP*.12)continue;const e=(d-SP)/d*(d>SP?.5:(inw[i]||inw[j]?.5:.32))*2/ws;
          px[i]-=dx*e*wi;py[i]-=dy*e*wi;pz[i]-=dz*e*wi;px[j]+=dx*e*wj;py[j]+=dy*e*wj;pz[j]+=dz*e*wj;if(Math.abs(d-SP)>SP*.2){still[i]=0;still[j]=0;}}
        /* 曲がりにくさ（ねばり）：まんなかの粒を、両どなりの中点へ少し寄せる。穴から出たばかりの所は、こしがある */
        if(it<2)for(let i=1;i<n-1;i++){if(!alive[i]||inw[i]||!link[i]||!link[i+1]||!alive[i+1]||!alive[i-1]||still[i]>20)continue;const mx=(px[i-1]+px[i+1])/2,my=(py[i-1]+py[i+1])/2,mz=(pz[i-1]+pz[i+1])/2,kb=inw[i+1]?.45:(cont[i]?.08:.24);px[i]+=(mx-px[i])*kb;py[i]+=(my-py[i])*kb;pz[i]+=(mz-pz[i])*kb;}
        /* 自分どうし */
        if(it===0||it===3)for(let i=0;i<n;i++){if(!alive[i]||inw[i])continue;const si=still[i]>20;for(let j=i+4;j<n;j++){if(!alive[j]||inw[j]||(si&&still[j]>20))continue;const dx=px[j]-px[i];if(dx>.004||dx<-.004)continue;const dy=py[j]-py[i];if(dy>.004||dy<-.004)continue;const dz=pz[j]-pz[i],m=(rad[i]+rad[j])*.82,d2=dx*dx+dy*dy+dz*dz;
            if(d2<m*m&&d2>1e-14){const d=Math.sqrt(d2),e=(m-d)/d*.5;px[i]-=dx*e;py[i]-=dy*e;pz[i]-=dz*e;px[j]+=dx*e;py[j]+=dy*e;pz[j]+=dz*e;if(m-d>rad[i]*.2){still[i]=0;still[j]=0;}}}}
        /* 肌 */
        for(let i=0;i<n;i++){if(!alive[i]||inw[i]||still[i]>20)continue;if(cyst.edge&&cyst.edge(px[i],py[i],_eo)){px[i]+=_eo[0];py[i]+=_eo[1];}const zs=cyst.surf(px[i],py[i])+rad[i]*.78;if(pz[i]<zs){pz[i]=zs;sd[i]=-Math.abs(sd[i]);cont[i]=1;}else if(pz[i]>zs+.00015)cont[i]=0;}}
      for(let i=0;i<n;i++){if(!alive[i]||inw[i])continue;if(still[i]>20){px[i]=qx[i];py[i]=qy[i];pz[i]=Math.max(qz[i],cyst.surf(px[i],py[i])+rad[i]*.78);continue;}
        let ax=(px[i]-qx[i])/h,ay=(py[i]-qy[i])/h,az=(pz[i]-qz[i])/h;if(sd[i]<0){sd[i]=-sd[i];ax*=.06;ay*=.06;if(az<0)az=0;if(ax*ax+ay*ay<4e-6){ax=0;ay=0;}}   /* 肌にふれた粒は、ねばって止まる */
        const sp=Math.hypot(ax,ay,az);if(sp>.07){const k=.07/sp;ax*=k;ay*=k;az*=k;px[i]=qx[i]+ax*h;py[i]=qy[i]+ay*h;pz[i]=qz[i]+az*h;}vx[i]=ax;vy[i]=ay;vz[i]=az;
        if(px[i]>.027||px[i]<-.027||py[i]>.027||py[i]<-.027){alive[i]=0;link[i]=0;if(i+1<n)link[i+1]=0;continue;}   /* 肌の地図の外へ出た粒は、なくす */
        if(sp<.0012)still[i]=Math.min(60,still[i]+1);else{still[i]=0;any=true;}}}
    if(!any)moving=false;return true;}
  /* ガーゼでぬぐう：場所 (x,y) のまわり R の粒をとる。fn(ガーゼの中の場所 dx,dy, 太さ, 色)。test(dx,dy) を渡すと、丸の中でもそれが真の粒だけ（ティッシュのだ円） */
  function take(x,y,R,fn,test){let c=0;for(let i=0;i<n;i++){if(!alive[i]||inw[i])continue;const dx=px[i]-x,dy=py[i]-y;if(dx*dx+dy*dy<R*R&&(!test||test(dx,dy))){alive[i]=0;link[i]=0;if(i+1<n)link[i+1]=0;c++;if(fn)fn(dx,dy,rad[i],[Math.pow(col[i*3],.4545),Math.pow(col[i*3+1],.4545),Math.pow(col[i*3+2],.4545)]);}}
    if(c){for(let i=0;i<n;i++)still[i]=0;moving=true;}return c;}
  /* 道具（指）が、粒を横へ押しのける */
  function push(x,y,R){let c=0;for(let i=0;i<n;i++){if(!alive[i]||inw[i])continue;const dx=px[i]-x,dy=py[i]-y,d2=dx*dx+dy*dy;if(d2<R*R&&d2>1e-12){const d=Math.sqrt(d2),k=(R-d)/d*.5;px[i]+=dx*k;py[i]+=dy*k;still[i]=0;c++;}}if(c)moving=true;return c;}
  /* 穴の中に残った柱をなくす（中身が出きったとき） */
  function clearWell(){let c=0;for(let i=0;i<n;i++)if(alive[i]&&inw[i]){alive[i]=0;link[i]=0;if(i+1<n)link[i+1]=0;c++;}if(c)moving=true;return c;}
  function reset(){n=0;hs=0;alive.fill(0);S.out=0;moving=false;geo.setDrawRange(0,0);mesh.visible=false;}

  /* --- 絵 ---
     粒をつないだ管。粒と粒のあいだに、なめらかな曲線（Catmull-Rom）の点を1つ足して、かどが立たないようにする */
  const SUB=2,NC=MAX*SUB+8,NVT=NC*RN+MAX*2,pos=new Float32Array(NVT*3),nor=new Float32Array(NVT*3),cl=new Float32Array(NVT*3),idx=new Uint16Array(NC*RN*6+MAX*RN*6);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(cl,3));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.setDrawRange(0,0);
  const mat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.46,metalness:0,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:1,emissive:0x241c10,emissiveIntensity:1});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=2.5;mesh.visible=false;mesh.castShadow=false;
  const ccx=new Float32Array(NC),ccy=new Float32Array(NC),ccz=new Float32Array(NC),ccr=new Float32Array(NC),ccs=new Float32Array(NC),cci=new Int32Array(NC);
  function draw(){let v=0,ii=0;const Tx=cyst.Tx,Ty=cyst.Ty,N=cyst.N,C=cyst.C;S.alive=0;let i=0;
    while(i<n){if(!alive[i]){i++;continue;}let b=i;while(b+1<n&&alive[b+1]&&link[b+1])b++;S.alive+=b-i+1;
      /* 1本のひも（粒 i〜b）の、輪のまんなかの並び */
      let m=0;for(let k=i;k<=b;k++){ccx[m]=px[k];ccy[m]=py[k];ccz[m]=pz[k];ccr[m]=rad[k];ccs[m]=Math.abs(sd[k]);cci[m]=k;m++;
        if(k<b){const p0=k>i?k-1:k,p3=k+2<=b?k+2:k+1;ccx[m]=(-px[p0]+9*px[k]+9*px[k+1]-px[p3])/16;ccy[m]=(-py[p0]+9*py[k]+9*py[k+1]-py[p3])/16;ccz[m]=(-pz[p0]+9*pz[k]+9*pz[k+1]-pz[p3])/16;ccr[m]=(rad[k]+rad[k+1])*.5;ccs[m]=(Math.abs(sd[k])+Math.abs(sd[k+1]))*.5;cci[m]=k;m++;}}
      let r0=-1;
      for(let q=0;q<m;q++){const qa=Math.max(0,q-1),qb=Math.min(m-1,q+1);let tx=ccx[qb]-ccx[qa],ty=ccy[qb]-ccy[qa],tz=ccz[qb]-ccz[qa];if(m===1){tx=0;ty=0;tz=1;}const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
        let ux=ty,uy=-tx,ul=Math.hypot(ux,uy);if(ul<.05){ux=1;uy=0;ul=1;}ux/=ul;uy/=ul;const uz=0,bx=ty*uz-tz*uy,by=tz*ux-tx*uz,bz=tx*uy-ty*ux;
        const end=q===0||q===m-1,a0=ccs[q],r=ccr[q]*(end?.74:1)*(.8+.42*a0+.1*Math.sin(q*2.3+a0*9)),ci=cci[q]*3,rb=v;
        for(let k=0;k<RN;k++){const a=k/RN*Math.PI*2,c=Math.cos(a),s=Math.sin(a),lump=1+.12*Math.sin(a*2+a0*40)+.08*Math.sin(a*3+a0*91+q*.37)+.05*Math.sin(a*5+a0*57),lx=ux*c+bx*s,ly=uy*c+by*s,lz=uz*c+bz*s,X=ccx[q]+lx*r*lump,Y=ccy[q]+ly*r*lump,Z=ccz[q]+lz*r*lump;
          pos[v*3]=C.x+Tx.x*X+Ty.x*Y+N.x*Z;pos[v*3+1]=C.y+Tx.y*X+Ty.y*Y+N.y*Z;pos[v*3+2]=C.z+Tx.z*X+Ty.z*Y+N.z*Z;nor[v*3]=Tx.x*lx+Ty.x*ly+N.x*lz;nor[v*3+1]=Tx.y*lx+Ty.y*ly+N.y*lz;nor[v*3+2]=Tx.z*lx+Ty.z*ly+N.z*lz;
          const sh=.92+.1*Math.sin(a0*30+k*2.1);cl[v*3]=col[ci]*sh;cl[v*3+1]=col[ci+1]*sh;cl[v*3+2]=col[ci+2]*sh;v++;}
        if(r0>=0){const a=r0,bq=rb;for(let k=0;k<RN;k++){const k2=(k+1)%RN;idx[ii++]=a+k;idx[ii++]=a+k2;idx[ii++]=bq+k;idx[ii++]=a+k2;idx[ii++]=bq+k2;idx[ii++]=bq+k;}}
        r0=rb;
        /* はしのふた（丸い先） */
        if(end)for(const sg of (m===1?[-1,1]:[q===0?-1:1])){const e=ccr[q]*.6*sg,X=ccx[q]+tx*e,Y=ccy[q]+ty*e,Z=ccz[q]+tz*e;pos[v*3]=C.x+Tx.x*X+Ty.x*Y+N.x*Z;pos[v*3+1]=C.y+Tx.y*X+Ty.y*Y+N.y*Z;pos[v*3+2]=C.z+Tx.z*X+Ty.z*Y+N.z*Z;
          nor[v*3]=(Tx.x*tx+Ty.x*ty+N.x*tz)*sg;nor[v*3+1]=(Tx.y*tx+Ty.y*ty+N.y*tz)*sg;nor[v*3+2]=(Tx.z*tx+Ty.z*ty+N.z*tz)*sg;cl[v*3]=col[ci];cl[v*3+1]=col[ci+1];cl[v*3+2]=col[ci+2];
          for(let k=0;k<RN;k++){const k2=(k+1)%RN;if(sg>0){idx[ii++]=rb+k;idx[ii++]=rb+k2;idx[ii++]=v;}else{idx[ii++]=rb+k;idx[ii++]=v;idx[ii++]=rb+k2;}}v++;}}
      i=b+1;}
    geo.attributes.position.needsUpdate=true;geo.attributes.normal.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.index.needsUpdate=true;geo.setDrawRange(0,ii);mesh.visible=ii>0;}
  /* 色をつけなおす（2026-12-20、中身の色のつまみ）。fn(粒の番号) → [r,g,b]（sRGB） */
  function recolor(fn){for(let i=0;i<n;i++){if(!alive[i])continue;const c=fn(i);col[i*3]=Math.pow(c[0],2.2);col[i*3+1]=Math.pow(c[1],2.2);col[i*3+2]=Math.pow(c[2],2.2);}}
  return {mesh,S,emit,step,take,push,reset,draw,clearWell,recolor,get n(){return n;},get moving(){return moving;},wake(){moving=true;for(let i=0;i<n;i++)still[i]=0;},
    /* 粒の場所（確かめ用） */
    /* 肌の上にのっている粒の数（ガイドの「拭きとる」が終わったかどうか） */
    onSkin(){let c=0;for(let i=0;i<n;i++)if(alive[i]&&!inw[i])c++;return c;},
    pts(){const o=[];for(let i=0;i<n;i++)if(alive[i])o.push([px[i],py[i],pz[i]]);return o;}};
}
