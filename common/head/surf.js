/* 共通の頭：毛（眉・まつげ）と道具を、新しい頭の網に結ぶ（顔ぜんぶのメイク 計画の3、2026-11-26）
   眉・まつげ・眉の道具は、今の顔（eye/face.js）の「正面から見た場所 (x, y)」で置かれていて、高さは今の顔の式 P(x,y)・N(x,y) で決まる。
   新しい頭は、目のまわりでは今の顔とほぼ同じだが、少しずれるし、つまみで形を動かすと大きく離れる（毛が浮く・めりこむ）。
   そこで：
   - その人のもとの形（つまみ 0）を正面から見て、(x, y) のいちばん手前にある点（三角形と、その中の位置）を 0.5mm おきの格子に覚える（はじめに1回）
   - いまの形（つまみで動かしたあと）で、同じ三角形の同じ位置の点と面の向きを、格子ごとに作り直す（update。数ミリ秒）
   - P(x,y)・N(x,y) は、格子のあいだを なめらかにつないで返す。格子の外・頭のない所は null（呼ぶ側が今の顔の式にもどす）
   つまり、毛の根元は「その人の肌の、その場所の点」についていく。目を開ける動き（aOpen）は、肌の点と同じ式（openMap）を毛にも使う
   toXY(p)：いまの形の上の点 → 正面から見た場所 (x, y)（道具が、指でさわった所を今の顔の場所に直すのに使う） */
export function createSurf(T,base,baseN,{x0=-.092,x1=.092,y0=-.135,y1=.08,step=.0005}={}){
  const nx=Math.round((x1-x0)/step)+1,ny=Math.round((y1-y0)/step)+1,n=nx*ny,I=T.index;
  const tri=new Int32Array(n).fill(-1),bu=new Float32Array(n),bv=new Float32Array(n),bz=new Float32Array(n).fill(-1e9);
  /* 正面から見て、格子の点の真上の三角形をさがす（手前のものを残す）。うしろ向きの面（耳のうら・あごの下）は見ない。
     rebuild（2026-11-27、計画の6）：目頭・目尻の先・目の玉の前後で、もとの形そのものが変わったときに、格子を作り直す（毛を結んだ face はそのまま使える） */
  function grid(base,baseN){tri.fill(-1);bz.fill(-1e9);
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];
    const az=base[a*3+2],bzz=base[b*3+2],cz=base[c*3+2];if(az<-.01&&bzz<-.01&&cz<-.01)continue;
    if(baseN[a*3+2]+baseN[b*3+2]+baseN[c*3+2]<.15)continue;
    const ax=base[a*3],ay=base[a*3+1],bx=base[b*3],by=base[b*3+1],cx=base[c*3],cy=base[c*3+1];
    const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-14)continue;
    const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-x0)/step-1e-6)),i1=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/step+1e-6));if(i0>i1)continue;
    const j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-y0)/step-1e-6)),j1=Math.min(ny-1,Math.floor((Math.max(ay,by,cy)-y0)/step+1e-6));if(j0>j1)continue;
    for(let j=j0;j<=j1;j++){const y=y0+j*step;for(let i=i0;i<=i1;i++){const x=x0+i*step;
      const wa=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,wb=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,wc=1-wa-wb;if(wa<-1e-6||wb<-1e-6||wc<-1e-6)continue;
      const z=wa*az+wb*bzz+wc*cz,k=j*nx+i;if(z>bz[k]){bz[k]=z;tri[k]=t;bu[k]=wb;bv[k]=wc;}}}}}
  grid(base,baseN);
  const G=new Float32Array(n*6);
  /* いまの形で作り直す（つまみを動かしたあと）。pos・nrm は点ごとの場所と向き（網の並び） */
  function update(pos,nrm){for(let k=0;k<n;k++){const t=tri[k];if(t<0)continue;const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,u=bu[k],v=bv[k],w=1-u-v,o=k*6;
      G[o]=pos[a]*w+pos[b]*u+pos[c]*v;G[o+1]=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v;G[o+2]=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v;
      let gx=nrm[a]*w+nrm[b]*u+nrm[c]*v,gy=nrm[a+1]*w+nrm[b+1]*u+nrm[c+1]*v,gz=nrm[a+2]*w+nrm[b+2]*u+nrm[c+2]*v;const l=Math.hypot(gx,gy,gz)||1;G[o+3]=gx/l;G[o+4]=gy/l;G[o+5]=gz/l;}}
  update(base,baseN);
  /* 格子のあいだ：4つの点を なめらかにまぜる。どれか1つでも頭がなければ null */
  function at(x,y,off,out){const fx=(x-x0)/step,fy=(y-y0)/step,i=Math.floor(fx),j=Math.floor(fy);if(i<0||j<0||i>=nx-1||j>=ny-1)return null;
    const k=j*nx+i;if(tri[k]<0||tri[k+1]<0||tri[k+nx]<0||tri[k+nx+1]<0)return null;const u=fx-i,v=fy-j,a=k*6+off,b=a+6,c=a+nx*6,d=c+6;
    return out.set((G[a]*(1-u)+G[b]*u)*(1-v)+(G[c]*(1-u)+G[d]*u)*v,(G[a+1]*(1-u)+G[b+1]*u)*(1-v)+(G[c+1]*(1-u)+G[d+1]*u)*v,(G[a+2]*(1-u)+G[b+2]*u)*(1-v)+(G[c+2]*(1-u)+G[d+2]*u)*v);}
  const P=(x,y,out)=>at(x,y,0,out),N=(x,y,out)=>{const r=at(x,y,3,out);return r?r.normalize():null;};
  /* いまの形の上の点 → 正面から見た場所。もとの形とのずれは小さいので、ずれの分を引くのを数回くり返す */
  const _q={x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;return this;}};
  function toXY(p){let x=p.x,y=p.y;for(let it=0;it<5;it++){if(!at(x,y,0,_q))break;const ex=_q.x-p.x,ey=_q.y-p.y;x-=ex;y-=ey;if(ex*ex+ey*ey<1e-12)break;}return {x,y};}
  function rebuild(b,bn){grid(b,bn);update(b,bn);}
  return {P,N,toXY,update,rebuild,has:(x,y)=>!!at(x,y,0,_q)};
}
/* 今の顔（face）を、新しい頭の網に結んだものに見せかける。P・N・F だけを、網の上の値にする（網の外は今の顔の式のまま）。
   ほかの値（openMap・lidY・U・DISP・肌の絵など）は、今の顔のものをそのまま使う */
export function boundFace(face,surf){const f=Object.create(face);
  f.P=(x,y,out)=>surf.P(x,y,out)||face.P(x,y,out);
  f.N=(x,y,out)=>surf.N(x,y,out)||face.N(x,y,out);
  const _p={x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;return this;}};
  f.F=(x,y)=>surf.P(x,y,_p)?_p.z:face.F(x,y);
  f.surf=surf;f.old=face;return f;}
