/* 鼻の角栓除去：吸引器（2026-12-07、技術試作1。ご意見箱でいちばん多い道具の声・22人）
   形：エステの毛穴吸引のような、先が丸い透明なノズル（ガラスの管）。作者の参考動画（2026-12-07、指でつまんだ透明な短い管を小鼻のわきに当てる動画）の、
       管ごしに肌が見え、吸われた白い角栓が先のふちの内側にたまって見える、あの管。手もとに小さい透明なタンク（カップ）、その先が白い本体。実在の商品の形・ロゴはない
   置き方：原点＝ノズルの先のまんなか（肌に当たる丸いふちの中心）、+z＝肌の外向き、+x＝手もと。先の 4mm は肌にまっすぐ立ち、そこから手もとへ曲がる
   ガラスは、ふちほど濃く見える（見る向きと面の向きで濃さを決める）だけの軽い材質。映りこみの計算・うしろを描き直す処理（transmission）は使わない＝重くしない
   管の中の道：path(t,out)。t＝0 が先のふち・1 が管の終わり。吸われた角栓を、この道にそって main.js が動かす
   タンクの中：タンクの座標（x＝タンクの軸にそって 0〜TL、y・z＝軸からの横のずれ）。fromTank・toTankDir・fromTankDir。たまった角栓の山は main.js（sucTank）が、重力の向きへ寄せる */
/* ノズルの大きさ（2026-12-09、吸引器パワーアップ。ご意見箱の「ノズルの大きさを変えたい」と、作者の「超特大バージョン」）。nz＝0 細い｜1 ふつう｜2 特大。
   ふつう（1）は前とまったく同じ形・同じ数字（ri・ro・管の道・タンク）。細い＝先が細いガラスの管（小鼻のくぼみ向き）、手もとへ行くほどふつうの太さにもどる。
   特大＝口の大きいガラスのカップ（外の直径 約2.1cm）。先はまっすぐ高く立ち、つり鐘の形にしぼんでから、ふつうの管になる。タンク・本体もひとまわり大きい（k） */
export const NZ=[{ri:.0021,ro:.0027,k:1,tp:[.55,.95]},{ri:.0034,ro:.0041,k:1},{ri:.0092,ro:.0106,k:1.3,tp:[.1,.5],tall:1,gl:[.028,.62,3.4]}];   /* gl＝特大のガラスの濃さ（uA・uF・uPow）。大きくて薄いと見えないので、ふつうより少しだけ濃く */
export function createSuction(THREE,nz=1){
  const g=new THREE.Group(),V3=THREE.Vector3,NS=NZ[nz]||NZ[1],K=NS.k;
  const RI=NS.ri,RO=NS.ro,LIP=(RO-RI)/2;   /* ノズルの内の半径・外の半径（外の直径 約8.2mm。2026-12-07 作者の希望で約7mmから少し太く。参考動画の管は約1cm） */
  const GL=NS.gl||[.008,.4,4.4],glassU={uTint:{value:new THREE.Color(0xf4fbfc)},uA:{value:GL[0]},uF:{value:GL[1]},uPow:{value:GL[2]},uGlow:{value:0}};
  const glass=new THREE.ShaderMaterial({uniforms:glassU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uTint;uniform float uA,uF,uPow,uGlow;varying vec3 vN,vV;
      void main(){vec3 v=normalize(vV),n=normalize(vN);if(dot(n,v)<0.)n=-n;float f=pow(1.-dot(n,v),uPow);
        vec3 l1=normalize(vec3(.35,.8,.5)),l2=normalize(vec3(-.6,.25,.75));
        float s=pow(max(dot(reflect(-l1,n),v),0.),110.)*.9+pow(max(dot(reflect(-l2,n),v),0.),46.)*.35;
        vec3 col=mix(uTint,vec3(1.),f*.85)+s+uGlow*vec3(.02,.03,.03);gl_FragColor=vec4(col,clamp(uA+f*uF+s,0.,.96));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const TR=.0068*K,TL=.017*K,T0=.0027*K;   /* タンクの半径・長さ・はじまり（管の終わりから） */
  const whiteD=new THREE.MeshStandardMaterial({color:0xf3f1ec,metalness:0,roughness:.34,envMapIntensity:1.6,side:THREE.DoubleSide}),grey=new THREE.MeshStandardMaterial({color:0xb9bdc0,metalness:.75,roughness:.3,envMapIntensity:2.4});
  /* 管のまんなかの線：先はまっすぐ立ち、手もとへ曲がる */
  const pts=(NS.tall?[[0,0,LIP],[0,0,.0085],[.0011,0,.0135],[.0042,0,.0185],[.0098,0,.0232],[.0158,0,.0262]]:[[0,0,LIP],[0,0,.0036],[.0015,0,.0074],[.005,0,.012],[.0096,0,.0166]]).map(p=>new V3(...p)),curve=new THREE.CatmullRomCurve3(pts,false,'centripetal');
  const SEG=NS.tall?40:30,RAD=NS.tall?44:22,fr=curve.computeFrenetFrames(SEG,false);
  function tube(r0,rb){const pv=[],pi=[];for(let i=0;i<=SEG;i++){const p=curve.getPointAt(i/SEG),N=fr.normals[i],B=fr.binormals[i],r=NS.tp?r0+(rb-r0)*sstep(NS.tp[0],NS.tp[1],i/SEG):r0;for(let k=0;k<RAD;k++){const a=k/RAD*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pv.push(p.x+(N.x*c+B.x*s)*r,p.y+(N.y*c+B.y*s)*r,p.z+(N.z*c+B.z*s)*r);}}
    for(let i=0;i<SEG;i++)for(let k=0;k<RAD;k++){const a=i*RAD+k,b=i*RAD+(k+1)%RAD,c=a+RAD,d=b+RAD;pi.push(a,b,c,b,d,c);}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));ge.setIndex(pi);ge.computeVertexNormals();return ge;}
  function sstep(a,b,x){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}
  /* 形をまとめる：ガラス（内の管・外の管・ふち・タンク・タンクの底）で1回、白（受け口・本体）で1回、金具で1回、灯りで1回＝描くのは4回 */
  const end=pts[pts.length-1].clone(),dir=curve.getTangentAt(1).normalize(),q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),dir),_m=new THREE.Matrix4(),_s=new V3(1,1,1);
  const at0=(ge,x,y,z)=>ge.applyMatrix4(_m.makeTranslation(x,y,z)),along=(ge,d)=>ge.applyMatrix4(_m.compose(end.clone().addScaledVector(dir,d),q,_s));
  function merge(list){const P=[],N=[];for(const g0 of list){const ge=g0.index?g0.toNonIndexed():g0;ge.computeVertexNormals();P.push(...ge.attributes.position.array);N.push(...ge.attributes.normal.array);}
    const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return o;}
  const tank=new THREE.Mesh(merge([tube(RI,.0034),tube(RO,.0041),at0(new THREE.TorusGeometry((RO+RI)/2,LIP,8,RAD),0,0,LIP),along(new THREE.CylinderGeometry(TR,TR,TL,28,1,true),T0+TL/2),along(new THREE.CircleGeometry(TR,28).rotateX(Math.PI/2),T0)]),glass);
  const BL=.085;   /* 管とタンクをつなぐ白い受け口（中が見えるように、ふたはしない）と、白い本体 */
  /* 2026-12-08：「取り出す」（ガラスの頭＝ノズルとタンクを本体から外す）のため、白い所を2つに分けた：受け口（ガラスの側に残る）と本体（body。金具・灯りといっしょに外れる）。描くのは1回ふえて5回 */
  const body=new THREE.Group();
  g.add(tank,new THREE.Mesh(along(new THREE.CylinderGeometry(TR,.0041,.0028*K,RAD,1,true),.0013*K),whiteD),body);
  body.add(new THREE.Mesh(merge([along(new THREE.CylinderGeometry(.0082*K,TR+.0004,.012*K,28),T0+TL+.0082*K),along(new THREE.CylinderGeometry(.0082*K,.0074*K,BL,28),T0+TL+.0142*K+BL/2)]),whiteD),
    new THREE.Mesh(along(new THREE.CylinderGeometry(TR+.0006,TR+.0006,.0022*K,28),T0+TL+.0011*K),grey));
  /* 動いているしるしの、小さな灯り（本体のこちら側） */
  const ledM=new THREE.MeshBasicMaterial({color:0x9fb3b0}),led=new THREE.Mesh(new THREE.CircleGeometry(.0011*K,14),ledM);
  {const side=new V3(0,0,1).addScaledVector(dir,-dir.z).normalize();led.position.copy(end).addScaledVector(dir,T0+TL+.021*K).addScaledVector(side,.00826*K);led.quaternion.setFromUnitVectors(new V3(0,0,1),side);body.add(led);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=m.material===glass?6:3;m.frustumCulled=false;}});g.visible=false;
  const X=new V3(),Y=new V3(),Z=new V3(),M=new THREE.Matrix4(),_p=new V3();
  /* 置く：p＝先のふちのまんなか（肌の上）、n＝肌の外向き、hd＝手もとを向けたい向き */
  function place(p,n,hd){Z.copy(n).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);g.updateMatrixWorld(true);}
  /* 管の中の道（ワールドの座標）。t＝0 先のふち〜1 管の終わり〜1.25 タンクの中 */
  function path(t,out){if(t<=1)curve.getPointAt(Math.max(0,t),_p);else _p.copy(end).addScaledVector(dir,(t-1)*.03);return out.copy(_p).applyMatrix4(g.matrixWorld);}
  function axis(t,out){curve.getTangentAt(Math.min(1,Math.max(0,t)),_p);return out.copy(_p).transformDirection(g.matrixWorld);}
  /* タンクの座標 */
  const tO=end.clone().addScaledVector(dir,T0),tB=new V3(0,1,0),tC=new V3().crossVectors(dir,tB).normalize(),_q=new THREE.Quaternion();
  function fromTank(x,y,z,out){return out.copy(tO).addScaledVector(dir,x).addScaledVector(tB,y).addScaledVector(tC,z).applyMatrix4(g.matrixWorld);}
  function fromTankDir(x,y,z,out){return out.set(0,0,0).addScaledVector(dir,x).addScaledVector(tB,y).addScaledVector(tC,z).transformDirection(g.matrixWorld);}
  function toTankDir(w,out){_q.copy(g.quaternion).invert();_p.copy(w).applyQuaternion(_q);return out.set(_p.dot(dir),_p.dot(tB),_p.dot(tC));}
  /* 見せ場・写真用：タンクのまんなか。x＝横・y＝タンクの軸（手もとが上）・z＝こちら */
  const tankC=new THREE.Object3D();tankC.position.copy(tO).addScaledVector(dir,TL/2);tankC.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tB,dir,new V3().crossVectors(tB,dir)));g.add(tankC);
  function setOn(k){ledM.color.setRGB(.62+.1*k,.7+.3*k,.69+.25*k);glassU.uGlow.value=k;}
  /* 取り出す：本体を、タンクの軸にそって手もとへ d だけずらす（ローカル。0 でもどる） */
  /* 外したタンクの口のふち（うすい白い輪）。外しているあいだだけ見せる（ふだんは描かない） */
  const rim=new THREE.Mesh(along(new THREE.TorusGeometry(TR,.00032,6,40).rotateX(Math.PI/2),T0+TL),whiteD);rim.visible=false;rim.castShadow=rim.receiveShadow=false;rim.renderOrder=3;rim.frustumCulled=false;g.add(rim);
  function detach(d){body.position.copy(dir).multiplyScalar(d);rim.visible=d>0;}
  /* 粉瘤の中身（cystsuck.js、2026-12-22）が、管とタンクの中の場所を読むためのもの（ノズルの中の座標のまま）。inR(u)＝管の内側の半径（u＝0 先〜1 終わり） */
  const inner={curve,end,dir,T0,tB,tC,LIP,TR,TL,K,inR:u=>NS.tp?RI+(.0034-RI)*sstep(NS.tp[0],NS.tp[1],u):RI};
  return {g,place,path,axis,setOn,RI,RO,nz,glass,tank,TR,TL,fromTank,fromTankDir,toTankDir,tankC,body,detach,dir,inner};
}
