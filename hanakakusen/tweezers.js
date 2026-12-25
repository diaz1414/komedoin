/* 鼻の角栓除去：ピンセット（2026-12-03 アップデート。ご意見箱の「ピンセット・毛抜きで抜きたい」から）
   形：先の細い、ステンレスのピンセット。2枚の刃がうしろでつながり、まんなかでひらいて、先がそろう。先は肌に平らに当たるよう、少し斜めに切ってある
   置き方：原点＝2枚の先のまんなか、+z＝肌の外向き、+x＝手もと（刃がのびる向き）。刃は肌から 約38°起きて手もとへのびる（th で変える）
   open（0＝閉じる〜1＝ひらく）で、先のすきまが 0〜2.4mm。gap で、閉じたときのすきま（つまんだ角栓の太さ）を足す */
export function createTweezers(THREE){
  const g=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:0xeef0f2,metalness:.92,roughness:.22,envMapIntensity:2.6}),grip=new THREE.MeshStandardMaterial({color:0xcfd3d6,metalness:.9,roughness:.46,envMapIntensity:2});
  const LEN=.092,TH=.00042;   /* 刃の長さ、厚み */
  /* 刃の幅（刃にそった距離 x → 幅 m）：先は細く、手もとで広い */
  const WK=.58;   /* 細さ（2026-12-04、作者の「もうちょい細く、みにくい」から。前は1） */
  const wid=x=>WK*(x<.002?.00055+x*.18:x<.03?.0009+(x-.002)*.085:.0033+Math.min(1,(x-.03)/.02)*.0013);
  /* ひらき（刃にそった距離 x → 横へのずれ m）：先はそろい、まんなかで広く、うしろでつながる */
  const spr=x=>{const t=x/LEN;return .0034*Math.sin(Math.PI*Math.min(1,t*1.02))*Math.pow(1-t,.25)*(t<.3?Math.pow(t/.3,2):1);};   /* 先の 3cm ほどは、ほぼ平行（細い先でつまむ） */
  function blade(side){const NS=40,pv=[],pi=[],pn=[];
    /* 断面：横（y）に厚み TH、縦（刃の面の中、w）に幅。4つの角を持つ平たい板 */
    for(let i=0;i<=NS;i++){const x=Math.pow(i/NS,1.4)*LEN,w=wid(x),y=side*(spr(x)+TH/2);
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pv.push(x,y+b*TH/2,a*w/2);}
    for(let i=0;i<NS;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;if(side>0)pi.push(a,c,b,b,c,d);else pi.push(a,b,c,b,d,c);}
    /* 先と手もとのふた */
    pi.push(0,1,2,0,2,3);const e=NS*4;pi.push(e,e+2,e+1,e,e+3,e+2);
    const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));gm.setIndex(pi);gm.computeVertexNormals();return gm;}
  /* 手もとの、すべり止めの刻み（刃の外側に細い帯） */
  function ridges(side){const gp=new THREE.Group();for(let i=0;i<11;i++){const x=.042+i*.0026,m=new THREE.Mesh(new THREE.BoxGeometry(.0006,.00012,wid(x)*.86),grip);m.position.set(x,side*(spr(x)+TH+.00004),0);gp.add(m);}return gp;}
  /* 刃は、うしろのつなぎ目（x＝LEN）を軸に、横へひらく。もう1つ、全体を肌から起こす角度（th）で回す */
  const tilt=new THREE.Group();g.add(tilt);const P=[];
  for(const side of [-1,1]){const piv=new THREE.Group();piv.position.set(LEN,0,0);const m=new THREE.Mesh(blade(side),steel);m.position.set(-LEN,0,0);piv.add(m);const r=ridges(side);r.position.set(-LEN,0,0);piv.add(r);tilt.add(piv);P.push({piv,side});}
  /* つなぎ目の丸み */
  {const c=new THREE.Mesh(new THREE.CylinderGeometry(.0019,.0019,.0024*WK,16,1,false,0,Math.PI),steel);c.rotation.z=Math.PI/2;c.rotation.y=Math.PI/2;c.position.set(LEN,0,0);tilt.add(c);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});
  let OPEN=1,GAP=0,THETA=.66;
  function shape(open,gap){OPEN=open;GAP=gap||0;const half=(.0012*open+GAP/2);for(const q of P){q.piv.rotation.z=-q.side*Math.atan2(half,LEN);}}
  /* 置く：p＝先のまんなか、n＝肌の外向き、hd＝手もとへ向けたい向き（肌の面にそわせて使う）、th＝肌から起こす角度 */
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  function place(p,n,hd,th){THETA=th==null?THETA:th;Z.copy(n).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);tilt.rotation.y=-THETA;}
  shape(1,0);
  return {g,place,shape,LEN,TH,wid};
}
