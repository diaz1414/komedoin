/* 共通の頭：アイメイクの room.js を写したもの（2026-11-25、本番 main のコミット 812a36c）。
   新しい頭は /eyemake/ を読まない（アイメイクを直しても、こちらは変わらない）。アイメイクの改良を入れたいときは、手で持ってくる。 */
/* 眉毛サロン：光と、顔のまわりの布（ターバン・ベッドのタオル・首もとのタオル）。背景なので、形と色だけ */
export function createRoom(THREE,renderer,face){
const {F,C}=face,{RX,RY,RZ,WID}=C,PI=Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const g=new THREE.Group();
/* 映りこみ用の部屋：暗めの壁、上の四角い照明、カメラのまわりのリングライト（ワックスと毛抜きに輪が映る） */
function envTex(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#a59d90');gr.addColorStop(.45,'#8d857a');gr.addColorStop(.6,'#7a7369');gr.addColorStop(1,'#615a52');x.fillStyle=gr;x.fillRect(0,0,512,256);
  x.fillStyle='#fff8ee';x.shadowColor='#fff8ee';x.shadowBlur=14;x.fillRect(.81*512-44,76-20,88,40);x.fillRect(.6*512-22,92-14,44,28);x.shadowBlur=0;
  x.strokeStyle='#ffffff';x.lineWidth=5;x.shadowColor='#fff';x.shadowBlur=4;x.beginPath();x.arc(.75*512,128,15,0,7);x.stroke();
  const t=new THREE.Texture(x.getImageData(0,0,512,256));t.needsUpdate=true;t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;return t;}   /* 画素から作る（2026-12-01）：戻ったときに作りなおす元の絵。canvas の中身が消えていても作りなおせるように */
const envSrc=envTex(),pm=new THREE.PMREMGenerator(renderer);let envRT=pm.fromEquirectangular(envSrc);const env=envRT.texture;pm.dispose();
/* WebGL がなくなって戻ったとき（2026-12-01）：映りこみの絵（envRT）は GPU で作った絵なので、中身が消えたまま戻る（前は映りこみと、まわりからの光が消えて、顔が暗くなっていた）。
   新しく作って R.env を差しかえる。呼んだ側は scene.environment を R.env にしなおす（同じ入れ物に描きなおす形は、three r170 では途中の絵がなくて描けなかった） */
const restoreEnv=()=>{const p=new THREE.PMREMGenerator(renderer),rt=p.fromEquirectangular(envSrc);p.dispose();envRT=rt;R.env=rt.texture;return R.env;};   /* 古い入れ物は消さない（なくなった WebGL の物なので、消そうとすると警告が出る） */

const key=new THREE.DirectionalLight('#fffaf3',2.6);key.position.set(-.3,.42,.66);key.target.position.set(0,0,.05);key.castShadow=true;
{const s=key.shadow;s.mapSize.set(1024,1024);s.camera.left=-.17;s.camera.right=.17;s.camera.top=.19;s.camera.bottom=-.19;s.camera.near=.2;s.camera.far=1.3;s.bias=-.0005;s.normalBias=.0012;s.radius=7;}
const hemi=new THREE.HemisphereLight('#fff9f3','#c9c6c2',.52);g.add(key,key.target,hemi);
/* パイル地（タオル）のくり返しの絵 */
function terry(){const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,S,S);let s=77;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<2600;i++){const px=r()*S,py=r()*S,rad=1+r()*1.6,v=r();for(const ox of [-S,0,S])for(const oy of [-S,0,S]){x.fillStyle=`rgba(${v>.5?255:0},${v>.5?255:0},${v>.5?255:0},${.12+r()*.2})`;x.beginPath();x.arc(px+ox,py+oy,rad,0,7);x.fill();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const TB=terry();
const cloth=(col,rep)=>{const b=TB.clone();b.repeat.set(rep,rep);b.needsUpdate=true;return new THREE.MeshStandardMaterial({color:col,roughness:.96,bumpMap:b,bumpScale:.0009,envMapIntensity:.25,side:THREE.DoubleSide});};
/* ターバン：髪と耳をまとめるタオル。顔のところだけ開いていて、ふちは丸く巻いてある */
{const YT=.073,YC=.016,PW=2.7,pos=[],uv=[],idx=[],NR=96,NC=30;
  const wOut=y=>y>=0?RX*Math.sqrt(Math.max(0,1-(y/RY)**2)):Math.max(WID(face.toP(y)),.03);
  const open=y=>{if(y>=YT)return 0;const side=wOut(Math.min(y,YC))*.925;return y>=YC?side*Math.pow(Math.max(0,1-Math.pow((y-YC)/(YT-YC),PW)),1/PW):side;};
  for(const sg of [-1,1]){const o0=pos.length/3;
    for(let j=0;j<=NR;j++){const y=j<=34?RY*Math.cos(lerp(.03,PI/2,j/34)):lerp(0,-.125,(j-34)/(NR-34)),ow=open(y),wo=wOut(y);
      for(let i=0;i<=NC;i++){const u=i/NC,ax=lerp(ow,wo,Math.sin(u*PI/2)),x=sg*ax;
        let d=ax-ow;if(y>YC){const q=Math.pow(Math.pow(ax/(wOut(YC)*.925),PW)+Math.pow(Math.max(0,(y-YC)/(YT-YC)),PW),1/PW);d=Math.max(0,(q-1)*.055);}   // 開いたふちからの距離
        const zf=ax<wo*.995?F(x,y):0,fold=.0015*Math.sin(x*60+y*45)+.0009*Math.sin(x*160-y*120+1);
        const thick=.0012+.0105*sstep(0,.008,d)-.003*sstep(.008,.024,d)+fold*sstep(.008,.03,d);
        const nx=x/(RX*RX),ny=y/(RY*RY)*.5,nz=Math.max(zf,0)/(RZ*RZ),l=Math.hypot(nx,ny,nz)||1;pos.push(x+nx/l*thick,y+ny/l*thick,zf+nz/l*thick);uv.push(x*9,y*9);}}
    for(let j=0;j<NR;j++)for(let i=0;i<NC;i++){const a=o0+j*(NC+1)+i,b=a+NC+1;if(sg>0)idx.push(a,b,a+1,b,b+1,a+1);else idx.push(a,a+1,b,b,a+1,b+1);}}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(idx);ge.computeVertexNormals();
  const m=new THREE.Mesh(ge,cloth('#efebe3',1));m.castShadow=true;m.receiveShadow=true;g.add(m);}
/* ベッドのタオル（頭のうしろ）と、首もとのタオル */
{const ge=new THREE.PlaneGeometry(.9,1.1,60,70),p=ge.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=Math.hypot(x/.11,(y-.01)/.14);p.setZ(i,-.03-.035*Math.exp(-d*d)+.006*Math.sin(x*23+y*7)*Math.cos(y*17)+.004*Math.sin(x*61+1.3));}
  ge.computeVertexNormals();const m=new THREE.Mesh(ge,cloth('#d9d3c7',34));m.receiveShadow=true;g.add(m);}
{const ge=new THREE.PlaneGeometry(.7,.36,50,30),p=ge.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),top=.18-y;   // top：上のふちからの距離
    const z=.0+.082*sstep(-.01,.045,top)-.015*sstep(.06,.3,top)-.9*x*x+.003*Math.sin(x*37+y*9)+.002*Math.sin(x*90);p.setZ(i,z);p.setY(i,y+.012*Math.cos(x*14)*Math.exp(-x*x/.01));}
  ge.translate(0,-.117-.18,0);ge.computeVertexNormals();const m=new THREE.Mesh(ge,cloth('#ebe6dc',26));m.castShadow=true;m.receiveShadow=true;g.add(m);}
const R={g,env,key,hemi,restoreEnv};return R;
}
