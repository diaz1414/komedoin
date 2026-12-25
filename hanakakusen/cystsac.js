/* 鼻の角栓除去：粉瘤の袋（嚢胞のかべ）。粉瘤摘出（枝 funryu-prototype）の sac.js の createSac・sacProf の写し（技術試作2の5、2026-12-20、枝 hanakakusen-cyst-b）。粉瘤が出ているあいだ（main.js の cystLoad）だけ読む
   袋：半透明の、しわのよったうすい膜の管。道すじ（点の並び）と、道すじにそった太さ（prof）から、毎回形を作る。
     - 穴につながっているあいだ：穴の所は細くしぼられ、外で袋の幅に広がり、ピンセットの先でつままれて細くなる。引っぱると、うすく・細く・透けて、しわがのびる
     - ぜんぶ抜けたら：下のはしが丸く閉じた袋（底に、とりきれなかった中身が少し透ける）
   sacLay：見せ場（main.js の SK）で、紙の上にねかせた袋の道すじ（紙の中の座標）
   引く決まり（はり・破れる・つかむ）は main.js の SK。 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function createSac(THREE,{light,NS=78,NR=28}={}){
  const nvt=(NS+1)*NR,pos=new Float32Array(nvt*3),nor=new Float32Array(nvt*3),col=new Float32Array(nvt*3),ak=new Float32Array(nvt*2),at=new Float32Array(nvt*3),idx=[];
  for(let i=0;i<=NS;i++)for(let k=0;k<NR;k++){const j=(i*NR+k)*3,a=k/NR*Math.PI*2;at[j]=Math.cos(a);at[j+1]=Math.sin(a);at[j+2]=i/NS*7;}   /* こまかいちぢれを置く場所（袋にくっついて動く） */
  for(let i=0;i<NS;i++)for(let k=0;k<NR;k++){const a=i*NR+k,b=i*NR+(k+1)%NR,c=a+NR,d=b+NR;idx.push(a,b,c,b,d,c);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('aK',new THREE.BufferAttribute(ak,2));geo.setAttribute('aT',new THREE.BufferAttribute(at,3));geo.setIndex(idx);
  const U={uLdir:light,uThin:{value:0},uWet:{value:1}};
  const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 color,aT;attribute vec2 aK;varying vec3 vN,vV,vC,vT;varying vec2 vK;void main(){vT=aT;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-mv.xyz;vC=color;vK=aK;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`precision highp float;uniform vec3 uLdir;uniform float uThin,uWet;varying vec3 vN,vV,vC,vT;varying vec2 vK;
      float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+1.),f.x),f.y),f.z);}
      void main(){vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;
        /* 寄って見たときの、ぬれた薄い膜のこまかいちぢれ */
        vec3 q=vT*vec3(3.2,3.2,3.4);float a1=n3(q+4.),a2=n3(q+31.),b1=n3(q*2.7+9.),b2=n3(q*2.7+57.);n=normalize(n+(vec3(a1,a2,.5)-.5)*.5*(1.-uThin*.7)+(vec3(b1,b2,.5)-.5)*.32*(1.-uThin*.7));vec3 l=normalize((viewMatrix*vec4(uLdir,0.)).xyz),h=normalize(l+v);float nv=abs(dot(n,v)),nl=dot(n,l),fr=pow(1.-nv,1.6);
        /* うすい膜：正面は透け、ふち（膜を斜めに見る所・重なった所）は白くにごる。うしろからの光も少し通す */
        float df=.46+.36*max(nl,0.)+.2*max(-nl,0.);vec3 c=pow(vC,vec3(2.2))*df*mix(.6,1.08,smoothstep(.82,1.2,vK.x))*1.25;c=mix(c,vec3(.8,.66,.62)*df,fr*.4);
        float sp=pow(max(dot(n,h),0.),120.)*1.5*uWet+pow(max(dot(n,h),0.),18.)*.08;c+=sp;
        float a=mix(mix(.66,.32,uThin),.9,fr)*vK.y*(.86+.28*a1)+sp*.7;gl_FragColor=vec4(c,clamp(a,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=2.7;mesh.visible=false;
  const T=new THREE.Vector3(),Un=new THREE.Vector3(),Bn=new THREE.Vector3(),P=new THREE.Vector3(),Q=new THREE.Vector3(),ref=new THREE.Vector3(),pts=[];for(let i=0;i<=NS;i++)pts.push(new THREE.Vector3());
  /* しわ：まわり（th）は P こで1周する、道すじ（u）は fu こ分の、なめらかなむら。前（粉瘤摘出）は sin の重ね合わせで、寄って見ると、あばら骨のような細いすじが並んだ */
  const hs=(a,b,c)=>{const q=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-Math.floor(q);},sm=f=>f*f*(3-2*f);
  function nz(t,u,P,fu,sd){const x=t*P,y=u*fu+sd*3.1,i=Math.floor(x),j=Math.floor(y),a=sm(x-i),b=sm(y-j),i0=((i%P)+P)%P,i1=(i0+1)%P;return lerp(lerp(hs(i0,j,P),hs(i1,j,P),a),lerp(hs(i0,j+1,P),hs(i1,j+1,P),a),b)*2-1;}
  /* path(u,out)＝道すじ（u＝0〜1）、prof(u)＝半径、o：flatN＝つぶす向き・flat＝つぶし具合（0〜1）・thin＝のび（0〜1。しわがのび、透ける）・seed・bulb＝下のはしに中身が残る・core＝その色（sRGB）・bloodA／bloodB＝はしの血 */
  function shape(path,prof,o={}){const thin=o.thin||0,flat=o.flat==null?.42:o.flat,sd=o.seed||0,fn=o.flatN,co=o.core||[.93,.86,.58];
    for(let i=0;i<=NS;i++)path(i/NS,pts[i]);
    for(let i=0;i<=NS;i++){const u=i/NS,a=pts[Math.max(0,i-1)],b=pts[Math.min(NS,i+1)];T.subVectors(b,a);if(T.lengthSq()<1e-14)T.set(0,0,1);T.normalize();
      if(fn){Un.copy(fn).addScaledVector(T,-fn.dot(T));if(Un.lengthSq()<1e-6)Un.set(1,0,0).addScaledVector(T,-T.x);}else{if(i===0)ref.set(.3,.9,.2);Un.copy(ref).addScaledVector(T,-ref.dot(T));}Un.normalize();ref.copy(Un);Bn.crossVectors(T,Un);
      const r=prof(u),ow=o.bulb?1+.2*nz(.1,u,3,5.5,sd+7)+.12*nz(.6,u,3,13,sd+8):1,wr=(1-thin*.85)*ss(0,.06,u)*(o.bulb?ss(1,.9,u)*.6+.4:ss(1,.9,u));
      for(let k=0;k<NR;k++){const t=k/NR,th=t*Math.PI*2,c=Math.cos(th),s=Math.sin(th);
        /* たての折れひだ（細長い）＋でこぼこ＋こまかいちぢれ */
        const f1=o.bulb?1-2*Math.abs(nz(t,u,6,2.3,sd)):nz(t,u,7,2.6,sd),f2=nz(t,u,4,6,sd+1),f3=1-2*Math.abs(nz(t,u,11,11,sd+2)),w=1+wr*(.22*f1+.19*f2+.08*f3);
        const ru=r*w*(1-flat*.62),rb=r*w*(1+flat*.25)*ow,j=i*NR+k;   /* Un の向きにつぶす */
        P.copy(pts[i]).addScaledVector(Un,c*ru).addScaledVector(Bn,s*rb);pos[j*3]=P.x;pos[j*3+1]=P.y;pos[j*3+2]=P.z;
        /* 色：白っぽい膜に、桃色のむらと細い血管。底には、とりきれなかった中身が透ける。はしは血 */
        const mo=.5+.5*nz(t,u,5,7,sd+4),vs=Math.pow(Math.max(0,1-Math.abs(nz(t,u,6,5,sd+5))*5),2)*(.4+.6*mo),bl=Math.max((o.bloodA||0)*ss(.16,0,u),(o.bloodB||0)*ss(.84,1,u)),yl=o.bulb?ss(.5,.04,u)*clamp(.35+.75*nz(t,u,4,8,sd+6),0,1):0;
        let R=lerp(.95,.9,mo),G=lerp(.88,.72,mo),B=lerp(.82,.67,mo);R=lerp(R,.74,vs*.45);G=lerp(G,.34,vs*.45);B=lerp(B,.32,vs*.45);R=lerp(R,co[0],yl);G=lerp(G,co[1],yl);B=lerp(B,co[2],yl);R=lerp(R,.62,bl);G=lerp(G,.1,bl);B=lerp(B,.08,bl);
        col[j*3]=R;col[j*3+1]=G;col[j*3+2]=B;ak[j*2]=w;ak[j*2+1]=lerp(1,1.4,yl);}}
    U.uThin.value=thin;for(const k of ['position','color','aK'])geo.attributes[k].needsUpdate=true;geo.computeVertexNormals();mesh.visible=true;}
  return {mesh,mat,U,shape,hide(){mesh.visible=false;}};
}
/* 袋の太さの決まり。R＝袋の幅（半径）、neck＝穴の所の半径 */
export const sacProf={
  /* 穴につながっている：穴（u＝0）は細く、外で広がり、ピンセットの先（u＝1）へ細くなる */
  held:(R,neck)=>u=>lerp(neck,R,ss(0,.22,u))*lerp(1,.1,ss(.55,1,u)),
  /* ぜんぶ抜けた：下のはし（u＝0）が丸く閉じる */
  free:(R)=>u=>{const b=u<.3?Math.sqrt(Math.max(0,1-Math.pow(1-u/.3,2))):1;return R*b*lerp(1.05,.1,ss(.38,.96,u))+.00012;},
  /* ちぎれた切れはし：両はしが細い */
  piece:(R)=>u=>R*(.25+.75*Math.sin(Math.PI*clamp(u*1.15,0,1)))*lerp(1,.12,ss(.6,1,u))+.0001};
/* 紙の上にねかせた袋：u＝0 が底（丸いはし）、1 がピンセットでつまんでいたはし。hAt＝紙の高さ、R＝太さ、flat＝つぶれ */
export function sacLay(len,R,flat,hAt){const w=Math.min(.0205,len*.86),k=len/.025,pr=sacProf.free(R);
  return (u,o)=>{const x=(u-.5)*w,y=.0024*k*Math.sin(u*4.1+.6)-.0004*k+.0005*Math.sin(u*13)*k;return o.set(x,y,hAt(x,y)+pr(u)*(1-flat*.62)*1.05+.0001);};}
