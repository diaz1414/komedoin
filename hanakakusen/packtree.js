/* 極みのパックのクリスマス版（2026-12-24、作者：極みの形がクリスマスツリーみたいなので、ツリーにしたい）。
   - treeEdge(o)：極みの形（毛穴の置ける所から決めた top・bot）を、かならず全部ふくんだまま、外がわへ枝の先と星を足してツリーの形にする。だから、とれる範囲は極みと同じか、それより広い
       段の切れこみ（くびれ）は、いつも極みの線より外。鼻の下の細い所（鼻の穴のあいだ）が、そのまま幹になる
       返す物：xm・top(|X|)・bot(|X|)（パックの中の座標、いちばん外の線）、poly（外の線、閉じた折れ線）、sd(X,Y)（外の線までの距離。中が＋）、top0・bot0（もとの極みの上・下の線）、tree（絵を描くための段・星の場所）
   - treeArt(cv,edge,W,H,base)：おもての絵。不織布に刷った柄（平らな色だけ。ぼかし・グラデーションなし）。ふちに刷り残しの白
   数字はどれも m。文字は出さない */
const lerp=(a,b,k)=>a+(b-a)*k;
export const TREE_COL={leaf:'#2f6147',shade:'#244e39',line:'#3b7356',red:'#b32a30',redD:'#8c1d25',gold:'#d8a640',goldD:'#b98529',trunk:'#b07a50',paper:'#f5f2ec'};
export function treeEdge({xm:xm0,top:t0,bot:be}){
  const mm=.001,S=.0004;
  /* 幹：鼻の下の細い所（鼻の穴のあいだ）。サンタの極みにはもとからある。ほかのお客さまは、そこに毛穴がなく形が出ないので、同じくらいの長さを足す */
  const TX=4.6*mm,ty=be(TX+3.4*mm)-5.6*mm,b0=x=>x<TX?Math.min(be(x),ty):x<TX+.5*mm?Math.min(be(x),lerp(ty,be(x),(x-TX)/(.5*mm))):be(x);
  /* 高さ y での、もとの極みの半分の幅（上の線がその高さより上にある、いちばん外の x） */
  const hw=y=>{let r=0;for(let x=0;x<=xm0;x+=.0005)if(t0(x)>=y&&be(x)<=y)r=x;return r;};
  const yT=t0(0),yW=t0(xm0*.82);   /* 鼻すじの上のはし、小鼻の横の上の線 */
  let yb=1;for(let x=0;x<=xm0;x+=S)yb=Math.min(yb,b0(x));let xb=0;for(let x=0;x<=xm0;x+=S)if(b0(x)<yb+.7*mm)xb=x;   /* いちばん下の高さと、そこの外のはし */
  const h=yT-yW;                   /* ここを3つの段に分ける */
  const R=5.2*mm,apex=yT+9.5*mm,n1=yT-h*.17,n2=yT-h*.63;   /* 星の大きさ、木のてっぺん、くびれの高さ */
  const x1=hw(n1)+1.1*mm,x2=hw(n2)+1.1*mm,w1=x1+5.2*mm,w2=x2+7.6*mm,w3=xm0+4.6*mm,tip=Math.max(yW-12.5*mm,yb+9.5*mm);
  /* 段：上の点（xa,ya）から枝の先（xb,yb）へ。少しだけ内へ反る */
  const T=[{xa:0,ya:apex,xb:w1,yb:n1,dip:.05},{xa:x1,ya:n1,xb:w2,yb:n2,dip:.03},{xa:x2,ya:n2,xb:w3,yb:tip,dip:-.05}];
  const side=y=>{for(const s of T)if(y<=s.ya&&y>s.yb){const k=(s.ya-y)/(s.ya-s.yb);return lerp(s.xa,s.xb,k)-Math.sin(Math.PI*k)*s.dip*(s.xb-s.xa);}
    if(y<=tip){const k=Math.min(1,(tip-y)/(tip-yb));return w3-Math.pow(k,1.6)*(w3-xb);}return 0;};
  const sy=apex+R*.35,star=[];for(let i=0;i<=5;i++){const a=Math.PI/2-i*Math.PI/5,r=i%2?R*.46:R;star.push([Math.cos(a)*r,sy+Math.sin(a)*r]);}   /* 星の右半分（上の先から下のくぼみまで） */
  const sh=y=>{let r=0;for(let i=0;i<5;i++){const [ax,ay]=star[i],[bx,by]=star[i+1];if((y-ay)*(y-by)<=0&&ay!==by)r=Math.max(r,lerp(ax,bx,(y-ay)/(by-ay)));}return r;};
  const yt=sy+R,rows=[],XS=y=>Math.max(side(y),sh(y),hw(y));
  for(let y=yt;y>yb;y-=S)rows.push([XS(y),y]);
  /* 枝の先を丸める（とがった先は、はがすときに針のように見えるため）。ならすのは外へ出た分だけで、もとの極みより内へは入れない */
  const sm=rows.map((r,i)=>{if(r[1]>apex-2*mm)return r;let s=0,n=0;for(let j=-2;j<=2;j++){const q=rows[i+j];if(q){s+=q[0];n++;}}return [Math.max(s/n,hw(r[1])),r[1]];});
  const half=sm.slice(),xl=sm[sm.length-1][0];for(let x=xl-S;x>0;x-=.0005)half.push([x,b0(Math.min(x,xm0))]);half.push([0,b0(0)]);
  const yc=(yt+yb)/2;for(const p of half)p[1]-=yc;
  const poly=half.concat(half.slice(1,-1).reverse().map(p=>[-p[0],p[1]]));let xm=0;for(const p of half)xm=Math.max(xm,p[0]);
  /* いちばん外の線（列ごと） */
  const N=240,tp=new Float32Array(N+1).fill(-1),bt=new Float32Array(N+1).fill(1);for(let i=0;i<=N;i++){const x=xm*i/N*.9999;for(let j=0;j+1<half.length;j++){const [ax,ay]=half[j],[bx,by]=half[j+1];if((x-ax)*(x-bx)>0)continue;const y=ax===bx?Math.max(ay,by):lerp(ay,by,(x-ax)/(bx-ax));tp[i]=Math.max(tp[i],y);bt[i]=Math.min(bt[i],y);}if(i===0||bt[i]===1){bt[i]=i?bt[i-1]:b0(0)-yc;}if(tp[i]===-1)tp[i]=i?tp[i-1]:yt-yc;}
  tp[0]=yt-yc;const at=(a,ax)=>{const f=Math.min(N-.001,Math.max(0,ax/xm*N)),i=f|0;return lerp(a[i],a[i+1],f-i);};
  /* 外の線までの距離（右半分だけ計算して、左右同じに使う） */
  const G=.0006,x0=-.002,y0=yb-yc-.003,nx=Math.ceil((xm+.005)/G)+1,ny=Math.ceil((yt-yb+.006)/G)+1,D=new Float32Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+i*G,y=y0+j*G;let d=1,c=false;const ax=Math.abs(x);
    for(let k=0;k+1<half.length;k++){const [px,py]=half[k],[qx,qy]=half[k+1],ex=qx-px,ey=qy-py,t=Math.max(0,Math.min(1,((ax-px)*ex+(y-py)*ey)/(ex*ex+ey*ey||1e-12))),dx=ax-px-ex*t,dy=y-py-ey*t,e=dx*dx+dy*dy;if(e<d)d=e;if((py>y)!==(qy>y)&&ax<px+(y-py)/(qy-py)*ex)c=!c;}
    D[j*nx+i]=(c?1:-1)*Math.sqrt(d);}
  const sd=(X,Y)=>{const fx=Math.max(0,Math.min(nx-1.001,(Math.abs(X)-x0)/G)),fy=Math.max(0,Math.min(ny-1.001,(Y-y0)/G)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,a=j*nx+i;return lerp(lerp(D[a],D[a+1],u),lerp(D[a+nx],D[a+nx+1],u),v);};
  return {xm,yc,top:ax=>at(tp,ax),bot:ax=>at(bt,ax),top0:ax=>ax<xm0?t0(ax)-yc:yW-yc,bot0:ax=>ax<xm0?be(ax)-yc:yb-yc,W:2*xm+.001,H:yt-yb+.001,poly,sd,tree:{T:T.map(s=>({xb:s.xb,yb:s.yb-yc,ya:s.ya-yc})),star:{y:sy-yc,R},trunk:{y:be(TX+3.4*mm)-yc+.0006,x:.0066},yb:yb-yc}};}

export function treePath(edge,toPx){const p=new Path2D();edge.poly.forEach((q,i)=>{const [x,y]=toPx(q[0],q[1]);i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();return p;}

export function treeArt(cv,edge,W,H,base){const g=cv.getContext('2d'),CW=cv.width,CH=cv.height,k=CW/W,P=(X,Y)=>[(X/W+.5)*CW,(.5-Y/H)*CH],C=TREE_COL,{T,star,trunk}=edge.tree,path=treePath(edge,P);
  const dot=(X,Y,r,c)=>{const [x,y]=P(X,Y);g.fillStyle=c;g.beginPath();g.arc(x,y,r*k,0,7);g.fill();};
  g.save();g.fillStyle=C.leaf;g.fillRect(0,0,CW,CH);g.clip(path);
  /* 段：下の段から順に。段のすそは波（3・4・6つ）、そのすぐ下に平らな影の帯 */
  const sag=[.0028,.004,0],wav=[4,6,8],hem=(i,off)=>{const s=T[i],n=wav[i],a=[];for(let j=0;j<=n*12;j++){const u=j/(n*12)*2-1,v=(j%12)/12;a.push([u*s.xb*1.03,s.yb-sag[i]*(1-u*u)-Math.sin(Math.PI*v)*.0016-off]);}return a;};
  const tier=(i,off,c)=>{g.fillStyle=c;g.beginPath();const a=hem(i,off);a.forEach((q,j)=>{const [x,y]=P(q[0],q[1]);j?g.lineTo(x,y):g.moveTo(x,y);});const [rx,ry]=P(T[i].xb*1.1,T[i].ya+.02),[lx]=P(-T[i].xb*1.1,0);g.lineTo(rx,ry);g.lineTo(lx,ry);g.closePath();g.fill();};
  for(const i of [1,0]){tier(i,.0018,C.shade);tier(i,0,C.leaf);}
  /* 針葉：短い線（決まった並びの乱数） */
  let s=41;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  g.lineCap='round';for(let i=0;i<1500;i++){const X=(rnd()*2-1)*edge.xm,Y=(rnd()-.5)*H,a=-Math.PI/2+X/edge.xm*1.0+(rnd()-.5)*.7,l=.0009+rnd()*.0013,[x,y]=P(X,Y);g.strokeStyle=rnd()<.55?C.line:C.shade;g.globalAlpha=.55;g.lineWidth=.00016*k;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l*k,y-Math.sin(a)*l*k);g.stroke();}g.globalAlpha=1;
  /* 幹：鼻の下の細い所 */
  {const [x0,y0]=P(-trunk.x,trunk.y),[x1,y1]=P(trunk.x,edge.tree.yb-.002);g.fillStyle=C.trunk;g.fillRect(x0,y0,x1-x0,y1-y0);const [,ys]=P(0,trunk.y);g.fillStyle='#80543a';g.fillRect(x0,ys,x1-x0,.0011*k);}
  /* 金のかざりひも：段ごとに1本、たるませて。小さな玉つき */
  const gar=(xa,ya,xb,yb,sg)=>{g.strokeStyle=C.goldD;g.lineWidth=.00036*k;g.beginPath();const n=64;for(let j=0;j<=n;j++){const u=j/n,[x,y]=P(lerp(xa,xb,u),lerp(ya,yb,u)-sg*4*u*(1-u));j?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();const m=Math.round(Math.abs(xb-xa)/.0021);for(let j=0;j<=m;j++){const u=j/m;dot(lerp(xa,xb,u),lerp(ya,yb,u)-sg*4*u*(1-u),.00052,C.gold);}};
  const h1=T[0].ya-T[0].yb,h2=T[1].ya-T[1].yb,h3=T[2].ya-T[2].yb;
  gar(-T[0].xb*.72,T[0].yb+h1*.36,T[0].xb*.95,T[0].yb+h1*.1,.0022);
  gar(-T[1].xb*.95,T[1].yb+h2*.08,T[1].xb*.78,T[1].yb+h2*.4,.0036);
  gar(-T[2].xb*.72,T[2].yb+h3*.36,T[2].xb*.97,T[2].yb+h3*.05,.0052);
  /* 玉：赤と金だけ（白は「浮いている所」とまぎらわしいので使わない） */
  const ball=(X,Y,r,c,d)=>{dot(X,Y,r,d);dot(X-r*.1,Y+r*.1,r*.86,c);const [x,y]=P(X,Y+r*1.12);g.fillStyle=C.goldD;g.fillRect(x-r*.26*k,y-r*.2*k,r*.52*k,r*.4*k);const [hx,hy]=P(X-r*.36,Y+r*.38);g.fillStyle='rgba(255,246,226,.62)';g.beginPath();g.ellipse(hx,hy,r*.24*k,r*.14*k,-.7,0,7);g.fill();};
  const R=[C.red,C.redD],O=[C.gold,C.goldD],B=(i,u,v,r,c)=>{const q=T[i],h=q.ya-q.yb;ball(u*q.xb,q.yb+v*h,r,...c);};
  B(0,-.3,.12,.0019,R);B(0,.28,.42,.0016,O);B(0,.62,-.06,.0017,R);
  B(1,-.7,.3,.0021,O);B(1,-.12,.18,.0023,R);B(1,.5,.12,.0019,O);B(1,.72,.02,.0018,R);B(1,.18,.62,.0017,R);
  B(2,-.8,.02,.0025,R);B(2,-.5,.62,.0022,R);B(2,-.42,.02,.002,O);B(2,.02,.52,.0024,O);B(2,.4,.5,.0023,R);B(2,.62,.02,.0024,O);B(2,.86,-.06,.0021,R);B(2,-.64,-.24,.0021,O);B(2,.36,.02,.002,R);B(2,.68,-.26,.0021,R);
  g.restore();
  /* 星：半分ずつ、2色の平らな面 */
  {const c=P(0,star.y),pt=i=>{const a=Math.PI/2-i*Math.PI/5,r=i%2?star.R*.46:star.R;return P(Math.cos(a)*r,star.y+Math.sin(a)*r);};for(let i=0;i<10;i++){const a=pt(i),b=pt(i+1);g.fillStyle=g.strokeStyle=i%2?C.goldD:C.gold;g.lineWidth=.6;g.beginPath();g.moveTo(...c);g.lineTo(...a);g.lineTo(...b);g.closePath();g.fill();g.stroke();}}
  /* 刷り残しの白いふち */
  g.strokeStyle=C.paper;g.lineWidth=.0015*k;g.lineJoin='round';g.stroke(path);
  /* 布目：もとの不織布の絵を、かけ合わせる */
  if(base){g.globalCompositeOperation='multiply';g.drawImage(base,0,0,CW,CH);}
  g.globalCompositeOperation='destination-in';g.fillStyle='#000';g.fill(path);g.globalCompositeOperation='source-over';return cv;}
