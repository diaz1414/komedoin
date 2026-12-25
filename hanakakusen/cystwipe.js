/* 鼻の角栓除去：粉瘤の中身を拭いたティッシュ（技術試作2の4「ぬぐう」、2026-12-20、枝 hanakakusen-cyst-b）
   道具は、いまのウェットティッシュ（tissue.js）のまま。拭きとった中身だけを、ティッシュの肌の側にのせる。粉瘤が出ているあいだ（main.js の cystLoad）だけ読む。
   - 中身（cystooze.js の粒）は、ティッシュの上では「厚み」でもつ：ティッシュの面を 0.35mm のます目に分け、ますごとに厚み h と色。粒をのせるたびに、なぞった向きにのびた山を足す
     （粒のまま並べると、つぶつぶの玉に見えた。厚みなら、ぬりのばしたペーストに見える）
   - 指でつぶされるので、厚みは HM で頭打ち。ふちは、厚みのない所がティッシュの面のうしろにかくれる（面との交わりの線が、そのままふちになる）
   - 裏返して見せるときだけ描く（拭いているあいだは、ティッシュの下なので見えない） */
export function createPaste(THREE,{tis}){
  const NX=65,NY=51,NV=NX*NY,W=tis.W*.94,H=tis.H*.94,HM=.0013,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const raw=new Float32Array(NV),cr=new Float32Array(NV),cg=new Float32Array(NV),cb=new Float32Array(NV),X0=new Float32Array(NV),Y0=new Float32Array(NV),ed=new Float32Array(NV),nz=new Float32Array(NV);
  let s=9;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  const geo=new THREE.BufferGeometry(),pos=new Float32Array(NV*3),col=new Float32Array(NV*3),idx=[];
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i,u=i/(NX-1)*2-1,v=1-j/(NY-1)*2;X0[k]=u*W/2;Y0[k]=v*H/2;
    ed[k]=clamp((1-Math.max(Math.abs(u),Math.abs(v)))/.12,0,1);   /* ティッシュのはしには、のらない */
    nz[k]=rnd();if(i<NX-1&&j<NY-1){const a=k,b=k+1,c=k+NX,d=c+1;idx.push(a,b,c,b,d,c);}}   /* 表は −z（肌の側）。裏返すと、こちらを向く */
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setIndex(idx);
  const mat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.44,metalness:0,clearcoat:.4,clearcoatRoughness:.28,envMapIntensity:1,emissive:0x241c10,emissiveIntensity:1,side:THREE.FrontSide});   /* 肌の側（−z）だけ描く。両面だと、裏返るとちゅうに指の側から見たとき、中身のない所の面（黒い）がティッシュの手前に出て、一瞬まっ黒になった（2026-12-22、ご意見箱） */
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3.5;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;tis.g.add(mesh);
  let any=0,top=0,ax=0,ay=0;const bp=new Float32Array(NV);   /* bp＝つぶれずに残った、小さなかたまり */
  function blob(X,Y,sx,sy,ca,sa,A,lr,lg,lb,B){const R=Math.max(sx,sy)*2.3,dx=W/(NX-1),dy=H/(NY-1);
    const i0=Math.max(0,Math.floor((X-R+W/2)/dx)),i1=Math.min(NX-1,Math.ceil((X+R+W/2)/dx)),j0=Math.max(0,Math.floor((H/2-Y-R)/dy)),j1=Math.min(NY-1,Math.ceil((H/2-Y+R)/dy));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*NX+i,x=X0[k]-X,y=Y0[k]-Y,u=(x*ca+y*sa)/sx,v=(-x*sa+y*ca)/sy,e=Math.exp(-(u*u+v*v)*1.1),g=A*e;if(g<1e-5)continue;
      const h=raw[k],w=g/(g+h*.6);cr[k]+=(lr-cr[k])*w;cg[k]+=(lg-cg[k])*w;cb[k]+=(lb-cb[k])*w;raw[k]=h+g;if(B)bp[k]=Math.max(bp[k],B*Math.exp(-(u*u+v*v)*2.6));if(raw[k]>top)top=raw[k];}}
  /* 粒を1つのせる：X・Y＝ティッシュの中の場所、r＝粒の半径、c＝色（sRGB）、ang＝なぞった向き、st＝のび（0〜1）。なぞった向きのうしろへ、うすい尾を引く */
  function add(X,Y,r,c,ang,st){const ca=Math.cos(ang),sa=Math.sin(ang),lr=Math.pow(c[0],2.2),lg=Math.pow(c[1],2.2),lb=Math.pow(c[2],2.2),q=Math.random();ax+=ca*st;ay+=sa*st;
    blob(X,Y,r*(1+1.1*st),r*.85,ca,sa,r*.62,lr,lg,lb,q<.34?r*(.35+.5*Math.random()):0);
    if(st>.15){const L=.0012+.0042*Math.random()*st;blob(X-ca*L,Y-sa*L+(Math.random()-.5)*.0006,.0012+L*.45,r*(.22+.4*Math.random()),ca,sa,r*.16,lr,lg,lb,0);}any++;}
  /* いまのティッシュの形にのせる（tis.shape のあと）。st＝なぞった向きのすじ（ぬりのばした跡） */
  const n1=x=>{const i=Math.floor(x),f=x-i,h=v=>{const q=Math.sin(v*127.1+3.7)*43758.5453;return q-Math.floor(q);},w=f*f*(3-2*f);return h(i)*(1-w)+h(i+1)*w;};
  function follow(m){const on=any>0&&m>.02;mesh.visible=on;if(!on)return;const l=Math.hypot(ax,ay),ux=l>.5?ax/l:1,uy=l>.5?ay/l:0,sk=Math.min(1,l/8);
    for(let k=0;k<NV;k++){const x=X0[k],y=Y0[k],u=(x*ux+y*uy)*1000,v=(-x*uy+y*ux)*1000,wv=v+.5*Math.sin(u*.7+v*.3),str=.6*n1(wv*1.15+20)+.4*n1(wv*2.3+u*.12+60),a=HM*(1-Math.exp(-raw[k]/HM));
      const h=(a*(1-sk*.62*(1-str)*Math.min(1,a/.0004+.25))*(.86+.28*nz[k])+bp[k]*Math.min(1,a/.0004))*ed[k],d=h-.0002;pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=tis.hAt(x,y)-d;
      const q=(.82+.3*str*sk+.15*(1-sk))*(.94+.12*nz[(k*7)%NV]);col[k*3]=cr[k]*q;col[k*3+1]=cg[k]*q;col[k*3+2]=cb[k]*q;}
    geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();}
  function clear(){any=0;top=0;ax=ay=0;raw.fill(0);bp.fill(0);cr.fill(0);cg.fill(0);cb.fill(0);mesh.visible=false;}
  /* ティッシュの clear・shape にくっつける（どこから呼ばれても、中身がいっしょに消える・動く）。粉瘤を読んだときだけ */
  {const c0=tis.clear,s0=tis.shape;tis.clear=()=>{c0();clear();};tis.shape=m=>{const r=s0(m);follow(m);return r;};}
  return {mesh,add,clear,follow,get n(){return any;},get top(){return top;},tris:idx.length/3};
}
