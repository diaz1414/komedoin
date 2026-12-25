/* 鼻の角栓除去：仕上げの化粧水のボトル（2026-12-05、枝 hanakakusen-skincare。ご意見箱の「化粧水・乳液・保湿パックでケアしたい」から）
   コットンに化粧水を注ぐときだけ出る。すりガラスのような半透明のボトルに、うすい青みの液、白いキャップと細い口。ラベル・文字・実在の商品の形はない。
   置き方（ボトルの中の座標）：原点＝口の先。+Y＝キャップのほう（立てたとき上）、ボトルの体は −Y。注ぐときは、群れ（g）を回して口を下へ向ける。
   stream(k,a,b)：口の先 a から、コットンの上 b へ落ちる細い流れ（k＝0〜1 の太さ・濃さ） */
export function createLotion(THREE){
  const g=new THREE.Group(),lath=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg);
  /* 体（すりガラス）：下は丸く、肩でしぼって首へ */
  const body=new THREE.Mesh(lath([[0,-.0415],[.0052,-.0413],[.0064,-.0406],[.0068,-.0392],[.0068,-.0135],[.0064,-.0112],[.0052,-.0097],[.0043,-.0090]]),
    new THREE.MeshStandardMaterial({color:0xe9eff3,transparent:true,opacity:.42,roughness:.16,metalness:0,envMapIntensity:1.5,depthWrite:false,side:THREE.DoubleSide}));
  /* 中の化粧水 */
  const liq=new THREE.Mesh(lath([[0,-.0405],[.0058,-.0401],[.0062,-.039],[.0062,-.016],[.0,-.016]]),
    new THREE.MeshStandardMaterial({color:0xcfe1ec,transparent:true,opacity:.36,roughness:.06,metalness:0,envMapIntensity:1.2,depthWrite:false}));
  /* キャップと細い口 */
  const capM=new THREE.MeshStandardMaterial({color:0xf2f0ea,roughness:.42,metalness:0,envMapIntensity:.9});
  const cap=new THREE.Mesh(lath([[0,-.0090],[.0043,-.0090],[.0044,-.0086],[.0044,-.0036],[.0040,-.0032],[.0016,-.0031],[.0011,-.0012],[.00065,-.0001],[0,0]]),capM);
  for(const m of [body,liq,cap]){m.frustumCulled=false;}
  liq.renderOrder=4.1;body.renderOrder=4.2;cap.renderOrder=4;
  g.add(cap,liq,body);g.visible=false;
  /* 流れ：細い筒。上の口の先から、下のコットンへ */
  const sm=new THREE.MeshStandardMaterial({color:0xdcebf3,transparent:true,opacity:0,roughness:.05,metalness:0,envMapIntensity:1.6,depthWrite:false});
  const sg=new THREE.CylinderGeometry(1,1,1,10,1,true);sg.translate(0,-.5,0);
  const stream=new THREE.Mesh(sg,sm);stream.frustumCulled=false;stream.renderOrder=4.3;stream.visible=false;
  const _d=new THREE.Vector3(),_q=new THREE.Quaternion(),_y=new THREE.Vector3(0,-1,0);
  const L={g,stream,
    show(v){g.visible=!!v;if(!v){stream.visible=false;}},
    /* k＝0 なし〜1 しっかり流れる。a＝口の先、b＝落ちる先（ワールド） */
    flow(k,a,b){if(k<=.01){stream.visible=false;return;}_d.subVectors(b,a);const len=_d.length();if(len<1e-5){stream.visible=false;return;}
      stream.visible=true;stream.position.copy(a);_q.setFromUnitVectors(_y,_d.normalize());stream.quaternion.copy(_q);const r=.00034*(.45+.55*k);stream.scale.set(r,len,r);sm.opacity=.62*Math.min(1,k*1.4);}};
  return L;
}
