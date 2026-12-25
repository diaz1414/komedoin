/* 鼻の角栓除去：指の道具の手袋の手（2026-12-11、粉瘤摘出の public/funryu/hand.js の写し。形 hand_press.bin も同じもの。直すときは粉瘤摘出の枝と作者に相談）
   粉瘤摘出：手袋をした手（人さし指の腹で押す手）
   形は tools/handlab/hand.js のポーズ press を、tools/funryu/bake_hand.mjs で前もって作ったもの（hand_press.bin。ハンガー掛けの手と同じ作り方）。
   置き方（指の座標）：原点＝指の腹が肌にふれる点、+Z＝肌の外向き、+X＝手首のほう（肌の面にそって）。指は肌から RISE だけ起きている。
   右手。左手は Y を裏返して作る。手袋は、参考動画と同じ、うすいクリーム色のラテックス（肌が少し透ける） */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const RISE=48*Math.PI/180;

/* 形を読む（public/hanger/skin.js の loadHand と同じ入れ物） */
export async function loadHandBin(url){
  const res=await fetch(url);if(!res.ok)throw new Error('hand '+res.status);const buf=await res.arrayBuffer(),head=new Float32Array(buf,0,8),n=head[0],ni=head[1],lo=[head[2],head[3],head[4]],hi=[head[5],head[6],head[7]];let o=32;
  const take=(C,len)=>{const a=new C(buf,o,len);o+=a.byteLength;o+=(4-(o%4))%4;return a;};
  const qp=take(Uint16Array,n*3),qn=take(Int8Array,n*3),qc=take(Uint8Array,n*3),qi=take(Uint8Array,n*4),idx=take(n<65536?Uint16Array:Uint32Array,ni);
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),inf=new Float32Array(n*4);
  for(let i=0;i<n;i++){for(let a=0;a<3;a++){pos[3*i+a]=lo[a]+(qp[3*i+a]/65535)*(hi[a]-lo[a]);nor[3*i+a]=qn[3*i+a]/127;col[3*i+a]=qc[3*i+a]/255;}
    inf[4*i]=qi[4*i]/255*9;inf[4*i+1]=qi[4*i+1]/255*2-1;inf[4*i+2]=qi[4*i+2]/255;inf[4*i+3]=qi[4*i+3]/255;}
  return {pos,nor,col,inf,idx:new Uint32Array(idx)};}

/* 手袋の材質：もとの肌の色（点の色。指のあいだの影が入っている）から、明るさだけを取って、手袋の色にかける。肌の色を少しだけ透かす。
   関節のしわは、手袋のしわとして、手のひらの側にも甲の側にも出す。つめは、うっすら形が分かるくらい */
function gloveMaterial(THREE){
  const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.4,metalness:0,specularIntensity:.6,clearcoat:.28,clearcoatRoughness:.42,sheen:.2,sheenColor:new THREE.Color(0xfff4e6),sheenRoughness:.5,envMapIntensity:.8,transparent:true,opacity:1});
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aInfo;\nvarying vec4 vInfo;\nvarying vec3 vObj;').replace('#include <begin_vertex>','#include <begin_vertex>\nvInfo=aInfo;vObj=position*1000.;');
    const lights=THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      `float nlr=dot(geometryNormal,directLight.direction);vec3 wrapNL=clamp((vec3(nlr)+vec3(.16,.1,.07))/(vec3(1.)+vec3(.16,.1,.07)),0.,1.);reflectedLight.directDiffuse+=wrapNL*directLight.color*BRDF_Lambert(material.diffuseColor);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vInfo;varying vec3 vObj;
float gh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <lights_physical_pars_fragment>',lights)
      .replace('#include <color_fragment>',`#include <color_fragment>
	{float jd=vInfo.x,side=vInfo.y,nail=clamp(vInfo.z,0.,1.);
		vec3 sk=diffuseColor.rgb;float l=dot(sk,vec3(.33,.5,.17)),ao=clamp(l/.42,0.,1.12);
		vec3 gl=pow(vec3(.9,.79,.68),vec3(2.2));   /* ラテックスの色（参考動画の、肌色に近いベージュ。sRGB で書いて 2.2 乗） */
		ao=pow(ao,1.35);vec3 c=mix(gl*(.12+.88*ao),sk*1.05,.3);
		/* 関節のしわ（手袋がよる）。手のひらの側は2本の線、甲の側はこまかい線 */
		float palmSide=smoothstep(-.1,-.5,side),backSide=smoothstep(.2,.65,side);
		float cr=exp(-pow((jd-.12)/.04,2.))+.7*exp(-pow((jd-.3)/.035,2.));c*=1.-.2*cr*palmSide;
		float wr=(.5+.5*sin(jd*40.))*exp(-pow(jd/.5,2.));c*=1.-.3*wr*backSide;float wr2=(.5+.5*sin(jd*26.+1.))*exp(-pow(jd/.42,2.));c*=1.-.14*wr2*(1.-backSide)*(1.-palmSide);
		/* 手袋のこまかいむら・たるみ */
		float nz=gn(vObj*.9)*.6+gn(vObj*2.6)*.4;c*=.94+.1*nz;
		/* つめ：うっすら白く */
		c=mix(c,c*vec3(1.1,1.03,1.02)+.02,nail*.6);c*=1.-.22*nail*(1.-smoothstep(0.,.3,nail));
		diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
	roughnessFactor=mix(roughnessFactor,.22,clamp(vInfo.z,0.,1.)*.8);roughnessFactor=mix(roughnessFactor,.55,smoothstep(.3,.8,vInfo.y)*exp(-pow(vInfo.x/.5,2.)));`);};
  return m;}

/* 手を1つ作る。mirror＝左手。返り：{g, mat, place, under, samples, RY, RZ, rise, setVis}（tools.js の createFinger と同じ使い方） */
export function createHand(THREE,src,mirror){
  const n=src.pos.length/3,pos=new Float32Array(src.pos),nor=new Float32Array(src.nor),idx=new Uint32Array(src.idx);
  if(mirror){for(let i=0;i<n;i++){pos[3*i+1]=-pos[3*i+1];nor[3*i+1]=-nor[3*i+1];}for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(src.col,3));geo.setAttribute('aInfo',new THREE.BufferAttribute(src.inf,4));
  geo.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(idx):idx,1));geo.computeBoundingSphere();
  const mat=gloveMaterial(THREE),mesh=new THREE.Mesh(geo,mat);mesh.renderOrder=3;mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;const g=new THREE.Group();g.add(mesh);g.visible=false;
  /* 手の下の面の高さ（指の腹のまわり。1mm のます）。めりこみの確かめに使う */
  const UC=.001,UX0=-.008,UY0=-.026,UNX=58,UNY=53,UG=new Float32Array(UNX*UNY).fill(1);
  for(let i=0;i<n;i++){const a=Math.round((pos[3*i]-UX0)/UC),b=Math.round((pos[3*i+1]-UY0)/UC);if(a>=0&&a<UNX&&b>=0&&b<UNY&&pos[3*i+2]<UG[b*UNX+a])UG[b*UNX+a]=pos[3*i+2];}
  const under=(x,y)=>{const a=Math.round((x-UX0)/UC),b=Math.round((y-UY0)/UC);return a>=0&&a<UNX&&b>=0&&b<UNY?UG[b*UNX+a]:1;};
  /* 確かめる点：肌に近い所（高さ 22mm まで）を、指先は 1mm おき、ほかは 2mm おき */
  const samples=[];for(let b=0;b<UNY;b++)for(let a=0;a<UNX;a++){const z=UG[b*UNX+a];if(z>.022)continue;const x=UX0+a*UC,y=UY0+b*UC,near=x<.012&&Math.abs(y)<.009;if(!near&&((a&1)||(b&1)))continue;samples.push([x,y]);}
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  function place(p,nrm,hd){Z.copy(nrm).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);}
  return {g,mat,place,under,samples,RY:.0053,RZ:.0045,rise:RISE,hand:true,mirror:!!mirror,setVis(v){mat.opacity=clamp(v,0,1);g.visible=v>.02;}};
}
