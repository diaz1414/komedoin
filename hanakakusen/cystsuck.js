/* 鼻の角栓除去：粉瘤の中身を吸引器で吸うときの、管の中とタンクの中の絵（2026-12-22、枝 hanakakusen-cyst-suck）。粉瘤が出ているあいだ（main.js の cystLoad）だけ読む
   作者の頼み：「黒っぽい膿を、指ではなく吸引器で吸いたい」。気持ちよさの芯は、穴に吸いつく → 中身がゆっくり太く上がってくる → 透明なノズルの中を通るのが見える → タンクにたまる → 最後にスポッ
   決まり（吸いつく・吸う速さ・音）は main.js の CK・cySnap・cySuck。ここは形と、管の中の動きだけ。

   ■ 座標：ぜんぶノズルの中の座標（suction.js の g の子にする）。だから、傾ける・手前に来る・大きくする が、そのままついてくる
   ■ 管の中（segs）：中身のかたまり1つ＝管の道にそった、t（うしろのはし）〜h（先）の太いひも。s＝0 がノズルの先、L が管の終わり、その先はタンクの中
       穴につながっているあいだ（att）は、うしろは穴の中のまま、先だけがのぼる。はなす・吸いきると、うしろも持ちあがって、タンクへ飛びこむ
       でこぼこは、ひもといっしょに動く（off＝進んだ長さ）。止まって見えない
   ■ タンクの中（vol＝粉瘤何個ぶん）：重力の低いほうから満ちた、でこぼこの山。うつわの形（丸い筒）の面を、山の高さで切ったもの。ねばるので、傾けてもゆっくりとしか流れない
   ■ 紙の上（取り出す）：とぐろを巻いた山と、注ぎ口から落ちるひも */
export function createSuck(THREE,{color}){
  const V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const mat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.44,metalness:0,clearcoat:.4,clearcoatRoughness:.28,envMapIntensity:1,emissive:0x241c10,emissiveIntensity:1});   /* 穴から出る中身（cystooze.js）と同じ質感 */
  const h1=x=>{const q=Math.sin(x*127.1+3.7)*43758.5453;return q-Math.floor(q);},n1=x=>{const i=Math.floor(x),f=x-i,w=f*f*(3-2*f);return h1(i)*(1-w)+h1(i+1)*w;};
  const lin=c=>[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)];
  function mk(n,ix,ro){const g=new THREE.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);for(const [k,a] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new THREE.BufferAttribute(a,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(ix);
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.renderOrder=ro;m.visible=false;return {g,P,N,C,m,up(){g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.color.needsUpdate=true;}};}

  /* ===== 太いひもを描く（管の中・紙の上・落ちるひもで共通） =====
     cen(i)＝まんなか（_c）と向き（_t）・横（_u）を入れる、rad(i)＝太さ、mt(i)＝ひもの上の場所（でこぼこ・色がひもといっしょに動く） */
  const NS=16,_c=new V3(),_t=new V3(),_u=new V3(),_v=new V3(),CS=[],SN=[];for(let k=0;k<NS;k++){CS.push(Math.cos(k/NS*Math.PI*2));SN.push(Math.sin(k/NS*Math.PI*2));}
  function rope(M,v0,nr,cen,rad,mt){let pr=0;
    for(let i=0;i<nr;i++){cen(i);_v.crossVectors(_t,_u).normalize();const r=rad(i),r2=i<nr-1?rad(i+1):r,m=mt(i),dm=i<nr-1?Math.max(1e-6,Math.abs(mt(i+1)-m)):1,sl=clamp((r2-(i?pr:r))/((i?2:1)*dm),-1.6,1.6);pr=r;
      const w1=m*640,w2=m*1470,cl=lin(color(clamp(.5+.36*Math.sin(m*310)+.24*(n1(m*900)*2-1),0,1)));
      for(let k=0;k<NS;k++){const a=k/NS*Math.PI*2,c=CS[k],s=SN[k],
          l=.1*Math.sin(a*2+w1)+.075*Math.sin(a*3-w1*1.7+1.3)+.05*Math.sin(a*5+w2),dl=.2*Math.cos(a*2+w1)+.225*Math.cos(a*3-w1*1.7+1.3)+.25*Math.cos(a*5+w2),R=r*(1+l),j=(v0+i*NS+k)*3,
          ex=_u.x*c+_v.x*s,ey=_u.y*c+_v.y*s,ez=_u.z*c+_v.z*s,fx=-_u.x*s+_v.x*c,fy=-_u.y*s+_v.y*c,fz=-_u.z*s+_v.z*c;
        M.P[j]=_c.x+ex*R;M.P[j+1]=_c.y+ey*R;M.P[j+2]=_c.z+ez*R;
        let nx=ex-fx*dl*.8-_t.x*sl,ny=ey-fy*dl*.8-_t.y*sl,nz=ez-fz*dl*.8-_t.z*sl;const q=Math.hypot(nx,ny,nz)||1;M.N[j]=nx/q;M.N[j+1]=ny/q;M.N[j+2]=nz/q;
        const sh=.9+.16*(l+.12)/.24;M.C[j]=cl[0]*sh;M.C[j+1]=cl[1]*sh;M.C[j+2]=cl[2]*sh;}}}
  const ropeIx=(v0,nr,ix)=>{for(let i=0;i<nr-1;i++)for(let k=0;k<NS;k++){const a=v0+i*NS+k,b=v0+i*NS+(k+1)%NS,c=a+NS,d=b+NS;ix.push(a,b,c,b,d,c);}};

  /* ===== 管の中 ===== */
  const MS=6,NR=64,ix0=[];for(let q=0;q<MS;q++)ropeIx(q*NR*NS,NR,ix0);const col=mk(MS*NR*NS,ix0,3);
  let suc=null,I=null,L=0,PN_=0,PT=[],end=0,seed=3;const segs=[],hole=new V3();   /* hole＝穴のまんなか（ノズルの中の座標） */
  const root=new THREE.Group();
  function attach(s){if(suc===s)return;suc=s;I=s.inner;L=I.curve.getLength();s.g.add(root);
    PN_=Math.ceil(L/.0004);PT=[];for(let i=0;i<=PN_;i++){const p=I.curve.getPointAt(i/PN_),t=I.curve.getTangentAt(i/PN_).normalize();PT.push([p.x,p.y,p.z,t.x,t.y,t.z]);}   /* 道は y＝0 の面の上。横は、いつも (0,1,0) */
    tankInit();pileK='';}
  /* 道の上の点（_c）と向き（_t）。s＜0 はノズルの先より下（肌の中）、s＞L はタンクの中へ、重力で少したれながら */
  function at(s){if(s<0){_c.set(0,0,I.LIP+s);_t.set(0,0,1);}
    else if(s<=L){const f=s/L*PN_,i=Math.min(PN_-1,f|0),u=f-i,a=PT[i],b=PT[i+1];_c.set(lerp(a[0],b[0],u),0,lerp(a[2],b[2],u));_t.set(lerp(a[3],b[3],u),0,lerp(a[5],b[5],u)).normalize();}
    else{const d=s-L,x=Math.max(0,d-I.T0),k=55*x*x;_c.copy(I.end).addScaledVector(I.dir,d);_c.addScaledVector(I.tB,-up.y*k).addScaledVector(I.tC,-up.z*k);_t.copy(I.dir);}
    if(s<.004){const k=1-ss(0,.004,s);_c.x+=hole.x*k;_c.y+=hole.y*k;}}
  const inR=s=>s<=0?1:s>=L?.0034:I.inR(s/L);
  /* R＝太さ。att のあいだ main.js が push で押し上げる */
  function begin(R,s0){let g=segs.find(q=>q.att);if(g)return g;if(segs.length>=MS)finish(segs.shift());g={t:s0,h:s0,q:0,R,att:true,off:0,sd:seed+=7.3,vd:0,free:false};segs.push(g);return g;}
  const finish=g=>{vol+=g.q;g.q=0;};
  /* 穴につながったひもを、v だけのぼらせ、中身 q（粉瘤何個ぶん）を足す */
  function push(g,ds,q,s0,R){g.t=s0;g.h=Math.max(g.h,s0+.0004)+ds;g.off+=ds;g.q+=q;g.R+=(R-g.R)*.08;}
  function release(k=1){for(const g of segs)if(g.att){g.att=false;g.vd=.018*k;}}
  /* 肌の上に出た中身を吸う：ノズルの先から入る、短いひも */
  function feed(q,R){let g=segs[segs.length-1];if(!g||!g.free||g.t>.0016){if(segs.length>=MS)finish(segs.shift());g={t:0,h:.0006,q:0,R:R*.7,att:false,off:0,sd:seed+=7.3,vd:.02,free:true,fd:0};segs.push(g);}g.q+=q;g.fd=.1;g.R=Math.min(R,g.R+R*.05);return g;}
  function step(dt,k=1){end=L+(I?I.T0:0)+tankIn()+.0016;let live=false;
    for(const g of segs){live=true;if(g.att){if(g.h>end){const ln=Math.max(1e-4,g.h-g.t),o=g.q*Math.min(1,(g.h-end)/ln);g.q-=o;vol+=o;g.h=end;}continue;}
      g.vd=Math.min(.085*k,g.vd+dt*.16*k);const d=g.vd*dt;g.off+=d;g.h+=d;if(g.fd>0){g.fd-=dt;}else g.t+=d;
      if(g.h>end){const ln=Math.max(1e-4,g.h-g.t),o=g.q*Math.min(1,(g.h-end)/ln);g.q-=o;vol+=o;g.h=end;}}
    for(let i=segs.length-1;i>=0;i--)if(!segs[i].att&&segs[i].t>=end-1e-5){finish(segs[i]);segs.splice(i,1);}
    draw();return live;}
  function draw(){let any=false;const N0=MS*(NR-1)*NS*6;for(let q=0;q<MS;q++){const g=segs[q],v0=q*NR*NS;if(!g||g.h-g.t<.0002){col.P.fill(0,v0*3,(v0+NR*NS)*3);continue;}any=true;const ln=g.h-g.t,s=i=>g.t+ln*i/(NR-1),b0=x=>x-g.t;   /* 穴の所は、穴いっぱいの太さ */
      rope(col,v0,NR,i=>{at(s(i));_u.set(0,1,0);},i=>{const x=s(i),m=x-g.off+g.sd;let r=g.R*(1+.13*Math.sin(m*900)+.16*(n1(m*260)*2-1));if(g.att)r=lerp(.00235,r,ss(.0008,.0052,b0(x)));r=Math.min(r,inR(x)*.86);
        const a=g.h-x,b=x-g.t;{const H=g.R*(g.h<end-1e-5?1:1.5);if(a<H)r*=Math.sqrt(Math.max(0,1-(1-a/H)**2));}   /* 先は、いつも丸くとじる（タンクの中で口があいて見えないように） */if(!g.att&&b<g.R*1.6){const z=1-b/(g.R*1.6);r*=Math.sqrt(Math.max(0,1-z*z));}return Math.max(r,1e-6);},i=>s(i)-g.off+g.sd);}
    col.m.visible=any;if(any){col.g.setDrawRange(0,N0);col.up();}}
  function flush(){for(const g of segs)finish(g);segs.length=0;col.m.visible=false;}

  /* ===== タンクの中 =====
     筒の面（ふた → 横 → 底）の点を、山の高さより上なら、山の面まで下ろす。山の高さは、筒の中にまいた点のならびから（f＝満ちぐあい） */
  const CR=9,SR=16,TA=34,TN=CR+SR+CR,ix1=[];for(let i=0;i<TN-1;i++)for(let k=0;k<TA;k++){const a=i*TA+k,b=i*TA+(k+1)%TA,c=a+TA,d=b+TA;ix1.push(a,b,c,b,d,c);}
  const pile=mk(TN*TA,ix1,3),up=new V3(1,0,0),ut=new V3(),SP=[],SD=new Float32Array(500);let vol=0,pileK='',lv0=0,fl=0,TR=0,TL=0,sh=0;
  root.add(col.m,pile.m);
  function tankInit(){TR=I.TR-.00035;TL=I.TL;SP.length=0;let s=5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};for(let i=0;i<SD.length;i++){const a=rnd()*6.283,r=TR*Math.sqrt(rnd());SP.push([(rnd()-.5)*TL,Math.cos(a)*r,Math.sin(a)*r]);}}
  const fillOf=v=>.88*(1-Math.exp(-v*.46/(I?I.K*I.K*.8+.2:1)));
  /* 山の面の高さ（up にそった、まんなかからの高さ）。注ぎ口の側にもり上がり、ひもが重なった筋がつく */
  function top(x,y,z){const e0=x*up.x+y*up.y+z*up.z;x-=up.x*e0;y-=up.y*e0;z-=up.z*e0;   /* 高さによらず、真上から見た場所だけで決める（ふちがギザギザに破れないように） */
    const A=Math.min(1,fl*7)*TR/.0068,w=x*520+1.3*Math.sin(z*610+sh)+.9*Math.sin(y*480-sh*.6),q=y*560-z*430+1.1*Math.sin(x*390+sh*.8);
    return lv0+A*(.00062*Math.sin(w)*Math.cos(q*.8)+.00036*Math.abs(Math.sin(q+w*.5))+.00028*Math.sin(w*2.1+q*1.7));}
  function tank(dt,gx,gy,gz){if(!I)return false;ut.set(-gx,-gy,-gz);if(ut.lengthSq()<1e-6)ut.set(1,0,0);ut.normalize();
    if(vol<=1e-4){pile.m.visible=false;fl=0;up.copy(ut);return false;}
    const k=1-Math.exp(-dt*1.5),ft=fillOf(vol);up.lerp(ut,fl===0?1:k);if(up.lengthSq()<1e-4)up.copy(ut);up.normalize();fl+=(ft-fl)*(fl===0?1:1-Math.exp(-dt*(pk>=0?16:6)));sh=vol*4.2;
    const key=up.x.toFixed(3)+','+up.y.toFixed(3)+','+up.z.toFixed(3)+','+fl.toFixed(3)+','+vol.toFixed(2);pile.m.visible=true;if(key===pileK)return false;pileK=key;
    for(let i=0;i<SP.length;i++)SD[i]=SP[i][0]*up.x+SP[i][1]*up.y+SP[i][2]*up.z;SD.sort();lv0=SD[Math.min(SD.length-1,Math.max(0,Math.round(fl*SD.length)))];
    const o=I.end,d=I.dir,B=I.tB,C=I.tC,T0=I.T0+TL/2,axl=Math.abs(up.x)>.55,pL=up.y*up.y+up.z*up.z||1,pY=up.y,pZ=up.z;
    for(let i=0;i<TN;i++){const cap0=i<CR,cap1=i>=CR+SR,x0=cap0?-TL/2+.0003:cap1?TL/2-.0003:-TL/2+.0003+(TL-.0006)*(i-CR)/(SR-1),r=cap0?TR*i/(CR-1):cap1?TR*(TN-1-i)/(CR-1):TR;
      for(let a=0;a<TA;a++){const t=a/TA*Math.PI*2;let x=x0,y=Math.cos(t)*r,z=Math.sin(t)*r;let hit=0;
        /* 山より上の点を、山の面まで下ろす。筒が立っていれば軸にそって、ねていれば輪切りの面の中で（どちらも、筒の外へ出ない。まっすぐ下ろすと、かたむいた筒の低い側で外へ出て、ふちが破れた） */
        for(let it=0;it<4;it++){const m=x*up.x+y*up.y+z*up.z-top(x,y,z);if(!hit&&m<=0)break;hit=1;if(axl)x=clamp(x-m/up.x,-TL/2+.0003,TL/2-.0003);else{y-=pY*m/pL;z-=pZ*m/pL;const q=Math.hypot(y,z);if(q>TR){y*=TR/q;z*=TR/q;}}}
        const j=(i*TA+a)*3,X=T0+x;pile.P[j]=o.x+d.x*X+B.x*y+C.x*z;pile.P[j+1]=o.y+d.y*X+B.y*y+C.y*z;pile.P[j+2]=o.z+d.z*X+B.z*y+C.z*z;
        const w=n1(x*700+y*900+20)*.6+n1(z*1100-x*500+60)*.4,c=lin(color(w)),q=hit?1:.86;pile.C[j]=c[0]*q;pile.C[j+1]=c[1]*q;pile.C[j+2]=c[2]*q;}}
    pile.g.computeVertexNormals();pile.up();return true;}
  /* 管から出たひもが、山にとどくまでの長さ（タンクの座標の x。山がなければ少しだけ出て、たれる） */
  function tankIn(){if(!I||fl<=0)return .0042;for(let x=0;x<.009;x+=.0009){const k=55*x*x,X=x-TL/2,y=-up.y*k,z=-up.z*k;if(X*up.x+y*up.y+z*up.z<lv0)return x+.0008;}return .0095;}
  /* タンクの角栓（main.js の sucTank）を、中身の山の上にのせる。o＝[x（0〜TL）, y, z] */
  function lift(o,r){if(fl<=0)return;const X=o[0]-TL/2,e=X*up.x+o[1]*up.y+o[2]*up.z,l=top(X,o[1],o[2])+r*.4;if(e<l){const m=l-e;o[0]+=up.x*m;o[1]+=up.y*m;o[2]+=up.z*m;}}

  /* ===== 紙の上（取り出す） ===== */
  const PRn=230,ix2=[];ropeIx(0,PRn,ix2);const heap=mk(PRn*NS,ix2,3.2),FN=22,ix3=[];ropeIx(0,FN,ix3);const fall=mk(FN*NS,ix3,3.2),HP=[];let pk=-1,pT=1,pv=0,pn=0,paper=null,pq=0;
  function pourStart(pp,u,v){flush();paper=pp;pk=0;pv=vol;pT=1.25+.4*Math.min(3,vol);pn=Math.round(PRn*clamp(.42+.2*vol,.3,1));HP.length=0;pp.g.add(heap.m,fall.m);
    const R=.0021+.0021*Math.sqrt(Math.min(4,vol)),H=.0011+.0021*Math.min(3.4,vol)**.7;let a=1.2;u=clamp(u,-pp.W*.5+R+.003,pp.W*.5-R-.003);v=clamp(v,-pp.H*.5+R+.003,pp.H*.5-R-.003);
    for(let i=0;i<PRn;i++){const t=i/Math.max(1,pn-1),lay=t*(2.2+vol),fr=lay-Math.floor(lay),q=(Math.floor(lay)%2?1-fr:fr),r=R*(.12+.88*q)*(1-.55*t)+.00035*Math.sin(i*.9);a+=.00095/Math.max(.0008,r);const x=u+Math.cos(a)*r*1.12,y=v+Math.sin(a)*r*.92;HP.push(new V3(x,y,pp.hAt(clamp(x,-pp.W/2,pp.W/2),clamp(y,-pp.H/2,pp.H/2))+.0011+H*t*(1-.25*q)));}
    /* うねりをならす */
    for(let it=0;it<2;it++)for(let i=1;i<PRn-1;i++)HP[i].addScaledVector(HP[i-1],.35).addScaledVector(HP[i+1],.35).multiplyScalar(1/1.7);
    const rr=i=>.00128*(1+.2*(n1(i*.31)*2-1)+.1*Math.sin(i*.8));
    rope(heap,0,PRn,i=>{_c.copy(HP[i]);_t.subVectors(HP[Math.min(PRn-1,i+1)],HP[Math.max(0,i-1)]).normalize();_u.set(0,0,1).addScaledVector(_t,-_t.z).normalize();},rr,i=>i*.00095+2);heap.up();heap.g.setDrawRange(0,0);heap.m.visible=true;}
  /* 1コマ。mouth＝注ぎ口（世界）。落ちきったら true */
  function pourStep(dt,mouth,stain){if(pk<0)return true;pk=Math.min(1,pk+dt/pT);const e=ss(0,1,pk)*.9+pk*.1,n=Math.max(2,Math.round(pn*e));vol=pv*(1-e);if(pk>=1)vol=0;
    heap.g.setDrawRange(0,(n-1)*NS*6);if(n-pq>9||n<pq){pq=n;const h=HP[n-1];stain(h.x,h.y);}
    paper.g.updateMatrixWorld(true);const m=paper.g.worldToLocal(_p0.copy(mouth)),q=HP[n-1],w=pk<.96?1:0;fall.m.visible=!!w;
    if(w){const nr=FN;rope(fall,0,nr,i=>{const t=i/(nr-1),b=t*t;_c.set(lerp(m.x,q.x,b),lerp(m.y,q.y,b),lerp(m.z,q.z,t));_c.x+=.0004*Math.sin(t*9+pk*40)*Math.sin(Math.PI*t);_t.set((q.x-m.x)*2*t,(q.y-m.y)*2*t,q.z-m.z).normalize();_u.set(0,1,0).addScaledVector(_t,-_t.y).normalize();},i=>.00125*(1-.25*Math.sin(Math.PI*i/(nr-1)))*ss(0,.06,pk)*(1-ss(.86,.96,pk)*.7)+1e-6,i=>i*.0011-pk*.12+9);fall.up();}
    if(pk>=1){pk=-1;return true;}return false;}
  const _p0=new V3();
  function heapOff(){heap.m.visible=fall.m.visible=false;if(paper){paper.g.remove(heap.m,fall.m);paper=null;}pk=-1;pq=0;}
  function clear(){segs.length=0;col.m.visible=false;vol=0;fl=0;pile.m.visible=false;pileK='';}
  /* 色のつまみを動かしたとき */
  function recolor(){pileK='';}
  return {attach,begin,push,release,feed,step,flush,tank,lift,pourStart,pourStep,heapOff,clear,recolor,hole,segs,col,pile,heap,fall,get vol(){return vol;},set vol(v){vol=v;pileK='';},get fill(){return fl;},get end(){return end;},get L(){return L;},get pouring(){return pk>=0;},get piled(){return heap.m.visible;}};
}
