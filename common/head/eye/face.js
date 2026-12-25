/* 共通の頭：アイメイクの face.js を写したもの（2026-11-25、本番 main のコミット 812a36c）。
   新しい頭は /eyemake/ を読まない（アイメイクを直しても、こちらは変わらない）。アイメイクの改良を入れたいときは、手で持ってくる。 */
/* 眉毛サロン：部長の顔（アップ用）。形は部長と峠リマスターの head.js（faceF）と同じ人。
   アップに耐えるように作り直したところ：
   - 網の目を約1mmに（リマスターは約2.7mm）。目は閉じた形（サロンのベッドで目を閉じている）
   - 肌は「色の絵」「高さの絵（しわ・まぶたの線）」「毛穴のタイル」「ひげのそりあと（その場で点を打つ）」を重ねる
   - 抜く・剥がすときの肌の引っぱられ、まぶたのぴくつきは、頂点シェーダーで形を動かす（毛の根元も同じ式で動く）
   座標：頭のまんなかが原点、x 画面の右、y 上、z 手前（顔の正面は +z）。単位は m */
/* えらぶ所（pick.js）の「目頭の先」「目尻の先」のボタン（2026-11-23〜）：[横 mm, 高さ mm]。先頭（null）＝そのまま。数字は作者が見比べの画像を見て決めた。
   目頭の先：のばす（鼻の側へ2・下へ1）。目尻の先：のばす（外へ1.5）／下げる（外へ1.5・下へ2）／上げる（外へ1.5・上へ2）。
   顔を作る前に決めるので（閉じた目も変わる）、main.js が読んで createFace の corner に入れる。どれも CORNER_RANGE の中 */
export const CORNER_IN=[null,[2,-1]],CORNER_OUT=[null,[1.5,0],[1.5,-2],[1.5,2]];
export function createFace(THREE,{aniso=4,who='boss',look='',corner=null,cornerLive=false,depth=0,bone=null,lensCol=null,pos=null}={}){
const PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
let _s=0x51A7E;const rr=(a=0,b=1)=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+((t^t>>>14)>>>0)/4294967296*(b-a);};
const seed=s=>{_s=s;};
const interp=pts=>x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)],w=p2[0]-p1[0],t=clamp((x-p1[0])/w,0,1);
  const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*w,m2=(p3[1]-p1[1])/(p3[0]-p1[0])*w,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2;};
const smax=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return lerp(a,b,h)+k*h*(1-h);};

/* 先輩（試作9）：20代なかばの女性。すっぴんで来店。奥二重・逆さぎみのまつげ・低めの平行眉（眉とまつげは hairs.js）。
   観察して決めた形の決まり（資料はプロジェクトの「まつげサロン_試作9.md」）：
   - 男性の顔とくらべて、あごが細く小さい・眉の骨の出っぱりが小さい・鼻が小さく低い・ほおが丸い・くちびるに厚みがある。顔そのものも少し小さい
   - 奥二重は、つくりは二重と同じ。二重の線がきわに近いか、まぶたに厚みがあって、目を開けると線の上の皮ふがきわにかぶさる。目尻の側だけ、線が少し見える
   - ひげの青み・そりあとはない。毛穴は小さく、きめが細かい。くちびるとほおに血色 */
const SENPAI={A:{nl:.05,bag:.05,jowl:0,hollow:0,lip:1.06,cheek:1,brow:-4.6,sock:.4},base:[239,210,197],d:.3,wr:0,under:.1,naso:.04,spot:0,beard:0,lip:[205,130,130],lipA:.5,
  shape:{rx:.0735,yk:.87,side:[1.5,.8],widl:[[-.118,0],[-.1168,.0075],[-.114,.015],[-.108,.024],[-.098,.0335],[-.084,.0445],[-.064,.0565],[-.04,.066],[-.018,.0715],[0,.0735]],
    extra:[[0,.016,.012,.008,-.0009],[0,.006,.009,.014,-.002],[0,.021,.06,.011,-.0022],[0,.05,.05,.026,.0016],[.058,-.047,.018,.03,.0022],[.0322,.0088,.0145,.0045,.0006],[.045,-.036,.022,.02,.0018],[.05,-.064,.02,.022,.002],[0,-.104,.016,.011,-.0042],[0,-.1045,.012,.0095,.005],[0,-.087,.018,.006,.001]]},
  nose:{ax:.0142,asx:.0054,aamp:.0054,tipA:.0028,tipS:.0076,tipY:-.036,nx:.0079,nsx:.0031,wide:.84,high:.76},
  mouth:{mw:.0218,up:1.1,lo:1.16,phil:.85,dy:.0015,droop:-.0006,taper:.5},
  eye:{hU:.0044,hL:.0043,pt:.0011,pt2:.0017,iris:[50,30,18]},
  fold:{c0:.0024,c1:.0032,bulge:.0007,bw:.0035,line:1},
  skin:{pore:.5,detail:.78,rosy:1.2,nostril:.7,mole:[[.041,-.0262,.00085,.7]]}};
/* お客さまごとの決まり（2026-11-20：作者の「黒いし汚い」から、部長の肌を白くきれいにし、新卒も選べるようにした）
   A＝形の年齢（リマスターと同じ）／base＝肌の地の色／d＝くすみ・赤み・色むらの濃さ／wr＝しわ／spot＝しみの数／beard＝ひげの青みとそりあと
   試作9（2026-11-21、先輩）：顔の形・二重の線・肌のきめも、お客さまごとに持てるようにした。なにも書かなければ、今までの新卒・部長の値（前の版と同じ絵になることを tools/matsuge/regress.py で確かめた）
   shape＝{rx 顔の幅の半分, widl あごの輪かく, yk 顔の下半分の縮み, extra 形に足すふくらみ・へこみ [x, y, 横の広がり, 縦の広がり, 高さ]}
   fold＝二重の線 {c0・c1 閉じたまぶたの線からの高さ（目頭・目尻／まんなかで足す分）, bulge・bw 開けたとき、線の上の皮ふが前へかぶさる量と広がり, line 閉じたときの線の濃さ}
   eye.pt＝開けたときに見える二重の幅（マイナス＝皮ふがきわにかぶさる＝奥二重）。eye.pt2＝目尻の側の幅（書かなければ pt と同じ）
   skin＝{pore 目立つ毛穴の濃さ, detail きめの深さ, rosy ほおの血色, mole ほくろ [[x, y, 大きさ, 濃さ]…]} */
const BOSS_BASE=[210,174,151],BOSS_LIP=[158,104,98],BOSS_NOSE={ax:.0181,asx:.0072,aamp:.0088,tipA:.0062,tipS:.0104,tipY:-.0396,nx:.0101,nsx:.0044,wide:1.2,hump:.0013},BOSS_MOUTH={mw:.0278,up:.62,lo:1.12,droop:.002,phil:1.6,dy:-.0017};
const WHO={boss:{A:{nl:1,bag:1,jowl:1,hollow:1,lip:.82,cheek:0,brow:1,sock:1},base:BOSS_BASE,d:.5,wr:.8,under:.7,naso:.8,spot:7,beard:.5,lip:BOSS_LIP,
    nose:BOSS_NOSE,mouth:BOSS_MOUTH,eye:{hU:.0038,hL:.0041,pt:.0016,iris:[52,32,19]},skin:{mole:[[-.0415,-.0405,.00125,.85],[.052,-.071,.0009,.6]]}},
  shin:{A:{nl:.15,bag:.1,jowl:0,hollow:0,lip:1,cheek:1,brow:-2.2,sock:.6},base:[232,201,183],d:.36,wr:0,under:.2,naso:.12,spot:0,beard:.26,lip:[184,118,112],
    eye:{hU:.0044,hL:.0043,pt:.0009,iris:[46,28,17]}},
  senpai:SENPAI};
/* 目もとの直しのもと（2026-11-22、遊んだ方からの案）。はじめは先輩だけの「新しい目」（黒目＝水光カラコン＋涙袋・二重のかげ＋上まぶたの丸み・目頭・目尻）として作り、同じ日に、3人ともえらべる3つの項目（下）に分けた。
   はじめの「カラコンの先輩」は {iris:'brown',bag:2,shape:1} と同じ絵（tools/matsuge/eyeshot.py で1点ずつ同じことを確かめた）
   - 涙袋：下まぶたのきわの 2.4mm 下（bagY・bagW）に、ふくらみの明るい帯。その下 5.3mm（bagD・bagDW）にうすいかげ。目頭・目尻へ向かって消える
   - 二重の線のすぐ上を、少し暗くする（すぐ上が明るいと、線がぼやけて、すっきりした二重に見えない）
   - arch…黒目の上で、上まぶたのふちを少し高く・丸く／inK・inA・inD・inT…目頭の立ち上がりと切れこみ／gl・glT・glW…下まぶたの目尻側を下げる。eyes.js の yU・yL も同じ式 */
/* えらべる目（2026-11-22〜、作者の希望：目の色・目もとを、遊ぶ人がえらべるように。3人共通）。look＝{iris,bag,shape}。**なにもえらばなければ、今までと同じ絵・同じ数字**
   IRIS…黒目（none＝裸眼。ほかはカラコン：色のついた所 lens とふち rim だけちがう）／LIDS…涙袋とかげの濃さ [明るい帯, その下のかげ, 二重の上のかげ]（0 なし・1 うすい・2 はっきり）／SHAPES…目の形（0 そのまま・1 ぱっちり＝上まぶたの丸み＋目頭＋目尻）
   色（黒目・かげ）はまつげに関係しない。形は openMap が変わるので、まつげの根元もいっしょに動く。その場で変えるときは setLook（下） */
const LENS0={ir:.0067,pu:.00182,nr:.00585,hole:.003,nat:[52,32,20],lens:[128,104,88],rim:[44,32,28],water:1,cau:.75,glow:.42,glint:.8,gx:.0023,gy:-.0023,gs:.00042,wet:1.4};
const IRIS={none:null,brown:LENS0,gray:Object.assign({},LENS0,{lens:[124,128,134],rim:[38,40,48]}),olive:Object.assign({},LENS0,{lens:[122,122,86],rim:[42,42,30]}),choco:Object.assign({},LENS0,{lens:[92,60,44],rim:[30,20,18],water:.8}),
  /* 2026-11-24 夜、ご意見箱の声（黒コン・大きい黒・太いふちのピンク・ブルー）から。rw＝ふちの太さ（0 で今までどおり）。数字は Claude の下書き */
  black:Object.assign({},LENS0,{ir:.0069,hole:.0027,lens:[40,32,30],rim:[14,11,11],water:.6,glow:.3}),
  bigblack:Object.assign({},LENS0,{ir:.0074,hole:.0026,lens:[34,27,26],rim:[11,9,9],water:.55,glow:.28,rw:.06}),
  pink:Object.assign({},LENS0,{lens:[204,138,152],rim:[92,42,56],water:.9,rw:.13}),
  blue:Object.assign({},LENS0,{lens:[104,136,182],rim:[30,42,72],water:.9}),
  /* 2026-11-25、ご意見箱の声（赤い瞳・パープル）から。数字は Claude の下書き */
  red:Object.assign({},LENS0,{lens:[178,56,62],rim:[72,16,24],water:.85,rw:.05}),
  purple:Object.assign({},LENS0,{lens:[146,110,182],rim:[54,34,82],water:.9}),
  /* 2026-11-26、ご意見箱の声（全眼・ふちがぼやけたもの・太ふちデカめ）から。K2。数字は Claude の下書き
     full＝全眼（白目まで色がかかる大きなレンズ。色 [r,g,b]。eyes.js は tex2 のかわりに texFull で描く。大きさ DIA・フチ RIM は変わらない）、
     fr＝全眼のレンズのふち（玉の上の半径 m。目頭・目尻のはしには、自分の白目が少しのこる）、mesh＝ひとみの所の網目の濃さ、idk＝黒目の所を暗くする分（書かなければ今までどおり .1）
     ふちの太さ・ぼかしは色ではなく「フチ」（RIMS）でどの色にもかけられる（作者の希望：デカ太フチ・フチぼかしも色を変えたい） */
  fullw:Object.assign({},LENS0,{full:[238,236,232],fr:.0116,mesh:.18,cau:0,glow:0,idk:0,glint:.5,water:0}),
  fullb:Object.assign({},LENS0,{full:[17,15,16],fr:.0116,mesh:0,cau:0,glow:0,idk:0,glint:.7,water:0}),
  /* 2026-11-27、作者の希望（ご意見箱の「カラコンの色を自由に」「全眼も白・黒のほかの色を」）：つくった色。my＝カラコン、fullmy＝全眼。色は setLensCol（下）で入れかえる。最初の色は Claude の下書き */
  my:Object.assign({},LENS0,{lens:[150,120,96],rim:[48,38,31],water:.9}),
  fullmy:Object.assign({},LENS0,{full:[196,206,224],fr:.0116,mesh:.18,cau:0,glow:0,idk:0,glint:.55,water:0})};
/* つくった色を入れる（hex '#rrggbb'）。カラコンは、ふちを色の 0.32 倍の暗さに。全眼は、暗い色ならひとみの網目をなくす（全眼ブラックと同じ） */
const hexRGB=h=>/^#[0-9a-f]{6}$/i.test(h||'')?[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]:null;
function setLensCol(kind,h){const c=hexRGB(h);if(!c)return false;if(kind==='full'){const dark=c[0]+c[1]+c[2]<384;Object.assign(IRIS.fullmy,{full:c,mesh:dark?0:.18,glint:dark?.7:.55});}else Object.assign(IRIS.my,{lens:c,rim:c.map(v=>Math.round(v*.32))});return true;}
if(lensCol){if(lensCol.my)setLensCol('my',lensCol.my);if(lensCol.full)setLensCol('full',lensCol.full);}
const LIDS=[null,[.55,.5,.5],[1,1,1]],LIDG={bagY:.0024,bagW:.0017,bagD:.0053,bagDW:.0011,creaseW:.0038};
/* まぶたのふちを「点と坂」で持つ形（段階3の1、2026-11-22〜。プロジェクトの「まつげサロン_目の部品表.md」の A3・A4・B1・B2）
   目頭と目尻を結んだ線から、ふちがどれだけ離れるかを、4つの数字で決める：
     上まぶた＝ uT いちばん高い所の位置（0＝目頭〜1＝目尻。まんなかは .5）／uH 高さ（その人の hU の何倍か）／uI 目頭側の坂／uO 目尻側の坂
     下まぶた＝ lT いちばん低い所の位置／lH 深さ（hL の何倍か）／lI 目頭側の坂／lO 目尻側の坂
   坂の数字：小さいほど、目頭（目尻）のすぐそばから丸く立ち上がる（.5 で丸い、1 でまっすぐ、1 より大きいと細く切れこむ）
   **uT が 0（書いていない）なら、上まぶたは今までの式のまま。lT が 0 なら、下まぶたは今までの式のまま**（そのまま・ぱっちりの絵と数字は変えない）
   式を変えるときは、下の lidF・openMap と、eyes.js のシェーダーの中の同じ式（yU・yL）をそろえる */
const CURVE_KEYS=['uT','uH','uI','uO','lT','lH','lI','lO','epi','carW','carC','dW','dC','dD','dT','dS','dO','bB','bH','bI','bP','bO','bS'];   /* epi＝蒙古ひだの幅(mm)／carW＝涙丘の桃色が見える幅(mm)／carC＝涙丘の色のうすさ（0＝今までの赤み〜1）。段階3の3 */
/* つまみの動かせる範囲 [いちばん小さい, いちばん大きい, 「そのまま」の目にあたる値]。tune（下）はこの中に収める。pick.js のつまみと、tools/matsuge/fuzz.py（自動の点検）も、ここを読む。
   **範囲を広げる・数字を足すときは、fuzz.py を流して、こわれないことを確かめてから** */
const CURVE_RANGE={uT:[.25,.75,.5],uH:[.6,1.55,1],uI:[.3,1.7,.55],uO:[.3,1.7,.55],lT:[.25,.85,.5],lH:[.45,1.7,1],lI:[.3,1.7,.8],lO:[.3,1.7,.8],epi:[0,4,0],carW:[2.5,6.5,5.4],carC:[-1,1,0],
  dW:[0,5,0],dC:[0,1,0],dD:[.2,3,1],dT:[.3,3.5,1],dS:[0,1,0],dO:[0,2,0],bB:[0,2.4,0],bH:[1.5,6.5,3],bI:[.02,.4,.12],bP:[.3,.7,.48],bO:[.6,.98,.9],bS:[.1,2.5,1]};   /* 段階3の5（2026-11-23、作者の「もっと極端に、振れ幅を大きく」から）：ふちの8つは 1.2〜1.3倍、二重幅 3.5→5mm、折れこみ 1.8→3、厚み 2→3.5、涙袋のふくらみ 1.6→2.4mm・縦 5→6.5mm。dO＝ふちにかぶさる長さ mm（0＝かぶさらない） */
const lidF=(t,T,pI,pO)=>t<T?Math.pow(Math.sin(PI*.5*t/T),pI):Math.pow(Math.sin(PI*.5*(1-t)/(1-T)),pO);
const SHAPES=[null,{arch:.0007,archW:.23,inK:.7,inA:.08,inD:.0008,inT:.11,gl:.0011,glT:.72,glW:.17},
  {uT:.47,uH:1.04,uI:.55,uO:.6,lT:.6,lH:1.08,lI:.95,lO:.62},     /* 2 アーモンド：上は少し目頭寄りが高く、下は少し目尻寄りが低い。目頭はすっと、目尻は丸く */
  {uT:.48,uH:1.02,uI:.55,uO:.62,lT:.68,lH:1.18,lI:1,lO:.72},     /* 3 たれ目：下まぶたのいちばん低い所を目尻寄りに、深く */
  {uT:.56,uH:.96,uI:.72,uO:.5,lT:.4,lH:.94,lI:.7,lO:1.2},        /* 4 つり目：下まぶたが目尻へまっすぐ上がる。上は目尻寄りが高い */
  {uT:.5,uH:1.14,uI:.48,uO:.5,lT:.52,lH:1.12,lI:.66,lO:.66}],    /* 5 まるい目：上下とも高く・深く、丸く */
  SHAPE_KEYS=Object.keys(SHAPES[1]).concat(CURVE_KEYS);
/* 目頭（段階3の3）：EPIS＝蒙古ひだの幅 mm（0 なし・1 軽い・2 ふつう・3 強い。目頭形成の分類＝涙湖をかくすのが半分未満／半分以上／ぜんぶ、を目安にした下書き）、CARS＝涙丘（0 そのまま・1 ひかえめ＝桃色を小さく・うすく） */
const EPIS=[0,1.2,2.4,3.8],CARS=[null,{carW:3.8,carC:.45},{carC:-.5},{carC:-1}];   /* 涙丘：1 ひかえめ（せまく・うすく）／2 こい／3 とてもこい（段階3の5の直し。carC はマイナスで濃く） */
/* 二重と涙袋を「形」で作る（段階3の4、2026-11-23〜。くわしい決まりは、下の「二重と涙袋の形」）。
   FOLDW＝二重幅 mm（0 そのまま＝今までの、肌の絵に描いた線。1 せまい・2 ふつう・3 ひろい）／FOLDT＝二重の型（0 末広・1 平行・2 奥二重）／BAGS＝涙袋のふくらみ（0 なし・1 ひかえめ・2 ふつう・3 ぷっくり）。名前と数字は Claude の下書き */
/* 一重（段階4、2026-11-24 夜。ご意見箱の声から）：dbl＝5。折れこみの線のない、まぶたの皮膚がそのまま、まつげのきわにかぶさる目。
   作り方は「深い奥二重」と同じかぶさり（帯をほとんど見せず、皮膚をふちより下へ垂らす）に、二重の型によらない数字（MONO）を使い、肌の絵に描いてある二重の線を、閉じた目でも消す（shapeSync の uFm.w）。数字は Claude の下書き */
const MONO={dC:1,dS:0,dO:1.5};
const FOLDW=[0,1.1,1.8,2.6,3.8,.5],FOLDT=[{dC:0,dS:0},{dC:0,dS:1},{dC:.92,dS:0},{dC:1,dS:0,dO:1.1}],BAGS=[null,{bB:.5,bH:2.6},{bB:.8,bH:3},{bB:1.1,bH:3.4},{bB:1.7,bH:3.9,bS:1.6}];
/* カラコンの大きさ（DIA、2026-11-25、ご意見箱から）：''＝色ごとの大きさ（今まで）。色のついた所の直径＝DIA−0.8mm として ir を入れかえる。穴（hole）も同じ割合 */
const DIAS=['','12.2','12.6','13.0','13.4','13.8','14.2','14.5','15.0'];   /* 共通の頭（顔ぜんぶのメイク、2026-11-27 計画の6）：作者の希望で、いちばん小さいもの（13.0）よりさらに2段小さい 12.2・12.6 を足した。自分の黒目（11.7mm）より少し大きいだけなので、レンズのふちの外に自分の黒目のふちが少しのぞく */   /* 2026-11-27、ご意見箱の声（もっと小さいもの）から 13.0・13.4 を足した */
/* フチ（2026-11-26、K2）：''＝色ごと（今までどおり）、thick＝太フチ（ふちの太さ rw を .15 まで）、soft＝フチぼかし（こい輪を作らず白目へとける、eyes.js の sf） */
const RIMS=['','thick','soft'];
const lensOf=(k,dia,rim)=>{const b=IRIS[k];if(!b)return null;if(b.full)return b;let o=b;if(dia){const ir=(+dia-.8)/2000;o=Object.assign({},o,{ir,hole:o.hole*ir/o.ir});}if(rim==='thick')o=Object.assign({},o,{rw:Math.max(o.rw||0,.15)});else if(rim==='soft')o=Object.assign({},o,{soft:1,rw:0});return o;};
const lookOf=l=>{l=l||{};return {rim:RIMS.includes(l.rim)?l.rim:'',iris2:IRIS[l.iris2]!==undefined&&l.iris2?l.iris2:'',dia:DIAS.includes(l.dia)?l.dia:'',iris:IRIS[l.iris]?l.iris:'none',bag:LIDS[l.bag|0]?l.bag|0:0,shape:SHAPES[l.shape|0]?l.shape|0:0,epi:EPIS[l.epi|0]?l.epi|0:0,car:CARS[l.car|0]?l.car|0:0,dbl:FOLDW[l.dbl|0]?l.dbl|0:0,dty:FOLDT[l.dty|0]?l.dty|0:0,tb:BAGS[l.tb|0]?l.tb|0:0};};
const baseOf=(n,k)=>k==='epi'?EPIS[n.epi]:k==='carW'||k==='carC'?(CARS[n.car]?CARS[n.car][k]||0:0):k==='dW'?FOLDW[n.dbl]:k==='dC'||k==='dS'||k==='dO'?(n.dbl===5?MONO[k]||0:n.dbl?FOLDT[n.dty][k]||0:0):k[0]==='d'?0:k[0]==='b'?(BAGS[n.tb]&&BAGS[n.tb][k]||0):SHAPES[n.shape]&&SHAPES[n.shape][k]||0;   /* えらんである目（look）から決まる、数字ひとつの値 */
const CH=WHO[who]||WHO.boss,A=CH.A,D=CH.d,SH=CH.shape||{},FOLD=Object.assign({c0:.004,c1:.0052,bulge:.0005,bw:.003,line:1},CH.fold||{}),SKIN=Object.assign({pore:1,detail:1,rosy:0,nostril:1,mole:[[-.0415,-.0405,.00125,.85]]},CH.skin||{});
/* ===== 寸法（リマスターと同じ。顔の幅とあごの輪かくは、お客さまごとに変えられる） ===== */
const RX=SH.rx||.0775,RY=.118,RZ=.0985;
const EX0=.0322,EY0=.0015,ER=.0128,RL=ER+.0011,EF0=.0737,EW=.0134;
/* ===== 目の位置（共通の頭、顔ぜんぶのメイクの計画の6の2、2026-11-28〜。作者の判断：求心顔〜遠心顔・目の高さ） =====
   目のかたまり（目の玉・まぶた・目のまわりの肌・まつげ）を、形の数字はそのままで、横（目と目の間隔）と上下に動かす。PX＝片目を外へ（＋で離す＝遠心顔、−で寄せる＝求心顔）、PY＝上へ（m）。
   目の式のまんなか EX・EY が動く（EX0・EY0＝もとの場所）。目の式はどれも EX・EY から書いてあるので、いっしょに動く。動かさないもの：眉の骨・ほお骨・顔の輪かく（faceBase のほかの項）
   いっしょに動かすもの：目袋（faceBase の .032 の2つ）・先輩の上まぶたのふくらみ（extra の .0322）・目のくぼみ（sock と、まわりの骨の s）の横（sock の上下は SOCK_Y の割合だけ）
   顔を作ったあとでも setPos（下）で変えられる（setDepth・setCorner と同じ形）。肌のシェーダー（cornerLive の eyeSkinGL）は、数字を uniform（U.uEP・uEC）にしてあるので、式は作り直さない
   **範囲はここ1か所（POS_RANGE、mm）**。せばめる・広げるときは、ここだけ直す（main.js の選択肢・さらに細かくのつまみは、ここから読む）
   **0 なら、今までと同じ数字**（EX＝EX0、EY＝EY0。足すのは 0） */
const POS_RANGE={x:[-7,7],y:[-5,5]},SOCK_Y=1,POS_Z=1;   /* 2026-11-28：作者の判断の段2（横 ±7・上下 ±5）。段1（横 ±5・上下 ±3）にもどすなら、ここを {x:[-5,5],y:[-3,3]} に。SOCK_Y＝目のくぼみ（sock・まわりの骨の s）の上下も目についていく割合、POS_Z＝目の玉が頭の丸みの前後についていく割合（下の skullAt） */
let EX=EX0,EY=EY0,PX=0,PY=0,PZ=0;
/* ===== 目の玉の前後（出目・奥目の案A。共通の頭、2026-11-25〜） =====
   EF＝目の玉のまんなかの前後の場所。depth（mm、＋で前＝出目、−で奥＝奥目）だけ動かす。0 なら今までと同じ数字（EF0）。
   動くもの：閉じたまぶたの下のふくらみ（faceBase）→ 目を開けたときのまぶた（openMap は faceBase の差で書いてある）、目の玉（eyes.js は relook で追う）、毛の根元（作り直す）。
   顔を作ったあとでも setDepth（下）で変えられる。今の顔そのもの（その網・肌の絵）は作り直さない（共通の頭は corner.js で目のまわりを置きなおす） */
/* ===== まわりの骨（出目・奥目の案B。共通の頭、2026-11-25〜） =====
   BN＝{b 眉の骨を前へ（mm、＋で前＝奥目寄り）, s 目のくぼみを深く（mm、＋で深い＝奥目寄り）}。形は faceBase の「眉の骨」「目のくぼみ」と同じ広がりのふくらみ（boneAt）。0 なら何も足さない。
   目の玉のふくらみ（smax）より前に足すので、くぼみが深いほど、閉じたまぶた・開けたまぶたに玉の丸みが出る（浅いほど、まぶたが玉から浮く）。
   顔を作ったあとでも setBone（下）で変えられる。共通の頭では、目のまわり（はめこみの中）は corner.js の置きなおしで、外は corner.js が同じ boneAt を足す */
const BONE_RANGE={b:[-4,4,0],s:[-4,4,0]},BONE_G={b:[.03,.0195,.024,.007],s:[EX,.002,.0165,.0115]};   /* s の横は目といっしょに動く（posSet） */let BN={b:0,s:0};
const boneAt=(ax,y)=>{let v=0;if(BN.b){const g=BONE_G.b;v+=BN.b*.001*Math.exp(-(((ax-g[0])/g[2])**2)-(((y-g[1])/g[3])**2));}if(BN.s){const g=BONE_G.s;v-=BN.s*.001*Math.exp(-(((ax-g[0])/g[2])**2)-(((y-g[1])/g[3])**2));}return v;};   /* y は形の式の高さ */
const bnSet=(c,raw)=>{const o={b:0,s:0};for(const k in o){const v=c&&isFinite(+c[k])?+c[k]:0;o[k]=raw?v:clamp(v,BONE_RANGE[k][0],BONE_RANGE[k][1]);}BN=o;};bnSet(bone);
const DEPTH_RANGE=[-3,3,0],DPW=[.017,.0145,.55];   /* DPW：まぶたの皮膚もいっしょに動かす だ円 [横の半径, 縦の半径, ここまでは全部動かす（割合）] m */let EF=EF0,DP=0;const dpSet=(v,raw)=>{DP=isFinite(+v)?+v:0;if(!raw)DP=clamp(DP,DEPTH_RANGE[0],DEPTH_RANGE[1]);EF=EF0+DP*.001+PZ;};dpSet(depth);
/* ===== 目頭・目尻の先を動かす（段階3の5の4、2026-11-23〜。試作） =====
   数字（mm。corner＝{cIx,cIy,cOx,cOy}。0＝今のまま）：cIx＝目頭の先を鼻の側へ（＋で目が長く、−で短く）／cIy＝目頭の先を上へ（−で下へ）／cOx＝目尻の先を外へ／cOy＝目尻の先を上へ（＋つり目、−たれ目）
   **閉じた目（施術中）も変わる**（閉じたまぶたの線・まつげの根元・テープ・ロッド・アイパッチ）。だから、ほかの目の数字（CURVE_KEYS）とちがって、読みこむときに決める（顔の網・肌の絵・毛を作る前）。変えるときは、読みこみ直す
   作り方：目の式は、どれも「目頭からの割合 t」と「閉じたまぶたの線からの高さ」で書いてある。そこで、
     - 横：本当の場所 ax を、式の場所 wx(ax) に読みかえてから t を出す（目頭・目尻の先のそば CT＝36% の範囲だけ、のびちぢみする。まんなかは動かない＝黒目・目の玉は、そのまま）
     - 縦：閉じたまぶたの線に、先のそばだけの上下（wyT）を足す
   まつげの本数は変えない（根元は t で置いてあるので、間隔がのびちぢみする）。目の玉は動かさない
   **なにも入れなければ（CNON＝false）、wx は ax をそのまま返し、式には何も足さない（今までの絵・数字と同じ）**
   同じ読みかえを使う所：この下の lidY・eyeT・lidStep・網の切れ目・肌の絵の線、肌のシェーダー（cornerGL）、eyes.js のふちの式、hairs.js・lash.js・perm.js（tAt・axAt・C.EXI・C.EXO） */
const CORNER_KEYS=['cIx','cIy','cOx','cOy'],CORNER_RANGE={cIx:[-2,3,0],cIy:[-2,2,0],cOx:[-2,3,0],cOy:[-2.5,2.5,0]};
/* 共通の頭（2026-11-25〜）：顔を作ったあとでも setCorner（下）で変えられるように、CN・CNON・EXI・EXO・MNDO は let にした（読みこんだときの値は、今までと同じ）。
   その場で変えたときに、作り直されないもの：この顔の網・肌の絵・この顔のシェーダー（今の顔の見た目。共通の頭は使わない）。目の玉は eyes.relook、毛は作り直す。共通の頭の肌は cornerLive（下の eyeSkinGL）で、式を作り直さずに変わる */
const cnOf=c=>{const o={};for(const k of CORNER_KEYS){const v=c&&isFinite(+c[k])?+c[k]:0,r=CORNER_RANGE[k];o[k]=(c&&c.raw?v:clamp(v,r[0],r[1]))*.001;}return o;},CT=.36;let CAI=EX-EW+CT*2*EW,CAO=EX+EW-CT*2*EW;   /* CAI・CAO は、目の位置（posSet）で動く */
let CN,CNON,EXI,EXO,MNDO;const cnSet=c=>{CN=cnOf(c);CNON=!!(CN.cIx||CN.cIy||CN.cOx||CN.cOy);cnEnds();},cnEnds=()=>{EXI=CNON?EX-EW-CN.cIx:EX-EW;EXO=CNON?EX+EW+CN.cOx:EX+EW;MNDO=CNON&&CN.cOx>0;};cnSet(corner);   /* EXI・EXO＝目頭・目尻の先の、本当の場所。CAI・CAO＝のびちぢみが終わる所（動かない） */
const wx=ax=>CNON?ax+CN.cIx*(1-sstep(EXI,CAI,ax))-CN.cOx*sstep(CAO,EXO,ax):ax;   /* 本当の場所 → 式の場所 */
const wxInv=a0=>{if(!CNON)return a0;if(a0<=EX-EW)return a0-CN.cIx;if(a0>=EX+EW)return a0+CN.cOx;let lo=EXI,hi=EXO;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(wx(m)<a0)lo=m;else hi=m;}return (lo+hi)/2;};   /* 式の場所 → 本当の場所 */
/* 閉じたまぶたの下の、眼球のふくらみ（faceBase）の、目尻の側のはし。ふくらみは半径 12.5mm（RL）で、目尻の先（EX+EW＝13.4mm）のすぐ内側で終わる。部長のように目のくぼみが深い顔では、そこが 3mm ほどの段になっている。
   目尻の先を外へ出す（cOx＞0）と、まぶたの線とまつげの根元が、この段をまたいで下りる（2026-11-23、3人ぶんの点検で見つけた：部長・目尻を外へ3mm で、となりの根元との間隔 3.3mm・根元が肌から浮く。ななめから見ると、線の先が鉤のように折れる）。
   そこで、cOx＞0 のときだけ、ふくらみを、横の読みかえ（wx）と同じだけ目尻の側へ運ぶ：「ふくらみが、まわりの面から盛り上がっている高さ」を、読みかえた先の場所（xw）で計算して、いまの場所の面に足す（faceBase の MNDO）。
   ふくらみのはしと目尻の先の間は、今までと同じ 0.9mm。はしの段の高さも、今までと同じ（ふくらみの玉そのものを引きのばすだけだと、外へ行くほど顔の面が下がるぶん、段が 1mm 高くなった＝点検の shut.edge）。まんなか（黒目のあたり）は動かない。
   目尻を内へ寄せるとき（cOx＜0）は、ちぢめない（目の玉そのものは動かないので、ちぢめると、玉が皮膚を突きぬける）。目頭の側は、もとから鼻の側の面がなだらかなので、のばさない */
/* MNDO は上の cnSet で決める */
const wyT=t=>CNON?CN.cIy*(1-sstep(0,CT,t))+CN.cOy*sstep(1-CT,1,t):0;   /* 閉じたまぶたの線に足す上下（t＝目頭からの割合 0〜1） */
const cornerGL=()=>!CNON?'':`float wxf(float ax){return ax+(${CN.cIx.toFixed(7)})*(1.-smoothstep(${EXI.toFixed(7)},${CAI.toFixed(7)},ax))-(${CN.cOx.toFixed(7)})*smoothstep(${CAO.toFixed(7)},${EXO.toFixed(7)},ax);}
      float wyf(float t){return (${CN.cIy.toFixed(7)})*(1.-smoothstep(0.,${CT.toFixed(4)},t))+(${CN.cOy.toFixed(7)})*smoothstep(${(1-CT).toFixed(4)},1.,t);}`,WXG=e=>CNON?`wxf(${e})`:e,WYG=t=>CNON?`+wyf(${t})`:'';
/* cornerLive のとき（共通の頭の肌）：同じ式を、数字を uniform（U.uCn＝[cIx,cIy,cOx,cOy] m、U.uCe＝[EXI,CAI,CAO,EXO]）にして書く。0 のときは ax をそのまま返す（足すのが 0 なので、今までの式と1点も変わらない） */
const cornerGLu=()=>`uniform vec4 uCn,uCe;float wxf(float ax){return ax+uCn.x*(1.-smoothstep(uCe.x,uCe.y,ax))-uCn.z*smoothstep(uCe.z,uCe.w,ax);}
      float wyf(float t){return uCn.y*(1.-smoothstep(0.,${CT.toFixed(4)},t))+uCn.w*smoothstep(${(1-CT).toFixed(4)},1.,t);}`;
const WIDL=interp(SH.widl||[[-.118,0],[-.1165,.011],[-.113,.021],[-.106,.0325],[-.096,.0435],[-.082,.0545],[-.062,.0655],[-.032,.0742],[0,.0775]]);
const SD0=SH.side?SH.side[0]:1.4,SD1=SH.side?SH.side[1]:1;   // 顔の面から頭の玉へつなぐ幅（ゆるくすると、ほお〜あごの面の折れ目がやわらぐ）
const WID=y=>y>=0?RX*Math.sqrt(Math.max(0,1-(y/RY)**2)):y<=-.118?0:WIDL(y);   // 正面から見た顔の幅の半分（あごは玉より張っている）
const PROF=interp([[-.125,.04],[-.118,.062],[-.113,.08],[-.108,.0895],[-.098,.0915],[-.088,.0885],[-.068,.094],[-.047,.0945],[-.02,.094],[0,.0935],[.016,.1],[.03,.0995],[.055,.097],[.075,.092],[.095,.08]]);
const RCUR=interp([[-.12,.03],[-.1,.038],[-.07,.05],[-.03,.07],[0,.08],[.04,.084],[.09,.08]]);
posSet(pos);   /* 目の位置（下の posSet）。PROF・RCUR を使うので、ここで */
/* 鼻と口の形（2026-11-20：作者の「部長が新卒と顔が似すぎ」から、お客さまごとに持つ。なにも書かなければ新卒の形）
   鼻 ax・asx・aamp＝小鼻の位置・幅・張り出し／tipA・tipS・tipY＝鼻先の玉／nx・nsx＝鼻の穴／wide＝鼻すじの幅／hump＝鼻すじのこぶ
   口 mw＝口の幅の半分／up・lo＝上唇・下唇の厚み／droop＝口角の下がり／phil＝人中の深さ／dy＝口の高さ（下げると鼻の下が長くなる） */
const NS=Object.assign({ax:.0155,asx:.0062,aamp:.0072,tipA:.0035,tipS:.0085,tipY:-.0375,nx:.0085,nsx:.0036,wide:1,hump:0,high:1},CH.nose||{}),DAX=NS.ax-.0155,DNX=NS.nx-.0085;
const MS=Object.assign({mw:.0245,up:1,lo:1,droop:0,phil:1,dy:0,taper:0},CH.mouth||{});   // taper＝口角へ向かって細くなる度合い（上くちびるの山もはっきりする）
const MY=-.0695+MS.dy,MW=MS.mw,MK=MW/.0245;
const MLINE=[[0,MY],[.012*MK,MY+.0003],[.021*MK,MY-.0002-MS.droop*.35],[.0255*MK,MY-.0012-MS.droop]];
// 閉じたまぶたの線（目頭から目尻へ、まんなかが下がる弧）
const lidY=ax=>{const t=clamp((wx(ax)-(EX-EW))/(2*EW),0,1),y=EY+lerp(-.0014,.0002,t)-.0031*Math.pow(Math.sin(PI*t),.9);return CNON?y+wyT(t):y;};
function faceBase(x,y,nm){const ax=Math.abs(x),rc=RCUR(y);let f=PROF(y)-(rc-Math.sqrt(Math.max(rc*rc-ax*ax,rc*rc*.03)));
  const G=(x0,y0,sx,sy,a)=>a*Math.exp(-(((ax-x0)/sx)**2)-(((y-y0)/sy)**2));
  f+=G(.03,.0195,.024,.007,.0038+.0006*A.brow)+G(0,.016,.012,.008,.0015);
  f+=G(EX,.002+PY*SOCK_Y,.0165,.0115,-.0105*A.sock);
  {const t=(.012-y)/.059;if(t>-.2&&t<1.25){const tc=clamp(t,0,1),h=(.0028+.0185*Math.pow(tc,1.3))*NS.high*sstep(1.12,.9,t)*sstep(-.2,.05,t),sx=(.0062+.0058*tc)*NS.wide;f+=h*Math.exp(-((ax/sx)**2));}}
  if(NS.hump)f+=G(0,-.011,.0058,.0085,NS.hump);
  f+=G(0,NS.tipY,NS.tipS,.0075,NS.tipA)+G(NS.ax,-.041,NS.asx,.0068,NS.aamp)+G(NS.nx,-.0468,NS.nsx,.0028,-.0028);
  f+=G(.052,-.018,.02,.016,.0035)+G(.03,-.019,.014,.007,-.0008);
  f+=G(0,-.066+MS.dy,.025,.018,.003);
  f+=G(0,-.0645+MS.dy,.0175*MK,.004,.0027*A.lip*MS.up)*(1-.3*Math.exp(-((ax/.004)**2)))+G(0,-.0746+MS.dy,.0145*MK,.0048,.0036*A.lip*MS.lo);
  f+=G(0,MY,.019*MK,.0015,-.0026)+G(MW,MY-MS.droop,.0045,.0045,-.002)+G(0,-.054,.0034,.007,-.0011*MS.phil);
  f+=G(0,-.087,.018,.006,-.003)+G(0,-.104,.016,.011,.0042);
  if(A.nl>.3){const ux=.014,uy=-.032,sx=ax-.02,sy=y+.043,t=clamp((sx*ux+sy*uy)/(ux*ux+uy*uy),0,1),dx=sx-ux*t,dy=sy-uy*t;f-=.0017*A.nl*Math.exp(-((dx*dx+dy*dy)/(.0034*.0034)));}
  f+=G(.032+PX,-.0135+PY,.012,.004,.0012*A.bag)+G(.032+PX,-.0205+PY,.014,.003,-.001*A.bag);   /* 目袋：目といっしょに動く（PX・PY は 0 なら何も足さない） */
  f+=G(.05,-.056,.016,.02,-.002*A.hollow)+G(.04,-.096,.014,.012,.0028*A.jowl);
  if(SH.extra)for(const e of SH.extra)f+=e[0]===EX0?G(EX,e[1]+PY,e[2],e[3],e[4]):G(e[0],e[1],e[2],e[3],e[4]);   /* 先輩の上まぶたのふくらみ（x＝EX0 のもの）は、目といっしょに動く */
  /* 目の玉の前後（setDepth、出目・奥目の案A）：玉といっしょに、まわりのまぶたの皮膚も前後へ動かす（目の玉のまわりの だ円 DPW の中。外へ行くほどなだらかに 0）。
     まぶたは、ふくらみ（玉）と まわりの面 の大きいほう（smax）なので、玉だけ動かすと、奥へ引いたときに まぶたが玉から浮き、前へ出したときに目尻の先の皮膚から玉のつばが出る（tools/head/deme_check.mjs）。
     眉の骨（目の玉の上 18mm）・ほお骨は動かさない。0 のときは何も足さない */
  if(DP){const e=Math.hypot((ax-EX)/DPW[0],(y-EY)/DPW[1]);if(e<1)f+=DP*.001*(1-sstep(DPW[2],1,e));}   /* 目の位置の PZ は、ここには足さない（まわりの面は、もう頭の丸みのぶん前後している。玉だけを合わせる） */
  if(BN.b||BN.s)f+=boneAt(ax,y);   /* まわりの骨（案B） */
  // 眼球のふくらみ（閉じたまぶたの下）
  if(nm)return f;   /* nm：ふくらみを入れない面（すぐ下の MNDO が使う） */
  if(MNDO&&ax>CAO){const xw=ax-CN.cOx*sstep(CAO,EXO,ax),dx=xw-EX,dy=y-EY,d2=dx*dx+dy*dy;if(d2<RL*RL){const fb=faceBase(xw,y,true);f+=smax(fb,EF+Math.sqrt(RL*RL-d2),.0022)-fb;}}   /* MNDO：目尻の先を外へ動かしたとき（corner の cOx＞0）だけ、ふくらみを、目尻の側へ運ぶ（wyT の上の説明） */
  else{const dx=ax-EX,dy=y-EY,d2=dx*dx+dy*dy;if(d2<RL*RL)f=smax(f,EF+Math.sqrt(RL*RL-d2),.0022);}
  return f;}
// 閉じたまぶた：上まぶたが下まぶたに少しかぶさる段
function lidStep(ax,y){const dxe=wx(ax)-EX;if(Math.abs(dxe)<EW*1.15){const k=sstep(EW*1.15,EW*.7,Math.abs(dxe)),dy=y-lidY(ax);return k*(.0005*sstep(-.0006,.0004,dy)*sstep(.006,.001,dy)-.0004*Math.exp(-((dy/.0007)**2)));}return 0;}
function faceF(x,y){const f=faceBase(x,y),dxe=wx(Math.abs(x))-EX;return Math.abs(dxe)<EW*1.15?f+lidStep(Math.abs(x),y):f;}
const YK=SH.yk||.92,toP=y=>y<0?y/YK:y,toY=y=>y<0?y*YK:y;   // toP：本当の高さ → 形の式の高さ、toY：その逆
/* ===== 目を開ける（2026-11-20、作者の希望：最後に目を開けた顔を見せる。施術の途中でも開けてもらえる） =====
   観察して決めた形の決まり：
   - 上まぶたのきわは、黒目の上を1.5〜2mmかくす高さまで上がる。下まぶたは1mmほど下がって、黒目の下のふちにふれる
   - 目頭と目尻は動かない。目尻のほうが少し高い
   - 上まぶたの皮膚（きわ〜たるみの線）は、目の玉の上をすべって、たるみの線の下にたたまれる。開けたときに見えるのは1〜2mmの帯だけ
   - まつ毛は、きわといっしょに上がって、前（こちら）を向く
   作り方：「閉じた線からの高さ y0 → 開けたときの高さ y1」の式で、頂点ごとに開けたときの位置と向きを前もって作る（aOpen・aOpenN）。
   描くときは uEye（0＝閉じる、1＝開ける）でまぜる。閉じたまぶたの線にそって網の目を切ってあり、開けるとそこが目のすきまになる */
const EYE=Object.assign({hU:.0045,hL:.0042,pt:.0012,iris:[62,38,22]},CH.eye||{}),RE=RL-.0007,CORN=r=>r<.0066?.0008*(1-(r/.0066)**2)**2:0;   // RE：目の玉の大きさ、CORN：黒目のふくらみ
let LK0=lookOf(look),LIDON=!!LIDS[LK0.bag];if(SHAPES[LK0.shape])Object.assign(EYE,SHAPES[LK0.shape]);if(LK0.epi)EYE.epi=EPIS[LK0.epi];if(LK0.car)Object.assign(EYE,CARS[LK0.car]);for(const k of ['dW','dC','dS','dO','bB','bH','bS']){const v=baseOf(LK0,k);if(v)EYE[k]=v;}if(IRIS[LK0.iris])EYE.look=lensOf(LK0.iris,LK0.dia,LK0.rim);if(LK0.iris2)EYE.lookL=lensOf(LK0.iris2,LK0.dia,LK0.rim);
/* 目頭のまぶたの線をやわらげる（段階3の3）。肌の絵には、閉じたまぶたの線が目頭から目尻まで濃く描いてある。目を開けると、目頭の先でこの線が「くちばし」のように残り、蒙古ひだでかくれた所では、ひだの上を横切る線になる。
   「点と坂」の形か、蒙古ひだを使っているときだけ、目を開けたときに、目頭のそば（uCan.x より目頭側。uCan.y でもとにもどる）の線を、肌の色でうすくする。使っていなければ、シェーダーに1文字も足さない（CANON） */
let CANON=!!(EYE.uT||EYE.epi);const canGLr=()=>`{float kc=uCan.z*uEye*smoothstep(uCan.y,uCan.x,t)*smoothstep(${EPL?'uEC.x':(EX-EW-.0022).toFixed(5)},${EPL?'uEC.y':(EX-EW-.0006).toFixed(5)},${WXG('abs(vXY.x)')})*exp(-pow(y0/.0009,2.));diffuseColor.rgb=mix(diffuseColor.rgb,uBase*vec3(.97,.89,.86),kc);}`;const canGL=()=>!CANON?'':canGLr();
/* EPL：肌のシェーダー（cornerLive の eyeSkinGL）を書いているあいだだけ、目の式のまんなかを数字でなく uniform で書く（U.uEP・uEC。中身は、数字で書いたときと同じ丸めの値＝0mm なら式の値は今までと同じ） */
let EPL=false;
const g6=v=>v.toFixed(6),lidGLr=()=>`{float gB=uEye*pow(s,.75)*step(y0,0.),bh=exp(-pow((y0+${g6(LIDG.bagY)})/${g6(LIDG.bagW)},2.)),bd=exp(-pow((y0+${g6(LIDG.bagD)})/${g6(LIDG.bagDW)},2.));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.22+vec3(.06,.046,.04),gB*bh*uLid.x);diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.51,.49),gB*bd*uLid.y);
          float c=${g6(FOLD.c0)}+${g6(FOLD.c1)}*pow(s,.8),cs=uEye*pow(s,.6)*smoothstep(c-.0005,c+.0003,y0)*exp(-max(y0-c,0.)/${g6(LIDG.creaseW)});diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.56,.54),cs*uLid.z);}`;const lidGL=()=>!LIDON?'':lidGLr();   /* 涙袋と、二重のすぐ上のかげ（目を開けたとき）。えらんだことのないあいだは、シェーダーに1文字も足さない（LIDON） */
/* 二重・涙袋の形のシェーダー（段階3の4）。一度でも使うまでは、肌のシェーダーに1文字も足さない（SHAPEON）。式は、上の「二重と涙袋の形」の JS と同じ */
let SHAPEON=EYE.dW>0||EYE.bB>0;
const shapeParsR=(cr=true)=>`
      varying vec3 vEyeS;uniform vec4 uFo,uFm,uFa,uBg,uBt,uCr,uFh,uFs;uniform vec2 uBw;uniform vec3 uRl;${cr?'uniform sampler2D tCr;':''}
      float eT(float ax){return (${WXG('ax')}-${EPL?'uEP.x':g6(EX-EW)})/${g6(2*EW)};}
      vec2 foldM(float t){return vec2(mix(smoothstep(uFm.x-.01,uFm.x+.08,t),smoothstep(-.02,.08,t),uFm.y)*(1.-smoothstep(.88,1.08,t)),mix(smoothstep(uFm.x-.03,uFm.x+.3,t),smoothstep(-.1,.18,t),uFm.y)*(1.-smoothstep(.8,1.12,t)));}
      float foldDe(float sh){return uFo.x*(.35+.65*smoothstep(0.,.0015,sh))*smoothstep(0.,.00015,sh);}
      float foldH(float u,float sy,vec2 mm){float sh=max(sy,1e-5),kh=smoothstep(0.,.0003,-sy),De=foldDe(sy)*mm.x,Tf=uFo.y*mm.y;if(u<0.)return -De*pow(clamp(1.+u/clamp(sh,1e-5,${g6(FD.bl)}),0.,1.),1.3);
        float x=u/uFo.z,hd=mm.x*(smoothstep(0.,.001,-sy)*uFh.z*exp(-pow(u/uFh.w,2.))-kh*uFh.x*pow(clamp(1.-u/uFh.y,0.,1.),2.));if(x<1.)return -De+(De+Tf)*(1.-(1.-x)*(1.-x))+hd;float q=(u-uFo.z)/uFo.w;return Tf*exp(-q*q)+hd;}
      float bagL(float t){float q=(t-uBt.y)/.22;return smoothstep(uBt.x,uBt.x+uBw.x,t)*(1.-smoothstep(uBt.z-uBw.y,uBt.z,t))*(.55+.45*exp(-q*q));}
      float bagH(float v,float l){float x=v/(uBg.y*(.55+.45*l)),b=x>0.&&x<1.?pow(max(sin(3.14159265*pow(max(x,0.),.8)),0.),1.6):0.,q=(x-1.05)/.3;return uBg.x*l*(b-uBg.z*exp(-q*q));}
      float eyeH(vec2 xy,vec3 es){float ax=abs(xy.x);if(abs(${WXG('ax')}-${EPL?'uEP.z':g6(EX)})>${g6(EW*1.5)}||abs(xy.y-${EPL?'uEP.y':EY<0?'('+g6(EY)+')':g6(EY)})>.024)return 0.;float t=eT(ax),h=0.;
        if(uFm.z>0.)h+=foldH(es.x,es.y,foldM(t));if(uBg.x>0.){float l=bagL(t);if(l>0.)h+=bagH(es.z,l);}return h*smoothstep(.55,1.,uEye);}
      vec3 s2l(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}vec3 l2s(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
      float gFill=0.,gCrest=0.;
${cr?`      vec3 unCr(vec3 col,float ax,float yy,float kc){vec2 cu=vec2((ax-uCr.x)*uCr.z,(yy-uCr.y)*uCr.w);if(cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){float m=texture2D(tCr,cu).r;if(m>.002){vec3 sc=(l2s(col)-m*vec3(${g6(150/255)},${g6(112/255)},${g6(92/255)}))/(1.-m);return mix(col,s2l(clamp(sc,0.,1.)),kc);}}return col;}`:''}`;const shapePars=()=>!SHAPEON?'':shapeParsR();
/* 目を開けたときの、描いた二重の線の引き算と、折れこみ・溝のかげ（map_fragment のあと。t・y0 は、そこで計算してあるもの） */
const shapeGL0r=(tex)=>`{float kc=uFm.z*max(smoothstep(.55,1.,uEye),uFm.w);if(kc>0.){vec3 cA=unCr(diffuseColor.rgb,abs(vXY.x),yp,kc);
         if(vEyeS.x<0.&&vEyeS.y>.00002&&y0>0.){float tb=eT(abs(vXY.x)),wb=smoothstep(.55,1.,uEye)*foldM(tb).y*smoothstep(.00002,.0004,vEyeS.y)*smoothstep(0.,.07,tb)*(1.-smoothstep(.93,1.,tb)),dy=(${g6(FOLD.c0)}+${g6(FOLD.c1)}*pow(s,.8))*clamp((vEyeS.x+vEyeS.y)/vEyeS.y,0.,1.)-y0;
           if(wb>0.)cA=mix(cA,unCr(${tex('dy')},abs(vXY.x),yp+dy,kc),wb);}
         diffuseColor.rgb=cA;}}`;const shapeGL0=()=>!SHAPEON?'':shapeGL0r(dy=>`textureGrad(map,vMapUv+vec2(0.,${dy}/${g6(THM)}),dFdx(vMapUv),dFdy(vMapUv)).rgb`);   /* 帯（きわ〜二重の線）の肌は、閉じたまぶたの肌（きわ〜たるみの線）を、帯の幅に合わせて引きのばして見せる（段階3の5。幅の広い二重で、帯の上半分が眉の下の肌の色になって、線が2本あるように見えた。形・まつげの根元は動かさない＝絵の読み出す場所を変えるだけ） */
const shapeGLr=()=>`{float kO=smoothstep(.55,1.,uEye),tq=eT(abs(vXY.x));
         if(uFm.z>0.){float u=vEyeS.x,sh=max(vEyeS.y,1e-5),kh=smoothstep(0.,.0003,-vEyeS.y),De=foldDe(vEyeS.y),crev=exp(-pow(u/(uFa.x*(1.+1.5*kh)),2.)),cst=u<0.?exp(u/max(max((De+uFo.y)*uFs.x,.45*min(sh,.003)),1e-5)):(uFs.y+.5*kh)*exp(-u/max(uFo.z*1.1+.0003,1e-5));
           vec2 fm=foldM(tq);float on=kO*smoothstep(-.00015,.00005,y0),ao=fm.x*on*min(uFa.y*crev*(.3+.7*max(smoothstep(0.,.0005,sh),kh))+uFa.z*cst,.9);diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.47,.45),ao);
           if(u>0.){gCrest=fm.y*on*exp(-pow((u-uFo.z-.0006)/(uFo.z*.7+.0009),2.))*(1.-exp(-u/(uFo.z*.45)));diffuseColor.rgb*=1.+uFs.z*gCrest;diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.69,.67),uFa.w*fm.y*on*exp(-pow((u-uFo.w*1.5)/(uFo.w*.75),2.)));}
           else{float xb=clamp(-u/sh,0.,1.);diffuseColor.rgb*=1.+uFs.w*fm.y*on*smoothstep(.0006,.0018,sh)*sin(3.14159265*pow(xb,.8))*(1.-cst);}}
         if(uBg.x>0.){float l=bagL(tq);if(l>0.){float q=(vEyeS.z/(uBg.y*(.55+.45*l))-1.05)/.32;diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.53,.5),kO*l*uBg.w*exp(-q*q));}}}`;const shapeGL=()=>!SHAPEON?'':shapeGLr();
const eyeT=ax=>(wx(ax)-(EX-EW))/(2*EW),foldC=t=>FOLD.c0+FOLD.c1*Math.pow(Math.sin(PI*clamp(t,0,1)),.8),PT2=EYE.pt2??EYE.pt,ptOf=t=>PT2===EYE.pt?EYE.pt:lerp(EYE.pt,PT2,sstep(.42,.86,t));   // foldC：たるみの線の高さ（閉じた線から）
let reopenHead=()=>{};
/* 段階1（2026-11-22）：パーマで目に光が入る。遊んだ方（女性）の案から。観察して決めた決まり：
   - まつげが上を向くと、白目・黒目の上に落ちていたまつげのかげが薄くなる（eyes.js の「まぶたのかげ」）
   - まつげの重みとかぶりがなくなるぶん、上まぶたのふちが、黒目の上でわずかに上がって見える（下の openMap の HU と、eyes.js の yU に同じ項）
   PL＝片目ごとのパーマのかかり具合 0〜1（[画面の左 x<0, 右 x>0]。上まつげのうち、かかった毛のかかり具合の平均）。main.js の lightSync が、目を開ける前に入れる。
   **かかっていなければ 0 で、式には何も足されない（今までの絵・数字と同じ）** */
const PERM={lift:.00042,pw:.7,sh:.5,len:.3},PL=[0,0];
/* 目頭・目尻の「とがり」を守る（段階3の2、2026-11-22。tools/matsuge/fuzz.py の点検で見つけた：つまみを はし に寄せて組み合わせると、目頭の側でふちがほぼ垂直に立ち上がり、目が箱のように見えた）。
   「点と坂」の形（uT・lT があるとき）だけ、ふちの高さに、目頭（目尻）からの距離に合わせた上限をかける：上限＝[0mm での高さ, 1mm 離れるごとにふえる高さ]。上限の7割まではそのまま、そこから先はなめらかに頭打ち（capF）。
   今までの式（そのまま・ぱっちり）にはかけない。「点と坂」の、ふつうの数字（そのままにあたる値）では、ふちは 0.1mm も動かない。eyes.js の capGL も同じ式 */
const CAP={ui:[.0007,.85],uo:[.0007,1],li:[.0006,.6],lo:[.0006,.8]},capF=(v,c)=>{const r=v/c;return r<=.7?v:c*(1-.3*Math.exp(-(r-.7)/.3));},
  capU=(v,t)=>capF(capF(v,CAP.ui[0]+CAP.ui[1]*t*2*EW),CAP.uo[0]+CAP.uo[1]*(1-t)*2*EW),capL=(v,t)=>capF(capF(v,CAP.li[0]+CAP.li[1]*t*2*EW),CAP.lo[0]+CAP.lo[1]*(1-t)*2*EW);
/* ふちの高さ（閉じたまぶたの線から。上＝huOf、下＝dlOf）。openMap が使う */
const huOf=(t,s,x)=>(EYE.uT?capU(EYE.hU*(EYE.uH||1)*lidF(t,EYE.uT,EYE.uI,EYE.uO),t):EYE.hU*Math.pow(s,.55))*(EYE.inK?1-EYE.inK*Math.exp(-t/EYE.inA):1)+.0031*Math.pow(s,.9)+(EYE.arch?EYE.arch*Math.exp(-(((t-.5)/EYE.archW)**2)):0)+(PL[x<0?0:1]?PERM.lift*PL[x<0?0:1]*Math.pow(s,PERM.pw):0),
  dlOf=(t,s)=>(EYE.lT?capL(EYE.hL*(EYE.lH||1)*lidF(t,EYE.lT,EYE.lI,EYE.lO),t):EYE.hL*Math.pow(s,.8))-.0031*Math.pow(s,.9)+(EYE.inD?EYE.inD*(t/EYE.inT)*Math.exp(1-t/EYE.inT):0)+(EYE.gl?EYE.gl*Math.exp(-(((t-EYE.glT)/EYE.glW)**2))*Math.sqrt(s):0);
/* 蒙古ひだ（段階3の3、2026-11-22。部品表の B4）。EYE.epi＝ひだが目頭からかぶさる幅（mm。0＝なし）。
   観察して決めた決まり：上まぶたの皮膚が、目頭の上から下まぶたへかぶさる。かぶさった所では、上のふちが下のふちまで下りて、涙丘・涙湖が見えなくなる。目の見える横幅が、そのぶん短くなる。
   作り方：目の開き（上のふち − 下のふち）に、目頭からの距離で 0→1 になる係数 epiG をかける。目頭から epi×EPI.a までは閉じたまま、epi×EPI.b＋EPI.w で今までのふちにもどる（ひだが広いほど、ゆるい斜めの線になる）。下のふちは動かさない。
   eyes.js のふちの式（LID0〜LID1 の間）も同じ。0 のときは、式に何も足さない。
   epiK＝ひだの下にかくれる上まつげの、見える長さの割合（0〜1。hairs.js の openLash が使う。本物のまつげは、ひだの下のふちに生えていて、ひだが深い所では外から見えない） */
const EPI={a:.45,b:2,w:3,p:.75,hide:.45},epiK=t=>EYE.epi?sstep(.1,.55,epiG(t)):1,epiG=t=>Math.pow(sstep(EYE.epi*EPI.a,EYE.epi*EPI.b+EPI.w,t*2*EW*1000),EPI.p);
/* ===== 二重と涙袋の形（段階3の4、2026-11-23〜。作者の見立て：二重は「ただの線」ではなく、まぶたの皮膚が奥へ折りこまれて、上の皮膚がかぶさる立体。涙袋は、ふくらませないとだめ） =====
   **どちらも、目を開けたときだけ。dW（二重幅）が 0 なら、二重は今までの式と絵のまま。bB（涙袋のふくらみ）が 0 なら、下まぶたは今までのまま**。閉じた目（施術中）は、どちらを選んでも今までと同じ。
   観察して決めた決まり（二重）：
   - 目を開けると、きわから二重の線までの皮膚は、目の玉にそって奥へ入る。その上の皮膚は行き場がなくなって、丸く折れて前へかぶさる。外から見える「二重の線」は、かぶさった皮膚の下のはし
   - 線のすぐ下（帯の上のはし）は、かぶさった皮膚のかげで暗い。線のすぐ上は、丸みの下の面なので、上からの光が当たらず少し暗い。その上は、丸みの前の面で明るい
   - 末広は、線が目頭（蒙古ひだがあれば、ひだ）へもぐる。平行は、線が目頭の上を、ふちと同じ間をあけて通る。奥二重は、かぶさりが大きく、帯がほとんど見えない（目尻の側だけ少し見える）
   - 線は、目尻の先へ少しのびて消える
   数字（EYE）：dW＝二重幅（黒目の上で見える帯。mm。0＝今までの線）／dC＝かぶさり（皮膚の巻きこみの量。0〜1。多いほど帯が細く、丸みが大きい。1 で奥二重）／dD＝折れこみの深さ（くっきりさ。1 がふつう）／dT＝まぶたの厚み（丸みの大きさと、その上のふくらみ。1 がふつう）／dS＝目頭側の始まり（0 末広〜1 平行）
   観察して決めた決まり（涙袋）：下まぶたのきわのすぐ下の、横に長いふくらみ。上の面は上からの光で明るく、下の面は暗い。ふくらみの下に、うすい溝とかげ。目頭・目尻へ向かって細く低くなる
   数字（EYE）：bB＝ふくらみ（前への出っぱり mm。0＝なし）／bH＝縦の幅 mm／bI・bO＝横の広がり（目頭側のはし・目尻側のはし。0＝目頭〜1＝目尻）／bP＝いちばん厚い位置／bS＝下のかげ（溝の深さとかげの濃さ。1 がふつう）
   作り方：
   - まぶたの皮膚の「たての動き」（openMap の y1）は、今までの式のまま変えない。だから、ふち・まつげの根元の位置は、二重・涙袋を選んでも 1点も動かない
   - 形は「前後の出入り」で足す。網の目は 1mm なので、網には、なめらかにした形（foldG・bagG）だけを入れる（横から見たときの出っぱり、まつげ・道具との前後）。
     光の当たり方は、細かい形（シェーダーの foldH・bagH）から、1点ずつ向きを計算する（肌のきめと同じ仕組み＝skinH に足す）。そのため、網の向き（aOpenN）には、この形を入れない（2回かからないように。openMap の out[2] が、その分）
   - 折れこみの奥と、涙袋の下の溝は、まわりにさえぎられて光が届かないので、深さに合わせて暗くする（形の数字から計算する。色を別に選ばない）
   - 肌の絵に描いてある二重の線（creasePts）は、二重を形で作っているあいだ、目を開けたときだけ、描いた分を引いて消す（同じ線を、同じ筆で白く描いた小さな絵 tCr＝線のかかり具合。それを使って、もとの肌の色を逆算する）
   - 線の位置は「目を開けたあとの高さ」で決める（頂点ごとの aEyeS＝[線からの高さ u, 帯の幅, 下のふちからの距離 v]）。網が粗くても、線はなめらかな曲線になる
   ふちにかぶさる奥二重（段階3の5、2026-11-23。数字は dO＝線が、ふちより下へ垂れる長さ mm。0＝かぶさらない）：
   - 二重の線（かぶさった皮膚の下のはし）が、まぶたのふちより下へ行く。皮膚が、ふちとまつげの根元の前へ垂れて、まつげは皮膚の下から出てくる
   - 垂れる長さ（hoodD）から、その場所の帯の幅を引いた分が、ふちより下へ出る（edge の ov）。皮膚は、ふちの所で ov だけ下へ、上へ行くほどゆるく引きおろす（openMap。のびるだけで、折り返さない）
   - **openMap＝見えている皮膚。rootMap＝本当のふち（まつげの根元。かぶさりを入れない）**。かぶさっていなければ、2つは同じ数字
   - 目の玉のシェーダー（eyes.js のふちの式）には、hoodGL が同じ式を入れる。上まつげの見える根元は、hairs.js が hoodAt・hoodFwd で、皮膚のはしのすぐ下・丸みの手前へずらす
   **式を変えるときは、下の JS（edge・foldG・bagG）と、シェーダー（shapePars の foldM・foldH・bagL・bagH）、hoodGL をそろえる** */
const FD={D:.00045,T0:.00022,T1:.00045,r0:.00055,r1:.0006,L:.0035,Dg:.0003,rg:.0012,cw:.00016,ca:.45,cs:.6,gG:0,Tc:.0009,ri:.22,rw:60,hI:.3,hO:.3,hE:.9,hT:.0003,hL:.0025,hS:.003,hA:.7,bl:.006,lip:.0003,lipR:.00035,rel:.36,gls:.3,fil:.26,bG:.0012,bw:1.3,us:1.,hl:.4,bh:.09,su:.25};   /* D 折れこみの深さ／T0・T1 丸みの出っぱり（かぶさりで増える）／r0・r1 丸みの半径／L 丸みの上のふくらみが消える長さ／Dg・rg 網に入れる形の、深さの上限と丸みの半径の下限（深くしすぎると、帯が目の玉にめりこむ）／cw・ca・cs 折れこみの奥の暗い線の幅・濃さ、帯に落ちるかげの濃さ／gG 涙袋の下の溝を網に入れる深さの上限（段階3の5から 0＝入れない。下まぶたを浅くした形で、目の玉に入ったため）／Tc 丸みの出っぱりの、ゆるめはじめる所（0.9mm から先は 35% だけ）／ri・rw 末広の線の立ち上がりの長さ（幅が 2.6mm より広いと、そのぶん長く）／bl 帯の奥行きの坂を使う長さの上限／bG 涙袋のふくらみを網に入れる分の、ゆるめはじめる所（1.2mm から先は4割だけ）
   かぶさる奥二重（dO。段階3の5）：hI・hO・hE かぶさりの横の形（線の始まりから hI で立ち上がり、hE−hO から下がって、hE で 0）／hA 目の開きのうち、かくしてよい割合／hT・hL かぶさった皮膚のはしを手前へ出す厚みと、それが消える長さ／hS 皮膚を引きおろすときの、なじむ長さの下限／lip・lipR はしの丸み（シェーダーだけ）の深さと半径
   立体感（シェーダー）：rel 上を向いた面の明るさ／gls つや／fil 涙袋の下の面への光の回りこみ */
const fP=()=>{const C=clamp(EYE.dC||0,0,1.2),T=Math.max(EYE.dT||1,.1),Dd=Math.max(EYE.dD||1,0);const tf=(FD.T0+FD.T1*C)*T;return {D:FD.D*Dd,Tf:tf<=FD.Tc?tf:FD.Tc+(tf-FD.Tc)*.35,r:(FD.r0+FD.r1*C)*Math.pow(T,.7),L:FD.L*T,Dd};};
const tiOf=()=>(EYE.epi||0)*EPI.a/(2*EW*1000)+.02;   /* 末広の線が始まる所（蒙古ひだがあれば、ひだの中から） */
const _E={e:0,show:1,ov:0,m:0,mb:0},sm01=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
/* edge：二重の線（かぶさった皮膚の下のはし）。e＝閉じたまぶたの線からの高さ、show＝きわから線までの帯の幅、m＝線の濃さ（目頭の手前・目尻の先で 0） */
const hoodD=t=>EYE.dO>0?EYE.dO*.001*sstep(tiOf(),tiOf()+FD.hI,t)*sstep(FD.hE,FD.hE-FD.hO,t):0;
function edge(t,x){const C=clamp(EYE.dC||0,0,1),S=EYE.dO>0?0:clamp(EYE.dS||0,0,1),W=Math.max(EYE.dW||0,0)*.001,tc=clamp(t,0,1),inn=t>0&&t<1,T0=.1,T1=.92,TAU=.2;
  const hu=q=>huOf(q,Math.sin(PI*q),x),hE=q=>{const h=hu(q);if(!EYE.epi)return h;const d=dlOf(q,Math.sin(PI*q));return (h+d)*epiG(q)-d;},hue=inn?hE(t):0;
  /* 線の「もと」になる高さ：まんなかは、まぶたのふち。目尻のそば（T1 より先）は、ふちが目尻へ急に下りるのにはついていかず、T1 での傾きのまま進んで、目尻の先でゆるやかに消える。平行は、目頭のそば（T0 より手前）も同じ */
  const b1=hu(T1),s1=(b1-hu(T1-.01))/.01,out=q=>q<=1?b1+s1*(q-T1):b1+s1*(1-T1)+s1*TAU*(1-Math.exp(-(q-1)/TAU));
  const bS=t>T1?out(t):hue;let bPar=t>T1?out(t):inn?hu(t):0;if(t<T0){const b0=hu(T0),s0=(hu(T0+.01)-b0)/.01;bPar=t>=0?b0+s0*(t-T0):b0-s0*T0-s0*TAU*(1-Math.exp(t/TAU));}
  const ti=tiOf(),Wv=W*(1-C*(1-.45*sstep(.5,.95,tc)))+.00008,k=.9+.15*tc,rl=FD.ri+FD.rw*Math.max(0,W-.0026);
  const Od=inn?hoodD(tc):0,e0=Math.max(lerp(bS+Wv*Math.pow(sstep(ti,ti+rl,tc),.8)*k,bPar+Wv*k,S),hue+.00004),e=Od>0?Math.max(e0-Od,hue-FD.hA*Math.max(hue+dlOf(t,Math.sin(PI*t)),0)):e0;   /* かぶさり（dO）：線を、ふちより下へ。目の開きの7割（FD.hA）より多くは、かくさない（目頭のそばで、下のふちを越えないように） */   /* 線は、ふちより下へは行かない（ふちにかぶさって、まつげの根元をかくす形は、まだ作っていない） */
  _E.e=e;_E.show=Math.max(e-hue,1e-9);_E.ov=Math.max(hue-e,0);_E.m=lerp(sstep(ti-.01,ti+.08,t),sstep(-.02,.08,t),S)*sstep(1.08,.88,t);_E.mb=lerp(sstep(ti-.03,ti+.3,t),sstep(-.1,.18,t),S)*sstep(1.12,.8,t);return _E;}   /* m＝折れこみ（するどい所）の濃さ、mb＝丸みとその上のふくらみの大きさ（横に急に変わると、たての段に見えるので、ゆっくり変える） */
function foldG(u,show,m,mb,ov){const p=fP(),kh=ov>0?sstep(0,.0003,ov):0;if(u>p.r+4*p.L+.002&&!kh)return 0;const De=ov>0?0:m*Math.min(p.D,FD.Dg)*(.35+.65*sstep(0,.0015,show))*sstep(0,.00015,show),Tf=mb*p.Tf,r=Math.max(p.r,FD.rg),hd=ov>0&&u>=0?sstep(0,.001,ov)*m*FD.hT*Math.exp(-((u/FD.hL)**2)):0;
  if(u<0)return -De*Math.pow(clamp(1+u/Math.min(show,FD.bl),0,1),1.3);if(u<r)return -De+(De+Tf)*sm01(u/r)+hd;const q=(u-r)/p.L;return Tf*Math.exp(-q*q)+hd;}
const bP=()=>{const B=Math.max(EYE.bB||0,0)*.001,H=Math.max(EYE.bH||3,.5)*.001,I=EYE.bI||.12,O=Math.max(EYE.bO||.9,I+.2),P=clamp(EYE.bP||.48,I,O),S=Math.max(EYE.bS||1,0);return {B,H,I,P,O,wi:Math.max(.14,(P-I)*.9),wo:Math.max(.14,(O-P)*.9),g:.1*S,ao:.22*S*Math.min(1,B/.0007)};};
/* 涙袋の横の形（0〜1）：目頭側のはし I と目尻側のはし O のあいだ。はしは、なだらかに（3.7mm より短い坂にはしない。短いと、たての段に見える）。いちばん厚い位置 P を中心に、厚みが増す */
const bagL=(t,b)=>sstep(b.I,b.I+b.wi,t)*sstep(b.O,b.O-b.wo,t)*(.55+.45*Math.exp(-(((t-b.P)/.22)**2)));
function bagG(v,t){const b=bP(),l=bagL(t,b);if(l<=0||v<=0||v>b.H*2)return 0;const x=v/(b.H*(.55+.45*l)),bu=x<1?Math.pow(Math.sin(PI*Math.pow(x,.8)),1.6):0,q=(x-1.05)/.3;return (b.B<=FD.bG?b.B:FD.bG+(b.B-FD.bG)*.4)*l*bu-Math.min(b.B*l*b.g,FD.gG)*Math.exp(-q*q);}
const gEnv=t=>sstep(0,.08,t)*sstep(1,.92,t);
/* foldAt：上まぶたのふちから h（m）上の、二重の丸みの出っぱり（網に入れた形）。上へ巻いたエクステ・パーマのまつげが、丸みに刺さらないように、hairs.js が使う。二重を形で作っていなければ 0 */
const foldAt=(x,h)=>{if(!(EYE.dW>0)||h<=0)return 0;const t=eyeT(Math.abs(x));if(t<=0||t>=1)return 0;const E=edge(t,x);return Math.max(0,foldG(h-E.show+E.ov,E.show,E.m,E.mb,E.ov))*gEnv(t);};
const hoodAt=x=>{if(!(EYE.dO>0&&EYE.dW>0))return 0;const t=eyeT(Math.abs(x));return t>0&&t<1?edge(t,x).ov:0;};
const hoodFwd=x=>{if(!(EYE.dO>0&&EYE.dW>0))return 0;const t=eyeT(Math.abs(x));if(t<=0||t>=1)return 0;const E=edge(t,x);return E.ov>0?Math.max(0,foldG(Math.max(fP().r,FD.rg),E.show,E.m,E.mb,E.ov)-foldG(0,E.show,E.m,E.mb,E.ov))*gEnv(t):0;};   /* かぶさった皮膚の、はしから丸みのてっぺんまでの出っぱり（上まつげを、その手前から出すため。hairs.js） */
let NOHOOD=false;
const hoodGL=()=>{if(!(EYE.dO>0&&EYE.dW>0))return '';const C=clamp(EYE.dC||0,0,1),W=EYE.dW*.001,ti=tiOf(),rl=FD.ri+FD.rw*Math.max(0,W-.0026);
  return `float hov=0.;{float od=${g6(EYE.dO*.001)}*smoothstep(${g6(ti)},${g6(ti+FD.hI)},t)*(1.-smoothstep(${g6(FD.hE-FD.hO)},${g6(FD.hE)},t)),sw=max((${g6(W)}*(1.-${g6(C)}*(1.-.45*smoothstep(.5,.95,t)))+.00008)*pow(smoothstep(${g6(ti)},${g6(ti+rl)},t),.8)*(.9+.15*t),.00004);hov=min(max(od-sw,0.),${g6(FD.hA)}*max(hc+lc,0.));hc-=hov;}`;};
/* bagAt：下まぶたのふちから v（m）下の、涙袋のふくらみの高さ（網に入れた形）。下まつげが、ふくらみの上をこえるように、hairs.js が使う。涙袋を選んでいなければ 0 */
const bagAt=(x,v)=>{if(!(EYE.bB>0))return 0;const t=eyeT(Math.abs(x));return t>0&&t<1?Math.max(0,bagG(v,t))*gEnv(t):0;};
function openMap(x,ym,side,out){out[0]=0;out[1]=0;out[2]=0;const ax=Math.abs(x),t=eyeT(ax);if(t<=0||t>=1)return 0;
  const yp=toP(ym),L=lidY(ax),s=Math.sin(PI*t);let y0=yp-L,y1,dz=0,gz=0;const sd=side||(y0>=0?1:-1);
  if(sd>0){y0=Math.max(y0,0);let HU=huOf(t,s,x);if(EYE.epi){const d=dlOf(t,s);HU=(HU+d)*epiG(t)-d;}const c=foldC(t),c2=EYE.pt<0?HU+ptOf(t)*s:Math.max(c,HU+ptOf(t)*s);
    y1=y0<c?HU+y0/c*(c2-HU):y0+(c2-c)*Math.exp(-(y0-c)/Math.max(.004,(c2-c)*1.01));   /* たるみの線より上の皮膚は、4mm かけてもとの高さへなじむ。線が 3.96mm より多く持ち上がるときだけ、なじむ長さをのばす（そのままだと皮膚が折り返す。tools/matsuge/fuzz.py の lid.fold。今までの3人・ぱっちり・パーマは 3.93mm までなので、絵も数字も変わらない） */
    
    if(EYE.dW>0){const E=edge(t,x);if(E.ov>0&&NOHOOD)gz=0;else{if(E.ov>0)y1-=E.ov*Math.exp(-Math.max(0,y1-HU)/Math.max(FD.hS,1.6*E.ov));gz=foldG(y1-E.e,E.show,E.m,E.mb,E.ov)*gEnv(t);}}   /* 二重を形で作るとき（段階3の4）：今までの「帯は奥へ、たるみは手前へ」のかわりに、折れこみと丸み */
    else{const w=sstep(c-.001,c+.0009,y0);dz=s*((1-w)*-.0005*Math.min(1,y0/c)**2+w*FOLD.bulge*Math.exp(-(((y0-c)/FOLD.bw)**2)));}}   // 帯は奥へ、たるみは手前へ
  else{y0=Math.min(y0,0);const DL=dlOf(t,s);y1=y0-DL*Math.exp(y0/.007);if(EYE.bB>0)gz=bagG(YK*(-DL-y1),t)*gEnv(t);}   /* 涙袋のふくらみ（段階3の4） */
  const yn=L+y1;dz+=(faceBase(x,yn)-faceBase(x,yp))*(sd>0?1:.3)+CORN(Math.hypot(ax-EX,yn-EY));
  out[0]=toY(yn)-ym;out[1]=dz+gz;out[2]=gz;return sd;}   /* out[2]＝二重・涙袋の形の分（網の向きには入れない。光の当たり方は、シェーダーが細かい形から計算する） */
const rootMap=(x,ym,side,out)=>{NOHOOD=true;const r=openMap(x,ym,side,out);NOHOOD=false;return r;};
/* eyeS：二重・涙袋のシェーダーが使う、頂点ごとの数字 [二重の線からの高さ u, きわから線までの帯の幅, 下のふちからの距離 v]（目を開けたあとの位置で）。
   どの頂点も同じ式で入れる（上まぶたの v、下まぶたの u は、マイナスの大きな数になって、形に効かない）。「関係ない側は −1m」のように飛んだ数を入れると、となりの頂点との間で数字が急に変わって、目尻のたての列に点々の線が出た */
const _o3=[0,0,0];
function eyeS(x,ym,side,o){const ax=Math.abs(x),t=eyeT(ax),L=lidY(ax),inn=t>0&&t<1;let y1=toP(ym)-L;if(inn){openMap(x,ym,side,_o3);y1=toP(ym+_o3[0])-L;}
  const E=edge(t,x);o[0]=y1-E.e;o[1]=E.ov>0?-E.ov:E.show;o[2]=YK*(-(inn?dlOf(t,Math.sin(PI*t)):0)-y1);}
/* (x, y) での前への距離（顔の外は頭の玉）。道具と毛の置き場所に使う */
function F(x,y){y=toP(y);const uy=clamp(y/RY,-1,1),st=Math.sqrt(1-uy*uy),w=WID(y),sp=clamp(x/Math.max(w,1e-6),-1,1),ps=Math.asin(sp);
  const fe=RZ*st*Math.cos(ps),wF=sstep(SD0,SD1,Math.abs(ps))*sstep(.085,.05,y)*sstep(-.126,-.115,y);return wF>0?lerp(fe,faceF(x,y),wF):fe;}
function P(x,y,out){return out.set(x,y,F(x,y));}
function N(x,y,out){const e=.0006,dx=(F(x+e,y)-F(x-e,y))/(2*e),dy=(F(x,y+e)-F(x,y-e))/(2*e);return out.set(-dx,-dy,1).normalize();}

/* ===== 網の目 ===== */
function headGeo(){const PS=[],YS=[];
  for(let i=0;i<=24;i++)PS.push(lerp(-2.1,-1.3,i/24));for(let i=1;i<=170;i++)PS.push(lerp(-1.3,1.3,i/170));for(let i=1;i<=24;i++)PS.push(lerp(1.3,2.1,i/24));
  const th0=Math.acos(.09/RY);for(let k=0;k<8;k++)YS.push(RY*Math.cos(th0*k/8));
  for(let y=.09;y>-.1125;y-=.00108)YS.push(y);
  const th1=Math.acos(-.1125/RY);for(let k=0;k<=8;k++)YS.push(RY*Math.cos(lerp(th1,PI,k/8)));
  const W=PS.length,H=YS.length,NV=W*H+W,pos=new Float32Array(NV*3),uv=new Float32Array(NV*2),idx=[],idxW=[];
  // 目のあたりだけ、横の列を閉じたまぶたの線にそろえる（その列で網の目を切る）
  let jr=0;{const ym=EY-.0018;for(let j=1;j<H;j++)if(Math.abs(YS[j]-ym)<Math.abs(YS[jr]-ym))jr=j;}
  const kx=a=>{const ax=wx(a);return sstep(EX-EW*1.7,EX-EW*1.03,ax)*sstep(EX+EW*1.7,EX+EW*1.03,ax);},warp=(ax,j)=>(lidY(ax)-YS[jr])*kx(ax)*sstep(10,0,Math.abs(j-jr));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const ps=PS[i];let y=YS[j];
    if(Math.abs(j-jr)<10){let yy=y;for(let k=0;k<3;k++)yy=y+warp(Math.abs(WID(yy)*Math.sin(ps)),j);y=yy;}
    const uy=clamp(y/RY,-1,1),st=Math.sqrt(Math.max(0,1-uy*uy)),w=WID(y),x=w*Math.sin(ps),fe=RZ*st*Math.cos(ps),wF=sstep(SD0,SD1,Math.abs(ps))*sstep(.085,.05,y)*sstep(-.126,-.115,y),f=wF>0?lerp(fe,faceF(x,y),wF):fe,o=j*W+i;
    pos[o*3]=x;pos[o*3+1]=toY(y);pos[o*3+2]=f;uv[o*2]=(x-TX0)/TWM;uv[o*2+1]=(y-TY0)/THM;}
  // まぶたの線の上の頂点を2つに分ける（もとの頂点＝上まぶた、写し＝下まぶた）
  const dup=new Int32Array(W).fill(-1),side=new Int8Array(NV);let n=W*H;
  for(let i=0;i<W;i++){const o=jr*W+i,t=eyeT(Math.abs(pos[o*3]));if(t>0&&t<1){dup[i]=n;side[o]=1;side[n]=-1;pos.copyWithin(n*3,o*3,o*3+3);uv.copyWithin(n*2,o*2,o*2+2);n++;}}
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i,b=a+W;idxW.push(a,b,a+1,b,b+1,a+1);
    const a0=j===jr&&dup[i]>=0?dup[i]:a,a1=j===jr&&dup[i+1]>=0?dup[i+1]:a+1;idx.push(a0,b,a1,b,b+1,a1);}
  const P3=pos.subarray(0,n*3),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P3,3));g.setAttribute('uv',new THREE.BufferAttribute(uv.subarray(0,n*2),2));
  g.setIndex(idxW);g.computeVertexNormals();{const nr=g.attributes.normal.array;for(let i=0;i<W;i++)if(dup[i]>=0)nr.copyWithin(dup[i]*3,(jr*W+i)*3,(jr*W+i)*3+3);}g.setIndex(idx);   // 閉じているときの向きは、切る前の網の目で作る
  // 開けたときの位置と向き
  const op=new Float32Array(n*3),po=new Float32Array(n*3),es=new Float32Array(n*3),out=[0,0,0],e3=[0,0,0];
  const fill=()=>{for(let v=0;v<n;v++){openMap(P3[v*3],P3[v*3+1],side[v],out);op[v*3+1]=out[0];op[v*3+2]=out[1];po[v*3]=P3[v*3];po[v*3+1]=P3[v*3+1]+out[0];po[v*3+2]=P3[v*3+2]+out[1]-out[2];
    if(EYE.dW>0||EYE.bB>0){eyeS(P3[v*3],P3[v*3+1],side[v],e3);es[v*3]=e3[0];es[v*3+1]=e3[1];es[v*3+2]=e3[2];}}};fill();   /* 向き（aOpenN）は、二重・涙袋の形の分（out[2]）を入れずに作る */
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(po,3));g2.setIndex(idx);g2.computeVertexNormals();
  g.setAttribute('aOpen',new THREE.BufferAttribute(op,3));g.setAttribute('aOpenN',g2.attributes.normal);g.setAttribute('aEyeS',new THREE.BufferAttribute(es,3));
  reopenHead=()=>{fill();g2.computeVertexNormals();g.attributes.aOpen.needsUpdate=true;g.attributes.aOpenN.needsUpdate=true;g.attributes.aEyeS.needsUpdate=true;};return g;}   /* reopenHead：目の形を変えたとき（setLook）に、開けたときの位置と向きを作り直す */
// 耳（リマスターの形を、こちらの向きに直したもの）
function earGeo(side){const nu=20,nv=7,pos=[],uv=[],idx=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu*TAU,v=j/nv,cs=Math.cos(a),sn=Math.sin(a),lobe=sstep(-.45,-.95,sn);
    const ex=cs*.0165*v*(1-.25*lobe),ey=sn*.031*v+.002,h=.0035-.0075*Math.exp(-(((v-.38)/.26)**2))*(1-.7*lobe)+.0036*Math.exp(-(((v-.88)/.1)**2))*(1-lobe)*sstep(-.2,.3,cs*-1+.6)-.003*sstep(.9,1,v);
    const ty=(ey*Math.cos(.26)-ex*Math.sin(.26))*.94,tx=ex*Math.cos(.26)+ey*Math.sin(.26),back=(tx+.0165)*.94,out=h*1.25+back*Math.sin(.5),zz=back*Math.cos(.5);
    pos.push(side*(RX*.95+out-.002),ty-.012,-(.008+zz-.0155));uv.push(.02,.6);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}

/* ===== 絵（顔の正面に、まっすぐ貼る） ===== */
const TX0=-.08,TY0=-.13,TWM=.16,THM=.22,PXM=6400,TW=1024,TH=1408;   // 0.156mm/px
const tx=x=>(x-TX0)*PXM,ty=y=>(TY0+THM-y)*PXM;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
function blob(g,x,y,rx,ry,col,a,rot=0){g.save();g.translate(tx(x),ty(y));if(rot)g.rotate(-rot);g.scale(rx*PXM,ry*PXM);const gr=g.createRadialGradient(0,0,0,0,0,1);
  gr.addColorStop(0,rgba(col,a));gr.addColorStop(.3,rgba(col,a*.72));gr.addColorStop(.6,rgba(col,a*.27));gr.addColorStop(.85,rgba(col,a*.05));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();}
const blob2=(g,x,y,rx,ry,col,a,rot=0)=>{blob(g,x,y,rx,ry,col,a,rot);if(x!==0)blob(g,-x,y,rx,ry,col,a,-rot);};
function path(g,pts,sx=1){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(tx(p[0]*sx),ty(p[1])):g.moveTo(tx(p[0]*sx),ty(p[1])));}
function line2(g,pts,wM,col,a,soft=0){g.lineCap='round';g.lineJoin='round';for(const s of [1,-1]){path(g,pts,s);g.lineWidth=Math.max(.6,wM*PXM);g.strokeStyle=rgba(col,a);if(soft){g.shadowColor=rgba(col,Math.min(1,a*1.4));g.shadowBlur=soft*PXM;}g.stroke();g.shadowBlur=0;g.shadowColor='transparent';}}
function groove(g,pts,wM,a,col=[0,0,0]){for(const [k,al] of [[2.6,.22],[1.7,.34],[1,.5],[.5,.7]])line2(g,pts,wM*k,col,a*al,0);}
// しわ・線（色の絵と高さの絵で同じ道すじを使う）
const wav=(y0,x0,x1,amp,fr,ph)=>{const p=[];for(let i=0;i<=40;i++){const x=lerp(x0,x1,i/40);p.push([x,y0+amp*Math.sin(x*fr+ph)+.0012*Math.cos(x*40)]);}return p;};
const lidPts=(off=0,ext=1)=>{const p=[];for(let i=0;i<=30;i++){const ax=wxInv(lerp(EX-EW*ext,EX+EW*ext,i/30));p.push([ax,lidY(ax)+off]);}return p;};
const creasePts=()=>{const p=[];for(let i=0;i<=30;i++){const t=i/30,ax=wxInv(lerp(EX-EW*.82,EX+EW*1.12,t));p.push([ax,lidY(ax)+FOLD.c0+.0002+FOLD.c1*Math.pow(Math.sin(PI*clamp(t*.95+.03,0,1)),.8)]);}return p;};
const ALAR=[[.0195+DAX,-.036],[.0212+DAX,-.041],[.0198+DAX,-.0455]];
const LINES={
  fore:[wav(.043,-.033,.03,.0011,95,.4),wav(.0535,-.04,.038,.0013,80,1.9),wav(.064,-.034,.036,.001,88,3.1)],
  glab:[[[.0052,.013],[.0046,.02],[.0054,.027],[.006,.031]],[[.0105,.016],[.0112,.022],[.0108,.026]]],
  crow:[[[.048,.002],[.052,.0036],[.0555,.0056]],[[.0485,-.0002],[.053,-.0006],[.057,-.0002]],[[.048,-.0026],[.052,-.0046],[.055,-.007]]],
  under:[[[.0215,-.0088],[.027,-.0116],[.034,-.0124],[.041,-.0104]],[[.023,-.015],[.029,-.0185],[.037,-.0192],[.044,-.0162]]],
  naso:[[[.019,-.04],[.0225,-.048],[.0275,-.058],[.0325,-.07],[.0345,-.078]]],
  mario:[[[.0265,-.0745],[.0285,-.082],[.029,-.09]]]};
function colorTex(){const c=mk(TW,TH),g=c.getContext('2d');
  const base=CH.base,red=[196,112,104],rose=[220,146,134],yel=[232,204,170],brown=[150,112,92],dark=[66,42,34],blue=[132,138,150],purple=[150,122,130],lipc=CH.lip;
  g.fillStyle=rgba(base,1);g.fillRect(0,0,TW,TH);
  blob(g,0,.05,.06,.035,yel,.16);blob2(g,.062,.03,.03,.06,brown,.2*D);blob2(g,.06,-.07,.03,.05,brown,.16*D);       // 額の明るさ、こめかみ・あごの横のかげ
  blob2(g,.046,-.03,.036,.03,red,.3*D);blob(g,0,-.034,.018,.018,red,.22*D);blob2(g,.016+DAX,-.041,.011,.01,red,.26*D);blob(g,0,-.1,.03,.018,red,.12*D);blob(g,0,.02,.02,.016,red,.08*D);   // ほお・鼻・あごの赤み
  blob2(g,EX,.005,.03,.02,brown,.34*D);blob2(g,EX-.011,.001,.012,.014,dark,.2*D);                                    // 目のくぼみのくすみ、目頭のかげ
  blob2(g,EX,.007,.016,.007,rose,.2);                                                                           // まぶたの赤み
  blob2(g,.031,-.012,.021,.0085,purple,.3*D*CH.under);blob2(g,.03,-.0165,.02,.0045,brown,.2*D*CH.under);                            // 目の下
  // ひげの青み
  {const b=CH.beard;blob(g,0,-.0565,.036,.011,blue,.3*b);blob(g,0,-.098,.04,.03,blue,.3*b);blob2(g,.04,-.086,.034,.034,blue,.24*b);blob2(g,.054,-.06,.02,.04,blue,.14*b);}
  blob2(g,.0088+DNX,-.0474,.0048*NS.nsx/.0036,.003,dark,.75*SKIN.nostril);groove(g,ALAR,.0009,.2,brown);                                                                    // 鼻の穴
  // 唇
  {const hu=ax=>.0056*Math.pow(Math.max(0,1-(ax/MW)**2),.6+.5*MS.taper)*(1-(.24+.14*MS.taper)*Math.exp(-((ax/.0045)**2)))*A.lip*MS.up,hl=ax=>.0082*Math.pow(Math.max(0,1-(ax/(.0225*MK))**2),.7+.4*MS.taper)*A.lip*MS.lo;
    g.save();g.shadowColor=rgba(lipc,.8);g.shadowBlur=5;g.fillStyle=rgba(lipc,CH.lipA||.6);g.beginPath();
    for(let i=0;i<=60;i++){const x=lerp(-MW,MW,i/60);g[i?'lineTo':'moveTo'](tx(x),ty(MY+hu(Math.abs(x))));}for(let i=60;i>=0;i--){const x=lerp(-MW,MW,i/60);g.lineTo(tx(x),ty(MY-hl(Math.abs(x))));}g.fill();g.restore();
    blob(g,0,MY-.004,.014,.004,rose,.2);
    for(let i=0;i<46;i++){const x=rr(-.021,.021),a=Math.abs(x),y0=MY+hu(a)*rr(.1,.9),y1=MY-hl(a)*rr(.1,.9);g.strokeStyle=rgba(dark,rr(.05,.14));g.lineWidth=rr(.6,1.2);g.beginPath();g.moveTo(tx(x),ty(y0));g.lineTo(tx(x*1.03),ty(y1));g.stroke();}
    line2(g,MLINE,.0006,dark,.6,.0005);}
  // しみ・ほくろ・色むら
  seed(0xB055);for(let i=0;i<CH.spot;i++){const x=rr(.03,.066)*(rr()<.5?-1:1),y=rr(-.045,.03);blob(g,x,y,rr(.0012,.0032),rr(.001,.0026),brown,rr(.1,.3),rr(0,3));}
  for(const m of SKIN.mole)blob(g,m[0],m[1],m[2]*1.04,m[2]*.96,dark,m[3]);if(SKIN.rosy)blob2(g,.044,-.034,.03,.022,rose,.2*SKIN.rosy);
  for(let i=0;i<260;i++){const x=rr(-.075,.075),y=rr(-.12,.085);blob(g,x,y,rr(.003,.009),rr(.003,.009),rr()<.55?red:rr()<.5?yel:brown,rr(.025,.07)*D);}
  // しわの谷は、色はうっすら（形は高さの絵で出す）
  {const w=CH.wr;if(w>0){for(const l of LINES.fore)groove(g,l,.0011,.05*w,dark);for(const l of LINES.glab)groove(g,l,.0008,.09*w,dark);for(const l of LINES.crow)groove(g,l,.0006,.06*w,dark);}}
  for(const l of LINES.under)groove(g,l,.0009,.05*CH.under,brown);for(const l of LINES.naso)groove(g,l,.0022,.11*CH.naso,brown);for(const l of LINES.mario)groove(g,l,.0012,.07*CH.naso,brown);
  // 閉じたまぶた：まつ毛のきわの線と、その下のかげ。上まぶたのたるみの線
  groove(g,lidPts(-.001),.0018,.22,dark);line2(g,lidPts(),.0004,[44,24,18],.9,.00025);groove(g,creasePts(),.0009,.16*FOLD.line,brown);
  // 細かな色むら（1点ずつ）
  const im=g.getImageData(0,0,TW,TH),d=im.data;for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){const o=(y*TW+x)*4,n=(hash(x*1.3,y*1.7)-.5)*5+(hash((x>>2)*.9,(y>>2)*1.1)-.5)*3;d[o]=clamp(d[o]+n,0,255);d[o+1]=clamp(d[o+1]+n*.82,0,255);d[o+2]=clamp(d[o+2]+n*.7,0,255);}
  g.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t;}
/* 肌の絵に描いた二重の線の「かかり具合」（段階3の4）。colorTex と同じ線を、同じ点の並びで、黒地に白で描く（片目ぶんだけの小さな絵）。値＝線の色がまざっている割合。二重を形で作るときに、シェーダーがこの分を引く */
function creaseTex(){const pts=creasePts();let x0=1,x1=-1,y0=1,y1=-1;for(const q of pts){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
  const px0=Math.floor(tx(x0-.002)),px1=Math.ceil(tx(x1+.002)),py0=Math.floor(ty(y1+.002)),py1=Math.ceil(ty(y0-.002)),w=px1-px0,h=py1-py0,c=mk(w,h),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);
  g.translate(-px0,-py0);groove(g,pts,.0009,.16*FOLD.line,[255,255,255]);const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
  return {t,v:[px0/PXM+TX0,TY0+THM-py1/PXM,PXM/w,PXM/h]};}   /* v＝[絵の左はしの x, 下はしの y（形の式の高さ）, 1/幅, 1/高さ]。uv＝((|x|−v0)·v2, (yp−v1)·v3) */
/* 高さ（R）・つや（G。小さいほどつやがある）・ひげの生える所（B）を1枚に */
function reliefTex(){const cH=mk(TW,TH),gH=cH.getContext('2d'),cR=mk(TW,TH),gR=cR.getContext('2d'),cB=mk(TW,TH),gB=cB.getContext('2d');const K=[0,0,0],Wh=[255,255,255];
  gH.fillStyle='#808080';gH.fillRect(0,0,TW,TH);
  if(CH.wr>0)for(const l of LINES.fore){groove(gH,l,.0013,.5*CH.wr);line2(gH,l.map(p=>[p[0],p[1]+.0017]),.0016,Wh,.05,0);}
  if(CH.wr>0){for(const l of LINES.glab)groove(gH,l,.001,.5*CH.wr);for(const l of LINES.crow)groove(gH,l,.0007,.3*CH.wr);}for(const l of LINES.under)groove(gH,l,.0012,.26*CH.under);
  for(const l of LINES.naso)groove(gH,l,.0024,.42*CH.naso);for(const l of LINES.mario)groove(gH,l,.0014,.3*CH.naso);groove(gH,ALAR,.001,.5);
  groove(gH,lidPts(),.0008,.8);line2(gH,lidPts(.0013),.0012,Wh,.16,.0005);groove(gH,creasePts(),.0011,.42*FOLD.line);
  seed(0xF1AE);for(let i=0;i<22;i++){const ax=rr(EX-EW*.8,EX+EW*.9),y0=lidY(ax)+rr(.001,.0035);line2(gH,[[ax,y0],[ax+rr(-.0015,.0015),y0+rr(.0025,.005)]],.0003,K,rr(.06,.14),0);}   // まぶたの細いちりめんじわ
  line2(gH,MLINE,.0008,K,.6,.0006);
  for(let i=0;i<60;i++){const x=rr(-.02,.02),y0=MY+rr(.0008,.0045),y1=MY-rr(.0008,.007);gH.strokeStyle=rgba(K,rr(.08,.2));gH.lineWidth=rr(.7,1.3);gH.beginPath();gH.moveTo(tx(x),ty(y0));gH.lineTo(tx(x*1.04),ty(y1));gH.stroke();}
  // 目立つ毛穴（鼻・ほお）
  for(let i=0;i<5200;i++){const u=rr(),x=rr(-.05,.05),y=rr(-.06,.0),w=Math.exp(-((x/.02)**2)-(((y+.035)/.02)**2))+.5*Math.exp(-(((Math.abs(x)-.035)/.02)**2)-(((y+.03)/.022)**2));if(u>w)continue;gH.fillStyle=rgba(K,rr(.2,.5)*SKIN.pore);gH.beginPath();gH.ellipse(tx(x),ty(y),rr(.55,1.1),rr(.7,1.5),0,0,TAU);gH.fill();}
  // つや：額・鼻すじはつやがある（皮脂）。まぶた・唇も少し
  gR.fillStyle='rgb(150,150,150)';gR.fillRect(0,0,TW,TH);
  blob(gR,0,.05,.05,.03,K,.3);blob(gR,0,-.015,.014,.04,K,.36);blob2(gR,.016+DAX,-.041,.01,.009,K,.3);blob2(gR,.045,-.02,.02,.016,K,.16);blob2(gR,EX,.006,.016,.008,K,.2);blob(gR,0,MY-.004,.02,.007,K,.3);blob(gR,0,-.1,.02,.012,K,.14);
  if(CH.beard>0){blob(gR,0,-.0565,.036,.011,Wh,.16);blob2(gR,.04,-.086,.034,.034,Wh,.16);}
  // ひげ
  gB.fillStyle='#000';gB.fillRect(0,0,TW,TH);
  blob(gB,0,-.0555,.038,.0115,Wh,.95);blob(gB,0,-.1,.042,.034,Wh,.95);blob2(gB,.04,-.088,.036,.036,Wh,.85);blob2(gB,.056,-.06,.02,.042,Wh,.5);
  blob(gB,0,MY-.0015,.027*MK,.0075,K,1);blob(gB,0,MY-.002,.02*MK,.006,K,1);
  const dH=gH.getImageData(0,0,TW,TH),dR=gR.getImageData(0,0,TW,TH).data,dB=gB.getImageData(0,0,TW,TH).data,d=dH.data;
  for(let i=0;i<d.length;i+=4){d[i+1]=dR[i];d[i+2]=dB[i];d[i+3]=255;}gH.putImageData(dH,0,0);
  const t=new THREE.CanvasTexture(cH);t.anisotropy=aniso;return t;}
/* 毛穴ときめ（くり返しの小さな絵。高さ） */
function poreTex(){const S=256,c=mk(S,S),g=c.getContext('2d');g.fillStyle='#909090';g.fillRect(0,0,S,S);seed(0x9E3);
  const wrap=f=>{for(const ox of [-S,0,S])for(const oy of [-S,0,S])f(ox,oy);};
  for(let i=0;i<620;i++){const x=rr(0,S),y=rr(0,S),a=rr(0,PI),l=rr(5,13),al=rr(.06,.2);wrap((ox,oy)=>{g.strokeStyle=`rgba(0,0,0,${al})`;g.lineWidth=1;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke();});}   // きめ（細い溝の網）
  for(let gy=0;gy<26;gy++)for(let gx=0;gx<26;gx++){const x=(gx+rr(.1,.9))*S/26,y=(gy+rr(.1,.9))*S/26,r=rr(.9,1.9),al=rr(.3,.7);wrap((ox,oy)=>{const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r*1.7);gr.addColorStop(0,`rgba(0,0,0,${al})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x+ox-4,y+oy-4,8,8);});}   // 毛穴
  for(let i=0;i<140;i++){const x=rr(0,S),y=rr(0,S),r=rr(6,16);wrap((ox,oy)=>{const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,2*r,2*r);});}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;return t;}

/* ===== 眉のまわりの、変わっていく絵（毛の根元のかげ／ワックス／赤み） ===== */
const BX0=-.08,BY0=-.125,BWM=.16,BHM=.215,BW=832,BH=1118,BPX=BW/BWM;   // 顔ぜんぶ（1mが5200px）
const bx=x=>(x-BX0)*BPX,by=y=>(BY0+BHM-y)*BPX;
function dyn(){const c=mk(BW,BH),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,BW,BH);const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return {c,g,t};}
/* メイクの色の絵は、引いて見ると縮めて映る。間引くだけだと、細いラインが点々・薄く見えた（2026-11-24 夕方、スマホで）。縮めた絵も用意して、なめらかに縮める */
function mipOn(L){const t=L.t;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=aniso;}
const shade=dyn(),wax=dyn(),redm=dyn();
/* ===== アイメイクの絵（アイメイク、2026-11-24〜）：目のまわりだけの細かい絵（約0.12mm/点）。P＝アイシャドウ（色と、のり具合）、L＝ライン（色と、のり具合）、G＝ラメ（R＝量）。
   肌の色の上に重ねるだけ。目の形の式（openMap・EYE・eyes.js のふち）にはさわらない。
   差しこみ口（引き継ぎ2の4章）：二重を「形」で作るときは、帯の中で肌の絵を読む場所をずらしている（shapeGL0）。同じずれを gMkOff に入れれば、メイクの色も肌についてくる（いまは 0。目の形をえらべる版でつなぐ） */
const MKY=toY(lidY(EX)),MKR={x0:-(EX+EW+.019),y0:MKY-.021,w:2*(EX+EW+.019),h:.051};MKR.W=1024;MKR.H=Math.round(MKR.W*MKR.h/MKR.w);MKR.ppm=MKR.W/MKR.w;
function mkLayer(sc=1){const c=mk(MKR.W*sc,Math.round(MKR.H*sc)),g=c.getContext('2d',{willReadFrequently:true});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return {c,g,t};}
/* メイクの色の絵は、引いて見ると縮めて映る。間引くだけだと、細いラインが点々・薄く見えた（2026-11-24 夕方、スマホで）。縮めた絵も用意して、なめらかに縮める */
function mipOn(L){const t=L.t;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=aniso;}
const mkP=mkLayer(),mkL=mkLayer(2),mkG=mkLayer();mipOn(mkP);mipOn(mkL);   /* ラインだけ2倍の細かさ（細い線を寄って見ても、ガタガタにならないように） */mkG.t.colorSpace=THREE.NoColorSpace;mkG.g.fillStyle='#000';mkG.g.fillRect(0,0,MKR.W,MKR.H);   /* 質感の絵（数字なので色の変換をしない）：R＝細かいラメ、G＝大きいグリッター、B＝パール。黒で埋めておき、makeup.js が lighter で足す */

/* ===== 肌の形を動かす式（毛の根元も同じ式を使う） ===== */
const DISP=`
uniform vec3 uPullC;uniform vec3 uPullV;uniform vec4 uPeelSeg;uniform vec3 uPeelV;uniform float uPeelR;uniform vec4 uTw;uniform float uEye;
vec3 skinDisp(vec3 p){vec3 d=vec3(0.);
  vec2 q=p.xy-uPullC.xy;d+=uPullV*exp(-dot(q,q)/(uPullC.z*uPullC.z));
  {vec2 a=uPeelSeg.xy,b=uPeelSeg.zw,ab=b-a;float t=clamp(dot(p.xy-a,ab)/max(dot(ab,ab),1e-9),0.,1.);vec2 c=p.xy-(a+ab*t);d+=uPeelV*exp(-dot(c,c)/(uPeelR*uPeelR));}
  float sx=p.x<0.?uTw.x:uTw.y;vec2 e=vec2(abs(p.x)-${EX},p.y-(${(EY-.002).toFixed(5)}));
  float g=exp(-(e.x*e.x)/(.019*.019)-(e.y*e.y)/(.011*.011));d.y+=-clamp(e.y/.004,-1.,1.)*.0007*g*sx;
  float gc=exp(-(e.x*e.x)/(.022*.022)-pow((p.y+.022)/.014,2.));d.y+=.0009*gc*sx;
  float gb=exp(-pow((abs(p.x)-.02)/.016,2.)-pow((p.y-.02)/.011,2.));d.y-=.0008*gb*(sx*.6+uTw.z);d.x-=sign(p.x)*.0006*gb*uTw.z;
  return d;}`;
const epV=()=>[+(EX-EW).toFixed(5),EY,+g6(EX),+(EX-EW).toFixed(5)],ecV=()=>[+(EX-EW-.0022).toFixed(5),+(EX-EW-.0006).toFixed(5)];   /* uEP＝[eT の目頭, EY, EX, 目頭（map）]・uEC＝目頭のまぶたの線をやわらげる所（canGLr）。数字で書いていたときと同じ丸め */
const U={uCn:{value:new THREE.Vector4(CN.cIx,CN.cIy,CN.cOx,CN.cOy)},uCe:{value:new THREE.Vector4(EXI,CAI,CAO,EXO)},uEP:{value:new THREE.Vector4(...epV())},uEC:{value:new THREE.Vector2(...ecV())},uPullC:{value:new THREE.Vector3(0,0,.006)},uPullV:{value:new THREE.Vector3()},uPeelSeg:{value:new THREE.Vector4(0,0,0,0)},uPeelV:{value:new THREE.Vector3()},uPeelR:{value:.004},uTw:{value:new THREE.Vector4()},uEye:{value:0},uPerm:{value:new THREE.Vector2(0,0)},uCan:{value:new THREE.Vector3(0,0,0)},
  tDetail:{value:null},tShade:{value:shade.t},tWax:{value:wax.t},tRed:{value:redm.t},uKeyV:{value:new THREE.Vector3(0,.4,1).normalize()},uSpot:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,0,.001,0))},uDetail:{value:.00034*SKIN.detail},uStubble:{value:CH.beard},uBase:{value:new THREE.Color(CH.base[0]/255,CH.base[1]/255,CH.base[2]/255).convertSRGBToLinear()},uLid:{value:new THREE.Vector3()},uFo:{value:new THREE.Vector4()},uFm:{value:new THREE.Vector4()},uFa:{value:new THREE.Vector4()},uBg:{value:new THREE.Vector4()},uBt:{value:new THREE.Vector4()},uBw:{value:new THREE.Vector2(.14,.14)},uCr:{value:new THREE.Vector4()},uFh:{value:new THREE.Vector4()},uRl:{value:new THREE.Vector3()},uFs:{value:new THREE.Vector4()},tCr:{value:null},
  tMkP:{value:mkP.t},tMkL:{value:mkL.t},tMkG:{value:mkG.t},uMk:{value:new THREE.Vector4(MKR.x0,MKR.y0,MKR.w,MKR.h)},uLame:{value:1}};   /* uLame：ラメ・グリッターのキラキラの強さ（2026-11-25、ご意見箱の「キラキラが少ない」から。1＝今まで。makeup.js の「ラメのキラキラ」） */
{const l=LIDS[LK0.bag];if(l)U.uLid.value.set(l[0],l[1],l[2]);}

/* 二重・涙袋の形の傾きから、1点ずつ面の向きを出す（肌のシェーダー。新しい頭の肌 skin.js も同じ文を使う） */
const EYE_NORM_GL=`
      if(uEye>0.&&(uFm.z>0.||uBg.x>0.)){vec3 dEx=dFdx(vEyeS),dEy=dFdy(vEyeS);vec2 dXx=dFdx(vXY),dXy=dFdy(vXY);float E0=eyeH(vXY,vEyeS);vec2 dE=vec2(eyeH(vXY+dXx,vEyeS+dEx)-E0,eyeH(vXY+dXy,vEyeS+dEy)-E0);
        vec3 sp=-vViewPosition,sX=dFdx(sp),sY=dFdy(sp),R1=cross(sY,normal),R2=cross(normal,sX);float det=dot(sX,R1);normal=normalize(abs(det)*normal-sign(det)*(dE.x*R1+dE.y*R2));
        float dj=dXx.x*dXy.y-dXx.y*dXy.x;if(abs(dj)>1e-16){float gy=(dXx.x*dE.y-dXy.x*dE.x)/dj,up=clamp(-gy,0.,1.4),bg=vEyeS.z>0.?1.:0.;diffuseColor.rgb*=1.+uRl.x*(.5+.5*bg)*up;roughnessFactor*=1.-uRl.y*min(up+1.6*gCrest,1.);gFill=uRl.z*bg*clamp(gy,0.,1.4);}}`;
function skinMaterial(){const m=new THREE.MeshStandardMaterial({color:'#ffffff',map:colorTex(),roughness:1,metalness:0,envMapIntensity:.8});
  const rel=reliefTex();m.bumpMap=rel;m.bumpScale=.0011;m.roughnessMap=rel;U.tDetail.value=poreTex();
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vXY;attribute vec3 aOpen,aOpenN;'+(SHAPEON?'attribute vec3 aEyeS;varying vec3 vEyeS;':'')+DISP)
      .replace('#include <beginnormal_vertex>',`vec3 nb=uEye>0.?normalize(mix(normal,aOpenN,uEye)):normal;vec3 objectNormal=nb;{vec3 tt=normalize(cross(vec3(0.,1.,0.),nb)+vec3(1e-5,0.,0.));vec3 bb=cross(nb,tt);float ee=.0015;
        vec3 p0=position+skinDisp(position),p1=position+tt*ee+skinDisp(position+tt*ee),p2=position+bb*ee+skinDisp(position+bb*ee);objectNormal=normalize(cross(p1-p0,p2-p0));}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=skinDisp(position);if(uEye>0.)transformed+=aOpen*uEye+vec3(0.,0.,dot(aOpen,aOpen)*45.*uEye*(1.-uEye));vXY=position.xy;'+(SHAPEON?'vEyeS=aEyeS;':''));
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vXY;uniform sampler2D tDetail,tShade,tWax,tRed;uniform vec3 uKeyV;uniform vec4 uSpot[6];uniform float uDetail,uStubble,uEye;uniform vec3 uBase;${LIDON?'uniform vec3 uLid;':''}${CANON?'uniform vec3 uCan;':''}
      float gWax=0.,gIn=0.,gLid=0.,gUnder=0.;
      uniform sampler2D tMkP,tMkL,tMkG;uniform vec4 uMk;uniform float uLame;vec2 gMkOff=vec2(0.);float gMkL=0.,gMkG=0.,gMkP=0.,gMkB=0.,gMkS=0.;vec3 gMkC=vec3(1.);
      vec2 browUV(vec2 xy){return vec2((xy.x-(${BX0}))/${BWM},(xy.y-(${BY0}))/${BHM});}
      float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}${cornerGL()}${shapePars()}`)
    .replace('#include <bumpmap_pars_fragment>',`
      uniform sampler2D bumpMap;uniform float bumpScale;
      float skinH(vec2 st,vec2 xy){float h=bumpScale*texture2D(bumpMap,st).x;h+=uDetail*(1.-.75*gLid)*(texture2D(tDetail,xy*82.).x+1.5*texture2D(tDetail,xy.yx*23.+.37).x);
        float w=texture2D(tWax,browUV(xy)).r*gIn;float ws=smoothstep(.22,.42,w);return mix(h,bumpScale*.5,ws*.9)+.00035*smoothstep(.2,.9,w);}
      vec2 dHdxy_fwd(){vec2 dSTdx=dFdx(vBumpMapUv),dSTdy=dFdy(vBumpMapUv),dXdx=dFdx(vXY),dXdy=dFdy(vXY);float Hll=skinH(vBumpMapUv,vXY);
        return vec2(skinH(vBumpMapUv+dSTdx,vXY+dXdx)-Hll,skinH(vBumpMapUv+dSTdy,vXY+dXdy)-Hll);}
      vec3 perturbNormalArb(vec3 surf_pos,vec3 surf_norm,vec2 dHdxy,float faceDirection){vec3 vSigmaX=normalize(dFdx(surf_pos.xyz)),vSigmaY=normalize(dFdy(surf_pos.xyz)),vN=surf_norm,R1=cross(vSigmaY,vN),R2=cross(vN,vSigmaX);
        float fDet=dot(vSigmaX,R1)*faceDirection;vec3 vGrad=sign(fDet)*(dHdxy.x*R1+dHdxy.y*R2);return normalize(abs(fDet)*surf_norm-vGrad);}`)
    .replace('#include <map_fragment>',`#include <map_fragment>
      {vec2 bu=browUV(vXY);gIn=step(0.,bu.x)*step(bu.x,1.)*step(0.,bu.y)*step(bu.y,1.);
       vec2 el=vec2(abs(vXY.x)-${EX},vXY.y-.004);gLid=exp(-(el.x*el.x)/(.017*.017)-(el.y*el.y)/(.009*.009));
       if(uEye>0.${SHAPEON?'||uFm.w>0.':''}){float t=clamp((${WXG('abs(vXY.x)')}-${(EX-EW).toFixed(5)})/${(2*EW).toFixed(5)},0.,1.),s=max(sin(3.14159265*t),0.),yp=vXY.y<0.?vXY.y/${YK}:vXY.y,y0=yp-(${EY}+mix(-.0014,.0002,t)-.0031*pow(s,.9)${WYG('t')});${shapeGL0()}
         gUnder=uEye*s*step(y0,0.);diffuseColor.rgb=mix(diffuseColor.rgb,uBase*vec3(1.,.93,.9),gUnder*.5*exp(y0/.0035));gUnder*=exp(y0/.008);${lidGL()}${canGL()}${shapeGL()}}   // 目を開けたら、下まぶたのまつ毛のかげを薄くする（閉じているときは、まつ毛がかくしている）
       vec3 rel=texture2D(bumpMap,vBumpMapUv).rgb;
       // ひげのそりあと：0.4mmのますに1つ、皮膚の下の毛の点
       {vec2 p=vXY*2400.;vec2 id=floor(p),f=fract(p);float rnd=hash21(id);vec2 c=.5+.34*(vec2(hash21(id+7.1),hash21(id+3.7))-.5)*2.;float aa=max(fwidth(p.x),.06);
        float dot_=smoothstep(.2+aa,.2-aa*.5,length(f-c))*step(rnd,rel.b*.9)*min(1.,.5/aa+.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.17),dot_*.6*uStubble);}
       float sh_=texture2D(tShade,bu).r*gIn;diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.46),sh_);
       float rd=texture2D(tRed,bu).r*gIn;for(int i=0;i<6;i++){vec2 q=vXY-uSpot[i].xy;rd+=uSpot[i].w*exp(-dot(q,q)/(uSpot[i].z*uSpot[i].z));}rd=min(rd,1.);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.6,.58)+vec3(.05,0.,0.),rd*.75);
       float w=texture2D(tWax,bu).r*gIn;gWax=smoothstep(.22,.42,w);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.95,.66,.3)*mix(1.,.62,smoothstep(.3,1.,w)),gWax*.92);
       /* アイメイク：粉は肌の明るさ（しわ・凹凸）を少し残して重ねる。ラインはその上。ラメは明るさを少し足し、光は emissive で */
       {vec2 mu=(vXY+gMkOff-uMk.xy)/uMk.zw;if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.){vec4 mp=texture2D(tMkP,mu),ml=texture2D(tMkL,mu);vec3 mg=texture2D(tMkG,mu).rgb;
         float sk=clamp(dot(diffuseColor.rgb,vec3(.3,.59,.11))/max(dot(uBase,vec3(.3,.59,.11)),1e-3),.5,1.25);
         diffuseColor.rgb=mix(diffuseColor.rgb,mp.rgb*mix(1.,sk,.65),mp.a*.94);gMkP=mp.a;gMkC=mp.a>.02?mp.rgb:ml.rgb;
         diffuseColor.rgb=mix(diffuseColor.rgb,ml.rgb*mix(1.,sk,.25),ml.a);gMkL=ml.a;
         gMkG=mg.r;gMkB=mg.g;gMkS=mg.b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.05+vec3(.035,.03,.022),gMkG*.55+gMkB*.3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.06+vec3(.045,.042,.036),gMkS*.6);}}}`)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+(SHAPEON?EYE_NORM_GL:''))   /* 二重・涙袋の形の傾きから、1点ずつ面の向きを出す（段階3の4。高さは m、画面の1点の大きさで割った本当の傾き） */
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+(texture2D(tDetail,vXY*82.).x-.56)*.5*(1.-.6*gLid),.2,1.);roughnessFactor=mix(roughnessFactor,.1,gWax);
      roughnessFactor=mix(roughnessFactor,min(1.,roughnessFactor+.15),gMkP);roughnessFactor=mix(roughnessFactor,.42,gMkL*.8);roughnessFactor=mix(roughnessFactor,.3,max(gMkG,gMkB));roughnessFactor=mix(roughnessFactor,.34,gMkS);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float ndl=dot(normal,uKeyV);float band=smoothstep(-.5,.1,ndl)*(1.-smoothstep(.1,.75,ndl));totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.2,.15)*band*.14*(1.-gWax);totalEmissiveRadiance+=diffuseColor.rgb*.4*gUnder;}
      float lk=clamp((uLame-1.)/4.,0.,1.),lw=1.+lk*2.,ld=min(1.8,.8+.2*uLame);   /* キラキラの強さ：強いほど、光る向きが広く（lw）、光る粒が多く（ld）、明るく（uLame） */
      if(gMkG>.01){vec2 p=vXY*2300.;vec2 id=floor(p),f=fract(p)-.5;float r=hash21(id);vec3 fn=normalize(normal+.9*vec3(hash21(id+3.1)-.5,hash21(id+7.7)-.5,hash21(id+1.3)-.5));
        vec3 hv=normalize(uKeyV+normalize(vViewPosition)*-1.);float sp=pow(max(0.,dot(fn,hv)),30./lw)*step(r,(.25+.55*gMkG)*ld)*smoothstep(.42+.06*lk,.12,length(f));
        totalEmissiveRadiance+=mix(vec3(1.,.95,.86),clamp(gMkC*1.5,0.,1.),.4)*sp*gMkG*2.6*uLame;}
      if(gMkB>.01){vec2 p=vXY*950.;vec2 id=floor(p),f=fract(p)-.5;float r=hash21(id+11.3);vec2 o=vec2(hash21(id+5.1),hash21(id+2.9))-.5;vec3 fn=normalize(normal+1.3*vec3(hash21(id+4.4)-.5,hash21(id+8.2)-.5,hash21(id+6.6)-.5));
        vec3 hv=normalize(uKeyV+normalize(vViewPosition)*-1.);float sp=pow(max(0.,dot(fn,hv)),14./lw)*step(r,(.18+.5*gMkB)*ld)*smoothstep(.3+.06*lk,.18,length(f-o*.4));
        totalEmissiveRadiance+=mix(vec3(1.,.96,.88),clamp(gMkC*1.6,0.,1.),.55)*sp*gMkB*3.2*uLame;}
      if(gMkS>.01){vec3 hv=normalize(uKeyV+normalize(vViewPosition)*-1.);float sh=pow(max(0.,dot(normal,hv)),6.);totalEmissiveRadiance+=mix(vec3(1.,.97,.92),clamp(gMkC*1.3,0.,1.),.5)*sh*gMkS*.32;}`+(SHAPEON?'totalEmissiveRadiance+=diffuseColor.rgb*gFill;':''));
  };m.customProgramCacheKey=()=>'skin'+(LIDON?1:0)+(CANON?1:0)+(SHAPEON?'s':'')+who+(CNON?JSON.stringify(CN):'');   /* 共通の頭（2026-11-25）：1つのページに、人ちがい・目頭目尻の先ちがいの顔がならぶので、who と先の形も入れる（入れないと、先に作った顔の式が使い回された） */return m;}

const skin=skinMaterial(),g=new THREE.Group();
const head=new THREE.Mesh(headGeo(),skin);head.castShadow=true;head.receiveShadow=true;g.add(head);
const earM=new THREE.MeshStandardMaterial({color:'#c9937a',roughness:.6,side:THREE.DoubleSide});

/* 指の下の顔の点（アイメイク）：顔の網を「元の座標 vXY」の色で描いて、1点だけ読む（main.js の gpuPick）。
   目を開けた・伏し目・かぶさり・二重の形でも、見えている皮膚の、絵の上の場所がそのまま分かる（閉じた顔の面に光線を当てる toFace は、目を開けるとずれる）。
   頂点の動かし方は、肌のシェーダーと同じ式（skinDisp・aOpen）。色は 12ビットずつ：R＝x の上8、G＝x の下4・y の下4、B＝y の上8、A＝当たり */
const pickMat=new THREE.ShaderMaterial({uniforms:{uPullC:U.uPullC,uPullV:U.uPullV,uPeelSeg:U.uPeelSeg,uPeelV:U.uPeelV,uPeelR:U.uPeelR,uTw:U.uTw,uEye:U.uEye},
  vertexShader:`attribute vec3 aOpen;varying vec2 vXY;${DISP}
    void main(){vec3 tr=position+skinDisp(position);if(uEye>0.)tr+=aOpen*uEye+vec3(0.,0.,dot(aOpen,aOpen)*45.*uEye*(1.-uEye));vXY=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(tr,1.);}`,
  fragmentShader:`varying vec2 vXY;void main(){vec2 u=floor(clamp(vec2((vXY.x+.1)/.2,(vXY.y+.16)/.3),0.,1.)*4095.+.5);vec2 hi=floor(u/16.),lo=u-hi*16.;gl_FragColor=vec4(hi.x/255.,(lo.x*16.+lo.y)/255.,hi.y/255.,1.);}`});
pickMat.toneMapped=false;
const pickDecode=b=>{if(b[3]<128)return null;const x12=b[0]*16+(b[1]>>4),y12=b[2]*16+(b[1]&15);return {x:x12/4095*.2-.1,y:y12/4095*.3-.16};};
const setEye=u=>{U.uEye.value=u;};
/* setPerm：片目ごとのパーマのかかり具合を入れる（段階1）。変わったときだけ、開けたときのまぶたを作り直して true を返す（呼ぶ側で hairs.relid()） */
function setPerm(l,r){if(l===PL[0]&&r===PL[1])return false;PL[0]=l;PL[1]=r;U.uPerm.value.set(l,r);reopenHead();return true;}
/* shapeSync：二重・涙袋の形の数字を、シェーダーへ入れる。はじめて使うときだけ、肌のシェーダーを作り直す。二重を形で作っているあいだは、色で足していた「二重の上のかげ」（uLid.z）は使わない */
const shapeSync=()=>{const fo=EYE.dW>0,bo=EYE.bB>0,p=fP(),b=bP(),ld=LIDS[LK0.bag];if((fo||bo)&&!SHAPEON){SHAPEON=true;skin.needsUpdate=true;}if(fo&&!U.tCr.value){const q=creaseTex();U.tCr.value=q.t;U.uCr.value.set(q.v[0],q.v[1],q.v[2],q.v[3]);}
  U.uFo.value.set(p.D,p.Tf,p.r,p.L);U.uFm.value.set(tiOf(),clamp(EYE.dS||0,0,1),fo?1:0,fo&&LK0.dbl===5?1:0);U.uFa.value.set(FD.cw*(.5+.5*p.Dd),FD.ca*Math.min(1.5,Math.sqrt(p.Dd)),FD.cs*Math.min(1.5,Math.sqrt(p.Dd)),FD.su*Math.min(1.5,Math.sqrt(p.Dd)));
  U.uFh.value.set(FD.lip,FD.lipR,FD.hT,FD.hL);U.uRl.value.set(FD.rel,FD.gls,FD.fil);{const tk=Math.min(1.4,Math.sqrt(p.Tf/FD.T0)),dk=Math.min(1.5,Math.sqrt(p.Dd));U.uFs.value.set(FD.bw,FD.us,FD.hl*tk,FD.bh*dk);}U.uBg.value.set(bo?b.B:0,b.H,b.g,b.ao);U.uBt.value.set(b.I,b.P,b.O,0);U.uBw.value.set(b.wi,b.wo);U.uLid.value.z=fo?0:ld?ld[2]:0;};
const canSync=()=>{const on=!!(EYE.uT||EYE.epi);if(on){const tA=(EYE.epi||0)*EPI.a/(2*EW*1000)+.035;U.uCan.value.set(tA,tA+.07,1);if(!CANON){CANON=true;skin.needsUpdate=true;}}else U.uCan.value.set(0,0,0);};canSync();shapeSync();
/* setLook：目をその場で変える（お客さまの画面）。返すのは「形が変わったか」（変わったら、呼ぶ側で hairs.reopen() と eyes.relook() を呼ぶ。色だけなら eyes.relook() だけ） */
const eyeOut={...EYE,RE,RL,EF,EF0,YK,CORN};   /* EF0：目の玉の前後のもとの場所（eyes.js のつばが使う） */
function setLook(l){const n=lookOf(l),shp=n.shape!==LK0.shape||n.epi!==LK0.epi||n.car!==LK0.car||n.dbl!==LK0.dbl||n.dty!==LK0.dty||n.tb!==LK0.tb,ld=LIDS[n.bag];
  if(shp)for(const k of SHAPE_KEYS)EYE[k]=baseOf(n,k);EYE.look=lensOf(n.iris,n.dia,n.rim);if(n.iris2)EYE.lookL=lensOf(n.iris2,n.dia,n.rim);else{delete EYE.lookL;delete eyeOut.lookL;}LK0=n;
  U.uLid.value.set(ld?ld[0]:0,ld?ld[1]:0,ld?ld[2]:0);if(ld&&!LIDON){LIDON=true;skin.needsUpdate=true;}
  if(shp)reopenHead();Object.assign(eyeOut,EYE);canSync();shapeSync();return shp;}
/* applyOver：えらんである目の形の数字（SHAPE_KEYS）を、いったん選択肢の値にもどしてから、v の数字で上書きする（新しい頭の「標準の数値の調整」用。2026-11-25〜）。呼ぶ側で hairs.reopen() と eyes.relook() */
/* 組になっている数字（切れこみの深さ inD と位置 inT など）は、片方が 0 だと式が 0÷0 になって目のまわりの網がこわれる（2026-11-25、作者の報告：「そのまま」で目頭の切れこみを少しでも動かすと、下まぶたに穴）。0 のほうは「ぱっちり」の値で埋める */
const OVER_PAIR=[['inD',['inT']],['inK',['inA']],['arch',['archW']],['gl',['glT','glW']]];
function applyOver(v){for(const k of SHAPE_KEYS)EYE[k]=baseOf(LK0,k);if(v)for(const k in v)if(isFinite(+v[k]))EYE[k]=+v[k];for(const [a,bs] of OVER_PAIR)if(EYE[a])for(const b of bs)if(!(EYE[b]>0))EYE[b]=SHAPES[1][b];reopenHead();Object.assign(eyeOut,EYE);canSync();shapeSync();}
const lookVals=()=>{const o={};for(const k of SHAPE_KEYS)o[k]=EYE[k]||0;return o;};
/* tune：ふちの8つの数字を、じかに入れる（確認用の「調整」。本番のドメインでは出さない）。null を渡すと、えらんである目の形にもどす。呼ぶ側で hairs.reopen() と eyes.relook() */
function tune(c,raw){for(const k of CURVE_KEYS){const r=CURVE_RANGE[k];EYE[k]=c?(raw?+c[k]||0:clamp(+c[k]||r[2],r[0],r[1])):baseOf(LK0,k);}reopenHead();Object.assign(eyeOut,EYE);canSync();shapeSync();}   /* raw＝範囲に収めない（自動の点検が、範囲の外をさがすときだけ） */
const curve=()=>{const o={};for(const k of CURVE_KEYS)o[k]=EYE[k]||0;return o;};
/* 新しい頭の肌（共通の頭の skin.js）に、目の形の色と面の向きの式をわたす（2026-11-25〜、顔ぜんぶのメイクの計画の1）。
   式は、上の今の顔のものと同じ。ちがうのは、①vXY は新しい頭のもとの場所 vP0.xy（目のまわりは、今の顔と同じ正面の場所）、②帯をのばして読む肌の絵（tex）と、描いた二重の線の引き算（unCr）は、skin.js がわたす。
   uniforms は今の顔の U をそのまま使う（setLook・tune で、いっしょに変わる） */
function eyeSkinGL(tex){const live=cornerLive,on=CNON;if(live){CNON=true;EPL=true;}   /* cornerLive：式の中の wxf・wyf を、数字を uniform にしたもの（cornerGLu）で書く。WXG・WYG はいつも wxf・wyf を呼ぶ */
  try{return {key:who+(live?'cL':CNON?JSON.stringify(CN):''),
  pars:`uniform float uEye;uniform vec3 uLid,uCan,uBase;vec2 vXY;${live?cornerGLu()+'uniform vec4 uEP;uniform vec2 uEC;':cornerGL()}`+shapeParsR(false),
  map:`vXY=vP0.xy;if(uEye>0.||uFm.w>0.){float t=clamp((${WXG('abs(vXY.x)')}-${EPL?'uEP.w':(EX-EW).toFixed(5)})/${(2*EW).toFixed(5)},0.,1.),s=max(sin(3.14159265*t),0.),yp=vXY.y<0.?vXY.y/${YK}:vXY.y,y0=yp-(${EPL?'uEP.y':EY}+mix(-.0014,.0002,t)-.0031*pow(s,.9)${WYG('t')});`+shapeGL0r(tex)+lidGLr()+canGLr()+shapeGLr()+'}',
  normal:EYE_NORM_GL,
  uniforms:Object.assign({uFo:U.uFo,uFm:U.uFm,uFa:U.uFa,uBg:U.uBg,uBt:U.uBt,uCr:U.uCr,uFh:U.uFh,uFs:U.uFs,uBw:U.uBw,uRl:U.uRl,uLid:U.uLid,uCan:U.uCan,uBase:U.uBase},live?{uCn:U.uCn,uCe:U.uCe,uEP:U.uEP,uEC:U.uEC}:{}),
  lid:{EX,EY,EW,YK,FOLD}};}finally{CNON=on;EPL=false;}}
/* setCorner：目頭・目尻の先を、顔を作ったあとで変える（共通の頭。2026-11-25〜）。c＝{cIx,cIy,cOx,cOy}（mm、CORNER_RANGE に収める。raw＝収めない）。変わったら true。
   このあと：目の玉は eyes.relook()、毛は作り直す、共通の頭の点は corner.js で置きなおして aOpen なども作り直す。今の顔の網・肌の絵は変わらない（見比べるときは、corner を入れて顔を作る） */
/* setDepth：目の玉の前後を、顔を作ったあとで変える（共通の頭。2026-11-25〜、出目・奥目の案A）。v＝mm（＋前・−奥。DEPTH_RANGE に収める。raw＝収めない）。変わったら true。
   このあと：目の玉は eyes.relook()、毛は作り直す、共通の頭の点は corner.js で置きなおして aOpen なども作り直す（setCorner と同じ） */
function setDepth(v,raw){const o=EF;dpSet(v,raw);eyeOut.EF=EF;return EF!==o;}
/* setBone：まわりの骨（案B）を、顔を作ったあとで変える。c＝{b, s}（mm）。変わったら true。このあとは setDepth と同じ（毛を作り直す、共通の頭の点を置きなおす） */
function setBone(c,raw){const o=BN;bnSet(c,raw);return BN.b!==o.b||BN.s!==o.s;}
/* setPos：目の位置を、顔を作ったあとで変える（計画の6の2）。c＝{x, y}（mm、POS_RANGE に収める。raw＝収めない）。変わったら true。
   このあとは setDepth と同じ：目の玉は eyes.relook()、毛は作り直す、共通の頭の点は corner.js で置きなおして aOpen なども作り直す、肌の絵（目のまわりの色）は焼き直す（skin.js の eyeD） */
function posSet(c,raw){const v=k=>{const x=c&&isFinite(+c[k])?+c[k]:0,r=POS_RANGE[k];return (raw?x:clamp(x,r[0],r[1]))*.001;};posM(v('x'),v('y'));}
function posM(px,py){PX=px;PY=py;EX=EX0+PX;EY=EY0+PY;CAI=EX-EW+CT*2*EW;CAO=EX+EW-CT*2*EW;BONE_G.s[0]=EX;BONE_G.s[1]=.002+PY*SOCK_Y;cnEnds();PZ=PX||PY?(skullAt(EX,EY)-skullAt(EX0,EY0))*POS_Z:0;EF=EF0+DP*.001+PZ;}
/* skullAt：頭の丸み（PROF と RCUR）だけの前後。目のかたまりを動かした先で、頭の面が前へ出る・うしろへ下がる分だけ、目の玉とまぶたも前後へ動かす（PZ）。目尻の側（こめかみ）へ離すと面が下がるので、玉が出っぱって目の下にかげができていた */
function skullAt(x,y){const ax=Math.abs(x),rc=RCUR(y);return PROF(y)-(rc-Math.sqrt(Math.max(rc*rc-ax*ax,rc*rc*.03)));}
function setPos(c,raw){const ox=PX,oy=PY;posSet(c,raw);eyeOut.EF=EF;eyeOut.EF0=EF0+PZ;   /* EF0（eyes.js のつば・目頭のくぼみ）も、頭の面についていく分だけ */U.uCe.value.set(EXI,CAI,CAO,EXO);U.uEP.value.set(...epV());U.uEC.value.set(...ecV());if(U.tCr.value&&(PX!==ox||PY!==oy)){const q=creaseTex();U.tCr.value.dispose();U.tCr.value=q.t;U.uCr.value.set(q.v[0],q.v[1],q.v[2],q.v[3]);}return PX!==ox||PY!==oy;}
/* restOf：目の位置を 0 にしたときの値で fn を計算する（眉は、ずらす前の目の式で生やす。brows.js にわたす lidY） */
function restOf(fn){if(!PX&&!PY)return fn();const ox=PX,oy=PY;posM(0,0);try{return fn();}finally{posM(ox,oy);}}
function setCorner(c){const o=CN;cnSet(c);U.uCn.value.set(CN.cIx,CN.cIy,CN.cOx,CN.cOy);U.uCe.value.set(EXI,CAI,CAO,EXO);return !(CN.cIx===o.cIx&&CN.cIy===o.cIy&&CN.cOx===o.cOx&&CN.cOy===o.cOy);}
return {eyeSkinGL,eyeS,applyOver,lookVals,SHAPE_KEYS,g,head,skin,U,DISP,F,P,N,toY,toP,who,CH,openMap,setEye,setLook,setLensCol,lensRGB:k=>{const L=IRIS[k];return L?{c:L.full||L.lens,rim:L.full?null:L.rim}:null;}/* カラコンをかえるのボタンの絵の色（2026-11-27） */,setPerm,PERM,CAP,EPI,epiK,FD,edge,bagAt,foldAt,hoodAt,hoodFwd,rootMap,hoodGL,tune,curve,CURVE_KEYS,CURVE_RANGE,CORNER_KEYS,CORNER_RANGE,setCorner,setDepth,DEPTH_RANGE,DPW,setBone,BONE_RANGE,setPos,POS_RANGE,get pos(){return {x:PX*1000,y:PY*1000};},lidY0:ax=>restOf(()=>toY(lidY(ax))),get bone(){return {b:BN.b,s:BN.s};},boneAt:(x,y)=>BN.b||BN.s?boneAt(Math.abs(x),toP(y)):0,faceBase:(x,y,nm)=>faceBase(x,toP(y),nm),get depth(){return DP;},get EF(){return EF;},get corner(){return {cIx:CN.cIx*1000,cIy:CN.cIy*1000,cOx:CN.cOx*1000,cOy:CN.cOy*1000,on:CNON};},CORNER_IN,CORNER_OUT,get cornerPick(){return (()=>{const at=(L,x,y)=>L.findIndex(q=>Math.abs((q?q[0]:0)-x*1000)<1e-6&&Math.abs((q?q[1]:0)-y*1000)<1e-6);return {ci:at(CORNER_IN,CN.cIx,CN.cIy),co:at(CORNER_OUT,CN.cOx,CN.cOy)};})();}/* いまの先の形が、えらぶ所のどのボタンか（−1＝どれでもない＝確認用のつまみ・# で入れた形） */,cornerGL,WXG,WYG,wyT,tAt:eyeT,axAt:t=>{const a=lerp(EX-EW,EX+EW,t);return CNON?wxInv(a):a;},get look(){return LK0;},eye:eyeOut,lidY:ax=>toY(lidY(ax)),shade,wax,redm,MK:MKR,mkP,mkL,mkG,pickMat,pickDecode,bx,by,BPX,BW,BH,BX0,BY0,BWM,BHM,rr,seed,C:{RX,RY,RZ,get EX(){return EX;},get EY(){return EY;},EX0,EY0,EW,MY,MW,WID,get EXI(){return EXI;},get EXO(){return EXO;}}};   /* EX・EY は目の位置（setPos）で動く。いつも C.EX のように読む（作ったときに写しておかない） */
}
