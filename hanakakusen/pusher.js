/* 角栓除去（技術試作1）：コメドプッシャー（輪の側）
   形：細い柄 → くびれた首 → 先が少し曲がって、小さな輪（外の直径 約2.7mm・穴 約1.5mm）。作者の参考動画（2026-12-03、皮膚科の圧出の動画）の、輪を肌に平らに当てて押す道具
   置き方：原点＝輪のまんなか、+z＝肌の外向き、+x＝柄のほう。輪を肌に平らに当て、柄は肌から 約35°起きて手もとへのびる */
export function createPusher(THREE){
  const g=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:0xeef0f2,metalness:.92,roughness:.24,envMapIntensity:2.6});
  const RM=.00105,RT=.00032;   /* 外の直径 約2.7mm・穴 約1.5mm（2026-12-03、作者の感想で小さく。前は 4mm・2.2mm） */
  const ring=new THREE.Mesh(new THREE.TorusGeometry(RM,RT,10,36),steel);ring.scale.z=.62;g.add(ring);
  /* 首：輪のふちから、なめらかに起き上がる（だんだん太く） */
  const pts=[[RM,0,.00003],[RM+RT*1.6,0,.00009],[.0034,0,.0005],[.0062,0,.0019],[.0105,0,.0049],[.016,0,.0088],[.022,0,.013]].map(p=>new THREE.Vector3(...p)),curve=new THREE.CatmullRomCurve3(pts),SEG=28,RAD=10,pv=[],pi=[];
  const fr=curve.computeFrenetFrames(SEG,false);
  for(let i=0;i<=SEG;i++){const t=i/SEG,p=curve.getPointAt(t),r=.00019+.00101*(t*t*(3-2*t)*.75+t*.25);   /* 付け根は輪の厚みより細く、輪の中から生える（技術試作3。前は付け根の切り口が見え、輪より下に出ていた） */for(let k=0;k<RAD;k++){const a=k/RAD*Math.PI*2,c=Math.cos(a),s=Math.sin(a),N=fr.normals[i],B=fr.binormals[i];pv.push(p.x+(N.x*c+B.x*s)*r,p.y+(N.y*c+B.y*s)*r,p.z+(N.z*c+B.z*s)*r);}}
  for(let i=0;i<SEG;i++)for(let k=0;k<RAD;k++){const a=i*RAD+k,b=i*RAD+(k+1)%RAD,c=a+RAD,d=b+RAD;pi.push(a,b,c,b,d,c);}
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));ng.setIndex(pi);ng.computeVertexNormals();g.add(new THREE.Mesh(ng,steel));
  /* 柄：首の先から、同じ向きにまっすぐ。すべり止めの刻み（細い溝の輪） */
  const end=pts[pts.length-1],dir=curve.getTangentAt(1).normalize(),hl=.07,grip=new THREE.MeshStandardMaterial({color:0xd4d8db,metalness:.92,roughness:.42,envMapIntensity:2});
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
  const cone=new THREE.Mesh(new THREE.CylinderGeometry(.00185,.0012,.006,14),steel);cone.quaternion.copy(q);cone.position.copy(end).addScaledVector(dir,.003);g.add(cone);
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.00185,.00185,hl,14),grip);handle.quaternion.copy(q);handle.position.copy(end).addScaledVector(dir,.006+hl/2);g.add(handle);
  for(let i=0;i<9;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.00187,.00012,5,14),steel);r.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2));r.position.copy(end).addScaledVector(dir,.016+i*.0026);g.add(r);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.renderOrder=3;}});
  /* 置く：p＝輪のまんなか、n＝肌の外向き、hd＝柄を向けたい向き（肌の面にそわせて使う） */
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  function place(p,n,hd){Z.copy(n).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);}
  return {g,place,RIN:RM-RT,ROUT:RM+RT};
}
