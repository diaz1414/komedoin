/* 鼻の角栓除去（仮）技術試作1（2026-12-03、枝 kakusen-prototype）
   メイクシミュレーターのリアルな顔（共通の頭）で、部長の鼻の角栓をコメドプッシャーで押し出す所だけ。
   - 共通の頭（../common/head/）は読むだけ。肌が沈む・弾む（skin.js の press）の式には、ここで「輪の形の沈み」を足している（ringPatch。もとのファイルは書きかえない）
   - 眉・まつげ（../common/head/eye/・brows.js・surf.js）とターバン（../facemake/dress.js）も読むだけ
   - 1本指＝いつもプッシャー、2本指＝ずらす・つまんで寄り引き（メイクシミュレーターと同じ作法）
   - 指の記録が残る不具合の直し（resetPts・lostpointercapture・blur・visibilitychange）は最初から入れてある（アイメイク_引っ越し一覧の表0）
   # のうしろ：size=1024（肌の絵を小さく焼く。確かめ用） */
import * as THREE from '../common/three.module.min.js';
import {loadHead,loadAO,loadKnobs,applyKnobs,normalsOf} from '../common/head/fitted.js?v=6';
import {shapeWith} from '../common/head/knobs2.js?v=3';
import {createSkin,SKINS} from '../common/head/skin.js?v=5';
import {createSurf,boundFace} from '../common/head/surf.js';
import {placePores,createPlugs,noseW,noseTri,PRM,PRESS_PARS,pressGL,NOSES,BOSS_MIX,FACE_N,FACE_S0,FACE_SH,FACE_SH0,FACE2_SH,face2W,setBlood,setHole,browTop,poreEnv} from './plugs.js?v=41';
import {createTweezers} from './tweezers.js?v=2';
import {createPusher} from './pusher.js?v=5';
import {createTissue} from './tissue.js?v=10';
import {createPack} from './pack.js?v=5';import {treeEdge} from './packtree.js?v=1';
import {createCotton} from './cotton.js?v=3';
import {createLotion} from './lotion.js?v=1';
import {createMask} from './mask.js?v=2';
import {albumAdd,albumInit} from './album.js?v=7';
import {createHera} from './hera.js?v=2';
import {createSuction} from './suction.js?v=6';
import {createPaper} from './paper.js?v=2';
import {createSounds} from './sound.js?v=4';

const $=s=>document.querySelector(s),canvas=$('#c'),busy=$('#busy');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const HP=new URLSearchParams(location.hash.slice(1)),LOCAL=!/(^|\.)oichikonnyaku\.com$/.test(location.hostname),DEV=LOCAL&&HP.has('dev');   /* DEV＝開発用の数字を出す（確認用の画面で #dev を付けたときだけ。12-07 夜、作者の「調整をひらくと文字が出て、帯をたたむと重なる」から） */
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
let CNT_ON=store.get('kakusen_cnt',1)!==0;
/* 鼻のほかの場所（眉間・あごまわり）と白ニキビ（2026-12-11、枝 hanakakusen-face1）。設定の「肌と角栓」で あり｜なし、はじめは あり。なしのときは前の版と同じ絵・重さ。
   ニキビの部品（acne.js）は、ありのときだけ読む */
const FACE_OK=!!window.FACE_OK;
/* ヘラの視点（2026-12-12、枝 hanakakusen-opview2）：告知まで、ふつうの人には出さない（index.html の head、OPVIEW_PUB）。URL に #opview があるときだけ。
   false のあいだは、視点の切りかえ・ヘラのめりこみの直し（ZF）・施術者の指は柄・ヘラ目線は1行も効かない（今の本番と同じ絵） */
const OPVIEW_OK=!!window.OPVIEW_OK;   /* 告知まで、ふつうの人には出さない（index.html の head、FACE_PUB） */
/* 12-11 夜、作者の希望：タイトルは今までどおりの鼻だけ。鼻のほかの場所・ニキビは、はじめは なし（えらぶ画面・設定で あり にする）。前に覚えた値（kakusen_face・kakusen_acne）は読まない */let FACE_ON=FACE_OK&&store.get('kakusen_face2',0)===1,ACNE_ON=FACE_OK&&store.get('kakusen_acne2',0)===1,BLOOD_ON=store.get('kakusen_blood',1)!==0,FACE_R=clamp(+store.get('kakusen_face_r',FACE_S0*100)||0,0,70)/100,ACNE_MOD=null;
/* 白ニキビの場所と数（2026-12-11、作者の希望）：場所は いくつでも（なし＝おまかせ＝今までと同じ置き方）、数は 1〜30（0＝おまかせ）。スマホに kakusen_acne_at・kakusen_acne_n */
/* 角栓の場所（2026-12-12、作者の希望：白ニキビと同じように、鼻のほかの場所をえらべるように）。[]＝おまかせ＝今までと同じ分け方（FACE_SH）。
   えらぶと、えらんだ場所だけに FACE_SH の比で割合をまわす（上限の数はふやさない）。スマホに kakusen_face_at */
/* ほお・おでこ（2026-12-14、枝 hanakakusen-face2）：場所に chk（ほお）・fore（おでこ）を足した。おまかせ（[]）は ぜんぶの場所。
   眉間・あご（FACE_SH の3つ）の分け方は前のまま（faceSh）。ほお・おでこの分け方は faceSh2（plugs.js の FACE2_SH。えらんでいなければ 0＝置かない） */
/* ほお・おでこ・フェイスライン・顔ぜんぶのタオル・広げた散らし方は、告知まで #face2 の人だけ（index.html の FACE2_PUB。FACE2_OK が false なら前の版とまったく同じ） */
const FACE2_OK=!!window.FACE2_OK,FSH=FACE2_OK?FACE_SH:FACE_SH0;
const FACE_AT_K=FACE2_OK?['mid','lipc','chin','chk','fore','line']:['mid','lipc','chin'],FACE_AT_OLD=['mid','lipc','chin'],FACE_AT_NEW=['chk','fore','line'];let FACE_AT=(()=>{const a=store.get('kakusen_face_at',[]);return Array.isArray(a)?FACE_AT_K.filter(k=>a.includes(k)):[];})();
/* サンタはひげで口のまわり・あご・フェイスラインが隠れるので、そこはえらべない・置かない（えらんであっても、サンタのあいだだけ外す） */
const sntAt=a=>WHO==='santa'?a.filter(k=>!['lipc','chin','line','lip','sub'].includes(k)):a;
const faceSh=()=>{if(WHO==='santa'){const a=sntAt(FACE_AT);return {lipc:0,chin:0,mid:!a.length||a.includes('mid')?1:0};}if(!FACE_AT.length)return undefined;let t=0;for(const k of FACE_AT_OLD)if(FACE_AT.includes(k))t+=FSH[k];const o={};for(const k of FACE_AT_OLD)o[k]=t>0&&FACE_AT.includes(k)?FSH[k]/t:0;return o;};
const faceSh2=()=>{if(WHO==='santa'){const a=sntAt(FACE_AT),c=!a.length||a.includes('chk')?.8:0,f=!a.length||a.includes('fore')?.2:0;return c+f>0?{chk:c/(c+f),fore:f/(c+f),line:0}:0;}if(!FACE_AT.length)return undefined;let t=0;for(const k of FACE_AT_NEW)if(FACE_AT.includes(k))t+=FACE2_SH[k];if(!t)return 0;const o={};for(const k of FACE_AT_NEW)o[k]=FACE_AT.includes(k)?FACE2_SH[k]/t:0;return o;};
const ACNE_AT_K=FACE2_OK?['chin','lip','mid','ala','sub','chk','fore','line']:['chin','lip','mid','ala','sub'];let ACNE_AT=(()=>{const a=store.get('kakusen_acne_at',[]);return Array.isArray(a)?ACNE_AT_K.filter(k=>a.includes(k)):[];})(),ACNE_NSEL=clamp(Math.round(+store.get('kakusen_acne_n',0)||0),0,100),ACNE_PLACED=0;
/* 白ニキビだけ（2026-12-14、ご意見箱「白ニキビだけのモードがほしい」から）：ニキビ ありのときだけ効く。角栓（ニキビでない毛穴）を出さない。スマホに kakusen_acne_only */
const PICK2_OK=!!window.PICK2_OK;   /* えらぶ画面の大きさ・長さ・白ニキビだけ・顔を回す（告知まで #pick2 の人だけ。false なら前の版と同じ） */
if(PICK2_OK){const a=document.querySelector('#lk_size'),b=document.querySelector('#lk_len');if(a)a.max=200;if(b)b.max=130;}
let ACNE_ONLY=PICK2_OK&&FACE_OK&&store.get('kakusen_acne_only',0)===1;const onlyOn=()=>ACNE_ONLY&&ACNE_ON;const wideOn=()=>FACE_ON||ACNE_ON;
const CN={sig:'',long:0};   /* のこりの本数を出すか（cntUI の上の説明） */
/* お客さま（2026-12-04、ほかの人。技術試作）：#who=shin・#who=senpai（?who= でも）。なければ、スマホに覚えた人（kakusen_who。えらぶ画面はまだない）、それもなければ部長。
   人ごとの鼻の数字と角栓の配合は plugs.js の NOSES、肌の焼き方は BAKE。#mix＝部長にも新しい種類を少しまぜる案（作者が見て決める） */
/* 専務を出すか（2026-12-08、作者の希望：専務は吸引器より話題になりそうなので、木・金あたりに作者の好きな時刻に出す。
   専務・専務のためのもの（赤ら鼻・硬い／埋まった／長い角栓、つまみの 赤ら鼻・硬さ・埋まり具合・めずらしい角栓）は、SENMU_ON が false のあいだ出さない。
   出すときは SENMU_ON を true にするだけ（index.html の .smu を隠す CSS も html.smu で外れる）。確認用の画面（本番以外）だけ #senmu で先に見られる） */
const SENMU_ON=true;   /* 2026-12-09 夜、作者の「専務をサイトに出して」で出した */if(SENMU_ON)document.documentElement.classList.add('smu');
/* サンタ（2026-12-18、枝 hanakakusen-santa。クリスマスのお客さま）：専務と同じく、部長の頭に「顔の形のつまみ」をかけ、ほおをふくらませた形（SANTA・santaPuff）。ひげ・帽子は santa.js（見た目だけ。抜く・剃るはできない。サンタのときだけ読む）。
   角栓は赤と緑が多い（plugs.js の NOSES.santa の xm）。ひげ・帽子の下には、角栓も道具の当たりも置かない（sntOK）。出す・しまうは index.html の head の SANTA_PUB（false のあいだは #santa で一度開いたスマホだけ。.snt を隠す CSS は html.snt で外れる）。サンタが出ているあいだは、お客さまをえらんだことのない人は、はじめからサンタ */
const SANTA_ON=!!window.SANTA_OK;if(SANTA_ON)document.documentElement.classList.add('snt');
const WHOS=['boss','shin','senpai'].concat(SENMU_ON?['senmu']:[],SANTA_ON?['santa']:[]),WNAME={boss:'部長',shin:'新卒',senpai:'先輩',senmu:'専務',santa:'サンタ'},WHO=(()=>{const q=new URLSearchParams(location.search).get('who')||HP.get('who');if(WHOS.includes(q))return q;const v=store.get('kakusen_who',SANTA_ON?'santa':'boss');return WHOS.includes(v)?v:'boss';})();
/* 専務（2026-12-08、枝 hanakakusen-senmu。ご意見箱の「部長より上を」から）：顔は新しく作らず、部長の頭（data/boss）に共通の頭の「顔の形のつまみ」（fitted.js の applyKnobs）をかけた形。
   目・眉・まつげは部長のまま（目の大きさのつまみはない）。肌の数字は skin.js を書きかえず、BAKE の over（地の色・てかり・毛穴・しみ・くすみ・赤み）で渡す。小鼻が広いぶん dax（小鼻の幅の差）を足す。
   赤ら鼻（小鼻・鼻先だけの赤み）は skin.js にないので、ringPatch で肌の材質に足す（専務のときだけ。ほかの人の式は変えない）。数字は Claude の下書き、作者が見て直す */
const SENMU={knobs:{alarWide:3,alarSize:25,tipSize:25,noseLong:1.6,noseHigh:1.2,hump:1.8,bridgeWide:18,jowl:3,naso:2.5,eyeBag:2.5,eyeHole:1.2,mouthCorner:1.2,hollow:.8},dax:.0025,nr:.5};
const SANTA={knobs:{alarWide:2.4,alarSize:25,tipSize:25,noseLong:-.4,noseHigh:1.6,bridgeWide:14,cheek:3,malar:2.4,jowl:2,naso:.1,eyeBag:.3,mouthCorner:-1.6,browBone:.6,chinWide:4},dax:.0025,nr:.72,
  turban:{yFront:.04,yLow:-.05,yBack:-.06,a1:34,a2:92,dip:0}};   /* turban＝帽子のふちの高さ（dress.js の TURBAN と同じ数字の意味。眉のすぐ上まで深くかぶる） */
const KNW=WHO==='senmu'?SENMU:WHO==='santa'?SANTA:null,HEADW=KNW?'boss':WHO;if(WHO==='santa')document.documentElement.classList.add('whosanta');
let SNT=null;   /* サンタのひげ・帽子（santa.js の createSanta が返すもの） */
const sntOK=(x,y,z)=>!SNT||!SNT.under(x,y,z,.0025)&&!(TBQ&&y>tbY(Math.atan2(x-TBQ.C[0],z-TBQ.C[2]))-.0165);   /* ひげの下・ひげのふちのすぐきわ・帽子のふちのふわふわの下（16.5mm）でなければ true */
/* 毛を抜く（2026-12-14、枝 hanakakusen-hair。ご意見箱の「毛抜き・鼻毛・ひげ・眉毛」から）：鼻毛・ひげ・眉のむだ毛を、それぞれ あり／なし。はじめは ぜんぶ なし（苦手な人がいるため）。
   スマホに kakusen_hair。ぜんぶ なしのときは、前の版と同じ絵・重さ・動き（hanage.js も読まない）。ひげは先輩には生やさない。専務は部長と同じ毛 */
const HAIR_OK=!!window.HAIR_OK;   /* 毛を抜く：サイトに出すまで、#hair1 を開いたスマホだけ（index.html の head、HAIR_PUB） */
let HAIR=(()=>{const o=HAIR_OK&&store.get('kakusen_hair',{})||{};return {nose:o.nose===1?1:0,beard:o.beard===1?1:0,stray:o.stray===1?1:0};})(),HE=null,HB=null,HKIT=null,HKIT_P=null;
const beardOn=()=>!!HAIR.beard&&WHO!=='santa',strayOn=()=>!!HAIR.stray&&WHO!=='santa',   /* サンタは、ひげも眉も抜けない（白いふちの下に、取れないむだ毛が残って「毛のこり」が0にならないため） */
  fuzzNeed=()=>!!(HAIR.beard&&WHO==='senpai'),hairOn=()=>!!(HAIR.nose||beardOn()||strayOn());
/* 粉瘤（2026-12-19、枝 hanakakusen-cyst-b。技術試作）：部長の左のほおの下に1個だけ。サイトに出すまで、#cyst1 を開いたスマホだけ（index.html の head、CYST_PUB。HAIR_PUB と同じ形）。
   部品（cyst.js）は、使うとき（CYST_OK＆部長＆「粉瘤　あり」）だけ読む。それ以外の人は、読みこみ・処理・絵が前の版と同じ（CY が null のまま）。
   肌の沈みとの組み合わせ方は cyst.js の先頭。P.base0・P.nor0＝粉瘤で動かす前の形（毛穴・白ニキビを置くときは、こちらを使う。ほかの毛穴の場所・乱数を変えないため） */
const CYST_OK=!!window.CYST_OK;let CYST_ON=CYST_OK&&store.get('kakusen_cyst',1)!==0,CY=null,CY_MOD=null;
/* 粉瘤をいくつか同時に置く（2026-12-20、作者の声「1個じゃ寂しい」）。CY_AT＝えらんだ場所（cyst.js の CYST_SITES の名前。スマホに kakusen_cyst_at、はじめは CY_AT0）
   - 1つずつの入れもの（CYS の x）：肌の形 CY・中身 ooze・袋 sac・縫い目 stch・軟膏 oint・ガーゼ gzp と、進み具合 SK・CC・CQ・prog（パンチ）。道具（パンチ・針と糸・ティッシュ・紙・案内）は1つを使い回す
   - CYA＝いま相手にしている粉瘤。道具を当てた所の粉瘤に、ひとりでに切りかわる（cyPick。袋を引いている・見せている・パンチの栓を見せている・縫っている途中は、切りかえない）
   - ふだんの CY・ooze・SK・CC…は、いつも CYA のもの。ほかの粉瘤の分は cyEach（順に入れかえて呼んで、もどす）で進める。動いていなければ、ほとんど何もしない */
const CY_AT_K=['chkr','chkl','fore','chin'],CY_AT0=['chkr','fore'];let CY_AT=(()=>{const a=store.get('kakusen_cyst_at',null);const b=Array.isArray(a)?CY_AT_K.filter(k=>a.includes(k)):[];return b.length?b:CY_AT0.slice();})(),CYS=[],CYA=null,CX=null,CYSH=null;
const cystWant=()=>CYST_OK&&CYST_ON&&WHO==='boss',cyOn=()=>!!(CY&&CY.st.on);
function cySwap(x){if(x===CX)return;if(CX){CX.prog=PN.prog;CX.bl=PN.bl;}CX=x;if(!x){CY=null;ooze=sac=stch=oint=gzp=null;return;}CY=x.CY;ooze=x.ooze;sac=x.sac;stch=x.stch;oint=x.oint;gzp=x.gzp;SK=x.SK;CC=x.CC;CQ=x.CQ;PN.prog=x.prog;PN.bl=x.bl;}
function cyEach(fn,all){if(!CYS.length)return;const a=CX;for(const x of CYS)if(all||x.CY.st.on){cySwap(x);fn(x);}cySwap(a);}
const _cnL=[0,0,0];
/* 点（頭の座標）に近い粉瘤。なければ null。場所どうしは 54mm 以上はなれているので、1つに決まる */
function cyNear(p,R=.027){let b=null,bd=R;for(const x of CYS){if(!x.CY.st.on)continue;x.CY.loc(p,_cnL);if(Math.abs(_cnL[2])>.022)continue;const d=Math.hypot(_cnL[0],_cnL[1]);if(d<bd){bd=d;b=x;}}return b;}
const cyNearXYZ=(x,y,z,R)=>CYS.some(q=>q.CY.st.on&&q.CY.nearP(x,y,z,R));
const cyFree=()=>!CK.snap&&TW.ph!=='sac'&&SK.ph==='idle'&&PN.ph==='idle'&&SE.t<0;
/* 相手にする粉瘤を切りかえる。前の粉瘤に残っている「道具が押している分」は、もどしておく */
function cySwitch(x){if(!x||x===CYA)return;if(CYA){PN.pd=0;PN.snap=false;if(CY.st.pd||CY.st.tw||CY.st.tent){CY.st.pd=CY.st.tw=CY.st.tent=0;CY.st.dirty=true;}}CYA=x;cySwap(x);ccUI();cygT=9;S.dirty=true;}
function cyPick(p){if(CYS.length<2||!p)return;const x=cyNear(p);if(x&&x!==CYA&&cyFree())cySwitch(x);}
/* いま道具が当たっている所（sim のはじめに、毎コマ） */
function cyPickNow(){if(CYS.length<2)return;const st=stroke||fstroke||pstroke||sestroke||gzstroke||nstroke||tstroke||hstroke||sstroke,h=st?st.hit:hover;if(h&&h.p)cyPick(h.p);}
/* 「調整」の肌のつまみ（段階3）：.5＝そのお客さまの標準。赤ら鼻は専務の .5 から、ほかの人は 0 から（.5 より上で足す）。テカリは焼くときの shine を倍・半分へ */
const lk5=v=>v==null?.5:v,nrVal=()=>{const v=lk5(S.look.nr),b=KNW?KNW.nr:0;return b*Math.min(1,v/.5)+Math.max(0,(v-.5)/.5)*.6;},nrUse=()=>!!KNW||lk5(S.look.nr)>.504;
const bakeOver=()=>{const b=Object.assign({},BAKE[WHO]),v=lk5(S.look.shine);if(Math.abs(v-.5)>.004)b.shine=Math.min(1.6,(b.shine||0)*Math.pow(2,(v-.5)*2));const t=(lk5(S.look.dull)-.5)*2;if(Math.abs(t)>.008){const b0=b.base||SKINS[HEADW].base,d0=b.dull||0;b.base=t>0?b0.map((c,i)=>Math.round(c*(1-.2*t)*(1-[0,.02,.04][i]*t))):b0.map(c=>Math.round(Math.min(250,c*(1-.12*t))));b.dull=t>0?Math.min(1,d0+.45*t):d0*(1+t);}return b;};   /* 肌のくすみ（2026-12-08 夜）：50＝その人のまま。上げると地の色を暗く少し黄みに（100で×0.8）＋くすみ、下げると明るく（0で×1.12）、くすみなし */
const tnOf=()=>({dirt:lk5(S.look.dirt),len:lk5(S.look.len),hrd:lk5(S.look.hrd),nk:lk5(S.look.nk),hair:lk5(S.look.hair)});   /* 頭・目・さえぎりのファイルは部長のもの */
const BAKE={boss:{shine:.55,pore:1.7},shin:{shine:.5,pore:1.35},senpai:{shine:.26,pore:.75},senmu:{shine:1,pore:2.3,base:[178,137,112],spot:18,dull:.25,red:.2,under:.9,dax:.0026+SENMU.dax},santa:{shine:.75,pore:2,base:[238,200,180],spot:4,dull:0,red:1,under:.1,dax:.0026+SANTA.dax}},MIX=WHO==='boss'&&!HP.has('nomix')?(SENMU_ON?BOSS_MIX:Object.assign({},BOSS_MIX,{nk:null})):null;   /* 部長にも毛まじりとあとから白を少し（作者の OK、12-04）。#nomix で前の部長（手元の見比べ用） */
let touch=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches);
/* 指かどうか（2026-12-06、ご意見箱「Android で道具の位置をずらしても、指と同じ位置に出る」から）。
   道具を指の上にずらすのは pointerType が mouse でないときだけ。端末によっては指でも mouse と届くことがある（Android のタブレット・ペン対応の機種・アプリの中のブラウザなど）。
   その直前（0.8秒以内）に touchstart が来ていたら、または sourceCapabilities.firesTouchEvents（Chrome）なら、指としてあつかう。指の端末と分かったら body.touch も付ける（道具の位置の行を出す） */
let lastTouch=-1e9;
document.addEventListener('touchstart',()=>{lastTouch=performance.now();if(!touch){touch=true;document.body.classList.add('touch');try{fgHandsUI();}catch(e){}}},{capture:true,passive:true});
const ptype=e=>e.pointerType==='mouse'&&(performance.now()-lastTouch<800||(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents))?'touch':(e.pointerType||'touch');
/* 軽い画質（2026-12-04、ご意見箱の「顔が出ない・白いまま」（Android）と「低スペック用の設定を」から）：肌の絵 1024、描く細かさ 1.25 倍まで、かげの地図 1024。
   「調整」の「画質」でえらぶ（kakusen_lite：1＝軽く、0＝ふつう）。えらんでいないスマホは、前回さいごまで読みこめなかった・3Dの画面が消えたことがあると、次から自動で軽くする（kakusen_boot_pend・kakusen_lite_auto） */
const LITE_PICK=store.get('kakusen_lite',null),BOOT_PEND=store.get('kakusen_boot_pend',0);
if(LITE_PICK==null&&BOOT_PEND)store.set('kakusen_lite_auto',1);
const LITE=HP.has('lite')||LITE_PICK===1||(LITE_PICK==null&&!!store.get('kakusen_lite_auto',0));
const SKIN_SIZE=HP.get('size')==='1024'||LITE?1024:2048;
store.set('kakusen_boot_pend',1);   /* さいごまで読めたら 0 にもどす（boot のおわり） */

/* ===== 場面 ===== */
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:LOCAL});renderer.setPixelRatio(Math.min(devicePixelRatio||1,LITE?1.25:2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;   /* かげの地図は、見る向きが変わったときだけ作り直す（押しているあいだは作り直さない。軽くするため） */
renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.06;
/* GPU の名前（GA4 の game_start・context_lost・boot_ok に gpu として送る。読めなければ空） */
const GPU=(()=>{try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return String(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).slice(0,60);}catch(e){return '';}})();
const scene=new THREE.Scene();scene.background=new THREE.Color(0xD6D0C6);
const cam=new THREE.PerspectiveCamera(12,1,.05,6);
const rig=new THREE.Group();scene.add(rig);
const hemi=new THREE.HemisphereLight(0xfff9f3,0xa8a29b,.62),key=new THREE.DirectionalLight(0xfff6ec,2.5),rim=new THREE.DirectionalLight(0xece8e2,.12);rim.position.set(.9,.25,-.8);
for(const l of [key,rim]){rig.add(l);rig.add(l.target);}rig.add(hemi);key.position.set(-.42,.5,.76).normalize().multiplyScalar(.8);
key.castShadow=true;{const s=key.shadow;s.mapSize.set(LITE?1024:2048,LITE?1024:2048);s.camera.left=-.24;s.camera.right=.24;s.camera.top=.26;s.camera.bottom=-.26;s.camera.near=.2;s.camera.far=1.4;s.bias=-.0004;s.normalBias=.0011;s.radius=7;}
const LDIR={value:new THREE.Vector3(0,.5,.8)};

/* 視点：yaw・pitch（度）、tgt（見るまんなか）、span（たての見える幅 m。zoom で割る） */
const NOSE=new THREE.Vector3(0,-.034,.1);
const V={yaw:0,pitch:0,tgt:NOSE.clone(),span:.066,zoom:1,flip:0,roll:0},VT=null,LIM={sMin:.011,sMax:.26,yaw:80,pMin:-65,pMax:72};   /* 2026-12-03 公開の準備で広げた（作者：上から見たい人もいる。カメラを自由に） */
/* 見せ場（ティッシュを裏返した所・はがしたパックの裏）を、指で回して・寄って見る（2026-12-05、ご意見箱の整理 12-04 夜の B2-3「取った角栓をじっくり見たい」）。
   q＝遊ぶ人が回した分（カメラから見た向きで持つ。カメラが動いても、画面の上で同じ回り方）、z＝寄り（大きさの倍率）、ox・oy＝画面の上でずらした分（px）。
   見せはじめと、しまうときにもとにもどす（svReset）。near＝見せ場のあいだ（手前の面で切れないように、カメラの描きはじめを近くに） */
const SV={q:new THREE.Quaternion(),z:1,ox:0,oy:0,used:0,w:0,near:0,rot:0,zmax:1,mv:0,drag:null,pin:null};
/* 施術者の視点（2026-12-06、作者の希望：まつげサロンの「施術者」のように、頭の側から鼻を見下ろす）：flip＝1 のあいだは画面が逆さ（あごが上）。カメラの場所は同じ pitch の正面側と同じで、画面を180°回しただけ。
   「顔をまわす」で上へ回しつづけて頭の上を越えると入れかわる（orbit の ORB.over。#opview のときだけ）。ヘラを持っているときは下の列の「施術者」で一発で（VIEWS.op） */
const OPV={pMin:8,over:7,roll:.42};
/* ヘラの視点（2026-12-06、作者の画面録画と「持つところがじゃま。ヘラの真上、平行の位置にカメラを。スプーンの口の所がずっと見えるように」から）：
   HV.mode＝front（正面。今までどおり）／op（施術者：頭の側から見下ろしたまま。ヘラはいつも画面の上を向き、柄は画面の下。指＝柄の持つ所）／
   ride（ヘラ目線：カメラがヘラの柄の側の上に乗ってついていく。指を上へ＝前へ、左右＝横へ。2本指でひねる＝向きを回す、つまむ＝寄る）。
   ride のカメラ：CH.tg（見るまんなか）・CH.dir（まんなかからカメラへの向き）・CH.up（画面の上＝ヘラの進む向き）。「顔をまわす」で上下＝el、左右＝向き。
   CH.fol＝進む向きについていく（1）｜固定（0）。作者がまだ決めていないので、#opview のときだけ設定でくらべられる（#rfRow、スマホに kakusen_ride_fol） */
const HV={mode:'front'},CH={hit:null,hd:new THREE.Vector3(0,1,0),el:64,ee:64,span:.034,fy:.36,fol:OPVIEW_OK&&store.get('kakusen_ride_fol',1)===0?0:1,zoom:1,tg:new THREE.Vector3(),dir:new THREE.Vector3(0,0,1),up:new THREE.Vector3(0,1,0),ok:0},BL={t:1,p:new THREE.Vector3(),q:new THREE.Quaternion()};
const rideOn=()=>OPVIEW_OK&&HV.mode==='ride'&&CH.ok&&HR.mode&&G.ph==='play';
function blendStart(){place();BL.p.copy(cam.position);BL.q.copy(cam.quaternion);BL.t=0;S.dirty=true;}
const VIEWS={op:[0,56,.062,1],care:[0,3,.074],front:[0,0,.066],top:[0,46,.06],right:[42,2,.056],left:[-42,2,.056],under:[0,-38,.056],wide:[0,0,.2]};
let camTo=null,PANEL=150;const PUSH={k:0,c:new THREE.Vector3(),z:.13},TWZ={k:0,s:0,c:new THREE.Vector3()},_tg=new THREE.Vector3();
/* 押しこんでいるあいだ（PUSH.k＝0〜1）は、当てている所（PUSH.c）を中心に、画面ごと少し寄る。当てている所は画面の上で動かない（指の下のまま） */
function place(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1,y=V.yaw*Math.PI/180,p=V.pitch*Math.PI/180,tv=Math.tan(cam.fov*Math.PI/360),asp=w/h,ps1=1-PUSH.z*PUSH.k,ps2=1-TWZ.s*TWZ.k,ps=ps1*ps2,sp=V.span/V.zoom*ps,hv=Math.max(1,h-PANEL),D=Math.max(sp/2/tv,sp*.8/2/(tv*w/hv))*h/hv;
  let tg=V.tgt;if(PUSH.k>0)tg=_tg.copy(V.tgt).sub(PUSH.c).multiplyScalar(ps1).add(PUSH.c);if(TWZ.k>0)tg=_tg.copy(tg).sub(TWZ.c).multiplyScalar(ps2).add(TWZ.c).lerp(TWZ.c,TWZ.k*.8);   /* 画面のまんなかへも寄せる（鼻のはしで抜いても見えるように） */   /* ピンセットで抜いた1本を見せるあいだ（TWZ.k）は、ぶら下がった角栓に寄る */
  cam.aspect=asp;let ly=y,lp=V.pitch,Dn=D;
  if(rideOn()){Dn=rideD(ps);tg=CH.tg;cam.position.copy(CH.tg).addScaledVector(CH.dir,Dn);cam.up.copy(CH.up);cam.lookAt(CH.tg);ly=Math.atan2(CH.dir.x,CH.dir.z);lp=Math.asin(clamp(CH.dir.y,-1,1))*180/Math.PI;}   /* ヘラ目線：カメラはヘラの柄の側の上から、刃先を見下ろす（画面の上＝ヘラの進む向き） */
  else{cam.position.set(tg.x+D*Math.sin(y)*Math.cos(p),tg.y+D*Math.sin(p),tg.z+D*Math.cos(y)*Math.cos(p));cam.up.set(0,1,0);cam.lookAt(tg);if(V.roll)cam.rotateZ(V.roll*Math.PI/180);}
  if(BL.t<1){const k=ss(0,1,BL.t);cam.position.lerpVectors(BL.p,cam.position,k);cam.quaternion.slerpQuaternions(BL.q,cam.quaternion,k);Dn=cam.position.distanceTo(tg);}   /* 視点の切りかえ（ヘラ目線に入る・出る）は、前のカメラからなめらかに */
  cam.near=SV.near?.012:Math.max(.02,Dn-.3);cam.far=Dn+.6;   /* 見せ場で回す・寄るあいだは、手前の面で切れないように近くまで描く（2026-12-05） */
  cam.setViewOffset(w,h,0,PANEL/2,w,h);   /* 下の板のぶん、顔を上へ寄せる */
  cam.updateProjectionMatrix();cam.updateMatrixWorld();rig.position.copy(tg);
  /* 光はカメラについてくる。ただし上から見るとき（上下 2°より上）は、光の上下を4分の1だけついてこさせる（2026-12-03。そのままだと、光が頭の上のうしろから来て、眉の影が鼻すじにかぶる）。2°以下（今までの見る所）は前と同じ */
  {const pe=lp<=2?lp*Math.PI/180:(2+(lp-2)*.25)*Math.PI/180;rig.rotation.set(-pe,ly,0,'YXZ');}rig.updateMatrixWorld(true);
  LDIR.value.copy(key.position).normalize().applyQuaternion(rig.quaternion);}
/* ヘラ目線のカメラの、刃先の少し手もと（CH.tg）からの距離（place と rideStep で同じ式） */
function rideD(ps=1){const w=canvas.clientWidth||1,h=canvas.clientHeight||1,tv=Math.tan(cam.fov*Math.PI/360),hv=Math.max(1,h-PANEL),sr=CH.span/CH.zoom*ps;return Math.max(sr/2/tv,sr*.8/2/(tv*w/hv))*h/hv;}
function clampV(){V.yaw=clamp(V.yaw,-LIM.yaw,LIM.yaw);V.pitch=clamp(V.pitch,V.flip?OPV.pMin:LIM.pMin,LIM.pMax);V.zoom=clamp(V.zoom,V.span/LIM.sMax,V.span/LIM.sMin);
  const d=V.tgt.clone().sub(NOSE),m=.03+.06*clamp((V.span/V.zoom-.04)/.2,0,1);if((wideOn()||PICK2_OK&&G.ph==='pick')&&FACE2_OK||G.ph==='care'){d.x=clamp(d.x,-Math.max(m,.076),Math.max(m,.076));d.y=clamp(d.y,-Math.max(m,.082),Math.max(m*1.6,.102));d.z=clamp(d.z,-.08,.02);}else if(cyOn()){d.x=clamp(d.x,-Math.max(m,.066),Math.max(m,.066));d.y=clamp(d.y,-Math.max(m,.09),Math.max(m*1.6,.092));d.z=clamp(d.z,-.05,.02);}   /* 粉瘤があるとき：ほおの下まで寄れる（はじめの見え方は今のまま。勝手には寄らない） */
  else if(hairOn()){d.x=clamp(d.x,-Math.max(m,.05),Math.max(m,.05));d.y=clamp(d.y,-Math.max(m,.085),Math.max(m*1.6,.08));d.z=clamp(d.z,-.036,.02);}   /* 毛があるとき：眉・あごの横まで寄れる */
  else if(wideOn()||PICK2_OK&&G.ph==='pick'){d.x=clamp(d.x,-Math.max(m,.034),Math.max(m,.034));d.y=clamp(d.y,-Math.max(m,.072),Math.max(m*1.6,.064));d.z=clamp(d.z,-.032,.02);}   /* 眉間・あごまで寄れる（はじめの見え方は今のまま）。2026-12-14：ほおの外側・おでこの上まで（前は 横 ±.034・上 .064・奥 −.032） */
  else{d.x=clamp(d.x,-m,m);d.y=clamp(d.y,-m,m*1.6);d.z=clamp(d.z,-.02,.02);}V.tgt.copy(NOSE).add(d);}
function setView(k){const q=VIEWS[k];if(!q)return;if(HV.mode==='ride'){blendStart();HV.mode=k==='op'?'op':'front';CH.ok=0;hvUI();}const fl=q[3]?1:0;camTo={yaw:q[0],pitch:q[1],span:q[2],tgt:NOSE.clone(),t:0,roll:fl?180:0,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone(),roll:V.roll}};if(V.flip!==fl){V.flip=fl;ROLL.to=null;opUI();}S.view=k;for(const b of document.querySelectorAll('#views button'))b.classList.toggle('on',b.dataset.v===k);S.dirty=true;}
function camStep(dt){if(!camTo)return;camTo.t=Math.min(1,camTo.t+dt/.45);const k=ss(0,1,camTo.t),f=camTo.from;V.yaw=lerp(f.yaw,camTo.yaw,k);V.pitch=lerp(f.pitch,camTo.pitch,k);V.span=lerp(f.span,camTo.span,k);V.zoom=1;V.tgt.lerpVectors(f.tgt,camTo.tgt,k);V.roll=lerp(f.roll,camTo.roll,k);if(camTo.t>=1)camTo=null;S.dirty=true;}
const unView=()=>{camTo=null;S.view='';for(const b of document.querySelectorAll('#views button'))b.classList.remove('on');};
const _rc=new THREE.Raycaster(),_pl=new THREE.Plane(),_nv=new THREE.Vector3(),vR=new THREE.Vector3(),vUp=new THREE.Vector3();
function ndc(x,y){const w=canvas.clientWidth,h=canvas.clientHeight;return {x:x/w*2-1,y:-(y/h)*2+1};}
function planePt(x,y,out){const k=PUSH.k;PUSH.k=0;place();PUSH.k=k;_rc.setFromCamera(ndc(x,y),cam);cam.getWorldDirection(_nv);_pl.setFromNormalAndCoplanarPoint(_nv,V.tgt);return _rc.ray.intersectPlane(_pl,out)?out:null;}
function zoomAt(x,y,f){const a=planePt(x,y,new THREE.Vector3());V.zoom*=f;clampV();if(a){const b=planePt(x,y,new THREE.Vector3());if(b)V.tgt.add(a.sub(b));}clampV();unView();S.dirty=true;}
function panPx(dx,dy){place();const D=cam.position.distanceTo(V.tgt),k=2*D*Math.tan(cam.fov*Math.PI/360)/canvas.clientHeight;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);V.tgt.addScaledVector(vR,-dx*k).addScaledVector(vUp,dy*k);clampV();unView();S.dirty=true;}
let orbMv=0;
function orbit(dx,dy){if(ORB.on&&orbMv<60&&(orbMv+=Math.hypot(dx,dy))>=60){document.body.classList.remove('orbhint');store.set('kakusen_orb_ok',1);track('orb_first',{});}
  if(rideOn()){CH.el=clamp(CH.el+dy*.3,56,88);rideTurn(-dx*.006);S.dirty=true;return;}   /* ヘラ目線：上下で高さ、左右で向き */
  const s=V.flip?-1:1;V.yaw-=dx*.4*s;const np=V.pitch+dy*.3*s;
  if(OPVIEW_OK){if(np>LIM.pMax&&!ROLL.to){ORB.over+=np-LIM.pMax;if(ORB.over>OPV.over)flipView();}else if(np<LIM.pMax-.01)ORB.over=0;}   /* 頭の上を越えて、施術者の視点へ・もどる（#opview のときだけ） */
  V.pitch=np;clampV();unView();S.dirty=true;}
/* 逆さのあいだ（V.flip）は、指の向きも逆に（画面の上で、同じつかみ心地） */
const ROLL={to:null,from:0,t:0};
function flipView(){V.flip=V.flip?0:1;ORB.over=0;ROLL.to=V.flip?180:0;ROLL.from=V.roll;ROLL.t=0;HV.mode=V.flip?'op':'front';opUI();track('op_view',{on:V.flip,how:'orbit'});S.dirty=true;}
function rollStep(dt){if(ROLL.to==null)return;ROLL.t=Math.min(1,ROLL.t+dt/OPV.roll);V.roll=lerp(ROLL.from,ROLL.to,ss(0,1,ROLL.t));if(ROLL.t>=1)ROLL.to=null;S.dirty=true;}
function opUI(){document.body.classList.toggle('opv',!!V.flip);hvUI();}
function hvUI(){for(const b of document.querySelectorAll('#hrView button'))b.classList.toggle('on',b.dataset.hv===HV.mode);document.body.classList.toggle('ride',HV.mode==='ride');}
function viewReset(){CH.ok=0;V.flip=0;V.roll=0;ROLL.to=null;ORB.over=0;HV.mode='front';opUI();}
/* 回す（2026-12-03、作者の希望：カメラを自由に・細かく）：オンのあいだは、1本指でなぞると顔のまわりを回る（押さない）。2本指は今までどおり、ずらす・寄り引き */
const ORB={on:false,over:0};
/* はじめての「顔をまわす」（2026-12-10、作者の希望：視点を動かすことに気づかず、寄り引きだけで遊ぶ人が多い）：蒸しタオルをとったあと、一度だけ、指でなぞって顔をまわしてもらう。
   自分で60px回して指をはなすと終わり（回した向きのまま）、左上の「顔をまわす」を3.5秒光らせる。「とばす」・道具をえらぶ・札を押すでも終わる。スマホに kakusen_maw。手元（localhost）では #maw のときだけ */
const MAW={on:false,t:0};
function mawStart(){if(store.get('kakusen_maw',0)||(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!HP.has('maw')))return;
  orbMv=0;orbSet(1);MAW.on=true;MAW.t=performance.now();document.body.classList.add('maw','orbhint');track('maw_start',{});}
function mawEnd(how){if(!MAW.on)return;MAW.on=false;store.set('kakusen_maw',1);document.body.classList.remove('maw');if(ORB.on)orbSet(0);
  track('maw_end',{how,sec:Math.round((performance.now()-MAW.t)/100)/10});
  if(G.ph==='play'){document.body.classList.add('mawk');setTimeout(()=>document.body.classList.remove('mawk'),3500);}}
addEventListener('pointerup',()=>{if(MAW.on&&orbMv>=60)mawEnd('done');});
function orbSet(v){if(!v&&MAW.on)mawEnd('skip');ORB.on=!!v;for(const b of document.querySelectorAll('#orb,#careCam'))b.classList.toggle('on',ORB.on);document.body.classList.toggle('orb',ORB.on);document.body.classList.toggle('orbhint',ORB.on&&!store.get('kakusen_orb_ok',0));if(ORB.on){hover=null;strokeKill();}S.dirty=true;}

/* ===== 状態 ===== */
const LOOK0={all:.75,col:.75,size:1,oil:.75,tint:.3,opa:1,dens:.5,nr:.5,shine:.5,dirt:.5,len:.5,hrd:.5,dp:.5,nk:.5,hair:.5,dull:.5};   /* 2026-12-08 夜：dull 肌のくすみ（.5＝標準、作者の希望） */   /* 2026-12-08 段階3：nr 赤ら鼻・shine テカリ・dirt 角栓の黒さ・len 長さ・hrd 硬さ・dp 埋まり具合・nk 新しい種類の量。.5＝そのお客さまの標準（今までと同じ） */   /* 技術試作5：作者の判断で 大きさ100・角栓の色30・透け具合100（にごる）。dens＝毛穴の密度（.5＝今までの並び） */   /* 技術試作4：作者の判断で 75 に。tint＝角栓の色のつき方、opa＝透けにくさ（作者が自分で調整するつまみ） */   /* 2026-12-03 作者の判断：技術試作2で 100 にしたら砂っぽく見えた。50〜60 くらいがいい → 55 を標準に */
/* 角栓の位置（2026-12-04、作者の判断：毎回ランダム）：遊ぶたびに毛穴の並びの乱数を変える。?seed=16進 か #seed= で決まった並び。手元（localhost・127.0.0.1）の確かめの道具はいつも同じ並び（#rand で手元もランダム） */
const FIXSEED=(()=>{const q=new URLSearchParams(location.search).get('seed')||HP.get('seed');if(q)return (parseInt(q,16)>>>0)||0x4B414B;return /^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!HP.has('rand')?0x4B414B:0;})();
const newSeed=()=>FIXSEED||((Math.random()*4294967296)>>>0)||1;
const S={seed:newSeed(),dirty:true,view:'front',ready:false,sound:store.get('kakusen_sound',1)?1:0,look:Object.assign({},LOOK0,store.get('kakusen_look5',null)||{},SENMU_ON?{}:{nr:.5,hrd:.5,dp:.5,nk:.5}),t:0,ms:0,fps:0,ring:false};
if(!PICK2_OK){if(S.look.size>1)S.look.size=1;if(S.look.len>1)S.look.len=1;}
let tis=null,towel=null,towelF=null,tstroke=null,tweez=null,pack=null;let T=null,nv=0,geo=null,mesh=null,skin=null,skinTex=null,plugs=null,pusher=null,P=null,PU=null,bakeMs=0;

/* 点ごとのやわらかさ（沈む深さ）。メイクシミュレーターの softOf を小さくしたもの。鼻は、プッシャーの沈みが見えるように、しっかり沈ませる。目のまわり・耳・髪の所は動かさない */
function softOf(base,A,dax){const o=new Float32Array(nv),R=A.aReg,L=A.aLip,g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
  for(let i=0;i<nv;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],ax=Math.abs(x);let s=.5*ss(-.02,.03,z)+.5*g(ax,.045,.02)*g(y,-.04,.03);
    if(y>.03)s*=.75;if(y<-.09)s*=.8;const [wb,wa]=noseW(x,y,dax),wn=Math.max(Math.min(1,(wb+wa)*1.6)*ss(.06,.085,z),Math.min(1,noseTri(x,y,dax)*1.8)*ss(.05,.07,z));s=lerp(s,.9,wn);
    const lip=L[i*3+1];if(lip>0)s=Math.max(s,1.1*ss(.3,1,lip));s*=(1-.6*R[i*4])*(1-R[i*4+2]);
    s*=lerp(1,ss(1,1.5,Math.hypot((ax-.032)/.034,(y-.008)/.03)),ss(.007,.014,ax));o[i]=Math.max(0,s);}
  return o;}

/* 肌の式に、輪の形の沈みを足す（skin.js の PRESS_N の2か所を、材質を組み立てるときに入れかえる。もとのファイルはそのまま）。
   uPrK＝0 なら、もとの式（まるい沈み）と同じ。入れかえる所が見つからないとき（skin.js が変わったとき）は、もとの式のまま動かす */
function ringPatch(mat){const ob=mat.onBeforeCompile,a='float f=exp(-r2)*aSoft;',b='vec3 gr=f*(-2.*dp/R2);',c='uniform vec4 uPrC,uPrD;';
  mat.onBeforeCompile=function(sh,r){ob.call(this,sh,r);sh.uniforms.uPrK=PU.uPrK;const v=sh.vertexShader;
    if(v.includes(a)&&v.includes(b)&&v.includes(c)){sh.vertexShader=v.replace(c,c+'uniform float uPrK;').replace(a,`float e1=exp(-r2),e2=exp(-r2*${PRM});float f=(e1-uPrK*e2)*aSoft;`).replace(b,`vec3 gr=aSoft*(e1-uPrK*${PRM}*e2)*(-2.*dp/R2);`);S.ring=true;}else S.ring=false;
    /* 押された所の血が引いて白っぽくなるのを、少しはっきり（見つからなければ、もとのまま） */
    {const m='diffuseColor.rgb*vec3(1.07,1.03,1.01)+.008,bl*.7';if(sh.fragmentShader.includes(m))sh.fragmentShader=sh.fragmentShader.replace(m,'diffuseColor.rgb*vec3(1.05,1.1,1.1)+.012,min(1.,bl*1.25)');}
    /* 専務の赤ら鼻：小鼻・鼻先に赤み（焼いた色に掛ける。uNR＝強さ）。専務のときだけ式を足す */
    if(nrUse()){const an='diffuseColor.rgb=pow(sc,vec3(2.2))*uTint;';if(sh.fragmentShader.includes(an)){sh.uniforms.uNR=PU.uNR;sh.fragmentShader=sh.fragmentShader.replace('void main()','uniform float uNR;\nvoid main()').replace(an,an+`{vec2 nq=vec2(abs(vP0.x),vP0.y);float nw=exp(-dot((nq-vec2(0.,-.035))/vec2(.012,.011),(nq-vec2(0.,-.035))/vec2(.012,.011)))+exp(-dot((nq-vec2(${(.0175+(KNW?BAKE[WHO].dax:(SKINS[WHO]&&SKINS[WHO].dax)||0)).toFixed(4)},-.0405))/vec2(.0085,.0075),(nq-vec2(${(.0175+(KNW?BAKE[WHO].dax:(SKINS[WHO]&&SKINS[WHO].dax)||0)).toFixed(4)},-.0405))/vec2(.0085,.0075)))*1.1+.35*exp(-dot((nq-vec2(0.,-.022))/vec2(.006,.012),(nq-vec2(0.,-.022))/vec2(.006,.012)));
          nw=min(1.,nw)*uNR*(.78+.44*fract(sin(dot(floor(vP0.xy*3000.),vec2(12.9898,78.233)))*43758.5453));diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.62,.66),nw);}`);}else console.warn('角栓：専務の赤ら鼻の式を足せませんでした');}
    if(!S.ring){console.warn('角栓：肌の沈みの式が見つからないので、輪の形にしないで動かします（skin.js が変わった？）');PU.uPrK.value=0;S.ring=false;}};
  mat.customProgramCacheKey=()=>'kakusen-skin3'+(nrUse()?'nr':'');mat.needsUpdate=true;return mat;}

/* サンタのほお：つまみのいっぱいより、もう少しふくよかに（ほおの前と横・あごの横を、肌の向きへふくらませる。目・鼻・口のまわりは動かさない） */
function santaPuff(pos){const N=normalsOf(T,pos),g=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));for(let i=0;i<pos.length;i+=3){const x=Math.abs(pos[i]),y=pos[i+1],z=pos[i+2];if(z<-.02||y>.02||y<-.14)continue;
  const k=(.0105*g(x,y,.046,-.034,.019,.02)+.009*g(x,y,.064,-.056,.022,.032))*ss(.004,-.026,y)*ss(.016,.036,x)*ss(-.02,.02,z);if(k<1e-5)continue;pos[i]+=N[i]*k;pos[i+1]+=N[i+1]*k*.6;pos[i+2]+=N[i+2]*k;}}

/* ===== 読みこみ ===== */
async function boot(){
  let [H,AO]=await Promise.all([loadHead(HEADW),loadAO(HEADW)]);T=H.T;nv=T.nv;
  if(KNW){const b0=H.pos,q=WHO==='santa'?null:await shapeWith('boss',H,AO,KNW.knobs);   /* サンタは、前の動きのまま（作者の決定、2026-12-24） */
    if(q){H.pos=q.pos;AO=q.ao;}else H.pos=applyKnobs(await loadKnobs('boss'),T,b0,KNW.knobs);if(WHO==='santa')santaPuff(H.pos);   /* 専務：部長の形に、つまみをかける */
    /* 鼻の穴（肌の焼き方・毛穴を置かない所）も、いちばん近い点の動いた分だけずらす */
    const n=H.meta.skin&&H.meta.skin.nostril;if(n){let bi=-1,bd=1e9;for(let i=0;i<nv;i++){if(b0[i*3]<0)continue;const d=Math.hypot(b0[i*3]-n.c[0],b0[i*3+1]-n.c[1],b0[i*3+2]-n.c[2]);if(d<bd){bd=d;bi=i;}}
      H.meta={...H.meta,skin:{...H.meta.skin,nostril:{...n,c:n.c.map((v,k)=>v+H.pos[bi*3+k]-b0[bi*3+k])}}};}}
  geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(H.pos),3));geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nv*3),3));geo.setAttribute('uv',new THREE.BufferAttribute(T.uv,2));geo.setIndex(new THREE.BufferAttribute(T.index,1));
  skin=createSkin(THREE,renderer,T,{size:SKIN_SIZE});PU={uPrC:skin.U.uPrC,uPrD:skin.U.uPrD,uPrK:{value:1},uNR:{value:0}   /* uNR＝専務の赤ら鼻の強さ（専務のときだけ使う）。uPrK＝輪のまんなかのふくらみ。技術試作3で 1.12→1（まんなかは平ら）。深く押しこむと、網の目のあらさで、まんなかがとがって見えたため */};
  const A=skin.attrs(H.pos,normalsOf),K=KNW?{...SKINS.boss,dax:BAKE[WHO].dax}:SKINS[WHO],soft=softOf(H.pos,A,K.dax||0);
  for(const [k,n,a] of [['aLip',3,A.aLip],['aEye',3,A.aEye],['aReg',4,A.aReg],['aCurv',1,A.aCurv],['aAO',1,AO],['aSoft',1,soft]])geo.setAttribute(k,new THREE.BufferAttribute(a,n));
  geo.attributes.normal.array.set(A.normal);geo.computeBoundingSphere();
  P={H,A,AO,base:H.pos,soft,K};
  mesh=new THREE.Mesh(geo,ringPatch(skin.material(null,{press:true})));mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.renderOrder=0;scene.add(mesh);
  /* 肌：部長の肌に、てかり（皮脂）と毛穴を足して焼く。鼻の黒ずみの点（kuro）は入れない（角栓は実体で置くため） */
  {const t0=performance.now();skinTex=skin.bake(HEADW,geo,H.meta,null,bakeOver());skin.use(skinTex);skin.U.uPoreK.value=1.25;renderer.getContext().finish();bakeMs=performance.now()-t0;}
  skin.U.uShRange.value=key.shadow.camera.far-key.shadow.camera.near;
  /* 眉・まつげ・ターバン（なくても遊べる。読めなければ出さない） */
  try{await extras();}catch(e){console.warn('眉・まつげ・ターバンを出せませんでした',e);}
  /* 毛穴と角栓 */
  if(ACNE_ON)await acneLoad();
  if(cystWant())await cystLoad();
  makePlugs();
  pusher=createPusher(THREE);pusher.g.visible=false;scene.add(pusher.g);aoInit();
  tweez=createTweezers(THREE);tweez.g.visible=false;scene.add(tweez.g);
  hera=createHera(THREE);scene.add(hera.g,hera.mist);hera.setVibe(HR.vib);
  SUCS[1]=suc=createSuction(THREE);scene.add(suc.g);if(SU_NZ!==1)suc=sucFor(SU_NZ);paper=createPaper(THREE);scene.add(paper.g);
  tis=createTissue(THREE);scene.add(tis.g);towel=createTissue(THREE,{towel:1,W:.064,H:.046,RX:.026,RY:.018,fr:.03});scene.add(towel.g);steamInit();
  packN=createPack(THREE,{dry:PA_DRY});scene.add(packN.g);packB=createPack(THREE,{dry:PZS.b.DRY,W:PZS.b.LEN,H:PZS.b.H,NX:60,NY:37});scene.add(packB.g);if(KIWAMI_OK)kwMake();pack=PZ===PZS.b?packB:PZ===PZS.k?packK:packN;pkSizeUI();
  cotton=createCotton(THREE);scene.add(cotton.g);lotion=createLotion(THREE);scene.add(lotion.g,lotion.stream);mask=createMask(THREE);scene.add(mask.g);
  if(ACNE_ON)await nxLoad();
  toolIcons();toolUI();nxUI();
  pickInit();if(OPVIEW_OK)zfInit();wetInit();applyLook();
  S.ready=true;store.set('kakusen_boot_pend',0);try{track('boot_ok',{game_id:'hanakakusen',sec:Math.round(performance.now()/100)/10,who:WHO,lite:LITE?1:0,auto:LITE&&LITE_PICK==null?1:0,gpu:GPU});}catch(e){}{const l=$('#title .lead');if(l&&WHO!=='boss')l.textContent=WNAME[WHO]+'の鼻を、きれいにする。';}busy.classList.remove('on');document.body.classList.add('ready');setPh('title');S.dirty=true;ui();}
/* 持ちかえの札の絵：ゲームの中のプッシャーと、指の腹の形にしたウェットティッシュを、小さく撮る（読みこみの途中で1回。撮れなければ札は無地のまま） */
let ICON_BAD=0,ICON_TRY=0,ICON_T=0;
function toolIcons(){const sw=$('#swap');if(!sw)return;const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2());ICON_BAD=0;ICON_TRY++;
  try{const N=128,sc=new THREE.Scene();sc.background=new THREE.Color(0xD6D0C6);sc.environment=scene.environment;sc.environmentIntensity=scene.environmentIntensity;
    const dl=new THREE.DirectionalLight(0xfff6ec,2.4);dl.position.set(-.5,.7,.9);sc.add(new THREE.HemisphereLight(0xfff9f3,0xa8a29b,.9),dl);
    const pc=new THREE.PerspectiveCamera(20,1,.005,1);pc.position.set(0,0,.1);pc.lookAt(0,0,0);
    renderer.setPixelRatio(1);renderer.setSize(N,N,false);
    /* 2026-12-17：iPhone で札の絵が地の色だけになることがあった（作者のスクショ）。撮れた絵が地の色だけなら使わず、あとで撮りなおす（ICON_BAD） */
    const snap=(o,d)=>{pc.position.z=d;sc.add(o);renderer.render(sc,pc);const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(renderer.domElement,0,0,N,N);sc.remove(o);
      let k=0;try{const a=x.getImageData(0,0,N,N).data;for(let i=0;i<a.length;i+=16)if(a[i+3]>8&&Math.abs(a[i]-214)+Math.abs(a[i+1]-208)+Math.abs(a[i+2]-198)>30)k++;}catch(e){k=999;}
      if(k<20){ICON_BAD++;return null;}return c.toDataURL('image/png');};
    /* プッシャー：柄を画面の面に寝かせ（柄は肌から約35°起きているので、y で35°もどす）、輪を左下・柄を右上へ。輪から9mmの所をまんなかに、輪が見える大きさまで寄る */
    const pu=pusher.g.clone();pu.visible=true;pu.position.set(0,0,0);pu.quaternion.identity();pu.rotation.y=35*Math.PI/180;
    const pm=new THREE.Group();pm.add(pu);pu.position.x=-.009;const po=new THREE.Group();po.add(pm);po.rotation.z=.7;
    /* ティッシュ：指に巻いた1枚を、肌の側から少しななめに見る */
    const t2=createTissue(THREE);t2.drape(()=>null);t2.shape(1);t2.g.visible=true;const to=new THREE.Group();to.add(t2.g);t2.g.rotation.set(Math.PI+.45,0,.35);to.scale.setScalar(1.15);
    /* ピンセット：刃を画面の面に寝かせ、先を左下・手もとを右上へ。先から 30mm の所をまんなかに */
    const tw=tweez.g.clone(true);tw.visible=true;tw.position.set(0,0,0);tw.quaternion.identity();tw.children[0].rotation.y=0;
    const tm=new THREE.Group();tm.add(tw);tw.position.x=-.03;tw.rotation.x=.35;const tq=new THREE.Group();tq.add(tm);tq.rotation.z=.75;   /* 横から見て、2枚の刃がひらいているのが分かるように */
    /* パック：鼻にかけた形のまま、少しななめから */
    const pk=createPack(THREE);pk.peel(-.06,1,0,.002);pk.g.visible=true;const pg2=new THREE.Group();pg2.add(pk.g);pk.g.rotation.set(-.55,0,-.12);
    /* ヘラ：刃の上の面をこちらへ、刃先を左下・柄を右上へ */
    const he=createHera(THREE);he.place(new THREE.Vector3(),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),0);he.g.visible=true;const hm=new THREE.Group();hm.add(he.g);he.g.position.x=-.017;he.g.rotation.x=.42;const hq=new THREE.Group();hq.add(hm);hq.rotation.z=.72;
    /* 吸引器：ノズルの先を左下・手もとを右上へ。透明なので、少し寄って撮る */
    const sq0=createSuction(THREE);sq0.place(new THREE.Vector3(),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0));sq0.g.visible=true;const sm=new THREE.Group();sm.add(sq0.g);sq0.g.position.set(-.013,0,-.02);sm.rotation.x=-Math.PI/2;const sq=new THREE.Group();sq.add(sm);sq.rotation.z=-.25;sq0.glass.uniforms.uA.value=.2;
    const img={push:snap(po,.066),wipe:snap(to,.1),tw:snap(tq,.15),pack:snap(pg2,.19),hera:snap(hq,.125),suc:snap(sq,.15)};
    /* 針・消毒の綿球（白ニキビがあるときだけ）：先を左下・柄を右上へ */
    if(needle&&swab){const nd=NX_MOD.createNeedle(THREE);nd.place(new THREE.Vector3(),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),0);nd.g.visible=true;const nm=new THREE.Group();nm.add(nd.g);nd.g.position.x=-.02;const nq=new THREE.Group();nq.add(nm);nq.rotation.z=.74;img.ndl=snap(nq,.13);
      const sw0=NX_MOD.createSwab(THREE);sw0.place(new THREE.Vector3(),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),0);sw0.g.visible=true;const wm=new THREE.Group();wm.add(sw0.g);sw0.g.position.set(-.008,0,-.006);wm.rotation.x=-Math.PI/2+.5;const wq=new THREE.Group();wq.add(wm);wq.rotation.z=.2;img.swb=snap(wq,.115);if(CC_MOD){CC_MOD.ointSwab(sw0,true);img.oin=snap(wq,.115);}}   /* 軟膏：同じ綿球の先を白く（粉瘤のケア） */
    img.gz=gzIcon2D();
    img.finger=FG.bin?null:fgIcon2D();img.wax=waxIcon2D();img.punch=pnIcon2D();img.sut=seIcon2D();   /* 指：手を読むまではコードで描いた絵（読んだら fgIcon3D で撮りなおす） */
    for(const t of document.querySelectorAll('#swap .tl,#toolMenu button'))if(img[t.dataset.t])t.querySelector('img').src=img[t.dataset.t];
  }catch(e){ICON_BAD++;console.warn('持ちかえの絵',e);}
  renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);S.dirty=true;
  if(ICON_BAD){try{track('icon_retry',{n:ICON_TRY,bad:ICON_BAD});}catch(e){}if(ICON_TRY<6){clearTimeout(ICON_T);ICON_T=setTimeout(()=>{if(!document.hidden)toolIcons();else ICON_TRY--;},Math.min(4000,ICON_TRY*1500));}}}
/* 札の絵がまだ撮れていない（地の色だけ・空）とき、持ちかえの一覧をひらいたら撮りなおす */
function iconsMissing(){for(const b of document.querySelectorAll('#toolMenu button'))if(getComputedStyle(b).display!=='none'){const im=b.querySelector('img');if(im&&!im.getAttribute('src'))return true;}return false;}
let ROOM=null;
async function extras(){
  const [{createFace},{createHairs},{createRoom},{createBrows},{createDress,TURBAN}]=await Promise.all([import('../common/head/eye/face.js?v=9'),import('../common/head/eye/hairs.js?v=2'),import('../common/head/eye/room.js?v=2'),import('../common/head/brows.js'),import('../facemake/dress.js')]);
  const face=createFace(THREE,{aniso:Math.min(8,renderer.capabilities.getMaxAnisotropy()),who:HEADW,cornerLive:true}),surf=createSurf(T,P.base,P.A.normal),bf=boundFace(face,surf);
  const room=createRoom(THREE,renderer,face);ROOM=room;scene.environment=room.env;scene.environmentIntensity=.42;
  const g=new THREE.Group();g.add(face.g,room.g);room.g.traverse(q=>{if(q.isMesh||q.isLight)q.visible=false;});face.head.visible=false;scene.add(g);face.setEye(0);
  try{const bq=Object.create(bf);bq.lidY=bf.lidY0||bf.lidY;const brows=createBrows(THREE,bq,WHO==='santa'?{brow:'bosa',pos:'mid',col:'#efebe2'}:{brow:'std',pos:'mid',col:'ji'});HB=brows;for(const h of brows.hairs)if(h.kind==='stray'&&h.st===0&&!strayOn())brows.setState(h,2);g.add(brows.mesh);}catch(e){console.warn('眉',e);}   /* 眉のむだ毛は、毛の「眉のむだ毛」が なしのとき消す（はじめは なし＝今までと同じ） */
  try{const h=createHairs(THREE,bf,{brow:'none',inner:true});HE=h;beardBad(h);h.show(h.hairs,q=>q.kind==='beard'?beardOn()&&!q.nb:!(q.kind==='nose'||q.kind==='mole'));g.add(h.mesh,h.shadow);}catch(e){console.warn('まつげ',e);}   /* ひげは、毛の「ひげ」が ありのときだけ（先輩にはない）。鼻毛は hanage.js、ほくろの毛は出さない */
  if(hairOn())hairLoad();
  try{const TQ=Object.assign({},TURBAN,WHO==='santa'?SANTA.turban:null),d=createDress(THREE,P.base,WHO==='santa'?{turban:SANTA.turban}:{});d.setHead('towel');scene.add(d.g);tbInit(TQ);
    if(WHO==='santa'){const M=await import('./santa.js?v=2'),y=k=>P.base[P.H.meta.points[k].v*3+1];SNT=M.createSanta(THREE,{T,pos:P.base,nor:P.A.normal,my:P.H.meta.skin.lip.my,sn:y('subnasale'),pg:y('pogonion'),C:TQ.C,edge:tbY,dress:d.g});scene.add(SNT.g);}}catch(e){console.warn('ターバン',e);}}

/* 人ごとの顔の目じるし（眉間・鼻のつけ根・あご先は網の点、口は肌の焼き方の数字）。眉間・あごの毛穴と白ニキビの置き場所に使う */
function faceL(){try{const H=P.H,m=H.meta,y=k=>H.pos[m.points[k].v*3+1];return {gy:y('glabella'),ny:y('nasion'),pg:y('pogonion'),my:m.skin.lip.my,mw:m.skin.lip.mw,tr:y('trichion')};}catch(e){return null;}}
/* ターバン（頭のタオル）の下と、そのふちの巻きの陰には、角栓・白ニキビを置かない（2026-12-15、枝 hanakakusen-hidefix。ご意見箱「タオル・ターバン・髪の下に角栓があって取れない」12/14 夜の約17人から）。
   ふちの高さは dress.js（顔ぜんぶのメイクのターバン。読むだけ）の TURBAN と同じ式：頭のまんなか C から見た向き θ ごとの高さ tbY(θ)。おでこ（正面）は高く、こめかみで下がり、耳の前ではあごの横の高さまで来る。
   その線より上と、線から TB_M（8mm）以内には置かない（こめかみ・耳の前で、ターバンの下やふちの巻き（厚み 約1.2cm）の陰に入っていた）。ほお・おでこ・フェイスライン（4回目）と、その場所の白ニキビだけに効く。
   ターバンが読めなかったときは（TBQ なし）、何も外さない */
let TBQ=null,TBMIN=null;const TB_M=.008,TB_N=2048;
function tbY(t){const Q=TBQ,a=Math.abs(t)*180/Math.PI;const y=lerp(Q.yFront-Q.dip*Math.cos(t*2.6)*(a<40?1:0),Q.yLow,ss(Q.a1,Q.a2,a));return lerp(y,Q.yBack,ss(110,170,a));}
/* 速くする：向きを TB_N に分け、まわり ±0.5（下の for のはば）でいちばん低いふちの高さを先に出しておく。それより TB_M 以上下の点は、for を回さずに置いてよい（結果は同じ） */
function tbInit(Q){TBQ=Q;TBMIN=new Float32Array(TB_N);const W=2*Math.PI/TB_N;for(let i=0;i<TB_N;i++){const t0=-Math.PI+i*W;let m=1e9;for(let t=t0-.505;t<=t0+W+.505;t+=.002){const v=tbY(t);if(v<m)m=v;}TBMIN[i]=m-.0005;}}
let TBV=null;   /* 網の点ごとの答えをためる（-1 まだ／0 だめ／1 よい。網の形は人ごとに決まっているので、つめなおしても使い回せる） */
function tbOK(x,y,z,vi){if(!TBQ)return true;if(vi!=null){if(!TBV||TBV.length!==P.base.length/3)TBV=new Int8Array(P.base.length/3).fill(-1);const c=TBV[vi];if(c>=0)return c===1;const r=tbOK(x,y,z);TBV[vi]=r?1:0;return r;}const C=TBQ.C,dx=x-C[0],dz=z-C[2],rh=Math.hypot(dx,dz),t0=Math.atan2(dx,dz);
  if(TBMIN){const i=Math.min(TB_N-1,Math.max(0,Math.floor((t0+Math.PI)/(2*Math.PI)*TB_N)));if(y<TBMIN[i]-TB_M)return true;}
  if(y>=tbY(t0)-TB_M)return false;
  for(let k=-50;k<=50;k++){const t=t0+k*.01;if(Math.hypot(rh*(t-t0),tbY(t)-y)<TB_M)return false;}return true;}
/* 白ニキビの道具（針・消毒の綿球・消毒液のしみ）：ニキビ ありのときだけ読む。読めなければ、道具の札に出さないだけ（今までどおり押せばつぶせる） */
async function nxLoad(){if(needle)return;try{if(!NX_MOD)NX_MOD=await import('./acnetools.js?v=3');needle=NX_MOD.createNeedle(THREE);swab=NX_MOD.createSwab(THREE);stain=NX_MOD.createStain(THREE,{light:LDIR});scene.add(needle.g,swab.g,stain.mesh);try{splat=NX_MOD.createSplat(THREE,{light:LDIR});scene.add(splat.mesh,splat.fly);}catch(e){splat=null;}}catch(e){console.warn('針・消毒を読めませんでした',e);needle=null;}}
function nxUI(){const on=!!(FACE_OK&&ACNE_ON&&needle);document.documentElement.classList.toggle('acne',on);if(!on&&NX.mode&&!(NX.mode!=='ndl'&&ccAny())&&S.ready)setTool('push');}
async function acneLoad(){if(ACNE_MOD)return ACNE_MOD;try{ACNE_MOD=await import('./acne.js?v=8');}catch(e){console.warn('ニキビを読めませんでした',e);}return ACNE_MOD;}
/* 粉瘤の部品を読んで、肌に足す（部長だけ）。読めなければ、何も出さずに今までどおり遊べる */
async function cystLoad(){if(!P||!mesh||WHO!=='boss')return null;
  try{if(!CY_MOD)CY_MOD=await import('./cyst.js?v=10');if(!P.base0){P.base0=new Float32Array(P.base);P.nor0=new Float32Array(P.A.normal);}
    try{if(!CYO_MOD)CYO_MOD=await import('./cystooze.js?v=4');}catch(e){console.warn('粉瘤の中身を読めませんでした',e);}
    try{if(!CSK_MOD&&window.CYSUCK_OK)CSK_MOD=await import('./cystsuck.js?v=1');}catch(e){console.warn('粉瘤を吸う部品を読めませんでした',e);}   /* 読めなくても、吸引器は今までどおり使える */
    try{if(!CYT_MOD)CYT_MOD=await import('./cysttools.js?v=1');if(!punch){punch=CYT_MOD.createPunch(THREE,CY_MOD.RH);punch.g.visible=false;scene.add(punch.g);}}catch(e){console.warn('粉瘤の道具を読めませんでした',e);punch=null;}
    try{if(!CYW_MOD)CYW_MOD=await import('./cystwipe.js?v=2');}catch(e){console.warn('拭いた中身を読めませんでした',e);}   /* ティッシュにのった中身（ティッシュは粉瘤よりあとにできるので、はじめて拭くときに作る） */
    try{if(!CYS_MOD)CYS_MOD=await import('./cystsac.js?v=1');}catch(e){console.warn('粉瘤の袋を読めませんでした',e);}
    try{if(!CYG_MOD)CYG_MOD=await import('./cystguide.js?v=7');if(!cyGd)cyGd=CYG_MOD.createGuide({off:()=>cygSet(0,'x')});}catch(e){console.warn('粉瘤の案内を読めませんでした',e);cyGd=null;}
    try{if(!CC_MOD)CC_MOD=await import('./cystcare.js?v=2');await nxLoad();if(!sew){sew=CC_MOD.createSew(THREE);scene.add(sew.g);}}catch(e){console.warn('粉瘤のケアを読めませんでした',e);sew=null;}   /* 消毒の綿球は、白ニキビのもの（acnetools.js）を使う */
    if(!CYSH){CYSH=CY_MOD.createCystShared(THREE,{geo,soft:P.soft,T});CYSH.patch(mesh.material);mesh.customDepthMaterial=CYSH.depthMat;mesh.onBeforeRender=(r,sc,c)=>{for(const x of CYS)x.CY.view(c);};}
    cySites();}
  catch(e){console.warn('粉瘤を読めませんでした',e);if(!CYA)CY=null;}cystUI();return CY;}
/* 1つ作る */
function cyMake(id){const at=CY_MOD.CYST_SITES[id],c=CY_MOD.createCyst(THREE,{T,base:P.base0,normal:P.nor0,soft:P.soft,geo,live:{pos:P.base,nor:P.A.normal},U:PU,PRM:+PRM,light:LDIR,cx:at[0],cy:at[1],sh:CYSH,k:CY_AT_K.indexOf(id)}),x={id,CY:c,ooze:null,sac:null,stch:null,oint:null,gzp:null,SK:mkSK(),CC:mkCC(),CQ:mkCQ(),prog:0,bl:0};
  if(CYO_MOD){x.ooze=CYO_MOD.createOoze(THREE,{cyst:c});scene.add(x.ooze.mesh);const gw=new THREE.Vector3(0,-1,0);x.ooze.S.GR=[gw.dot(c.Tx)*.22,gw.dot(c.Ty)*.22,-1];}   /* 重力：肌へ向かって落ち、少しだけ下（あごのほう）へ流れる */
  if(CYS_MOD){x.sac=CYS_MOD.createSac(THREE,{light:LDIR});scene.add(x.sac.mesh);x.sac.hide();}
  if(sew&&CC_MOD){x.stch=CC_MOD.createStitches(THREE,CY_MOD.SEW);x.oint=CC_MOD.createOint(THREE,CY_MOD.SEW);x.gzp=CC_MOD.createPatch(THREE);scene.add(x.stch.g,x.oint.g,x.gzp.g);}
  scene.add(c.g);CYS.push(x);CYS.sort((a,b)=>CY_AT_K.indexOf(a.id)-CY_AT_K.indexOf(b.id));const a=CX;cySwap(x);cyZero();cySwap(a);return x;}
/* いまの粉瘤（CX）を、はじめの形に */
function cyZero(){cyQReset();skReset();ccReset();PN.prog=0;PN.bl=0;CY.reset();CY.update();}
/* えらんだ場所に合わせて、出す・しまう */
function cySites(){const want=cystWant()?CY_AT:[];if(SE.t>=0)seKill();
  if(CYS.some(x=>x.CY.st.on&&!want.includes(x.id))){pnKill();seKill();if(SK.ph!=='idle')skPark();if(TW.ph==='sac'){TW.ph='idle';TW.openT=1;TW.vis=0;}}
  cyEach(x=>{if(!want.includes(x.id)){cyZero();CY.off();}});
  for(const id of want){const x=CYS.find(q=>q.id===id);if(!x)cyMake(id);else if(!x.CY.st.on){x.CY.on();}}
  if(!CYA||!CYA.CY.st.on){const x=CYS.find(q=>q.CY.st.on)||CYA||CYS[0]||null;CYA=x;cySwap(x);ccUI();}
  ccUI();beardCy();renderer.shadowMap.needsUpdate=true;S.dirty=true;}
/* 粉瘤の上のひげは出さない（あごは、ひげがいちばん多い。ふくらみから生えて浮いて見えるため） */
function beardCy(){if(!HE)return;let ch=false;for(const q of HE.hairs){if(q.kind!=='beard'||!q.p0)continue;if(q.nb0===undefined)q.nb0=q.nb||0;const v=q.nb0||(cyNearXYZ(q.p0.x,q.p0.y,q.p0.z,.0135)?1:0);if(v!==(q.nb||0)){q.nb=v;ch=true;}}if(ch&&S.ready)hairVis();}
/* 毛穴と角栓を作る（密度のつまみを動かしたときも、作り直す。つめなおしたのと同じになる） */
const okHere=(x,y,z,vi)=>tbOK(x,y,z,vi)&&sntOK(x,y,z);
function makePlugs(){SU.tank.length=0;SU.items.length=0;SU.tv=0;ckReset();if(CYS.length){pnKill();seKill();cyEach(cyZero);ccUI();}   /* 吸引器のタンクの中身は、角栓といっしょに作りなおされる */
  if(plugs){scene.remove(plugs.g);const ms=new Set();plugs.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)for(const m of [].concat(o.material))ms.add(m);});for(const m of ms)m.dispose();}   /* 2026-12-06：材質も片づける（もう一度・密度を変えるたびに、前の角栓の材質が残っていた） */
  const H=P.H,FL=faceL(),cyB=cyOn()?P.base0:H.pos,cyN=cyOn()?P.nor0:P.A.normal,cyA=cyOn()?Object.assign({},P.A,{normal:P.nor0}):P.A,pores=placePores(T,cyB,cyN,{dax:P.K.dax||0,nostril:H.meta.skin&&H.meta.skin.nostril,dens:S.look.dens,seed:S.seed,nose:NOSES[WHO],mix:MIX,tn:tnOf(),face:FACE_ON&&FL&&FACE_R>0?{s:FACE_R,k:FACE_N[WHO]||1,L:FL,sh:faceSh(),sh2:faceSh2(),A:cyA,v2:FACE2_OK,ok:FACE2_OK?okHere:null}:null});if(SNT){const k=pores.filter(p=>sntOK(p.x,p.y,p.z));pores.length=0;for(const p of k){p.i=pores.length;pores.push(p);}}
  ACNE_PLACED=0;if(ACNE_ON&&ACNE_MOD&&FL)try{const sk=H.meta.skin||{};ACNE_PLACED=ACNE_MOD.placeAcne(T,cyB,pores,{seed:S.seed,L:FL,dax:P.K.dax||0,who:WHO,at:sntAt(ACNE_AT).length?sntAt(ACNE_AT):WHO==='santa'?['mid','ala','chk','fore']:null,n:ACNE_NSEL||null,lip:P.A.aLip,nos:sk.nostril,A:cyA,w2:face2W,v2:FACE2_OK,okAt:FACE2_OK?okHere:null})||0;}catch(e){console.warn('ニキビ',e);}
  if(onlyOn()&&ACNE_PLACED>0){const k=pores.filter(p=>p.acne);pores.length=0;for(const p of k){p.i=pores.length;pores.push(p);}}   /* 白ニキビだけ：毛穴は置いたあとで、ニキビのものだけ残す（置き方・乱数は今までと同じ。置けなかったときは角栓も出す） */
  if(cyOn()){const R=CY_MOD.CLEAR_R,k=pores.filter(p=>!cyNearXYZ(p.x,p.y,p.z,R));if(k.length!==pores.length){pores.length=0;for(const p of k){p.i=pores.length;pores.push(p);}}}   /* 粉瘤のまわりの毛穴・白ニキビは、粉瘤があるときだけどける（サンタのひげの下と同じやり方。ほかの毛穴の場所は同じ） */
  if(splat)splat.clear();plugs=createPlugs(THREE,{T,pores,U:PU,light:LDIR});plugs.bind(H.pos,P.A.normal,P.soft);plugs.reset();scene.add(plugs.g);if(S.ready){applyLook();ui();}hairReset();S.dirty=true;try{pickUI();if(G.ph==='pick'&&PV_F!==null&&foreOn()!==PV_F)pickView();}catch(e){}}
/* ===== 画面の点 → 肌の上の点（鼻のまわりの三角形に、視線を当てる。もとの形で） ===== */
/* サンタ：ひげの下の三角形には、道具を当てない（ひげのふちより 2mm 下まで。押したときの沈みは今までどおり） */
const sntTri=(a,b,c)=>{const B=P.base;return !SNT.under((B[a*3]+B[b*3]+B[c*3])/3,(B[a*3+1]+B[b*3+1]+B[c*3+1])/3,(B[a*3+2]+B[b*3+2]+B[c*3+2])/3,-.002);};
let PK=null;const _o=new THREE.Vector3(),_d=new THREE.Vector3();
function pickInit(){const I=T.index,B=P.base,l=[];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(B[a]+B[b]+B[c])/3,cy=(B[a+1]+B[b+1]+B[c+1])/3,cz=(B[a+2]+B[b+2]+B[c+2])/3;if(cz>.045&&Math.abs(cx)<.05&&cy>-.085&&cy<.03)l.push(t);else if(wideOn()&&cz>.03&&Math.abs(cx)<.045&&cy>-.125&&cy<.05)l.push(t);else if(FACE2_OK&&wideOn()&&cz>.004&&Math.abs(cx)<.083&&cy>-.13&&cy<.076)l.push(t);else if(hairOn()&&cz>.015&&Math.abs(cx)<.075&&cy>-.13&&cy<.07)l.push(t);else if(cyOn()&&cyNearXYZ(cx,cy,cz,.032))l.push(t);else if(PK_CARE&&cz>-.01&&Math.abs(cx)<.09&&cy>-.145&&cy<.092&&careSkin(I[t],I[t+1],I[t+2]))l.push(t);}PK=new Int32Array(SNT?l.filter(t=>sntTri(I[t],I[t+1],I[t+2])):l);pkGroups();if(WET.mesh)wetIndex();}
/* ほお・おでこまで広げると三角が約2倍（部長 2.2万 → 3.6万）になるので、広げたときだけ、三角を 1.2cm のます目のまとまりに分け、まとまりを包む球に視線が当たらなければ中を見ない（hitRay）。
   なしのとき（PKG＝null）は前とまったく同じ道すじ。当たる三角・当たった点は、まとまりに分けても同じ（見る順番だけがちがう） */
let PKG=null;
/* ケアのあいだ（2026-12-15、作者の「化粧水のコットンを顔のキワまで塗りたい」から）：コットンが当たる所を、顔のキワ（こめかみ・ほおの外・あごのふち）まで広げる。
   髪・耳・首の所はのせない。ケアを出る（角栓をとる画面・タイトル）と、もとの広さにもどす（setPh） */
let PK_CARE=false;
function careSkin(a,b,c){if(SNT&&!sntTri(a,b,c))return false;const R=P.A.aReg;if(!R)return true;for(const v of [a,b,c])if(R[v*4]>.01||R[v*4+1]>.01||R[v*4+2]>.01)return false;return true;}
function pkCareSet(on){on=!!on;if(on===PK_CARE)return;PK_CARE=on;if(T&&P)pickInit();}
function pkGroups(){PKG=null;if(!(wideOn()&&FACE2_OK)&&!PK_CARE)return;const I=T.index,B=P.base,C=.012,M=new Map();
  for(let k=0;k<PK.length;k++){const t=PK[k],a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,key=Math.floor((B[a]+B[b]+B[c])/3/C)+','+Math.floor((B[a+1]+B[b+1]+B[c+1])/3/C)+','+Math.floor((B[a+2]+B[b+2]+B[c+2])/3/C);let g=M.get(key);if(!g)M.set(key,g=[]);g.push(t);}
  const n=M.size,tr=new Int32Array(PK.length),st=new Int32Array(n+1),sp=new Float32Array(n*4);let w=0,gi=0;
  for(const g of M.values()){let x=0,y=0,z=0;for(const t of g)for(let j=0;j<3;j++){const v=I[t+j]*3;x+=B[v];y+=B[v+1];z+=B[v+2];}const m=g.length*3;x/=m;y/=m;z/=m;let r=0;
    for(const t of g)for(let j=0;j<3;j++){const v=I[t+j]*3;r=Math.max(r,(B[v]-x)**2+(B[v+1]-y)**2+(B[v+2]-z)**2);}
    if(cyOn()&&cyNearXYZ(x,y,z,.045))r=(Math.sqrt(r)+.008)**2;   /* 粉瘤のまわりは、しぼむ・へこむので、包む球を 8mm 大きく */
    st[gi]=w;for(const t of g)tr[w++]=t;sp[gi*4]=x;sp[gi*4+1]=y;sp[gi*4+2]=z;sp[gi*4+3]=r*1.0001+1e-10;gi++;}
  st[n]=w;PKG={n,tr,st,sp};}   /* 眉間・あごまわり：道具がのる三角形を広げる（なしのときは前と同じ） */
/* 正面から見た肌の高さの地図（2026-12-06、作者の「ヘラ目線で、刃が肌に埋まる・柄が肌に刺さって刃が立つ」から。12-12 に顔ぜんぶ（眉間・あごまで）に広げた）。
   x・y（0.5mm のます目）ごとに、いちばん手前の肌の z。ある点の z がこれより小さければ、その点は肌の中。
   ヘラの柄・首（heraFit）と、ヘラ目線のカメラ（rideClear）が肌に入らないかを見る。もとの形（沈む前）の肌で、はじめに1回だけ作る（#opview のときだけ） */
const ZF={x0:-.08,y0:-.15,s:.0005,nx:320,ny:500,z:null};
function zfInit(){const I=T.index,B=P.base,{x0,y0,s,nx,ny}=ZF,z=new Float32Array(nx*ny).fill(-1);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(B[a+2]<0&&B[b+2]<0&&B[c+2]<0)continue;
    const ax=(B[a]-x0)/s,ay=(B[a+1]-y0)/s,bx=(B[b]-x0)/s,by=(B[b+1]-y0)/s,cx=(B[c]-x0)/s,cy=(B[c+1]-y0)/s;
    const i0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),i1=Math.min(nx-1,Math.floor(Math.max(ax,bx,cx))),j0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),j1=Math.min(ny-1,Math.floor(Math.max(ay,by,cy)));if(i0>i1||j0>j1)continue;
    const d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-12)continue;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=((i-ax)*(cy-ay)-(cx-ax)*(j-ay))/d,v=((bx-ax)*(j-ay)-(i-ax)*(by-ay))/d;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
      const zz=B[a+2]*(1-u-v)+B[b+2]*u+B[c+2]*v,k=j*nx+i;if(zz>z[k])z[k]=zz;}}
  /* ます目より細い三角形のすきま（抜け）を、まわりでうめる */
  const z2=z.slice();for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(z[k]>-.5)continue;let m=-1,c=0;for(const o of [1,-1,nx,-nx]){if(z[k+o]>-.5){c++;if(z[k+o]>m)m=z[k+o];}}if(c>=3)z2[k]=m;}ZF.z=z2;}
/* その x・y の、いちばん手前の肌の z（なければ -1） */
function zfAt(x,y){const Z=ZF.z;if(!Z)return -1;const fi=(x-ZF.x0)/ZF.s,fj=(y-ZF.y0)/ZF.s;if(fi<0||fj<0||fi>=ZF.nx-1||fj>=ZF.ny-1)return -1;
  const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*ZF.nx+i,a=Z[k],b=Z[k+1],c=Z[k+ZF.nx],d=Z[k+ZF.nx+1];
  if(a>-.5&&b>-.5&&c>-.5&&d>-.5)return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;return Math.max(a,b,c,d);}
function hitAt(x,y){place();_rc.setFromCamera(ndc(x,y),cam);return hitRay(_rc.ray.origin,_rc.ray.direction);}
function hitRay(o,dr){_o.copy(o);_d.copy(dr);const I=T.index,B=P.base,Nn=P.A.normal;let best=1e9,res=null;
  const G=PKG,LIST=G?G.tr:PK,dl=G?1/(_d.lengthSq()||1):0;
  for(let gi=0,gn=G?G.n:1;gi<gn;gi++){let k0=0,k1=PK.length;
    if(G){const sx=G.sp[gi*4]-_o.x,sy=G.sp[gi*4+1]-_o.y,sz=G.sp[gi*4+2]-_o.z,pd=sx*_d.x+sy*_d.y+sz*_d.z;if(sx*sx+sy*sy+sz*sz-pd*pd*dl>G.sp[gi*4+3])continue;k0=G.st[gi];k1=G.st[gi+1];}
  for(let k=k0;k<k1;k++){const t=LIST[k],a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=B[a],ay=B[a+1],az=B[a+2],e1x=B[b]-ax,e1y=B[b+1]-ay,e1z=B[b+2]-az,e2x=B[c]-ax,e2y=B[c+1]-ay,e2z=B[c+2]-az;
    const px=_d.y*e2z-_d.z*e2y,py=_d.z*e2x-_d.x*e2z,pz=_d.x*e2y-_d.y*e2x,det=e1x*px+e1y*py+e1z*pz;if(det<1e-14)continue;   /* うら向きは見ない */
    const tx=_o.x-ax,ty=_o.y-ay,tz=_o.z-az,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(_d.x*qx+_d.y*qy+_d.z*qz)/det;if(v<0||u+v>1)continue;
    const d=(e2x*qx+e2y*qy+e2z*qz)/det;if(d>0&&d<best){best=d;const w=1-u-v;res={s:P.soft[I[t]]*w+P.soft[I[t+1]]*u+P.soft[I[t+2]]*v,p:new THREE.Vector3(ax+e1x*u+e2x*v,ay+e1y*u+e2y*v,az+e1z*u+e2z*v),n:new THREE.Vector3(Nn[a]*w+Nn[b]*u+Nn[c]*v,Nn[a+1]*w+Nn[b+1]*u+Nn[c+1]*v,Nn[a+2]*w+Nn[b+2]*u+Nn[c+2]*v).normalize()};}}}
  return res;}

/* ===== 音（Web Audio でその場で作る）=====
   2026-12-03、作者の希望：ほかの角栓のゲームの「さー」という音と似ないように、押しているあいだは雑音を使わない。
   押す＝低くこもった「ぎちぎち」（三角波を低く鳴らして、こまかくふるわせる）＋ときどき小さな「ぷち」。
   ティッシュで拭く＝こもった布ずれ（雑音を低く・小さく。拭くときだけ） */
const AU={ctx:null,out:null,g:null,f:null,cg:null,co:null,lf:null,gt:0,last:0,bad:0,rs:0,wt:0,wc:0};
/* 音の作り直し（2026-12-05、sound.js）：種類・道具ごとの音。どれも AU.out を通す。
   技術試作2（2026-12-05 夕、作者の判断）：標準は前の音（いつもの）。「調整」の「音の種類　いつもの｜新しい」で新しいほうをえらんだ人だけ（スマホに kakusen_snd）。
   ヘラ・振動の音（ぬるーっ・ジー）は前の音にないので、どちらでも sound.js で鳴らす。#oldsnd・#newsnd でも切りかえられる（聞きくらべ用） */
const SX=createSounds({on:()=>!!S.sound});let SNEW=HP.has('oldsnd')?false:HP.has('newsnd')?true:store.get('kakusen_snd','old')==='new';
/* 音の大きさ（2026-12-04 夜、ご意見箱の音の好みの声から。「調整」の中、0＝なし〜150、100＝前と同じ大きさ。スマホに kakusen_vol）。どの音も AU.out（ここで大きさを決める）を通して出す */
let VOL=(()=>{const v=+store.get('kakusen_vol',100);return isFinite(v)?clamp(Math.round(v),0,150):100;})();
const sndOn=()=>!!(S.sound&&VOL>0);
function volApply(){if(AU.out)try{AU.out.gain.setTargetAtTime(sndOn()?VOL/100:0,AU.ctx.currentTime,.03);}catch(e){}}
/* 音がたまに出なくなる（2026-12-04 夜、ご意見箱「音が時々出ない」2人から）。
   原因：スマホを閉じる・ほかのアプリへ行く・電話がくると、ブラウザが音の仕組み（AudioContext）を止める（suspended、iPhone は interrupted）。
   前は、顔を押したときに suspended のときだけ resume していたので、interrupted のまま・止まった時計のまま（iPhone で、戻ったあと running と言いながら鳴らないことがある）だと、そのあとずっと鳴らなかった。
   いまは：画面を離れた・止められたことを覚えておき（AU.bad）、次に画面のどこかを触ったときに、音の仕組みを作り直す。止まっただけなら resume、resume しても動かない・時計が進んでいないときも作り直す。
   作り直しは指で触った瞬間（ブラウザが音を許すとき）にだけする。マナーモード（iPhone の消音スイッチ）は対象外 */
/* 2026-12-06（作者の声「アプリを行き来したら音が出なくなった」、確認用の画面・iPhone の Safari。本番も同じしくみなので同じことが起きうる）。手元に iPhone がないので、見こみで3つ直した：
   1. 作り直すのを、ブラウザが音を許す操作のときだけにした（指をはなした touchend・pointerup、click、キー、マウスの押しはじめ）。iPhone の Safari は、指を置いた瞬間（touchstart・pointerdown）では音を許さない。
      前はそこで作り直していたので、作った音の仕組みが止まったまま（suspended）で生まれることがあった
   2. 画面を離れたことを、visibilitychange だけでなく、画面の書きかえ（requestAnimationFrame）が 1.5秒以上とまったこと・pageshow・focus でも知る（アプリの中のブラウザでは visibilitychange が来ないことがある見こみ。
      そのときは「動いている」と言いながら鳴らないまま、作り直されなかった）
   3. 作り直したあと 0.4秒で、まだ動いていなければ、次に触ったときもう一度作り直す。「音あり」に切りかえたときは、いつも作り直す。
   確認用の画面だけ、「調整」のいちばん下に音のようす（#auDbg）を出す（音が出ないときに、作者がスクショで知らせられるように） */
function audioWake(e){try{audioWake0(!e||e.type!=='pointerdown'||e.pointerType==='mouse');}catch(err){}}
function audioWake0(act){if(!sndOn())return;const C=AU.ctx;
  if(!C){if(act&&(G.ph==='play'||G.ph==='care'||G.ph==='steam'))audioOn();return;}
  const now=performance.now(),st=C.state;
  if(AU.bad||st==='interrupted'||st==='closed'){if(act)audioRebuild('bad:'+st);return;}
  if(st==='suspended'){if(act&&AU.rs&&now-AU.rs>600){audioRebuild('stuck');return;}if(!AU.rs)AU.rs=now;try{C.resume().then(()=>{AU.rs=0;}).catch(()=>{});}catch(e){}return;}
  AU.rs=0;
  /* running と言いながら時計が止まっている（iPhone で、戻ったあとに起きることがある） */
  if(!act)return;   /* 指を置いた瞬間は、時計の見くらべもしない（つぎの指をはなしたときに見る） */
  if(AU.wt&&now-AU.wt>700&&C.currentTime-AU.wc<(now-AU.wt)/1000*.2){audioRebuild('clock');return;}
  AU.wt=now;AU.wc=C.currentTime;}
function audioRebuild(why){const now=performance.now();if(AU.rt&&now-AU.rt<250&&why!=='btn')return;   /* 1回の指の操作（pointerup・touchend・click）で何度も作り直さない */AU.rt=now;AU.why=why;
  const C=AU.ctx;AU.ctx=null;AU.out=null;AU.nb=null;AU.bad=0;AU.rs=0;AU.wt=0;try{C&&C.close&&C.close();}catch(e){}audioOn();AU.n=(AU.n||0)+1;if(AU.n<=3)try{track('audio_wake',{why,n:AU.n,st:AU.ctx?AU.ctx.state:'none'});}catch(e){}
  const N=AU.ctx;if(N){try{N.resume();}catch(e){}setTimeout(()=>{if(AU.ctx===N&&N.state!=='running'&&!document.hidden)AU.bad=1;auDbg();},400);}auDbg();}
['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,audioWake,{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&AU.ctx){AU.bad=1;try{AU.ctx.suspend();}catch(e){}}auDbg();});
addEventListener('pagehide',()=>{if(AU.ctx)AU.bad=1;});
addEventListener('pageshow',e=>{if(AU.ctx&&e.persisted)AU.bad=1;});
addEventListener('blur',()=>{AU.blur=performance.now();});
addEventListener('focus',()=>{if(AU.ctx&&AU.blur&&performance.now()-AU.blur>1500)AU.bad=1;AU.blur=0;});
/* 音のようす（確認用の画面だけ） */
function auDbg(){if(!DEV)return;const el=$('#auDbg');if(!el)return;const C=AU.ctx;el.hidden=false;el.textContent='音のようす（確認用）：'+(C?C.state:'なし')+(AU.bad?'・作り直し待ち':'')+'・作り直し '+(AU.n||0)+'回'+(AU.why?'（'+AU.why+'）':'')+(C?'・時計 '+C.currentTime.toFixed(1)+'秒':'');}
function audioOn(){if(AU.ctx||!sndOn())return;try{const C=new (window.AudioContext||window.webkitAudioContext)();AU.ctx=C;const M=C.createGain();M.gain.value=VOL/100;M.connect(C.destination);AU.out=M;AU.wt=performance.now();AU.wc=0;
    C.onstatechange=()=>{if(AU.ctx!==C)return;if(C.state==='interrupted'||(C.state==='suspended'&&!document.hidden))AU.bad=1;};if(C.state==='suspended')try{C.resume();}catch(e){}const n=C.sampleRate,buf=C.createBuffer(1,n,n),d=buf.getChannelData(0);let b=0;for(let i=0;i<n;i++){b=b*.9+(Math.random()*2-1)*.1;d[i]=b*4;}
    const src=C.createBufferSource();src.buffer=buf;src.loop=true;const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=330;f.Q.value=.5;const g=C.createGain();g.gain.value=0;src.connect(f).connect(g).connect(AU.out);src.start();AU.g=g;AU.f=f;
    /* ぎちぎち：低い三角波 → こもらせる → こまかいふるえ（LFO で音量をゆらす） */
    const co=C.createOscillator();co.type='triangle';co.frequency.value=92;const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;lp.Q.value=2.2;
    const am=C.createGain();am.gain.value=.5;const lf=C.createOscillator();lf.type='square';lf.frequency.value=19;const lg=C.createGain();lg.gain.value=.5;lf.connect(lg).connect(am.gain);
    const cg=C.createGain();cg.gain.value=0;co.connect(lp).connect(am).connect(cg).connect(AU.out);co.start();lf.start();AU.co=co;AU.lf=lf;AU.cg=cg;AU.lp=lp;try{SX.build(C,AU.out);}catch(e){}}catch(e){AU.ctx=null;}}
function sndMove(v){if(!AU.ctx)return;const C=AU.ctx,t=C.currentTime,k=S.sound?clamp(v/9,0,1):0;
  AU.cg.gain.setTargetAtTime(k*(SNEW?.06:.16),t,.04);   /* 新しい音では、低いうなりは小さく（作り物っぽさのもと）。出てくる手ごたえは「ぬち」の粒で */AU.co.frequency.setTargetAtTime(88+k*34,t,.08);AU.lf.frequency.setTargetAtTime(15+k*16,t,.1);AU.lp.frequency.setTargetAtTime(300+k*260,t,.08);
  /* ときどき小さな「ぷち」：動いているほど多く */
  const dt=Math.min(.1,Math.max(0,t-AU.last));AU.last=t;AU.gt+=dt*k*5;if(AU.gt>=1){AU.gt-=1+Math.random()*.8;if(SNEW)SX.shot('nuchi',.2+.2*Math.random(),.05);else sndTick(.4+.6*Math.random());}if(SNEW&&k<=0)SX.level('nyuru',0);}
function sndTick(a){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(240+Math.random()*90,t);o.frequency.exponentialRampToValueAtTime(110,t+.03);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06*a,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.045);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.05);}
function sndWipe(v){if(!AU.ctx)return;const t=AU.ctx.currentTime,a=S.sound?clamp(v/9,0,1)*.09:0;AU.g.gain.setTargetAtTime(a,t,.05);AU.f.frequency.setTargetAtTime(240+v*18,t,.08);}
/* 新しい種類の音（2026-12-08）：硬い角栓がゆるむゴリッ（低い雑音のかたまり＋短いうなり）、埋まった角栓の頭が出たぬっ。どれも AU.out を通す */
function sndGori(k){if(!AU.ctx||!sndOn())return;const C=AU.ctx,t=C.currentTime,n=Math.floor(C.sampleRate*.09),b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.6+(Math.random()*2-1)*.4;d[i]=v*Math.pow(1-i/n,2)*(Math.random()<.18?2.2:1);}
  const s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain(),o=C.createOscillator(),og=C.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=900+600*k;g.gain.value=.55;s.connect(f).connect(g).connect(AU.out);
  o.type='triangle';o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(55,t+.07);og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.12,t+.005);og.gain.exponentialRampToValueAtTime(.0001,t+.08);o.connect(og).connect(AU.out);s.start(t);o.start(t);o.stop(t+.09);}
/* 2026-12-09 夜、作者の希望：硬い角栓がゆるむときのゴリッ（sndGori の雑音のかたまり）が「カチカチする」「異音・壊れたと思った」と不評。
   部長・新卒と同じ音にする：ゆるむたびの音は、ふつうの角栓を押しているときの小さな「ぬち」と同じ。ふるえも部長と同じくらいに弱く（22→6）。sndGori は使わない */
function newKinds(){if(!plugs)return;let m=0;for(const g of plugs.drainGori()){if(m++<3){if(SNEW)SX.shot('nuchi',.3+.15*Math.random(),.05);else sndTick(.5+.3*Math.random());if(navigator.vibrate)try{navigator.vibrate(6);}catch(e){}}S.dirty=true;}   /* 同じコマにいくつもあるとき（特大・最強）、音は3つまで（2026-12-09） */
  if(plugs.acneN){for(const p of plugs.drainBurst()){sndBuchi(p.pk?.8:1);if(navigator.vibrate)try{navigator.vibrate(p.pk?8:11);}catch(e){}S.dirty=true;}   /* 白ニキビ：しぼむ途中で、皮膚がやぶれた（ブチッ。ここから血）。2026-12-11、作者の希望で「ぷつっ」から低く短く強く */
    if(plugs.drainSpurt)for(const s of plugs.drainSpurt()){pusBurst(s);S.dirty=true;}}   /* しぼみきって芯が出る瞬間：膿のしぶき */
  m=0;for(const p of plugs.drainEmerge()){if(m++<3){if(SNEW)SX.shot('nuchi',.8,.02);else sndTick(.8);if(navigator.vibrate)try{navigator.vibrate(12);}catch(e){}}S.dirty=true;}}
/* ブチッ（2026-12-11、作者の希望：白ニキビがやぶれる瞬間を、いまの「ぷつっ」より低く・短く・強く）。低いうなり（160→52Hz）を芯に、ごく短いこもった雑音で「チッ」の立ち上がり。
   ゴリッ（雑音のかたまり）が「カチカチ・異音」と不評だったので、雑音は 10ms ほどに短く、こもらせて小さく。いつもの音・新しい音のどちらでもこれ。AU.out を通す（音の大きさが効く） */
function sndBuchi(k=1){if(!AU.ctx||!sndOn())return;buchiGraph(AU.ctx,AU.out,AU.ctx.currentTime,k,.93+Math.random()*.14,noiseBuf());}
function buchiGraph(C,out,t,k,r,nb){
  const o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(160*r,t);o.frequency.exponentialRampToValueAtTime(52*r,t+.055);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.34*k,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.075);o.connect(g).connect(out);o.start(t);o.stop(t+.08);
  const o2=C.createOscillator(),g2=C.createGain();o2.type='triangle';o2.frequency.setValueAtTime(320*r,t);o2.frequency.exponentialRampToValueAtTime(120*r,t+.022);g2.gain.setValueAtTime(.0001,t);g2.gain.exponentialRampToValueAtTime(.09*k,t+.002);g2.gain.exponentialRampToValueAtTime(.0001,t+.03);o2.connect(g2).connect(out);o2.start(t);o2.stop(t+.035);
  if(!nb){const n=Math.floor(C.sampleRate*.5);nb=C.createBuffer(1,n,C.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;}
  const s=C.createBufferSource(),f=C.createBiquadFilter(),h=C.createGain();s.buffer=nb;f.type='lowpass';f.frequency.value=1700;f.Q.value=.7;h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.16*k,t+.0015);h.gain.exponentialRampToValueAtTime(.0001,t+.012);s.connect(f).connect(h).connect(out);s.start(t,Math.random()*.3);s.stop(t+.015);}
/* 膿のしぶき（2026-12-11、ご意見箱の「膿がぶちゅっと飛んでくる」から）：しぼみきって芯が出る瞬間に、黄色い膿が数滴〜十数滴、数mm〜1cm 飛ぶ。
   量・向きは1つずつちがう（だいたい片側へ、ばらけ方もちがう）。針で先に刺してあると少なめ・近め。落ちた所は肌の黄色い点（acnetools.js の createSplat）。
   ティッシュ・ケアのコットン・消毒で拭ける。設定の「ニキビの血　なし」では飛ばない（plugs.js が出さない）・出ていた点も消す */
let splat=null;const _su=new THREE.Vector3(),_sv=new THREE.Vector3(),_sn=new THREE.Vector3(),_sS=new THREE.Vector3(),_sE=new THREE.Vector3(),_sN=new THREE.Vector3();
function pusBurst(s){if(!splat||!plugs||!plugs.walk)return;const p=s.p,pk=s.pk,R=Math.random,big=clamp(((p.ar||.0006)-.0005)/.0004,0,1);
  let n=Math.round((4+R()*9+big*4)*(pk?.4:1));n=Math.max(pk?1:3,n);
  _sn.set(p.nx,p.ny,p.nz).normalize();_su.set(0,1,0).cross(_sn);if(_su.lengthSq()<1e-8)_su.set(1,0,0);_su.normalize();_sv.crossVectors(_sn,_su);
  const base=R()*6.2832,spread=lerp(.45,1.5,R()),y=.5+.5*clamp(p.pus||0,0,1),col=[lerp(.97,.95,y),lerp(.93,.8,y),lerp(.78,.36,y)],far=pk?.6:1;
  _sS.set(p.x,p.y,p.z).addScaledVector(_sn,(p.ar||.0006)*.45);
  for(let i=0;i<n;i++){const ang=base+(R()-.5)*2*spread*(R()<.18?2.2:1),sm=R(),dist=lerp(.0028,.0105,Math.pow(R(),1.3))*far*(1-.25*sm);
    const dx=_su.x*Math.cos(ang)+_sv.x*Math.sin(ang),dy=_su.y*Math.cos(ang)+_sv.y*Math.sin(ang),dz=_su.z*Math.cos(ang)+_sv.z*Math.sin(ang),w=plugs.walk(p,dx,dy,dz,dist);if(!w||w.d<.0012)continue;
    _sE.set(w.x,w.y,w.z);_sN.set(w.nx,w.ny,w.nz);splat.add(_sS,_sn,_sE,_sN,{r:lerp(.00011,.0003,Math.pow(sm,1.5))*(1+.25*big),col,h:w.d*lerp(.22,.55,R())+.0006,T:.06+w.d*15,dl:R()*.045});}
  G.pus=(G.pus||0)+1;if(G.pus===1)try{track('acne_pus',{who:WHO,n,pk});}catch(e){}}
function pusWipe(c,R,k){if(CYS.length)cyEach(()=>cyDab(c,R));return splat&&splat.on()?splat.wipe(c,R,k):0;}
function sndStop(){sndMove(0);sndWipe(0);SX.quiet();}
function sndPop(big){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(lerp(520,330,big),t);o.frequency.exponentialRampToValueAtTime(lerp(210,120,big),t+.07);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.11);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.13);}
function sndSnap(){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='triangle';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(380,t+.03);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.06);}

/* ===== 押す ===== */
const OFF=34;   /* 指のときは、輪を指の少し上に出す（指でかくれないように）。いまはウェットティッシュだけ */
/* 見えにくさの直し（2026-12-03 アップデート。ご意見箱の「どこをタッチしても押せるように」「角栓が出てくる瞬間が見えにくい」から）。
   指のときのプッシャー・ピンセットの出し方を2つ用意して、「調整」の中で切りかえて試す（作者が触って決める）。マウスはどちらでも、マウスの先に出す
   - a＝指の上に出す：道具の先は、指より OFF_A だけ上。指は鼻の下の肌に置く（角栓の出る所が指でかくれない）
   - b＝なぞって動かす：画面のどこを触ってもよい。ノートパソコンのタッチパッドのように、指を動かした分だけ道具が動き（PAD）、指をとめると押しこむ・つまむ */
const OFF_A=72,OFF_TW=30,PAD_GAIN=.9;   /* ピンセットだけは指に近く（眉毛サロンの毛抜きと同じ30px。2026-12-04、作者の「反応した所より高すぎる」から）。プッシャーは72のまま */
const AIM={mode:store.get('kakusen_aim','a')==='b'?'b':'a'},PAD={x:0,y:0,has:false};
for(const b of document.querySelectorAll('#pkSize button'))b.addEventListener('click',e=>{e.stopPropagation();pkSize(b.dataset.z);});
$('#kwDone').addEventListener('click',e=>{e.stopPropagation();kwDone();});$('#kwPut').addEventListener('click',e=>{e.stopPropagation();kwPut();});$('#kwRe').addEventListener('click',e=>{e.stopPropagation();kwRedo();});   /* 極み：ここに貼る・置きなおす */   /* 2026-12-06：前は aimSet の中にあり、「道具の出し方」を押すたびに同じつなぎが増えていた */
function aimSet(m){AIM.mode=m==='b'?'b':'a';store.set('kakusen_aim',AIM.mode);
for(const b of document.querySelectorAll('#aimRow button'))b.classList.toggle('on',b.dataset.aim===AIM.mode);}
/* 道具の先の、画面の上の場所 */
/* 道具の位置（2026-12-04 夜、ご意見箱で「指で隠れる」「指からかなり離れて出る」の両方が5人から。「調整」の中、指の真下 0〜指の上 100、まんなか 50＝前と同じ。スマホに kakusen_off）。
   指で動かす道具ぜんぶ（プッシャー・ピンセット・ウェットティッシュ・仕上げのコットン）の「指から上へ」の長さに、AIMK/50 をかける。マウス・なぞって動かす（b）は前と同じ */
let AIMK=(()=>{const v=+store.get('kakusen_off',50);return isFinite(v)?clamp(Math.round(v),0,100):50;})();
/* 2026-12-10（作者の「指で隠れて見えないという人がまだいる」から）：
   - 道具ごとの長さ（px、つまみのまんなか 50 のとき）は OBASE。A＝プッシャー、TW＝ピンセット、H＝ヘラ（振動ありも）、T＝ウェットティッシュ、C＝仕上げのコットン、S＝吸引器。**はじめの位置（この数字）は変えない**（作者の希望。12-10 に一度だけ上げて、同じ日に戻した）
     前につまみを動かしたことのある人（kakusen_off がある）は、道具の位置をさわり直すまで前の数え方（つまみ×2倍まで）のまま＝今の位置が動かない
   - つまみは 50 より上で、どの道具も同じだけ遠くへ（100 で ＋70px）。前は「もとの長さの2倍」までで、ピンセットは 60px どまりだった
   - 向き HAND（l 左上／u 上／r 右上。スマホに kakusen_hand）：道具の先を、指の左上・真上・右上に出す。右上のときは柄も左下へ（HSX） */
const OBASE={A:OFF_A,TW:OFF_TW,H:40,T:34,C:34,S:46,N:34,D:38,F:72,P:40},OFAR=70;   /* P＝粉瘤のパンチ（2026-12-20）、N＝針、D＝消毒の綿球（2026-12-11 夜）、F＝指の腹（2026-12-11、指の道具。プッシャーと同じ） */
let OLDOFF=store.get('kakusen_off',null)!=null&&store.get('kakusen_off2',null)==null&&AIMK!==50;
let HAND=(h=>h==='l'||h==='r'?h:'u')(store.get('kakusen_hand','u'));
const HK_=.68,HSX=()=>HAND==='r'?-1:1;
const ofs=k=>OLDOFF?OBASE[k]*AIMK/50:AIMK<=50?OBASE[k]*AIMK/50:OBASE[k]+(AIMK-50)/50*OFAR;   /* 指から先までの長さ（px） */
const ofX=k=>HAND==='u'?0:ofs(k)*HK_*(HAND==='l'?-1:1),ofY=k=>-ofs(k)*(HAND==='u'?1:Math.sqrt(1-HK_*HK_));
const offKey=()=>TW.mode?'TW':'A';
function aimXY(st){return st.type==='mouse'?[st.x,st.y]:st.pad?[PAD.x,PAD.y]:[st.x+ofX(offKey()),st.y+ofY(offKey())];}
function aimTool(st){const [x,y]=aimXY(st);return hitAt(x,y);}
/* なぞって動かす：はじめは鼻のまんなか。画面の見える所（下の帯の上）からは出ない */
function padHome(){const f=noseC();place();const v=f.c.clone().project(cam),w=canvas.clientWidth,h=canvas.clientHeight;PAD.x=(v.x+1)/2*w;PAD.y=(1-v.y)/2*h;PAD.has=true;}
function padMove(dx,dy){const w=canvas.clientWidth,h=canvas.clientHeight;PAD.x=clamp(PAD.x+dx*PAD_GAIN,8,w-8);PAD.y=clamp(PAD.y+dy*PAD_GAIN,8,Math.max(20,h-PANEL-8));}
/* 指をとめたか（はやさ px/秒）。とまって 0.12秒で押す・つまむ。速く動かすと（160px/秒より）はなれる */
function padStep(dt){const st=stroke;if(!st||!st.pad){padDot();return;}if(S.t-st.mt>.045)st.spd*=Math.exp(-dt*14);   /* はやさはゲームの時計で（撮るときも同じに動くように） */
  if(!st.dn){if(st.spd<45){st.st0+=dt;if(st.st0>(st.mv?.12:.35)){   /* 置いたまま一度も動かしていないときは、少し長く待つ（前の場所で、うっかりつままないように） */st.dn=true;if(navigator.vibrate)try{navigator.vibrate(4);}catch(e){}}}else st.st0=0;}else if(st.spd>160){st.dn=false;st.st0=0;}padDot();}
/* 道具が鼻の外にあるあいだだけ、小さな丸で場所を見せる（鼻の上では道具そのものが見える） */
function padDot(){const d=$('#padc');if(!d)return;const st=stroke,on=!!(st&&st.pad&&!st.hit);d.classList.toggle('on',on);if(on)d.style.transform=`translate(${PAD.x-9}px,${PAD.y-9}px)`;}
const PR={on:false,hit:null,P:0,Ph:0,rk:0,a:0,v:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),lp:new THREE.Vector3(),vs:new THREE.Vector3(),dr:new THREE.Vector3(),has:false,live:false,lift:1,show:0,R:.00178,D:.0009,hold:null,gt:0,g:0,fb:0,s:.9};
let stroke=null,hover=null,showTap=null;const _v=new THREE.Vector3(),_h=new THREE.Vector3(),_q=new THREE.Vector3(),_t1=new THREE.Vector3(),_t2=new THREE.Vector3(),_x=new THREE.Vector3(),_hh=new THREE.Vector3(),vB=new THREE.Vector3();
function aimAt(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('T')),y+(type==='mouse'?0:ofY('T')));}
function pressStep(dt){
  if(PR.hold){const h=PR.hold;PR.c.copy(h.c);PR.n.copy(h.n);PR.P=PR.Ph=h.P;PR.g=ss(.72,1,h.P);PR.a=depthOf(h.P,PR.g);PUSH.k=PR.g;PUSH.c.copy(PR.c);PU.uPrC.value.set(h.c.x,h.c.y,h.c.z,PR.R);PU.uPrD.value.set(0,0,0,PR.a);toolPose(1,0);
    if(h.sim){const ev=plugs.press(PR.c,PR.P,0,null,dt);onEv(ev);}return true;}   /* hold＝確かめ用（場面を止めて撮る） */
  const tgtHit=stroke?stroke.hit:(hover||null),on=!!(stroke&&stroke.hit&&(!stroke.pad||stroke.dn));
  if(tgtHit){PR.tc.copy(tgtHit.p);PR.tn.copy(tgtHit.n);if(tgtHit.s!==undefined)PR.s+=(tgtHit.s-PR.s)*.3;if(!PR.has){PR.c.copy(PR.tc);PR.n.copy(PR.tn);PR.lp.copy(PR.tc);PR.vs.set(0,0,0);PR.has=true;}}
  if(PR.has){const k=1-Math.exp(-dt*(on?26:40));PR.c.lerp(PR.tc,k);PR.n.lerp(PR.tn,k).normalize();
    if(dt>0){_v.subVectors(PR.c,PR.lp).divideScalar(dt);if(_v.length()<.8)PR.vs.lerp(_v,.3);}PR.lp.copy(PR.c);}
  const vlat=PR.vs.length();
  /* 押す強さ：当てて待つと、じわっと 0.72 まで上がる（約1秒。ここまでは技術試作1と同じ速さ）。
     そのまま動かさずに押しつづけると、もう一段「ギュッ」と押しこむ（PR.g＝0〜1。0.75秒から2秒にかけて、強さ 1.0 まで）。かたい角栓は、ここで出る。
     押しこむほど、肌が深く沈み・まわりが白くなり・画面がぐっと寄り・道具がこまかくふるえる。大きくすべらせると、ゆるむ。
     指の当たる広さ・圧（端末が教えてくれるときだけ。PR.fb）が増えたら、そのぶん早く・すぐ押しこむ。
     2026-12-03 作者の感想で「小さくゆらすと強く」はやめた（分かりにくい） */
  const slide=ss(.03,.06,vlat),Ph=on?.72*(1-.45*slide):0;PR.Ph+=(Ph-PR.Ph)*(1-Math.exp(-dt*(Ph>PR.Ph?2.2:16)));
  const fbT=on&&stroke?fingerBoost(stroke):0;PR.fb+=(fbT-PR.fb)*(1-Math.exp(-dt*12));
  if(on)PR.gt=Math.max(0,PR.gt+dt*(slide>.3?-4:1+1.5*PR.fb));else PR.gt=0;
  const gT=on?Math.max(ss(.75,2,PR.gt),PR.fb*(1-slide)):0,g0=PR.g;PR.g+=(gT-PR.g)*(1-Math.exp(-dt*(gT>PR.g?9:14)));PR.P=clamp(PR.Ph+.28*PR.g,0,1);
  if(g0<.5&&PR.g>=.5&&navigator.vibrate)try{navigator.vibrate(6);}catch(e){}
  PUSH.k=PR.g;PUSH.c.copy(PR.c);
  const tg=on?depthOf(PR.P,PR.g)*(1+.035*PR.g*Math.sin(S.t*57)):0,w=on?34:28,z=on?.8:.32,n=4,h=dt/n;for(let i=0;i<n;i++){PR.v+=(w*w*(tg-PR.a)-2*z*w*PR.v)*h;PR.a+=PR.v*h;}
  _v.copy(PR.vs).multiplyScalar(on?.018:0);const L=_v.length(),M=PR.D*1.1;if(L>M)_v.multiplyScalar(M/L);PR.dr.lerp(_v,1-Math.exp(-dt*(on?14:9)));
  const live=on||Math.abs(PR.a)>2e-6||Math.abs(PR.v)>2e-5||PR.dr.lengthSq()>1e-12,was=PR.live;PR.live=live;if(!live){PR.a=PR.v=0;PR.dr.set(0,0,0);}
  PU.uPrC.value.set(PR.c.x,PR.c.y,PR.c.z,live?PR.R:0);PU.uPrD.value.set(PR.dr.x,PR.dr.y,PR.dr.z,PR.a);
  if(on){const ev=plugs.press(PR.c,PR.P,vlat,PR.vs,dt);onEv(ev);}else sndMove(0);
  /* 道具：押しているあいだは肌に当て、はなすと少し浮いて消える。マウスは、浮かせたままついてくる */
  const want=on?1:((hover&&!touch)||(stroke&&stroke.pad&&stroke.hit)?1:0);   /* なぞって動かすときは、動かしているあいだ浮かせて見せる */PR.show+=(want-PR.show)*(1-Math.exp(-dt*(want?30:9)));PR.lift+=((on?0:1)-PR.lift)*(1-Math.exp(-dt*22));
  toolPose(PR.show,PR.lift);if(!tgtHit&&PR.show<.02){PR.has=false;PR.hx=null;}
  return live||was||PR.show>.02||on;}
/* 輪の下のかげ：輪が肌に食いこむほど、輪のきわが暗くなる（押しこんでいる深さが、目で分かるように）。肌の上の小さな円い板を、肌と同じ式で沈ませて、掛け算でのせる */
const AO={mesh:null,U:{uC:{value:new THREE.Vector3()},uN:{value:new THREE.Vector3(0,0,1)},uT:{value:new THREE.Vector3(1,0,0)},uK:{value:0},uSoft:{value:.9}}};
function aoInit(){const g=new THREE.RingGeometry(.00002,.0036,32,12),m=new THREE.ShaderMaterial({uniforms:Object.assign({uPrC:PU.uPrC,uPrD:PU.uPrD,uPrK:PU.uPrK},AO.U),depthWrite:false,transparent:false,
    blending:THREE.CustomBlending,blendSrc:THREE.DstColorFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-5,
    vertexShader:`${PRESS_PARS}uniform vec3 uC,uN,uT;uniform float uSoft;varying float vR;
      void main(){vec3 n=normalize(uN),t=normalize(uT-n*dot(uT,n)),b=cross(n,t),p=uC+t*position.x+b*position.y;${pressGL('p','n','uSoft')}vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+prOff+n*.00002,1.);}`,
    fragmentShader:`precision highp float;uniform float uK;varying float vR;
      void main(){float d=(vR-.00105)/.0005,s=uK*(exp(-d*d)+.3*exp(-vR*vR/2.6e-6));gl_FragColor=vec4(mix(vec3(1.),vec3(.5,.36,.34),min(.85,s)),1.);}`});
  AO.mesh=new THREE.Mesh(g,m);AO.mesh.frustumCulled=false;AO.mesh.renderOrder=1.2;AO.mesh.visible=false;scene.add(AO.mesh);}
/* 沈む深さ（m）：軽く当てて 約0.45mm、ふつうに押して 約0.9mm、ギュッと押しこんで 約1.35mm（技術試作3で 1.7mm から浅く。肌の網の目は約1mmなので、深すぎると、とがった三角が見えた） */
function depthOf(Pv,g){return PR.D*(.5+.5*Math.min(1,Pv/.72))+.00045*g;}
/* 指の当たる広さ・圧から、押しこみを読む（0〜1）。置いてすぐ（0.18秒）の広さをもとにして、そこから 8% より広がった分。
   広さ・圧を教えてくれない端末（いつも同じ値）では 0 のまま＝時間だけで押しこむ。効くかどうかは、実機でないと分からない（左上の小さい字に、広さと圧を出している） */
function fingerBoost(st){if(st.type==='mouse')return 0;let b=0;if(st.w0>0&&st.w>0)b=clamp((st.w/st.w0-1.08)/.3,0,1);
  const p=st.pr;if(p>0&&p!==.5&&p!==1&&st.prVar)b=Math.max(b,clamp((p-st.pr0-.06)/.3,0,1));return b;}
function fingerRead(st,e){const w=Math.max(e.width||0,e.height||0),t=performance.now();st.w=w;st.pr=e.pressure||0;
  if(t-st.t0<180||!st.w0){st.w0=Math.max(st.w0||0,w);st.pr0=st.pr;}else if(Math.abs(st.pr-st.pr0)>.02)st.prVar=1;}
/* 道具を、いまの肌（沈んだあとの網）の上にのせる。
   技術試作2までは、輪を「式の上の沈み」のぶん沈めていた。ところが肌の網の目（約1mm）は輪（直径 約2.7mm）の形の沈みを出しきれず、式より浅くしか沈まないので、輪が肌の中に入って見えた（2026-12-03、作者の感想）。
   いまは、輪の下と首の下の肌の高さを、肌と同じ式で動かした網の三角形から読んで、その上に置く。首が肌に当たる所（小鼻のわきなど、くぼんだ所）では、柄を少し起こす */
const SF={c:new THREE.Vector3(1e9,0,0),tris:null,buf:new Float32Array(0),n:0,z:0,th:0,ok:false};
const RING_S=(()=>{const l=[];for(let k=0;k<12;k++){const a=k/12*Math.PI*2;l.push([Math.cos(a)*.00105,Math.sin(a)*.00105]);}return l;})(),NECK_S=[[.0019,.00016,.00021],[.0027,.00032,.00023],[.0034,.0005,.00025],[.0048,.0011,.0003],[.0062,.0019,.00036],[.0082,.0032,.00047],[.0105,.0049,.00062]]   /* 首の下の点：[輪のまんなかからの距離, 首のしんの高さ, 首の太さ（半径）]。pusher.js の首の形と合わせる */,_sy=new THREE.Vector3();
function surfPrep(hd){const I=T.index,B=P.base,Nn=P.A.normal,c=PR.c,n=PR.n;
  if(!SF.tris||SF.c.distanceToSquared(c)>4e-6){SF.c.copy(c);const l=[];for(let k=0;k<PK.length;k++){const t=PK[k],a=I[t]*3,b=I[t+1]*3,d=I[t+2]*3,dx=(B[a]+B[b]+B[d])/3-c.x,dy=(B[a+1]+B[b+1]+B[d+1])/3-c.y,dz=(B[a+2]+B[b+2]+B[d+2])/3-c.z;if(dx*dx+dy*dy+dz*dz<.015*.015)l.push(t);}SF.tris=l;if(SF.buf.length<l.length*9)SF.buf=new Float32Array(l.length*9);}
  _sy.crossVectors(n,hd);const pc=PU.uPrC.value,pd=PU.uPrD.value,R2=pc.w*pc.w,K=PU.uPrK.value,M=+PRM,buf=SF.buf;let o=0;
  for(const t of SF.tris)for(let j=0;j<3;j++){const v=I[t+j],a=v*3;let x=B[a],y=B[a+1],z=B[a+2];
    if(pc.w>0&&P.soft[v]>0){const qx=x-pc.x,qy=y-pc.y,qz=z-pc.z,r2=(qx*qx+qy*qy+qz*qz)/R2;if(r2<9){const f=(Math.exp(-r2)-K*Math.exp(-r2*M))*P.soft[v];x+=-Nn[a]*pd.w*f+pd.x*f;y+=-Nn[a+1]*pd.w*f+pd.y*f;z+=-Nn[a+2]*pd.w*f+pd.z*f;}}
    x-=c.x;y-=c.y;z-=c.z;buf[o++]=x*hd.x+y*hd.y+z*hd.z;buf[o++]=x*_sy.x+y*_sy.y+z*_sy.z;buf[o++]=x*n.x+y*n.y+z*n.z;}
  SF.n=SF.tris.length;}
/* 肌の面にそった場所（X＝柄の向き、Y＝その横）の、肌の高さ（輪のまんなかの、もとの肌からの高さ。m）。見つからなければ null */
function surfH(X,Y){const b=SF.buf;let best=null;for(let i=0;i<SF.n;i++){const o=i*9,ax=b[o],ay=b[o+1],bx=b[o+3],by=b[o+4],cx=b[o+6],cy=b[o+7],d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(d<1e-12)continue;
    const u=((X-ax)*(cy-ay)-(cx-ax)*(Y-ay))/d,v=((bx-ax)*(Y-ay)-(X-ax)*(by-ay))/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const h=b[o+2]*(1-u-v)+b[o+5]*u+b[o+8]*v;if(h>.004||h<-.006)continue;if(best===null||h>best)best=h;}return best;}
function toolPose(show,lift){if(!pusher)return;pusher.g.visible=show>.02;if(!pusher.g.visible){if(AO.mesh)AO.mesh.visible=false;SF.ok=false;return;}
  /* 柄は、画面の右下（手もと）へ。ただし、肌の向きによっては柄がカメラのほうへ突き出て画面をふさぐので、肌の面にそった24の向きから
     「右下に近く、カメラへ向かいすぎない」ものをえらぶ（急に向きが変わらないよう、ゆっくり寄せる） */
  vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);
  {const n=PR.n;_t1.set(0,1,0).addScaledVector(n,-n.y);if(_t1.lengthSq()<1e-4)_t1.set(1,0,0).addScaledVector(n,-n.x);_t1.normalize();_t2.crossVectors(n,_t1);let best=-1e9;
    for(let k=0;k<24;k++){const a=k/24*Math.PI*2;_x.copy(_t1).multiplyScalar(Math.cos(a)).addScaledVector(_t2,Math.sin(a));_hh.copy(_x).multiplyScalar(.82).addScaledVector(n,.57);
      const sc=.62*HSX()*_hh.dot(vR)-.78*_hh.dot(vUp)-2.6*Math.max(0,_hh.dot(vB)-.28);if(sc>best){best=sc;_h.copy(_x);}}
    if(!PR.hx)PR.hx=_h.clone();else PR.hx.lerp(_h,PR.hold?1:.12);_h.copy(PR.hx).addScaledVector(n,-PR.hx.dot(n)).normalize();}
  if(AO.mesh){const k=show*(1-lift)*(.12+.5*Math.min(1,PR.a/.00135));AO.mesh.visible=k>.01;AO.U.uC.value.copy(PR.c);AO.U.uN.value.copy(PR.n);AO.U.uT.value.copy(_h);AO.U.uK.value=k;AO.U.uSoft.value=PR.s;}
  /* 輪の下の肌の高さ（12か所）のいちばん高い所に、輪の下の面をのせる（ほんの少しだけ食いこませる）。首の下の7か所で、首が肌より下になるなら、そのぶん柄を起こす */
  surfPrep(_h);const HALF=.0002,BITE=.00006;let z=-1e9,th=0;
  for(const q of RING_S){const h=surfH(q[0],q[1]);if(h!==null&&h>z)z=h;}if(z<-1e8)z=-PR.a*.3;z+=HALF-BITE;
  for(const q of NECK_S){const h=surfH(q[0],0);if(h===null)continue;const need=Math.atan2(h+.00012-(z+q[1]-q[2]),q[0]);if(need>th)th=need;}th=Math.min(th,.6);
  if(th>0){const sn=Math.sin(th);let z2=-1e9;for(const q of RING_S){const h=surfH(q[0],q[1]);if(h!==null&&h-q[0]*sn>z2)z2=h-q[0]*sn;}if(z2>-1e8)z=z2+HALF-BITE;}
  if(!SF.ok||PR.hold){SF.z=z;SF.th=th;SF.ok=true;}else{SF.z+=(z-SF.z)*.45;SF.th+=(th-SF.th)*.3;}
  /* ギュッと押しこんでいるあいだ、道具がこまかくふるえる（力が入っている感じ。0.03mm ほど） */
  const tr=PR.g*(1-lift)*.00003,cs=Math.cos(SF.th),sn=Math.sin(SF.th);_t2.crossVectors(PR.n,_h);
  _q.copy(PR.c).addScaledVector(PR.n,SF.z+lift*.0022).addScaledVector(_h,tr*Math.sin(S.t*71)).addScaledVector(_t2,tr*Math.sin(S.t*53+1.3));
  _x.copy(PR.n).multiplyScalar(cs).addScaledVector(_h,-sn);_hh.copy(_h).multiplyScalar(cs).addScaledVector(PR.n,sn);pusher.place(_q,_x,_hh);}
/* 抜けた角栓の種類 → 音（白くてやわらかい＝にゅぽっ、かたい・大物＝ぷちっ、ふつう＝ぬちっ） */
const popKind=p=>(p.aft&&!p.plug)||p.kind==='soft'?'nupo':(p.big||p.hard>.55)?'puchi':'nuchi';
function onEv(ev){sndMove(ev.move);if(SNEW&&ev.move>0)SX.level('nyuru',ev.soft?clamp(ev.move/4,0,1):0,clamp(ev.move/8,0,1));if(ev.pops.length){for(const p of ev.pops){if(SNEW)SX.shot(popKind(p),1,.02);else sndPop(clamp((p.r-.00013)/.00028,0,1));}if(navigator.vibrate)try{navigator.vibrate(10);}catch(e){}S.pop=S.t;}
  if(ev.breaks.length){sndSnap();S.brk=S.t;}if(ev.pops.length||ev.breaks.length)ui();if(ev.move>0)S.dirty=true;}


/* ===== ピンセット（2026-12-03 アップデート。ご意見箱の「ピンセット・毛抜きで抜きたい」「もっと大きいのをほじくりたい」から） =====
   プッシャーは「押して出す」、ピンセットは「つまんで、長いのを抜き切る」。
   - 頭が少し出ている角栓に先を当てると、先が閉じてつまむ（黒い頭が肌と同じ高さのものは、つまめない。先にプッシャーで少し押して出す）
   - つまんだまま指を動かすと、肌から引きはなす。角栓はのびながら出てきて、根元まで出たら抜ける。速く引きすぎると途中で折れる（見た目と音だけ。文字は出さない）
   - 抜いた1本は、ピンセットの先にぶら下げて少し見せる（画面がぶら下がった角栓に寄る）。どこかを押すか、少したつと、しまう
   - なぞって動かす（AIM.mode b）のときは、とまるとつまむ。つまんだあとは、指をはなすまで引ける */
const TW={mode:false,lock:false,ph:'idle',p:null,q:null,P0:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tip:new THREE.Vector3(),tipT:new THREE.Vector3(),W0:new THREE.Vector3(),head0:0,open:1,openT:1,gap:0,vis:0,th:.66,hx:null,t:0,ten:0,k:0,a0:new THREE.Vector3(),ad:new THREE.Vector3(),miss:false,res:''};
const _w1=new THREE.Vector3(),_w2=new THREE.Vector3(),_w3=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
/* ピンセットでちぎれる　あり｜なし（2026-12-15、ご意見箱の「千切れない設定をつけてほしい」「つまんだら自分で離すまで持っていてほしい」から。設定の「道具」の #twbRow、スマホに kakusen_tw_nb。はじめは あり＝今までの手ごたえ）
   なし：角栓は plugs.tug の nb で、どんな速さで引いても折れずに根元まで。毛も切れずに毛根ごと（はりが HNB_T をこえる分は、そのまま出てくる）。抜けたら、指をはなすまでピンセットの先に持ったまま（TW.ph 'hold'）。白ニキビ・針・吸引器・パックなど、ほかの道具は変えない */
let TW_NB=!!store.get('kakusen_tw_nb',0);const HNB_T=.0007;
/* 抜いたあとの穴を目立たなくする　オフ｜オン（2026-12-16、ご意見箱の「抜いたあとの穴が苦手」から。タイトルの小さいスイッチ #holeT と、設定の「見た目」の #holeRow。スマホに kakusen_hole、はじめは オフ＝今までの見た目）。
   中身は plugs.js の setHole：どの道具で抜いても、穴は仕上げの引きしめと同じ見た目（tv）で、はじめから引きしまっている。赤みはそのままなので、仕上げの役目（赤み・のこりのうすい穴が消える）は残る */
let HOLE_ON=!!store.get('kakusen_hole',0);setHole(HOLE_ON);
/* 画面の点 → 毛穴をとおり、カメラに向いた面の上の点 */
function planeAt(x,y,P0,out){_rc.setFromCamera(ndc(x,y),cam);cam.getWorldDirection(_nv);_pl.setFromNormalAndCoplanarPoint(_nv,P0);return _rc.ray.intersectPlane(_pl,out)?out:null;}
/* 手もとの向き（プッシャーと同じ考え：画面の右下、カメラへ向かいすぎない） */
function handleDir(n,hold){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);
  _t1.set(0,1,0).addScaledVector(n,-n.y);if(_t1.lengthSq()<1e-4)_t1.set(1,0,0).addScaledVector(n,-n.x);_t1.normalize();_t2.crossVectors(n,_t1);let best=-1e9;
  for(let k=0;k<24;k++){const a=k/24*Math.PI*2;_x.copy(_t1).multiplyScalar(Math.cos(a)).addScaledVector(_t2,Math.sin(a));_hh.copy(_x).multiplyScalar(.79).addScaledVector(n,.62);
    const sc=.62*HSX()*_hh.dot(vR)-.78*_hh.dot(vUp)-2.6*Math.max(0,_hh.dot(vB)-.28);if(sc>best){best=sc;_h.copy(_x);}}
  if(!TW.hx)TW.hx=_h.clone();else if(!hold)TW.hx.lerp(_h,.12);_h.copy(TW.hx).addScaledVector(n,-TW.hx.dot(n)).normalize();return _h;}
/* 刃が肌に入らないように、起こす角度（肌に当てているときだけ。surfPrep は PR.c・PR.n のまわりを読む） */
const TW_S=[.003,.006,.01,.015,.022,.03,.04];
function twTilt(c,n,hd){PR.c.copy(c);PR.n.copy(n);surfPrep(hd);let th=.66;for(const x of TW_S){const h=surfH(x,0);if(h===null)continue;const need=Math.atan2(h+.00045+tweez.wid(x)*.5,x);if(need>th)th=need;}return Math.min(th,1.15);}
function twReset(){if(TW.ph==='hpull')hairLet();if(TW.ph==='sac')skRel();TH.piece=null;if(HKIT)HKIT.live(null);if(TW.p&&TW.ph==='pull')plugs.untug(TW.p);if(TW.q&&TW.q.held)plugs.drop(TW.q);TW.ph='idle';TW.p=null;TW.q=null;TW.vis=0;TW.miss=false;TW.ten=0;tentOff();if(tweez)tweez.g.visible=false;}
function tentOff(){PU.uPrC.value.w=0;PU.uPrD.value.set(0,0,0,0);PU.uPrK.value=S.ring?1:0;}
function twAway(){if(TW.ph!=='show'&&TW.ph!=='hold')return;TW.hpOn=false;TW.ph='away';TW.k=0;TW.a0.copy(TW.tip);_w1.copy(_h);TW.ad.copy(TW.hx||_w1).multiplyScalar(.03).addScaledVector(TW.n,.02);if(TW.q){plugs.drop(TW.q);TW.q=null;}S.dirty=true;}
/* 抜いた1本を、ピンセットの先からぶら下げる（ゆっくりゆれる）。見せているとき・持ったままのとき */
function twDangle(q){const Lw=q.L*lerp(.8,1.15,S.look.size),sw=Math.sin(TW.t*2.3)*.16*Math.exp(-TW.t*.4)+Math.sin(TW.t*1.1+1)*.05;vR.setFromMatrixColumn(cam.matrixWorld,0);
  _w1.set(0,-1,0).addScaledVector(vR,sw).addScaledVector(TW.n,.18).normalize();   /* ぶら下がる向き */
  const head=q.r*lerp(.6,1.3,S.look.size)*.6;q.at={x:TW.tip.x+_w1.x*(Lw+head),y:TW.tip.y+_w1.y*(Lw+head),z:TW.tip.z+_w1.z*(Lw+head),nx:-_w1.x,ny:-_w1.y,nz:-_w1.z};q.tx=vR.x;q.ty=vR.y;q.tz=vR.z;plugs.upload();}
function twStep(dt){if(!TW.mode||!tweez){if(tweez&&tweez.g.visible)tweez.g.visible=false;TWZ.k=Math.max(0,TWZ.k-dt*2.5);return TWZ.k>0;}
  if(SK.ph==='fly'||SK.ph==='show'||SK.ph==='away')return false;   /* 粉瘤の袋を見せているあいだ（ピンセットは skShowStep が置く） */
  const st=stroke,h=st?st.hit:(hover&&!touch?hover:null),engaged=!!(st&&st.hit&&(!st.pad||st.dn));
  PUSH.k=0;if(AO.mesh)AO.mesh.visible=false;if(pusher)pusher.g.visible=false;
  if(TW.ph==='idle'||TW.ph==='miss'){
    if(TW.ph==='miss'&&(!st||(st.pad&&!st.dn)))TW.ph='idle';
    if(TW.lock&&!st)TW.lock=false;   /* 抜いたあとは、いちど指をはなすまで、次をつままない */
    if(h&&!TW.lock){TW.n.copy(h.n);
      /* つまむ：先のまわり 1.1mm の、つまめる角栓。指をすべらせて先に当たったものも、つまむ */
      if(engaged&&cyOn()&&skTry(st,h)){}   /* 粉瘤の袋の口 */
      else if(engaged){const p=plugs.nearGrab(h.p,TW.ph==='miss'?.0008:.0011),hc=hairOn()?hairNear(h.p,h.n,TW.ph==='miss'?.0009:.0012):null;
        if(hc&&(!p||hc.d<Math.hypot(p.x-h.p.x,p.y-h.p.y,p.z-h.p.z)))hairGrab(hc,st,h);   /* 毛：角栓と毛が近いときは、指に近いほう（毛が なしなら、1行も効かない） */
        else if(p){const q=p.plug;TW.ph='pull';TW.p=p;TW.P0.set(p.x,p.y,p.z);TW.n.set(p.nx,p.ny,p.nz);TW.head0=q.e*q.L;TW.gap=2*q.r*lerp(.6,1.3,S.look.size)*.9;TW.openT=0;
          const [ax,ay]=aimXY(st);planeAt(ax,ay,TW.P0,TW.W0);sndTick(1);if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}TW.th=twTilt(TW.P0,TW.n,handleDir(TW.n,false));TW.tip.copy(TW.P0).addScaledVector(TW.n,TW.head0+.0001);}
        else if(TW.ph!=='miss'){TW.ph='miss';TW.gap=0;sndTick(.5);}}
      if(TW.ph!=='pull'&&TW.ph!=='hpull'&&TW.ph!=='sac'){const lift=TW.ph==='miss'?.00035:(st&&!engaged?.0016:.0022);TW.tipT.copy(h.p).addScaledVector(h.n,lift);if(!TW.vis)TW.tip.copy(TW.tipT);else TW.tip.lerp(TW.tipT,1-Math.exp(-dt*30));
        TW.openT=TW.ph==='miss'?0:1;const hd=handleDir(TW.n,false);TW.th+=(twTilt(h.p,h.n,hd)-TW.th)*.3;TW.vis=1;}}
    else if(TW.ph==='idle')TW.vis=0;
    tentOff();}
  if(TW.ph==='pull'){const p=TW.p;
    if(!st||!p.plug){if(p.plug)plugs.untug(p);TW.ph='idle';TW.p=null;TW.openT=1;tentOff();sndMove(0);}
    else{const [ax,ay]=aimXY(st);if(planeAt(ax,ay,TW.P0,_w1)){_w2.subVectors(_w1,TW.W0);}else _w2.set(0,0,0);
      /* 引いた分（画面にそった Dv）だけ、肌からも少しはなす（真上へ引くと、正面からは長さが見えないため） */
      const lat=_w2.length();TW.tipT.copy(TW.P0).addScaledVector(TW.n,TW.head0+lat*.6+.0001).add(_w2);TW.tip.lerp(TW.tipT,1-Math.exp(-dt*28));
      _w3.subVectors(TW.tip,TW.P0);const d=_w3.length();_w3.divideScalar(Math.max(1e-9,d));const ev=plugs.tug(p,d,_w3,dt,TW_NB);
      sndMove(Math.min(9,ev.v*1.6+ev.T*2500));TW.ten+=(Math.min(1,ev.T/.0012)-TW.ten)*(1-Math.exp(-dt*12));
      /* 引っぱられて、毛穴のまわりの肌が少し持ち上がる（肌の沈みの式を、まるい形・上向きで使う） */
      PU.uPrK.value=0;PU.uPrC.value.set(TW.P0.x,TW.P0.y,TW.P0.z,.0013);PU.uPrD.value.set(0,0,0,-(.00004+.0003*TW.ten));
      if(ev.res){TW.ph=ev.res==='out'&&TW_NB?'hold':'show';TW.tEnd=0;TW.hpOn=false;TW.lock=true;TW.q=ev.res==='out'?plugs.PL.find(q=>q.held&&q.p===p&&!q.piece):ev.piece;TW.res=ev.res;TW.t=0;TW.openT=0;TW.gap=(TW.q?TW.q.r*lerp(.6,1.3,S.look.size)*2*.9:0);tentOff();sndMove(0);
        if(ev.res==='out'){if(SNEW)SX.shot('putsu',1);else sndPop(clamp((TW.q.r-.00013)/.00028,0,1));if(navigator.vibrate)try{navigator.vibrate(12);}catch(e){}S.pop=S.t;}else{sndSnap();S.brk=S.t;}
        const mm=TW.q?TW.q.L*1000*lerp(.8,1.15,S.look.size):0;track('tweezer_pluck',{res:ev.res,mm:Math.round(mm*10)/10,big:TW.q&&p.big?1:0,nb:TW_NB?1:0});ui();}}}
  if(TW.ph==='hpull')hairPull(st,dt);
  if(TW.ph==='sac')skPull(st,dt);
  /* 持ったまま（2026-12-15、設定の「ピンセットでちぎれる　なし」）：根元まで抜けた角栓・毛を、指をはなすまでピンセットの先に持ったまま、指についていく。はなすと、その場で少し見せてしまう */
  if(TW.ph==='hold'){TW.t+=dt;
    if(!st){TW.ph='show';TW.tEnd=TW.t+.75;TW.hp=(TW.hp||new THREE.Vector3()).copy(TW.tip);TW.hpOn=true;}
    else{const [ax,ay]=aimXY(st);if(planeAt(ax,ay,TW.P0,_w1))_w2.subVectors(_w1,TW.W0);else _w2.set(0,0,0);const lat=_w2.length(),hr=!!TH.piece;
      TW.tipT.copy(TW.P0).addScaledVector(TW.n,TW.head0+lat*(hr?.95:.6)+(hr?.00005:.0001)).add(_w2);TW.tip.lerp(TW.tipT,1-Math.exp(-dt*28));
      if(TW.q)twDangle(TW.q);if(hr)hairShow(dt);}}
  if(TW.ph==='show'){TW.t+=dt;const q=TW.q;
    /* 持ち上げて、少しカメラへ。角栓は先からぶら下がり、ゆっくりゆれる */
    if(TW.hpOn)TW.tipT.copy(TW.hp);else{   /* 持ったままのあとは、はなした所で見せる */
    TW.tipT.copy(TW.P0).addScaledVector(TW.n,.0042);vUp.setFromMatrixColumn(cam.matrixWorld,1);TW.tipT.addScaledVector(vUp,.0018);if(TH.piece){vB.setFromMatrixColumn(cam.matrixWorld,2);TW.tipT.addScaledVector(vB,.004);}}   /* 毛：あご・眉の下へぶら下がると肌にかくれるので、もう少し手前へ */TW.tip.lerp(TW.tipT,1-Math.exp(-dt*7));
    if(q)twDangle(q);
    if(TH.piece)hairShow(dt);
    /* 画面は寄らない（2026-12-03、作者の希望：いちいち寄るのはうるさい）。少し見せたら、しまう */
    if(TW.t>(TW.tEnd||1.3))twAway();}
  else if(TW.ph!=='away')TWZ.k=Math.max(0,TWZ.k-dt*2.5);
  if(TW.ph==='away'){TW.k=Math.min(1,TW.k+dt/.35);const e=ss(0,1,TW.k);TW.tip.copy(TW.a0).addScaledVector(TW.ad,e*e);TWZ.k=Math.max(0,TWZ.k-dt*2.5);if(TH.piece)hairShow(dt);if(TW.k>=1){TW.ph='idle';TW.vis=0;TW.openT=1;if(TH.piece){TH.piece=null;HKIT.live(null);}}}
  /* 先のひらき・置く */
  TW.open+=(TW.openT-TW.open)*(1-Math.exp(-dt*(TW.openT<TW.open?40:16)));
  const vis=TW.vis||TW.ph==='sac'||TW.ph==='pull'||TW.ph==='hpull'||TW.ph==='hold'||TW.ph==='show'||TW.ph==='away';tweez.g.visible=!!vis;
  if(vis){const hd=handleDir(TW.n,TW.ph!=='idle');tweez.shape(TW.open,TW.ph==='miss'?0:TW.gap*(1-TW.open)+TW.gap*TW.open*0);
    /* 引いているあいだ、肌の持ち上がりのぶん、先も上げる（角栓の頭と先がずれないように） */
    _w3.copy(TW.tip);if(TW.ph==='pull'&&TW.p)_w3.addScaledVector(TW.n,(.00004+.0003*TW.ten)*TW.p.soft);tweez.place(_w3,TW.n,hd,TW.th);if(TW.ph==='hpull')hairLive();}
  return true;}

/* ===== 毛を抜く（2026-12-14、枝 hanakakusen-hair） =====
   毛は3つ：ひげ（共通の頭の eye/hairs.js の beard）・眉のむだ毛（brows.js の stray）・鼻毛（hanage.js）。共通の頭のファイルは読むだけ（見せる・隠す・長さを、その仕組みで変えるだけ）
   - いまのピンセットで、毛の先の近くをつまむ（角栓と近いときは、指に近いほう）。つまむと、もとの毛は隠して、その場で形を作る1本（hanage.js の live）に入れかえる
   - 引くと、はり（根元からピンセットの先までの長さ − つまんだ所までの毛の長さ − 出てきた毛根の長さ）が出て、はりの分だけ毛根が出てくる（角栓の tug と同じ考え）。
     毛根（HDR）がぜんぶ出たら抜ける（根元に白い毛根の玉、ときどき毛根鞘）。はりが TH.Tb をこえると、途中で切れる（短い毛がのこる。もう一度つまめる）
   - 抜けた所は setState(h,2) で消し、根元に小さな赤い点（鼻毛は穴の中なので点なし）。得点・のこりの数は出さない */
const TH={h:null,src:'',kit:null,u:0,Lg:0,Lt:0,Dr:0,o:0,k:7,Tb:.0012,S:new THREE.Vector3(),n:new THREE.Vector3(),sheath:0,piece:null};
const HDR={beard:.0022,stray:.0016,nose:.0024},HBR={beard:.00021,stray:.00015,nose:.00019};   /* 毛根の深さ（抜けるまでに出てくる長さ）、毛根の玉の半径 */
/* 首の「鬼長い毛」（2026-12-15、ご意見箱「ひげモードにしたら、首に生えている鬼長い毛がつかめない」から）：共通の頭のひげの並べ方（eye/hairs.js。読むだけ）では、
   あごの下のほぼ下を向いた肌にのった数本だけ、毛先が首にそって 2〜4cm 先にのびる（毛の長さは 1〜5mm）。つまむ所は根元のまわり 1.2cm でさがすので、のびた所はつかめなかった。
   作者の貼る文（首の毛は出さないでもよい・分かりやすいほう）から、出さないほうにした：根元から毛先までが、毛の長さより 8mm 以上遠いひげに nb を付け、描かない・つまめない */
function beardBad(h){for(const q of h.hairs)if(q.kind==='beard'&&q.p0&&q.pt&&q.p0.distanceTo(q.pt)-q.len>.003)q.nb=1;}
function hairLoad(){if(HKIT_P)return HKIT_P;HKIT_P=(async()=>{try{const m=await import('./hanage.js?v=7');HKIT=m.createHairKit(THREE,{U:HE?HE.U:null});scene.add(HKIT.g);noseBuild();fuzzBuild();hairVis();S.dirty=true;}catch(e){console.warn('毛',e);}})();return HKIT_P;}
function noseBuild(){if(!HKIT||!P)return;if(!HAIR.nose){if(HKIT.nose)HKIT.nose.visible=false;return;}if(!HKIT.nose){const m=P.H.meta&&P.H.meta.skin;HKIT.buildNose(P.base,P.A.normal,{nostril:m&&m.nostril,who:WHO});}if(HKIT.nose)HKIT.nose.visible=true;}
/* 先輩のうすいひげ（共通の頭の先輩はひげ 0 なので、hanage.js で生やす） */
function fuzzBuild(){if(!HKIT||!P)return;if(!fuzzNeed()){if(HKIT.fuzz)HKIT.fuzz.visible=false;return;}if(!HKIT.fuzz){const m=P.H.meta&&P.H.meta.skin;HKIT.buildFuzz(P.base,P.A.normal,{lip:P.A.aLip,L:faceL(),nostril:m&&m.nostril});}if(HKIT.fuzz)HKIT.fuzz.visible=true;}
/* いまの あり／なし と、抜いた毛（h.pk）から、見せる・隠すを決める。つまんでいる毛（TH.h）は隠したまま */
function hairVis(){const held=TW.ph==='hpull'?TH.h:null;
  if(HE)HE.show(HE.hairs,q=>q.kind==='beard'?beardOn()&&q!==held&&!q.nb:!(q.kind==='nose'||q.kind==='mole'));
  if(HB)for(const h of HB.hairs)if(h.kind==='stray')HB.setState(h,strayOn()&&!h.pk&&!h.wx&&h!==held?0:2);
  if((HAIR.nose||fuzzNeed())&&!HKIT_P)hairLoad();else{noseBuild();fuzzBuild();}waxUI();S.dirty=true;}
/* もう一度・つめなおす：抜いた・切れた毛を、ぜんぶ生やしなおす */
function hairReset(){if(TW.ph==='hpull')hairLet();if(WX.ph!=='idle')wxKill();wpClear();wxSubTop();HCN.t=-9;const re=(kit,h)=>{h.pk=0;h.oo=0;h.wx=0;if(h.cut!==1)kit.setCut(h,1);if(h.st===2)kit.setState(h,0);};
  if(HE)for(const h of HE.hairs)if(h.kind==='beard'&&(h.pk||h.cut!==1||h.oo))re(HE,h);
  if(HB)for(const h of HB.hairs)if(h.kind==='stray'&&(h.pk||h.cut!==1||h.oo))re(HB,h);
  if(HKIT){if(HKIT.nose)for(const h of HKIT.nose.hairs)re(HKIT.nose,h);if(HKIT.fuzz)for(const h of HKIT.fuzz.hairs)re(HKIT.fuzz,h);HKIT.clearDots();}if(HE||HB||HKIT)hairVis();}
function hairSrcs(){const L=[];if(HE&&beardOn())L.push(['beard',HE,HE.hairs]);if(HKIT&&HKIT.fuzz&&fuzzNeed())L.push(['beard',HKIT.fuzz,HKIT.fuzz.hairs]);if(HB&&strayOn())L.push(['stray',HB,HB.hairs]);if(HKIT&&HKIT.nose&&HAIR.nose)L.push(['nose',HKIT.nose,HKIT.nose.hairs]);return L;}
/* 毛の上の点（t＝0 根元〜1 毛先。頂点シェーダーと同じ式：まんなか pm・毛先 pt を、肌の向き n へ len×l1・len×l2 だけ起こした弓なり） */
const _gvH=new THREE.Vector3(),_gmH=new THREE.Vector3(),_gtH=new THREE.Vector3(),_gcH=new THREE.Vector3(),_gqH=new THREE.Vector3(),_grH=new THREE.Vector3(),_gdH=new THREE.Vector3(),_gsH=new THREE.Vector3(),_gbH=new THREE.Vector3(),_glH=new THREE.Vector3();
function hairPt(h,t,out){const L=h.len;_gmH.copy(h.pm).addScaledVector(h.n,L*h.l1);_gtH.copy(h.pt).addScaledVector(h.n,L*h.l2);_gcH.copy(_gmH).multiplyScalar(2).addScaledVector(h.p0,-.5).addScaledVector(_gtH,-.5);const it=1-t;return out.copy(h.p0).multiplyScalar(it*it).addScaledVector(_gcH,2*it*t).addScaledVector(_gtH,t*t);}
function hairArc(h,a,b){let L=0;hairPt(h,a,_gqH);for(let i=1;i<=8;i++){hairPt(h,lerp(a,b,i/8),_grH);L+=_grH.distanceTo(_gqH);_gqH.copy(_grH);}return L;}
/* 指の点 p（肌の上、向き n）にいちばん近い毛の先のほう。肌の向きの離れは 0.4 倍で見る（毛先は肌から少し起きているので） */
function hairNear(p,n,r){let best=null,bd=r;_gvH.copy(p).sub(cam.position).normalize();
  for(const [src,kit,list] of hairSrcs())for(const h of list){if(h.st===2||h.pk||h.nb||(src==='beard'&&h.kind!=='beard')||(src==='stray'&&h.kind!=='stray'))continue;
    if(Math.abs(h.p0.x-p.x)>.012||Math.abs(h.p0.y-p.y)>.012||Math.abs(h.p0.z-p.z)>.012)continue;
    const c=h.cut,lo=h.inL?Math.min(c*.96,Math.max(c*.45,h.inL/h.len+.04)):c*.45;for(let j=0;j<=5;j++){const t=lerp(lo,c,j/5);   /* 鼻毛は、穴の口から外に出ている所だけ */hairPt(h,t,_gqH).sub(p);let d;if(h.inL){const dv=_gqH.dot(_gvH);d=Math.sqrt(Math.max(0,_gqH.lengthSq()-dv*dv));}else{const dn=_gqH.dot(n);d=Math.sqrt(Math.max(0,_gqH.lengthSq()-dn*dn)+dn*dn*.16);}   /* 鼻毛は穴の口から宙にのぞくので、うしろの肌とのへだたりは見ない（見ている向きに垂直なへだたり） */if(d<bd){bd=d;best={h,src,kit,u:t,d};}}}
  if(best){const h=best.h,lo=h.inL?Math.min(h.cut*.96,Math.max(h.cut*.45,h.inL/h.len+.04)):h.cut*.45;best.u=clamp(best.u,lo,h.cut*.96);}return best;}
function hairGrab(c,st,hit){const h=c.h;TW.ph='hpull';TW.p=null;TH.h=h;TH.src=c.src;TH.kit=c.kit;TH.u=c.u;TH.o=h.oo||0;TH.Dr=HDR[c.src];TH.piece=null;
  hairPt(h,c.u,TW.P0);TH.S.copy(h.p0);TH.Lg=hairArc(h,0,c.u);TH.Lt=hairArc(h,0,h.cut);TH.Tb=(c.src==='stray'?.0011:c.src==='nose'?.0013:.00125)*(h.w>.00013?1.08:1);if(h.sh==null)h.sh=Math.random()<.4?lerp(.0009,.0016,Math.random()):0;TH.sheath=h.sh;
  TW.n.copy(hit.n);TH.n.copy(c.src==='nose'?hit.n:h.n);TW.head0=0;TW.gap=Math.max(.00012,h.w*1.1);TW.openT=0;TW.ten=0;
  const [ax,ay]=aimXY(st);planeAt(ax,ay,TW.P0,TW.W0);sndTick(1);if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}TW.th=twTilt(TW.P0,TW.n,handleDir(TW.n,false));TW.tip.copy(TW.P0);
  c.kit.setState(h,2);S.dirty=true;}
/* 引いているあいだ */
function hairPull(st,dt){if(!st||!TH.h){hairLet();return;}
  const [ax,ay]=aimXY(st);if(planeAt(ax,ay,TW.P0,_gqH))_gdH.subVectors(_gqH,TW.W0);else _gdH.set(0,0,0);
  const lat=_gdH.length();TW.tipT.copy(TW.P0).addScaledVector(TW.n,lat*.95+.00005).add(_gdH);   /* 角栓より肌から大きくはなす（毛の根元の向きへ引いても、引いた分だけ抜けてくるように） */TW.tip.lerp(TW.tipT,1-Math.exp(-dt*28));
  let T=Math.max(0,TW.tip.distanceTo(TH.S)-TH.Lg-TH.o);if(TW_NB&&T>HNB_T){TH.o=Math.min(TH.Dr,TH.o+T-HNB_T);T=HNB_T;}   /* ちぎれない：はりをこえる分は、そのまま毛根が出てくる */if(T>.00018)TH.o=Math.min(TH.Dr,TH.o+(T-.00018)*TH.k*dt);
  TW.ten+=(Math.min(1,T/.001)-TW.ten)*(1-Math.exp(-dt*12));sndMove(Math.min(9,T*5000));
  /* 引っぱられて、根元のまわりの肌が少し持ち上がる（角栓と同じ） */
  PU.uPrK.value=0;PU.uPrC.value.set(TH.S.x,TH.S.y,TH.S.z,.0011);PU.uPrD.value.set(0,0,0,-(.00003+.00026*TW.ten));
  if(!TW_NB&&T>TH.Tb)hairBreak();else if(TH.o>=TH.Dr-1e-7)hairOut();}
/* つまんだまま形を作る：根元（肌の持ち上がりの分だけ上）→ ピンセットの先 → そのまま先の余り */
function hairLive(){if(!HKIT||!TH.h)return;const h=TH.h,lift=.00003+.00026*TW.ten;_gsH.copy(TH.S).addScaledVector(TH.n,lift);_glH.subVectors(TW.tip,_gsH);const L=_glH.length();_glH.normalize();
  _gbH.addVectors(_gsH,TW.tip).multiplyScalar(.5);_gdH.copy(_glH).multiplyScalar(Math.max(0,TH.Lt-TH.Lg));
  const sh=TH.sheath?Math.max(0,TH.o-(TH.Dr-TH.sheath)):0;HKIT.live({S:_gsH,B:_gbH,T:TW.tip,tail:_gdH,w:h.w,col:h.col,sheath:Math.min(sh,L*.9),cam:cam.position,px:cam.position.distanceTo(TW.tip)*.001});}
/* 指をはなした（抜く前）：もとの毛にもどす。出てきた毛根の分は、少しゆるんだまま（つぎは早く抜ける） */
function hairLet(){const h=TH.h;if(h&&!h.pk){h.oo=TH.o;TH.kit.setState(h,0);}TH.h=null;if(HKIT)HKIT.live(null);if(TW.ph==='hpull'){TW.ph='idle';TW.openT=1;}tentOff();sndMove(0);S.dirty=true;}
function hairDone(res){const h=TH.h;TW.ph=res==='out'&&TW_NB&&stroke?'hold':'show';TW.tEnd=0;TW.hpOn=false;TW.lock=true;TW.q=null;TW.res=res;TW.t=0;TW.openT=0;TW.gap=Math.max(.00012,h.w*1.1);tentOff();sndMove(0);TH.h=null;S.dirty=true;
  track('hair_pluck',{res,kind:TH.src,mm:Math.round(TH.Lt*10000)/10,who:WHO,nb:TW_NB?1:0});}
/* 毛根ごと抜けた */
function hairOut(){const h=TH.h;h.pk=1;h.oo=0;TH.piece={root:TH.Lg+TH.Dr,tail:Math.max(0,TH.Lt-TH.Lg),bulb:HBR[TH.src],sheath:TH.sheath,w:h.w,col:h.col};
  if(TH.src!=='nose')HKIT.addDot(TH.S,TH.n,lerp(.00013,.0002,Math.random()));
  sndPluck(.6+.4*Math.random());if(navigator.vibrate)try{navigator.vibrate(12);}catch(e){}hairDone('out');}
/* 速く引きすぎて、途中で切れた：根元の側の短い毛がのこる（もう一度つまめる） */
function hairBreak(){const h=TH.h,c0=h.cut,nc=clamp(TH.u*lerp(.3,.6,Math.random()),.12,c0*.7),kit=TH.kit;
  TH.piece={root:hairArc(h,nc,TH.u),tail:Math.max(0,TH.Lt-TH.Lg),bulb:0,sheath:0,w:h.w*.8,col:h.col};h.oo=TH.o*.5;kit.setCut(h,nc);kit.setState(h,0);
  sndSnap();S.brk=S.t;hairDone('broke');}
/* 抜いた1本を、ピンセットの先に少し見せる（角栓と同じ：先からぶら下がって、ゆっくりゆれる） */
function hairShow(dt){const pc=TH.piece;if(!pc||!HKIT)return;vR.setFromMatrixColumn(cam.matrixWorld,0);const sw=Math.sin(TW.t*2.3)*.16*Math.exp(-TW.t*.4)+Math.sin(TW.t*1.1+1)*.05;
  vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);const hsd=TW.hx&&TW.hx.dot(vR)<0?-1:1;_gdH.copy(vUp).multiplyScalar(-.92).addScaledVector(vB,.28).addScaledVector(vR,sw-.42*hsd).normalize();   /* 下へ、持ち手と反対の横へ少し（刃にかくれないように） */_gsH.copy(TW.tip).addScaledVector(_gdH,pc.root);_gbH.addVectors(_gsH,TW.tip).multiplyScalar(.5).addScaledVector(vR,pc.root*.06);
  _glH.copy(_gdH).multiplyScalar(-1).addScaledVector(vR,.7).normalize().multiplyScalar(pc.tail);
  HKIT.live({S:_gsH,B:_gbH,T:TW.tip,tail:_glH,w:pc.w,col:pc.col,sheath:pc.sheath,bulb:pc.bulb?{p:_gqH.copy(_gsH).addScaledVector(_gdH,pc.bulb*.7),d:_gdH,r:pc.bulb}:null,cam:cam.position,px:cam.position.distanceTo(TW.tip)*.001});}
/* 毛抜きの音（眉毛サロンの SND.pluck と同じ形：短い「ぷつっ」） */
function sndPluck(p){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime;try{const s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseBuf();b.type='bandpass';b.frequency.value=2600+Math.random()*600;b.Q.value=2;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5*.6,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.035);s.connect(b).connect(g).connect(AU.out);s.start(t);s.stop(t+.05);}catch(e){}
  const o=C.createOscillator(),g2=C.createGain();o.type='sine';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(90,t+.06);g2.gain.setValueAtTime(.0001,t);g2.gain.exponentialRampToValueAtTime((.3+.2*p)*.6,t+.005);g2.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g2).connect(AU.out);o.start(t);o.stop(t+.08);}
/* 設定・えらぶ画面の あり／なし */
function hairUI(){for(const k of ['nose','beard','stray'])for(const b of document.querySelectorAll('[data-hair="'+k+'"] button'))b.classList.toggle('on',(b.dataset.v==='1')===!!HAIR[k]);}
function hairSet(k,v){if(!HAIR_OK||!(k in HAIR)||(!!HAIR[k])===!!v)return;HAIR[k]=v?1:0;store.set('kakusen_hair',HAIR);track('hair_set',{kind:k,on:v?1:0,who:WHO});hairUI();
  if(TW.ph==='hpull'&&TH.src===k)hairLet();if(T&&P)pickInit();if(HE||HB)hairVis();if(hairOn()&&!HKIT_P)hairLoad();S.dirty=true;}
for(const r of document.querySelectorAll('[data-hair]'))for(const b of r.querySelectorAll('button'))b.addEventListener('click',()=>hairSet(r.dataset.hair,b.dataset.v==='1'));
hairUI();

/* ===== ウェットティッシュ（技術試作4、2026-12-03 作者の感想から） =====
   「ふきとる」を押すと、1本指がウェットティッシュになる。肌をなぞると、指に巻いたティッシュが肌にそって動き、
   肌の上にねている角栓と、半分より出ている角栓が、ティッシュの肌の側にくっついてとれる。
   指をはなすと、ティッシュが浮いて裏返り、カメラの前で、とれた角栓を見せる。どこかを押すと、しまって終わり（プッシャーにもどる）。文字は出さない */
const TS={mode:false,ph:'idle',k:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),t:new THREE.Vector3(1,0,0),b:new THREE.Vector3(0,1,0),has:false,dist:0,lp:new THREE.Vector3(),
  p0:new THREE.Vector3(),q0:new THREE.Quaternion(),qm:new THREE.Quaternion(),n0:new THREE.Vector3(),ps:new THREE.Vector3(),q1:new THREE.Quaternion(),s:1,a0:new THREE.Vector3(),ad:new THREE.Vector3(),as:1,sp:0,got:0};
const TB={buf:new Float32Array(0),n:0,G:30,CS:.0015,cells:null,hi:.012,lo:-.02};
const _ta=new THREE.Vector3(),_tb=new THREE.Vector3(),_tm=new THREE.Matrix4(),_tq=new THREE.Quaternion(),_tx=new THREE.Vector3(1,0,0),_ty=new THREE.Vector3(0,1,0),_tv=new THREE.Vector3();
/* ティッシュの下の肌：まんなかから 19mm の三角形を、ティッシュの向き（t・b・n）に写して、1.5mm のます目に分けておく */
function tisPrep(c=TS.c,t=TS.t,b=TS.b,n=TS.n,R=.019){const I=T.index,B=P.base,R2=R*R,CS=TB.CS,G=Math.ceil(2*R/CS)+2,h0=G*CS/2,l=[];if(G!==TB.G){TB.G=G;TB.cells=null;}
  for(let k=0;k<PK.length;k++){const tr=PK[k],a=I[tr]*3,bb=I[tr+1]*3,d=I[tr+2]*3,dx=(B[a]+B[bb]+B[d])/3-c.x,dy=(B[a+1]+B[bb+1]+B[d+1])/3-c.y,dz=(B[a+2]+B[bb+2]+B[d+2])/3-c.z;if(dx*dx+dy*dy+dz*dz<R2)l.push(tr);}
  if(TB.buf.length<l.length*9)TB.buf=new Float32Array(l.length*9);const buf=TB.buf;let o=0;
  for(const tr of l)for(let j=0;j<3;j++){const a=I[tr+j]*3,x=B[a]-c.x,y=B[a+1]-c.y,z=B[a+2]-c.z;buf[o++]=x*t.x+y*t.y+z*t.z;buf[o++]=x*b.x+y*b.y+z*b.z;buf[o++]=x*n.x+y*n.y+z*n.z;}
  TB.n=l.length;const cells=TB.cells||(TB.cells=Array.from({length:G*G},()=>[]));for(const q of cells)q.length=0;
  for(let i=0;i<TB.n;i++){const q=i*9;const x0=Math.min(buf[q],buf[q+3],buf[q+6]),x1=Math.max(buf[q],buf[q+3],buf[q+6]),y0=Math.min(buf[q+1],buf[q+4],buf[q+7]),y1=Math.max(buf[q+1],buf[q+4],buf[q+7]);
    const i0=Math.max(0,Math.floor((x0+h0)/CS)),i1=Math.min(G-1,Math.floor((x1+h0)/CS)),j0=Math.max(0,Math.floor((y0+h0)/CS)),j1=Math.min(G-1,Math.floor((y1+h0)/CS));
    for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++)cells[jj*G+ii].push(q);}}
function tisH(X,Y){const G=TB.G,CS=TB.CS,h0=G*CS/2,ii=Math.floor((X+h0)/CS),jj=Math.floor((Y+h0)/CS);if(ii<0||jj<0||ii>=G||jj>=G)return null;const b=TB.buf;let best=null;
  for(const o of TB.cells[jj*G+ii]){const ax=b[o],ay=b[o+1],bx=b[o+3],by=b[o+4],cx=b[o+6],cy=b[o+7],d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-14)continue;
    const u=((X-ax)*(cy-ay)-(cx-ax)*(Y-ay))/d,v=((bx-ax)*(Y-ay)-(X-ax)*(by-ay))/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const h=b[o+2]*(1-u-v)+b[o+5]*u+b[o+8]*v;if(h>TB.hi||h<TB.lo)continue;if(best===null||h>best)best=h;}return best;}
function tisFrame(){vR.setFromMatrixColumn(cam.matrixWorld,0);const n=TS.n;TS.t.copy(vR).addScaledVector(n,-vR.dot(n));if(TS.t.lengthSq()<1e-6)TS.t.set(1,0,0).addScaledVector(n,-n.x);TS.t.normalize();TS.b.crossVectors(n,TS.t);}
function tisBegin(){TS.shot=0;TS.alb=0;TS.cyN=0;TS.cyD=1;TS.ph='wipe';TS.has=false;TS.dist=0;TS.sp=0;tis.clear();tis.g.visible=false;tis.g.scale.setScalar(1);}
/* 指をはなした：ほとんど動かさず、何もとれていなければ、そのまましまう。そうでなければ、浮いて裏返る */
function tisEnd(){if(TS.ph!=='wipe')return;sndStop();TS.s0=1;if(!TS.has){TS.ph='idle';return;}
  TS.p0.copy(tis.g.position);TS.q0.copy(tis.g.quaternion);TS.n0.copy(TS.n);_tq.setFromAxisAngle(_tx,Math.PI/2);TS.qm.copy(TS.q0).multiply(_tq);
  if(TS.dist<.0012&&!tis.got.length&&!TS.cyN){tisAwayFrom(TS.n0,.016);return;}
  TS.ph='fly';TS.k=0;}
function tisAwayFrom(dir,len){TS.ph='away';TS.k=0;TS.a0.copy(tis.g.position);TS.ad.copy(dir).multiplyScalar(len);TS.as=tis.g.scale.x;}
function tisAway(){if(TS.ph!=='show'&&TS.ph!=='fly')return;place();vUp.setFromMatrixColumn(cam.matrixWorld,1);const d=cam.position.distanceTo(tis.g.position),vh=2*d*Math.tan(cam.fov*Math.PI/360);tisAwayFrom(vUp.clone().negate(),vh*.9);}
/* 見せる場所：カメラと鼻のあいだ（鼻までの半分）、画面の見える所のまんなか。とれた側（−z）をカメラに向ける */
function tisShowPose(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.04,cam.position.distanceTo(TS.p0)*.5);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction;TS.ps.copy(cam.position).addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h;TS.s=Math.min(.9*visW/tis.W,.8*visH/tis.H);
  _ta.copy(vUp).negate();_tm.makeBasis(vR,_ta,_tv);TS.q1.setFromRotationMatrix(_tm);}
function tisStep(dt){if(!tis||TS.ph==='idle')return false;const g=tis.g;
  if(TS.ph==='wipe'){const h=tstroke&&tstroke.hit;
    if(h){TS.tc.copy(h.p);TS.tn.copy(h.n);if(!TS.has){TS.c.copy(h.p);TS.n.copy(h.n);TS.lp.copy(TS.c);TS.has=true;}}
    if(!TS.has)return false;const k=1-Math.exp(-dt*24);TS.c.lerp(TS.tc,k);TS.n.lerp(TS.tn,k).normalize();tisFrame();
    _tv.subVectors(TS.c,TS.lp);const mv=_tv.length(),vx=_tv.dot(TS.t),vy=_tv.dot(TS.b);TS.lp.copy(TS.c);TS.dist+=mv;TS.sp+=((dt>0?mv/dt:0)-TS.sp)*.25;
    tisPrep();tis.drape(cyOn()&&cyNearXYZ(TS.c.x,TS.c.y,TS.c.z,.032)?cyTisH:tisH).shape(0);_tm.makeBasis(TS.t,TS.b,TS.n);g.quaternion.setFromRotationMatrix(_tm);g.position.copy(TS.c);g.scale.setScalar(1);g.visible=true;
    /* とる：指の腹の下（だ円の中）に入った角栓 */
    const L=S.look,c=TS.c,col=[];if(ACNE_ON&&plugs.rub){const bl=[];plugs.rub(c,tis.RX,dt*.9,bl);if(bl.length&&tis.blood){for(const q of bl){_ta.set(q.x-c.x,q.y-c.y,q.z-c.z);q.X=_ta.dot(TS.t);q.Y=_ta.dot(TS.b);}tis.blood(bl);TS.bld=(TS.bld||0)+1;}}if(splat&&splat.on()){const pl=[];splat.wipe(c,tis.RX,dt*3,pl);if(pl.length&&tis.pus){for(const q of pl){_ta.set(q.x-c.x,q.y-c.y,q.z-c.z);q.X=_ta.dot(TS.t);q.Y=_ta.dot(TS.b);}tis.pus(pl);}S.dirty=true;}if(cyOn())cyEach(()=>cyWipe(c,mv,vx,vy));   /* 粉瘤の中身と血（粉瘤がなければ、1行も回らない） */   /* 膿の点：ティッシュに黄色いしみ */   /* 白ニキビ：こするとしぼむ */
    const got=plugs.take((q,p)=>{_ta.set(p.x-c.x,p.y-c.y,p.z-c.z);const X=_ta.dot(TS.t),Y=_ta.dot(TS.b),Z=_ta.dot(TS.n);if(Math.abs(Z)>.004||(X/tis.RX)**2+(Y/tis.RY)**2>1)return false;q._X=X;q._Y=Y;return true;});
    if(got.length){const ang=Math.atan2(vy,vx);for(const q of got){const body=[0,1,2].map(i=>{const cr=[.97,.94,.82][i],ye=[.95,.83,.5][i],am=[.86,.64,.33][i];let v=lerp(cr,ye,L.col*.85);v=lerp(v,q.col[i],.1);return lerp(v,am,L.tint*.8);});
        if(q.kind==='soft'){const w=[.985,.97,.92],t=[.95,.86,.66];for(let i=0;i<3;i++)body[i]=lerp(w[i],t[i],L.tint*.3);}   /* 白くてやわらかい角栓は、ティッシュの上でも白い */
        if(q.col.xm)for(let i=0;i<3;i++)body[i]=q.col[i];   /* サンタの赤・緑の角栓は、ティッシュの上でも赤・緑 */
        col.push({X:q._X,Y:q._Y,ang:(mv>2e-5?ang:Math.random()*6.28)+(Math.random()-.5)*.9,r:q.r*lerp(.6,1.3,L.size),L:q.L*lerp(.8,1.15,L.size),ox:q.ox*L.col,col:body,soft:q.kind==='soft'?1:0,hair:q.hair||null});}
      tis.add(col);TS.got+=got.length;ui();}
    if(mv>2e-6)tis.smear(Math.min(1,mv/.0015),vx,vy);
    sndWipe(Math.min(8,TS.sp*1000/9));return true;}
  if(TS.ph==='fly'){TS.k=Math.min(1,TS.k+dt/1.05);const k=TS.k,e=ss(0,1,k),er=ss(.08,1,k);tisShowPose();
    /* 浮いて（肌から 1cm）、カメラの前へ。とちゅうで裏返る */
    _ta.copy(TS.p0).addScaledVector(TS.n0,.012).lerp(TS.ps,.25);_tb.copy(TS.p0).lerp(_ta,e).lerp(_tv.copy(_ta).lerp(TS.ps,e),e);g.position.copy(_tb);
    if(er<.5)g.quaternion.slerpQuaternions(TS.q0,TS.qm,er*2);else g.quaternion.slerpQuaternions(TS.qm,TS.q1,(er-.5)*2);
    g.scale.setScalar(lerp(TS.s0||1,TS.s,e));tis.shape(ss(0,.75,k));if(k>=1){TS.ph='show';TS.k=0;svReset();SV.w=1;}return true;}
  if(TS.ph==='show'){TS.k+=dt;tisShowPose();SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));
    /* 指でつまんで見ているように、ほんの少しゆれる（遊ぶ人が回し・寄りはじめたら、ゆれは止める） */
    const t=TS.k,wb=SV.w;_tq.setFromAxisAngle(_ty,Math.sin(t*1.25)*.07*wb);_svq.copy(TS.q1).multiply(_tq);_tq.setFromAxisAngle(_tx,Math.sin(t*.9+.6)*.05*wb);_svq.multiply(_tq);
    svApply(g,TS.ps,TS.s,_tq.copy(_svq));return true;}
  if(TS.ph==='away'){TS.k=Math.min(1,TS.k+dt/.42);const e=ss(0,1,TS.k);g.position.copy(TS.a0).addScaledVector(TS.ad,e*e);g.scale.setScalar(TS.as*(1-.25*e));
    if(TS.k>=1){g.visible=false;tis.clear();svReset();TS.ph='idle';TS.mode=!!TS.keep;TS.keep=false;toolUI();if(cyBack&&!TS.mode&&toolNow()==='push'&&G.ph==='play'&&cySq())cyBackTo();}return true;}
  return false;}


/* ===== 毛穴パック（2026-12-03 アップデート。ご意見箱・X の「毛穴パックで一気に取りたい」から。作者と決めたこと：道具の4つ目・何枚でも・乾くまで約6秒・半分くらいが根元まで） =====
   - 鼻をタップすると、パックを貼る（鼻の下半分：鼻先・小鼻・鼻のわき。鼻すじの上は残る）
   - 約6秒で乾く（ぬれた暗い色・つや → 白くかわく。かわくと、はしが少しめくれて、パリッと小さな音）。乾く前にはがすと、つく角栓が少ない
   - はしの近くをなぞると、そのはしから、はがれ目が反対のはしへ進む（指を動かした分だけ）。はがれた所が持ちあがるにつれて、ついた角栓が毛穴からのびて出てくる。
     根元まで抜けるもの（パックについて、棘のように立つ）と、とちゅうで折れて頭だけとれるもの（のこりは毛穴の中。プッシャー・ピンセットの出番）がある。
     どれが抜けるかは、はがれ目が通ったときに決まる：ゆっくりはがすほど・蒸しタオルをしっかりするほど・角栓が出ているほど抜けやすい。大物はめったに抜けない（ピンセット向き）
   - はがし終えると、パックが浮いて裏返り、カメラの前で見せる（ティッシュと同じ）。どこかを押すと、しまう。何枚でも貼れる
   - パックが鼻に貼ってあるあいだは、ほかの道具に持ちかえない（パックの下を押すと、すり抜けて見えるため）。仕上げると、そのまま外す
   - 文字は出さない */
const PA_DRY=6,PA_GAP=.00025,PA_LEN=.045,PA_H=.022,PA_LMIN=.026,PA_LMAX=.058;
/* パックの大きさ（2026-12-04、作者：鼻ぜんぶを一発でとれるくらいのも）。n＝ふつう、b＝大判。大判は乾くのに時間がかかり、根元まで抜ける割合が少し下がる（一発で全部とれて、ほかの道具を使わなくならないように） */
const PZS={n:{H:PA_H,LEN:PA_LEN,LMIN:PA_LMIN,LMAX:PA_LMAX,DRY:PA_DRY,pf:1},b:{H:.034,LEN:.056,LMIN:.036,LMAX:.072,DRY:10,pf:.72},
  /* 極み（2026-12-09、作者の決定。ご意見箱の「粘着激強」「一発で鼻全体」から）：鼻ぜんたい（鼻すじ・鼻先・小鼻・小鼻の横）を1枚でおおう。大きさ・形は kwMake が毛穴の置ける所から決める。
     肌にちゃんとついた所の角栓は、大物もふくめて根元まで（はがす速さ・蒸しタオルに関係なく）。浮いている所は何もとれない。運の要素は入れない */
  k:{H:.05,LEN:.08,LMIN:.08,LMAX:.08,DRY:10,pf:1,kw:1}};
const pzKey=z=>(z||PZ)===PZS.b?'b':(z||PZ)===PZS.k?'k':'n',pzName=z=>({n:'normal',b:'big',k:'kiwami'})[pzKey(z)];
/* 告知まで、ふつうの人には出さない（index.html の head、KIWAMI_PUB）。false のあいだは、形も作らず（kwMake を呼ばない）、スマホに極みが覚えてあっても ふつう で始める */
const KIWAMI_OK=!!window.KIWAMI_OK;
/* クリスマスツリーの極み（2026-12-24、作者。packtree.js）：index.html の head の KWTREE_OK（スマホの日付で 12/25 まで）。過ぎたら、ひとりでにふつうの極みにもどる */
const KWTREE=!!window.KWTREE_OK;
let PZ=PZS[({b:'b',k:KIWAMI_OK?'k':'n'})[store.get('kakusen_pack_size','n')]||'n'],packN=null,packB=null,packK=null;
/* 極みの決まり：HARD＝1 で、硬い角栓も根元まで（いまは 0＝頭だけ。確認用の画面で URL の最後に #kwhard を付けたときだけ 1。2026-12-22、作者に触って決めてもらうため）。ON＝これより肌についていれば、その毛穴の角栓はとれる。R0・R1＝指で押さえる広さ（m）。HOLD＝押さえたまま1秒でつく量、RUB＝1m こするとつく量。
   SHOW＝はがした裏に見せる本数の上限（密度300で何千本も一度にのびるので、スマホで重くならないように。数え方は全部とれたまま）。MOVE＝置くときに動かせる長さ。
   TENT＝置いた直後の膜（たれ g・浮きの上限 cap・はじめからついている浮き c0〜c1） */
const KW={HARD:LOCAL&&HP.has('kwsoft')?0:1,   /* 2026-12-24、作者「硬いのも無条件で全部取りたい」：硬い角栓・埋まった角栓・白ニキビも、ついている所なら根元まで */
  WET:1.2,DRYS:3.2,ON:.7,R0:.0034,R1:.0062,HOLD:3.4,RUB:300,SHOW:900,MOVE:.022,M:.0024,TENT:{g:2e-5,cap:.0022,c0:.00012,c1:.00045,it:420}};
/* 極みの形：毛穴の置ける所（plugs.js の poreEnv）の外がわを、M だけ広げてなめらかに。両はしは丸める */
function kwMake(){const H0=P.H,env=poreEnv(T,H0.pos,{dax:P.K.dax||0,nostril:H0.meta.skin&&H0.meta.skin.nostril,nose:NOSES[WHO]}).filter(e=>e[1]!==null),M=KW.M;if(!env.length)return;
  const xmax=Math.max(...env.map(e=>e[0])),xm=xmax+M+.0012,step=.0005,N=Math.ceil(xm/step)+1,tp=new Float32Array(N),bt=new Float32Array(N);
  for(let i=0;i<N;i++){const x=i*step;let t=-1,b=1;for(const e of env)if(Math.abs(e[0]-x)<=M*1.3||(x>xmax&&e[0]>=xmax-M)){t=Math.max(t,e[1]);b=Math.min(b,e[2]);}tp[i]=t+M;bt[i]=b-M;}
  const sm=(a,r)=>{const o=new Float32Array(N);for(let i=0;i<N;i++){let s=0,n=0;for(let j=Math.max(0,i-r);j<=Math.min(N-1,i+r);j++){s+=a[j];n++;}o[i]=s/n;}return o;};
  const tps=sm(tp,3),bts=sm(bt,3);for(let i=0;i<N;i++){tps[i]=Math.max(tps[i],tp[i]-M*.35);bts[i]=Math.min(bts[i],bt[i]+M*.35);}
  let yt=-1,yb=1;for(let i=0;i<N;i++){yt=Math.max(yt,tps[i]);yb=Math.min(yb,bts[i]);}const yc=(yt+yb)/2,R=.005;
  const at=(a,ax)=>{const f=Math.min(N-1.001,Math.max(0,ax/step)),i=f|0,u=f-i;return a[i]+(a[i+1]-a[i])*u;};
  const rnd=(ax,v,o)=>{if(ax<=xm-R)return v;const m=(at(tps,ax)+at(bts,ax))/2,e=Math.sqrt(Math.max(0,1-((ax-(xm-R))/R)**2));return m+(v-m)*e;};
  if(KWTREE){const E=treeEdge({xm,top:ax=>rnd(Math.min(ax,xm),at(tps,ax),1),bot:ax=>rnd(Math.min(ax,xm),at(bts,ax),-1)}),z=PZS.k;z.LEN=z.LMIN=z.LMAX=E.W;z.H=E.H;z.yc=E.yc;z.edge=E;
    packK=createPack(THREE,{dry:z.DRY,W:E.W,H:E.H,NX:Math.round(E.W/.00118)+1,NY:Math.round(E.H/.00118)+1,edge:E});scene.add(packK.g);return;}
  const edge={xm,top:ax=>rnd(ax,at(tps,ax),1)-yc,bot:ax=>rnd(ax,at(bts,ax),-1)-yc};
  const W=2*xm+.001,H=yt-yb+.001;PZS.k.LEN=PZS.k.LMIN=PZS.k.LMAX=W;PZS.k.H=H;PZS.k.yc=yc;PZS.k.edge=edge;
  packK=createPack(THREE,{dry:PZS.k.DRY,W,H,NX:Math.round(W/.00118)+1,NY:Math.round(H/.00118)+1,edge});scene.add(packK.g);}
const PA={mode:false,ph:'idle',k:0,ak:1,t:0,dk:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tx:new THREE.Vector3(1,0,0),ty:new THREE.Vector3(0,1,0),q0:new THREE.Quaternion(),q1:new THREE.Quaternion(),p0:new THREE.Vector3(),ps:new THREE.Vector3(),sc:1,sc1:1,
  f:0,sg:-1,s:0,al:.9,R:.003,st:null,vs:0,under:[],stuck:[],spikes:[],tab:0,tabSg:-1,tabE:1,dT:-1,lay:null,dry:0,shot:0,sheets:0,keep:false,a0:new THREE.Vector3(),ad:new THREE.Vector3(),t0:0,vert:false,lastS:0,sndT:0,vibT:0,got:{out:0,head:0},lie:[],att:0,showP:1,airT:0,prs:0};
const _pa=new THREE.Vector3(),_pb=new THREE.Vector3(),_pn=new THREE.Vector3(),_pw=new THREE.Vector3(),_px=new THREE.Vector3(),_py=new THREE.Vector3(),_pm=new THREE.Matrix4(),_pq=new THREE.Quaternion();
let paRnd=0x51A7;const prnd=()=>{paRnd=(paRnd*1664525+1013904223)>>>0;return paRnd/4294967296;};
const paOn=()=>PA.ph==='in'||PA.ph==='on'||PA.ph==='peel'||PA.ph==='fly';   /* パックが鼻についている（持ちかえられない）あいだ */
function paBody(){const on=paOn();document.body.classList.toggle('packon',on);
  /* パックがあるあいだは、粉瘤の絵（肌の上に重ねる板）も手前に寄せるのを弱める（ふくらみのわきの急な所で、パックの上に肌色がにじんで見えた。2026-12-22） */
  for(const x of CYS){const m=x.CY.decal&&x.CY.decal.material;if(m){m.polygonOffsetFactor=on?-1:-2;m.polygonOffsetUnits=on?-2:-6;}}
  /* パックが鼻にあるあいだは、角栓の「肌より少し手前に描く」をやめる（筒の横の面は手前に寄りすぎて、パックごしに見えるため） */
  if(plugs){const m=plugs.plugMesh.material;const f=on||(typeof MK!=='undefined'&&MK.ph!=='idle')?0:-1;if(m.polygonOffsetFactor!==f){m.polygonOffsetFactor=f;m.needsUpdate=false;}}}
/* パックの大きさをかえる（鼻にパックがないときだけ） */
function pkSize(k){if(PA.ph!=='idle'||!packN)return;const z=PZS[k==='b'||k==='k'?k:'n'];if(z===PZ||(z===PZS.k&&!packK))return;pack.g.visible=false;pack.clear();KWG.fit=0;PZ=z;pack=z===PZS.b?packB:z===PZS.k?packK:packN;store.set('kakusen_pack_size',pzKey());pkSizeUI();track('pack_size',{size:pzName()});S.dirty=true;}
function pkIdleSync(){const on=!!(PA.mode&&PA.ph==='idle'&&G.ph==='play');if(on!==S.pkidle){S.pkidle=on;document.body.classList.toggle('pkidle',on);}}
function pkSizeUI(){for(const b of document.querySelectorAll('#pkSize button'))b.classList.toggle('on',b.dataset.z===pzKey());}
/* パックの中の場所 → ワールド（いまの形の上の点と、のりの面の向き） */
function paAt(X,Y,outP,outN){pack.sample(X,Y,outP,outN);pack.g.updateMatrixWorld();outP.applyMatrix4(pack.g.matrixWorld);if(outN)outN.transformDirection(pack.g.matrixWorld);return outP;}
/* 貼る：鼻の下半分の毛穴の平均の所と向き */
/* パックの +X を向ける方：画面の右。たてに近いときは画面の下（はがすはしになる） */
function paPref(){place();const r=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),u=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);return r.addScaledVector(u,-.75);}
/* 肌にそわせるとき、いちばん高い所からどこまで下がってよいか（場所で決める）。ふつうは深くまで肌にそう（ほお・小鼻のわきにのっても浮かない）。
   鼻先の下（鼻の穴のあいだ）のあたりだけ浅く（鼻の下へ巻きこまない）。2026-12-04、作者：たてにも自由に貼りたい。前は横向きの決まった形で決めていた */
function paDep(c,tx,ty){const fl=paFloor(),f=noseC(),w=new THREE.Vector3();
  return (X,Y)=>{w.copy(c).addScaledVector(tx,X).addScaledVector(ty,Y);const u=ss(fl+.009,fl+.002,w.y)*ss(.014,.007,Math.abs(w.x-f.c.x));return lerp(.026,.006,u);};}
/* 鼻の下のはし（ワールドの y）：いつもの貼り方の下のはしの少し下 */
function paFloor(){const z=PZ;PZ=PZS.n;const D0=paDefault();PZ=z;const ty0=new THREE.Vector3().crossVectors(D0.n,D0.tx);return D0.c.y-PA_H/2*Math.abs(ty0.y)-PA_LEN/2*Math.abs(D0.tx.y)-.0015;}
/* 貼る場所の決め方：指でのばしたとき（L＝{c,n,tx,len}）は、その線にそって。タップだけなら、鼻の下半分の毛穴の平均の所に横向き */
function paDefault(){if(PZ.kw)return {c:new THREE.Vector3(0,PZ.yc,paFz()),n:PF_N.clone(),tx:new THREE.Vector3(1,0,0),len:PZ.LEN};   /* 極みは、鼻ぜんたいにかかるいつもの所（左右のまんなか） */
  const f=noseC();let c=new THREE.Vector3(),m=0;for(const p of plugs.pores){if(p.y>-.024||p.y<-.044||Math.abs(p.x)>.02)continue;c.x+=p.x;c.y+=p.y;c.z+=p.z;m++;}
  if(m<8)c.copy(f.c);else c.divideScalar(m);c.y+=.0012;
  /* 大判は、下のはしがふつうと同じ高さになるまで上へ（鼻の下へはみ出さない） */
  if(PZ!==PZS.n)c.y+=(PZ.H-PA_H)/2;
  c.z=paFz();return {c,n:PF_N.clone(),tx:new THREE.Vector3(1,0,0),len:PZ.LEN};}
function paApply(L){L=L||paDefault();const c=L.c,n=L.n;pack.setLen(L.len).field();
  PA.n.copy(n);PA.tx.copy(L.tx).addScaledVector(n,-L.tx.dot(n)).normalize();PA.ty.crossVectors(n,PA.tx);PA.c.copy(c);
  /* はがすはし：画面の右に来るほうのはし。たてに近いときは、下のはし（そこが乾くとめくれる） */
  place();vR.setFromMatrixColumn(cam.matrixWorld,0);PA.tabE=PA.tx.dot(paPref())>=0?1:-1;
  paDrape(PA.c);if(PZ.kw)pack.tent(KW.TENT);
  _pm.makeBasis(PA.tx,PA.ty,PA.n);PA.q0.setFromRotationMatrix(_pm);pack.g.position.copy(PA.c);pack.g.quaternion.copy(PA.q0);pack.g.scale.setScalar(1);PA.sc=1;
  PA.ak=L.lay?LAY_K:1;pack.clear();pack.setDry(0);pack.attach(PA.ak);pack.g.visible=true;
  /* パックの下になる毛穴。少し出ている角栓・ねている角栓は、パックの下にかくす（パックを突きぬけて見えないように）。はがれ目が通ったら出す */
  PA.under.length=0;PA.stuck.length=0;PA.spikes.length=0;PA.lie.length=0;PA.got.out=0;PA.got.head=0;PA.att=0;PA.showP=1;PA.prs=0;
  for(const p of plugs.pores){_pa.set(p.x-c.x,p.y-c.y,p.z-c.z);const X=_pa.dot(PA.tx),Y=_pa.dot(PA.ty);if(!pack.inside(X,Y,.0007))continue;const u={p,X,Y,done:false,hid:null};PA.under.push(u);
    const q=p.plug;if(q&&!q.held&&!q.tug){q.vis=0;u.hid=q;}}   /* パックの下の角栓は、かくす（パックごしに見えないように）。はがれ目が通ったら出す */
  /* 肌の上にねている角栓（抜けて、たおれたもの）：パックにくっつく（そのまま、パックの上にねる） */
  for(const q of plugs.PL){if(!q.free||q.held||!q.p)continue;const p=q.p;_pa.set(p.x-c.x,p.y-c.y,p.z-c.z);const X=_pa.dot(PA.tx),Y=_pa.dot(PA.ty);if(!pack.inside(X,Y,.0003))continue;
    if(PZ.kw){q.vis=0;PA.lie.push({q,X,Y});continue;}   /* 極み：ついたかどうかは、はがすときに決める */
    q.held=1;q.vis=0;PA.spikes.push({q,X:X+(prnd()-.5)*.0012,Y:Y+(prnd()-.5)*.0012,jx:0,jy:0,flat:1,ang:prnd()*6.28,show:false});}
  pack.soak(PA.under.filter(u=>u.p.plug).map(u=>[u.X,u.Y,u.p.plug.r]));
  plugs.upload();PA.ph='in';PA.k=0;PA.t=0;PA.done=0;PA.wT=S.t;PA.dk=0;PA.tab=0;PA.dry=0;PA.dT=-1;PA.s=0;PA.st=null;PA.shot=0;PA.alb=0;paBody();sndPackOn();S.dirty=true;}
/* 肌にそわせる。極みは広いので、肌の高さをとる範囲と深さを広げる（いちばん高い所から 5cm まで下がってよい。鼻先の下だけは、ふつうのパックと同じく浅く） */
function paDrape(c,lay){if(PZ.kw){TB.hi=.04;TB.lo=-.06;tisPrep(c,PA.tx,PA.ty,PA.n,.058);const fl=paFloor(),w=new THREE.Vector3();pack.drape(tisH,PA_GAP,(X,Y)=>{w.copy(c).addScaledVector(PA.tx,X).addScaledVector(PA.ty,Y);return lerp(.05,.006,ss(fl+.009,fl+.002,w.y)*ss(.016,.008,Math.abs(w.x)));});}   /* 鼻先の下は浅く（鼻の穴へもぐらない） */
  else{TB.hi=.03;TB.lo=-.045;tisPrep(c,PA.tx,PA.ty,PA.n,.05);pack.drape(tisH,PA_GAP,paDep(c,PA.tx,PA.ty));}TB.hi=.012;TB.lo=-.02;}
/* 極み：はがしはじめるときに、ついている毛穴を数え、見せる本数の割合を決める。肌の上にねていた角栓は、ついている所のものだけパックにつく */
function kwPeelStart(){let a=0,n=0;for(const u of PA.under){if(u.done||!u.p.plug)continue;n++;if(pack.contact(u.X,u.Y)>=KW.ON)a++;}PA.att=n?Math.round(a/n*100):0;PA.showP=a>KW.SHOW?KW.SHOW/a:1;
  for(const l of PA.lie){const q=l.q;if(q.held||PL_GONE(q))continue;if(pack.contact(l.X,l.Y)>=KW.ON){q.held=1;PA.spikes.push({q,X:l.X+(prnd()-.5)*.0012,Y:l.Y+(prnd()-.5)*.0012,jx:0,jy:0,flat:1,ang:prnd()*6.28,show:false});}else q.vis=1;}PA.lie.length=0;plugs.upload();}
const PL_GONE=q=>plugs.PL.indexOf(q)<0;
/* 極み：指で押さえる・こする。指の下の肌の所（パックの中の座標）のまわりが、肌にぴったりつく。押さえているあいだは乾かない */
function kwPress(st,x,y,dt){const h=hitAt(x,y);let X,Y,w=null;if(h){w=h.p;}else{const f=paF(x,y);if(!f)return;w=_pb.set(f.X,f.Y,PA.c.z);}
  _pa.set(w.x-PA.c.x,w.y-PA.c.y,w.z-PA.c.z);X=_pa.dot(PA.tx);Y=_pa.dot(PA.ty);let mv=0;if(st.lw){mv=Math.hypot(w.x-st.lw.x,w.y-st.lw.y,w.z-st.lw.z);}st.lw=st.lw||new THREE.Vector3();st.lw.copy(w);
  if(pack.press(X,Y,KW.R0,KW.R1,dt*KW.HOLD+Math.min(mv,.004)*KW.RUB)){PA.prs=1;S.dirty=true;}}
/* はがれ目が、その毛穴を通った：くっつくか、根元まで抜けるか、どこで折れるかを決める */
function paPass(u){u.done=true;if(u.hid){u.hid.vis=1;u.hid=null;plugs.upload();}const p=u.p,q=p.plug;if(!q||q.held||q.tug)return;
  if(PZ.kw){if(pack.contact(u.X,u.Y)<KW.ON)return;PA.stuck.push({p,q,X:u.X,Y:u.Y,full:true,snapD:q.L*2,jx:(prnd()-.5)*.45,jy:(prnd()-.5)*.45,hide:prnd()>PA.showP});return;}   /* 極み：ついている所は、大物も硬い角栓も埋まった角栓も根元まで（KW.HARD、paTug） */
  const L=q.L,ex=q.e,steam=G.steamK;
  /* くっつく：かわいているほど。折れて残った短い角栓（頭が肌の高さ）は、つきにくい */
  const pst=PA.dk*(q.stub?.5:.94);if(prnd()>pst)return;
  /* 根元まで抜ける：ゆっくりはがすほど・蒸しタオル・出ているほど。大物はめったに抜けない。目安で半分くらい */
  const slow=clamp((PA.vs-1.5)/1.5,-1,1);let pf=.5-.2*slow+.12*(steam-.5)+(ex>.3?.22:0);pf*=.55+.45*PA.dk;if(p.big)pf*=.35;if(q.stub)pf*=.9;pf*=PZ.pf;pf=clamp(pf,.05,.92);
  const full=prnd()<pf,o0=ex*L,snapD=Math.max(o0+.00025,o0+(L-o0)*lerp(.14,.6,prnd()));
  PA.stuck.push({p,q,X:u.X,Y:u.Y,full,snapD,jx:(prnd()-.5)*.45,jy:(prnd()-.5)*.45});}
/* くっついた角栓を引く（パックの、ついた所まで） */
function paTug(force){const mk=[];for(let i=PA.stuck.length-1;i>=0;i--){const s=PA.stuck[i],p=s.p;if(p.plug!==s.q){PA.stuck.splice(i,1);continue;}
    paAt(s.X,s.Y,_pa,null);_pb.set(_pa.x-p.x,_pa.y-p.y,_pa.z-p.z);let d=_pb.length();_pb.divideScalar(Math.max(1e-9,d));if(force)d=Math.max(d,s.full?s.q.L*1.01:s.snapD+1e-5);
    const deep=s.q.dp>0,all=PZ.kw&&KW.HARD;if(all&&s.q.hd&&s.q.lo<1)s.q.lo=1;let ev=plugs.ptug(p,d,_pb,s.full,s.snapD);if(deep&&all)ev=plugs.ptug(p,d,_pb,s.full,s.snapD);   /* 極み：頭が出たら、そのまま同じはがしで根元まで */if(!ev.res){if(deep&&!all)PA.stuck.splice(i,1);continue;}PA.stuck.splice(i,1);const q=ev.piece;
    if(PZ.kw&&ev.res==='out'&&p.plug&&p.plug.aft&&!p.plug.held&&!p.plug.tug)PA.stuck.push({p,q:p.plug,X:s.X,Y:s.Y,full:true,snapD:p.plug.L*2,jx:(prnd()-.5)*.45,jy:(prnd()-.5)*.45,hide:prnd()>PA.showP});   /* 極み：大物のあとから出る白も、ついている所ならいっしょにパックへ（2026-12-09、作者：いつも同じ所に4本残る） */   /* 埋まった角栓は、はがれ目で頭が出るだけ（そのあと同じはがしで抜けない。2026-12-09） */
    if(s.hide||(PZ.kw&&PA.spikes.length>=KW.SHOW)){plugs.drop(q);if(ev.res==='out')PA.got.out++;else PA.got.head++;continue;}   /* 極み：見せる本数の上限をこえた分は、数えるだけ（パックの裏には出さない） */
    q.vis=1;
    const lie=q.L>.0055;   /* 長い1本は、立たずにねる */
    PA.spikes.push({q,X:s.X,Y:s.Y,jx:s.jx,jy:s.jy,flat:lie?1:0,ang:lie?(s.X>0?Math.PI:0)+(prnd()-.5)*.5:0,lx:lie?-Math.sign(s.X||1)*Math.min(Math.abs(s.X),q.L*.55):0,show:true});mk.push([s.X,s.Y,q.r*lerp(.6,1.3,S.look.size)]);
    if(ev.res==='out'){PA.got.out++;if(S.t-PA.sndT>.035){PA.sndT=S.t;sndPop(clamp((q.r-.00013)/.00028,0,1)*.6);}S.pop=S.t;}else{PA.got.head++;if(S.t-PA.sndT>.03){PA.sndT=S.t;sndTick(.8);}}
    if(navigator.vibrate&&S.t-PA.vibT>.09){PA.vibT=S.t;try{navigator.vibrate(3);}catch(e){}}}
  if(mk.length)pack.mark(mk);}
/* パックについた角栓を、パックの上に置く（毎コマ）。頭がパックにつき、根元がパックから立つ。ねていたものは、パックの上にねる */
/* ねている角栓の、のりの面からの高さ（太さの何倍） */
const FLAT_H=.75;
function paSpikes(){if(!PA.spikes.length)return;pack.g.updateMatrixWorld();_px.set(1,0,0).transformDirection(pack.g.matrixWorld);_py.set(0,1,0).transformDirection(pack.g.matrixWorld);
  const sc=PA.sc*SV.z,sz=lerp(.8,1.15,S.look.size),hs=lerp(.6,1.3,S.look.size);   /* SV.z＝見せ場で寄った分（パックといっしょに大きく） */
  /* 見せ場で回して、布の側（おもて）がこちらを向いたら、のりの面の角栓はかくす（パックは厚みのない面なので、根元が布の側へ少し突き抜けて点に見えた。2026-12-05）。
     見せる形（pack.show）は、のりの面が +Z */
  let back=false;if(PA.ph==='show'&&SV.used){_pw.set(0,0,1).transformDirection(pack.g.matrixWorld);_pn.subVectors(cam.position,pack.g.position).normalize();back=_pw.dot(_pn)<-.06;}
  for(const s of PA.spikes){const q=s.q;if(!s.show){if(PA.ph==='peel'&&(PA.sg>0?s.X<PA.f-.0004:s.X>PA.f+.0004)){s.show=true;q.vis=1;}else continue;}
    if(PA.ph==='show')q.vis=back?0:1;
    paAt(s.X+(s.lx||0),s.Y,_pa,_pn);_pn.negate();   /* のりの面の外向き（ねている長い1本は、パックのまんなか寄りにずらす） */
    const Lw=q.L*sz*sc,hd=q.r*hs*.5*sc;
    if(s.flat){_pw.copy(_px).multiplyScalar(Math.cos(s.ang)).addScaledVector(_py,Math.sin(s.ang));const fh=q.r*hs*FLAT_H*sc;q.at={x:_pa.x+_pn.x*fh-_pw.x*Lw*.5,y:_pa.y+_pn.y*fh-_pw.y*Lw*.5,z:_pa.z+_pn.z*fh-_pw.z*Lw*.5,nx:_pw.x,ny:_pw.y,nz:_pw.z};q.tx=_pn.x;q.ty=_pn.y;q.tz=_pn.z;}
    else{_pw.copy(_pn).addScaledVector(_px,s.jx).addScaledVector(_py,s.jy).normalize();q.at={x:_pa.x+_pw.x*(Lw+hd*.35),y:_pa.y+_pw.y*(Lw+hd*.35),z:_pa.z+_pw.z*(Lw+hd*.35),nx:-_pw.x,ny:-_pw.y,nz:-_pw.z};q.tx=_px.x;q.ty=_px.y;q.tz=_px.z;}
    q.ph=0;q.e=1;q.Ld=q.L*sc;q.rs=s.flat?sc:sc*(1-.32*ss(1.2,3,sc));q.kd=Math.min(q.kap,s.flat?200:90)/sc;}
  plugs.upload();}
/* 見せる場所：カメラと鼻のあいだ、画面の見える所のまんなか。のりの面をカメラに向ける。画面がたて長なら、パックをたてにして大きく */
function paShowPose(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.05,cam.position.distanceTo(PA.c)*.55);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction;PA.ps.copy(cam.position).addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h;PA.vert=hv>w*1.15&&!PZ.kw;   /* 極みは鼻の形なので、たて長の画面でも回さない */
  /* 見せる形（pack.show）は、のりの面が +Z。+Z をカメラへ向ける */
  _pb.copy(_tv).negate();if(PA.vert){PA.sc1=Math.min(.74*visH/pack.W,.8*visW/pack.H);_pa.copy(vR).negate();_pm.makeBasis(vUp,_pa,_pb);}else{PA.sc1=Math.min(.78*visW/pack.W,.7*visH/pack.H);_pm.makeBasis(vR,vUp,_pb);}
  PA.q1.setFromRotationMatrix(_pm);}
function paStep(dt){if(!pack||PA.ph==='idle')return false;const g=pack.g;
  const kwP=PZ.kw&&PA.st&&PA.st.press;if(kwP&&(PA.ph==='in'||PA.ph==='on'))kwPress(PA.st,PA.st.x,PA.st.y,dt);
  if(PA.ph==='in'){PA.k=Math.min(1,PA.k+dt/(PA.ak<1?.22:.5));const e=ss(0,1,PA.k);pack.attach((1-e)*PA.ak);if(PA.k>=1){PA.ph='on';PA.t=0;sndPackOn(1);}return true;}
  if(PA.ph==='on'){if(PZ.kw){if(PA.done)PA.t+=dt*(PZ.DRY-KW.WET)/KW.DRYS;else if(!kwP)PA.t=Math.min(KW.WET,PA.t+dt);}else PA.t+=dt;if(PA.t-PA.dT>.07||PA.t>=PZ.DRY||(pack.airDirty&&S.t-PA.airT>.08)){PA.dT=PA.t;PA.airT=S.t;pack.setDry(PA.t);}   /* 極み：「完了」を押すまでは乾かない（ぬれたまま。毛穴の点が浮くところまで）。押したら KW.DRYS 秒で乾く（2026-12-09 昼、作者：こすっている途中で勝手に乾いて止まるのはいや。気が済んだら自分で完了） */PA.dk=Math.pow(clamp(PA.t/PZ.DRY,0,1),1.25);
    /* かわいたら、はし（画面の右）が少しめくれる。はがす所の合図 */
    if(PA.t>=PZ.DRY){if(!PA.dry){PA.dry=1;sndCrack();}PA.tab=Math.min(1,PA.tab+dt/.45);PA.tabSg=-PA.tabE;pack.peel(PA.tabE*(pack.W/2-.0028*ss(0,1,PA.tab)),-PA.tabE,1.1*ss(0,1,PA.tab),.0016);}else pack.attach(0);
    return true;}
  if(PA.ph==='peel'){const W=pack.W,Xs=-PA.sg*W/2;PA.f=Xs+PA.sg*PA.s*W*1.02;const alT=2.55;   /* ページをめくるように、はがした所を、まだ貼ってある側へ折り返す（のりの面と、のびて出てくる角栓が見えるように） */PA.al+=(alT-PA.al)*(1-Math.exp(-dt*6));
    /* はやさ（パックの長さ／秒）：はがれ目の進み方から */
    const ds=(PA.s-PA.lastS)/Math.max(1e-4,dt);PA.lastS=PA.s;PA.vs+=(ds-PA.vs)*(1-Math.exp(-dt*(ds>PA.vs?10:2.5)));
    pack.peel(PA.f,PA.sg,PA.al,PA.R);
    for(const u of PA.under)if(!u.done&&(PA.sg>0?u.X<PA.f-.0003:u.X>PA.f+.0003))paPass(u);
    paTug(false);paSpikes();sndPeel(PA.st?Math.min(9,PA.vs*4):0);
    if(PA.s>=1)paFly();return true;}
  if(PA.ph==='fly'){PA.k=Math.min(1,PA.k+dt/1.05);const k=PA.k,e=ss(0,1,k),er=ss(.1,1,k);paShowPose();
    _pa.copy(PA.p0).addScaledVector(PA.n,.014).lerp(PA.ps,.25);_pb.copy(PA.p0).lerp(_pa,e).lerp(_tv.copy(_pa).lerp(PA.ps,e),e);g.position.copy(_pb);
    g.quaternion.slerpQuaternions(PA.q0,PA.q1,er);PA.sc=lerp(1,PA.sc1,e);g.scale.setScalar(PA.sc);pack.show(ss(0,.8,k));
    paTug(k>.4);paSpikes();if(k>=1){PA.ph='show';PA.k=0;svReset();SV.w=1;}return true;}
  if(PA.ph==='show'){PA.k+=dt;paShowPose();PA.sc=PA.sc1;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));
    /* 手に持って見ているように、ゆっくり少しかたむける（棘が立っているのが見えるように）。遊ぶ人が回し・寄りはじめたら、ゆれは止める */
    const t=PA.k,wb=SV.w;_pq.setFromAxisAngle(PA.vert?_tx:_ty,Math.sin(t*.9)*.2*wb);_svq.copy(PA.q1).multiply(_pq);_pq.setFromAxisAngle(PA.vert?_ty:_tx,Math.sin(t*.7+.8)*.09*wb);_svq.multiply(_pq);
    svApply(g,PA.ps,PA.sc,_pq.copy(_svq));paSpikes();return true;}
  if(PA.ph==='away'){PA.k=Math.min(1,PA.k+dt/.42);const e=ss(0,1,PA.k);g.position.copy(PA.a0).addScaledVector(PA.ad,e*e);paSpikes();
    if(PA.k>=1)paClear();return true;}
  return false;}
function paFly(){PA.ph='fly';PA.k=0;PA.st=null;sndPeel(0);for(const u of PA.under)if(!u.done)paPass(u);for(const sp of PA.spikes)if(!sp.show){sp.show=true;sp.q.vis=1;}PA.p0.copy(pack.g.position);pack.keep();
  const n=PA.got.out+PA.got.head+PA.stuck.length;PA.sheets++;track('pack_peel',{size:pzName(),att:PZ.kw?PA.att:undefined,n,dry:Math.round(PA.dk*100),sec:Math.round((S.t-PA.t0)*10)/10,steam:Math.round(G.steamK*100),sheet:PA.sheets});}
function paAway(){if(PA.ph!=='show'&&PA.ph!=='fly')return;if(PA.ph==='fly')paTug(true);track('pack_view',{out:PA.got.out,head:PA.got.head,sec:Math.round(PA.k*10)/10});
  place();vUp.setFromMatrixColumn(cam.matrixWorld,1);const d=cam.position.distanceTo(pack.g.position),vh=2*d*Math.tan(cam.fov*Math.PI/360);PA.ph='away';PA.k=0;PA.a0.copy(pack.g.position);PA.ad.copy(vUp).multiplyScalar(-vh*.95);paBody();S.dirty=true;}
/* しまう：パックとパックについた角栓を消す */
function paClear(){svReset();for(const s of PA.spikes)plugs.drop(s.q);PA.spikes.length=0;PA.stuck.length=0;PA.under.length=0;pack.g.visible=false;pack.clear();PA.ph='idle';PA.sc=1;pack.g.scale.setScalar(1);PA.mode=PA.mode||PA.keep;PA.keep=false;paBody();toolUI();S.dirty=true;}
/* 途中でやめる（仕上げる・もう一度・つめなおす）：くっついていた角栓はもとにもどし、かくしていた角栓は出す */
function paKill(){if(!pack)return;for(const l of PA.lie)if(!l.q.held)l.q.vis=1;PA.lie.length=0;for(const s of PA.stuck)if(s.p.plug===s.q)plugs.untug(s.p);for(const u of PA.under)if(u.hid){u.hid.vis=1;u.hid=null;}
  for(const s of PA.spikes){if(s.flat&&!s.show){s.q.held=0;s.q.vis=1;s.q.at=null;}else plugs.drop(s.q);}PA.spikes.length=0;PA.stuck.length=0;PA.under.length=0;
  pack.g.visible=false;pack.clear();PA.ph='idle';PA.st=null;PA.sc=1;pack.g.scale.setScalar(1);sndPeel(0);plugs.upload();paBody();S.dirty=true;}
/* はがしはじめる・つづける：指に近いほうのはしから。指を動かした分（画面の上の長さ）だけ、はがれ目が進む */
/* 指でなぞって貼る（2026-12-04 3時、作者：思った所に、思った角度で、眉毛サロンのストリップのように）。
   パックは、顔を正面から見た平面の上で決めて、肌へは正面から下ろす（X＝ワールドの x、Y＝ワールドの y）。押した所がパックの一方のはし、指の所がもう一方のはし。
   向きも長さも指のとおり（最小・最大の長さだけ守る）。自動でずらしたり回したりはしない。
   前は、押した所の肌の向きに合わせた斜めの面の上で決めて、鼻のまんなか・上へ自動で寄せていたので、なぞった線と貼れた所・角度がずれていた（小鼻にかかると右下がりになった）。
   乾くまでは：はしの丸（PKH）をつまむ＝そのはしだけ動かす（もう一方は動かない）、パックの上をなぞる＝向きはそのままでずらす、パックの外からなぞる＝そこから貼りなおす */
const PF_N=new THREE.Vector3(0,0,1),PK_R=46;
let paFzC=null;const paFz=()=>paFzC!==null?paFzC:(paFzC=noseC().c.z);
/* 画面の点 → 正面の平面の上の場所（その点に見えている肌の x・y） */
function paF(x,y){const h=hitAt(x,y);if(h)return {X:h.p.x,Y:h.p.y};const nc=noseC(),o=new THREE.Vector3();return planeAt(x,y,nc.c,o)?{X:o.x,Y:o.y}:null;}
/* A から B へ。A がはし。短すぎ・長すぎのときは、A から B の向きへ最小・最大の長さ */
function paSeg(A,B){let dx=B.X-A.X,dy=B.Y-A.Y,d=Math.hypot(dx,dy);if(d<1e-6){dx=1;dy=0;d=1e-6;}const ux=dx/d,uy=dy/d,ln=clamp(d,PZ.LMIN,PZ.LMAX);
  const tx=new THREE.Vector3(ux,uy,0);if(tx.dot(paPref())<0)tx.negate();   /* +X は画面の右（たてに近いときは下）。はがすはしになる。向きを逆にしても、貼る所は同じ */
  return {c:new THREE.Vector3(A.X+ux*ln/2,A.Y+uy*ln/2,paFz()),n:PF_N.clone(),tx,len:ln,raw:d};}
/* いまのパックの両はし（正面の平面の上） */
function paEnds(){const h=pack.W/2;return [{X:PA.c.x-PA.tx.x*h,Y:PA.c.y-PA.tx.y*h},{X:PA.c.x+PA.tx.x*h,Y:PA.c.y+PA.tx.y*h}];}
/* いまのパックの両はしの、画面の上の場所（肌にそった形の上） */
function paEndPx(){place();pack.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3(),W=pack.W;return [-1,1].map(s=>{paAt(s*W/2*.96,pack.midY(s*W/2*.96),v,null);v.project(cam);return [(v.x+1)/2*w,(1-v.y)/2*h];});}
function paLayShape(){const L=PA.lay;
  if(L.kw){const f=paF(L.x1,L.y1);let dx=0,dy=0;if(f&&L.f0){dx=f.X-L.f0.X;dy=f.Y-L.f0.Y;}const m=Math.hypot(dx,dy),k=m>KW.MOVE?KW.MOVE/m:1;   /* 極み：指を動かした分だけ1枚ごと動く（向き・大きさはそのまま） */
    return {c:new THREE.Vector3(L.base.x+dx*k,L.base.y+dy*k,paFz()),n:PF_N.clone(),tx:new THREE.Vector3(1,0,0),len:PZ.LEN};}
  if(L.mv){const f=paF(L.x1,L.y1)||L.f0,M=L.mv;return {c:new THREE.Vector3(M.X+f.X-L.f0.X,M.Y+f.Y-L.f0.Y,paFz()),n:PF_N.clone(),tx:M.tx.clone(),len:M.len};}
  if(L.end){const f=paF(L.x1,L.y1),B=f?{X:f.X+L.end.oX,Y:f.Y+L.end.oY}:L.end.B0;return paSeg(L.end.F,B);}
  return paSeg(L.a,L.b);}
/* 見本は、貼ったときと同じ形（肌にそわせる）。少しだけ浮かせて、まだ貼っていないのが分かるように（LAY_K） */
const LAY_K=.3;
function paLayShow(){const S0=paLayShape();
  if(PZ.kw&&PA.lay&&PA.lay.dr&&performance.now()-PA.lay.dr<110){PA.c.copy(S0.c);pack.g.position.copy(S0.c);S.dirty=true;return;}if(PZ.kw&&PA.lay)PA.lay.dr=performance.now();   /* 極みは広いので、肌にそわせなおすのは 0.11秒に1回（そのあいだは1枚ごとずらすだけ。はなすと、そわせなおす） */
  pack.setLen(S0.len);PA.n.copy(S0.n);PA.tx.copy(S0.tx);PA.ty.crossVectors(S0.n,S0.tx);PA.c.copy(S0.c);
  paDrape(S0.c);pack.attach(LAY_K);
  _pm.makeBasis(PA.tx,PA.ty,PA.n);pack.g.quaternion.setFromRotationMatrix(_pm);pack.g.position.copy(S0.c);pack.g.scale.setScalar(1);pack.setDry(0);pack.g.visible=true;S.dirty=true;}
function paDown(id,x,y){if(PA.ph==='show'){paAway();return;}
  if(PA.ph==='idle'&&PZ.kw){if(!PA.gh)kwGhostSet(paDefault().c);PA.st={id,gh:1,f0:paF(x,y),base:PA.gh.c.clone(),x0:x,y0:y};return;}   /* 極み：点線の枠をなぞって動かすだけ。貼るのは「ここに貼る」（2026-12-09 昼、作者：タップで置かれて動かせなかった） */
  if(PA.ph==='idle'){const a=paF(x,y);if(!a){paApply();return;}PA.lay={id,a,b:{X:a.X,Y:a.Y},x0:x,y0:y,x1:x,y1:y,far:0,how:'new'};PA.ph='lay';PA.st={id,lay:1};pack.clear();paLayShow();sndPackOn(.5);return;}
  /* 乾くまでは貼り直せる：はしの丸の近く＝そのはし、パックの上＝ずらす、外＝なぞりなおす。動かさずにはなしたら何もしない */
  /* 極み：乾くまでは、パックの上を押さえる・こする＝そこが肌につく。パックの外からなぞる＝1枚ごとずらして置きなおす */
  if(PZ.kw&&(PA.ph==='in'||(PA.ph==='on'&&!PA.done))){if(paHit(x,y,30)){PA.st={id,press:1,x,y,lw:null};kwPress(PA.st,x,y,0);if(!PA.prN)PA.prN=0;PA.prN++;KWG.prT=S.t;sndPackOn(1);}return;}   /* パックの外は何もしない（置きなおすのは「置きなおす」。前は外からなぞると動いて、こすっているつもりで動かしてしまった） */
  if(PZ.kw&&PA.ph==='on'&&PA.t<PZ.DRY)return;   /* 極み：「完了」のあと乾くまでは、さわっても何もしない */
  if(PA.ph==='in'||(PA.ph==='on'&&PA.t<PZ.DRY)){const e=paEndPx(),d0=Math.hypot(x-e[0][0],y-e[0][1]),d1=Math.hypot(x-e[1][0],y-e[1][1]);
    const k=Math.min(d0,d1)<PK_R?(d0<d1?'e0':'e1'):paHit(x,y,26)?'mv':'re';PA.st={id,wet:1,k,x0:x,y0:y};return;}
  if(PA.ph==='on'&&!paHit(x,y,40))return;   /* 乾いたら、パックのまわりを押したときだけはがす */
  if(PA.ph!=='on'&&PA.ph!=='peel')return;
  place();pack.g.updateMatrixWorld();const a=_pa.set(-pack.W/2,0,0).applyMatrix4(pack.g.matrixWorld).project(cam),b=_pb.set(pack.W/2,0,0).applyMatrix4(pack.g.matrixWorld).project(cam),w=canvas.clientWidth,h=canvas.clientHeight;
  const ax=(a.x+1)/2*w,ay=(1-a.y)/2*h,bx=(b.x+1)/2*w,by=(1-b.y)/2*h,Lpx=Math.max(60,Math.hypot(bx-ax,by-ay));
  if(PA.ph==='on'){const side=((x-(ax+bx)/2)*(bx-ax)+(y-(ay+by)/2)*(by-ay))>=0?1:-1;PA.sg=-side;PA.s=0;PA.lastS=0;PA.vs=0;PA.al=PA.tab>0&&side===PA.tabE?1.1:.2;PA.ph='peel';PA.t0=S.t;if(PZ.kw)kwPeelStart();paBody();}
  PA.st={id,x0:x,y0:y,s0:PA.s,L:Lpx*.85};S.dirty=true;}
function paMove(id,x,y){const st=PA.st;if(!st||st.id!==id)return;
  if(st.press){st.x=x;st.y=y;kwPress(st,x,y,0);KWG.prT=S.t;return;}
  if(st.gh){kwGhostMove(st,x,y);return;}
  if(st.wet){if(Math.hypot(x-st.x0,y-st.y0)<(st.k==='re'?9:5))return;paRelay(st,x,y);return;}
  if(PA.ph==='lay'){const L=PA.lay;if(L.a){const b=paF(x,y);if(b)L.b=b;}L.x1=x;L.y1=y;L.far=Math.max(L.far,Math.hypot(x-L.x0,y-L.y0));paLayShow();return;}
  if(PA.ph!=='peel')return;const s=st.s0+Math.hypot(x-st.x0,y-st.y0)/st.L;if(s>PA.s)PA.s=Math.min(1,s);S.dirty=true;}
function paUp(id){if(PA.st&&PA.st.id===id){const g=PA.st.gh;PA.st=null;sndPeel(0);if(g&&PA.gh){kwGhostDrape();return;}
  if(PA.ph==='lay'){const L=PA.lay,sh=(L.kw||L.mv||L.end||L.far>=14)?paLayShape():null;if(sh)sh.lay=1;PA.lay=null;PA.ph='idle';paApply(sh||L.prev||null);
    if(L.prev)track('pack_relay',{how:L.how,size:pzName()});}}}
function paLayCancel(){if(PA.ph!=='lay')return;const pv=PA.lay.prev;PA.lay=null;PA.ph='idle';pack.g.visible=false;pack.clear();if(pv)paApply(pv);S.dirty=true;}   /* 貼り直しの途中でやめたら、もとの所に貼りなおす */
/* 乾く前のパックを、はがして貼りなおしはじめる */
function paRelay(st,x,y){const prev={c:PA.c.clone(),n:PA.n.clone(),tx:PA.tx.clone(),len:pack.W,lay:1},E=paEnds(),id=st.id,f0=paF(st.x0,st.y0);paKill();
  const L={id,prev,x0:st.x0,y0:st.y0,x1:x,y1:y,far:Math.hypot(x-st.x0,y-st.y0),how:'redraw'};
  if(PZ.kw){L.how='move';L.kw=1;L.base=prev.c;L.f0=f0;}
  else if(st.k==='mv'&&f0){L.how='move';L.f0=f0;L.mv={X:prev.c.x,Y:prev.c.y,tx:prev.tx,len:prev.len};}
  else if((st.k==='e0'||st.k==='e1')&&f0){L.how='end';const i=st.k==='e0'?0:1,B=E[i];L.end={F:E[1-i],B0:B,oX:B.X-f0.X,oY:B.Y-f0.Y};}
  else{L.a=f0||E[0];L.b=paF(x,y)||L.a;}
  PA.lay=L;PA.ph='lay';PA.st={id,lay:1};paLayShow();sndPackOn(.5);}
/* はしの丸：乾くまで、パックの両はしに出す（つまむと、そのはしだけ動く）。文字は出さない */
const PKH=[];let pkhOn=0;
function paHandles(){const on=!!(pack&&pack.g.visible&&G.ph==='play'&&!PZ.kw&&(PA.ph==='lay'||PA.ph==='in'||(PA.ph==='on'&&PA.t<PZ.DRY)));
  /* ワックスのストリップも同じ丸（貼っているあいだと、貼ってから WX_SET 秒） */
  if(!on&&wax&&wax.g.visible&&G.ph==='play'&&!ORB.on&&(WX.ph==='lay'||WX.ph==='in'||(WX.ph==='on'&&WX.t<WX_SET))){
    if(!PKH.length)for(let i=0;i<2;i++){const d=document.createElement('div');d.className='pkh';document.body.appendChild(d);PKH.push(d);}
    const r=cvO(),e=wxPtPx(),fade=WX.ph==='on'?1-ss(WX_SET-.5,WX_SET,WX.t):1;
    for(let i=0;i<2;i++){const d=PKH[i];d.style.transform=`translate(${(r.left+e[i][0]).toFixed(1)}px,${(r.top+e[i][1]).toFixed(1)}px)`;d.style.opacity=String(fade);}pkhOn=1;return;}
  if(!on){if(pkhOn){for(const d of PKH)d.style.opacity='0';pkhOn=0;}return;}
  if(!PKH.length)for(let i=0;i<2;i++){const d=document.createElement('div');d.className='pkh';document.body.appendChild(d);PKH.push(d);}
  const r=cvO(),e=paEndPx(),fade=PA.ph==='on'?1-ss(PZ.DRY-.8,PZ.DRY,PA.t):1;
  for(let i=0;i<2;i++){const d=PKH[i];d.style.transform=`translate(${(r.left+e[i][0]).toFixed(1)}px,${(r.top+e[i][1]).toFixed(1)}px)`;d.style.opacity=String(fade);}pkhOn=1;}
/* 極みの置き方と、密着させる案内（2026-12-09 昼、作者：形が分からない・ふつうのパックのように はしから伸ばしたくなる・タップで置かれて動かせない・置いたあと待つだけだと思って全部とれない）。
   極みをえらぶと、鼻にうすい点線の枠（PA.gh）が出る。なぞると枠が動く（はなしても貼らない）。下の「ここに貼る」で貼る。
   貼ったあと乾くまで：浮いている毛穴がいちばん集まっている所に、こする指の印。下に「白い所をなぞって、密着させる」と「置きなおす」（枠にもどる） */
const KWG={fit:0,on:'',spT:-9,fr:0,sp:null,prT:-9,bar:'',el:null};
function kwGhostOn(){return !!(packK&&PZ.kw&&PA.mode&&PA.ph==='idle'&&G.ph==='play');}
function kwGhostSet(c){PA.gh=PA.gh||{c:new THREE.Vector3(),dr:0,moved:0};PA.gh.c.copy(c);kwGhostDrape();}
function kwGhostDrape(){const c=PA.gh.c;pack.setLen(PZ.LEN);PA.n.copy(PF_N);PA.tx.set(1,0,0);PA.ty.crossVectors(PA.n,PA.tx);PA.c.copy(c);paDrape(c);
  _pm.makeBasis(PA.tx,PA.ty,PA.n);pack.g.quaternion.setFromRotationMatrix(_pm);pack.g.position.copy(c);pack.g.scale.setScalar(1);pack.g.visible=false;PA.gh.dr=performance.now();S.dirty=true;}
/* サンタ：ひげ（santa.js の topY）と帽子のふちの下へは動かさない（2026-12-22）。いつもの所よりひげに深く入る分だけ、枠を上へもどす（横へ動かして、ひげが高い所にかかるときも）。
   帽子のふちは、角栓を置かない所と同じ 16.5mm 下まで。ほかのお客さまでは何もしない */
function kwSnt(D,dx,dy){if(!SNT||!PZ.edge)return dy;const E=PZ.edge,N=24;let lo=-1,lo0=-1,hi=1;for(let i=0;i<=N;i++){const X=-E.xm+2*E.xm*i/N,ax=Math.abs(X),b=D.y+E.bot(ax);lo=Math.max(lo,SNT.topY(Math.abs(X+dx))-b);lo0=Math.max(lo0,SNT.topY(ax)-b);
    if(TBQ)hi=Math.min(hi,tbY(Math.atan2(X+dx-TBQ.C[0],.09-TBQ.C[2]))-.0165-(D.y+(E.top0||E.top)(ax)));}
  return Math.max(Math.min(dy,Math.max(0,hi)),lo-Math.max(0,lo0));}
function kwGhostMove(st,x,y){const f=paF(x,y);if(!f||!st.f0||!PA.gh)return;const D=paDefault().c;let dx=st.base.x+f.X-st.f0.X-D.x,dy=st.base.y+f.Y-st.f0.Y-D.y;const m=Math.hypot(dx,dy);if(m>KW.MOVE){dx*=KW.MOVE/m;dy*=KW.MOVE/m;}dy=kwSnt(D,dx,dy);
  PA.gh.c.set(D.x+dx,D.y+dy,paFz());if(Math.hypot(x-st.x0,y-st.y0)>6)PA.gh.moved=1;
  if(performance.now()-PA.gh.dr>110)kwGhostDrape();else{pack.g.position.copy(PA.gh.c);PA.c.copy(PA.gh.c);S.dirty=true;}}   /* 肌にそわせなおすのは 0.11秒に1回（そのあいだは枠をずらすだけ） */
function kwPut(){if(!PA.gh||PA.ph!=='idle'||!PZ.kw)return;const c=PA.gh.c.clone(),mv=PA.gh.moved;PA.gh=null;PA.st=null;paApply({c,n:PF_N.clone(),tx:new THREE.Vector3(1,0,0),len:PZ.LEN,lay:1});KWG.prT=-9;KWG.spT=-9;track('pack_put',{size:pzName(),moved:mv?1:0,tree:KWTREE?1:undefined});}
function kwWet(){return !!(PZ.kw&&pack&&pack.g.visible&&G.ph==='play'&&(PA.ph==='in'||(PA.ph==='on'&&!PA.done)));}
function kwDry(){return !!(PZ.kw&&pack&&pack.g.visible&&G.ph==='play'&&PA.ph==='on'&&PA.done&&PA.t<PZ.DRY);}
/* 完了：ここから乾かす。もう押さえても密着は変わらない */
function kwDone(){if(!kwWet())return;kwAir();PA.done=1;PA.st=null;KWG.bar='?';track('pack_done',{size:pzName(),att:Math.round((1-KWG.fr)*100),sec:Math.round(S.t-(PA.wT||S.t)),pr:PA.prN||0});S.dirty=true;}
function kwRedo(){if(!kwWet())return;const c=PA.c.clone();paKill();kwGhostSet(c);PA.gh.moved=1;track('pack_relay',{how:'ghost',size:pzName()});}
/* 浮いている毛穴の割合と、いちばん集まっている所（パックの中の座標）。6mm のます目で数える */
function kwAir(){let n=0,a=0;const B=new Map();for(const u of PA.under){if(u.done||!u.p.plug)continue;n++;if(pack.contact(u.X,u.Y)>=KW.ON)continue;a++;const k=Math.floor(u.X/.006)*1000+Math.floor(u.Y/.006);let b=B.get(k);if(!b){b={n:0,x:0,y:0};B.set(k,b);}b.n++;b.x+=u.X;b.y+=u.Y;}
  let best=null;for(const b of B.values())if(!best||b.n>best.n)best=b;KWG.fr=n?a/n:0;KWG.sp=best?{X:best.x/best.n,Y:best.y/best.n}:null;}
/* 顔の画面の左上（body から見て）。広告の場所のぶん body がせばまっていても、body の中の印がずれない。広告がなければ 0,0 */
function cvO(){const r=canvas.getBoundingClientRect(),b=document.body.getBoundingClientRect();return {left:r.left-b.left,top:r.top-b.top};}
function kwPx(X,Y){const v=paAt(X,Y,_px,null).project(cam),r=cvO();return [r.left+(v.x+1)/2*canvas.clientWidth,r.top+(1-v.y)/2*canvas.clientHeight];}
/* ツリーのとき：極みをえらんだら1回だけ、ツリーぜんたい（星からすそまで）が画面に入る所まで引く（はじめの寄り方だと、星と枝の先が画面の外で、ツリーに見えないため）。もう引いてあれば何もしない。そのあとは、遊ぶ人が寄っても引きもどさない */
function kwFit(){if(!KWTREE||KWG.fit)return;KWG.fit=1;if(HV.mode==='ride'||V.flip)return;const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL),pn=$('#panel'),b=pn&&pn.offsetHeight?Math.min(h,pn.getBoundingClientRect().top):h;
  /* k＝1m が画面で何pxか：横は両はしに17px、たては上の札（86px）と下の一言・ボタン（170px）をよけて入る大きさ。place() の式から、その span と見るまんなかを出す */
  const k=Math.min((w-34)/PZ.LEN,Math.max(150,b-256)/PZ.H),sp=Math.min(w/.8,hv)/k,y=PZ.yc-(hv/2-(86+PZ.H*k/2))/k;place();const E=PZ.edge,p=kwPx(0,E.top(0)*.98),q=[-1,1].map(i=>kwPx(i*E.xm*.94,pack.midY(E.xm*.94))[0]);if(p[1]>70&&q[0]>-4&&q[1]<w+4)return;   /* もうぜんたいが見えていれば、そのまま */
  setView('front');camTo.span=sp;camTo.tgt.y=y;}
function kwSync(){if(!PA.mode)KWG.fit=0;if(!kwGhostOn())PA.gh=null;else if(!PA.gh){kwGhostSet(paDefault().c);kwFit();}
  const gh=$('#kwGhost'),fg=$('#kwFing'),bar=$('#kwBar');if(!gh||!bar)return;
  const B=document.body,hide=(B.classList.contains('fine')&&!B.classList.contains('fold'))||!$('#toolMenu').hidden;
  let mode='';if(PA.gh)mode='aim';else if(kwWet()){if(S.t-KWG.spT>.3){KWG.spT=S.t;kwAir();}mode=KWG.fr>.03?'air':'ok';}else if(kwDry())mode='dry';
  if(hide&&mode)mode='';
  /* 点線の枠 */
  if(mode==='aim'){place();pack.g.updateMatrixWorld();const E=PZ.edge,N=36,pts=[];if(E.poly)for(let i=0;i<E.poly.length;i+=2)pts.push(kwPx(E.poly[i][0],E.poly[i][1]));else for(let k=0;k<=N;k++){const X=-E.xm+2*E.xm*k/N;pts.push(kwPx(X,E.top(Math.abs(X))));}if(!E.poly)for(let k=N;k>=0;k--){const X=-E.xm+2*E.xm*k/N;pts.push(kwPx(X,E.bot(Math.abs(X))));}
    const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';for(const p of gh.querySelectorAll('path'))p.setAttribute('d',d);gh.classList.add('on');}
  else gh.classList.remove('on');
  /* 指の印：枠を動かす（まだ動かしていないとき）／浮いている所をこする（押さえていないとき） */
  let fm='',fp=null;if(mode==='aim'&&!PA.gh.moved){fm='drag';fp=kwPx(0,pack.midY(0));}
  else if(mode==='air'&&KWG.sp&&!(PA.st&&PA.st.press)&&S.t-KWG.prT>1.1){fm='rub';fp=kwPx(KWG.sp.X,KWG.sp.Y);}
  if(fm){fg.style.transform=`translate(${fp[0].toFixed(1)}px,${fp[1].toFixed(1)}px)`;if(fg.dataset.m!==fm){fg.dataset.m=fm;fg.className=fm;}fg.classList.add('on');}else fg.classList.remove('on');
  /* 下の一言とボタン */
  if(mode!==KWG.bar){KWG.bar=mode;bar.classList.toggle('on',!!mode);if(mode){$('#kwTxt').textContent=mode==='aim'?'枠をなぞって動かし、位置を決める':mode==='air'?'白い所を指でなぞって、密着させる':mode==='ok'?'ぴったり密着。気が済んだら「完了」':'乾いたら、はしからはがす';$('#kwPut').hidden=mode!=='aim';$('#kwDone').hidden=!(mode==='air'||mode==='ok');}$('#kwRe').hidden=!(mode==='air'||mode==='ok');}   /* 置きなおすは右上（こする所から遠い所。パックがないときの大きさの札と同じ場所） */
  if(mode){const pn=$('#panel'),r=pn&&pn.offsetHeight?pn.getBoundingClientRect():null,top=r&&r.top<innerHeight-2?r.top:innerHeight;const fo=$('#fold'),fr=fo&&fo.offsetWidth?fo.getBoundingClientRect():null,ov=fr&&innerWidth/2+bar.offsetWidth/2>fr.left-4;bar.style.bottom=Math.round(innerHeight-top+(ov?fr.height+8:12))+'px';}}   /* せまい画面では、帯をたたむつまみの上まで上げる */   /* 帯の上に（PANEL は、帯がまだ出ていないときに 0 のことがあるので、帯の場所をじかに見る） */
/* ===== ワックス（2026-12-16、枝 hanakakusen-wax。ご意見箱「毛をワックスでごそっと抜きたい」「テープで一気に」「蜜蠟除毛」「wax lông」から、約50人） =====
   作者の決めたこと：ワックスで、ひげ・眉のむだ毛・うすいひげ（先輩）を一気に抜ける。見せ場は、はがしたワックスの裏に毛が根元（白い毛根・さや）ごとびっしり付いている所。
   - 道具の札に「ワックス」（毛の ひげ か 眉のむだ毛 が あり のときだけ出る。毛穴パックの大きさの並びに入れると、鼻用のパックと形・置き方がちがって迷うため、別の札にした）
   - 塗る：肌を指でなぞると、なぞった線にそって温かいワックスの帯ができる（はなすと塗る。タップは短い帯）。かたまる前は、帯の上をなぞる＝ずらす、帯の外からなぞる＝塗りなおす
   - 待つ：約3秒でかたまる（すきとおった飴色のつや → つやが引いて少しにごる。文字なし）。かたまると、毛先の向いているほうのはしが少しめくれる（毛の向きと逆にはがせるように）
   - はがす：はしをつまんで引く。帯の下の毛は根元ごと抜ける（太いひげは、ゆっくり引くと、たまに途中で切れる。ピンセットの「ちぎれる なし」のときは切れない）。帯の下の角栓も、パックのふつうくらいはつく
   - 見る：裏返して、毛がびっしり付いた面を見せる（パックの見せ場と同じ：回す・寄る・タップでしまう）
   - 抜けた所は、ピンセットと同じ小さな赤い点（hanage.js）。鼻毛は穴の中なので、ワックスでは取れない
   毛が ぜんぶ なしのときは、1行も回らない（wax.js も読まない） */
/* 2026-12-17、作者の感想（「眉毛サロンと同じでいい。塗って、白いのを貼って剥がす。今のは貼りづらい」）から、眉毛サロンの形に作り直した：
   右上の「塗る｜貼る」。塗る＝へらで、なぞった所の肌にワックスを塗る（顔の絵 WP）。貼る＝端から端へなぞると、白い不織布のストリップを貼る（ワックスがなくても貼れる）。
   ストリップは、かたまるのを待たずに、どこを押してもすぐ近いほうの端からはがせる。ストリップの外をなぞると、そこへ貼りなおす（ワックスは残る）。
   ストリップの下で、ワックスを塗った所の毛・角栓だけがつく（眉毛サロンと同じ）。はがすと、ストリップの下のワックスは取れる */
let WX_FIT=0;const WX_SET=1.5,WX_H=.016,WX_LMIN=.022,WX_LMAX=.07,WX_TAP=.03,WX_GAP=.0007;
const WX={mode:false,ph:'idle',k:0,ak:1,t:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tx:new THREE.Vector3(1,0,0),ty:new THREE.Vector3(0,1,0),q0:new THREE.Quaternion(),q1:new THREE.Quaternion(),p0:new THREE.Vector3(),ps:new THREE.Vector3(),sc:1,sc1:1,
  f:0,sg:-1,s:0,al:.9,R:.0024,st:null,vs:0,lastS:0,tab:0,tabE:1,hs:[],under:[],spikes:[],got:{out:0,brk:0,pk:0},cnt:0,t0:0,lay:null,a0:new THREE.Vector3(),ad:new THREE.Vector3(),vert:false,sndT:0,vibT:0,keep:false,dT:-1,seed:1,len:.03};
let wax=null,WAX_P=null;
const _wa=new THREE.Vector3(),_wb=new THREE.Vector3(),_wn=new THREE.Vector3(),_wp=new THREE.Vector3(),_wx=new THREE.Vector3(),_wy=new THREE.Vector3(),_wm=new THREE.Matrix4(),_wq=new THREE.Quaternion();
/* ===== ワックスを塗る（2026-12-17。眉毛サロンの paint・dab を写した） =====
   塗ったワックスは、顔の絵（正面から見た x・y で読む。1mm に 3.2点）に白で描き、肌の網の三角形を写した板（WET と同じ作り）で飴色に見せる。
   下を向いた面（鼻の下）にはのせない：上くちびるに塗ると、同じ x・y の鼻の下にも写るため。塗れる幅は約7.5mm（WP.r、眉毛サロンと同じ） */
const WP={X0:-.085,Y0:-.145,WW:.17,HH:.235,PX:3200,cv:null,g:null,tex:null,mesh:null,gloss:null,im:null,imV:-1,ver:0,last:null,len:0,r:.0034,used:false,on:false,dirty:false,spat:null,p:new THREE.Vector3(),n:new THREE.Vector3(),pv:new THREE.Vector3(),sp:0,st:0,n1:0};
/* 「塗る」「貼る」は覚えない（2026-12-18、作者の「塗るかと思ってなぞったら、貼るになっていた」から）。前はスマホに kakusen_wax_sub で覚えていて、前に「貼る」で終わった人は、次もいきなり「貼る」から始まっていた。
   ワックスを持ったとき（setTool）・つめなおしたとき（hairReset）は、いつも「塗る」から（wxSubTop） */
let WX_SUB='paint';
/* ワックスの太さ（2026-12-17、作者の希望：眉毛サロンと同じく太さをえらべる）。w＝塗れる幅（mm）、1.5〜13.5、はじめは 7.5（前と同じ）。
   重ねる間隔も太さに合わせるので（wpTo の WP.r×.3235）、細くしても同じ濃さで塗れて、同じように抜ける */
const WXW={min:1.5,max:13.5,def:7.5};let WX_W=clamp(+store.get('kakusen_wax_w',WXW.def)||WXW.def,WXW.min,WXW.max);
/* ストリップの太さ（2026-12-17、作者の「細いかも、太くしたい」から）。「貼る」のときの「太さ」で、10〜34mm、はじめは 16mm（前と同じ） */
const STW={min:10,max:34,def:16};let ST_W=clamp(+store.get('kakusen_strip_w',STW.def)||STW.def,STW.min,STW.max);
const wxWStrip=()=>WX_SUB==='strip';
function wxWApply(){WP.r=WX_W/1000/2.2;if(WP.spat){const k=clamp(WP.r/.0034,.35,1.6);WP.spat.scale.set(k,1,k);WP.spat.children[1].scale.y=k;}
  const st=wxWStrip(),val=st?ST_W:WX_W,R=st?STW:WXW;
  const v=document.getElementById('wxWV'),b=document.querySelector('#wxWBtn small'),r=document.getElementById('wxWR'),d=document.getElementById('wxWDot'),hd=document.getElementById('wxWT'),p=document.getElementById('wxWP'),t=(st?String(Math.round(val*10)/10):(Math.round(val*10)/10).toFixed(1))+'mm';
  if(v)v.textContent=t;if(b)b.textContent=t;if(hd){const ht=st?'ストリップの太さ':'ワックスの太さ';if(hd.dataset.k!==ht){hd.dataset.k=ht;hd.textContent=ht;}}if(p)p.dataset.k=st?'strip':'paint';
  if(r){r.min=R.min;r.max=R.max;r.step=st?.5:.1;if(+r.value!==val)r.value=val;}
  if(d){if(st){d.style.width='64px';d.style.height=Math.round(val*1.05)+'px';}else{const px=Math.round(6+WX_W*2.2);d.style.width=d.style.height=px+'px';}}}
/* 肌にのっているストリップ（はがしはじめる前）は、その場で太さを変える（もう一度、同じ所に貼りなおす） */
function wxReWidth(){if(!wax)return;const h=ST_W/1000;if(Math.abs(wax.H-h)<1e-6)return;const re=wax.g.visible&&(WX.ph==='in'||WX.ph==='on')&&!WX.st&&WX.len>0;
  if(re){for(const u of WX.under)if(u.hid){u.hid.vis=1;u.hid=null;}wxRelease();}
  wax.setHt(h);if(re){const L={c:WX.c.clone(),n:WX.n.clone(),tx:WX.tx.clone(),len:WX.len};wxApply(L);}S.dirty=true;}
function wxWSet(mm,fin){if(wxWStrip()){ST_W=clamp(+mm,STW.min,STW.max);wxWApply();wxReWidth();if(fin){store.set('kakusen_strip_w',ST_W);track('strip_width',{w:Math.round(ST_W*10),who:WHO});}return;}
  WX_W=clamp(+mm,WXW.min,WXW.max);wxWApply();if(fin){store.set('kakusen_wax_w',WX_W);track('wax_width',{w:Math.round(WX_W*10),who:WHO});}}
function wxWOpen(on){document.body.classList.toggle('wxwopen',!!on);const b=document.getElementById('wxWBtn');if(b)b.setAttribute('aria-expanded',on?'true':'false');if(on)wxWApply();}
const wpPx=(x,y)=>[(x-WP.X0)*WP.PX,(WP.Y0+WP.HH-y)*WP.PX];
function wpInit(){if(WP.mesh)return;const CW=Math.round(WP.WW*WP.PX),CH=Math.round(WP.HH*WP.PX);WP.cv=document.createElement('canvas');WP.cv.width=CW;WP.cv.height=CH;WP.g=WP.cv.getContext('2d',{willReadFrequently:true});WP.g.fillStyle='#000';WP.g.fillRect(0,0,CW,CH);
  WP.tex=new THREE.CanvasTexture(WP.cv);WP.tex.generateMipmaps=false;WP.tex.minFilter=THREE.LinearFilter;
  /* 2026-12-17：見た目は眉毛サロンと同じ「肌の色に飴色を掛ける」（すきとおって、下の肌・毛が見える）＋つや。
     前は飴色を上からのせていて、濃く見えた。下を向いた面・髪・耳・首の三角形を切りすてていたので、ふちがギザギザだった → 点ごとの重み（aQ）でなめらかに消す */
  const I=T.index,B=P.base,R=P.A.aReg,N=P.A.normal,NV=B.length/3,Q=new Float32Array(NV),l=[];
  const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  for(let i=0;i<NV;i++){let q=1;if(R)q*=1-sm(.005,.3,Math.max(R[i*4],R[i*4+1],R[i*4+2]));if(N){const ny=N[i*3+1],nz=N[i*3+2];q*=1-sm(.35,.75,-ny)*(1-sm(.4,.75,nz));q*=sm(-.15,.15,nz);}Q[i]=q;}
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(Q[a]<.01&&Q[b]<.01&&Q[c]<.01)continue;const cx=(B[a*3]+B[b*3]+B[c*3])/3,cy=(B[a*3+1]+B[b*3+1]+B[c*3+1])/3;
    if(cx<WP.X0||cx>WP.X0+WP.WW||cy<WP.Y0||cy>WP.Y0+WP.HH)continue;l.push(a,b,c);}
  const g=new THREE.BufferGeometry();for(const k of ['position','normal','aSoft'])g.setAttribute(k,geo.attributes[k]);g.setAttribute('aQ',new THREE.BufferAttribute(Q,1));g.setIndex(l);
  const VS=`${PRESS_PARS}attribute float aSoft,aQ;uniform vec4 uB;varying vec3 vW,vN;varying vec2 vUv;varying float vQ;
      void main(){vec3 n=normalize(normal);${pressGL('position','n','aSoft')}vUv=vec2((position.x-uB.x)*uB.z,(position.y-uB.y)*uB.w);vQ=aQ;vec4 w=modelMatrix*vec4(position+prOff+n*.00012,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
  const U={uPrC:PU.uPrC,uPrD:PU.uPrD,uPrK:PU.uPrK,uL:LDIR,tW:{value:WP.tex},uB:{value:new THREE.Vector4(WP.X0,WP.Y0,1/WP.WW,1/WP.HH)}},PO={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8};
  /* 1：掛ける。眉毛サロンの skin.js の SALON（肌×(.95,.66,.3)、厚い所ほど×.62）を画面に出したときの色の比（画面の色で 約(.96,.81,.59)）に合わせて、画面の色に直接掛ける。厚い所でも暗くしすぎない */
  const m=new THREE.ShaderMaterial(Object.assign({uniforms:U,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,vertexShader:VS,
    fragmentShader:`precision highp float;uniform sampler2D tW;varying vec2 vUv;varying float vQ;
      void main(){float w=texture2D(tW,vUv).r,g=smoothstep(.22,.42,w)*vQ;if(g<.005)discard;
        vec3 f=mix(vec3(1.),vec3(.97,.83,.6)*mix(1.,.9,smoothstep(.3,1.,w)),g);gl_FragColor=vec4(f,1.);}`},PO));
  /* 2：つや（ぬれた光。足すだけ） */
  const m2=new THREE.ShaderMaterial(Object.assign({uniforms:U,blending:THREE.AdditiveBlending,vertexShader:VS,
    fragmentShader:`precision highp float;uniform vec3 uL;uniform sampler2D tW;varying vec3 vW,vN;varying vec2 vUv;varying float vQ;
      void main(){float w=texture2D(tW,vUv).r,g=smoothstep(.22,.42,w)*vQ;if(g<.005)discard;
        vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uL),H=normalize(L+V);float nh=max(dot(N,H),0.),nv=max(dot(N,V),0.);
        float sp=pow(nh,160.)*.55+pow(nh,34.)*.06,fr=pow(1.-nv,3.)*.07;
        gl_FragColor=vec4(vec3(1.,.96,.88)*(sp+fr)*g,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`},PO));
  WP.mesh=new THREE.Mesh(g,m);WP.mesh.frustumCulled=false;WP.mesh.renderOrder=1.65;WP.mesh.visible=false;scene.add(WP.mesh);
  WP.gloss=new THREE.Mesh(g,m2);WP.gloss.frustumCulled=false;WP.gloss.renderOrder=1.66;WP.gloss.visible=false;scene.add(WP.gloss);
  /* へら（木の柄と、先のワックスの玉。眉毛サロンの spat と同じ形） */
  const sp=new THREE.Group(),sg=new THREE.BoxGeometry(.0058,.1,.0013,2,8,1);sg.translate(0,.053,0);sp.add(new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:'#d9bf94',roughness:.75})));
  const bg=new THREE.SphereGeometry(.0034,14,10);bg.scale(1,1.7,.4);bg.translate(0,.0026,.0004);sp.add(new THREE.Mesh(bg,new THREE.MeshStandardMaterial({color:'#b8721c',roughness:.08,envMapIntensity:1.6})));
  for(const c of sp.children)c.renderOrder=3.4;sp.visible=false;scene.add(sp);WP.spat=sp;wxWApply();}
function wpDab(x,y){const g=WP.g,[cx,cy]=wpPx(x,y),r=WP.r*WP.PX,gr=g.createRadialGradient(cx,cy,0,cx,cy,r*1.25);gr.addColorStop(0,'rgba(255,255,255,.42)');gr.addColorStop(.55,'rgba(255,255,255,.3)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.globalCompositeOperation='lighter';g.fillStyle=gr;g.fillRect(cx-r*1.3,cy-r*1.3,r*2.6,r*2.6);g.globalCompositeOperation='source-over';WP.ver++;WP.dirty=true;WP.used=true;}
function wpTo(x,y){if(!WP.last){wpDab(x,y);WP.last=[x,y];return;}const d=Math.hypot(x-WP.last[0],y-WP.last[1]),n=Math.floor(d/(WP.r*.3235));if(!n)return;for(let i=1;i<=n;i++)wpDab(lerp(WP.last[0],x,i/n),lerp(WP.last[1],y,i/n));WP.len+=d;WP.st+=d;WP.last=[x,y];}
/* その場所のワックスの濃さ（0〜1）。顔の絵を読むのは、塗ったあと最初に聞かれたときだけ */
function waxV(x,y){if(!WP.g||!WP.used)return 0;if(WP.imV!==WP.ver){WP.im=WP.g.getImageData(0,0,WP.cv.width,WP.cv.height).data;WP.imV=WP.ver;}const [cx,cy]=wpPx(x,y),px=Math.round(cx),py=Math.round(cy),W=WP.cv.width;return px<0||py<0||px>=W||py>=WP.cv.height?0:WP.im[(py*W+px)*4]/255;}
/* はがしたストリップの下のワックスを消す（4すみ＋少しのゆとり） */
function wpErase(){if(!WP.g)return;const c=WX.c,h=(wax?wax.H:WX_H)/2+.0008,l=WX.len/2+.0008,g=WP.g;g.save();g.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{const x=c.x+WX.tx.x*a*l+WX.ty.x*b*h,y=c.y+WX.tx.y*a*l+WX.ty.y*b*h,[px,py]=wpPx(x,y);i?g.lineTo(px,py):g.moveTo(px,py);});g.closePath();g.fillStyle='#000';g.fill();g.restore();WP.ver++;WP.dirty=true;}
function wpClear(){if(!WP.g)return;WP.g.globalCompositeOperation='source-over';WP.g.fillStyle='#000';WP.g.fillRect(0,0,WP.cv.width,WP.cv.height);WP.ver++;WP.dirty=true;WP.used=false;WP.len=0;WP.on=false;WP.last=null;}
function wpHit(a){WP.p.copy(a.p);WP.n.copy(a.n);wpTo(a.p.x,a.p.y);S.dirty=true;}
function wpBegin(id,x,y,pt){wpInit();WX.st={id,paint:1,pt};WP.last=null;WP.on=true;WP.st=0;const a=aimAt(x,y,pt);if(a){WP.pv.copy(a.p);wpHit(a);}}
function wpEnd(){WP.on=false;WP.last=null;sndWipe(0);if(WP.st>.003){WP.n1++;if(WP.n1===1||WP.n1%10===0)track('wax_paint',{n:WP.n1,len:Math.round(WP.len*1000),who:WHO});}S.dirty=true;}
/* 毎コマ：絵を送る・へらの向き・塗る音 */
const _xpx=new THREE.Vector3(),_xpy=new THREE.Vector3(),_xpz=new THREE.Vector3(),_xpm=new THREE.Matrix4();
function wpStep(dt){let ch=false;if(WP.dirty){WP.dirty=false;WP.tex.needsUpdate=true;WP.mesh.visible=WP.gloss.visible=WP.used;ch=true;}
  const show=WP.on&&WX.mode&&WX_SUB==='paint';if(WP.spat.visible!==show){WP.spat.visible=show;ch=true;}
  if(show){place();_xpx.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);_xpz.setFromMatrixColumn(cam.matrixWorld,2);
    _xpy.copy(_xpx).multiplyScalar(.26).addScaledVector(vUp,-.8).addScaledVector(_xpz,.54).addScaledVector(WP.n,.35).normalize();_xpx.addScaledVector(_xpy,-_xpx.dot(_xpy)).normalize();_xpz.crossVectors(_xpx,_xpy);
    WP.spat.quaternion.setFromRotationMatrix(_xpm.makeBasis(_xpx,_xpy,_xpz));WP.spat.position.copy(WP.p).addScaledVector(WP.n,.0005);
    const d=WP.p.distanceTo(WP.pv);WP.pv.copy(WP.p);WP.sp+=(d/Math.max(dt,1e-3)-WP.sp)*(1-Math.exp(-dt*12));sndWipe(clamp(WP.sp*220,0,9));ch=true;}
  return ch;}
/* 右上の「塗る｜貼る」（眉毛サロンの #modes と同じ。塗ったら「貼る」、まだ塗っていなければ「塗る」が琥珀色に光る） */
let WXSEL=null;
function wxModeSync(){const on=!!(WX.mode&&G.ph==='play'&&!/^(fly|show|away)$/.test(WX.ph));if(on!==WXSEL){WXSEL=on;document.body.classList.toggle('wxsel',on);}
  if(!on){if(document.body.classList.contains('wxwopen'))wxWOpen(0);return;}const nz=WX_SUB==='paint'?(WP.len>.012?'strip':''):(!WP.used?'paint':'');const k=WX_SUB+'|'+nz;if(k===wxModeSync.k)return;wxModeSync.k=k;
  document.getElementById('wxMode').dataset.sub=WX_SUB;for(const b of document.querySelectorAll('#wxMode button[data-w]')){const s=b.dataset.w===WX_SUB;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s?'true':'false');b.classList.toggle('nudge',b.dataset.w===nz);}}
function wxSub(k){k=k==='strip'?'strip':'paint';if(k===WX_SUB)return;wxWOpen(0);if(WX.st&&WX.st.paint)wpEnd();WX_SUB=k;wxModeSync.k=null;wxModeSync();wxWApply();track('wax_sub',{to:k,len:Math.round(WP.len*1000),who:WHO});S.dirty=true;}
function wxSubTop(){if(WX_SUB==='paint')return;WX_SUB='paint';wxWOpen(0);wxModeSync.k=null;wxModeSync();wxWApply();S.dirty=true;}
for(const b of document.querySelectorAll('#wxMode button[data-w]'))b.addEventListener('click',e=>{e.stopPropagation();wxSub(b.dataset.w);});
{const b=document.getElementById('wxWBtn'),r=document.getElementById('wxWR');
  if(b)b.addEventListener('click',e=>{e.stopPropagation();const on=!document.body.classList.contains('wxwopen');wxWOpen(on);if(on)track('wax_width_open',{who:WHO});});
  if(r){r.addEventListener('input',()=>wxWSet(r.value,0));r.addEventListener('change',()=>wxWSet(r.value,1));}
  for(const x of document.querySelectorAll('#wxWP [data-d]'))x.addEventListener('click',e=>{e.stopPropagation();const st=wxWStrip();wxWSet(Math.round(((st?ST_W:WX_W)+(+x.dataset.d)*(st?2:1))*2)/2,1);});
  document.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('wxwopen'))return;const t=e.target;if(t.closest&&(t.closest('#wxWP')||t.closest('#wxWBtn')))return;wxWOpen(0);},true);
  wxWApply();}
const wxOn=()=>WX.ph==='in'||WX.ph==='on'||WX.ph==='peel'||WX.ph==='fly';   /* ワックスが肌についている（持ちかえられない）あいだ */
const waxOK=()=>!!(HAIR_OK&&(beardOn()||strayOn()));   /* ワックスの札を出すか（ワックスで取れる毛があるときだけ） */
function waxUI(){const on=waxOK();document.documentElement.classList.toggle('waxok',on);if(!on&&(WX.mode||WX.ph!=='idle')){wxKill();WX.mode=false;if(toolNow()==='push')toolUI();}}
function waxLoad(){if(WAX_P)return WAX_P;WAX_P=import('./wax.js?v=6').then(m=>{wax=m.createWax(THREE,{U:HE?HE.U:(HKIT?HKIT.U:null),set:WX_SET,H:WX_H});wax.setHt(ST_W/1000);scene.add(wax.g);S.dirty=true;}).catch(e=>{console.warn('ワックス',e);WAX_P=null;});return WAX_P;}
function wxAt(X,Y,outP,outN){wax.sample(X,Y,outP,outN);wax.g.updateMatrixWorld();outP.applyMatrix4(wax.g.matrixWorld);if(outN)outN.transformDirection(wax.g.matrixWorld);return outP;}
/* 貼る形：A（押した所の肌）から B（指の所の肌）へ。A がはし（2026-12-17 夜、作者：鼻パックと同じように2点で）。
   鼻パックと同じく、見ている向きの面の上で決めて、肌へは見ている向きに下ろす（n＝カメラのほう）。こうすると、はしはいつも押した所・指の所の真上にくる。
   前は肌の向きの面で決めていて、丸いあごの上で長くのばすほど、はし（押した所）が画面の上でずれた。
   短すぎ・長すぎのときは、A から B の向きへ最小・最大の長さ */
function wxShape(A,B){place();const n=_wn.setFromMatrixColumn(cam.matrixWorld,2).normalize();_wa.subVectors(B.p,A.p);_wa.addScaledVector(n,-_wa.dot(n));const d=_wa.length();
  if(d<1e-5){_wa.setFromMatrixColumn(cam.matrixWorld,0).addScaledVector(n,-_wa.dot(n)).normalize();return {c:A.p.clone(),n:n.clone(),tx:_wa.clone(),len:WX_TAP,raw:0};}
  _wa.divideScalar(d);const len=clamp(d,WX_LMIN,WX_LMAX),c=A.p.clone().addScaledVector(_wa,len/2);
  return {c,n:n.clone(),tx:_wa.clone(),len,raw:d};}
/* 形にそわせる（肌の高さ）。プレビュー（lay）でも、塗ったあとでも同じ形 */
function wxDrape(L){WX.n.copy(L.n);WX.tx.copy(L.tx).addScaledVector(L.n,-L.tx.dot(L.n)).normalize();WX.ty.crossVectors(WX.n,WX.tx);WX.c.copy(L.c);WX.len=L.len;wax.setLen(L.len);
  /* 2026-12-17：あごのように丸い所では、押した所と指の所をむすんだ線のまんなか（c）が肌の内側に入り、ストリップが肌に沈んで切れて見えた。
     まず広い高さで、まんなかの肌の高さをさがし、c を肌の上にのせてから、そわせる */
  TB.hi=.04;TB.lo=-.05;tisPrep(WX.c,WX.tx,WX.ty,WX.n,L.len/2+.014);{let h0=null;for(const X of [0,-.002,.002])for(const Y of [0,-.002,.002]){const h=tisH(X,Y);if(h!==null&&(h0===null||h>h0))h0=h;}if(h0!==null&&Math.abs(h0)>.0002)WX.c.addScaledVector(WX.n,h0);}
  WX.fy=0;const fl=WX_FIT?wxFit(L.len):(wax.setHt(ST_W/1000),WX.fit=0,L.len);
  TB.hi=.008;TB.lo=-.07;tisPrep(WX.c,WX.tx,WX.ty,WX.n,Math.hypot(fl/2,wax.H/2)+.012);wax.drape(tisH,WX_GAP);
  _wm.makeBasis(WX.tx,WX.ty,WX.n);WX.q0.setFromRotationMatrix(_wm);wax.g.position.copy(WX.c);wax.g.quaternion.copy(WX.q0);wax.g.scale.setScalar(1);WX.sc=1;}
/* 太いストリップが肌からはみ出す所（鼻の穴・あごの下へ急に落ちる所・肌のない所・肌から 4mm より浮く所）では、はばだけを縮める（2026-12-17 夜）。
   長さ（はしの丸の場所）は動かさない（作者：鼻パックと同じように、2点で決めた所に貼れるように）。はばを縮めたときは、肌にのる側へ少し寄せる（上下に同じだけ縮めると、口や鼻の近くで細くなりすぎた） */
function wxFit(len){const Hf=ST_W/1000;wax.setHt(Hf);TB.hi=.008;TB.lo=-.07;tisPrep(WX.c,WX.tx,WX.ty,WX.n,Math.hypot(len/2,Hf/2)+.014);
  wax.drape(tisH,WX_GAP);wax.attach(0);
  const NY=Math.max(4,Math.round(Hf/.001)),NX=Math.max(6,Math.round(len/.0015)),ok=[],hh=[],v=_wb,dy=Hf*.98/NY;
  for(let k=0;k<=NY;k++){const Y=(-Hf/2+Hf*k/NY)*.98,r=[],q=[];for(let j=0;j<=NX;j++){const X=(-len/2+len*j/NX)*.98,h=tisH(X,Y);let o=h!==null;if(o){wax.sample(X,Y,v);o=v.z-h<.004;if(o){TB.hi=.04;const ht=tisH(X,Y);TB.hi=.008;if(ht!==null&&ht>v.z+.0012)o=false;}}r.push(o);q.push(h);}ok.push(r);hh.push(q);}
  const ck=Math.round(NY/2);   /* がけ：まんなかの行から外へ、となりとの高さの差が間かくの 2.5 倍をこえたら、そこから先はだめ */
  for(let j=0;j<=NX;j++)for(const sg of [1,-1]){let cut=false;for(let k=ck+sg;k>=0&&k<=NY;k+=sg){const a=hh[k][j],b=hh[k-sg][j];if(a===null||(b!==null&&Math.abs(a-b)>2.5*dy))cut=true;if(cut)ok[k][j]=false;}}
  const fr=ok.map(r=>r.filter(Boolean).length/r.length);let b=null;   /* 肌にのる行がつづく いちばん長い所（同じなら まんなかに近いほう）。少し動かしても答えが変わらない */
  for(let a=0;a<=NY;){if(fr[a]<.85){a++;continue;}let z=a;while(z<NY&&fr[z+1]>=.85)z++;const L=z-a,md=Math.abs((a+z)/2-ck);if(!b||L>b[2]||(L===b[2]&&md<b[3]))b=[a,z,L,md];a=z+1;}
  WX.fit=0;WX.fy=0;if(b){const y0=-Hf/2+Hf*b[0]/NY,y1=-Hf/2+Hf*(b[1]+1)/NY,hn=Math.max(.008,Math.min(Hf,y1-y0));if(hn<Hf-.0015){WX.fy=clamp((y0+y1)/2,-(Hf-hn)/2,(Hf-hn)/2);WX.c.addScaledVector(WX.ty,WX.fy);wax.setHt(hn);WX.fit=1;}}
  return len;}
/* 帯の下の毛を、ワックスの中に入れる（もとの毛は隠す）。そのあと、TB をもどす */
function wxCapture(){const L=[],c=WX.c;let sx=0;
  for(const [src,kit,list] of hairSrcs()){if(src==='nose')continue;
    for(const h of list){if(h.st===2||h.pk||h.nb||h.wx||(src==='beard'&&h.kind!=='beard')||(src==='stray'&&h.kind!=='stray'))continue;
      if(Math.abs(h.p0.x-c.x)>WX.len*.6+.006||Math.abs(h.p0.y-c.y)>WX.len*.6+.006||Math.abs(h.p0.z-c.z)>WX.len*.6+.006)continue;
      _wa.subVectors(h.p0,c);const X=_wa.dot(WX.tx),Y=_wa.dot(WX.ty),Z=_wa.dot(WX.n);if(!wax.inside(X,Y,.0002))continue;const hs=tisH(X,Y);if(hs!==null&&Math.abs(Z-hs)>.003)continue;
      if(waxV(h.p0.x,h.p0.y)<.3)continue;   /* ワックスを塗っていない所の毛は、ストリップにつかない（眉毛サロンと同じ） */
      hairPt(h,h.cut,_wb);_wb.sub(h.p0);let dx=_wb.dot(WX.tx),dy=_wb.dot(WX.ty);const dl=Math.hypot(dx,dy)||1;dx/=dl;dy/=dl;const Lh=Math.min(.007,hairArc(h,0,h.cut)),rise=clamp(_wb.dot(WX.n)/Math.max(1e-6,_wb.length()),0,1);
      if(Lh<.0005&&Math.random()<.5)continue;   /* 切れて短くなった毛は、ワックスにつきにくい */
      if(h.sh==null)h.sh=Math.random()<.4?lerp(.0009,.0016,Math.random()):0;
      h.wx=1;kit.setState(h,2);sx+=dx;
      L.push({h,kit,src,X,Y,dx,dy,L:Lh,rise,w:h.w,col:h.col||[.05,.04,.035],sh:h.sh,root:HDR[src]*lerp(.75,1,Math.random()),br:HBR[src],bend:(Math.random()-.5)*.5,k:0,kt:0,brk:0,done:0,hid:0});}}
  TB.hi=.012;TB.lo=-.02;
  WX.hs=L;wax.setHairs(L);
  /* はがすはし：毛先の向いているほう（毛の向きと逆にはがす）。毛がなければ、画面の右 */
  if(Math.abs(sx)>.5)WX.tabE=sx>0?1:-1;else{place();vR.setFromMatrixColumn(cam.matrixWorld,0);WX.tabE=WX.tx.dot(vR)>=0?1:-1;}}
/* 毛をワックスからもどす（塗りなおす・途中でやめる） */
function wxRelease(){for(const e of WX.hs){const h=e.h;if(!h.wx)continue;h.wx=0;if(!h.pk)e.kit.setState(h,0);}WX.hs=[];if(wax)wax.clear();if(HE||HB)hairVis();}
/* 塗る */
function wxApply(L){wxDrape(L);WX.seed=(WX.seed*48271)%2147483647;wax.reshape(WX.seed);
  {const c=WX.c,tx=WX.tx,ty=WX.ty;wax.paintBack((X,Y)=>waxV(c.x+tx.x*X+ty.x*Y,c.y+tx.y*X+ty.y*Y));}   /* ストリップの裏：ワックスの付いた所だけ飴色 */
  WX.ak=L.lay?.25:1;wax.attach(WX.ak);wax.setSet(0);wax.g.visible=true;wxCapture();
  /* 帯の下の毛穴：角栓は隠す（ワックスごしに見えないように）。はがれ目が通ったら出す */
  WX.under.length=0;WX.spikes.length=0;WX.got.out=0;WX.got.brk=0;WX.got.pk=0;const c=WX.c;
  TB.hi=.008;TB.lo=-.07;for(const p of plugs.pores){_wa.set(p.x-c.x,p.y-c.y,p.z-c.z);const X=_wa.dot(WX.tx),Y=_wa.dot(WX.ty);if(!wax.inside(X,Y,.0005))continue;{const hs=tisH(X,Y);if(hs===null||Math.abs(_wa.dot(WX.n)-hs)>.004)continue;}const u={p,X,Y,done:false,hid:null,w:waxV(p.x,p.y)>.3};WX.under.push(u);const q=p.plug;if(q&&!q.held&&!q.tug){q.vis=0;u.hid=q;}}
  plugs.upload();WX.ph='in';WX.k=0;WX.t=0;WX.tab=0;WX.dT=-1;WX.s=0;WX.st=null;wxBody();sndPackOn(.6);S.dirty=true;}
function wxBody(){document.body.classList.toggle('waxon',wxOn());}
/* はがれ目が通った：毛は根元ごと抜ける（太いひげは、ゆっくりだと、たまに途中で切れる）。角栓はパックのふつうくらい */
function wxPassHair(e){e.done=1;const h=e.h;
  const slow=WX.vs<1.1,pb=TW_NB?0:e.src==='stray'?.02:(h.w>.00013?(slow?.22:.08):(slow?.06:.015));
  if(Math.random()<pb){e.brk=1;const nc=clamp(lerp(.15,.4,Math.random()),.1,(h.cut||1)*.7);e.kit.setCut(h,nc);h.wx=0;e.kit.setState(h,0);h.oo=0;WX.got.brk++;return;}
  h.pk=1;h.oo=0;e.kt=1;WX.got.out++;if(HKIT)HKIT.addDot(h.p0,h.n,lerp(.00013,.0002,Math.random()));
  if(S.t-WX.sndT>.028){WX.sndT=S.t;sndPluck(.25+.35*Math.random());}if(navigator.vibrate&&S.t-WX.vibT>.08){WX.vibT=S.t;try{navigator.vibrate(4);}catch(err){}}}
function wxPassPore(u){u.done=true;if(u.hid){u.hid.vis=1;u.hid=null;plugs.upload();}const p=u.p,q=p.plug;if(!u.w||!q||q.held||q.tug)return;
  if(Math.random()>(q.stub?.47:.9))return;
  const ex=q.e;let pf=.5+.12*(G.steamK-.5)+(ex>.3?.22:0);if(p.big)pf*=.35;if(q.stub)pf*=.9;pf=clamp(pf,.05,.92);const full=Math.random()<pf,L=q.L,o0=ex*L,snapD=Math.max(o0+.00025,o0+(L-o0)*lerp(.14,.6,Math.random()));
  _wn.set(p.nx,p.ny,p.nz);const ev=plugs.ptug(p,full?L*1.01:snapD+1e-5,_wn,full,snapD);if(!ev.res)return;const pc=ev.piece;pc.vis=1;
  WX.spikes.push({q:pc,X:u.X,Y:u.Y,jx:(Math.random()-.5)*.45,jy:(Math.random()-.5)*.45});WX.got.pk++;if(S.t-WX.sndT>.03){WX.sndT=S.t;sndPop(clamp((pc.r-.00013)/.00028,0,1)*.5);}S.pop=S.t;}
/* ワックスについた角栓を、のりの面に立てる（パックの paSpikes と同じ） */
function wxSpikes(){if(!WX.spikes.length)return;wax.g.updateMatrixWorld();_wx.set(1,0,0).transformDirection(wax.g.matrixWorld);_wy.set(0,1,0).transformDirection(wax.g.matrixWorld);const sc=WX.sc*SV.z,sz=lerp(.8,1.15,S.look.size),hs=lerp(.6,1.3,S.look.size);
  for(const s of WX.spikes){const q=s.q;wxAt(s.X,s.Y,_wa,_wn);_wn.negate();const Lw=q.L*sz*sc,hd=q.r*hs*.5*sc;_wp.copy(_wn).addScaledVector(_wx,s.jx).addScaledVector(_wy,s.jy).normalize();
    q.at={x:_wa.x+_wp.x*(Lw+hd*.35),y:_wa.y+_wp.y*(Lw+hd*.35),z:_wa.z+_wp.z*(Lw+hd*.35),nx:-_wp.x,ny:-_wp.y,nz:-_wp.z};q.tx=_wx.x;q.ty=_wx.y;q.tz=_wx.z;q.ph=0;q.e=1;q.Ld=q.L*sc;q.rs=sc*(1-.32*ss(1.2,3,sc));q.kd=Math.min(q.kap,90)/sc;}
  plugs.upload();}
/* 見せる場所（パックの paShowPose と同じ。帯は細長いので、たて長の画面では帯をたてにして大きく） */
function wxShowPose(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.05,cam.position.distanceTo(WX.c)*.55);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction;WX.ps.copy(cam.position).addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h;WX.vert=hv>w*1.15;
  _wb.copy(_tv).negate();if(WX.vert){WX.sc1=Math.min(.78*visH/wax.W,.62*visW/wax.H);_wa.copy(vR).negate();_wm.makeBasis(vUp,_wa,_wb);}else{WX.sc1=Math.min(.8*visW/wax.W,.55*visH/wax.H);_wm.makeBasis(vR,vUp,_wb);}
  WX.q1.setFromRotationMatrix(_wm);}
/* 毛のアニメ（抜けて、根元が外へ出る） */
function wxHairAnim(dt){let ch=false;for(const e of WX.hs){if(e.kt&&e.k<1){e.k=Math.min(1,e.k+dt/.14);ch=true;}}return ch;}
function wxStep(dt){if(!wax||WX.ph==='idle')return false;const g=wax.g;
  if(WX.ph==='lay'){wax.hairStep(false);return false;}
  if(WX.ph==='in'){WX.k=Math.min(1,WX.k+dt/(WX.ak<1?.18:.35));const e=ss(0,1,WX.k);wax.attach((1-e)*WX.ak);wax.hairStep(false);if(WX.k>=1){WX.ph='on';WX.t=0;}return true;}
  if(WX.ph==='on'){WX.t+=dt;if(WX.t-WX.dT>.06||WX.t>=WX_SET){WX.dT=WX.t;wax.setSet(WX.t);}
    if(WX.t>=WX_SET){WX.tab=Math.min(1,WX.tab+dt/.4);const tb=ss(0,1,WX.tab);wax.peel(WX.tabE*(wax.W/2-.0024*tb),-WX.tabE,1.05*tb,.0014);wax.hairStep(false);}
    return WX.t<WX_SET+.5;}
  if(WX.ph==='peel'){const W=wax.W,Xs=-WX.sg*W/2;WX.f=Xs+WX.sg*WX.s*W*1.02;WX.al+=(2.6-WX.al)*(1-Math.exp(-dt*7));
    const ds=(WX.s-WX.lastS)/Math.max(1e-4,dt);WX.lastS=WX.s;WX.vs+=(ds-WX.vs)*(1-Math.exp(-dt*(ds>WX.vs?10:2.5)));
    wax.peel(WX.f,WX.sg,WX.al,WX.R);
    for(const e of WX.hs)if(!e.done&&(WX.sg>0?e.X<WX.f-.0002:e.X>WX.f+.0002))wxPassHair(e);
    for(const u of WX.under)if(!u.done&&(WX.sg>0?u.X<WX.f-.0003:u.X>WX.f+.0003))wxPassPore(u);
    wxHairAnim(dt);wax.hairStep(false);wxSpikes();sndPeel(WX.st?Math.min(9,WX.vs*4):0);
    if(WX.s>=1)wxFly();return true;}
  if(WX.ph==='fly'){WX.k=Math.min(1,WX.k+dt/1.0);const k=WX.k,e=ss(0,1,k),er=ss(.1,1,k);wxShowPose();
    _wa.copy(WX.p0).addScaledVector(WX.n,.014).lerp(WX.ps,.25);_wb.copy(WX.p0).lerp(_wa,e).lerp(_tv.copy(_wa).lerp(WX.ps,e),e);g.position.copy(_wb);
    g.quaternion.slerpQuaternions(WX.q0,WX.q1,er);WX.sc=lerp(1,WX.sc1,e);g.scale.setScalar(WX.sc);wax.show(ss(0,.8,k));wxHairAnim(dt);wax.hairStep(k>.25);wxSpikes();
    if(k>=1){WX.ph='show';WX.k=0;svReset();SV.w=1;}return true;}
  if(WX.ph==='show'){WX.k+=dt;wxShowPose();WX.sc=WX.sc1;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));
    const t=WX.k,wb=SV.w;_wq.setFromAxisAngle(WX.vert?_tx:_ty,Math.sin(t*.9)*.22*wb);_svq.copy(WX.q1).multiply(_wq);_wq.setFromAxisAngle(WX.vert?_ty:_tx,Math.sin(t*.7+.8)*.1*wb);_svq.multiply(_wq);
    svApply(g,WX.ps,WX.sc,_wq.copy(_svq));wax.hairStep(true);wxSpikes();return true;}
  if(WX.ph==='away'){WX.k=Math.min(1,WX.k+dt/.42);const e=ss(0,1,WX.k);g.position.copy(WX.a0).addScaledVector(WX.ad,e*e);wax.hairStep(true);wxSpikes();if(WX.k>=1)wxClear();return true;}
  return false;}
function wxFly(){WX.ph='fly';WX.k=0;WX.st=null;sndPeel(0);wpErase();for(const e of WX.hs)if(!e.done)wxPassHair(e);for(const u of WX.under)if(!u.done)wxPassPore(u);WX.p0.copy(wax.g.position);wax.keep();WX.cnt++;wxBody();
  track('wax_peel',{n:WX.got.out,brk:WX.got.brk,pk:WX.got.pk,sec:Math.round((S.t-WX.t0)*10)/10,len:Math.round(WX.len*1000),strip:WX.cnt,who:WHO});}
function wxAway(){if(WX.ph!=='show'&&WX.ph!=='fly')return;track('wax_view',{out:WX.got.out,sec:Math.round(WX.k*10)/10});
  place();vUp.setFromMatrixColumn(cam.matrixWorld,1);const d=cam.position.distanceTo(wax.g.position),vh=2*d*Math.tan(cam.fov*Math.PI/360);WX.ph='away';WX.k=0;WX.a0.copy(wax.g.position);WX.ad.copy(vUp).multiplyScalar(-vh*.95);wxBody();S.dirty=true;}
/* しまう：ワックスと、ついた毛・角栓を消す（抜けた毛は、抜けたまま） */
function wxClear(){svReset();for(const s of WX.spikes)plugs.drop(s.q);WX.spikes.length=0;WX.under.length=0;for(const e of WX.hs)e.h.wx=0;WX.hs=[];wax.clear();wax.g.visible=false;WX.ph='idle';WX.sc=1;wax.g.scale.setScalar(1);WX.mode=WX.mode||WX.keep;WX.keep=false;wxBody();toolUI();S.dirty=true;}
/* 途中でやめる（仕上げる・もう一度・つめなおす・持ちかえ）：まだ抜けていない毛はもどし、かくしていた角栓は出す */
function wxKill(){if(!wax)return;for(const u of WX.under)if(u.hid){u.hid.vis=1;u.hid=null;}for(const s of WX.spikes)plugs.drop(s.q);WX.spikes.length=0;WX.under.length=0;wxRelease();
  wax.g.visible=false;WX.ph='idle';WX.st=null;WX.lay=null;WX.sc=1;wax.g.scale.setScalar(1);sndPeel(0);plugs.upload();wxBody();S.dirty=true;}
/* 画面の (x,y) が、いまのワックスの上か（まわり pad px まで） */
function wxHit(x,y,pad){if(!wax||!wax.g.visible)return false;place();wax.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3(),W=wax.W,H=wax.H;let best=1e9,step=0;const pts=[];
  for(let a=0;a<9;a++)for(let b=0;b<3;b++){const X=(a/4-1)*W/2*.95,Y=(b-1)*H/2*.7;if(!wax.inside(X,Y,0))continue;wxAt(X,Y,v,null);v.project(cam);pts.push([(v.x+1)/2*w,(1-v.y)/2*h]);}
  for(let i=0;i<pts.length;i++){const p=pts[i];best=Math.min(best,Math.hypot(p[0]-x,p[1]-y));if(i)step=Math.max(step,Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]));}
  return best<Math.max(pad,Math.min(step,60)*.6+pad*.5);}
/* はしの丸の場所：押した所と指の所をむすんだ線の上（はばを縮めて横へ寄せても、丸は動かさない） */
function wxPtPx(){place();wax.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3(),W=wax.W,fy=WX.fy||0;return [-1,1].map(s=>{wax.sample(s*W/2*.96,-fy,v);v.y-=fy-clamp(fy,-wax.H/2,wax.H/2);wax.g.updateMatrixWorld();v.applyMatrix4(wax.g.matrixWorld);v.project(cam);return [(v.x+1)/2*w,(1-v.y)/2*h];});}
function wxEndPx(){place();wax.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3(),W=wax.W;return [-1,1].map(s=>{wxAt(s*W/2*.96,0,v,null);v.project(cam);return [(v.x+1)/2*w,(1-v.y)/2*h];});}
/* 指：塗る・ずらす・はがす */
function wxDown(id,x,y,pt){if(!wax){waxLoad();return;}if(WX.ph==='show'){wxAway();return;}
  if(WX_SUB==='paint'&&!/^(fly|away|peel|lay)$/.test(WX.ph)){wpBegin(id,x,y,pt);return;}   /* 塗る：ストリップを貼っていても、そのまま塗れる */
  if(WX.ph==='in'){WX.ph='on';WX.k=1;WX.t=0;wax.attach(0);}
  /* 貼ってから WX_SET 秒（はしの丸が出ているあいだ）は、鼻パックと同じように直せる：はしの丸の近く＝そのはしだけ動かす（もう一方は動かない）、ストリップの上＝ずらす、外＝そこからなぞりなおす。動かさずにはなしたら何もしない */
  if(WX.ph==='on'&&WX.t<WX_SET){const e=wxPtPx(),d0=Math.hypot(x-e[0][0],y-e[0][1]),d1=Math.hypot(x-e[1][0],y-e[1][1]);
    const k=Math.min(d0,d1)<PK_R?(d0<d1?'e0':'e1'):wxHit(x,y,26)?'mv':'re';WX.st={id,wet:1,k,x0:x,y0:y};WX.t=0;return;}
  if(WX.ph==='on'&&!wxHit(x,y,40))wxKill();   /* ストリップの外をなぞる＝そこへ貼りなおす（前のストリップは外す。ワックスは残る） */
  if(WX.ph==='idle'){const a=hitAt(x,y);if(!a)return;WX.lay={id,a:{p:a.p.clone(),n:a.n.clone()},b:{p:a.p.clone(),n:a.n.clone()},x0:x,y0:y,far:0,how:'new'};WX.ph='lay';WX.st={id,lay:1};wxRelease();wxLayShow();sndPackOn(.4);return;}
  if(WX.ph!=='on'&&WX.ph!=='peel')return;
  const e=wxEndPx(),ax=e[0][0],ay=e[0][1],bx=e[1][0],by=e[1][1],Lpx=Math.max(50,Math.hypot(bx-ax,by-ay));
  if(WX.ph==='on'){const side=((x-(ax+bx)/2)*(bx-ax)+(y-(ay+by)/2)*(by-ay))>=0?1:-1;WX.sg=-side;WX.s=0;WX.lastS=0;WX.vs=0;WX.al=WX.tab>0&&side===WX.tabE?1.05:.2;WX.ph='peel';WX.t0=S.t;wxBody();}
  WX.st={id,x0:x,y0:y,s0:WX.s,L:Lpx*.85};S.dirty=true;}
function wxLayShow(){const L=WX.lay;let sh;if(L.end){const f=hitAt(L.x1,L.y1),B=f?{p:f.p.clone().add(L.end.off),n:f.n.clone()}:L.end.G;sh=wxShape(L.end.F,B);}else if(L.mv){const f=hitAt(L.x1,L.y1);const d=f?_wa.subVectors(f.p,L.mv.f0):_wa.set(0,0,0);sh={c:L.mv.c.clone().add(d),n:L.mv.n.clone(),tx:L.mv.tx.clone(),len:L.mv.len};}else sh=wxShape(L.a,L.far>=14?L.b:L.a);   /* 動かしはじめ（14px まで）は、タップと同じ形（はなしたときと同じ）。指先の小さなずれで帯がくるくる回らないように */
  L.sh=sh;wxDrape(sh);wax.attach(.25);wax.setSet(0);wax.flush(1);wax.g.visible=true;S.dirty=true;}
function wxMove(id,x,y){const st=WX.st;if(!st||st.id!==id)return;
  if(st.paint){const a=aimAt(x,y,st.pt);if(a)wpHit(a);return;}
  if(st.wet){if(Math.hypot(x-st.x0,y-st.y0)<(st.k==='re'?9:5))return;wxRelay(st,x,y);return;}
  if(WX.ph==='lay'){const L=WX.lay;L.x1=x;L.y1=y;L.far=Math.max(L.far,Math.hypot(x-L.x0,y-L.y0));if(!L.mv){const b=hitAt(x,y);if(b)L.b={p:b.p.clone(),n:b.n.clone()};}WX.lp=1;S.dirty=true;return;}   /* 形を作りなおすのは、画面を描く前に1回だけ（frame）。指の動きのたびに作ると重くてカクカクした */
  if(WX.ph!=='peel')return;const s=st.s0+Math.hypot(x-st.x0,y-st.y0)/st.L;if(s>WX.s)WX.s=Math.min(1,s);S.dirty=true;}
function wxUp(id){if(!WX.st||WX.st.id!==id)return;if(WX.st.paint){WX.st=null;wpEnd();return;}WX.st=null;sndPeel(0);
  if(WX.ph==='lay'){if(WX.lp){WX.lp=0;wxLayShow();}const L=WX.lay;WX.lay=null;WX.ph='idle';const sh=L.mv?L.sh:(L.far>=14?L.sh:wxShape(L.a,L.a));sh.lay=1;wxApply(sh);track('wax_lay',{how:L.how,len:Math.round(sh.len*1000),n:WX.hs.length,who:WHO});}}
/* かたまる前のワックスを、ずらす（帯の上から）・塗りなおす（帯の外から） */
function wxRelay(st,x,y){const id=st.id,keep={c:WX.c.clone(),n:WX.n.clone(),tx:WX.tx.clone(),len:WX.len},prev=Object.assign({},keep,{c:keep.c.clone(),n:keep.n.clone(),tx:keep.tx.clone(),lay:1});
  const E=[-1,1].map(sg=>{const p=new THREE.Vector3(),n=new THREE.Vector3();wxAt(sg*wax.W/2,0,p,n);p.addScaledVector(WX.ty,-(WX.fy||0));p.addScaledVector(n,-WX_GAP);return {p,n};});wxKill();const a=hitAt(st.x0,st.y0);
  const L={id,prev,x0:st.x0,y0:st.y0,x1:x,y1:y,far:Math.max(14,Math.hypot(x-st.x0,y-st.y0)),how:'redraw'};
  if((st.k==='e0'||st.k==='e1')&&a){L.how='end';const i=st.k==='e0'?0:1;L.end={F:E[1-i],G:E[i],off:E[i].p.clone().sub(a.p)};}
  else if(st.k==='mv'&&a){L.how='move';L.mv=Object.assign(keep,{f0:a.p.clone()});}else{const b=hitAt(x,y);if(!a&&!b)return;L.a=a?{p:a.p.clone(),n:a.n.clone()}:{p:b.p.clone(),n:b.n.clone()};L.b=b?{p:b.p.clone(),n:b.n.clone()}:L.a;}
  WX.lay=L;WX.ph='lay';WX.st={id,lay:1};wxLayShow();}
function wxLayCancel(){if(WX.ph!=='lay')return;const pv=WX.lay.prev;WX.lay=null;WX.ph='idle';wax.g.visible=false;if(pv)wxApply(pv);S.dirty=true;}   /* 直している途中でやめたら、もとの所に貼りなおす */
/* はしの印（パックと同じ #pkTab） */
function wxTabOn(){return !!(wax&&wax.g.visible&&G.ph==='play'&&WX.ph==='on'&&WX.t>=WX_SET&&!ORB.on);}
/* 毛ののこり本数（ご意見箱「毛の残り本数も出してほしい」から）：抜ける毛（ひげ・うすいひげ・眉のむだ毛・鼻毛）のうち、まだ抜けていない本数。0.4秒ごとに数える */
const HCN={t:-9,n:0};
function hairLeft(){if(S.t-HCN.t<.4)return HCN.n;HCN.t=S.t;let n=0;for(const [src,kit,list] of hairSrcs())for(const h of list){if(h.pk||h.nb||(src==='beard'&&h.kind!=='beard')||(src==='stray'&&h.kind!=='stray'))continue;n++;}HCN.n=n;return n;}
/* 持ちかえの札の絵（ワックス）：飴色の帯に、根元の白い玉がついた毛（コードで描いた絵） */
function waxIcon2D(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#D6D0C6';g.fillRect(0,0,N,N);
  g.save();g.translate(N/2,N/2);g.rotate(-.5);const w=96,h=34;const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,'#c98a2e');gr.addColorStop(.5,'#f0bf66');gr.addColorStop(1,'#c98a2e');g.fillStyle=gr;g.beginPath();g.moveTo(-w/2+h/2,-h/2);g.lineTo(w/2-h/2,-h/2);g.arc(w/2-h/2,0,h/2,-Math.PI/2,Math.PI/2);g.lineTo(-w/2+h/2,h/2);g.arc(-w/2+h/2,0,h/2,Math.PI/2,Math.PI*1.5);g.fill();
  g.strokeStyle='rgba(255,238,190,.55)';g.lineWidth=2;g.beginPath();g.moveTo(-w/2+12,-h/2+7);g.lineTo(w/2-16,-h/2+6);g.stroke();
  let s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};for(let i=0;i<22;i++){const x=-w/2+12+r()*(w-24),y=(r()-.5)*h*.6,a=-.3+(r()-.5)*.6,l=8+r()*7;g.strokeStyle='rgba(32,24,18,.9)';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();g.fillStyle='#f4ede0';g.beginPath();g.arc(x,y,1.9,0,7);g.fill();}
  g.restore();return c.toDataURL('image/png');}
/* 見せ場をしまう（タップ・右下の「しまう」） */
function showClose(how){let w='';const turned={rot:Math.round(SV.rot*57.3),zoom:Math.round(SV.zmax*10)/10,moved:SV.mv?1:0};if(TS.ph==='show'){tisAway();toolUI();w='wipe';}else if(PA.ph==='show'){paAway();w='pack';}else if(HR.ph==='show'){heraAway();w='hera';}else if(SU.ph==='show'){sucAway();w='suc';}else if(WX.ph==='show'){wxAway();w='wax';}else if(SK.ph==='show'){skAway();w='sac';}else return;$('#shX').classList.remove('on');try{track('show_close',Object.assign({what:w,how},turned));}catch(e){}S.dirty=true;}   /* 向き・寄りは、しまい終えたときにもどす（svReset。tisStep・paClear） */
/* --- 見せ場を回す・寄る・ずらす（SV） ---
   1本指でなぞる＝回す（画面の左右＝たての軸のまわり、上下＝横の軸のまわり。横から見ると角栓が立っているのが分かるまで、どこまでも回せる）
   2本指でつまむ＝寄る・はなれる（指のあいだを中心に）、2本指でずらす＝動かす。マウスは左ドラッグ＝回す、ホイール＝寄る、右ドラッグ＝動かす
   しまう操作（短いタップ・右下の「しまう」）は前のまま。なぞる・2本指ではしまわない */
const SV_ZMIN=.7,SV_ZMAX=3,SV_ROT=.0105;   /* 回す：1px で 0.0105 ラジアン（約150px で90°） */
const _svq=new THREE.Quaternion(),_svc=new THREE.Quaternion(),_svA=new THREE.Vector3(),_svB=new THREE.Vector3();
function svOn(){return G.ph==='play'&&(TS.ph==='show'||PA.ph==='show'||HR.ph==='show'||SU.ph==='show'||WX.ph==='show'||SK.ph==='show');}
function svReset(){SV.q.identity();SV.z=1;SV.ox=0;SV.oy=0;SV.used=0;SV.rot=0;SV.zmax=1;SV.mv=0;SV.drag=null;SV.pin=null;S.dirty=true;}
function svTurn(dx,dy){_svA.set(0,1,0);_svq.setFromAxisAngle(_svA,dx*SV_ROT);_svB.set(1,0,0);_svc.setFromAxisAngle(_svB,dy*SV_ROT);_svq.multiply(_svc);SV.q.premultiply(_svq).normalize();SV.rot+=Math.hypot(dx,dy)*SV_ROT;SV.used=1;S.dirty=true;}
/* 見せる所のまんなか（画面の px）。tisShowPose・paShowPose と同じ（見える所のまんなかの少し上） */
function svC(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;return [w/2,Math.max(1,h-PANEL)*.47];}
function svClampO(){const w=canvas.clientWidth||1,hv=Math.max(1,(canvas.clientHeight||1)-PANEL);SV.ox=clamp(SV.ox,-w*.5,w*.5);SV.oy=clamp(SV.oy,-hv*.47,hv*.53);}
/* (mx,my) を中心に f 倍。その点の下にあるものは、指の下のまま */
function svZoom(mx,my,f){const z=clamp(SV.z*f,SV_ZMIN,SV_ZMAX),r=z/SV.z;if(r===1)return;const c=svC(),cx=c[0]+SV.ox,cy=c[1]+SV.oy;SV.ox=mx+(cx-mx)*r-c[0];SV.oy=my+(cy-my)*r-c[1];SV.z=z;SV.zmax=Math.max(SV.zmax,z);SV.used=1;svClampO();S.dirty=true;}
function svPan(dx,dy){SV.ox+=dx;SV.oy+=dy;if(Math.hypot(dx,dy)>.5)SV.mv=1;SV.used=1;svClampO();S.dirty=true;}
/* 見せる形（pos・q・大きさ）に、遊ぶ人の分をのせる。g＝ティッシュ・パック。base＝見せる向き（ゆれこみ） */
function svApply(g,ps,sc,base){const h=canvas.clientHeight||1;cam.getWorldDirection(_svA);const dep=Math.max(.01,_svB.subVectors(ps,cam.position).dot(_svA)),k=2*dep*Math.tan(cam.fov*Math.PI/360)/h;
  vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);g.position.copy(ps).addScaledVector(vR,SV.ox*k).addScaledVector(vUp,-SV.oy*k);g.scale.setScalar(sc*SV.z);
  /* 回した分は、カメラから見た向き：カメラの向き × q × カメラの向きの逆 */
  _svc.copy(cam.quaternion).multiply(SV.q).multiply(_svq.copy(cam.quaternion).invert());g.quaternion.copy(_svc).multiply(base);}
let shxOn=0;
/* 回せることを知らせる絵（#svHint、文字なし）：はじめの2回の見せ場だけ、見せはじめて3.5秒まで・回す・寄るまで。回したら、もう出さない（kakusen_svhint） */
let svhN=store.get('kakusen_svhint',0),svhOn=0,svhCnt=0;
function svHintSync(){const b=$('#svHint');if(!b)return;const k=TS.ph==='show'?TS.k:PA.ph==='show'?PA.k:HR.ph==='show'?HR.k:SU.ph==='show'?SU.k:WX.ph==='show'?WX.k:SK.ph==='show'?SK.k:-1;
  if(svOn()&&!svhCnt)svhCnt=1;   /* 見せはじめ：数える */
  if(!svOn()&&svhCnt){svhCnt=0;if(svhN<9){svhN++;store.set('kakusen_svhint',svhN);}}
  if(SV.used&&svhN<9){svhN=9;store.set('kakusen_svhint',9);}
  const on=svOn()&&svhN<2&&!SV.used&&k>=.35&&k<3.8;if(on){const y=(PANEL+120)+'px';if(b.style.bottom!==y)b.style.bottom=y;}if(on!==!!svhOn){svhOn=on?1:0;b.classList.toggle('on',on);}}
function showSync(){const on=G.ph==='play'&&(TS.ph==='show'||PA.ph==='show'||HR.ph==='show'||SU.ph==='show'||WX.ph==='show'||SK.ph==='show'),b=$('#shX');if(!b)return;{const w=$('#shWipe'),wo=G.ph==='play'&&HR.ph==='show'&&HR.items.length>0&&TS.ph==='idle';if(w){if(wo)w.style.bottom=(PANEL+126)+'px';if(wo!==!!w.classList.contains('on'))w.classList.toggle('on',wo);}const o=$('#shOut'),oo=G.ph==='play'&&SU.ph==='show'&&!SU.out&&SU.tank.length>0;if(o){if(oo)o.style.bottom=(PANEL+126)+'px';if(oo!==!!o.classList.contains('on'))o.classList.toggle('on',oo);}}if(on){const y=(PANEL+56)+'px';   /* 帯をたたむつまみ（#fold、高さ44）の上 */if(b.style.bottom!==y)b.style.bottom=y;}if(on!==!!shxOn){shxOn=on?1:0;b.classList.toggle('on',on);}}
/* パックが乾いたら、どこをつまめばはがれるかを絵で見せる（2026-12-04 夜、ご意見箱「剥がす所が分かりにくい・矢印がほしい」「ドラッグするとパックが動く」から）。
   めくれたはし（PA.tabE）に、つまみの形と、反対のはしへ向かう矢印（コードで描いた SVG。絵文字・文字は使わない）。乾く前のはしの丸（動かす）とは形も色も変えて、まちがえにくく。はがしはじめたら消える */
let pkTabOn=0;
function paTabMark(){const el=$('#pkTab');if(!el)return;const mk=!!(mask&&G.ph==='care'&&MK.ph==='on'&&MK.t>1.7&&!ORB.on&&CT.fin<0),wx=!mk&&wxTabOn(),on=mk||wx||!!(pack&&pack.g.visible&&G.ph==='play'&&PA.ph==='on'&&PA.t>=PZ.DRY&&!ORB.on);   /* シートマスクのはがすはしにも、同じ印（2026-12-05） */
  if(!on){if(pkTabOn){el.classList.remove('on');pkTabOn=0;}return;}
  const r=cvO(),e=mk?mkEndPx():wx?wxEndPx():paEndPx(),i=mk?1:wx?(WX.tabE>0?1:0):PA.tabE>0?1:0,a=e[i],b=e[1-i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ang=Math.atan2(dy,dx),f=Math.cos(ang)<0?-1:1,k=clamp(L*.62/80,.55,1.15);
  el.style.transform=`translate(${(r.left+a[0]).toFixed(1)}px,${(r.top+a[1]).toFixed(1)}px) rotate(${ang.toFixed(3)}rad) scale(1,${f})`;const g=el.querySelector('.ars');if(g){const v='scale('+k.toFixed(2)+')';if(g.getAttribute('transform')!==v)g.setAttribute('transform',v);}
  if(!pkTabOn){el.classList.add('on');pkTabOn=1;}}
/* 画面の (x,y) が、いまのパックの上か（まわり pad px まで）。パックは鼻にそって曲がっているので、パックの上の点を画面に写して近さで見る */
function paHit(x,y,pad){if(!pack||!pack.g.visible)return false;place();pack.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3(),W=pack.W,H=pack.H;let best=1e9,step=0;
  const na=PZ.kw?17:9,nb=PZ.kw?11:5,pts=[];for(let a=0;a<na;a++)for(let b=0;b<nb;b++){const X=(a/((na-1)/2)-1)*W/2*.96,Y=(b/((nb-1)/2)-1)*H/2*.9;if(!pack.inside(X,Y,0))continue;paAt(X,Y,v,null);v.project(cam);pts.push([(v.x+1)/2*w,(1-v.y)/2*h]);}
  for(let i=0;i<pts.length;i++){const p=pts[i];best=Math.min(best,Math.hypot(p[0]-x,p[1]-y));if(i)step=Math.max(step,Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]));}
  return best<Math.max(pad,Math.min(step,60)*.6+pad*.5);}
/* 見せているときの絵を、いちばん多くついた1枚だけ残す（結果画像の左下に使う） */
function paShotGrab(){if(!pack||PA.ph!=='show'||PA.shot||PA.k<.35)return;PA.shot=1;const n=PA.spikes.length;if(n<(G.pkN||0))return;
  const cv=renderer.domElement,W=cv.width,H=cv.height;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pack.g.updateMatrixWorld();
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){_tv.set(a*pack.W/2,b*pack.H/2,0);pack.g.localToWorld(_tv);_tv.project(cam);const px=(_tv.x+1)/2*W,py=(1-_tv.y)/2*H;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,S2=Math.max(x1-x0,y1-y0)*1.08,c=document.createElement('canvas');c.width=c.height=540;
  c.getContext('2d').drawImage(cv,cx-S2/2,cy-S2/2,S2,S2,0,0,540,540);freeCv(G.pkShot);G.pkShot=c;G.pkN=n;}
/* 音：貼る＝こもった「ぺた」、かわいた＝小さな「パリッ」、はがす＝細かい「ぺりぺり」（はやいほど多く）。高い音・長い音は使わない */
function sndPackOn(soft){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(soft?120:170,t);o.frequency.exponentialRampToValueAtTime(60,t+.08);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(soft?.08:.18,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.14);}
function sndCrack(){if(!AU.ctx||!S.sound)return;for(let i=0;i<4;i++)setTimeout(()=>sndTick(.35+.3*Math.random()),i*38+Math.random()*25);}
function sndPeel(v){if(!AU.ctx)return;const t=AU.ctx.currentTime,a=S.sound?clamp(v/9,0,1)*(SNEW?.022:.07):0;AU.g.gain.setTargetAtTime(a,t,.04);AU.f.frequency.setTargetAtTime(420+v*60,t,.06);
  if(SNEW){SX.peel(v);return;}   /* 新しい音：ぺりぺり（細かい粒を、はがす速さで） */
  if(v>0&&S.sound){const dt=Math.min(.1,Math.max(0,t-AU.last));AU.last=t;AU.gt+=dt*v*3;if(AU.gt>=1){AU.gt-=1+Math.random()*.6;sndTick(.25+.35*Math.random());}}}

/* ===== 仕上げの引きしめ（2026-12-04、枝 hanakakusen-care。作者の言葉：遊ぶ人は、穴があいた状態で終わりたくない。引きしまれば、化粧水でも氷でもなんでもいい。
   ちゃんと除去して、引きしめて、「やったー」となりたい。ご意見箱にも「アフターがビフォーより汚くて萎える」「穴があいたまま終わるのでモヤモヤ」） =====
   - 「仕上げる」のあと、結果画像の前の1段（G.ph＝care）。道具は、冷やした化粧水をふくませたコットン（cotton.js）。鼻をトントンとたたく（パッティング）
   - 指を置くと1回、置いたままにすると、トントンと続けてたたく（指を動かすと、たたく所もついてくる）。マウスは、乗せると浮いたまま、ついてくる
   - たたいた所：角栓がぬけた毛穴の暗い穴が、じわっと小さく・うすくなり、赤みがひく（plugs.js の cool・tv）。角栓が残っている毛穴は、そのまま。
     肌の上にねている角栓（押し出したまま拭いていないもの）は、コットンにつく。肌にはひんやりしたつや（wet）がのって、ゆっくり落ち着く
   - 鼻ぜんぶ（毛穴の CARE_DONE＝9割）を引きしめると、光がすっと流れ、澄んだ音が鳴り、画面が少し寄って引く（文字は出さない）→ 結果へ
   - 下の帯に、進み具合の線と「おわる」（とばして結果へ）。本物では毛穴は「閉じる」のではなく、冷やして一時的に引きしまって見えるだけ（更新情報・告知で言い切らない）
   - 2026-12-04 朝、ご意見箱で大不評（約20件：「まだ穴が残っているのに勝手に終わる」「時間制限をなくして」「気がすむまでポンポンしたい」）を受けて直した：
     ・勝手に結果へ進まない。ぜんぶ引きしまっても、そのまま好きなだけたたける。結果へは「結果を見る」を押したときだけ（CT.fin：-1＝まだ、0以上＝やったーの演出中、-2＝仕上がった）
     ・数えるのは角栓がぬけた毛穴だけ（plugs.cooled）。CARE_DONE（97%）まで来たら、やったーの光といっしょに、のこりの毛穴もぜんぶ引きしめる（plugs.coolAll）＝穴が残ったまま「100%」にならない
     ・進み具合は、線ではなく「73%」の数字で出す（線だと時間制限に見えたため、作者の判断）。仕上がると焙じ茶色・太字
   - 同じ朝、作者の希望で足した：
     ・拭く：指を置いて12pxより動かすと、コットンが肌にそってすべり、なぞった所を引きしめる（CT.ph＝wipe、wipeStep。動かさずに置けば今までどおりトントン）
     ・角栓をとる画面にもどる（#careBack、careBack）。もどって角栓をとり、「仕上げる」でまた引きしめへ。引きしめた毛穴はそのまま残る */
const CARE_R=.0125,CARE_LIFT=.011,CARE_SIDE=.02,CARE_T=[.075,.13,.25],CARE_DONE=.97,CARE_OFF=34;   /* たたく半径・浮く高さ・浮くとき手前へよける長さ・1回の時間（おりきる・はなれはじめる・上がりきる）・おわりの割合・指の上に出す px */
const CT={on:false,st:null,hit:null,hov:null,ph:'idle',pk:0,lift:1,sq:0,vis:0,vt:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),t:new THREE.Vector3(1,0,0),b:new THREE.Vector3(0,1,0),
  a:new THREE.Vector3(),an:new THREE.Vector3(0,0,1),a0:new THREE.Vector3(),an0:new THREE.Vector3(0,0,1),rot:0,pats:0,t0:0,fin:-1,z0:1,demo:0,idle:0,got:0,applied:false};
let cotton=null,lotion=null,mask=null;const WET={mesh:null,a:null,fl:null,idx:null,U:{uL:LDIR,uK:{value:1},uSw:{value:-1},uSwK:{value:0}},on:false};
const _ca=new THREE.Vector3(),_cb=new THREE.Vector3(),_cm=new THREE.Matrix4(),_cq=new THREE.Quaternion(),_cz=new THREE.Vector3(0,0,1);
/* ひんやりしたつや：鼻のまわりの肌の三角形だけを写した網に、冷たい光の映りこみを足す（足し算でのせる）。aWet＝ぬれ具合（たたいた所が 1、ゆっくり 0.24 まで落ち着く） */
/* 2026-12-15：シートマスクを顔ぜんぶにしたので、うるおいのつやの板も顔ぜんぶ（道具の当たる所 PK に、顔の前の三角形を足す。髪・耳・首は入れない） */
function wetTris(){const I=T.index,B=P.base,R=P.A.aReg,s=new Set(PK);for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],cx=(B[a*3]+B[b*3]+B[c*3])/3,cy=(B[a*3+1]+B[b*3+1]+B[c*3+1])/3,cz=(B[a*3+2]+B[b*3+2]+B[c*3+2])/3;
  if(cz<.0||Math.abs(cx)>.075||cy<-.13||cy>.085)continue;if(R&&(R[a*4+2]>.01||R[b*4+2]>.01||R[c*4+2]>.01||R[a*4]>.01||R[b*4]>.01||R[a*4+1]>.01||R[b*4+1]>.01))continue;s.add(t);}return Int32Array.from(s);}
function wetIndex(){const I=T.index,l=[],vs=new Set(),WT=wetTris();for(let k=0;k<WT.length;k++){const t=WT[k];l.push(I[t],I[t+1],I[t+2]);vs.add(I[t]);vs.add(I[t+1]);vs.add(I[t+2]);}WET.mesh.geometry.setIndex(l);WET.idx=Int32Array.from(vs);}   /* 2026-12-14：道具の当たる所（PK）を変えたら、ぬれ・うるおいのつやの板も同じ広さに（前は、あとから 鼻のほかの場所 をありにしても鼻のまわりのまま） */
function wetInit(){const g=new THREE.BufferGeometry(),I=T.index,l=[],vs=new Set(),WT=wetTris();for(let k=0;k<WT.length;k++){const t=WT[k];l.push(I[t],I[t+1],I[t+2]);vs.add(I[t]);vs.add(I[t+1]);vs.add(I[t+2]);}
  for(const k of ['position','normal','aSoft'])g.setAttribute(k,geo.attributes[k]);WET.a=new Float32Array(nv);const wa=new THREE.BufferAttribute(WET.a,1);wa.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aWet',wa);WET.fl=new Float32Array(nv);const ma=new THREE.BufferAttribute(WET.fl,1);ma.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aMo',ma);g.setIndex(l);WET.idx=Int32Array.from(vs);
  const m=new THREE.ShaderMaterial({uniforms:Object.assign({uPrC:PU.uPrC,uPrD:PU.uPrD,uPrK:PU.uPrK},WET.U),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-7,
    vertexShader:`${PRESS_PARS}attribute float aSoft,aWet,aMo;varying vec3 vW,vN;varying float vWet,vMo;
      void main(){vec3 n=normalize(normal);${pressGL('position','n','aSoft')}vec4 w=modelMatrix*vec4(position+prOff+n*.00002,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);vWet=aWet;vMo=aMo;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;uniform vec3 uL;uniform float uK,uSw,uSwK;varying vec3 vW,vN;varying float vWet,vMo;
      float hs(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}
      void main(){if(vWet<.004&&vMo<.004)discard;vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uL),H=normalize(L+V);float nh=max(dot(N,H),0.),nv=max(dot(N,V),0.);
        float sp=pow(nh,140.)*.75+pow(nh,24.)*.05,fr=pow(1.-nv,3.)*.025;
        vec3 q=floor(vW*2000.),fq=fract(vW*2000.)-.5;float dr=step(.976,hs(q))*smoothstep(.36,.12,length(fq))*pow(nh,8.)*smoothstep(.45,.9,vWet)*1.1;   /* 小さな水の粒のきらめき（ぬれたばかりの所だけ） */
        float bw=uSwK*exp(-pow((vW.x+vW.y*.35-uSw)/.004,2.)),bd=bw*smoothstep(.05,.5,vWet)*exp(-pow(vW.x/.017,2.))*pow(nh,3.);   /* 鼻ぜんぶを引きしめたとき、すっと流れる光 */
        float mo=vMo*(pow(nh,24.)*.09+pow(nh,5.)*.035+fr*1.2);   /* 化粧水・シートマスクのうるおい：ゆっくり残る、やわらかいつや（2026-12-05） */
        gl_FragColor=vec4(vec3(.80,.91,1.)*((sp+fr+dr)*vWet*uK+bd*.4)+vec3(.97,.98,1.)*mo,1.);}`});
  WET.mesh=new THREE.Mesh(g,m);WET.mesh.frustumCulled=false;WET.mesh.renderOrder=1.7;WET.mesh.visible=false;scene.add(WET.mesh);}
function wetPat(c,R,mo=0){const B=P.base,a=WET.a,fl=WET.fl;let ch=false,cm=false;for(const v of WET.idx){const d=Math.hypot(B[v*3]-c.x,B[v*3+1]-c.y,B[v*3+2]-c.z);if(d>R*1.2)continue;const f=1-ss(R*.55,R*1.2,d);if(f>a[v]){a[v]=f;ch=true;}if(mo*f>fl[v]+.005){fl[v]=mo*f;cm=true;}}if(ch)WET.mesh.geometry.attributes.aWet.needsUpdate=true;if(cm)WET.mesh.geometry.attributes.aMo.needsUpdate=true;}
function wetStep(dt){if(!WET.on)return false;const a=WET.a,F=.14,k=Math.exp(-dt/2.4);let ch=false;for(const v of WET.idx){const w=a[v];if(w>F+.002){a[v]=F+(w-F)*k;ch=true;}}if(ch)WET.mesh.geometry.attributes.aWet.needsUpdate=true;return ch;}
/* うるおい（化粧水・シートマスク）を足す：その頂点の、ゆっくり残るつやの下限を m まで上げる */
function moistAt(list,m){const fl=WET.fl;let cm=false;for(const v of list)if(m>fl[v]+.004){fl[v]=m;cm=true;}if(cm)WET.mesh.geometry.attributes.aMo.needsUpdate=true;}
function wetReset(){if(!WET.a)return;WET.a.fill(0);WET.fl.fill(0);WET.mesh.geometry.attributes.aWet.needsUpdate=true;WET.mesh.geometry.attributes.aMo.needsUpdate=true;WET.on=false;WET.mesh.visible=false;WET.U.uSwK.value=0;}
/* コットンの下の肌の高さ（ティッシュと同じ tisPrep・tisH）。押してへこむ形は、肌の式（pressGL）と同じまるい形 */
const CARE_DR=.0075;   /* 2026-12-15：コットンを大きくしたので、たたく・拭く広さも大きく（前は CARE_R .0068・WIPE_R .0058・CARE_DR .0046） */
function careFrame(c,n,rot){_ca.set(0,1,0);vR.setFromMatrixColumn(cam.matrixWorld,0);CT.t.copy(vR).addScaledVector(n,-vR.dot(n));if(CT.t.lengthSq()<1e-6)CT.t.set(1,0,0).addScaledVector(n,-n.x);CT.t.normalize();CT.t.applyAxisAngle(n,rot).normalize();CT.b.crossVectors(n,CT.t);}
function careDrape(){TB.hi=.012;TB.lo=-.02;tisPrep(CT.c,CT.t,CT.b,CT.n,.027);const R2=CARE_DR*CARE_DR;cotton.drape(tisH,(x,y)=>.9*Math.exp(-(x*x+y*y)/R2));}
function careAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('C')),y+(type==='mouse'?0:ofY('C')));}
/* ケアに持ちかえたときのカメラ（2026-12-15、ご意見箱「ケアなどのときに、鼻へ戻ってしまうのが難点」から）：顔を広げているとき（鼻のほかの場所・ニキビ あり）は、いまの見え方のまま（勝手に動くカメラは入れない、の決まり）。
   コットン・化粧水のボトルは、鼻が画面に入っていれば鼻へ、入っていなければ画面のまんなかの肌へ（careAt）。鼻だけのとき・施術者目線・ヘラ目線からは前のまま（ケアの見え方へ） */
const careKeep=()=>FACE2_OK&&wideOn()&&HV.mode!=='ride'&&!V.flip;
function careAt(){const f=noseC();if(!careKeep())return f;place();cam.updateMatrixWorld();const v=f.c.clone().project(cam),w=canvas.clientWidth,h=canvas.clientHeight,x=(v.x+1)/2*w,y=(1-v.y)/2*h;
  if(v.z<1&&x>w*.15&&x<w*.85&&y>h*.12&&y<h-PANEL-h*.08)return f;const q=hitAt(w/2,(h-PANEL)/2);return q?{c:q.p.clone(),n:q.n.clone()}:f;}
function careStart(){toolsOff();G.sec=S.t-G.t0;orbSet(0);setPh('care');fit();if(!careKeep())setView('care');
  const f=careAt();CT.on=true;CT.st=null;CT.hit=null;CT.hov=null;CT.ph='idle';CT.pk=0;CT.lift=1;CT.sq=0;CT.vis=0;CT.vt=1;CT.pats=0;CT.t0=S.t;CT.fin=-1;CT.tdone=0;CT.wd=0;CT.wsnd=0;CT.demo=.6;CT.idle=0;CT.got=0;CT.user=0;CT.w=0;cotton.setWet(0);LO.t=-1;
  CT.c.copy(f.c);CT.n.copy(f.n);CT.a.copy(f.c);CT.an.copy(f.n);CT.rot=0;place();careFrame(CT.c,CT.n,0);careDrape();cotton.shape(1,0,0);
  WET.on=true;WET.mesh.visible=true;if(plugs.cooled()>=CARE_DONE){plugs.coolAll();CT.fin=-2;}careUI();track('care_start',{again:G.careN?1:0});G.careN=(G.careN||0)+1;
  lotionPour(true);}   /* 2026-12-05：はじめに、ボトルがコットンに化粧水を注ぐ（そのあと、鼻のまんなかを1回たたいて見せる） */
/* たたきはじめる：ねらう所は、はじめた時の場所（指を動かしていれば、次の1回はそこへ） */
function patBegin(h){CT.ph='pat';CT.pk=0;CT.applied=false;CT.a0.copy(CT.a);CT.an0.copy(CT.an);CT.c.copy(h.p);CT.n.copy(h.n);CT.rot=(Math.random()-.5)*.35;place();careFrame(CT.c,CT.n,CT.rot);careDrape();}
/* ふれた瞬間：引きしめる・つやをのせる・ねている角栓をコットンにとる・音 */
function patHit(){careApply(CARE_R);CT.pats++;CT.w=Math.max(0,CT.w-.03);cotton.setWet(CT.w);ctUI();
  sndPat();   /* 2026-12-04 作者の感想：キュッキュと響く音はいらない。ポンポンの音だけ（sndCool は呼ばない） */if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}}
/* ふれた所を引きしめる（たたく・拭く共通）：引きしめ・つや・ねている角栓をコットンにとる・進み具合 */
function careApply(R){const c=CT.c;plugs.cool(c,R,lerp(.55,1,CT.w));if(pusWipe(c,R,.5))S.dirty=true;if(HKIT&&HKIT.heal(c,R*1.5,.34))S.dirty=true;   /* 毛を抜いたあとの赤い点：化粧水で3回たたく（または拭く）と消える（2026-12-16、ご意見箱から） */wetPat(c,R,.24*CT.w);   /* 化粧水がしみているほど、よく引きしまり、うるおいが残る（かわいても止まらない） */
  const A=cotton.A*.85,B=cotton.B*.85,got=plugs.take((q,p)=>{if(!q.free||q.held)return false;_ca.set(p.x-c.x,p.y-c.y,p.z-c.z);const X=_ca.dot(CT.t),Y=_ca.dot(CT.b),Z=_ca.dot(CT.n);return Math.abs(Z)<.004&&(X/A)**2+(Y/B)**2<1;});CT.got+=got.length;
  careUI();if(plugs.cooled()>=CARE_DONE&&CT.fin===-1)careFinale();}
function careFinale(){CT.fin=0;CT.z0=V.zoom;CT.st=null;CT.tdone=S.t-CT.t0;plugs.coolAll();sndYatta();if(navigator.vibrate)try{navigator.vibrate([8,50,14]);}catch(e){}
  /* たたいた所を、もう一度みずみずしく */
  for(const v of WET.idx)if(WET.a[v]>.1)WET.a[v]=Math.max(WET.a[v],.5);WET.mesh.geometry.attributes.aWet.needsUpdate=true;
  careUI();track('care_done',{sec:Math.round(CT.tdone*10)/10,pats:CT.pats});}
function careUI(){const f=$('#cpct'),done=CT.fin!==-1;if(f&&plugs){const t=(done?100:Math.min(99,Math.floor(plugs.cooled()*100)))+'%';if(f.textContent!==t)f.textContent=t;}
  document.body.classList.toggle('cdone',done);const b=$('#careEnd');if(b){const t=done?'結果を見る':'おわる';if(b.dataset.t!==t){b.dataset.t=t;b.textContent=t;}}}
function careStep(dt){if(!CT.on||!cotton)return false;mkStep(dt);
  /* 「やったー」：光がすっと流れ、画面が少し寄って、引く。コットンは手前へはなれていく */
  if(CT.fin>=0){CT.fin+=dt;const f=CT.fin;WET.U.uSwK.value=ss(0,.12,f)*(1-ss(.85,1.2,f));WET.U.uSw.value=lerp(-.034,.03,ss(.05,1,f));
    V.zoom=CT.z0*(1+.1*ss(0,.45,f)-.16*ss(.5,1.6,f));CT.vt=0;CT.lift=Math.min(1,CT.lift+dt*6);CT.a.addScaledVector(_cb,dt*.05);
    renderer.toneMappingExposure=1.06*(1+.06*Math.sin(Math.PI*ss(0,1,f)));   /* ぱっと明るくなって、もどる */
    if(f>=2.1){CT.fin=-2;V.zoom=CT.z0;WET.U.uSwK.value=0;renderer.toneMappingExposure=1.06;CT.vt=1;CT.idle=0;careUI();}   /* 勝手に結果へは進まない。そのまま、好きなだけたたける */
    return true;}
  /* シートマスクのあいだは、コットンはしまう */
  if(MK.ph!=='idle'){CT.vt=0;CT.ph='idle';CT.vis+=(0-CT.vis)*(1-Math.exp(-dt*12));cotton.setVis(CT.vis);if(PU.uPrC.value.w>0)tentOff();return true;}
  const st=CT.st,h=st?st.hit:CT.hov;
  if(LO.t>=0)loStep(dt);
  if(CT.demo>0&&!st&&LO.t<0){CT.demo-=dt;if(CT.demo<=0&&CT.ph==='idle'){const f=noseC();patBegin({p:f.c,n:f.n});}}   /* はじめに1回だけ、鼻のまんなかを自分でたたいて見せる（何をするのかが分かるように） */
  if(CT.ph==='wipe'&&wipeStep(dt,st))return true;
  if(CT.ph==='idle'){CT.lift=Math.min(1,CT.lift+dt*8);CT.sq=0;
    if(h&&LO.t<0){const k=1-Math.exp(-dt*18);CT.a.lerp(h.p,k);CT.an.lerp(h.n,k).normalize();}
    if(st&&st.hit&&CT.fin<0&&LO.t<0)patBegin(st.hit);   /* 指を置いているあいだは、トントンと続ける */}
  if(CT.ph==='pat'){CT.pk+=dt;const k=CT.pk,[t0,t1,t2]=CARE_T;
    if(k<t0){const e=ss(0,t0,k);CT.lift=1-e;CT.a.lerpVectors(CT.a0,CT.c,ss(0,.8,e));CT.an.lerpVectors(CT.an0,CT.n,ss(0,.8,e)).normalize();CT.sq=0;}
    else{CT.a.copy(CT.c);CT.an.copy(CT.n);if(!CT.applied){CT.applied=true;patHit();}
      if(k<t1){CT.lift=0;CT.sq=Math.sin(Math.PI*(k-t0)/(t1-t0));}else{CT.lift=ss(t1,t2,k);CT.sq=0;}}
    if(k>=t2){CT.ph='idle';CT.lift=1;}}
  /* 見える・消える：たたいている・指を置いている・マウスが乗っているあいだは出す。はなして 0.5秒で消える */
  if(CT.fin<0){if(st||CT.hov||CT.ph==='pat'||CT.demo>0||LO.t>=0)CT.idle=0;else CT.idle+=dt;CT.vt=CT.idle<.5?1:0;}
  CT.vis+=(CT.vt-CT.vis)*(1-Math.exp(-dt*(CT.vt>CT.vis?16:CT.fin>=0?16:7)));
  /* 肌のへこみ：ふれているあいだだけ（まるい形。押しはなすと、肌の式のばねでもどる） */
  const dn=CT.ph==='pat'&&CT.lift<.02?.00012+.00012*CT.sq:CT.ph==='wipe'&&CT.lift<.05?.00016:0;
  if(dn>0){PU.uPrK.value=0;PU.uPrC.value.set(CT.c.x,CT.c.y,CT.c.z,CARE_DR);PU.uPrD.value.set(0,0,0,dn);}else if(PU.uPrC.value.w>0)tentOff();
  /* 置く：ふれる所の上。浮くときは、肌から上がりながら、画面の右上（手のほう）へ少しよける（たたいた所が見えるように） */
  cotton.setVis(CT.vis);if(CT.vis>.02){place();careFrame(CT.a,CT.an,CT.rot);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);_cb.copy(vR).multiplyScalar(.55).addScaledVector(vUp,.83);_cb.addScaledVector(CT.an,-_cb.dot(CT.an)).normalize();
    const l=CT.lift,g=cotton.g;g.position.copy(CT.a).addScaledVector(CT.an,l*CARE_LIFT).addScaledVector(_cb,l*l*CARE_SIDE);_cm.makeBasis(CT.t,CT.b,CT.an);g.quaternion.setFromRotationMatrix(_cm);
    /* 浮いたぶん、手のほうへ少しかたむける */_cq.setFromAxisAngle(_ca.crossVectors(CT.an,_cb).normalize().applyQuaternion(g.quaternion.clone().invert()),-l*.32);g.quaternion.multiply(_cq);
    cotton.shape(l,CT.sq,dn>0?dn:0);}
  if(LO.t>=0)loBottle();
  return true;}
function careDown(id,x,y,type){if(CT.fin>=0)return;if(MK.ph!=='idle'){mkDown(id,x,y,type);return;}if(LO.t>=0)loSkip();CT.user=1;CT.demo=0;CT.st={id,x,y,type,x0:x,y0:y,hit:careAim(x,y,type)};if(CT.ph==='idle'&&CT.st.hit)patBegin(CT.st.hit);}   /* すぐたたきはじめる（はやいタップでも、1回はたたく） */
function careMove(id,x,y){const st=CT.st;if(!st||st.id!==id)return;if(Math.hypot(x-st.x,y-st.y)>.35){st.x=x;st.y=y;st.hit=careAim(x,y,st.type);}
  if(CT.ph!=='wipe'&&st.hit&&CT.fin<0&&Math.hypot(x-st.x0,y-st.y0)>WIPE_PX)wipeBegin(st.hit);}
/* 拭く（2026-12-04 朝、作者の希望：叩くだけでなく、拭く感じも）。指を置いて WIPE_PX より動かすと、コットンが肌にそってすべる。
   なぞった所を WIPE_GAP ごとに引きしめる（半径は叩くより少し小さい WIPE_R）。音は布ずれ（ティッシュと同じ sndWipe） */
const WIPE_PX=12,WIPE_GAP=.0042,WIPE_R=.011;
function wipeBegin(h){CT.ph='wipe';CT.applied=true;CT.c.copy(h.p);CT.n.copy(h.n);CT.wl=h.p.clone();CT.wdp=h.p.clone();CT.rot=CT.rot||0;careFrame(CT.c,CT.n,CT.rot);careDrape();}
function wipeStep(dt,st){
  if(!st||CT.fin>=0){CT.ph='idle';sndWipe(0);CT.wsnd=0;return false;}
  const h=st.hit;let sp=0;
  if(h){const k=1-Math.exp(-dt*28),ox=CT.c.x,oy=CT.c.y,oz=CT.c.z;CT.c.lerp(h.p,k);CT.n.lerp(h.n,k).normalize();sp=Math.hypot(CT.c.x-ox,CT.c.y-oy,CT.c.z-oz)/Math.max(dt,1e-3);
    if(CT.c.distanceTo(CT.wdp)>.0004){CT.wdp.copy(CT.c);careFrame(CT.c,CT.n,CT.rot);careDrape();}
    const d=CT.c.distanceTo(CT.wl);if(d>=WIPE_GAP){CT.wd+=d;CT.wl.copy(CT.c);careApply(WIPE_R);CT.w=Math.max(0,CT.w-.008);cotton.setWet(CT.w);ctUI();}}
  CT.a.copy(CT.c);CT.an.copy(CT.n);CT.lift=Math.max(0,CT.lift-dt*10);CT.sq=.35;
  CT.wsnd+=(sp-CT.wsnd)*(1-Math.exp(-dt*12));sndWipe(Math.min(8,CT.wsnd*1000/9));
  return false;}
function careUp(id){if(CT.st&&CT.st.id===id)CT.st=null;mkUp(id);}
/* ===== 化粧水とシートマスク（2026-12-05、枝 hanakakusen-skincare。ご意見箱 B2-1「化粧水・乳液・保湿パックでケアしたい」「ゆっくり仕上げたい」から。作者と決めたこと：A＋C＋D） =====
   A 化粧水：仕上げに入ると、ボトルがコットンに化粧水を注ぐ（コットンが灰青にしみて、つやが出る）。たたく・拭くほどコットンはかわく（引きしめは少し弱くなるが、止まらない）。
     右上の「化粧水」で、いつでも注ぎなおせる。かわいてきたら、ボタンがゆっくり光る（文字は出さない）。たたいた所には、ゆっくり残るうるおいのつや（WET.fl）がのる
   C シートマスク：右上の「シートマスク」で、鼻からほおの内がわに、ぬれたシートを貼る。空気がいくつか入るので、指でなぞって押し出す。あとは待つだけ（時間の決まり・文字はない）。
     シートの下の毛穴は、ゆっくり引きしまる（空気の下はおそい）。シートはだんだんしみこんで、すきとおる。好きなときに、はし（画面の右）をつまんではがすか、もう一度ボタン（「はがす」）。
     はがすと、シートの下の肌に、しっとりしたつやが残る
   D 結果画像に「仕上げ　化粧水・シートマスク」（使ったものだけ）。「あと」の写真にも、うるおいのつやが写る
   本物では毛穴は閉じない。「引きしまって見える」まで（更新情報・告知で言い切らない） */
const LO={t:-1,T:1.7,n:0,w0:0,snd:0,air:new THREE.Vector3(),an:new THREE.Vector3(),tip:new THREE.Vector3(),tg:new THREE.Vector3(),q:new THREE.Quaternion()};
const MK={ph:'idle',k:0,t:0,c:new THREE.Vector3(),under:[],free:[],wv:[],cl:[],st:null,f:0,al:0,tab:0,tabLast:-1,n:0,done:0,auto:0,a0:new THREE.Vector3(),ad:new THREE.Vector3(),air0:0,colT:0,uiT:0,cleared:0,dirty:0,up:0};
const MK_Y=.0055,MK_RATE=1/15;   /* シートの置き場所（鼻の毛穴のまんなかから上下に m）・シートの下の毛穴が引きしまる速さ（1秒あたり。空気の下は 0.15 倍） */
const _ma=new THREE.Vector3(),_mb=new THREE.Vector3(),_mq=new THREE.Quaternion(),_mz=new THREE.Vector3(0,0,1),_mx=new THREE.Vector3(1,0,0),_my=new THREE.Vector3(0,1,0);
/* --- A 化粧水 --- */
/* 注ぐ場所：鼻の手前の宙。コットンの上の面を、上とカメラのほうへ向ける */
function loAir(){place();const f=careAt();vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  LO.an.copy(vUp).multiplyScalar(.72).addScaledVector(_tv,-.69).normalize();LO.air.copy(f.c).addScaledVector(f.n,.019).addScaledVector(vUp,-.006).addScaledVector(vR,-.012);}
function lotionPour(first){if(!CT.on||MK.ph!=='idle'||CT.fin>=0||!lotion)return;LO.t=0;LO.n+=first?0:1;LO.w0=CT.w;LO.snd=0;CT.st=null;CT.demo=first?.6:0;if(CT.ph==='wipe')sndWipe(0);CT.ph='idle';tentOff();
  loAir();CT.a.copy(LO.air);CT.an.copy(LO.an);if(!first)track('lotion_pour',{n:LO.n,w:Math.round(CT.w*100)});ctUI();S.dirty=true;}
function loSkip(){LO.t=-1;lotion.show(0);CT.w=1;cotton.setWet(1);ctUI();}
function loStep(dt){LO.t+=dt;const t=LO.t;CT.a.copy(LO.air);CT.an.copy(LO.an);CT.lift=1;CT.sq=0;CT.vt=1;CT.idle=0;CT.rot=0;
  CT.w=lerp(LO.w0,1,ss(.5,1.15,t));cotton.setWet(CT.w);if(t>=.44&&!LO.snd){LO.snd=1;sndPour();}
  if(t>=LO.T){LO.t=-1;lotion.show(0);ctUI();if(CT.demo>0)CT.demo=.3;}}
/* ボトル：画面の右上から来て、かたむけて注ぎ、もどって去る */
function loBottle(){const t=LO.t;if(t<0)return;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  _ma.set(0,0,1).applyQuaternion(cotton.g.quaternion);LO.tg.copy(cotton.g.position).addScaledVector(_ma,.0024);
  const e=ss(0,.42,t)*(1-ss(1.25,1.7,t));
  LO.tip.copy(LO.tg).addScaledVector(vUp,.012+(1-e)*.028).addScaledVector(vR,.0012+(1-e)*.034);
  _mb.copy(_tv).negate();_cm.makeBasis(vR,vUp,_mb);LO.q.setFromRotationMatrix(_cm);_mq.setFromAxisAngle(_mz,2.3*ss(.06,.44,t)*(1-ss(1.12,1.48,t)));
  lotion.g.quaternion.copy(LO.q).multiply(_mq);lotion.g.position.copy(LO.tip);lotion.show(e>.005);
  lotion.flow(ss(.42,.52,t)*(1-ss(1.06,1.18,t)),LO.tip,LO.tg);}
/* --- C シートマスク --- */
/* 顔ぜんぶのシートマスク（2026-12-15、作者の希望「ケアのパックが鼻しかできないので、顔全体に」。枝 hanakakusen-facemask）
   形は、お客さまの顔の網から作る（faceSheet）：おでこ（髪の生えぎわ・ターバンのふちの手前まで）〜あご、横はほおの外まで。目・口・鼻の穴は切りぬき（本物のシートマスクと同じ）。
   正面から見た肌の高さ（いちばん手前の三角形）にそわせる。顔の網が読めないときは、前の鼻だけのシート（boot で作ったもの）のまま */
let MKF=null,mask0=null;
function faceSheet(){const L=faceL();if(!L||!P||!T)return null;if(MKF&&MKF.key===P.base&&MKF.tb===TBQ)return MKF;
  const I=T.index,B=P.base,N=P.A.normal,aE=P.A.aEye,aR=P.A.aReg,aL=P.A.aLip,f=noseC(),yT=L.tr-.003,yB=L.pg-.02,cy=(yT+yB)/2,cz=f.c.z,W=.17,H=(yT-yB)+.012;
  /* 正面から見た三角形を 2mm のます目に分ける */
  const CS=.002,GX=Math.ceil(W/CS)+2,GY=Math.ceil(H/CS)+2,cells=Array.from({length:GX*GY},()=>[]),x0=-W/2-CS,y0=cy-H/2-CS;
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(N[a+2]+N[b+2]+N[c+2]<-.6)continue;
    const xs=[B[a],B[b],B[c]],ys=[B[a+1],B[b+1],B[c+1]];if(Math.max(...xs)<x0||Math.min(...xs)>-x0||Math.max(...ys)<y0||Math.min(...ys)>y0+GY*CS)continue;
    const i0=Math.max(0,Math.floor((Math.min(...xs)-x0)/CS)),i1=Math.min(GX-1,Math.floor((Math.max(...xs)-x0)/CS)),j0=Math.max(0,Math.floor((Math.min(...ys)-y0)/CS)),j1=Math.min(GY-1,Math.floor((Math.max(...ys)-y0)/CS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)cells[j*GX+i].push(t);}
  const hit=(x,y)=>{const i=Math.floor((x-x0)/CS),j=Math.floor((y-y0)/CS);if(i<0||j<0||i>=GX||j>=GY)return null;let bz=-1e9,bt=-1;
    for(const t of cells[j*GX+i]){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=B[a],ay=B[a+1],bx=B[b],by=B[b+1],cx=B[c],cyy=B[c+1],d=(bx-ax)*(cyy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-14)continue;
      const u=((x-ax)*(cyy-ay)-(cx-ax)*(y-ay))/d,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const z=B[a+2]*(1-u-v)+B[b+2]*u+B[c+2]*v;if(z>bz){bz=z;bt=t;}}
    return bt<0?null:{z:bz,t:bt};};
  /* 1mm ごとに、シートがのる所（1）か、のらない所（0）かを決める */
  const RS=.001,RW=Math.round(W/RS),RH=Math.round(H/RS),val=new Float32Array(RW*RH),hz=new Float32Array(RW*RH).fill(NaN),nzA=new Float32Array(RW*RH).fill(1),ny0=f.c.y;
  for(let j=0;j<RH;j++)for(let i=0;i<RW;i++){const X=(i+.5)*RS-W/2,Y=H/2-(j+.5)*RS,x=X,y=cy+Y,h=hit(x,y);if(!h)continue;hz[j*RW+i]=h.z-cz;
    const t=h.t,vs=[I[t],I[t+1],I[t+2]];let nx=0,nyv=0,nz=0,eye=1e9,lip=0,reg=0;for(const v of vs){nx+=N[v*3];nyv+=N[v*3+1];nz+=N[v*3+2];if(aE)eye=Math.min(eye,aE[v*3+1]);if(aL)lip=Math.max(lip,aL[v*3+1]);if(aR)reg=Math.max(reg,aR[v*4],aR[v*4+1],aR[v*4+2]);}
    const nl=Math.hypot(nx,nyv,nz)||1;nz/=nl;nyv/=nl;nzA[j*RW+i]=nz;
    if(nz<.34||Math.abs(x)>.082||y<yB+.002||reg>.01||!okHere(x,y,h.z))continue;
    if(eye<7.5)continue;   /* 目：まぶたのふちから 7.5mm（まつげにかからない大きさ） */
    if((x/(L.mw*1.2))**2+((y-L.my)/.0105)**2<1||lip>.05&&(x/(L.mw*1.3))**2+((y-L.my)/.013)**2<1)continue;   /* 口（だ円。くちびるの所がはみ出すときだけ、少し大きいだ円まで） */
    if(nyv<-.42&&Math.abs(x)<.024&&y<ny0&&y>L.my+.004)continue;   /* 鼻の下（鼻の穴）は切りぬく */
    val[j*RW+i]=1;}
  /* ふちをなめらかに（3mm の箱で2回ぼかして、半分で切る）。目・口の穴も丸くなる */
  const blur=(a,r)=>{const o=new Float32Array(a.length),q=new Float32Array(a.length);for(let j=0;j<RH;j++){let s2=0;for(let i=-r;i<=r;i++)s2+=a[j*RW+Math.max(0,Math.min(RW-1,i))];for(let i=0;i<RW;i++){q[j*RW+i]=s2/(2*r+1);s2+=a[j*RW+Math.min(RW-1,i+r+1)]-a[j*RW+Math.max(0,i-r)];}}
    for(let i=0;i<RW;i++){let s2=0;for(let j=-r;j<=r;j++)s2+=q[Math.max(0,Math.min(RH-1,j))*RW+i];for(let j=0;j<RH;j++){o[j*RW+i]=s2/(2*r+1);s2+=q[Math.min(RH-1,j+r+1)*RW+i]-q[Math.max(0,j-r)*RW+i];}}return o;};
  let sm=blur(blur(val,3),3);for(let k=0;k<sm.length;k++)sm[k]=sm[k]>.5?1:0;
  /* 小さなかけら（ほおの外のはしなど）は消す：いちばん大きいまとまりだけ残す */
  {const lab=new Int32Array(sm.length).fill(-1),sz=[];let id=0;for(let k=0;k<sm.length;k++){if(!sm[k]||lab[k]>=0)continue;const st=[k];lab[k]=id;let n=0;while(st.length){const q=st.pop();n++;const qi=q%RW,qj=(q/RW)|0;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=RW||jj>=RH)continue;const r=jj*RW+ii;if(sm[r]&&lab[r]<0){lab[r]=id;st.push(r);}}}sz.push(n);id++;}
    let big=0;for(let k=1;k<sz.length;k++)if(sz[k]>sz[big])big=k;for(let k=0;k<sm.length;k++)if(sm[k]&&lab[k]!==big)sm[k]=0;}
  /* ふちまでの距離（中が＋、外が−。m） */
  const dt=inside=>{const D=new Float32Array(sm.length);for(let k=0;k<sm.length;k++)D[k]=(sm[k]===1)===inside?1e9:0;const r2=Math.SQRT2;
    for(let j=0;j<RH;j++)for(let i=0;i<RW;i++){const k=j*RW+i;if(!D[k])continue;let m=D[k];if(i>0)m=Math.min(m,D[k-1]+1);if(j>0){m=Math.min(m,D[k-RW]+1);if(i>0)m=Math.min(m,D[k-RW-1]+r2);if(i<RW-1)m=Math.min(m,D[k-RW+1]+r2);}D[k]=m;}
    for(let j=RH-1;j>=0;j--)for(let i=RW-1;i>=0;i--){const k=j*RW+i;if(!D[k])continue;let m=D[k];if(i<RW-1)m=Math.min(m,D[k+1]+1);if(j<RH-1){m=Math.min(m,D[k+RW]+1);if(i<RW-1)m=Math.min(m,D[k+RW+1]+r2);if(i>0)m=Math.min(m,D[k+RW-1]+r2);}D[k]=m;}return D;};
  const Din=dt(true),Dout=dt(false),sd=new Float32Array(sm.length);for(let k=0;k<sm.length;k++)sd[k]=sm[k]?(Din[k]-.5)*RS:-(Dout[k]-.5)*RS;
  /* 肌の高さ：シートの格子の点ごとに。眉の上は毛の分だけ少し浮かせる */
  const hAt=(X,Y)=>{const i=Math.floor((X+W/2)/RS),j=Math.floor((H/2-Y)/RS);if(i<0||j<0||i>=RW||j>=RH)return null;let z=hz[j*RW+i];if(z!==z)return null;
    const k=j*RW+i,q=1-nzA[k],ax=Math.abs(X),bt=browTop(ax),y=cy+Y;z+=.0012*q+.004*q*q;   /* 横を向いた所ほど少し浮かせる（格子の点のあいだで肌の中に入らないように） */
    return bt>0&&y<bt-.003&&y>bt-.019?z+.0011*ss(bt-.019,bt-.014,y)*(1-ss(bt-.008,bt-.003,y)):z;};
  const NX=90,NY=Math.round(90*H/W),m=createMask(THREE,{W,H,NX,NY,sd:{w:RW,h:RH,d:sd},edgeY:ny0-cy});
  if(MKF&&MKF.mask){scene.remove(MKF.mask.g);}
  MKF={key:P.base,tb:TBQ,mask:m,c:new THREE.Vector3(0,cy,cz),hAt,yT,yB,cy};return MKF;}
/* シートを貼るあいだだけ、顔ぜんぶが見える所へ（はがし終えたら、もとの見え方へ。とちゅうで自分でカメラを動かしたら、そのまま） */
function mkFrame(F){MK.v0=null;if(V.flip||HV.mode==='ride')return;place();cam.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight-PANEL,v=new THREE.Vector3();let ok=true;
  for(const [x,y] of [[0,F.yT-.004],[0,F.yB+.006],[-.058,F.cy-.01],[.058,F.cy-.01]]){v.set(x,y,F.c.z).project(cam);const px=(v.x+1)/2*w,py=(1-v.y)/2*canvas.clientHeight;if(v.z>1||px<0||px>w||py<0||py>h){ok=false;break;}}
  if(ok)return;MK.v0={yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone(),roll:V.roll};
  const sp=(F.yT-F.yB)*1.12*canvas.clientHeight/Math.max(200,h),tg=new THREE.Vector3(0,F.cy-(canvas.clientHeight-h)/canvas.clientHeight*sp*.5,NOSE.z);
  camTo={yaw:0,pitch:0,span:sp,tgt:tg,t:0,roll:V.roll,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone(),roll:V.roll}};MK.v1={yaw:0,pitch:0,span:sp,tgt:tg.clone()};S.view='';for(const b of document.querySelectorAll('#views button'))b.classList.remove('on');S.dirty=true;}
function mkUnframe(){const a=MK.v0,b=MK.v1;MK.v0=null;if(!a||!b||camTo)return;if(Math.abs(V.yaw-b.yaw)>2||Math.abs(V.pitch-b.pitch)>2||Math.abs(V.span/V.zoom-b.span)>b.span*.06||V.tgt.distanceTo(b.tgt)>.004)return;
  camTo={yaw:a.yaw,pitch:a.pitch,span:a.span,tgt:a.tgt,t:0,roll:a.roll,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone(),roll:V.roll}};S.dirty=true;}
function mkApply(){if(!CT.on||MK.ph!=='idle'||CT.fin>=0||!mask)return;
  if(LO.t>=0)loSkip();CT.st=null;if(CT.ph==='wipe')sndWipe(0);CT.ph='idle';tentOff();
  let F=null;try{F=faceSheet();}catch(e){console.warn('角栓：顔ぜんぶのシートを作れなかったので、鼻だけのシートにします',e);F=null;}
  if(!mask0)mask0=mask;const want=F?F.mask:mask0;if(want!==mask){mask.g.visible=false;scene.remove(mask.g);mask=want;scene.add(mask.g);}
  if(F){MK.c.copy(F.c);mask.drape(F.hAt,.0004);}
  else{const f=noseC();MK.c.set(f.c.x,f.c.y+MK_Y,f.c.z);TB.hi=.03;TB.lo=-.045;tisPrep(MK.c,_mx,_my,_mz,.058);mask.drape(tisH);TB.hi=.012;TB.lo=-.02;}
  mask.g.position.copy(MK.c);mask.g.quaternion.identity();mask.g.scale.setScalar(1);mask.setOpacity(1);
  mask.seedBubbles(F?7+Math.floor(prnd()*3):4+Math.floor(prnd()*2),prnd);if(F)mkFrame(F);mask.setSoak(0);mask.shape(1);mask.g.visible=true;
  /* シートの下の毛穴：角栓はかくす（シートを突きぬけて見えないように）。はがれ目が通ったら出す */
  MK.under.length=0;for(const p of plugs.pores){const X=p.x-MK.c.x,Y=p.y-MK.c.y;if(!mask.inside(X,Y,.0004))continue;const u={p,X,Y,done:false,hid:null},q=p.plug;if(q&&!q.held&&!q.tug&&q.vis){q.vis=0;u.hid=q;}MK.under.push(u);}
  MK.free.length=0;for(const q of plugs.PL){if(!q.free||q.held||!q.p||!q.vis)continue;const X=q.p.x-MK.c.x,Y=q.p.y-MK.c.y;if(!mask.inside(X,Y,.0003))continue;q.vis=0;MK.free.push({q,X,done:false});}
  MK.wv.length=0;const B=P.base;for(const v of WET.idx)if(mask.inside(B[v*3]-MK.c.x,B[v*3+1]-MK.c.y,.0008))MK.wv.push(v);
  plugs.upload();MK.ph='in';MK.k=0;MK.t=0;MK.f=mask.X1;MK.al=0;MK.tab=0;MK.tabLast=-1;MK.auto=0;MK.air0=mask.air();MK.cleared=0;MK.n++;MK.st=null;
  paBody();sndPackOn();ctUI();track('mask_on',{n:MK.n,pct:Math.round(plugs.cooled()*100)});S.dirty=true;}
function mkPeelStart(auto){if(MK.ph==='on'){MK.ph='peel';MK.f=mask.X1-.003*ss(0,1,MK.tab);MK.al=Math.max(1,.9*ss(0,1,MK.tab));}if(auto){MK.auto=1;MK.st=null;}ctUI();}
function mkStep(dt){if(MK.ph==='idle'||!mask)return false;
  if(MK.ph==='in'){MK.k=Math.min(1,MK.k+dt/.55);mask.shape(1-ss(0,1,MK.k));if(MK.k>=1){MK.ph='on';MK.t=0;sndPackOn(1);}return true;}
  if(MK.ph==='on'||MK.ph==='peel'){MK.t+=dt;const sk=ss(0,16,MK.t);
    /* しみこむ：シートがすきとおっていく */MK.colT+=dt;if(MK.colT>.2){MK.colT=0;mask.setSoak(sk);if(!MK.dirty)mask.recolor();}
    /* シートの下の毛穴が、ゆっくり引きしまる（空気の下はおそい）。うるおいも、ゆっくりのる */
    const L=MK.cl;L.length=0;for(const u of MK.under){if(u.done)continue;L.push([u.p,MK_RATE*(1-.85*mask.airAt(u.X,u.Y))]);}plugs.soakCool(L,dt);moistAt(MK.wv,.1+.3*sk);if(HKIT&&HKIT.dotN&&HKIT.heal(null,1,dt/9))S.dirty=true;   /* シートマスクの下で、赤い点も9秒ほどで消える */
    MK.uiT+=dt;if(MK.uiT>.25){MK.uiT=0;careUI();if(plugs.cooled()>=CARE_DONE&&CT.fin===-1)careFinale();}
    if(!MK.cleared&&MK.air0>0&&mask.air()<.04){MK.cleared=1;track('mask_air',{sec:Math.round(MK.t)});}
    if(MK.ph==='on'){if(MK.t>1.2)MK.tab=Math.min(1,MK.tab+dt/.5);const tb=ss(0,1,MK.tab);if(MK.dirty||tb!==MK.tabLast){MK.dirty=0;MK.tabLast=tb;mask.shape(0,mask.X1-.003*tb,-1,.9*tb,.0018);}}   /* はし（画面の右）が少しめくれる：はがす所の合図 */
    else{if(MK.auto)MK.f-=dt*mask.PW/(mask.face?1.8:1.1);MK.al=Math.min(2.4,MK.al+dt*3);   /* はがれた所は、ページをめくるように折り返す（正面から見て、はがれた所の肌が見える） */
      for(const u of MK.under)if(!u.done&&u.X>MK.f+.0008){u.done=true;if(u.hid){u.hid.vis=1;u.hid=null;MK.up=1;}}
      for(const q of MK.free)if(!q.done&&q.X>MK.f){q.done=true;q.q.vis=1;MK.up=1;}
      if(MK.up){MK.up=0;plugs.upload();}
      MK.dirty=0;mask.shape(0,MK.f,-1,MK.al,mask.face?.007:.005);if(MK.f<=mask.X0-.002)mkAway();}
    return true;}
  if(MK.ph==='away'){MK.k=Math.min(1,MK.k+dt/.6);const e=ss(0,1,MK.k);mask.g.position.copy(MK.a0).addScaledVector(MK.ad,e);mask.setOpacity(1-ss(.3,1,MK.k));if(MK.k>=1)mkEnd();return true;}
  return false;}
/* はがし終えた：シートは手前へはなれて消える。シートの下の肌は、しっとりしたつや */
function mkAway(){for(const u of MK.under){u.done=true;if(u.hid){u.hid.vis=1;u.hid=null;}}for(const q of MK.free)q.q.vis=1;MK.free.length=0;plugs.upload();
  moistAt(MK.wv,.46);for(const v of MK.wv)WET.a[v]=Math.max(WET.a[v],.6);WET.mesh.geometry.attributes.aWet.needsUpdate=true;
  place();cam.getWorldDirection(_tv);vUp.setFromMatrixColumn(cam.matrixWorld,1);MK.a0.copy(mask.g.position);MK.ad.copy(_tv).multiplyScalar(-.03).addScaledVector(vUp,.012);
  MK.ph='away';MK.k=0;MK.st=null;MK.done++;sndPeel(0);sndPackOn(1);
  track('mask_peel',{sec:Math.round(MK.t),air:Math.round(mask.air()*100),auto:MK.auto?1:0,pct:Math.round(plugs.cooled()*100),n:MK.n});ctUI();}
function mkEnd(){mask.g.visible=false;MK.ph='idle';MK.st=null;mkUnframe();paBody();ctUI();careUI();if(CT.on&&plugs.cooled()>=CARE_DONE&&CT.fin===-1)careFinale();S.dirty=true;}
/* すぐにしまう（角栓をとる画面にもどる・結果へ行く） */
function mkClear(){MK.v0=null;if(MK.ph==='idle'||!mask)return;for(const u of MK.under){if(u.hid){u.hid.vis=1;u.hid=null;}}for(const q of MK.free)q.q.vis=1;MK.free.length=0;plugs.upload();
  if(MK.t>3)moistAt(MK.wv,.4);mask.g.visible=false;MK.ph='idle';MK.st=null;sndPeel(0);sndWipe(0);paBody();ctUI();S.dirty=true;}
/* シートの両はし（画面の上の点）：はがすはしは右 */
function mkEndPx(){place();mask.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3();return [mask.X0+.002,mask.X1-.002].map(X=>{mask.sample(X,mask.YE,v);v.applyMatrix4(mask.g.matrixWorld).project(cam);return [(v.x+1)/2*w,(1-v.y)/2*h];});}
function mkDown(id,x,y){if(MK.ph!=='on'&&MK.ph!=='peel')return;const e=mkEndPx(),R=e[1];
  if(MK.ph==='peel'||(MK.t>1.2&&Math.hypot(x-R[0],y-R[1])<64)){mkPeelStart(false);MK.auto=0;MK.st={id,mode:'peel',x,y,L:e[0],R};return;}
  const h=hitAt(x,y);MK.st={id,mode:'sm',x,y,h};if(h){const X=h.p.x-MK.c.x,Y=h.p.y-MK.c.y;for(const b of mask.bubbles){if(b.h>0&&Math.hypot(X-b.X,Y-b.Y)<b.r){b.h*=.75;MK.dirty=1;}}}}
function mkMove(id,x,y){const st=MK.st;if(!st||st.id!==id)return;
  if(st.mode==='peel'){const dx=x-st.x,dy=y-st.y;st.x=x;st.y=y;const ux=st.L[0]-st.R[0],uy=st.L[1]-st.R[1],l=Math.hypot(ux,uy)||1,pr=(dx*ux+dy*uy)/l;if(pr>0){MK.f-=pr*((mask.X1-mask.X0-.004)/l);sndPeel(Math.min(9,pr*.7));}return;}
  if(Math.hypot(x-st.x,y-st.y)<.35)return;const h=hitAt(x,y);st.x=x;st.y=y;if(!h){st.h=null;sndWipe(0);return;}
  if(st.h){const X=h.p.x-MK.c.x,Y=h.p.y-MK.c.y,dX=h.p.x-st.h.p.x,dY=h.p.y-st.h.p.y,dl=Math.hypot(dX,dY);if(dl>1e-5){mkSmooth(X,Y,dX,dY,dl);sndWipe(Math.min(7,dl*1000*1.4));}}st.h=h;}
/* なぞる：指の近くの空気を、なぞった向きへ押しながら、小さくする。ふちから出るか、小さくなると消える（「ぷちゅ」） */
function mkSmooth(X,Y,dX,dY,dl){for(const b of mask.bubbles){if(b.h<=0)continue;const R=b.r*2.4+.002,d=Math.hypot(X-b.X,Y-b.Y);if(d>R)continue;const f=1-ss(b.r*.5,R,d);
    b.X+=dX*.6*f;b.Y+=dY*.6*f;b.h*=Math.exp(-dl*f*240);MK.dirty=1;
    if(!mask.inside(b.X,b.Y,.001)||b.h<.00012){b.h=0;sndPop(.85);if(navigator.vibrate)try{navigator.vibrate(4);}catch(e){}}}}
function mkUp(id){if(MK.st&&MK.st.id===id){MK.st=null;sndWipe(0);sndPeel(0);}}
/* 右上の「化粧水」「シートマスク」 */
function ctUI(){const b=$('#mskBtn'),l=$('#lotBtn');if(!b||!l)return;const on=MK.ph!=='idle',t=on?'はがす':'シートマスク',s=b.querySelector('span');b.classList.toggle('on',on);if(s&&s.dataset.t!==t){s.dataset.t=t;s.textContent=t;}
  l.disabled=on;l.classList.toggle('low',!on&&LO.t<0&&CT.on&&CT.w<.3);}
$('#lotBtn').addEventListener('click',()=>{if(G.ph!=='care'||CT.fin>=0||MK.ph!=='idle'||LO.t>=0)return;lotionPour(false);});
$('#mskBtn').addEventListener('click',()=>{if(G.ph!=='care'||CT.fin>=0)return;if(MK.ph==='idle')mkApply();else if(MK.ph==='on'||MK.ph==='peel')mkPeelStart(true);});
/* 注ぐ音：細い水の「とぽぽ」（雑音を帯にしぼって、こまかくゆらす） */
function sndPour(){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,s=C.createBufferSource(),f=C.createBiquadFilter(),h=C.createGain(),m=C.createGain(),lf=C.createOscillator(),lg=C.createGain();s.buffer=noiseBuf();s.loop=true;f.type='bandpass';f.frequency.value=1300;f.Q.value=1.1;
  m.gain.value=1;lf.frequency.value=13;lg.gain.value=.4;lf.connect(lg).connect(m.gain);h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.035,t+.08);h.gain.setValueAtTime(.035,t+.55);h.gain.exponentialRampToValueAtTime(.0001,t+.78);
  s.connect(f).connect(h).connect(m).connect(AU.out);s.start(t,Math.random()*.3);s.stop(t+.8);lf.start(t);lf.stop(t+.8);}
/* 音：たたく＝ぬれた綿の、こもった「トン」。ひんやり＝ほんの小さな、澄んだしずくの音と、うすい冷たい息。やったー＝澄んだ和音（高い音は小さく・短く） */
function noiseBuf(){if(AU.nb)return AU.nb;const C=AU.ctx,n=Math.floor(C.sampleRate*.5),b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return AU.nb=b;}
function sndPat(){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.setValueAtTime(150+Math.random()*25,t);o.frequency.exponentialRampToValueAtTime(70,t+.06);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.1);
  const s=C.createBufferSource(),f=C.createBiquadFilter(),h=C.createGain();s.buffer=noiseBuf();f.type='lowpass';f.frequency.value=900;h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.07,t+.004);h.gain.exponentialRampToValueAtTime(.0001,t+.05);s.connect(f).connect(h).connect(AU.out);s.start(t,Math.random()*.4);s.stop(t+.06);}
function sndCool(){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime+.03,o=C.createOscillator(),g=C.createGain();o.type='sine';const f0=2300+Math.random()*700;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*1.18,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.022,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(AU.out);o.start(t);o.stop(t+.24);
  const s=C.createBufferSource(),f=C.createBiquadFilter(),h=C.createGain();s.buffer=noiseBuf();f.type='bandpass';f.frequency.value=5200;f.Q.value=1.4;h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.012,t+.03);h.gain.exponentialRampToValueAtTime(.0001,t+.2);s.connect(f).connect(h).connect(AU.out);s.start(t,Math.random()*.25);s.stop(t+.22);}
function sndYatta(){if(!AU.ctx||!S.sound)return;const C=AU.ctx,t=C.currentTime;[[523.25,0,.06],[659.25,.07,.05],[783.99,.14,.05],[1046.5,.22,.045],[1318.5,.3,.03]].forEach(([fq,d,a])=>{const o=C.createOscillator(),g=C.createGain();o.type='sine';o.frequency.value=fq;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(a,t+d+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d+1.5);o.connect(g).connect(AU.out);o.start(t+d);o.stop(t+d+1.6);});
  const s=C.createBufferSource(),f=C.createBiquadFilter(),h=C.createGain();s.buffer=noiseBuf();s.loop=true;f.type='highpass';f.frequency.value=6500;h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.014,t+.15);h.gain.exponentialRampToValueAtTime(.0001,t+.9);s.connect(f).connect(h).connect(AU.out);s.start(t);s.stop(t+1);}
/* 角栓をとる画面にもどる（2026-12-04 朝、作者の希望）。引きしめた毛穴・つやはそのまま。また「仕上げる」で引きしめへ（新しく角栓をとった毛穴は、まだ引きしまっていない） */
function careBack(){if(G.ph!=='care'||CT.fin>=0)return;track('care_back',{sec:Math.round((S.t-CT.t0)*10)/10,pct:Math.round(plugs.cooled()*100),pats:CT.pats,wipe:Math.round(CT.wd*1000)});
  mkClear();if(LO.t>=0){LO.t=-1;lotion.show(0);}
  CT.on=false;CT.st=null;CT.hov=null;CT.ph='idle';cotton.setVis(0);tentOff();sndStop();document.body.classList.remove('cdone');renderer.toneMappingExposure=1.06;WET.U.uSwK.value=0;
  setPh('play');fit();if(!careKeep())setView('front');toolUI();S.dirty=true;}
$('#careBack').addEventListener('click',careBack);
$('#careCam').addEventListener('click',()=>{if(G.ph!=='care')return;CT.st=null;CT.demo=0;orbSet(!ORB.on);track('care_cam',{on:ORB.on?1:0});});
$('#careEnd').addEventListener('click',()=>{if(G.ph!=='care'||CT.fin>=0)return;const sec=Math.round((S.t-CT.t0)*10)/10;
  if(CT.fin===-2)track('care_result',{sec,more:Math.round((S.t-CT.t0-CT.tdone)*10)/10,pats:CT.pats,wipe:Math.round(CT.wd*1000)});else track('care_skip',{sec,pct:Math.round(plugs.cooled()*100),pats:CT.pats,wipe:Math.round(CT.wd*1000)});finish();});

/* ===== ヘラ（2026-12-05、技術試作1。枝 hanakakusen-hera。ご意見箱の整理 12-04 夜の B2-2「一気に出す道具」（ヘラ・スパチュラ、今回6人＋前回5人）と「ウォーターピーリング」（2人）から） =====
   平たいステンレスのヘラ（hera.js）を肌にそわせてすべらせると、刃先が通った所の角栓が、まとめて押し出されて、刃の上にすくわれてたまっていく。
   - 刃は、すべらせる向きに刃先が向く（手もと＝柄は、うしろからついてくる。HR.hd。引かれる台車のように、動いた分だけ向きが変わる）。刃先を前にして進んだときだけ、こそげる（lead）
   - 押しつけ方：置いてすぐは中くらい。ゆっくり・止めぎみに動かすと、ぐっと押しつける（HR.gt。指の広さ・圧が分かる端末では、それも）。速くはらうと、浮いて頭だけなでる。
     押しつけるほど、刃が寝て（HR.th）、肌が広く沈み（肌の式 pressGL を、まるい形・広め・浅めで使う。輪の形は切る）、白くなる。肌は進む向きへ少し引きずられる
   - 角栓：刃先の少し前（A0）に入った毛穴の角栓は、刃先が近づくにつれて押し出される（歯みがきのチューブを根元からしごくのと同じ。どこまで出るかは heraGain：押しつけ・かたさ・種類）。
     刃先が通りすぎたとき、根元まで出ていたら刃の上にすくう（plugs.hlift）。途中までなら、出ていた分だけ刃先でこそげとって刃にのせ、のこりは毛穴の中（plugs.hsnap。もう1回通ると、また出る）。
     はじめは「出た分だけ立ったまま残す」にしたが、刃が上を通るとき、立った角栓が刃を突き抜けて見えたのでやめた。
     白くてやわらかい＝弱い力で長く出きる／毛まじり＝毛ごと／かたい・大物＝1回では出きらず残りやすい。肌にねている角栓（プッシャーで出したもの）も、すくえる
   - 振動（ウォーターピーリング、HR.vib）：同じヘラの「振動」。刃がこまかくふるえ、刃先から水のしぶき、通った所がぬれて光る。弱い力でも出やすい（かたいものも）。音はジー
   - たまった分は、右上の「見る」で見せ場へ（ティッシュ・パックと同じ：回す・寄る SV、アルバム、しまう）。しまうと、刃はきれいになる
   得点・残りの数・時間は足していない。カメラは動かさない。遊んでいるあいだの文字もなし（右上の小さな札だけ） */
const OFF_H=40,HR_TRAIL=.007,HR_A0=.0017;
/* 出るための「ゆっくり」（技術試作2、2026-12-05 夕。作者の「わりと速く『さっ』とやってもポロポロ取れる。本物は圧迫して、ゆっくりやって、はじめて取れる」から）。
   肌の上の速さ（m/秒）が lo より遅いと出る・hi より速いとほとんど出ない（HR.E。押しつけ HR.P とは別に持つので、肌の沈み・刃のねかた・音は前のまま）。
   ゆっくり（lo より遅い）なら HR.E＝1 で、出る量は前と同じ。前は「12〜40mm/秒より遅いとゆっくり」で、押しつけの土台 0.5 があったので、40〜50mm/秒（ふつうになぞる速さ、約300px/秒）でも出ていた。
   手ざわりは作者が触って決める：確認用の画面（本番以外）だけ「調整」の「ヘラの取れやすさ」で切りかえ（スマホに kakusen_hera_gate3、#hg=0〜3 でも。0 さらにゆるめ・1 ゆるめ・2 ふつう（標準）・3 きびしい）。本番はいつも HR_G0。
   技術試作3（2026-12-05 夜、作者の「ふつうでも取りにくい。ゆるめよりもう少しゆるいのが、ふつうくらい」）：さらにゆるめ（12〜30mm/秒、番号3）を足して標準に。番号は 0 ゆるめ・1 ふつう・2 きびしい・3 さらにゆるめ（並びの見た目は ゆるい順）
   振動の境目は作者に聞いている（「振動の境目」同じ｜ゆるい｜関係なし。本番は HR_V0） */
const HR_GATES=[[.005,.015],[.004,.0125],[.003,.01],[.0025,.008]],HR_G0=2,HR_VGK=[1,1.6,0],HR_V0=1;
let HR_G=HR_G0,HR_VG=HR_V0;
{const g=LOCAL&&HP.has('hg')?+HP.get('hg'):store.get('kakusen_hera_gate3',HR_G0),v=LOCAL&&HP.has('hvg')?+HP.get('hvg'):store.get('kakusen_hera_vg',HR_V0);if(g>=0&&g<4)HR_G=g|0;if(v>=0&&v<3)HR_VG=v|0;}
function heraGateT(spd){const [lo,hi]=HR_GATES[HR_G];if(!HR.vib)return 1-ss(lo,hi,spd);const k=HR_VGK[HR_VG];return k?1-ss(lo*k,hi*k,spd):1;}   /* 指から刃先までの px（道具の位置のつまみが効く）・柄がついてくる長さ・刃先の前で押し出しがはじまる長さ */
const HR={mode:false,vib:store.get('kakusen_hera_vib',0)?1:0,ph:'idle',k:0,has:false,ok:false,live:false,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),lp:new THREE.Vector3(),vs:new THREE.Vector3(),
  hd:new THREE.Vector3(1,0,0),f:new THREE.Vector3(),ey:new THREE.Vector3(),P:0,E:0,gt:0,fb:0,was:false,al:1,s0:new THREE.Vector3(),a:0,v:0,dr:new THREE.Vector3(),th:.55,z:0,show:0,lift:1,lead:0,spd:0,wet:0,wetS:0,wd:0,
  items:[],seen:new Map(),gapH:new Array(13).fill(null),zE:0,shown:0,vibUsed:0,sc:1,sc1:1,p0:new THREE.Vector3(),q0:new THREE.Quaternion(),q1:new THREE.Quaternion(),ps:new THREE.Vector3(),a0:new THREE.Vector3(),ad:new THREE.Vector3(),th0:.5,shot:0,alb:0,vis:-1,hd0:new THREE.Vector3(1,0,0),yw:0,ywT:0,ywA:0};
let hstroke=null,hera=null;
const _ha=new THREE.Vector3(),_hb=new THREE.Vector3(),_hc=new THREE.Vector3(),_hn=new THREE.Vector3(),_hx=new THREE.Vector3(),_hy=new THREE.Vector3(),_hq=new THREE.Quaternion(),_hm=new THREE.Matrix4();
function heraAim(x,y,type){if(type!=='mouse'&&HV.mode==='op')return gripAim(x,y);return hitAt(x+(type==='mouse'?0:ofX('H')),y+(type==='mouse'?0:ofY('H')));}
/* 施術者の視点：指＝柄の持つ所（2026-12-06、作者の「指とヘラが近い。指で柄（持つ所）を動かす感じにしたい」から）。
   施術者の視点では柄はいつも画面の下なので、刃先を指の真上、柄の「刃先から HR_GRIP」の長さの分だけ上に置く（ふつうの寄りで 390px 幅なら約 120px、320px なら約 100px。寄るほど長い）。
   2026-12-12：道具の位置のつまみが効く（12-10 の帯の「道具の位置」と同じ値）。はじめの長さ（ofs('H')＝40px）より短くするときは割合で縮め、長くするときはほかの道具と同じ px だけ足す（いちばん遠くで ＋70px）。
   向き（左上・右上）は使わない（柄はいつも画面の下なので、指はまっすぐ下）。
   画面の下のはし（帯の上）に指が近づくと、届かなくならないように、指と刃先の間をだんだん縮める（いちばん下で 36px） */
const HR_GRIP=.034,GO={x:0,y:-120};
function gripLen(p){const D=cam.position.distanceTo(p),h=canvas.clientHeight||1;return HR_GRIP*.45*h/(2*D*Math.tan(cam.fov*Math.PI/360));}
function gripL(p){const g=gripLen(p),o=ofs('H'),b=OBASE.H;return o<=b?g*o/b:g+(o-b);}
function gripAim(x,y){place();const B=canvas.clientHeight-PANEL,L=Math.max(40,gripL(HR.has?HR.c:NOSE)),f=ss(B-L*1.25,B-6,y),m=1-f*(1-Math.min(1,36/L));GO.x=0;GO.y=-L*m;return hitAt(x,y-L*m);}
/* はじめの柄の向き：画面の右下（手もと）へ、肌の面にそって */
function heraHome(n,out){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);out.copy(vR).multiplyScalar(.5*HSX()).addScaledVector(vUp,-.86);out.addScaledVector(n,-out.dot(n));if(out.lengthSq()<1e-8)out.set(1,0,0).addScaledVector(n,-n.x);return out.normalize();}
/* 刃先の線の上（まんなかから Y）の、刃先と肌のすきま（m）。もとの形の肌（沈む前）で見る：まっすぐな刃先を丸い鼻に当てると、両はしは肌からはなれる。押しつけるほど（沈みの深さ HR.a）、当たる幅が広がる。
   沈んだあとの肌で見ると、沈みはまんなかが深い丸い形なので、刃先が沈みのふちにのって、まんなかが浮いたことになり、何も出なかった（2026-12-05、小鼻の大物で） */
function heraGap(Y){const W=hera.W*.96,f=clamp((Y/W+.5)*12,0,11.999),i=Math.floor(f),a=HR.gapH[i],b=HR.gapH[i+1];if(a===null&&b===null)return 1;const h=a===null?b:b===null?a:a+(b-a)*(f-i);return Math.max(0,HR.zE-h-HR.a*.8);}
/* この1回で、どこまで出るか（外に出た割合 0〜1）。wc＝刃先が肌に当たっている具合 */
function heraGain(q,wc){const vb=HR.vib,going=q.e>q.e0+.04,Pe=HR.P*wc*HR.E*(vb?1.2:1),th=(.16+.5*q.hard)*(q.stub?.9:1)*(going?.75:1)*(vb?.6:1),kk=q.kind==='soft'?3.2:q.big?.8:2.2,jit=.85+.3*((q.seed*97.13)%1);
  const e=Math.min(1,q.e+clamp((Pe-th)*kk*jit,0,1.4));return e>.93?1:e;}
/* 刃の上にのせる */
function heraTake(q,p,Y,piece){const W2=hera.W/2,L=S.look,hs=lerp(.6,1.3,L.size),by=clamp(Y,-W2+.0012,W2-.0012)+(Math.random()-.5)*.0007,lv=hera.level(.0016,by),soft=q.kind==='soft';
  const bx=.0007+Math.random()*.0013+Math.min(lv,.001)*2.4,up=hera.level(bx,by)*.8+q.r*hs*.8;
  hera.deposit(bx+.0003,by,q.r*hs*(soft?1.5:1.1),soft?.0013:.001,.0009);
  HR.items.push({q,bx,by,up,ang:(Math.random()-.5)*(soft?3:2.7),sg:Math.random()<.5?-1:1,t:0,fx:p.x+p.nx*q.L*.5,fy:p.y+p.ny*q.L*.5,fz:p.z+p.nz*q.L*.5});
  if(SNEW)SX.shot(piece?(q.hard>.5?'puchi':'nuchi'):soft?'nupo':(q.big||q.hard>.5)?'puchi':'nuchi',(piece?.3:.55)+.25*Math.random(),.04);else if(piece)sndTick(.6);else sndPop(clamp((q.r-.00013)/.00028,0,1)*.6);S.pop=S.t;}
/* 刃の上の角栓を置く（毎コマ）。sc＝ヘラの大きさ（見せ場で寄った分も） */
function heraItems(dt,sc){if(!HR.items.length)return;const sz=lerp(.8,1.15,S.look.size),vis=hera.g.visible?1:0;
  for(const it of HR.items){const q=it.q;q.vis=vis;if(!vis)continue;hera.top(it.bx,it.by,it.up,_ha,_hn,_hx,_hy);const Lw=q.L*sz*sc;
    _hb.copy(_hx).multiplyScalar(Math.cos(it.ang)).addScaledVector(_hy,Math.sin(it.ang));_hc.crossVectors(_hn,_hb).multiplyScalar(it.sg);_ha.addScaledVector(_hb,-Lw*.15);
    if(it.t<1){it.t=Math.min(1,it.t+dt/.14);const e=ss(0,1,it.t);_ha.set(lerp(it.fx,_ha.x,e),lerp(it.fy,_ha.y,e),lerp(it.fz,_ha.z,e));}
    q.at={x:_ha.x,y:_ha.y,z:_ha.z,nx:_hb.x,ny:_hb.y,nz:_hb.z};q.tx=_hc.x;q.ty=_hc.y;q.tz=_hc.z;q.ph=0;q.e=1;q.Ld=q.L*sc;q.rs=sc;q.kd=Math.min(q.kap,260)/sc;}
  plugs.upload();}
function heraHide(){if(hera.g.visible){hera.g.visible=false;if(HR.items.length){for(const it of HR.items)it.q.vis=0;plugs.upload();}}HR.ok=false;}
/* --- ヘラが肌にめりこまないように（2026-12-06、作者の声：ヘラ目線で、眉に近い鼻すじの上で、刃が肌に埋まる・柄（首）が肌に刺さって刃が立ち、刃の裏がこちらを向く）。
   原因：刃の下の肌を「刃先のまわり 15mm」「高さ +4mm まで」しか見ておらず、刃のうしろと柄（刃先から 3〜9cm）は見ていなかった。
   いま：ヘラの下の面の点（hera.pts、刃 21・柄 27）を、正面から見た肌の地図（ZF）とくらべ、入らない角度までヘラを起こす（いちばん 69°）。
   起こすと刃の裏がカメラに向く（正面・施術者）、69°でも入る、ときは、柄の向きを肌の面の中で横へ回す（HR.yw、なめらかに）。ヘラ目線はカメラのほうを上げる（rideStep）。
   2026-12-12：#opview のときだけ（ふつうの人の絵は今の本番のまま） */
const HR_THMAX=1.2,HR_YAWS=[.3,.6,.9,1.2,1.57,1.9],_zX=new THREE.Vector3(),_zY=new THREE.Vector3(),_zp=new THREE.Vector3(),_zb=new THREE.Vector3(),_zh=new THREE.Vector3(),_zv=new THREE.Vector3();
/* その姿勢のヘラが、いちばん深く肌に入っている量（m）。0 以下なら入っていない。刃の先のほう（刃先から 1cm まで）は、押して沈んだ肌の分だけ入ってよい */
function fitDef(base,n,hd,th){_zX.copy(hd).addScaledVector(n,-hd.dot(n)).normalize();_zY.crossVectors(n,_zX);const c=Math.cos(th),s=Math.sin(th);let worst=-1;
  for(const q of hera.pts){const x=q[0],z=q[2];_zp.copy(base).addScaledVector(_zX,x*c-z*s).addScaledVector(_zY,q[1]).addScaledVector(n,x*s+z*c);
    const zz=zfAt(_zp.x,_zp.y);if(zz<-.5)continue;const d=zz+(q[3]===0?-.0012:q[3]===1?.0001:.0004)-_zp.z;if(d>worst)worst=d;}
  return worst;}
/* 入らない、いちばん小さい起こす角度（th0 から thMax まで）。だめなら null */
function fitTh(base,n,hd,th0,thMax){if(fitDef(base,n,hd,th0)<=0)return th0;let lo=th0,hi=th0;while(hi<thMax){hi=Math.min(thMax,hi+.09);if(fitDef(base,n,hd,hi)<=0)break;lo=hi;}
  if(hi>=thMax&&fitDef(base,n,hd,thMax)>0)return null;for(let i=0;i<4;i++){const m=(lo+hi)/2;if(fitDef(base,n,hd,m)<=0)hi=m;else lo=m;}return hi;}
/* この向きで、刃の上の面がカメラから見えるいちばん大きい起こす角度（ヘラ目線はカメラを上げるので、決まりの上限） */
function fitView(base,n,hd){if(HV.mode==='ride')return HR_THMAX;_zX.copy(hd).addScaledVector(n,-hd.dot(n)).normalize();_zv.subVectors(cam.position,base).normalize();const a=_zv.dot(_zX),b=_zv.dot(n);
  if(a<=.02)return HR_THMAX;return clamp(Math.atan2(b,a)-.14,.2,HR_THMAX);}
function heraFit(z,th,thc){if(!ZF.z||HR.nofit){HR.ywT=0;return th;}const n=HR.n;_zb.copy(HR.c).addScaledVector(n,z);
  /* 見る向きによっては（施術者の視点で、鼻の下のほう・小鼻のわきなど）、ふだんの起こす角度でも刃の裏が見える。刃の下が肌に当たらない（thc）かぎり、見える角度まで寝かせる */
  {const lv=fitView(_zb,n,HR.hd);if(th>lv)th=Math.max(thc,lv);}
  let use=fitTh(_zb,n,HR.hd,th,HR_THMAX);if(use===null)use=HR_THMAX;
  /* 向きの行き先（HR.ywT）：回さない向き（HR.hd0）から近い順にためして、見える角度で入らない最初の向き。回していた向きにもどるときは少し余裕をみる */
  const th0=lerp(.64,.38,HR.P);let pick=null,bestD=1e9,bestA=0;const sg=HR.ywT<0?-1:1;
  for(const a of [0,...HR_YAWS.flatMap(v=>[v*sg,-v*sg])]){_zh.copy(HR.hd0);if(a)_zh.applyAxisAngle(n,a);const lim=fitView(_zb,n,_zh)-(a===0&&HR.ywT!==0?.08:0);
    const t=fitTh(_zb,n,_zh,Math.min(th0,lim),lim);if(t!==null){pick=a;break;}const d=fitDef(_zb,n,_zh,lim);if(d<bestD){bestD=d;bestA=a;}}
  HR.ywT=pick!==null?pick:bestA;HR.fitN=(HR.fitN||0)+(use>th+.01?1:0);return Math.max(th,use);}
/* 肌の上にのせる：刃先の線（13か所）の肌のいちばん高い所に刃先をのせ、刃の下の面が肌に当たるなら、そのぶん刃を起こす */
function heraPose(on){const W=hera.W;PR.c.copy(HR.c);PR.n.copy(HR.n);let z=-1e9,zc=null;
  /* 1回目：沈む前の肌で、刃先の線の高さ（当たっている幅を見るため） */
  {const pc=PU.uPrC.value,w0=pc.w;pc.w=0;surfPrep(HR.hd);pc.w=w0;let m=-1e9;for(let i=0;i<13;i++){const h=surfH(0,(i/12-.5)*W*.96);HR.gapH[i]=h;if(h!==null&&h>m)m=h;}HR.zE=m<-1e8?0:m;}
  /* 2回目：いまの肌（沈んだあと）の上に、刃先をのせる。まんなかの沈みの底にのせ、沈みのふちには 0.3mm まで食いこませる（ふちにのせると、まんなかが浮いて見える） */
  surfPrep(HR.hd);for(let i=0;i<13;i++){const h=surfH(0,(i/12-.5)*W*.96);if(h===null)continue;if(h>z)z=h;if(i===6)zc=h;}if(z<-1e8)z=-HR.a*.4;if(zc!==null)z=Math.max(zc,z-.0003);z-=.00005;
  let th=lerp(.64,.38,HR.P),thc=.1;for(const x of [.003,.006,.01,.015,.021,.028])for(const yk of [-.4,0,.4]){const h=surfH(x,yk*W*(x<.012?1:.7));if(h===null)continue;const s=(h+.00016-z-hera.bow(x))/x;if(s>Math.sin(th))th=Math.asin(Math.min(.86,s));if(s>Math.sin(thc))thc=Math.asin(Math.min(.86,s));}
  /* 2026-12-06：刃のうしろ・首・柄が肌に入らないか（正面から見た肌の地図で、ヘラ全体を見る）。入るなら起こす。起こしても入る・起こすと刃の裏がこちらを向くなら、柄の向きを横へ回す（heraFit）。#opview のときだけ */
  if(OPVIEW_OK)th=heraFit(z,th,thc);
  if(!HR.ok){HR.z=z;HR.th=th;HR.ok=true;}else{HR.z+=(z-HR.z)*.5;HR.th+=(th-HR.th)*(OPVIEW_OK&&th>HR.th?.6:.3);}
  _ha.copy(HR.c).addScaledVector(HR.n,HR.z+HR.lift*.003);
  if(HR.vib){const j=on?.00005:.000028;_ha.addScaledVector(HR.hd,j*Math.sin(S.t*377)).addScaledVector(HR.ey,j*.6*Math.sin(S.t*311+1));}   /* 振動：刃がこまかくふるえる（0.05mm ほど） */
  hera.g.scale.setScalar(1);hera.place(_ha,HR.n,HR.hd,HR.th);hera.g.visible=true;}
/* 施術者・ヘラ目線の柄の向き（肌の面にそわせる）。施術者＝画面の下（カメラの下向き）、ヘラ目線＝CH.hd */
function heraLock(n,out){if(HV.mode==='ride')out.copy(CH.hd);else{vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);out.crossVectors(n,vR);if(out.dot(vUp)>0)out.negate();}   /* 肌の面の中で、画面の上でまっすぐ下に見える向き */out.addScaledVector(n,-out.dot(n));if(out.lengthSq()<1e-8)out.set(0,1,0).addScaledVector(n,-n.y);out.normalize();if(HV.mode==='ride')CH.hd.copy(out);return out;}
/* ヘラ目線：向きを回す（肌の外向きのまわりに） */
function rideTurn(a){if(!a)return;const n=CH.hit?CH.hit.n:HR.n;CH.hd.applyAxisAngle(n,a);S.dirty=true;}
/* ヘラ目線のカメラを、ヘラの刃先についていかせる（毎コマ。見せ場のあいだは止める） */
function rideStep(dt){if(!rideOn()||HR.ph!=='idle')return;const n=HR.has?HR.n:CH.hit.n,c=HR.has?HR.c:CH.hit.p;_ha.copy(CH.hd).addScaledVector(n,-CH.hd.dot(n)).normalize();
  const first=CH.ok===1,k=first?1:1-Math.exp(-dt*9);CH.ok=2;
  /* カメラの高さ：ヘラの起こす角度より 14°上にし、刃先からカメラまでの線が肌（眉の毛の分 2.5mm の余裕）に当たるなら、当たらなくなるまで上げる（88°まで）。使うのは CH.ee（なめらかに） */
  const D=rideD(),thD=HR.has&&hera&&hera.g.visible?HR.th*180/Math.PI:0;let e=clamp(Math.max(CH.el,thD+14),CH.el,88);
  _hc.copy(c).addScaledVector(n,.001);
  for(;e<88;e+=3){if(rideClear(_hc,n,e,D))break;}
  CH.ee=first?e:CH.ee+(e-CH.ee)*(1-Math.exp(-dt*(e>CH.ee?12:2.5)));if(CH.ee<CH.el)CH.ee=CH.el;
  const er=CH.ee*Math.PI/180;
  /* 刃先は画面の上のほう（見える所の上から CH.fy）、柄は画面の下へ（指のある所）。見る所（CH.tg）を柄の側へずらす */
  const hvv=Math.max(1,(canvas.clientHeight||1)-PANEL),Hw=2*D*Math.tan(cam.fov*Math.PI/360)*hvv/(canvas.clientHeight||1),sh=clamp((.5-CH.fy)*Hw/Math.max(.35,Math.sin(er)),.003,.03);
  _hb.copy(c).addScaledVector(_ha,sh).addScaledVector(n,.001);CH.tg.lerp(_hb,k);
  _hb.copy(_ha).multiplyScalar(Math.cos(er)).addScaledVector(n,Math.sin(er)).normalize();CH.dir.lerp(_hb,k).normalize();
  _hb.copy(_ha).negate();CH.up.lerp(_hb,k).normalize();S.dirty=true;}
/* ヘラ目線：刃先 p から、高さ e°（柄の側）・距離 D のカメラまでの線が、肌に当たらないか（眉の毛の分 2.5mm の余裕） */
function rideClear(p,n,e,D){const er=e*Math.PI/180;_zv.copy(_ha).multiplyScalar(Math.cos(er)).addScaledVector(n,Math.sin(er)).normalize();
  for(let i=1;i<=24;i++){const t=.004+D*(i/24)*(i/24);_zp.copy(p).addScaledVector(_zv,t);const zz=zfAt(_zp.x,_zp.y);if(zz>-.5&&_zp.z<zz+.0025)return false;}return true;}
/* ヘラ目線：進む向きにカメラがついていく（作者の「ヘラの進行方向に合わせてカメラも並行して追従」）。柄は、前の刃先から柄の向きへ RIDE_TRAIL の所を引きずる。
   まっすぐ前へ進むと向きは変わらず、横へ動かすと少しずつ進む向きへ回る。CH.fol＝0（固定）のときは回らない（作者がまだ決めていない。#opview のときだけ設定でくらべられる） */
const RIDE_TRAIL=.02;
function rideTrail(p0,p1,n){if(!CH.fol)return;_hb.copy(p0).addScaledVector(CH.hd,RIDE_TRAIL).sub(p1);_hb.addScaledVector(n,-_hb.dot(n));if(_hb.lengthSq()>1e-10)CH.hd.copy(_hb).normalize();}
/* ヘラ目線で指を動かした分：画面の上＝ヘラの進む向き、左右＝横。肌の面の上を動かして、肌にのせなおす */
function rideMove(h0,dx,dy){place();const D=cam.position.distanceTo(CH.tg),k=2*D*Math.tan(cam.fov*Math.PI/360)/Math.max(1,canvas.clientHeight)/Math.max(.35,Math.sin(CH.ee*Math.PI/180));
  const n=h0.n;_ha.copy(CH.hd).addScaledVector(n,-CH.hd.dot(n)).normalize();_hb.crossVectors(n,_ha);
  vR.setFromMatrixColumn(cam.matrixWorld,0);const sx=_hb.dot(vR)>=0?1:-1;
  _hc.copy(h0.p).addScaledVector(_ha,dy*k).addScaledVector(_hb,dx*k*sx).addScaledVector(n,.012);_hn.copy(n).negate();
  const h=hitRay(_hc,_hn);if(!h)return null;if(h.p.distanceTo(h0.p)>.01)return null;return {p:h.p,n:h.n};}
/* 視点をえらぶ（#hrView、#opview のときだけ）：正面・施術者・ヘラ目線 */
function hvSet(m){if(!OPVIEW_OK)return;if(m===HV.mode&&m!=='front')return;const was=HV.mode;
  if(m==='ride'){if(!hera||!HR.mode)return;blendStart();let h=null;if(HR.has)h={p:HR.c.clone(),n:HR.n.clone()};else{const w=canvas.clientWidth,hh=canvas.clientHeight;h=hitAt(w/2,Math.max(1,hh-PANEL)*.45)||hitRay(new THREE.Vector3(NOSE.x,NOSE.y,NOSE.z+.1),new THREE.Vector3(0,0,-1));}if(!h)return;
    CH.hit={p:h.p.clone(),n:h.n.clone()};CH.hd.set(0,1,-.25);CH.zoom=1;HV.mode='ride';CH.ok=1;hstroke=null;if(ORB.on)orbSet(0);rideStep(0);hvUI();track('hera_view',{to:m,from:was});S.dirty=true;return;}
  if(was==='ride'){blendStart();CH.ok=0;}HV.mode=m;setView(m==='op'?'op':'front');hvUI();track('hera_view',{to:m,from:was});S.dirty=true;}
function heraStep(dt){if(!hera)return false;const ms=hera.mistStep(dt);heraUI();
  if(HR.ph!=='idle')return heraShowStep(dt)||ms;
  if(HR.ywA){HR.hd.copy(HR.hd0);HR.ywA=0;}   /* 前のコマで、めりこまないように柄を横へ回した分（HR.yw）は、向きを決める前にもどす（回さない向き HR.hd0 から決めなおす） */
  const st=hstroke,tg=HR.mode&&G.ph==='play'?(st?st.hit:rideOn()&&CH.hit?CH.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(HR.mode&&st&&st.hit);   /* ヘラ目線では、指をはなしてもヘラはその場に残る */
  if(tg){HR.tc.copy(tg.p);HR.tn.copy(tg.n);if(!HR.has){HR.c.copy(HR.tc);HR.n.copy(HR.tn);HR.lp.copy(HR.c);HR.vs.set(0,0,0);heraHome(HR.n,HR.hd);if(HV.mode!=='front')heraLock(HR.n,HR.hd);HR.has=true;HR.yw=HR.ywT=0;HR.ok=false;HR.lift=1;}}
  if(!HR.has){if(HR.live){HR.live=false;tentOff();}heraSnd(false,0);return ms;}
  if(on&&!HR.was&&HR.c.distanceToSquared(HR.tc)>1e-6){HR.c.copy(HR.tc);HR.lp.copy(HR.tc);HR.vs.set(0,0,0);}   /* 前のなぞりの終わりから離れた所に置きなおしたら、刃はそこへ（すべって行かない） */
  const k=1-Math.exp(-dt*(on?22:34));HR.c.lerp(HR.tc,k);HR.n.lerp(HR.tn,k).normalize();
  _ha.subVectors(HR.c,HR.lp);const mv=_ha.length();if(dt>0){_hb.copy(_ha).divideScalar(dt);if(_hb.length()<1)HR.vs.lerp(_hb,.35);}
  /* 柄は、うしろからついてくる（前の刃先から HR_TRAIL うしろの点を、引きずる） */
  if(HV.mode!=='front')heraLock(HR.n,HR.hd);   /* 施術者・ヘラ目線：柄の向きは決まったまま（施術者＝画面の下、ヘラ目線＝CH.hd） */
  else{_hb.copy(HR.lp).addScaledVector(HR.hd,HR_TRAIL).sub(HR.c);_hb.addScaledVector(HR.n,-_hb.dot(HR.n));if(_hb.lengthSq()>1e-10)HR.hd.copy(_hb).normalize();
  /* 技術試作2：なぞりはじめに、指が 0.6mm 動いたら、柄をその反対へ向けなおす（刃先を進む向きへ）。柄がついてくるだけだと、向きがそろうまでに 7mm 進む要り、
     ゆっくりなぞると 2秒ほど何も出なかった（はじめの柄の向きと逆へなぞったとき・前のなぞりの終わりから離れた所に置きなおしたとき） */
  if(on&&!HR.was){HR.s0.copy(HR.tc);HR.al=0;}HR.was=on;
  if(on&&!HR.al){_hb.subVectors(HR.s0,HR.tc);_hb.addScaledVector(HR.n,-_hb.dot(HR.n));if(_hb.lengthSq()>3.6e-7){HR.hd.copy(_hb).normalize();HR.al=1;}}}
  /* めりこまないように柄を横へ回す（heraFit が決めた行き先 HR.ywT へ、なめらかに）。描くのも、こそげるのも回したあとの向き。#opview でなければ HR.ywT はいつも 0 */
  HR.hd0.copy(HR.hd);HR.yw+=(HR.ywT-HR.yw)*(1-Math.exp(-dt*7));if(Math.abs(HR.yw)<1e-3&&HR.ywT===0)HR.yw=0;if(HR.yw){HR.hd.applyAxisAngle(HR.n,HR.yw);HR.hd.addScaledVector(HR.n,-HR.hd.dot(HR.n)).normalize();HR.ywA=1;}
  HR.lp.copy(HR.c);HR.f.copy(HR.hd).negate();HR.ey.crossVectors(HR.n,HR.hd);
  const spd=HR.vs.length(),lead=spd>.002?clamp(HR.vs.dot(HR.f)/spd,0,1):0;HR.spd=spd;HR.lead=lead;
  /* 押しつけ */
  const slow=1-ss(.012,.04,spd),fast=ss(.05,.13,spd),fbT=on?fingerBoost(st):0;HR.fb+=(fbT-HR.fb)*(1-Math.exp(-dt*12));
  HR.gt=on?clamp(HR.gt+dt*(slow>.5?1.7+2*HR.fb:-1.3*fast-.15),0,1):0;
  const Pt=on?(.5+.5*Math.max(HR.gt,HR.fb))*(1-.45*fast):0;HR.P+=(Pt-HR.P)*(1-Math.exp(-dt*(Pt>HR.P?9:16)));
  /* 出るための「ゆっくり」：遅いあいだに 0.2秒ほどでたまり、速くすると 0.08秒ほどでぬける（止めて、ぐっと押してから、さっとはらっても、出るのははじめの少しだけ） */
  {const Et=on?heraGateT(spd):0;HR.E+=(Et-HR.E)*(1-Math.exp(-dt*(Et>HR.E?5:12)));}
  /* 肌の沈み（まるい形・広め）と、引きずり */
  {const tgD=on?(.00034+.00076*HR.P)*(HR.vib?1+.04*Math.sin(S.t*240):1):0,w=on?30:26,zt=on?.85:.4,h=dt/4;for(let i=0;i<4;i++){HR.v+=(w*w*(tgD-HR.a)-2*zt*w*HR.v)*h;HR.a+=HR.v*h;}
    _ha.copy(HR.vs).multiplyScalar(on?.02*lead:0);const L=_ha.length();if(L>.0007)_ha.multiplyScalar(.0007/L);HR.dr.lerp(_ha,1-Math.exp(-dt*(on?14:9)));
    const live=on||Math.abs(HR.a)>2e-6||Math.abs(HR.v)>2e-5||HR.dr.lengthSq()>1e-12,was=HR.live;HR.live=live;
    if(live){PU.uPrK.value=0;const o=.0011;PU.uPrC.value.set(HR.c.x+HR.f.x*o,HR.c.y+HR.f.y*o,HR.c.z+HR.f.z*o,.003+.0009*HR.P);PU.uPrD.value.set(HR.dr.x,HR.dr.y,HR.dr.z,HR.a);}   /* 沈みのまんなかは、刃先の少し前（刃にかくれず、押されて白くなるのが見えるように） */else{HR.a=HR.v=0;HR.dr.set(0,0,0);if(was)tentOff();}}
  const want=on?1:(tg?1:0);HR.show+=(want-HR.show)*(1-Math.exp(-dt*(want?30:10)));HR.lift+=((on?0:1)-HR.lift)*(1-Math.exp(-dt*20));
  if(HR.show>.02)heraPose(on);else{heraHide();if(!tg&&!HR.live){HR.has=false;HR.seen.clear();heraSnd(false,0);return ms;}}
  /* こそげる */
  let wet=0,wsoft=0;
  if(on&&hera.g.visible){const c=HR.c,f=HR.f,ey=HR.ey,n=HR.n,W2=hera.W/2-.0002;
    for(const q of plugs.PL){if(q.held||q.tug||(q.vis===0&&!(q.dp>0)))continue;const p=q.p,dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z,Y=dx*ey.x+dy*ey.y+dz*ey.z;if(Y>W2||Y<-W2)continue;
      const Z=dx*n.x+dy*n.y+dz*n.z;if(Z>.004||Z<-.006)continue;const X=dx*f.x+dy*f.y+dz*f.z;
      if(q.free){if(X<.0006&&X>-.0012&&lead>.25&&heraGap(Y)<.0012&&plugs.hscoop(q))heraTake(q,p,Y);continue;}
      if(p.plug!==q)continue;const A=q.kind==='soft'?HR_A0*1.7:HR_A0;let s=HR.seen.get(p);
      if(X>A||X<-.0012){if(s&&X<-.0012)HR.seen.delete(p);continue;}
      if(X>0){if(!s){if(lead<.3)continue;const wc=1-ss(.00035,.0011,heraGap(Y));if(wc<.15)continue;s={e0:q.e,eT:heraGain(q,wc)};HR.seen.set(p,s);}
        const d=plugs.hsqueeze(p,s.e0+(s.eT-s.e0)*ss(0,1,1-X/A));wet+=d;if(q.kind==='soft')wsoft+=d;}
      else{if(s){wet+=plugs.hsqueeze(p,s.eT);HR.seen.delete(p);}
        /* 刃先が通りすぎた：根元まで出ていたら、すくう。途中までなら、出ていた分（0.3mm より長いとき）だけ、こそげとる */
        if(lead>.25&&heraGap(Y)<.0011){if(q.e>=.999){if(plugs.hlift(p)){heraTake(q,p,Y);ui();}}else if(q.e*q.L>.0003){const pc=plugs.hsnap(p);if(pc)heraTake(pc,p,Y,true);}}}}
    /* 振動：水のしぶきと、ぬれた光 */
    if(HR.vib){HR.vibUsed=1;const nn=Math.min(6,Math.floor(dt*(110+spd*6500)+Math.random()));if(nn){_ha.copy(c).addScaledVector(n,HR.z+.00025);hera.spray(_ha,f,ey,n,nn);}
      HR.wd+=mv;if(HR.wd>.0014||!WET.on){HR.wd=0;WET.on=true;WET.mesh.visible=true;wetPat(c,.0052);}}}
  else if(!st&&HR.seen.size)HR.seen.clear();
  HR.wetS+=(Math.min(1,dt>0?wet/dt/.012:0)-HR.wetS)*(1-Math.exp(-dt*14));HR.wsS=(HR.wsS||0)+(Math.min(1,dt>0?wsoft/dt/.012:0)-(HR.wsS||0))*(1-Math.exp(-dt*12));
  heraSnd(on,clamp(spd/.035,0,1)*lead);heraItems(dt,1);
  return HR.live||HR.show>.02||on||ms;}
/* ヘラの音：すべらせているあいだ「ぬるーっ」（角栓が出ているほど大きく）、白い角栓が出ているあいだ「にゅるる」、振動のあいだ「ジー」（肌に当てているあいだだけ） */
function heraSnd(on,act){if(!SX.ready){if(!on&&HR.sndOn){HR.sndOn=0;sndWipe(0);}else if(on){HR.sndOn=1;sndWipe(Math.min(6,act*5));}return;}
  /* いつもの音のときも、ぬるーっ・ジーは鳴らす（前の音にないため）。前の音に調子を合わせて、少し控えめに。にゅるるは新しい音のときだけ */
  if(!on&&!HR.sndOn)return;HR.sndOn=on?1:0;const k=SNEW?1:.7;SX.level('nuruu',on?act*(.4+.6*HR.wetS)*k:0,HR.P);SX.level('nyuru',on&&SNEW?HR.wsS:0,act);SX.level('jii',on&&HR.vib?k:0,on?.4+.6*act:0);}
function setSnd(v){v=!!v;if(v===SNEW)return;SNEW=v;store.set('kakusen_snd',v?'new':'old');sndStop();HR.sndOn=0;SU.sndOn=0;sndKindUI();track('snd_kind',{kind:v?'new':'old'});}
function sndKindUI(){for(const b of document.querySelectorAll('#sndRow button'))b.classList.toggle('on',(b.dataset.snd==='new')===SNEW);}
/* --- 見せ場：たまった角栓を、カメラの前で見る（ティッシュ・パックと同じ。回す・寄る・アルバム） --- */
function heraSee(w){if(!hera||HR.ph!=='idle'||!HR.items.length||G.ph!=='play')return;hstroke=null;hover=null;if(ORB.on)orbSet(0);menuSet(false);heraSnd(false,0);HR.seen.clear();
  if(!HR.has||!hera.g.visible){const f=noseC();HR.c.copy(f.c);HR.n.copy(f.n);place();heraHome(HR.n,HR.hd);HR.ey.crossVectors(HR.n,HR.hd);HR.th=.5;hera.g.scale.setScalar(1);hera.place(_ha.copy(f.c).addScaledVector(f.n,.006),HR.n,HR.hd,.5);hera.g.visible=true;}
  HR.live=false;HR.a=HR.v=0;HR.dr.set(0,0,0);tentOff();HR.has=false;HR.show=0;HR.P=0;HR.E=0;HR.gt=0;
  HR.p0.copy(hera.g.position);HR.q0.copy(hera.g.quaternion);HR.th0=HR.th;HR.ph='fly';HR.k=0;HR.shot=0;HR.alb=0;if(!w){HR.shown++;track('hera_show',{n:HR.items.length,vib:HR.vib,times:HR.shown});}heraUI();S.dirty=true;}
/* 見せる場所：カメラと鼻のあいだ、画面の見える所のまんなか。刃の上の面をカメラへ、刃先を上・柄を下へ */
function heraShowPose(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.045,cam.position.distanceTo(HR.p0)*.5);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction;HR.ps.copy(cam.position).addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h;HR.sc1=Math.min(.8*visW/(hera.W*1.12),.52*visH/.016);
  _hx.copy(vUp).negate();_hn.copy(_tv).negate();_hy.crossVectors(_hn,_hx);_hm.makeBasis(_hx,_hy,_hn);HR.q1.setFromRotationMatrix(_hm);}
function heraShowStep(dt){const g=hera.g;
  if(HR.ph==='fly'){HR.k=Math.min(1,HR.k+dt/.95);const k=HR.k,e=ss(0,1,k),er=ss(.08,1,k);heraShowPose();
    _ha.copy(HR.p0).addScaledVector(HR.n,.012).lerp(HR.ps,.25);_hb.copy(HR.p0).lerp(_ha,e).lerp(_hc.copy(_ha).lerp(HR.ps,e),e);g.position.copy(_hb);g.quaternion.slerpQuaternions(HR.q0,HR.q1,er);
    HR.sc=lerp(1,HR.sc1,e);g.scale.setScalar(HR.sc);hera.showPose(e);heraItems(dt,HR.sc);if(k>=1){HR.ph='show';HR.k=0;svReset();SV.w=1;if(HR.wipeQ){HR.wipeQ=0;heraWipeStart();}}return true;}
  if(HR.ph==='show'){HR.k+=dt;heraShowPose();HR.sc=HR.sc1;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));
    const t=HR.k,wb=SV.w;_hq.setFromAxisAngle(_tx,Math.sin(t*.9)*.2*wb);_svq.copy(HR.q1).multiply(_hq);_hq.setFromAxisAngle(_ty,Math.sin(t*.7+.8)*.1*wb);_svq.multiply(_hq);
    hera.showPose(1);svApply(g,HR.ps,HR.sc,_hq.copy(_svq));heraItems(dt,HR.sc*SV.z);return true;}
  if(HR.ph==='wipe')return heraWipeStep(dt);
  if(HR.ph==='away'){HR.k=Math.min(1,HR.k+dt/.42);const e=ss(0,1,HR.k);g.position.copy(HR.a0).addScaledVector(HR.ad,e*e);heraItems(dt,g.scale.x);if(HR.k>=1){if(HR.items.length)heraPark();else heraClear();}return true;}
  return false;}
function heraAway(){if(HR.ph!=='show'&&HR.ph!=='fly')return;place();vUp.setFromMatrixColumn(cam.matrixWorld,1);const d=cam.position.distanceTo(hera.g.position),vh=2*d*Math.tan(cam.fov*Math.PI/360);HR.ph='away';HR.k=0;HR.a0.copy(hera.g.position);HR.ad.copy(vUp).multiplyScalar(-vh*1.1);S.dirty=true;}
/* 見たあとにしまう（技術試作3、2026-12-05 夜）：刃の上の角栓はそのまま（前はしまうときれいになっていた。きれいにするのは「拭く」） */
function heraPark(){svReset();if(hera){hera.g.visible=false;hera.g.scale.setScalar(1);hera.showPose(0);}for(const it of HR.items)it.q.vis=0;plugs.upload();HR.ph='idle';HR.has=false;HR.ok=false;HR.show=0;heraUI();S.dirty=true;}
/* ===== 拭く（技術試作3、2026-12-05 夜。作者の「ヘラがずっと汚いまま。拭き取りたい人も、拭いたものをじっくり見たい人もいる」から） =====
   「拭く」：刃が手前に来て（見るのと同じ）、ウェットティッシュが刃の上を横へなでる。通った所の角栓がティッシュにうつり、ペーストも消える。
   なで終えると、刃はさがり、ティッシュが裏返って見せ場へ（ふつうのティッシュと同じ：回す・寄る・アルバム・タップか「しまう」）。見せ場の途中で「拭く」を押しても同じ */
function heraWipe(){if(!hera||!tis||!HR.items.length||G.ph!=='play'||TS.ph!=='idle')return;
  if(HR.ph==='idle'){heraSee(1);HR.wipeQ=1;}else if(HR.ph==='fly')HR.wipeQ=1;else if(HR.ph==='show')heraWipeStart();else return;
  track('hera_wipe',{n:HR.items.length,from:HR.ph==='show'?'show':'play'});S.dirty=true;}
function heraWipeStart(){HR.ph='wipe';HR.k=0;HR.gk=0;HR.wn=0;HR.wp=null;showSync();TS.shot=0;TS.alb=0;TS.has=true;TS.dist=0;TS.sp=0;tis.clear();tis.drape(()=>0).shape(0);tis.g.visible=true;sndStop();S.dirty=true;}
function heraWipeStep(dt){const g=hera.g;HR.k=Math.min(1,HR.k+dt/1.1);const k=HR.k;heraShowPose();HR.sc=HR.sc1;hera.showPose(1);svApply(g,HR.ps,HR.sc,_hq.copy(HR.q1));g.updateMatrixWorld(true);
  const W2=hera.W/2,in_=ss(0,.18,k),sc=g.scale.x,ts=sc*.55,u=lerp(-1-tis.W*.55/hera.W,1+tis.W*.55/hera.W,ss(.1,.92,k)),by=u*W2;
  hera.top(.0016,clamp(by,-W2,W2),0,_ha,_hn,_hx,_hy);
  /* ティッシュ：刃の上の面にそって、刃の幅の向き（_hy）へなでる。はじめは上から下りてくる */
  _hc.crossVectors(_hn,_hy);_hm.makeBasis(_hy,_hc,_hn);tis.g.quaternion.setFromRotationMatrix(_hm);
  tis.g.position.copy(_ha).addScaledVector(_hy,(by-clamp(by,-W2,W2))*sc).addScaledVector(_hn,(.0009+(1-in_)*.006)*sc);tis.g.scale.setScalar(ts);
  /* 通った所の角栓を、ティッシュへうつす */
  const L=S.look,col=[],keep=[];for(const it of HR.items){if(in_>.6&&it.by<by){const q=it.q;
      const body=[0,1,2].map(i=>{const cr=[.97,.94,.82][i],ye=[.95,.83,.5][i],am=[.86,.64,.33][i];let v=lerp(cr,ye,L.col*.85);v=lerp(v,q.col[i],.1);return lerp(v,am,L.tint*.8);});
      if(q.kind==='soft'){const w=[.985,.97,.92],t=[.95,.86,.66];for(let i=0;i<3;i++)body[i]=lerp(w[i],t[i],L.tint*.3);}if(q.col.xm)for(let i=0;i<3;i++)body[i]=q.col[i];
      col.push({X:tis.RX*lerp(-.85,.55,Math.random()),Y:tis.RY*(Math.random()-.5)*1.4,ang:Math.PI+(Math.random()-.5)*.9,r:q.r*lerp(.6,1.3,L.size),L:q.L*lerp(.8,1.15,L.size),ox:q.ox*L.col,col:body,soft:q.kind==='soft'?1:0,hair:q.hair||null});
      plugs.drop(q);}else keep.push(it);}
  if(col.length){HR.items=keep;tis.add(col);HR.wn+=col.length;plugs.upload();heraUI();}
  if(in_>.6)tis.smear(.5,1,0);if(!HR.gk&&k>.6){HR.gk=1;hera.clearGunk();}
  heraItems(dt,sc);sndWipe(in_>.6&&k<.95?4:0);
  if(k>=1){sndWipe(0);for(const it of HR.items)plugs.drop(it.q);HR.items.length=0;
    /* 刃はさがり、ティッシュは裏返って見せ場へ */
    TS.p0.copy(tis.g.position);TS.q0.copy(tis.g.quaternion);TS.n0.copy(_hn);_tq.setFromAxisAngle(_tx,Math.PI/2);TS.qm.copy(TS.q0).multiply(_tq);TS.s0=ts;TS.ph='fly';TS.k=0;
    place();vUp.setFromMatrixColumn(cam.matrixWorld,1);const d=cam.position.distanceTo(g.position),vh=2*d*Math.tan(cam.fov*Math.PI/360);HR.ph='away';HR.k=0;HR.a0.copy(g.position);HR.ad.copy(vUp).multiplyScalar(-vh*1.1);heraUI();showSync();}
  return true;}
/* しまう：刃の上の角栓とペーストを消す（数えた数はそのまま） */
function heraClear(){svReset();for(const it of HR.items)plugs.drop(it.q);HR.items.length=0;HR.seen.clear();if(hera){hera.clearGunk();hera.g.visible=false;hera.g.scale.setScalar(1);hera.showPose(0);}HR.ph='idle';HR.has=false;HR.ok=false;HR.show=0;heraUI();S.dirty=true;}
/* 途中でやめる（仕上げる・もう一度・つめなおす）：すぐ片づける */
function heraKill(){hstroke=null;if(!hera)return;HR.wipeQ=0;if(HR.ph==='wipe'&&tis){tis.g.visible=false;tis.clear();TS.has=false;sndWipe(0);}if(HR.live){HR.live=false;HR.a=HR.v=0;HR.dr.set(0,0,0);tentOff();}heraSnd(false,0);hera.mistClear();heraClear();}
/* 右上の札（#hrBox）：ヘラを持っていて、見せていないあいだ。「ふつう｜振動」と「見る」（刃の上に角栓があるときだけ押せる） */
function heraUI(){const on=!!(HR.mode&&HR.ph==='idle'&&G.ph==='play'&&TS.ph==='idle');if(on!==HR.uiOn){HR.uiOn=on;document.body.classList.toggle('hridle',on);}
  if(OPVIEW_OK){const hd=!!(HR.mode&&G.ph==='play');if(hd!==HR.uiHeld){HR.uiHeld=hd;document.body.classList.toggle('hrheld',hd);fit();}}   /* 視点の列（#hrBar、#opview のときだけ）のぶん、顔を上へよける */const has=HR.items.length>0;if(has!==HR.uiHas){HR.uiHas=has;for(const id of ['#hrSee','#hrWipe']){const b=$(id);if(b)b.classList.toggle('has',has);}}
  if(HR.vib!==HR.uiVib){HR.uiVib=HR.vib;for(const b of document.querySelectorAll('#hrMode button'))b.classList.toggle('on',(b.dataset.v==='1')===!!HR.vib);if(hera)hera.setVibe(HR.vib);}tminiHr();}
function heraVib(v){v=v?1:0;if(v===HR.vib)return;HR.vib=v;store.set('kakusen_hera_vib',v);heraUI();if(SNEW&&v)SX.shot('putsu',.35);track('hera_vib',{on:v});S.dirty=true;}
function heraShotGrab(){if(!hera||HR.ph!=='show')return;const n=HR.items.length;
  if(!HR.shot&&HR.k>=.2){HR.shot=1;if(n>=(G.hrN||0)){freeCv(G.hrShot);G.hrShot=cropOf(hera.g,.0165,hera.W*1.3,1.04,540);G.hrN=n;}}
  if(!HR.alb&&HR.k>=.3){HR.alb=1;if(n)try{albumAdd(cropOf(hera.g,.0165,hera.W*1.3,1.06,480),{k:'hera',who:WHO});}catch(e){}}}

/* ===== 吸引器（2026-12-07、技術試作1。枝 hanakakusen-suction。ご意見箱でいちばん多い道具の声・22人。記録はプロジェクトの「角栓除去_吸引器_技術試作1.md」） =====
   先が丸い透明なノズル（suction.js）を肌に当てて、ゆっくり動かすと、ノズルの中の毛穴の角栓が吸い出されて、管の中へ消える。
   - 機械まかせで全部取れると、この作品の売りの操作感がなくなるので、ヘラと同じく「ゆっくり」のときだけ吸える（SU.E。肌の上の速さが SU_GATE の lo より遅いと 1・hi より速いと 0。
     止めて当てているのも「ゆっくり」）。ふつうになぞる速さ（40mm/秒）では、ほとんど吸えない
   - 1本を吸い出すのにかかる時間は、角栓の硬さ・種類で決まる（sucTime）。白くてやわらかい＝すぐ・大物＝長く当てる
   - 肌：いまの沈みの式を、まるい形（uPrK＝0）・マイナスの深さで使う＝ノズルの中の肌が吸いこまれてふくらむ（ピンセットで引っぱるときと同じ使い方。シェーダーは変えていない）
   - 吸われた角栓は、角栓の絵のまま（q.at で宙に置く）、管のまんなかの道（suc.path）をのぼって消える
   - 吸引器を持っていなければ、この処理は1行も回らない（sim）。赤くなる・得点・数字・時間制限は入れていない */
const SU_GATE=[.004,.012];
/* 吸う強さ（段4）：弱い｜ふつう｜強い（「調整」の「吸引器の強さ」、スマホに kakusen_suc_pw）。SU_PWK＝吸う速さ・ふくらみの高さ・音の倍率。
   強いときは、6割出た所で「スポッ」と一気に抜けて、管を速くのぼる（SU_POP）。強くても、ゆっくり当てないと吸えないのは同じ */
/* 2026-12-07 作者の希望：前の「強い」を新しい「ふつう」に。それより強いもの・弱めのものを足した。スポッと抜けるのはふつう・強い（SU_POP＝抜ける出具合、null＝抜けない）。スマホに覚える名前も変えた（前の値は読まない＝ふつうから） */
/* 2026-12-09（吸引器パワーアップ、作者の「超強力バージョン」）：4段目「最強」（SU_PW＝3）。当てた所の角栓が、硬いのも大物も一気に（スポッと抜けるのは3割出た所）。
   ノズルの中はふちまで同じ強さ（wc＝1）、肌にねている角栓はノズルのまわり（1.5倍）まで吸いこむ、ゆっくりの決まりは少しゆるく（SU_G3）。肌は深く吸いこまれ、本体がふるえ、音は低く太い */
const SU_PWK=[[1.15,1.12,1.05],[1.7,1.32,1.25],[2.6,1.5,1.4],[6.5,1.85,1.75]],SU_POPS=[null,.6,.45,.28],SU_G3=[.007,.02];let SU_PW=1;
/* 当てつづけたときの硬い・埋まった角栓（2026-12-08 夜、作者の「止まって吸っているのに吸えない角栓がある」から）。
   前は、硬い角栓は「当てるたびに1/3」で、吸引器は当てたままなので1/3で止まっていた。いまは当てたまま ra ミリ秒ごとに次の1/3（ゴリッ）。
   弱い：硬い角栓・大物は SU_CAP0 まで出たところで止まる（吸えない。強さを上げると吸える＝本物のよう）。ふつう：硬いのも約3秒で出る。強い：約1.5秒 */
const SU_HO=[{ra:0,dk:.5},{ra:900,dk:1},{ra:420,dk:1.8},{ra:130,dk:4.5}],SU_CAP0=.42;
{const v=LOCAL&&HP.has('sp')?+HP.get('sp'):store.get('kakusen_suc_pw2',1);if(v>=0&&v<4)SU_PW=v|0;}
/* ノズルの大きさ（2026-12-09、吸引器パワーアップ。ご意見箱の「ノズルの大きさを変えたい」と、作者の「超特大バージョン」）：0 細い｜1 ふつう｜2 特大（suction.js の NZ）。スマホに kakusen_suc_nz、#nz=0〜2 は手元だけ。
   ノズルごとに吸引器を1つずつ作り（SUCS、はじめて使うときに作る）、suc を入れかえる。ふつうは前とまったく同じ。吸える広さはノズルの内側（suc.RI）なので、特大はまとめて何本も吸える。
   SU_NZD＝肌のふくらみの深さの倍率、SU_NZW＝吸う音の低さ・太さ（sound.js の level の w） */
let SU_NZ=1;{const v=LOCAL&&HP.has('nz')?+HP.get('nz'):store.get('kakusen_suc_nz',1);if(v>=0&&v<3)SU_NZ=v|0;}
const SUCS=[null,null,null],SU_NZD=[.75,1,2.1],SU_NZW=[0,0,.55];
function sucFor(k){if(!SUCS[k]){SUCS[k]=createSuction(THREE,k);scene.add(SUCS[k].g);}return SUCS[k];}
/* 見せる本数の上限（2026-12-09、密度300・特大・最強で一度に何百本も吸うとき重くならないように）。数（SU.got・st.su・タンクの本数）はそのまま数える。
   管の中を同時にのぼるのは SU_ITEMS_MAX 本まで（あふれた分は、すぐタンクへ）。タンクに見せるのは新しいほうから SU_TANK_SHOW 本まで（古いものは描かないだけ。取り出すときは全部出る） */
const SU_ITEMS_MAX=56,SU_TANK_SHOW=600;
const SU={mode:false,has:false,live:false,was:false,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),lp:new THREE.Vector3(),vs:new THREE.Vector3(),hd:new THREE.Vector3(1,0,0),
  E:0,P:0,a:0,v:0,z:0,ok:false,show:0,lift:1,spd:0,items:[],tank:[],tv:0,got:0,used:0,sndOn:0,
  ph:'idle',k:0,sc:1,sc1:1,p0:new THREE.Vector3(),q0:new THREE.Quaternion(),q1:new THREE.Quaternion(),ps:new THREE.Vector3(),a0:new THREE.Vector3(),ad:new THREE.Vector3(),shown:0,shot:0,alb:0,uiOn:-1,uiHas:-1,out:0,pour:[],onP:[],L:null,outN:0};
const SU_DOWN=new THREE.Vector3(0,-1,0),_sg=new THREE.Vector3();
let sstroke=null,suc=null,paper=null;
function sucAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('S')),y+(type==='mouse'?0:ofY('S')));}
/* 1本を根元まで吸い出すのにかかる秒（いちばんよく吸えているとき） */
function sucTime(q){return q.big?1.5+1.3*q.hard:(.28+.95*q.hard)*(q.kind==='soft'?.5:1)*(q.stub?.8:1);}   /* 大物は、硬さによらず長く当てる（ゆっくり、にゅるーっと出てくるのが見せ場） */
/* 弱い（2026-12-09、ご意見箱の「もっとゆっくり、にゅるっと吸い出したい」から）：長い角栓ほどゆっくり出てくる（sucLenK）。出てきても速くならない。管も、ゆっくりのぼる */
function sucLenK(q){return Math.max(.75,Math.pow(q.L/.0025,1.15));}
function sucTake(q,p,pop){const L=q.L;SU.got++;SU.uiq=1;
  if(SU.items.length>=SU_ITEMS_MAX)sucToTank(q);   /* 一度にたくさん吸ったとき：見せる上限をこえた分は、すぐタンクへ（数はそのまま） */
  else{const os=SU_NZ===2?.0034:.0016;SU.items.push({q,t:0,fx:p.x+p.nx*L*.5,fy:p.y+p.ny*L*.5,fz:p.z+p.nz*L*.5,ox:(Math.random()-.5)*os,oy:(Math.random()-.5)*os,rot:Math.random()*6.28,dur:SU_PW===0?.95+Math.random()*.35+Math.min(.9,L*110):pop?(SU_PW===3?.18+Math.random()*.08:.24+Math.random()*.1):.5+Math.random()*.25});}
  if(pop)SU.v+=SU_PW===3?.006:.012;   /* スポッ：肌が、ぷるっとはねかえる */
  if(SU.snN++<2){if(SNEW&&SX.ready)SX.shot(pop||q.big?'nupo':'nuchi',pop?.8:.5,.05);else sndTick(pop?1.3:q.big?1.1:.7);}}   /* 同じコマに何本も抜けたら、音は2つまで */
/* タンク（段2）：管をのぼりきった角栓は、手もとの透明なタンクにたまる。角栓の絵のまま（毛穴にあった数だけ。増やさない）。
   山は、重力の向き（画面の下）のすみへ寄る：1本ずつ、決まった「山の中の場所」（ax・ay・az、半径1の球の中）を持ち、山の半径は本数の3乗根でふくらむ。タンクのかべの中におさめる。
   ノズルを傾けると、ゆっくり流れる。ノズルを見せていないあいだは、角栓も隠す（数はそのまま） */
function sucToTank(q){let ax,ay,az;do{ax=Math.random()*2-1;ay=Math.random()*2-1;az=Math.random()*2-1;}while(ax*ax+ay*ay+az*az>1);
  const a=Math.random()*6.28,c=(Math.random()-.5)*1.2,sc=Math.sqrt(1-Math.min(1,c*c));SU.tank.push({q,x:.0008,y:0,z:0,ax,ay,az,dx:c,dy:Math.cos(a)*sc,dz:Math.sin(a)*sc,vy:0});}
function sucTank(dt,sc=1){const T=SU.tank,ck=ckTank(dt);if(!T.length)return ck;const vis=suc.g.visible?1:0;
  if(!vis){if(SU.tv){SU.tv=0;for(const it of T)it.q.vis=0;plugs.upload();}return false;}SU.tv=1;
  suc.toTankDir(SU_DOWN,_sg);const TR=suc.TR-.0005,TL=suc.TL,gx=_sg.x,gy=_sg.y,gz=_sg.z,gr=Math.hypot(gy,gz),R=.00105*Math.cbrt(T.length)+.0005;
  const cx=TL*(.5+.5*clamp(gx*3,-1,1)),cy=gr>1e-5?gy/gr*TR*Math.min(1,gr*2.5):0,cz=gr>1e-5?gz/gr*TR*Math.min(1,gr*2.5):0,k=1-Math.exp(-dt*5),sz=lerp(.8,1.15,S.look.size);let mv=false;
  const s0=Math.max(0,T.length-SU_TANK_SHOW);for(let i=0;i<T.length;i++){const it=T[i],q=it.q;if(i<s0){if(q.vis){q.vis=0;mv=true;}continue;}let x=cx+R*(it.ax-gx*.55),y=cy+R*(it.ay-gy*.55),z=cz+R*(it.az-gz*.55);
    const m=q.r+.0003;x=clamp(x,m,TL-m);const rr=Math.hypot(y,z),rm=TR-m;if(rr>rm){y*=rm/rr;z*=rm/rr;}
    if(CSK&&CSK.vol>0){_ckO[0]=x;_ckO[1]=y;_ckO[2]=z;CSK.lift(_ckO,m);x=clamp(_ckO[0],m,TL-m);y=_ckO[1];z=_ckO[2];const r3=Math.hypot(y,z);if(r3>rm){y*=rm/r3;z*=rm/r3;}}   /* 粉瘤の中身の山があれば、その上にのる */
    if(Math.abs(x-it.x)+Math.abs(y-it.y)+Math.abs(z-it.z)>2e-6)mv=true;it.x+=(x-it.x)*k;it.y+=(y-it.y)*k;it.z+=(z-it.z)*k;
    suc.fromTank(it.x,it.y,it.z,_ha);suc.fromTankDir(it.dx,it.dy,it.dz,_hb);const Lw=Math.min(q.L*sz,.006)*sc;_ha.addScaledVector(_hb,-Lw*.5);
    _hn.crossVectors(_hb,SU.n);if(_hn.lengthSq()<1e-8)_hn.copy(SU.hd);_hn.normalize();
    q.vis=1;q.at={x:_ha.x,y:_ha.y,z:_ha.z,nx:_hb.x,ny:_hb.y,nz:_hb.z};q.tx=_hn.x;q.ty=_hn.y;q.tz=_hn.z;q.ph=0;q.e=1;q.Ld=Lw/sz;q.rs=sc;q.kd=Math.min(q.kap,260)/sc;}
  plugs.upload();return mv||ck;}
function sucClear(){if(CSK)CSK.clear();for(const it of SU.tank)plugs.drop(it.q);SU.tank.length=0;SU.tv=0;sucUI();}
/* 吸われた角栓を、管の道にそって動かす。道の終わり（管の奥）で、タンクへ */
function sucItems(dt){if(!SU.items.length)return false;const sz=lerp(.8,1.15,S.look.size),vis=suc.g.visible?1:0,keep=[];
  for(const it of SU.items){const q=it.q;it.t+=dt/it.dur;if(it.t>=1||!vis){sucToTank(q);continue;}keep.push(it);
    const k=it.t,u=ss(.12,1,k)*1.1,side=1-ss(.1,.55,k);suc.path(u,_ha);suc.axis(u,_hb);
    _hn.crossVectors(_hb,SU.n);if(_hn.lengthSq()<1e-8)_hn.copy(SU.hd);_hn.normalize();_hc.crossVectors(_hb,_hn);
    _ha.addScaledVector(_hn,it.ox*side).addScaledVector(_hc,it.oy*side);
    if(k<.3){const e=ss(0,.3,k);_ha.set(lerp(it.fx,_ha.x,e),lerp(it.fy,_ha.y,e),lerp(it.fz,_ha.z,e));}
    _hx.copy(_hn).multiplyScalar(Math.cos(it.rot+k*5)).addScaledVector(_hc,Math.sin(it.rot+k*5));
    const Lw=q.L*sz;_ha.addScaledVector(_hb,-Lw*.5);
    q.vis=1;q.at={x:_ha.x,y:_ha.y,z:_ha.z,nx:_hb.x,ny:_hb.y,nz:_hb.z};q.tx=_hx.x;q.ty=_hx.y;q.tz=_hx.z;q.ph=0;q.e=1;q.Ld=q.L;q.rs=1;q.kd=Math.min(q.kap,260);}
  SU.items=keep;plugs.upload();return true;}
function sucHide(){if(CSK)CSK.flush();if(suc.g.visible)suc.g.visible=false;SU.ok=false;if(SU.items.length){for(const it of SU.items)sucToTank(it.q);SU.items.length=0;}sucTank(0);}
/* ノズルの先を、肌にのせる：先のふちの円の下の肌（沈む前の形）の高さを見て、ふちが肌にめりこまない高さに */
/* 手もとの向き：画面の上・少し右へ（作者の参考動画と同じ向き。指の下に入らないので、管とタンクが指で隠れない） */
function sucHome(n,out){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);out.copy(vR).multiplyScalar(.3).addScaledVector(vUp,.95);out.addScaledVector(n,-out.dot(n));if(out.lengthSq()<1e-8)out.set(0,1,0).addScaledVector(n,-n.y);return out.normalize();}
function sucPose(on){PR.c.copy(SU.c);PR.n.copy(SU.n);sucHome(SU.n,_hb);if(CSK_MOD)ckHome(_hb);if(!SU.ok)SU.hd.copy(_hb);else SU.hd.lerp(_hb,.2).normalize();
  const pc=PU.uPrC.value,w0=pc.w;pc.w=0;surfPrep(SU.hd);pc.w=w0;let mx=-1e9,sm=0,nn=0;const R=(suc.RI+suc.RO)/2;
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,h=surfH(Math.cos(a)*R,Math.sin(a)*R);if(h===null)continue;sm+=h;nn++;if(h>mx)mx=h;}
  const z=nn?lerp(sm/nn,mx,.55):0;if(!SU.ok){SU.z=z;SU.ok=true;}else SU.z+=(z-SU.z)*.5;
  _ha.copy(SU.c).addScaledVector(SU.n,SU.z+.00005+SU.lift*.0035);
  if(on){const j=.000018*SU.P*(SU_PW===3?3.2:1)*(SU_NZ===2?1.5:1);_ha.addScaledVector(SU.n,j*Math.sin(S.t*251));if(SU_PW===3)_ha.addScaledVector(SU.hd,j*.5*Math.sin(S.t*173));}   /* 最強は本体がぶるぶる */
  suc.place(_ha,SU.n,SU.hd);suc.setOn(SU.P*(SU_PW===3?1.6:1));suc.g.visible=true;}
/* 見る（段3）：右上の「見る」で、タンクが手前に来る。ティッシュ・パック・ヘラと同じ SV（1本指で回す・2本指で寄る・ずらす、タップか「しまう」でしまう）。
   回すと、中の角栓の山が低いほうへ流れる。しまっても、タンクの中身はそのまま（仕上げる・もう一度で片づく）。アルバムに1枚 */
function sucCenter(pos,f=.5){const g=suc.g;g.position.set(0,0,0);g.updateMatrixWorld(true);suc.fromTank(suc.TL*f,0,0,_hc);g.position.copy(pos).sub(_hc);g.updateMatrixWorld(true);}   /* タンクの軸の上の点（f＝0 受け口〜1 手もと）を pos に。見せ場では、山のある下寄り（.3）をまんなかに：寄ったときに山が画面から出ないように */
/* 吸引器をえらんだとき、ななめ前から小鼻に寄る（2026-12-07）。→ 同じ日の夜、作者の判断でやめた（勝手に右へ回るのがかえって迷わせるため）。いまは呼ばない。残してあるだけ。
   見るまんなかは、こちらから見て右の小鼻の毛穴のまんなか。yaw・pitch・span は SU_VIEW */
const SU_VIEW=[52,2,.042];
function sucView(){let x=0,y=0,z=0,n=0;if(plugs)for(const p of plugs.pores){if(p.zone==='ala'&&p.x>0){x+=p.x;y+=p.y;z+=p.z;n++;}}
  const tg=n?new THREE.Vector3(x/n,y/n+.003,z/n).lerp(NOSE,.2):NOSE.clone();
  camTo={yaw:SU_VIEW[0],pitch:SU_VIEW[1],span:SU_VIEW[2],tgt:tg,t:0,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone()}};S.view='';for(const b of document.querySelectorAll('#views button'))b.classList.remove('on');S.dirty=true;}
function sucSee(){if(!suc||SU.ph!=='idle'||!sucN()||G.ph!=='play')return;ckLeave();if(CSK)CSK.flush();sstroke=null;hover=null;if(ORB.on)orbSet(0);menuSet(false);sucSnd(false);
  if(!SU.has||!suc.g.visible){const f=noseC();SU.c.copy(f.c);SU.n.copy(f.n);place();sucHome(SU.n,SU.hd);_ha.copy(SU.c).addScaledVector(SU.n,.004);suc.place(_ha,SU.n,SU.hd);suc.g.visible=true;}
  for(const it of SU.items)sucToTank(it.q);SU.items.length=0;
  if(SU.live){SU.live=false;tentOff();}SU.a=SU.v=0;SU.has=false;SU.show=0;SU.P=0;SU.E=0;SU.was=false;suc.setOn(0);
  suc.g.updateMatrixWorld(true);suc.tankC.getWorldPosition(SU.p0);SU.q0.copy(suc.g.quaternion);SU.ph='fly';SU.k=0;SU.shot=0;SU.alb=0;SU.shown++;track('suc_show',{n:SU.tank.length,cy:CSK?Math.round(CSK.vol*100):0});S.dirty=true;}
function sucShowPose(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.045,cam.position.distanceTo(SU.p0)*.5);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction;SU.ps.copy(cam.position).addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h;SU.sc1=Math.min(.56*visW/(suc.TR*2),.46*visH/suc.TL);
  /* タンクの軸を画面の上へ（手もとが上・受け口が下＝山が底にたまる）、少しこちらへ倒して、中をのぞく */
  _hn.copy(_tv).negate();_hy.copy(vUp).multiplyScalar(.93).addScaledVector(_hn,.36).normalize();_hx.crossVectors(_hy,_hn).normalize();_hn.crossVectors(_hx,_hy);_hm.makeBasis(_hx,_hy,_hn);
  SU.q1.setFromRotationMatrix(_hm).multiply(_hq.copy(suc.tankC.quaternion).invert());}
function sucShowStep(dt){const g=suc.g;
  if(SU.ph==='fly'){SU.k=Math.min(1,SU.k+dt/.9);const k=SU.k,e=ss(0,1,k);sucShowPose();SU.sc=lerp(1,SU.sc1,e);g.quaternion.slerpQuaternions(SU.q0,SU.q1,ss(.05,1,k));g.scale.setScalar(SU.sc);
    _ha.copy(SU.p0).addScaledVector(SU.n,.012).lerp(SU.ps,.25);_hb.copy(SU.p0).lerp(_ha,e).lerp(_hx.copy(_ha).lerp(SU.ps,e),e);sucCenter(_hb,lerp(.5,.3,e));sucTank(dt,SU.sc);if(k>=1){if(SU.out)outStart();else{SU.ph='show';SU.k=0;svReset();SV.w=1;}}return true;}
  if(SU.ph==='outpull'||SU.ph==='outpour')return outStep(dt);
  if(SU.ph==='show'&&SU.out){SU.k+=dt;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));_hq.setFromAxisAngle(_ty,Math.sin(SU.k*.8)*.1*SV.w);_svq.copy(SU.L.qP).premultiply(_hq);svApply(paper.g,SU.L.Pc,SU.L.sc,_hq.copy(_svq));outPaper();return true;}
  if(SU.ph==='away'&&SU.out){SU.k=Math.min(1,SU.k+dt/.42);const e=ss(0,1,SU.k);paper.g.position.copy(SU.a0).addScaledVector(SU.ad,e*e);outPaper();if(SU.k>=1)sucPark();return true;}
  if(SU.ph==='show'){SU.k+=dt;sucShowPose();SU.sc=SU.sc1;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));
    const t=SU.k,wb=SV.w;_hq.setFromAxisAngle(_ty,Math.sin(t*.8)*.22*wb);_svq.copy(SU.q1);_svq.premultiply(_hq.copy(_hq));
    svApply(g,SU.ps,SU.sc,_hq.copy(_svq));_hb.copy(g.position);sucCenter(_hb,.3);sucTank(dt,SU.sc*SV.z);return true;}
  if(SU.ph==='away'){SU.k=Math.min(1,SU.k+dt/.42);const e=ss(0,1,SU.k);_hb.copy(SU.a0).addScaledVector(SU.ad,e*e);sucCenter(_hb,.3);sucTank(dt,g.scale.x);if(SU.k>=1)sucPark();return true;}
  return false;}
function sucAway(){if(SU.ph!=='show'&&SU.ph!=='fly')return;if(SU.out&&SU.ph==='show'){place();vUp.setFromMatrixColumn(cam.matrixWorld,1);SU.a0.copy(paper.g.position);const d=cam.position.distanceTo(SU.a0),vh=2*d*Math.tan(cam.fov*Math.PI/360);SU.ph='away';SU.k=0;SU.ad.copy(vUp).multiplyScalar(-vh*1.1);S.dirty=true;return;}place();vUp.setFromMatrixColumn(cam.matrixWorld,1);suc.g.updateMatrixWorld(true);suc.fromTank(suc.TL*.3,0,0,SU.a0);const d=cam.position.distanceTo(SU.a0),vh=2*d*Math.tan(cam.fov*Math.PI/360);SU.ph='away';SU.k=0;SU.ad.copy(vUp).multiplyScalar(-vh*1.1);S.dirty=true;}
function sucPark(){svReset();outClean();suc.g.visible=false;suc.g.scale.setScalar(1);SU.ph='idle';SU.has=false;SU.ok=false;SU.show=0;sucTank(0);sucUI();S.dirty=true;}
/* ===== 取り出す（2026-12-08、作者の希望：角栓がつまった吸引器をずっと持っているのが気持ち悪い人がいる） =====
   右上の「取り出す」（#suOut）か、タンクを見ているときの「取り出す」（#shOut）で：タンクが手前に来る → 本体が外れて、ガラスの頭（ノズルとタンク）だけになる（suc.detach）
   → 紙（paper.js）が下から出てくる → タンクを傾けて、中の角栓を紙の上に出す（1本ずつ落ちて、油じみ）→ ガラスの頭は上へ去る → 紙の見せ場（SV：1本指で回す・2本指で寄る・ずらす、タップか「しまう」でしまう）。
   タンクはきれいになる（SU.tank は空）。アルバムに1枚。結果画像の数（吸った本数など）は変えない。段（SU.ph）：fly → outpull → outpour → show（SU.out）→ away
   角栓は角栓の絵のまま（q.at）。紙の上の場所は紙の中の座標（u・v・向き a）で持ち、紙を回すとついてくる（outPaper） */
const _oa=new THREE.Vector3(),_ob=new THREE.Vector3(),_oc=new THREE.Vector3(),_od=new THREE.Vector3(),_oq=new THREE.Quaternion(),_om=new THREE.Matrix4();
function sucOut(){if(!suc||!paper||G.ph!=='play'||!sucN())return;const from=SU.ph;
  if(SU.ph==='idle'){sucSee();if(SU.ph!=='fly')return;SU.out=1;}else if(SU.ph==='show'&&!SU.out){for(const it of SU.items)sucToTank(it.q);SU.items.length=0;SU.out=1;outStart();}else return;
  SU.outN++;track('suc_out',{n:SU.tank.length,from:from==='show'?'show':'play',who:WHO});showSync();S.dirty=true;}
function outLayout(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL);vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.045,cam.position.distanceTo(SU.p0)*.5);_rc.setFromCamera(ndc(w/2,hv*.5),cam);const dir=_rc.ray.direction,ps=cam.position.clone().addScaledVector(dir,d/Math.max(.2,dir.dot(_tv)));
  const tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h,sc=Math.min(.84*visW/paper.W,.5*visH/paper.H);
  /* 紙：机の上の紙を、ななめ上から見る（紙の上の向きを、こちらとカメラの上のあいだに） */
  const toC=_tv.clone().negate(),n=toC.clone().multiplyScalar(.74).addScaledVector(vUp,.67).normalize(),xp=vR.clone().addScaledVector(n,-vR.dot(n)).normalize(),yp=new THREE.Vector3().crossVectors(n,xp);
  const qP=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xp,yp,n)),Pc=ps.clone().addScaledVector(vUp,-.13*visH);
  /* 傾けたタンク：口（タンクの手もと側のはし）を、紙のまんなかの少し右上へ向けて下へ */
  const a=vUp.clone().multiplyScalar(-.86).addScaledVector(vR,-.32).addScaledVector(toC,.3).normalize(),Po=Pc.clone().addScaledVector(vUp,.2*visH).addScaledVector(vR,.08*visW).addScaledVector(toC,.01*sc);
  return {ps,Pc,qP,sc,a,Po,visW,visH,n,vUp:vUp.clone(),vR:vR.clone()};}
function outStart(){svReset();SV.w=0;const L=SU.L=outLayout(),g=suc.g;g.updateMatrixWorld(true);
  SU.q0.copy(g.quaternion);SU.s0=g.scale.x;suc.fromTank(suc.TL*.5,0,0,SU.p0);suc.fromTankDir(1,0,0,_oa).normalize();_oq.setFromUnitVectors(_oa,L.a);SU.q1.copy(_oq).multiply(g.quaternion);
  paper.clear();paper.g.visible=true;paper.g.scale.setScalar(L.sc);paper.g.quaternion.copy(L.qP);paper.g.position.copy(L.Pc).addScaledVector(L.vUp,-L.visH);
  SU.pour.length=0;SU.onP.length=0;SU.rel=0;SU.click=0;SU.endT=null;SU.ph='outpull';SU.k=0;S.dirty=true;}
/* 出す速さ（2026-12-08、作者の「1000本単位だと遅すぎてイライラ」から）：前は1本ずつ0.018秒より速くは出さず、1000本で18秒以上かかった。
   いまは出しはじめの本数 N0 で間を決め、1フレームに何本でも出す。83本までは前と同じ（全部で約1.5秒）、それより多いと全部で1.5〜2.2秒（ザーッと） */
function outRate(){const T=SU.tank,N0=T.length;T.sort((a,b)=>a.x-b.x);SU.N0=N0;SU.rel=-1;
  SU.iv=N0<=83?clamp(1.5/Math.max(1,N0),.018,.06):(1.5+.7*clamp(Math.log2(N0/83)/4,0,1))/N0;}
/* 紙の上の、角栓の落ちる所（紙の中の座標）：注ぐ口の真下のまわりに、だんだん広がる小山 */
function outLand(q){const L=SU.L;_oa.copy(L.Po);paper.g.updateMatrixWorld(true);paper.g.worldToLocal(_oa);const n=SU.onP.length+SU.pour.length,R=Math.min(.0026+.0011*Math.sqrt(n),.0098),a=Math.random()*6.283,r=R*Math.sqrt(Math.random());
  const u=clamp(_oa.x*.6+Math.cos(a)*r,-paper.W*.4,paper.W*.4),v=clamp(_oa.y*.6-.002+Math.sin(a)*r*.8,-paper.H*.38,paper.H*.38);return {u,v,a:Math.random()*6.283};}
function outPlace(q,u,v,a,sc,out){const sz=lerp(.8,1.15,S.look.size),Lw=Math.min(q.L*sz,.03)*sc;_oa.set(u,v,paper.hAt(u,v)+q.r*.9*sz);paper.g.localToWorld(_oa);_ob.set(Math.cos(a),Math.sin(a),0).transformDirection(paper.g.matrixWorld);_oc.set(-Math.sin(a),Math.cos(a),0).transformDirection(paper.g.matrixWorld);
  _oa.addScaledVector(_ob,-Lw*.5);out.at={x:_oa.x,y:_oa.y,z:_oa.z,nx:_ob.x,ny:_ob.y,nz:_ob.z};out.tx=_oc.x;out.ty=_oc.y;out.tz=_oc.z;out.ph=0;out.e=1;out.Ld=Lw/sz;out.rs=sc;out.kd=Math.min(out.kap,260)/sc;out.vis=1;}
function outPaper(){if(!SU.onP.length)return;paper.g.updateMatrixWorld(true);const sc=paper.g.scale.x;for(const it of SU.onP)outPlace(it.q,it.u,it.v,it.a,sc,it.q);plugs.upload();}
function outStep(dt){const L=SU.L,g=suc.g;
  if(SU.ph==='outpull'){SU.k=Math.min(1,SU.k+dt/.7);const k=SU.k,e=ss(.12,.75,k);
    suc.detach(e*e*.11);if(!SU.click&&k>.14){SU.click=1;sndTick(1.4);}   /* 本体が手もとへ抜ける（かちっ） */
    g.scale.setScalar(lerp(SU.s0,L.sc,ss(0,1,k)));sucCenter(SU.p0,.5);
    paper.g.position.copy(L.Pc).addScaledVector(L.vUp,-L.visH*(1-ss(.25,1,k)));sucTank(dt,g.scale.x);
    if(k>=1){SU.ph='outpour';SU.k=0;suc.fromTank(suc.TL*.5,0,0,SU.p0);outRate();}return true;}
  /* outpour：傾けながら注ぐ口へ。傾きが半分をこえたら、口に近いものから1本ずつ落とす */
  SU.k+=dt;const k1=Math.min(1,SU.k/.95),e=ss(0,1,k1);g.quaternion.slerpQuaternions(SU.q0,SU.q1,e);g.scale.setScalar(L.sc);suc.detach(.11);
  _ob.copy(L.Po).addScaledVector(L.a,-suc.TL*L.sc*.5);_oc.copy(SU.p0).lerp(_ob,e);
  const lv=SU.tank.length||SU.pour.length||SU.endT==null?0:Math.max(0,SU.k-SU.endT);   /* ぜんぶ落ちたら、ガラスの頭は右上へ去る */
  if(lv>.2){const f=ss(.2,.65,lv);_oc.addScaledVector(L.vUp,L.visH*1.1*f*f).addScaledVector(L.vR,L.visW*.5*f*f);}
  sucCenter(_oc,.5);g.updateMatrixWorld(true);sucTank(dt,L.sc);
  if(CSK&&CSK.vol>0&&!CSK.pouring&&!CSK.piled&&k1>.5){_oa.copy(L.Po);paper.g.updateMatrixWorld(true);paper.g.worldToLocal(_oa);CSK.pourStart(paper,_oa.x*.5,_oa.y*.5-.002);sndPat();SU.ckT=0;}   /* 粉瘤の中身：とぐろを巻いて、紙の上へ */
  if(CSK&&CSK.pouring){suc.fromTank(suc.TL,0,0,_ob);CSK.pourStep(dt,_ob,(x,y)=>paper.stain(x,y,Math.random()*6.28,.004,.0006,.8));SU.ckT+=dt;if(SU.ckT>.16){SU.ckT=0;if(SNEW&&SX.ready)SX.shot('nuchi',.3+.25*Math.random(),.05);else sndTick(.4+.3*Math.random());}S.dirty=true;}
  if(k1>.5&&SU.tank.length&&SU.rel<0)SU.rel=SU.k;
  for(let m=0;k1>.5&&SU.tank.length&&SU.k>=SU.rel&&m<160;m++){SU.rel+=SU.iv*(.7+Math.random()*.6);const it=SU.tank.pop(),q=it.q;   /* 口に近いもの（x の大きいもの）から。outRate で並べてある */
    const sz=lerp(.8,1.15,S.look.size),Lw=Math.min(q.L*sz,.006)*L.sc;suc.fromTank(it.x,it.y,it.z,_oa);suc.fromTankDir(it.dx,it.dy,it.dz,_ob);const p0=_oa.clone().addScaledVector(_ob,-Lw*.5);
    const ld=outLand(q);SU.pour.push({q,p0,d0:_ob.clone(),t:0,dur:.3+Math.random()*.14,...ld,sp:(Math.random()-.5)*.004});}
  if(SU.pour.length){paper.g.updateMatrixWorld(true);const keep=[];for(const it of SU.pour){it.t+=dt/it.dur;const q=it.q;
      if(it.t>=1){SU.onP.push({q,u:it.u,v:it.v,a:it.a});paper.stain(it.u,it.v,it.a,q.L,q.r,q.kind==='soft'?.6:1);if(S.t-(SU.tk||0)>.035){SU.tk=S.t;sndTick(.35+Math.random()*.25);}continue;}
      keep.push(it);outPlace(q,it.u,it.v,it.a,L.sc,_tmpQ);const t=it.t,f=t*t;_oa.set(_tmpQ.at.x,_tmpQ.at.y,_tmpQ.at.z);_od.copy(it.p0).lerp(_oa,f);
      _ob.copy(it.d0).lerp(_oc.set(_tmpQ.at.nx,_tmpQ.at.ny,_tmpQ.at.nz),ss(0,1,t)).normalize();
      q.at={x:_od.x,y:_od.y,z:_od.z,nx:_ob.x,ny:_ob.y,nz:_ob.z};q.tx=_tmpQ.tx;q.ty=_tmpQ.ty;q.tz=_tmpQ.tz;q.ph=0;q.e=1;q.Ld=lerp(Math.min(q.L*lerp(.8,1.15,S.look.size),.006)*L.sc,_tmpQ.Ld*lerp(.8,1.15,S.look.size),ss(.5,1,t))/lerp(.8,1.15,S.look.size);q.rs=L.sc;q.kd=Math.min(q.kap,260)/L.sc;q.vis=1;}
    SU.pour=keep;}
  outPaper();if(!SU.tank.length&&!SU.pour.length&&!(CSK&&(CSK.vol>0||CSK.pouring))&&SU.endT==null)SU.endT=SU.k;
  if(lv>=.7){g.visible=false;suc.detach(0);g.scale.setScalar(1);SU.ph='show';SU.k=0;svReset();SV.w=1;sucUI();showSync();}
  return true;}
const _tmpQ={at:null,kap:0};
/* 片づける：紙の上の角栓と、落ちている途中の角栓を消し（数えた数はそのまま）、本体をもとにもどす */
function outClean(){if(CSK)CSK.heapOff();if(!SU.out&&!SU.onP.length&&!SU.pour.length)return;for(const it of SU.onP)plugs.drop(it.q);for(const it of SU.pour)plugs.drop(it.q);SU.onP.length=0;SU.pour.length=0;if(paper){paper.g.visible=false;paper.clear();}if(suc)suc.detach(0);SU.out=0;SU.L=null;SU.endT=null;}
/* 右上の札を、1回押すとまとめて出す・しまう（2026-12-08、作者の希望）。しまっているときは小さな札（#suTog・#hrTog）だけ。
   小さな札：吸引器＝いまの吸引力（3本の棒・短い字）とタンクのたまり具合、ヘラ＝振動のあり・なしと、刃の上に角栓があるか。出しているかはスマホに kakusen_tbox_open（ヘラと吸引器で同じ。はじめは出す） */
let TBOX=store.get('kakusen_tbox_open',1)?1:0;const TM={pw:-1,f:-1,v:-1,h:-1,nz:-1};
function tboxSet(on,where){TBOX=on?1:0;store.set('kakusen_tbox_open',TBOX);for(const id of ['#suBox','#hrBox','#twBox']){const x=$(id);if(x)x.classList.toggle('open',!!TBOX);}for(const id of ['#suTog','#hrTog','#twTog']){const b=$(id);if(b)b.setAttribute('aria-expanded',TBOX?'true':'false');}if(where)track('tbox',{on:TBOX,where});S.dirty=true;}
const NZ_R=[2.4,4.4,7.6],NZ_T=['細い','ふつう','極太'],PW_T=['弱い','ふつう','強い','強力'];
function tminiSu(){const b=$('#suTog');if(!b)return;if(SU_PW!==TM.pw){TM.pw=SU_PW;for(let i=0;i<4;i++){const r=b.querySelector('.b'+i);if(r)r.classList.toggle('f',i<=SU_PW);}const t=b.querySelector('.lv');if(t)t.textContent=PW_T[SU_PW];b.classList.toggle('pw3',SU_PW===3);}
  if(SU_NZ!==TM.nz){TM.nz=SU_NZ;const c=b.querySelector('.nzr');if(c)c.setAttribute('r',NZ_R[SU_NZ]);b.classList.toggle('nz2',SU_NZ===2);b.classList.toggle('nz0',SU_NZ===0);}   /* ノズルの大きさ＝左の輪の大きさ */
  const n=sucN(),f=n?Math.round(Math.min(1,.18+Math.cbrt(n/40)*.82)*12)/12:0;if(f!==TM.f){TM.f=f;const r=b.querySelector('.tf');if(r){r.setAttribute('height',(12.3*f).toFixed(2));r.setAttribute('y',(15.3-12.3*f).toFixed(2));}}}
function tminiHr(){const b=$('#hrTog');if(!b)return;const v=HR.vib?1:0,h=HR.items.length?1:0;if(v!==TM.v){TM.v=v;b.classList.toggle('vib',!!v);const t=b.querySelector('.lv');if(t)t.textContent=v?'振動あり':'振動なし';}if(h!==TM.h){TM.h=h;b.classList.toggle('has',!!h);}}
function sucUI(){const on=!!(SU.mode&&SU.ph==='idle'&&G.ph==='play')?1:0;if(on!==SU.uiOn){SU.uiOn=on;document.body.classList.toggle('suidle',!!on);}
  {const nd=SU.stuck&&S.t-SU.stuck>1.6&&SU_PW<2?1:0;if(nd!==SU.uiNd){SU.uiNd=nd;const g=$('#suPw');if(g)g.classList.toggle('nudge',!!nd);{const x=$('#suBox');if(x)x.classList.toggle('nudge',!!nd);}if(nd&&!SU.ndK){SU.ndK=1;track('suc_nudge',{game_id:'hanakakusen',p:SU_PW,who:WHO});}}}const has=sucN()>0?1:0;if(has!==SU.uiHas){SU.uiHas=has;for(const id of ['#suSee','#suOut']){const b=$(id);if(b)b.classList.toggle('has',!!has);}}tminiSu();}
function sucShotGrab(){if(!suc||SU.ph!=='show')return;if(SU.out){const n=SU.onP.length+(CSK&&CSK.piled?40:0);
    if(!SU.shot&&SU.k>=.2){SU.shot=1;if(n>=(G.suN||0)){freeCv(G.suShot);G.suShot=cropOf(paper.g,paper.W,paper.H,1.04,540);G.suN=n;}}
    if(!SU.alb&&SU.k>=.3){SU.alb=1;if(n)try{albumAdd(cropOf(paper.g,paper.W,paper.H,1.06,480),{k:'suc',who:WHO});}catch(e){}}return;}
  const n=sucN();
  if(!SU.shot&&SU.k>=.2){SU.shot=1;if(n>=(G.suN||0)){freeCv(G.suShot);G.suShot=cropOf(suc.tankC,suc.TR*2.5*SU.sc,suc.TL*1.35*SU.sc,1.04,540);G.suN=n;}}
  if(!SU.alb&&SU.k>=.3){SU.alb=1;if(n)try{albumAdd(cropOf(suc.tankC,suc.TR*2.5*SU.sc,suc.TL*1.35*SU.sc,1.06,480),{k:'suc',who:WHO});}catch(e){}}}
/* 音：当てているあいだ「すーっ」（sound.js の suu）。いつもの音のときも鳴らす（前の音にないため。ヘラのぬるーっと同じく、少し控えめに 0.7倍）。よく吸えているほど大きく・高く */
function sucSnd(on){if(!on&&!SU.sndOn)return;SU.sndOn=on?1:0;if(!SX.ready){sndWipe(on?1.6+2.2*SU.E:0);return;}SX.level('suu',on?(.45+.55*SU.E)*SU_PWK[SU_PW][2]*(SNEW?1:.7):0,SU.E*.6+(Math.min(SU_PW,2)-1)*.2,Math.min(1,SU_NZW[SU_NZ]+(SU_PW===3?.62:0)));}   /* w：特大・最強は低く太い（ふつう・弱い・強いは 0＝前と同じ） */
function sucStep(dt){if(!suc)return false;sucUI();SU.snN=0;
  if(SU.ph!=='idle')return sucShowStep(dt);
  const st=sstroke,tg=SU.mode&&G.ph==='play'?(st?st.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(SU.mode&&st&&st.hit);
  if(CK.snap&&!on)ckLeave();   /* はなした：管の中の分はタンクへ */
  if(tg){SU.tc.copy(tg.p);SU.tn.copy(tg.n);if(CSK_MOD)ckSnap(on,st,tg);if(!SU.has){SU.c.copy(SU.tc);SU.n.copy(SU.tn);SU.lp.copy(SU.c);SU.vs.set(0,0,0);SU.has=true;SU.ok=false;}}
  if(!SU.has){if(SU.live){SU.live=false;tentOff();}if(CK.snap||CK.snd)ckLeave();sucSnd(false);const it=sucItems(dt);return sucTank(dt)||it;}
  if(on&&!SU.was&&SU.c.distanceToSquared(SU.tc)>1e-6){SU.c.copy(SU.tc);SU.n.copy(SU.tn);SU.lp.copy(SU.tc);SU.vs.set(0,0,0);}   /* 前の所から離れた所に置きなおしたら、そこへ飛ぶ（すべって行かない） */
  SU.was=on;
  const k=1-Math.exp(-dt*(on?22:34));SU.c.lerp(SU.tc,k);SU.n.lerp(SU.tn,k).normalize();
  _ha.subVectors(SU.c,SU.lp);if(dt>0){_hb.copy(_ha).divideScalar(dt);if(_hb.length()<1)SU.vs.lerp(_hb,.35);}SU.lp.copy(SU.c);
  const spd=SU.vs.length();SU.spd=spd;
  /* ゆっくり＝吸える */
  {const gq=SU_PW===3?SU_G3:SU_GATE,Et=on?1-ss(gq[0],gq[1],spd):0;SU.E+=(Et-SU.E)*(1-Math.exp(-dt*(Et>SU.E?4:12)));}
  {const Pt=on?.35+.65*SU.E:0;SU.P+=(Pt-SU.P)*(1-Math.exp(-dt*(Pt>SU.P?8:14)));}
  /* 肌：ノズルの中が、吸いこまれてふくらむ（深さがマイナス）。ばねで、ぷるっと */
  {const tgD=on?-Math.min((.00028+.00085*SU.P)*SU_PWK[SU_PW][1]*SU_NZD[SU_NZ],SU_NZ===1&&SU_PW<3?1:Math.min(suc.RI*.6,.0028))*(1+.035*Math.sin(S.t*63)):0,w=on?24:26,zt=on?.7:.42,h=dt/4;for(let i=0;i<4;i++){SU.v+=(w*w*(tgD-SU.a)-2*zt*w*SU.v)*h;SU.a+=SU.v*h;}
    const live=on||Math.abs(SU.a)>2e-6||Math.abs(SU.v)>2e-5,was=SU.live;SU.live=live;
    if(live){PU.uPrK.value=0;PU.uPrC.value.set(SU.c.x,SU.c.y,SU.c.z,suc.RI*.86);PU.uPrD.value.set(0,0,0,SU.a);}else{SU.a=SU.v=0;if(was)tentOff();}}
  if(CSK_MOD)ckBulge(on);
  const want=on?1:(tg||CSK&&CSK.segs.length?1:0);SU.show+=(want-SU.show)*(1-Math.exp(-dt*(want?30:10)));SU.lift+=((on?0:1)-SU.lift)*(1-Math.exp(-dt*18));
  if(SU.show>.02)sucPose(on);else{sucHide();if(!tg&&!SU.live){SU.has=false;sucSnd(false);return false;}}
  /* 吸う */
  if(on&&suc.g.visible&&SU.E>.03){SU.used=1;const c=SU.c,n=SU.n,R2=suc.RI*suc.RI,R2s=SU_PW===3?R2*2.25:R2;
    for(const q of plugs.PL){if(q.held||q.tug||(q.vis===0&&!(q.dp>0)))continue;const p=q.p,dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z,Z=dx*n.x+dy*n.y+dz*n.z;if(Z>.004||Z<-.005)continue;
      const r2=dx*dx+dy*dy+dz*dz-Z*Z;if(r2>R2s)continue;
      if(q.free){if(SU.E>.3&&plugs.sscoop(q))sucTake(q,p);continue;}   /* 最強は、ノズルのまわり（1.5倍）にねている角栓も吸いこむ */
      if(r2>R2||p.plug!==q)continue;const wc=SU_PW===3?1:1-.45*Math.sqrt(r2/R2);
      const e0=q.e,eT=SU_PW===0?Math.min((q.big||q.hd)?SU_CAP0:1,q.e+dt*SU.E*SU_PWK[0][0]*wc*(1+((q.big||q.hd)?.5:.35)*q.e)/(sucTime(q)*sucLenK(q))):q.e+dt*SU.E*SU_PWK[SU_PW][0]*wc*(1+(q.big?.5:1.8)*q.e)/sucTime(q);   /* 弱い：長いほどゆっくり（硬い・大物は SU_CAP0 まで＝前と同じく吸えない） */
      plugs.hsqueeze(p,Math.max(q.e,eT),SU_HO[SU_PW]);if(q.e>e0+1e-5||(q.hd&&q.lo<1&&SU_PW>0)||q.dp>0){SU.prog=S.t;SU.stuck=0;}else if(r2<R2*.5)SU.stuck=SU.stuck||S.t;   /* 出てきた分だけ、つかまれて速くなる（出かかったまま残りにくいように） */
      if(SU_POPS[SU_PW]!=null&&q.e>=SU_POPS[SU_PW]&&q.e<.999){if(plugs.slift(p))sucTake(q,p,1);}else if(q.e>=.999&&plugs.slift(p))sucTake(q,p,0);}}
  if(!on)SU.stuck=0;
  if(SU.uiq){SU.uiq=0;ui();}   /* 数の表示は、1コマに1回 */
  const ck=CSK_MOD?ckStep(dt,on):false;
  sucSnd(on);const it=sucItems(dt),tk=sucTank(dt);
  return SU.live||SU.show>.02||on||it||tk||ck;}
function sucKill(){sstroke=null;if(!suc)return;ckLeave();if(SU.ph!=='idle')sucPark();if(SU.live){SU.live=false;tentOff();}SU.a=SU.v=0;SU.has=false;SU.show=0;SU.P=0;SU.E=0;SU.was=false;sucHide();sucSnd(false);}

/* ===== 粉瘤を吸引器で吸う（2026-12-22、枝 hanakakusen-cyst-suck。作者の頼み「黒っぽい膿を、指ではなく吸引器で吸いたい」。形は cystsuck.js） =====
   道具はふやさず、いまの吸引器のまま。粉瘤の上でだけ、専用の吸い方に変わる（粉瘤がなければ CSK_MOD が null のまま＝1行も回らない）
   - 穴の近く（CK_R・画面で 34px）で当てると、ノズルが穴に吸いつく（CK.snap）。指が大きくはなれるまで（顔で 14mm・画面で 70px）、吸いついたまま。
     「ゆっくりのときだけ吸える」（SU.E）は、吸いついているあいだノズルが止まっているので、ひとりでに満たす
   - 吸いついて少したつと、中身が穴から太く上がってくる（CK.t の 0〜1.2秒は、ゆっくり）→ 管をのぼる → タンクにたまる。にゅる、にゅると脈をうつ。中身は8つの向きからいっぺんに減る（指とちがって、向きを変えなくてよい）
     かかる秒は吸引力（CK_T）とノズル（CK_NT）で決まる。弱いほど、ゆっくり長く見られる
   - とちゅうではなすと、管の中の分はタンクへ、残りは穴の中。もう一度当てると、つづきから
   - 残りが CK_END を切ると、最後のかたまりが「スポッ」と抜けて、肌がぷるっとはねかえる。袋は残る（ピンセットで抜く見せ場は、そのまま）
   - 穴をあける前・吸いきったあとに当てても、肌がノズルの中へ持ちあがる（ckBulge）
   - 肌の上に出た中身も吸える（前は押しのけていた）
   - 縫ってあるとき：吸いついて少しすると糸が切れて、また出る（指でしぼるときと同じ ccRip） */
let CSK=null,CSK_MOD=null;const _ckO=[0,0,0],_ckP=new THREE.Vector3(),_ckQ=new THREE.Vector3(),_ckS=new THREE.Vector3(),_ckL=[0,0,0],CK_R=.0046,CK_T=[14,8,4.8,2.7],CK_NT=[1.25,1,.8],CK_V=[.013,.02,.031,.052],CK_END=.045,
  CK={snap:false,x:null,t:0,ph:0,flow:0,snd:0,gt:0,fin:0,rip:0,air:0,z0:0,cnt:0,used:0};
/* タンクにあるものの数（角栓の本数＋粉瘤の中身を本数に直したもの）。札・「見る」・「取り出す」が使えるか */
const sucN=()=>SU.tank.length+SU.items.length+(CSK&&CSK.vol+CSK.segs.length>1e-3?Math.max(1,Math.round(CSK.vol*60)):0);
function ckTank(dt){if(!CSK||!suc||!suc.g.visible)return false;if(CSK_AT!==suc){CSK_AT=suc;CSK.attach(suc);}suc.toTankDir(SU_DOWN,_ckP);return CSK.tank(dt,_ckP.x,_ckP.y,_ckP.z);}
let CSK_AT=null;
function ckReset(){CK.snap=false;document.body.classList.remove('cksuck');CK.x=null;CK.flow=0;CK.t=0;CK.fin=0;if(CSK)CSK.clear();}
/* ノズルがはなれた・道具をかえた：穴につながったひもを切り、肌をもどす */
function ckLeave(){if(CSK)CSK.release();if(CK.snd){CK.snd=0;if(SX.ready)SX.level('zubo',0);}CK.flow=0;
  if(CK.snap){CK.snap=false;document.body.classList.remove('cksuck');const x=CK.x;CK.x=null;if(x&&x.CY.st.on&&!x.SK.done)x.CY.level=lerp(.0012,.0044,1-Math.pow(ckFm(x.CY.st),.6));}
  for(const x of CYS)if(x.CY.st.su.h!==0){x.CY.st.su.h=0;x.CY.st.dirty=true;}S.dirty=true;}
const ckFm=st=>{let m=0;for(const f of st.fill)m+=f;return m/st.fill.length;};
/* 指の下に、肌に出た中身があるか（あるときは、穴へ寄せずに、そこを吸う） */
const ckOn=(x,y)=>{let c=0;if(ooze&&ooze.n)ooze.take(x,y,suc.RI*.8,null,()=>{c++;return false;});return c>0;};
/* 穴に吸いつく。SU.tc・SU.tn（ノズルの行き先）を、穴のまんなか・穴の向きに入れかえる */
function ckSnap(on,st,tg){const shut=cyOn()&&CY.st.shut&&ckFm(CY.st)<=CK_END;   /* 中身が残ったまま縫いきったときは、吸いつける（糸が切れて、また出る） */
  if(CK.snap&&(!on||CK.x!==CYA||!cyOn()||shut||CC.patch===1||SK.done||SK.ph!=='idle'))ckLeave();
  if(!on||!cyOn()||!CY.st.hole||shut||CC.patch===1||SK.done||PN.ph!=='idle'||SK.ph!=='idle')return;
  CY.loc(tg.p,_ckL);const d=Math.abs(_ckL[2])<.02?Math.hypot(_ckL[0],_ckL[1]):1,b=pnPx(CY.seatP(_ckP)),bx=b[0],by=b[1],a=pnPx(tg.p),px=Math.hypot(a[0]-bx,a[1]-by);
  if(CK.snap){if(d>.014&&px>70){ckLeave();return;}}
  else if(d<Math.max(CK_R,suc.RI*.8)||(d<.012&&px<34&&!ckOn(_ckL[0],_ckL[1]))){CK.snap=true;CK.x=CYA;CK.t=0;CK.fin=0;CK.rip=0;CK.cnt++;document.body.classList.add('cksuck');if(CC.oint)CC.oint=0;if(ooze&&ooze.clearWell())ooze.draw();
    if(SNEW&&SX.ready)SX.shot('nupo',.45,.05);else sndTick(.7);if(navigator.vibrate)try{navigator.vibrate(8);}catch(e){}if(CK.cnt===1)track('cyst_suck',{pw:SU_PW,nz:SU_NZ,who:WHO});}
  else return;
  CY.seatP(SU.tc);SU.tn.copy(CY.N);}
/* 肌がノズルの中へ持ちあがる（いまの吸引器のばね SU.a にのせるので、ぷるっと動く）。穴の前はふくらみごと、大きく */
function ckBulge(on){for(const x of CYS){const st=x.CY.st;if(!st.on)continue;let h=0;if(x===CYA&&SU.has&&SU.live){x.CY.loc(SU.c,_ckL);const r=Math.hypot(_ckL[0],_ckL[1]);
      if(Math.abs(_ckL[2])<.02&&r<.016&&CC.patch!==1){const near=1-ss(.009,.016,r),fm=ckFm(st);h=-SU.a*near*(st.hole?(CK.snap?.55:.7):1.15+.5*fm)*(SU_NZ===2?1.15:1);
        if(on&&!st.hole)h*=1+.13*Math.sin(S.t*7.3);   /* 穴の前：中身が、出口をさがして波うつ */
        h=clamp(h,-.0009,suc.RI*.7);st.su.x=_ckL[0];st.su.y=_ckL[1];st.su.r=suc.RI*1.02;}}
    if(Math.abs(h)<4e-6)h=0;if(h!==st.su.h){st.su.h=h;st.dirty=true;}}}
/* 手もとの向き（粉瘤の上だけ）：管の中をのぼる所が見せ場なので、管とタンクがこちらへ突き出てかぶらない向きを、肌の面の24の向きからえらぶ（いつもの「上・少し右」に近いもの） */
function ckHome(o){if(!cyOn()||!SU.has)return;CY.loc(SU.c,_ckL);if(Math.abs(_ckL[2])>.02||Math.hypot(_ckL[0],_ckL[1])>.016)return;const n=SU.n,r0=pnPx(SU.c)[0]>canvas.clientWidth*.45?-.1:.14;vB.setFromMatrixColumn(cam.matrixWorld,2);
  _ckP.copy(o);_ckQ.crossVectors(n,_ckP).normalize();let best=-1e9;for(let k=0;k<24;k++){const a=k/24*Math.PI*2,c=Math.cos(a),q=Math.sin(a);_ckS.copy(_ckP).multiplyScalar(c).addScaledVector(_ckQ,q);const f=_ckS.dot(vUp)*.8+_ckS.dot(vR)*r0-1.5*Math.max(0,_ckS.dot(vB)-.05);if(f>best){best=f;o.copy(_ckS);}}}
/* 毎コマ：吸う・管の中を進める・肌の上の中身・音 */
function ckStep(dt,on){if(!CSK){if(!on||!cyOn())return false;try{CSK=CSK_MOD.createSuck(THREE,{color:n=>cyCol(n,0)});}catch(e){console.warn('粉瘤を吸う部品',e);CSK_MOD=null;return false;}}
  if(CSK_AT!==suc){CSK_AT=suc;CSK.attach(suc);}let flow=0,live=false;const nzR=SU_NZ===0?.00165:.0021;
  if(on&&CK.snap&&CK.x===CYA&&suc.g.visible){const st=CY.st,NS=CY.NS;CK.t+=dt;CK.used=1;let fm=ckFm(st);
    /* 穴のまんなかを、ノズルの中の座標で */
    CY.holeP(_ckP);suc.g.worldToLocal(_ckP);CSK.hole.set(clamp(_ckP.x,-.0012,.0012),clamp(_ckP.y,-.0012,.0012),0);const s0=clamp(_ckP.z,-.003,.004)-.0022;
    if(CC.n&&fm>CK_END){CK.rip+=dt;if(CK.rip>.55){CK.rip=0;ccRip();CK.t=.2;}}
    else if(fm>CK_END){const T=CK_T[SU_PW]*CK_NT[SU_NZ],rmp=ss(.12,1.35,CK.t),E=SU.E;CK.ph+=dt*(5.5+2.6*SU_PW)*(.7+.3*rmp);const pul=.45+1.1*Math.pow(.5+.5*Math.sin(CK.ph),1.6);   /* ならすと、だいたい1 */
      const want=dt/T*rmp*pul*E;let out=0;for(let k=0;k<NS;k++){const f=st.fill[k],q=Math.min(f,want*(.55+.45*f/Math.max(.05,fm)));st.fill[k]=f-q;out+=q;}out/=NS;fm-=out;
      const g=CSK.begin(nzR*.8,s0),up=g.h<.001?.0042:.006+(CK_V[SU_PW]-.006)*ss(0,.012,g.h);   /* 穴の中では、じわっと。ノズルに入ると、だんだん速く */
      CSK.push(g,up*(.35+.65*rmp)*pul*E*dt,out,s0,nzR*(.88+.2*pul*.6));flow=clamp(rmp*(.35+.65*pul/1.55)*E,0,1);
      st.trauma=Math.min(.55,st.trauma+dt*.01);if(CY.level!==.0004){CY.level=.0004;}st.dirty=true;
      const pc=cyCol(.5,0);CY.WU.uCol.value.setRGB(pc[0]*.97,pc[1]*.97,pc[2]*.97);
      if(fm<=CK_END)ckPop(st,fm,s0,nzR);}
    else if(fm>0&&!CK.fin&&CK.t>.35)ckPop(st,fm,s0,nzR);
    else{CK.air=1;if(BLOOD_ON&&SU.P>.9&&Math.random()<dt*.8){CY.bleedRing(.35,.16);st.dirty=true;}}}   /* もう中身がない：肌が吸いつくだけ */
  else CK.air=0;
  /* 肌の上に出た中身も、ノズルの下の分を吸う */
  if(on&&suc.g.visible&&SU.P>.3)cyEach(()=>{if(!ooze||!ooze.n)return;CY.loc(SU.c,_ckL);if(Math.abs(_ckL[2])>.02||Math.hypot(_ckL[0],_ckL[1])>.034)return;const pr=1-Math.exp(-dt*(4+3.5*SU_PW)*SU.P);let n=0;
    ooze.take(_ckL[0],_ckL[1],suc.RI*(CK.snap?1.9:SU_PW===3?1.6:1.2),(dx,dy,r)=>{n++;CSK.feed(.0011/CY_LTOT,Math.min(nzR,r*1.45));},()=>Math.random()<pr);
    if(n){flow=Math.max(flow,.35+.1*Math.min(4,n));ooze.draw();CK.used=1;}});
  if(CSK.segs.length&&CSK.step(dt,SU_PW===0?.6:SU_PW===3?1.8:1.1))live=true;
  CK.flow+=(flow-CK.flow)*(1-Math.exp(-dt*(flow>CK.flow?14:9)));if(CK.flow<.01)CK.flow=0;
  /* 音：ずぼぼ（zubo）＋にゅる＋ときどき、ぬちっ */
  if(CK.flow>0||CK.snd){const f=CK.flow,q=SNEW?1:.75;if(SX.ready){SX.level('zubo',f*(.55+.12*SU_PW)*q,(SU_PW-1)*.35);SX.level('nyuru',f*.5*q,.3);}CK.snd=f>0?1:0;CK.gt+=dt*f*4.2;if(CK.gt>=1){CK.gt-=1+Math.random();if(SNEW&&SX.ready)SX.shot('nuchi',.22+.2*Math.random(),.05);else sndTick(.3+.35*Math.random());if(navigator.vibrate)try{navigator.vibrate(4);}catch(e){}}}
  return live||CK.flow>0||CK.snap;}
/* 最後のかたまりが、スポッと抜ける */
function ckPop(st,fm,s0,R){for(let k=0;k<st.fill.length;k++)st.fill[k]=0;const g=CSK.begin(R,s0);CSK.push(g,.0015,fm,s0,R*1.12);CSK.release(4.2);CK.fin=1;CK.flow=.9;CK.t=9;
  SU.v+=SU_NZ===2?.09:.055;st.trauma=Math.max(st.trauma,.4);CY.level=.0044;CY.WU.uCol.value.setRGB(.72,.5,.47);if(BLOOD_ON){CY.bleedRing(.7,.26);}st.dirty=true;
  if(SNEW&&SX.ready){SX.shot('nupo',1,0);SX.shot('puchi',.35,0);}else sndPop(1);if(navigator.vibrate)try{navigator.vibrate([18,40,10]);}catch(e){}track('cyst_sucked',{pw:SU_PW,nz:SU_NZ,who:WHO});}

/* ===== 粉瘤のパンチ（2026-12-20、技術試作1の2。粉瘤摘出の PN の写し） =====
   針・消毒と同じ持ち方：1本指で当てる（指のときの先は、指の ofs('P') 上）。マウスは、のせると出る。
   黒い点の近く（顔の上で 4.5mm・画面で 30px）で押すと、刃が黒い点に吸いつく（PN.snap）。押しているあいだ、パンチが回って、少しずつ切れていく。
   かかる時間（2026-12-20、作者の声「簡単に穴があきすぎる。時間をかけて、ぐりぐりやりたい」）：押しているだけで約8秒（PN_T0）、指を左右にぐりぐり動かすと約4秒（PN_T1）。速く動かしても、それより大きくは縮まない（PN.wig が頭打ち）。前は約1.5秒。
   進み具合は、刃が沈む・切れ目の輪が深くなる・血がにじむ・ぐりぐりに合わせて肌がねじれる（CY.st.tw）で見せる（線や％は出さない）。はなしても進み具合は残る
   切れると穴があき（CY.st.hole）、皮膚の栓がパンチについて上がり、横にねかせて見せてから片づく。
   黒い点のほかを押したときは、肌が少しへこむだけ（必ず何か反応する決まり）。粉瘤が なし・部長でないときは、札が出ない＝この処理は1行も回らない */
const PN={mode:false,ph:'idle',prog:0,spin:0,snap:false,show:0,t:0,has:false,plug:null,pd:0,pr:0,lift:1,live:false,mvpx:0,mvdx:0,wig:0,wd:0,bl:0,n:0,c:new THREE.Vector3(),nn:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),ax:new THREE.Vector3(0,0,1)};
const PN_T0=8,PN_T1=3.5,PN_WPX=200;   /* PN_WPX＝「ぐりぐり」とみなす速さ（1秒に動かした px。ゆっくり左右に往復するくらい） */
let pstroke=null,punch=null,CYT_MOD=null,CYB=clamp(+store.get('kakusen_cyst_blood',40)||0,0,100),CYC=(v=>Number.isFinite(+v)&&v!==null&&v!==''?clamp(Math.round(+v),0,100):55)(store.get('kakusen_cyst_col',null));
const _cyL=[0,0,0],_cyP=new THREE.Vector3(),_cyQ=new THREE.Vector3(),_cyH=new THREE.Vector3(),_cyN=new THREE.Vector3(),_cyR=new THREE.Vector3(),_cyU=new THREE.Vector3(),_cyB=new THREE.Vector3(),_cyPl=new THREE.Plane();
function pnAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('P')),y+(type==='mouse'?0:ofY('P')));}
function pnPx(p){_cyQ.copy(p).project(cam);const w=canvas.clientWidth,h=canvas.clientHeight;return [(_cyQ.x+1)/2*w,(1-_cyQ.y)/2*h];}
function pnPlugOff(){if(PN.plug){punch.sp.remove(PN.plug.g);PN.plug.dispose();PN.plug=null;}}
function pnKill(){pstroke=null;PN.has=false;PN.show=0;PN.snap=false;PN.lift=1;PN.pr=0;PN.mvpx=PN.mvdx=PN.wig=PN.wd=0;if(CY&&CY.st.tw){CY.st.tw=0;CY.st.dirty=true;}if(PN.live){PN.live=false;tentOff();}if(CY&&(PN.pd||CY.st.pd)){PN.pd=0;CY.st.pd=0;CY.st.dirty=true;}
  if(PN.ph!=='idle'){pnPlugOff();PN.ph='idle';PN.prog=0;}if(punch)punch.g.visible=false;if(PN.snd){PN.snd=0;sndMove(0);}}
/* ===== 粉瘤：指でしぼる（2026-12-20、技術試作1の3。粉瘤摘出の fingerStep と ooze.js の写し） =====
   - 道具は、いまの「指」のまま（カメラ固定 → 2本指ではさむ／マウスは左クリックしたまま。強さ・範囲のつまみも同じ）。粉瘤の上では、同じ押し方で粉瘤をしぼる
   - 穴があく前：はさむとまんなかが張る（中身が逃げる）。マウスで片側を押すと、反対側がふくらむ（これは cyst.js の pre の tb）。中身は出ない
   - 穴があいたあと：はさんだ向きの中身（8つの向きに分けて持っている CY.st.fill）が、穴からひも（ooze）になって出る。押す場所を変えないと、ほかの向きの分が残る。
     強く押すほど太く・速く出る。にゅる、にゅると脈をうつ。出た分だけ、ふくらみがしぼむ。穴の中の面（CY.level）も下がる
   - 2本の指ではさんでいるあいだ（kq）は、まんなかの丸い沈み（PU）をやめて、指の所の2つのへこみ（CY.st.dents）にする。へこみは「道具が読む形」にも入れてある（手がへこみの底にのる）
   - 強さのつまみ：出る速さ（FM）。範囲のつまみ：穴からどこまで離れて効くか（sc）。はさむときは、指が穴の 2〜4mm まで寄っても出る（つまむと指が寄るため）。マウスは 4〜6.6mm から
   - 音：にゅる（sound.js の nyuru。いつもの音のときは 0.7倍）＋ときどき小さな音。fgStep の onEv（sndMove）のあとに鳴らす（cyStep） */
const CQ_K=window.CYSUCK_OK?.6:.34,CQ_W=window.CYSUCK_OK?.2:.1;   /* しぼって出る速さと、はさんでいない向きの分も出る割合。2026-12-22 に .34・.1 から上げた（待たされる、の声） */
const mkCQ=()=>({stamp:-1,flow:0,ph:0,wx:0,gt:0,snd:0,lv:0,sq:0,P:0});let CQ=mkCQ(),ooze=null,CYO_MOD=null;const _cyL1=[0,0,0],_cyL2=[0,0,0],CY_LTOT=.2;   /* CY_LTOT＝中身ぜんぶの長さ（ひもにして、m） */
function cyQReset(){cyBack=null;if(ooze)ooze.reset();CQ.stamp=-1;CQ.flow=0;CQ.gt=0;CQ.sq=0;if(CQ.snd){CQ.snd=0;if(SX.ready)SX.level('nyuru',0);}if(CY){CY.DU.uF1.value.z=0;CY.DU.uF2.value.z=0;}}
function cyKq(c){if(!ooze||!cyOn()||FG.two<=.001)return 0;CY.loc(c,_cyL1);if(Math.abs(_cyL1[2])>.02)return 0;return FG.two*(1-ss(.013,.019,Math.hypot(_cyL1[0],_cyL1[1])));}
/* 中身の色（2026-12-20、作者の声：本物はもう少し茶色っぽい・黒っぽいらしい。標準を茶色寄りにして、つまみで変えられるように）。
   設定の「肌と角栓」の「粉瘤の中身の色　白っぽい〜茶色っぽい」（#lk_cyc、スマホに kakusen_cyst_col、はじめ 55）。前は角栓の色のつまみ（S.look.tint）から決めていた白〜うす黄。
   n＝ひもにそった色むら（0〜1）、bl＝血のまじり。色は sRGB で返す（cystooze.js が 2.2 乗して持つ） */
const CY_PAL=[[0,.955,.935,.86],[.3,.85,.77,.64],[.6,.63,.52,.41],[.85,.42,.32,.25],[1,.25,.19,.155]];
function cyCol(n,bl){const t=clamp(CYC/100+(n-.5)*(.16+.1*CYC/100),0,1);let a=CY_PAL[0],b=CY_PAL[1];for(let i=1;i<CY_PAL.length;i++){if(t<=CY_PAL[i][0]||i===CY_PAL.length-1){a=CY_PAL[i-1];b=CY_PAL[i];break;}}
  const u=clamp((t-a[0])/(b[0]-a[0]),0,1);return [lerp(lerp(a[1],b[1],u),.6,bl),lerp(lerp(a[2],b[2],u),.3,bl),lerp(lerp(a[3],b[3],u),.26,bl)];}
function cyPaste(){const n=clamp(.5+.38*Math.sin(ooze.S.out*310)+.22*Math.sin(ooze.S.out*1270),0,1),bl=BLOOD_ON?clamp((CY.st.trauma-.25)*.5,0,.25)*(CY.st.fm<.3?1:.3)*clamp(CYB/40,0,1.5):0;return cyCol(n,bl);}
function cyRecolor(){if(CSK)CSK.recolor();if(!ooze)return;ooze.recolor(i=>cyCol(clamp(.5+.38*Math.sin(i*.37)+.22*Math.sin(i*1.53),0,1),0));if(cyOn()&&CY.st.hole&&!SK.done){const e=ss(.2,.04,CY.st.fm),pc=cyCol(.5,0);CY.WU.uCol.value.setRGB(lerp(pc[0]*.97,.72,e),lerp(pc[1]*.97,.5,e),lerp(pc[2]*.97,.47,e));CY.st.dirty=true;}ooze.draw();S.dirty=true;}
function cyFinger(dt,on,ms,kq,FM,sc){if(!cyOn())return;const st=CY.st,two=!!(FG.has2&&FG.two>.02);CY.loc(FG.c,_cyL1);const cx=_cyL1[0],cy=_cyL1[1],r1=Math.hypot(cx,cy);if(Math.abs(_cyL1[2])>.02||r1>.03)return;
  let bx=-cx,by=-cy,r=r1;if(two){CY.loc(FG.c2,_cyL2);bx=_cyL2[0];by=_cyL2[1];r=(r1+Math.hypot(bx,by))/2;}CQ.stamp=S.t;CQ.P=FG.P;
  const pair=two?FG.two:0,ux=r1>1e-6?cx/r1:1,uy=r1>1e-6?cy/r1:0,U1=CY.DU.uF1.value,U2=CY.DU.uF2.value;
  /* へこみ（はさんだとき）と、まんなかの張り */
  {const dd=Math.max(0,FG.a)*(1.15+.85*st.fm)*kq,d0=st.dents[0],d1=st.dents[1];   /* しぼむほど浅く（中身がつまっているあいだは、深くつまめる） */
    if(dd>0||d0.d>0||d1.d>0||st.bulge.b>0){d0.x=cx;d0.y=cy;d0.d=dd;d1.x=bx;d1.y=by;d1.d=two?dd:0;const bk=clamp(dd/.0022,0,1)*(1-ss(.008,.013,r))*st.fm;st.bulge.x=0;st.bulge.y=0;st.bulge.b=(st.hole?.0004:.0011)*bk*(r<.0028?.4:1);
      U1.set(cx,cy,clamp(dd/.0012,0,1));U2.set(bx,by,two?clamp(dd/.0012,0,1):0);st.dirty=true;}}
  let flow=0;
  if(st.hole&&on&&CC.n&&!SK.done&&FG.P>.55&&st.fm>.03)ccRip();   /* 中身が残ったまま縫ってあるとき：強くしぼると糸が切れて、また開く（行き止まりを作らない） */
  if(st.hole&&on&&!CC.n&&FG.P>.3&&st.fm>.03){if(CC.oint)CC.oint=0;const rs=clamp(sc/1.1,.7,1.45),zone=(two?ss(.002,.0042,r):ss(.0038,.0066,r))*(1-ss(.0125*rs,.0172*rs,r)),pw=Math.pow((FG.P-.3)/.7,1.5),af=Math.atan2(cy,cx),af2=Math.atan2(by,bx),NS=CY.NS;CQ.ph+=dt*(5+9*FG.P);
    const pulse=.5+.5*Math.pow(.5+.5*Math.sin(CQ.ph),1.5),K=CQ_K*zone*pw*pulse*dt*(FM/.56);let out=0;
    for(let k=0;k<NS;k++){const a=k/NS*Math.PI*2,w1=Math.max(0,Math.cos(a-af)),w2=Math.max(0,Math.cos(a-af2))*pair,wk=two?CQ_W+w1*w1+w2*w2:CQ_W+2*w1*w1,f=st.fill[k],floor=.03;if(f<=floor)continue;const dq=Math.min(f-floor,K*wk*Math.pow(f,.55));st.fill[k]=f-dq;out+=dq;}
    if(out>0){const len=out/NS*CY_LTOT,v=len/dt;flow=clamp(v/.02,0,1);st.dirty=true;
      /* 出る向き：穴の軸から、片側押しなら指と反対へ。ゆっくり首をふる（とぐろを巻く） */
      CQ.wx+=dt*(1.3+flow);const tl=.5*(1-pair),dxn=-ux*tl+.3*Math.sin(CQ.wx*1.7)+.16*Math.sin(CQ.wx*4.3+1),dyn=-uy*tl+.3*Math.cos(CQ.wx*1.3)+.16*Math.sin(CQ.wx*3.7),dl=Math.hypot(dxn,dyn,1);
      ooze.emit(dt,v,[dxn/dl,dyn/dl,1/dl],lerp(.001,.00165,ss(0,.8,flow))*(.93+.14*Math.sin(ooze.S.out*900)),cyPaste());st.trauma=Math.min(.75,st.trauma+dt*.012*(1+FG.P));CQ.sq=1;}
    else ooze.emit(dt,0);
    if(BLOOD_ON&&st.fm<.1&&FG.P>.8&&Math.random()<dt*2){CY.bleedRing(.5,.25);st.dirty=true;}}   /* 中身がなくなってから強くしぼると、血がにじむ */
  else ooze.emit(dt,0);
  if(st.hole&&!SK.done){const lv=lerp(.0012,.0044,1-Math.pow(st.fm,.6))-flow*.0008;if(Math.abs(lv-CQ.lv)>1e-5){CQ.lv=lv;CY.level=lv;st.dirty=true;}const e=ss(.2,.04,st.fm),pc=cyPaste();CY.WU.uCol.value.setRGB(lerp(pc[0]*.97,.72,e),lerp(pc[1]*.97,.5,e),lerp(pc[2]*.97,.47,e));
    if(flow===0&&st.fm<.075&&ooze.clearWell())ooze.draw();}
  CQ.flow=flow;
  if(on&&FG.a>.0004){ooze.push(cx,cy,Math.min(.0054,r1-.002));if(two)ooze.push(bx,by,Math.min(.0054,Math.hypot(bx,by)-.002));}}   /* 指が、出た中身を横へ押しのける（穴の出口までは押さない：出てきたひもが、ちぎれるため） */
/* ===== 粉瘤：しぼっている途中の、指とティッシュの行き来（2026-12-20、技術試作3の2。作者の声「ある程度出てきたら、ティッシュでふくのをうながしたい」） =====
   - うながす文は cystguide.js（肌の上の中身がたまったら midWipe、ふいて減ったら toBack）。うながすだけで、ふかなくてもしぼりつづけられる
   - しぼっている途中（cySq）に指からティッシュへ持ちかえたら、カメラを固定していたかを覚えておく（cyBack）。ティッシュを見せて・しまうと、指にもどる。指にもどったら、固定したまま（粉瘤が画面に入っているときだけ）
   - 粉瘤のない人・しぼりおわったあとは、今までどおり（ティッシュのあとはプッシャー） */
let cyBack=null;const cySq=()=>!!(cyOn()&&CY.st.hole&&!SK.done&&CY.st.fm>.12);
function cyBackTo(){const mo=!$('#toolMenu').hidden,o=ORB.on;if(o)cyBack.lock=false;setTool('finger');toolPrev='wipe';toolUI();if(o)orbSet(1);if(mo)menuSet(true);}   /* 持ちかえの一覧・カメラを押してしまったときは、それをとじない */
function cyBackLock(){const b=cyBack;cyBack=null;if(!b||!b.lock||!cySq()||!cygView())return;FGG.done=true;fgLockSet(true,'back');}   /* FGG.done：もどってきた人に、指の案内をはじめから出さない */
/* ===== 粉瘤：ぬぐう（2026-12-20、技術試作2の4） =====
   - いまのティッシュのまま。ティッシュの下（だ円）に入った中身の粒は、肌からなくなってティッシュにのる（cystwipe.js の paste＝厚み、tis.pus＝まわりのしみ）。血は CY.soak（量の控え）から tis.blood へうつし、肌の血（CY.unbleed）をうすくする
   - 穴の中の中身・袋は、拭いてもそのまま。出た中身だけ
   - 化粧水のコットン・消毒の綿球も、当てた所の中身と血を吸う（cyDab。どちらも綿の下で消えるだけ）
   - ほかの道具（プッシャー・ヘラ・吸引器・針・ピンセット）は、中身を横へ押しのける（cyPush。前はすり抜けた） */
let paste=null,CYW_MOD=null;const _cyL3=[0,0,0],_cyW=new THREE.Vector3();
function cyWipe(c,mv,vx,vy){if(CC.oint>0){CY.loc(c,_cyL3);if(Math.abs(_cyL3[2])<.02&&Math.hypot(_cyL3[0],_cyL3[1])<.01){CC.oint=Math.max(0,CC.oint-mv*70);S.dirty=true;}}   /* 塗った軟膏も、ふくと取れる */
  if(!paste&&CYW_MOD&&tis)paste=CYW_MOD.createPaste(THREE,{tis});CY.loc(c,_cyL3);const x=_cyL3[0],y=_cyL3[1];if(Math.abs(_cyL3[2])>.02||Math.hypot(x,y)>.034)return;
  const toT=(dx,dy)=>{_cyW.copy(CY.Tx).multiplyScalar(dx).addScaledVector(CY.Ty,dy);return [_cyW.dot(TS.t),_cyW.dot(TS.b)];},st=clamp(mv/.0009,0,1),ang=mv>2e-5?Math.atan2(vy,vx):0,vx0=Math.cos(ang),vy0=Math.sin(ang),pl=[];let q=null;
  const n=ooze?ooze.take(x,y,.0118,(dx,dy,r,col)=>{const X=q[0]*.45-vx0*.0016*st+(Math.random()-.5)*.0036,Y=q[1]*.45-vy0*.0016*st+(Math.random()-.5)*.0032;   /* 指の腹の下へ寄せて、なぞった向きと反対へ少しずらす（ふちで取れるので、そのままだと片側にかたまる） */
      if(paste)paste.add(X,Y,r,col,ang+(Math.random()-.5)*.7,st);if(pl.length<26&&Math.random()<.4)pl.push({X,Y,a:.34,r:r*1.7,col});},(dx,dy)=>{q=toT(dx,dy);return (q[0]/.0108)**2+(q[1]/.0086)**2<1;}):0;
  if(n){TS.cyN=(TS.cyN||0)+n;CQ.wiped=(CQ.wiped||0)+n;if(pl.length&&tis.pus)tis.pus(pl);ooze.draw();S.dirty=true;}
  TS.cyD=(TS.cyD||0)+mv;if(TS.cyD>.0004||n){TS.cyD=0;const bl=[];if(CY.soak(x,y,.0078,.45,bl)){const L=[];for(const b of bl){const p=toT(b.x-x,b.y-y);if((p[0]/.0084)**2+(p[1]/.0068)**2<1)L.push({X:p[0],Y:p[1],a:b.a*.55,r:b.r});}if(L.length&&tis.blood&&BLOOD_ON){tis.blood(L);TS.cyN=(TS.cyN||0)+1;}CY.unbleed(x,y,.0086,.5);CY.st.dirty=true;S.dirty=true;}}}
const cyTisH=(X,Y)=>{const h=tisH(X,Y);return h===null?null:h+.0005;};   /* 粉瘤の重ねる絵（赤み・血）は、ななめで欠けないように奥行きを少し手前に寄せてあるので、その分だけティッシュを浮かせる（絵がティッシュの上に透けた） */
function cyDab(c,R){if(!cyOn())return;CY.loc(c,_cyL3);const x=_cyL3[0],y=_cyL3[1];if(Math.abs(_cyL3[2])>.02||Math.hypot(x,y)>.02+R)return;if(ooze&&ooze.take(x,y,R)){ooze.draw();S.dirty=true;}if(CY.soak(x,y,R,.4)){CY.unbleed(x,y,R*1.1,.4);CY.st.dirty=true;S.dirty=true;}}
function cyPush(){const a=[],P1=(p,R)=>{CY.loc(p,_cyL3);const r=Math.hypot(_cyL3[0],_cyL3[1]);if(Math.abs(_cyL3[2])<.02&&r<.034)ooze.push(_cyL3[0],_cyL3[1],CQ.flow>0?Math.min(R,r-.002):R);};
  if(stroke&&stroke.hit){if(TW.mode){if(TW.ph==='idle'||TW.ph==='miss')P1(TW.tip,.0012);}else if(PR.has&&PR.lift<.5)P1(PR.c,.0027);}
  if(hstroke&&hstroke.hit&&hera&&HR.ph==='idle'&&HR.has)for(let k=-2;k<=2;k++)P1(_cyW.copy(HR.c).addScaledVector(HR.ey,k*hera.W*.22),.0024);
  if(!CSK&&sstroke&&sstroke.hit&&suc&&SU.has)P1(SU.c,suc.RI*1.3);   /* 2026-12-22：吸引器は、押しのけずに吸う（ckStep）。部品が読めなかったときだけ、前のまま */
  if(nstroke&&nstroke.hit&&NX.has)P1(NX.c,NX.mode==='ndl'?.0007:.0024);}
/* ほかの粉瘤も、とまるまで進める（中身が落ちつく・ガーゼが当たる・はがれる） */
function cySteps(dt){let live=false;const a=CX;cyEach(x=>{if(x!==a&&ooze&&cyStep(dt))live=true;});if(ooze&&cyStep(dt))live=true;return live;}
function cyStep(dt){const st=CY.st,act=CX===CYA;let live=false;if(act&&ooze&&ooze.n&&(stroke||hstroke||sstroke||nstroke))cyPush();
  if(CQ.stamp!==S.t){   /* 指が粉瘤の上にいない：へこみをもどす・出るのを止める */
    if(CQ.flow>0){ooze.emit(dt,0);CQ.flow=0;}const d0=st.dents[0],d1=st.dents[1],b=st.bulge,U1=CY.DU.uF1.value,U2=CY.DU.uF2.value;
    if(d0.d||d1.d||b.b||U1.z||U2.z){const k=Math.exp(-dt*24);d0.d*=k;d1.d*=k;b.b*=k;U1.z*=k;U2.z*=k;if(d0.d<3e-6)d0.d=0;if(d1.d<3e-6)d1.d=0;if(b.b<3e-6)b.b=0;if(U1.z<.01)U1.z=0;if(U2.z<.01)U2.z=0;st.dirty=true;live=true;}}
  {const fl=CQ.flow;if(fl>0||CQ.snd){if(SX.ready)SX.level('nyuru',fl*(SNEW?1:.7),CQ.P);else sndMove(fl*5);CQ.snd=fl>0?1:0;
      CQ.gt+=dt*fl*6;if(CQ.gt>=1){CQ.gt-=1+Math.random();if(SNEW&&SX.ready)SX.shot('nuchi',.2+.15*Math.random(),.05);else sndTick(.35+.4*Math.random());}}}
  if(ooze.step(dt)){ooze.draw();live=true;}
  if(skStep(dt))live=true;
  if(ccStep(dt))live=true;
  if(act){cyAuto(dt);cygStep(dt);}
  return live||CQ.flow>0;}
/* ===== 粉瘤：ピンセットで袋を抜く・見せ場（2026-12-20、技術試作2の5・6。粉瘤摘出の SC と、吸引器の「取り出す」の紙の写し） =====
   - 道具は、いまのピンセットのまま。穴のふち（まんなかから 3.8mm・画面で 30px）で押すと、袋の口をつまむ（TW.ph＝'sac'）。指を動かした分だけ先が動き、そのぶん肌から離れる（角栓と同じ 0.6 倍）
   - 袋は「はり」e（穴から先までの距離 − 出ている長さ）に合わせて、ずるずる出てくる。はりが eT をこえる（速く引く）と破れて、切れはしがピンセットに残る。残り（SK.rem）は、もう一度つまむ
     中身がたくさん残っているほど、袋は穴を通りにくく、ゆっくり出る（抜けはする。2026-12-20 夜まで fm > .14 だと、すぐ破れて「しぼりきらないと進めない」になっていた）
   - とちゅうで指をはなすと、出ている分は肌の上にねる（SK.limp）。その上をつまむと、つづきから
   - 「ピンセットでちぎれる　なし」（TW_NB）：破れない。はりをこえる分は、そのまま袋が出てくる（中身が残っているときは、先が袋に引きもどされて、ゆっくり）。抜けたら、指をはなすまで持ったまま
   - ぜんぶ出ると（SK.done）、ふくらみが平らになり、穴の中は赤い。少しぶら下げて見せたあと、下から白い紙が来て、その上に袋を置く → いまの見せ場（SV：回す・寄る・ずらす・しまう、アルバムに1枚）
   段（SK.ph）：idle → piece（切れはしを見せる）→ idle ／ idle → dangle（ぶら下げる）→ fly（紙へ）→ show → away → idle
   粉瘤がなければ、cyStep が回らないので、ここは1行も回らない（SK.ph は idle のまま） */
const SK_L=.027,mkSK=()=>({ph:'idle',rem:1,out:0,e:0,thin:0,t:0,k:0,len:0,fat:0,limp:false,ld:[1,0],pieces:0,done:0,seen:0,gn:1,seed:1.7,st0:null,alb:0,L:null,tip0:new THREE.Vector3(),a0:new THREE.Vector3(),ad:new THREE.Vector3(),vis:0,vs:0,sig:0,stl:0});let SK=mkSK();
let sac=null,sacHi=null,CYS_MOD=null,skPaper=null;const _skH=new THREE.Vector3(),_skA=new THREE.Vector3(),_skB=new THREE.Vector3(),_skC=new THREE.Vector3(),_skN=new THREE.Vector3();
function skEnd(o){const s=Math.min(SK.out,.02);return CY.surfP(SK.ld[0]*s,SK.ld[1]*s,o,.0012);}
/* つまむ：穴のふちか、肌の上にねた袋 */
function skTry(st,h){cyPick(h.p);if(!sac||SK.ph!=='idle'||SK.done||!CY.st.hole||PN.ph!=='idle')return false;const [ax,ay]=aimXY(st),near=p=>{const b=pnPx(p);return Math.hypot(ax-b[0],ay-b[1])<30;};CY.loc(h.p,_cyL3);const x=_cyL3[0],y=_cyL3[1];if(Math.abs(_cyL3[2])>.02)return false;
  let ok=Math.hypot(x,y)<.0038||near(CY.holeP(_skA));
  if(!ok&&SK.limp){const L=Math.min(SK.out,.02),s=clamp(x*SK.ld[0]+y*SK.ld[1],0,L);ok=Math.hypot(x-SK.ld[0]*s,y-SK.ld[1]*s)<.004;for(let i=0;i<=8&&!ok;i++)ok=near(CY.surfP(SK.ld[0]*L*i/8,SK.ld[1]*L*i/8,_skA));}
  if(!ok)return false;if(SK.limp)skEnd(TW.P0);else{CY.holeP(TW.P0,.0006);SK.out=0;}SK.limp=false;if(CC.n)ccRip();CC.oint=0;SK.e=0;SK.st0=st;SK.fat=SK.out>.001?SK.fat:CY.st.fm;
  {const b0=pnPx(TW.P0),px0=b0[0],py0=b0[1];vUp.setFromMatrixColumn(cam.matrixWorld,1);const b1=pnPx(_skA.copy(TW.P0).addScaledVector(vUp,.01)),k=Math.hypot(b1[0]-px0,b1[1]-py0)/.01;SK.gn=clamp(.023*k/(Math.max(1,canvas.clientHeight-PANEL)*.36),1,3.2);}   /* 寄って見ているときは、指の動きを大きめに（袋は 2.7cm。そのままだと、引ききる前に指が画面のはしに着く） */
  TW.ph='sac';TW.p=null;TW.q=null;TW.n.copy(CY.N);TW.tip.copy(TW.P0);TW.gap=.0005;TW.openT=0;TW.vis=1;planeAt(ax,ay,TW.P0,TW.W0);sndTick(1);if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}return true;}
/* 指をはなした・道具をかえた：出ている分は、肌の上にねる */
function skRel(){if(TW.ph!=='sac')return;TW.ph='idle';TW.openT=1;sndMove(0);if(!CY)return;if(SK.ph==='piece'){SK.ph='idle';SK.out=0;}
  if(SK.ph==='idle'){if(SK.out>.0015){SK.limp=true;CY.loc(TW.tip,_cyL3);let x=_cyL3[0],y=_cyL3[1],l=Math.hypot(x,y);if(l<.0015){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);_skA.copy(vR).multiplyScalar(.6).addScaledVector(vUp,-.8);x=_skA.dot(CY.Tx);y=_skA.dot(CY.Ty);l=Math.hypot(x,y)||1;}SK.ld[0]=x/l;SK.ld[1]=y/l;}else SK.out=0;}
  SK.e=0;SK.thin=0;CY.st.tent=0;CY.st.dirty=true;S.dirty=true;}
/* 引く（twStep から。TW.ph＝'sac' のあいだ） */
function skPull(st,dt){const cs=CY.st;vB.setFromMatrixColumn(cam.matrixWorld,2);TW.n.copy(vB).lerp(CY.N,.5).normalize();TW.th=.72;
  if(SK.ph==='piece'){SK.t+=dt;sndMove(0);TW.tipT.copy(SK.tip0).addScaledVector(CY.N,.003);TW.tip.lerp(TW.tipT,1-Math.exp(-dt*7));if(SK.t>1.2||(st&&st!==SK.st0)){SK.ph='idle';SK.out=0;TW.ph='idle';TW.openT=1;TW.lock=!!(st&&st===SK.st0);}return;}
  if(SK.ph==='idle'&&!st){skRel();return;}
  if(st&&(SK.ph==='idle'||(SK.ph==='dangle'&&TW_NB))){const [ax,ay]=aimXY(st);if(planeAt(ax,ay,TW.P0,_w1))_w2.subVectors(_w1,TW.W0);else _w2.set(0,0,0);_w2.multiplyScalar(SK.gn);TW.tipT.copy(TW.P0).add(_w2).addScaledVector(CY.N,.6*_w2.length());TW.tip.lerp(TW.tipT,1-Math.exp(-dt*28));}
  if(SK.ph!=='idle')return;
  CY.holeP(_skH,.0002);const L=SK_L*SK.rem,d=TW.tip.distanceTo(_skH),ins=L-SK.out,stk=ss(.1,.9,cs.fm),t0=.0012,eT=.0044*(1-.14*stk),k=lerp(8.5,3.4,stk)*(ins<.004?1.8:1);let e=Math.max(0,d-SK.out),vs=k*Math.max(0,e-t0);
  if(TW_NB&&e>eT*.9){if(stk>.2){TW.tip.lerpVectors(_skH,TW.tip,(SK.out+eT*.9)/Math.max(1e-6,d));e=eT*.9;vs=Math.max(vs,lerp(.02,.0085,stk));}else vs=Math.max(vs,(e-eT*.9)/Math.max(dt,1e-3));}
  const o0=SK.out;SK.out=Math.min(L,SK.out+vs*dt);SK.e=e;SK.vs=vs;SK.thin=clamp((e-t0)/(eT-t0),0,1);
  if(SK.out>o0&&cs.fm>.001){const q=clamp((L-SK.out)/Math.max(1e-6,L-o0),0,1);for(let i=0;i<CY.NS;i++)cs.fill[i]*=q;}   /* 残っていた中身は、袋といっしょに出ていく */
  cs.tent=Math.min(.0011,e*.22);cs.dirty=true;sndMove(Math.min(8,e*900+vs*60));if(SK.thin>.78&&Math.random()<dt*14&&navigator.vibrate)try{navigator.vibrate(4);}catch(x){}
  if(L-SK.out<1e-5){SK.ph='dangle';SK.t=0;SK.len=L*.82+.002;SK.out=0;SK.done=1;CC.dis=0;CC.oint=0;if(CC.patch===2){CC.patch=0;CC.drop=0;CC.pk=0;}   /* 抜いたら、ケアは はじめから（途中で当ててはがしたガーゼを「終わった」と数えない） */
    SK.st0=st;TW.lock=true;cs.tent=0;cs.trauma=Math.max(cs.trauma,.5);sndMove(0);if(SNEW&&SX.ready)SX.shot('nupo',1);else sndPop(1);if(navigator.vibrate)try{navigator.vibrate(22);}catch(x){}
    if(BLOOD_ON)CY.bleedRing(1,.45);skWell();track('cyst_out',{pieces:SK.pieces,nb:TW_NB?1:0});}
  else if(!TW_NB&&e>eT){cs.tent=0;sndMove(0);sndSnap();if(navigator.vibrate)try{navigator.vibrate(12);}catch(x){}if(BLOOD_ON)CY.bleedRing(.8,.3);
    SK.st0=st;if(SK.out>.002){SK.ph='piece';SK.t=0;SK.len=SK.out;SK.rem=Math.max(.22,SK.rem-SK.out/SK_L);SK.pieces++;SK.seed+=1.9;SK.tip0.copy(TW.tip);}else{TW.ph='idle';TW.openT=1;TW.lock=true;}SK.out=0;SK.e=0;SK.thin=0;}}
/* 袋がなくなった穴の中：赤い（「ニキビの血　なし」のときは、血の色なし） */
function skWell(){if(!CY||!SK.done)return;CY.WU.uBlood.value=BLOOD_ON?(.35+.5*clamp(CYB/100,0,1))*(1-.6*CC.dis):0;if(BLOOD_ON)CY.WU.uCol.value.setRGB(.42,.07,.06);else CY.WU.uCol.value.setRGB(.72,.47,.43);CY.level=.0048;CY.st.dirty=true;}
/* 毎コマ（cyStep から）：袋の形、ふくらみの残り、見せ場 */
function skStep(dt){if(!sac)return false;const cs=CY.st;let live=false;
  {const w=SK.done?0:.25+.75*SK.rem;if(Math.abs(cs.wall-w)>1e-4){cs.wall+=(w-cs.wall)*(1-Math.exp(-dt*5));if(Math.abs(cs.wall-w)<=1e-4)cs.wall=w;if(SK.done)for(let i=0;i<CY.NS;i++){cs.fill[i]*=Math.exp(-dt*5);if(cs.fill[i]<1e-3)cs.fill[i]=0;}cs.dirty=true;live=true;}}
  /* ふくらみが変わったら、指をはなして落ちついたときに、道具が肌の形から作った控えを作り直す：当たりのまとまり（pickInit・pkGroups）、ヘラの高さの地図（zfInit）、顔ぜんぶのシートマスク（MKF） */
  {const a=(cs.wall*.13+.87*Math.pow(cs.fm,.85))*CY.A0;if((Math.abs(a-SK.sig)>.0013||SK.done&&a!==SK.sig)&&!stroke&&!fstroke&&!tstroke&&!hstroke&&!pts.size&&!live&&CQ.flow===0){SK.stl+=dt;if(SK.stl>.35){SK.stl=0;SK.sig=a;cyRebuild();}}else SK.stl=0;}
  if(SK.ph==='dangle'){live=true;SK.t+=dt;if(SK.t>.8&&!(TW_NB&&TW.ph==='sac'&&stroke)||TW.ph!=='sac')skFly();}
  if(SK.ph==='fly'||SK.ph==='show'||SK.ph==='away')live=skShowStep(dt)||live;else skPose();
  return live||SK.vis>0&&(CX===CYA&&TW.ph==='sac');}
function cyRebuild(){SK.nb=(SK.nb||0)+1;if(T&&P)pickInit();if(OPVIEW_OK)zfInit();if(MKF)MKF.key=null;}
/* 袋の形（肌につながっている・肌の上にねている・ピンセットからぶら下がっている） */
const skR=()=>SK.ph==='piece'?.002:.0041*Math.pow(SK.len/.0242,.6)*(1+.3*SK.fat),SK_F=.66;   /* ぜんぶ抜けた袋：しぼんだ風船のような、ひらたい袋（SK_F＝つぶれ） */
function skHang(o,u,len,tip,s){const sw=Math.sin(SK.t*5)*Math.exp(-SK.t*2.2)*.25;o.copy(tip).addScaledVector(vUp,-(1-u)*len*s).addScaledVector(vR,((1-u)*sw*len+Math.sin((1-u)*4+SK.seed)*.0012*(1-u))*s).addScaledVector(vB,(1-u)*len*.22*s);return o;}
function skPose(){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);const pf=CYS_MOD.sacProf,RH=CY.RH;SK.vis=1;
  if(CX===CYA&&TW.ph==='sac'&&SK.ph==='idle'&&(SK.out>.0002||SK.e>.0003)){CY.holeP(_skH,-.0012);const d=TW.tip.distanceTo(_skH),sl=Math.max(0,SK.out-d),R=Math.min(.0024,.0008+SK.out*.4)*(1+.45*SK.fat)*(1-.42*SK.thin);_skB.copy(_skH).add(TW.tip).multiplyScalar(.5).addScaledVector(vUp,-sl*.55).addScaledVector(CY.N,-sl*.2);
    sac.shape((u,o)=>{const a=1-u;return o.copy(_skH).multiplyScalar(a*a).addScaledVector(_skB,2*a*u).addScaledVector(TW.tip,u*u);},pf.held(R,RH*.72),{thin:SK.thin,seed:SK.seed,flatN:vB,flat:.5,bloodA:BLOOD_ON?.35:0});}
  else if(SK.limp&&SK.ph==='idle'&&SK.out>.001){const s=Math.min(SK.out,.02),R=Math.min(.0024,.0008+SK.out*.4),px=-SK.ld[1],py=SK.ld[0];
    sac.shape((u,o)=>{const t=u*s,w=Math.sin(u*5+SK.seed)*.0012*u;return CY.surfP(SK.ld[0]*t+px*w,SK.ld[1]*t+py*w,o,u<.08?-.0012*(1-u/.08):R*.32);},pf.held(R,RH*.72),{thin:0,seed:SK.seed,flatN:CY.N,flat:.7,bloodA:BLOOD_ON?.35:0});}
  else if(SK.ph==='piece'||SK.ph==='dangle'){const fr=SK.ph==='dangle',R=skR(),b=BLOOD_ON?1:0;sac.shape((u,o)=>skHang(o,u,SK.len,TW.tip,1),fr?pf.free(R):pf.piece(R),{thin:0,seed:SK.seed,flatN:vB,flat:fr?SK_F:.3,bulb:fr,core:cyCol(.45,0),bloodB:(fr?.15:.4)*b,bloodA:(fr?.2:.5)*b});}
  else{SK.vis=0;sac.hide();}}
/* --- 見せ場：下から白い紙が来て、ピンセットが袋を置く → SV --- */
function skLayout(){place();const w=canvas.clientWidth||1,h=canvas.clientHeight||1,hv=Math.max(1,h-PANEL),W=skPaper.W,H=skPaper.H;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);cam.getWorldDirection(_tv);
  const d=Math.max(.045,cam.position.distanceTo(SK.tip0)*.5);_rc.setFromCamera(ndc(w/2,hv*.47),cam);const dir=_rc.ray.direction,Pc=cam.position.clone().addScaledVector(dir,d/Math.max(.2,dir.dot(_tv))),tv=Math.tan(cam.fov*Math.PI/360),visW=2*d*tv*w/h,visH=2*d*tv*hv/h,sc=Math.min(.88*visW/W,.66*visH/H);
  const n=_tv.clone().multiplyScalar(-.86).addScaledVector(vUp,.51).normalize(),xp=vR.clone().addScaledVector(n,-vR.dot(n)).normalize(),yp=new THREE.Vector3().crossVectors(n,xp);
  return {Pc,qP:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xp,yp,n)),sc,visH,n,vUp:vUp.clone()};}
function skStain(){const c=skPaper.mesh.material.map.image,x=c.getContext('2d'),W=skPaper.W,H=skPaper.H,k=c.width/W,lay=CYS_MOD.sacLay(SK.len,skR(),SK_F,()=>0),pc=cyCol(.4,0).map(v=>Math.round(v*255));   /* 紙にうつった、ぬれたしみ（血と、うすい中身の色） */
  for(let i=0;i<22;i++){const u=.08+.8*i/21,q=lay(u,_skA),r=(.0052*(1-.5*u))*k,X=(q.x/W+.5)*c.width+.0006*k,Y=(.5-q.y/H)*c.height+.0011*k,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(92,74,64,.055)');g.addColorStop(1,'rgba(92,74,64,0)');x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,7);x.fill();}   /* 袋の下の、うすいかげ */
  for(let i=0;i<26;i++){const u=Math.random(),q=lay(u,_skA),r=(.0012+.0022*Math.random())*k,X=(q.x/W+.5)*c.width+(Math.random()-.5)*r*1.6,Y=(.5-q.y/H)*c.height+(Math.random()-.3)*r*1.6,g=x.createRadialGradient(X,Y,0,X,Y,r),rd=BLOOD_ON&&u>.45;
    g.addColorStop(0,rd?`rgba(168,34,32,${.1+.22*CYB/100})`:`rgba(${pc[0]},${pc[1]},${pc[2]},.16)`);g.addColorStop(1,rd?'rgba(190,70,60,0)':`rgba(${pc[0]},${pc[1]},${pc[2]},0)`);x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,7);x.fill();}
  skPaper.mesh.material.map.needsUpdate=true;}
const skBody=on=>document.body.classList.toggle('skshow',!!on);   /* 見せているあいだ、右上の「ちぎれる」の札をしまう（紙にかぶる） */
function skFly(){if(G.ph!=='play'){skPark();return;}if(!skPaper){skPaper=createPaper(THREE);scene.add(skPaper.g);}SK.tip0.copy(TW.tip);const L=SK.L=skLayout();if(TW.ph==='sac'){TW.ph='idle';TW.openT=1;}TW.vis=0;TW.lock=!!stroke;stroke=null;hover=null;if(ORB.on)orbSet(0);menuSet(false);sndMove(0);
  skPaper.clear();skStain();skPaper.g.quaternion.copy(L.qP);skPaper.g.scale.setScalar(L.sc);skPaper.g.position.copy(L.Pc).addScaledVector(L.vUp,-L.visH);skPaper.g.visible=true;SK.ph='fly';SK.k=0;SK.alb=0;SK.seen++;skBody(1);track('cyst_show',{n:SK.seen});S.dirty=true;}
function skShowStep(dt){const g=skPaper.g,L=SK.L,R=skR(),pf=CYS_MOD.sacProf;
  if(SK.ph==='fly'){SK.k=Math.min(1,SK.k+dt/1.45);const k=SK.k;SK.t+=dt;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);
    g.position.copy(L.Pc).addScaledVector(L.vUp,-L.visH*(1-ss(.2,.62,k)));g.updateMatrixWorld(true);const lay=CYS_MOD.sacLay(SK.len,R,SK_F,skPaper.hAt),a=ss(0,.4,k),e=ss(.56,.88,k),s=lerp(1,L.sc,a);   /* 先に袋がカメラの前へ来て、そのうしろ（向こう側）を紙が上がってくる（袋が紙の裏へ入らないように） */
    lay(1,_skC);_skC.applyQuaternion(g.quaternion).multiplyScalar(L.sc).add(L.Pc);_skC.addScaledVector(L.n,.004*L.sc*(1-e)).addScaledVector(vB,.009*L.sc*(1-e)).addScaledVector(vUp,.011*L.sc*(1-e)).addScaledVector(vR,-.006*L.sc*(1-e));_skB.copy(SK.tip0).lerp(_skC,a);_skN.copy(vB).lerp(L.n,e).normalize();   /* _skB＝つまんでいるはし */
    sac.shape((u,o)=>{skHang(_skA,u,SK.len,_skB,s);lay(u,o);g.localToWorld(o);return o.lerpVectors(_skA,o,ss(0,1,clamp(e*1.5-.5*u,0,1)));},u=>pf.free(R)(u)*s,{thin:0,seed:SK.seed,flatN:_skN,flat:SK_F,bulb:true,core:cyCol(.45,0),bloodA:BLOOD_ON?.2:0,bloodB:BLOOD_ON?.15:0});
    /* ピンセット：置いたら、手もとのほうへ去る */
    {const o=ss(.84,1,k);tweez.g.visible=o<.98;const hd=handleDir(_skN,true);tweez.shape(ss(.84,.9,k),.0005*s);_skA.copy(_skB).lerp(_skC,e).addScaledVector(hd,o*o*.09*s).addScaledVector(_skN,o*.02*s);tweez.place(_skA,_skN,hd,.72);tweez.g.scale.setScalar(s);}
    if(k>=1){tweez.g.visible=false;tweez.g.scale.setScalar(1);sac.hide();if(!sacHi)sacHi=CYS_MOD.createSac(THREE,{light:LDIR,NS:200,NR:72});g.add(sacHi.mesh);sacHi.shape(lay,pf.free(R),{thin:0,seed:SK.seed,flatN:_skN.set(0,0,1),flat:SK_F,bulb:true,core:cyCol(.45,0),bloodA:BLOOD_ON?.2:0,bloodB:BLOOD_ON?.15:0});SK.ph='show';SK.k=0;svReset();SV.w=1;sndTick(.5);}return true;}
  if(SK.ph==='show'){SK.k+=dt;SV.w+=((SV.used?0:1)-SV.w)*(1-Math.exp(-dt*4));_hq.setFromAxisAngle(_ty,Math.sin(SK.k*.8)*.1*SV.w);_svq.copy(L.qP).premultiply(_hq);svApply(g,L.Pc,L.sc,_hq.copy(_svq));return true;}
  SK.k=Math.min(1,SK.k+dt/.42);const e=ss(0,1,SK.k);g.position.copy(SK.a0).addScaledVector(SK.ad,e*e);if(SK.k>=1)skPark();return true;}
function skAway(){if(SK.ph!=='show'&&SK.ph!=='fly')return;if(SK.ph==='fly'){if(tweez){tweez.g.visible=false;tweez.g.scale.setScalar(1);}skPark();return;}place();vUp.setFromMatrixColumn(cam.matrixWorld,1);SK.a0.copy(skPaper.g.position);const d=cam.position.distanceTo(SK.a0),vh=2*d*Math.tan(cam.fov*Math.PI/360);SK.ph='away';SK.k=0;SK.ad.copy(vUp).multiplyScalar(-vh*1.1);S.dirty=true;}
function skPark(){skBody(0);if(SK.ph==='show'||SK.ph==='away')svReset();if(sac)sac.hide();if(sacHi)sacHi.hide();if(skPaper)skPaper.g.visible=false;if(tweez&&SK.ph==='fly')tweez.g.scale.setScalar(1);SK.ph='idle';SK.vis=0;SK.L=null;S.dirty=true;}
/* もとにもどす（つめなおす・もう一度・粉瘤 なし） */
function skReset(){if(TW.ph==='sac'){TW.ph='idle';TW.openT=1;TW.vis=0;}if(SK.ph!=='idle')skPark();if(sac)sac.hide();Object.assign(SK,{rem:1,out:0,e:0,thin:0,limp:false,pieces:0,done:0,seen:0,fat:0,vis:0,stl:0,seed:1.7+Math.random()*3});if(CY){SK.sig=CY.A0;const c=cyCol(.5,0);CY.WU.uCol.value.setRGB(c[0]*.97,c[1]*.97,c[2]*.97);}}
/* ===== 粉瘤：袋を抜いたあとのケア（2026-12-20、技術試作3の4。作者の決めたこと：消毒 → 針と糸で縫う → 軟膏 → ガーゼ。縫うのは本当に簡単に） =====
   形は cystcare.js、穴を閉じる形は cyst.js の SEW・st.cl。粉瘤摘出の CY・cystCare・cyHealStep・patchPose を写して、縫う所を足したもの。化粧水・氷・「もとの肌へ ◯%」はない
   ■ 2026-12-20 夜から、道具はぜんぶ、はじめから札に出しておく（作者の声「手順が終わらないと出ない、より、いつでも使えるほうが迷わない」）。粉瘤が出ていれば html.cycare（ccAny）。使える・使えないの順番もなくした：
     消毒・軟膏・ガーゼは、穴をあける前でも、しぼっている途中でも効く。縫うのは、穴があいていれば いつでも。
     行き止まりを作らない：中身が残ったまま縫っても、強くしぼる・袋をつまむと糸が切れて開く（ccRip）。ガーゼは押すとはがれて、続きができる。軟膏はふくと取れる
   - 消毒：いまの消毒の綿球（swb）。白ニキビが なし でも札を出す。穴のまわりを3回トントンで、血のあとと赤みが落ち着く（なぞってもよい）
   - 縫う：新しい道具「針と糸」（sut）。穴の近くを1回押すと1針（SE.t、約1.3秒。指をはなしても最後まで進む。つづけて押したら、次の1針もつづけて縫う）。3針で、丸い穴が1本の線に閉じる。ねらう・なぞる・結ぶはない。失敗もない
   - 軟膏：道具「軟膏」（oin。形は消毒の綿球のまま、先が白い。CC_MOD.ointSwab）。傷の上を3回トントン
   - ガーゼ：道具「ガーゼ」（gz、GZ・gzStep）。粉瘤の上を押すと当たって、テープ2本でとまる。押すとはがれて、下の肌が見える。もう一度押すと、また当たる
   どれもやらなくても先へ進める。順番どおりでなくてもよい
   道具がめりこまないように：縫い目（st.thr）とガーゼ（st.pad）の厚みを、道具が読む肌の形に足す（cyst.js の padH）。変わったら cyRebuild
   つめなおす・もう一度・粉瘤 なしで、もとにもどる（ccReset） */
const CCU={ui:-1},mkCC=()=>({dis:0,n:0,oint:0,patch:0,drop:0,rip:0,pk:0,land:0,tap:null,pv:'',sv:''}),SE={mode:false,show:0,lift:1,has:false,t:-1,q:0,i:0,k:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),pr:0,live:false,e0:0,e1:0,e2:0},SE_T=1.35;
let CC=mkCC(),sew=null,stch=null,oint=null,gzp=null,CC_MOD=null,sestroke=null;
const ccOn=()=>!!(sew&&swab&&cyOn()),ccAny=()=>!!(sew&&swab&&CYS.some(x=>x.CY.st.on)),   /* ケアの道具が使えるか（粉瘤が出ていれば、いつでも）。ccAny＝札を出すか */
  _ccL=[0,0,0],_ccA=new THREE.Vector3(),_ccB=new THREE.Vector3(),_ccC=new THREE.Vector3(),_ccD=new THREE.Vector3(),_ccE=new THREE.Vector3(),_ccX=new THREE.Vector3(),_ccY=new THREE.Vector3(),_ccH=new THREE.Vector3(),_ccM=new THREE.Matrix4(),_ccP=Array.from({length:9},()=>new THREE.Vector3());
function ccReset(){Object.assign(CC,{dis:0,n:0,oint:0,patch:0,drop:0,rip:0,pk:0,land:0,tap:null,pv:'',sv:''});seKill();SE.q=0;if(stch)for(let i=0;i<3;i++)stch.set(i,0);if(oint)oint.set(0);if(gzp)gzp.g.visible=false;ccUI();}
/* 札：粉瘤が出ていれば「消毒」「針と糸」「軟膏」「ガーゼ」を、はじめから出す */
function ccUI(){const on=ccAny()?1:0;if(on===CCU.ui)return;const was=CCU.ui;CCU.ui=on;document.documentElement.classList.toggle('cycare',!!on);
  if(was===1&&!on&&S.ready&&(SE.mode||GZ.mode||NX.mode==='oin'||NX.mode==='swb'&&!document.documentElement.classList.contains('acne')))setTool('push');}
/* 縫った糸が切れて、また開く（中身・袋が残ったまま縫ったあと、しぼった・袋をつまんだとき）。形は ccStep が、すっともどす */
function ccRip(){if(!CC.n||SK.done||SE.t>=0)return;CC.n=0;CC.rip=1;SE.q=0;for(let i=0;i<3;i++)stch.set(i,0);stch.rev=(stch.rev||0)+1;CY.st.thr=0;CY.st.dirty=true;sndSnap();if(navigator.vibrate)try{navigator.vibrate(8);}catch(e){}if(BLOOD_ON)CY.bleedRing(.4,.2);track('cyst_rip',{who:WHO});S.dirty=true;}
/* 穴（縫った線）の近くか。顔の上の広さ（mm）と、画面の px の、大きいほう（引いて見ているときも当たる） */
function ccNear(p,r,px){CY.loc(p,_ccL);if(Math.abs(_ccL[2])>.02)return false;if(Math.hypot(_ccL[0],_ccL[1])<r)return true;const a=pnPx(p),ax=a[0],ay=a[1],b=pnPx(CY.holeP(_ccA));return Math.hypot(ax-b[0],ay-b[1])<px;}
/* 消毒・軟膏（nxStep の綿球から）。tap＝いま当てた、mv＝動いた長さ */
function ccSwab(tap,mv){if(CC.patch===1)return;const oi=NX.mode==='oin',a=(tap?.34:0)+Math.min(.1,mv*22);if(a<=0||!ccNear(NX.c,.0095,34)){if(tap)sndPat();return;}const st=CY.st;
  if(tap){sndPat();if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}}
  if(oi){if(CC.oint<1){CC.oint=Math.min(1,CC.oint+a);if(CC.oint>=1)track('cyst_oint',{who:WHO,done:SK.done?1:0});}}
  else if(!SK.done){CC.dis=Math.min(1,CC.dis+a);CY.fadeBlood(Math.min(.9,a*1.2));st.trauma*=1-a*.6;}   /* 袋を抜く前：血と赤みが引くだけ（抜いたら、もう一度消毒できる） */
  else if(CC.dis<1){ccClean();CC.dis=Math.min(1,CC.dis+a);CY.fadeBlood(Math.min(.9,a*1.4));st.trauma=Math.max(.12,st.trauma*(1-a*.8));st.calm=CC.dis;skWell();if(CC.dis>=1){CY.fadeBlood(1);track('cyst_disinfect',{who:WHO});}}
  st.dirty=true;S.dirty=true;}
/* ガーゼの上か（見えている所を、そのまま押したとき。指から先へずらす道具は、先が当たったときも） */
function ccGauzeAt(x,y,type){if(!cyOn())return false;const on=h=>{if(!h)return false;const q=cyNear(h.p);if(!q||q.CC.patch!==1||q.CC.drop<1||q.CC.land<.5)return false;if(q!==CYA){if(!cyFree())return false;cySwitch(q);}CY.loc(h.p,_ccL);return Math.abs(_ccL[2])<.02&&Math.abs(_ccL[0])<.0125&&Math.abs(_ccL[1])<.0115;};
  return on(hitAt(x,y))||(type!=='mouse'&&!!(NX.mode||SE.mode||PN.mode||GZ.mode)&&on(NX.mode?nxAim(x,y,type):SE.mode?seAim(x,y,type):GZ.mode?gzAim(x,y,type):pnAim(x,y,type)));}
function ccPeel(){if(CC.patch!==1||CC.drop<1)return;CC.patch=2;CC.pk=0;sndPeel(5);if(navigator.vibrate)try{navigator.vibrate(8);}catch(e){}track('cyst_gauze_off',{who:WHO});S.dirty=true;}
/* 毎コマ（cyStep から）：ガーゼが当たる・はがれる、切れた糸の所がまた開く */
function ccStep(dt){if(!ccOn())return false;const st=CY.st;let live=false;
  if(CC.rip){const k=Math.exp(-dt*13);let m=0;for(let i=0;i<3;i++){st.cl[i]*=k;if(st.cl[i]<.02)st.cl[i]=0;m=Math.max(m,st.cl[i]);}if(!m){CC.rip=0;CC.pd=1;}st.dirty=true;live=true;}
  if(CC.patch===1){if(CC.drop<1){const d0=CC.drop;CC.drop=Math.min(1,CC.drop+dt/1.15);live=true;if(d0<.4&&CC.drop>=.4){sndPat();if(navigator.vibrate)try{navigator.vibrate(10);}catch(e){}}if((d0<.7&&CC.drop>=.7)||(d0<.96&&CC.drop>=.96))sndTick(.6);
        st.pad=ss(.1,.4,CC.drop);st.dirty=true;if(d0<.4&&CC.drop>=.4)gzSoak();if(CC.drop>=1){if(SK.done)st.calm=1;st.trauma=Math.min(st.trauma,.1);CC.oint=0;cyRebuild();track('cyst_care_done',{who:WHO,done:SK.done?1:0,n:CC.n});}}else CC.land+=dt;}
  else if(CC.patch===2&&CC.pk<1){CC.pk=Math.min(1,CC.pk+dt/.75);live=true;st.pad=1-ss(0,.4,CC.pk);st.dirty=true;if(CC.pk>=1){sndPeel(0);st.pad=0;CC.pd=1;}}
  if(CC.patch===1&&CC.drop>=1){const q=G.ph==='care'?1.5:1;if(st.pad!==q){st.pad=q;st.dirty=true;CC.pd=1;live=true;}}   /* 仕上げ（コットン・シートマスク）のあいだは、少し厚めに見せておく（シートマスクの網はあらいので、ガーゼのふちが上に出た） */
  if(CC.pd&&!st.dirty&&SE.t<0&&!(CC.patch===1&&CC.drop<1)&&!(CC.patch===2&&CC.pk<1)){CC.pd=0;cyRebuild();}
  return live;}
/* 描く前（cyst.js の pre のあと）：肌の形が変わっていたら、そわせなおす */
function ccPose(){if(!sew||!cyOn())return;const st=CY.st,v=st.ver;
  if(stch.g.visible){const k=v+'|'+stch.rev;if(k!==CC.sv){CC.sv=k;stch.place(CY);}}
  const ok=CC.patch!==1||CC.drop<1?CC.oint:0;if(ok!==CC.ok||ok>0&&CC.ov!==v){CC.ok=ok;CC.ov=v;oint.set(ok);oint.place(CY);}
  if(CC.patch===0||CC.patch===2&&CC.pk>=1){if(gzp.g.visible)gzp.g.visible=false;CC.pv='';return;}
  const k=v+'|'+CC.drop+'|'+CC.pk+'|'+CC.patch;if(k===CC.pv)return;CC.pv=k;const h0=CY.surf(0,0),pe=CC.patch===2?CC.pk:0,d=CC.patch===2?1:CC.drop;
  gzp.drape((x,y)=>CY.surf(x,y)-h0);gzp.shape(ss(0,.4,d),ss(.42,.72,d),ss(.68,.98,d),pe,1-ss(.5,1,pe));
  vUp.setFromMatrixColumn(cam.matrixWorld,1);CY.wld(0,0,h0,_ccA);_ccA.addScaledVector(CY.N,.012*ss(.25,1,pe)).addScaledVector(vUp,.022*ss(.3,1,pe)*pe);gzp.g.position.copy(_ccA);gzp.g.quaternion.setFromRotationMatrix(_ccM.makeBasis(CY.Tx,CY.Ty,CY.N));}
/* --- 針と糸 --- */
function seAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('N')),y+(type==='mouse'?0:ofY('N')));}
function seKill(){sestroke=null;SE.has=false;SE.show=0;SE.lift=1;SE.pr=0;if(SE.t>=0){seDone();}SE.q=0;if(SE.live){SE.live=false;tentOff();}if(sew)sew.g.visible=false;}
/* 1針ぬい終わった形に（とちゅうで道具をかえたときも、その1針は縫えたことにする） */
function seDone(){const i=SE.i;SE.t=-1;CC.n=i+1;CY.st.cl[i]=1;CY.st.thr=1;CY.st.dirty=true;stch.set(i,1,0);stch.rev=(stch.rev||0)+1;CC.pd=1;if(CC.n>=3)track('cyst_sew',{who:WHO});ccUI();S.dirty=true;}
const SEo=u=>u<.6?ss(0,1,u/.6)*1.07:1+.07*Math.cos((u-.6)/.4*Math.PI*.5);   /* きゅっ：少し寄りすぎて、もどる */
function seStep(dt){if(!sew||!CY)return false;const act=SE.mode&&G.ph==='play'&&ccAny(),ps=sestroke,tg=act?(ps?ps.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(act&&ps&&ps.hit);
  if(tg){SE.tc.copy(tg.p);SE.tn.copy(tg.n);if(!SE.has){SE.c.copy(SE.tc);SE.n.copy(SE.tn);SE.has=true;}const k=1-Math.exp(-dt*24);SE.c.lerp(SE.tc,k);SE.n.lerp(SE.tn,k).normalize();}
  const busy=SE.t>=0,want=tg||busy?1:0;SE.show+=(want-SE.show)*(1-Math.exp(-dt*(want?26:9)));if(!want&&SE.show<.02)SE.has=false;SE.lift+=((on?0:1)-SE.lift)*(1-Math.exp(-dt*18));
  let dent=0;
  if(on&&ps.nw){ps.nw=0;if(ccOn()&&CY.st.hole&&CC.n+(busy?1:0)+SE.q<3&&CC.patch!==1&&PN.ph==='idle'&&ccNear(ps.hit.p,.0095,44)){if(busy)SE.q++;else seGo();}else dent=1;if(dent)SE.dn=1;}
  if(!on)SE.dn=0;
  /* 穴のほかを押したとき：肌が少しへこむだけ（必ず何か反応する） */
  SE.pr+=((on&&SE.dn&&!busy?1:0)-SE.pr)*(1-Math.exp(-dt*14));if(SE.pr>.01&&SE.has){PU.uPrK.value=0;PU.uPrC.value.set(SE.c.x,SE.c.y,SE.c.z,.0026);PU.uPrD.value.set(0,0,0,.00035*SE.pr);SE.live=true;}else if(SE.live){SE.live=false;tentOff();}
  if(SE.t>=0){const t0=SE.t,t=SE.t=Math.min(SE_T,t0+dt),i=SE.i,st=CY.st,at=(a)=>t0<a&&t>=a;
    if(at(.16)){sndTick(.5);if(navigator.vibrate)try{navigator.vibrate(4);}catch(e){}if(BLOOD_ON)seBleed(i,1);}if(at(.46)&&BLOOD_ON)seBleed(i,-1);
    const c=clamp((t-.72)/.4,0,1);st.cl[i]=Math.min(1,SEo(c));st.thr=Math.max(st.thr,c);if(c>0)st.dirty=true;
    sndMove(t>.62&&t<1.05?2.2:0);if(at(.98)){sndPat();if(navigator.vibrate)try{navigator.vibrate(11);}catch(e){}}
    const k=ss(.66,.8,t)*.45+.55*ss(1.0,1.22,t);stch.set(i,k,.0042*(1-ss(.7,1.08,t)));stch.rev=(stch.rev||0)+1;
    if(t>=SE_T){sndMove(0);seDone();if(SE.q>0&&CC.n<3&&SE.mode){SE.q--;seGo();}else SE.q=0;}}
  sePose(on);return SE.show>.02||SE.t>=0||SE.live;}
function ccClean(){if(!ooze)return;const a=ooze.take(0,0,.0085),b=ooze.clearWell();if(a||b)ooze.draw();}   /* 穴の中に残った中身も、なくす（縫った線から出て見えた） */
function seGo(){SE.i=CC.n;SE.t=0;CC.oint=0;if(CC.rip){CC.rip=0;CY.st.cl.fill(0);CY.st.dirty=true;}ccClean();S.dirty=true;}
function seBleed(i,s){const S0=CY_MOD.SEW,l=S0.ld,t=S0.at[i],v=s*.0018;for(let k=0;k<3;k++)CY.bleed(l[0]*t-l[1]*v+(Math.random()-.5)*.0006,l[1]*t+l[0]*v+(Math.random()-.5)*.0006,.0004+Math.random()*.0003,.16*clamp(CYB/40,0,1.6));CY.st.dirty=true;}
/* 針・持針器・糸を置く */
function sePose(on){const vis=SE.show>.02;sew.g.visible=vis;if(!vis)return;const S0=CY_MOD.SEW,ld=S0.ld,busy=SE.t>=0;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);vB.setFromMatrixColumn(cam.matrixWorld,2);
  const NR=CC_MOD.NR,T=SE.t,near=SE.has&&ccOn()&&CY.st.hole&&ccNear(SE.c,.014,60)&&CC.patch!==1&&CC.n<3;
  /* 針の弧のまんなか c・肌の向き n・入る側 x */
  CY.dirW(-ld[1],ld[0],0,_ccX);const sx=_ccX.dot(vR)*HSX()>=0?1:-1;_ccX.multiplyScalar(sx);
  let th=0;const c=_ccC,n=_ccD;
  if(busy){const i=SE.i,a=S0.at[i];CY.surfP(ld[0]*a,ld[1]*a,c,.0004);n.copy(CY.N);th=ss(.08,.62,T)*(330*Math.PI/180);}
  else{c.copy(SE.c).addScaledVector(SE.n,.0012+SE.lift*.0022-.0007*SE.pr+(1-SE.show)*.004);n.copy(SE.n);if(near){n.lerp(CY.N,.6).normalize();}else{_ccX.copy(vR).multiplyScalar(HSX()).addScaledVector(n,-n.dot(vR)*HSX()).normalize();}c.addScaledVector(_ccX,-NR);}
  sew.needle(c,n,_ccX,th);
  /* 手もとの向き：画面の下・右（左）ななめ。肌から起こす */
  nxHome(n,_ccH);_ccE.copy(_ccH).multiplyScalar(.72).addScaledVector(n,.5).addScaledVector(vB,.25).normalize();
  /* はさむ所：はじめは針のまんなかより後ろ、針がもぐったら反対側へまわって、出てきた先をはさんで引き抜く */
  const deg=Math.PI/180,ph0=Math.max(18*deg,105*deg-th),ph1=-Math.max(th-26*deg,190*deg),sw=busy?ss(.28,.44,T):0,pull=busy?ss(.58,1.02,T):0,back=busy?ss(1.04,SE_T,T):0;
  const A=sew.arc(ph0,_ccA),B=sew.arc(ph1,_ccB);const g0=_ccP[8].copy(A).lerp(B,sw).addScaledVector(n,.006*Math.sin(Math.PI*sw));
  if(pull>0){/* 針ごと、上へ引いて糸をしめる → 次の場所へ */ _ccY.copy(_ccX).multiplyScalar(-.55).addScaledVector(n,.75).addScaledVector(vUp,.35).normalize();sew.nd.position.addScaledVector(_ccY,.017*pull);g0.addScaledVector(_ccY,.017*pull);}
  sew.hold(g0,_ccE,n);
  /* 糸 */
  const P=_ccP;P[0].set(Math.cos(NARC_)*NR,0,Math.sin(NARC_)*NR).applyQuaternion(sew.nd.quaternion).add(sew.nd.position);
  const dn=_ccY.copy(vUp).multiplyScalar(-1).addScaledVector(n,vUp.dot(n)*1).normalize();let C,r=.00016*(1-ss(.9,1.1,T)*(busy?1:0));
  const hang=(o,from,a,b,z)=>o.copy(from).addScaledVector(_ccX,a).addScaledVector(dn,b).addScaledVector(n,z);
  if(!busy||th<150*deg){C=[P[0],hang(P[1],P[0],.0025,.002,.003),hang(P[2],P[0],.006,.008,.0028),hang(P[3],P[0],.005,.0165,.0015+.001*Math.sin(S.t*2)),hang(P[4],P[0],.0085,.0235,.0008)];}
  else{const q=1-.8*ss(.5,.95,T);CY.surfP(ld[0]*S0.at[SE.i]-ld[1]*.0018*sx,ld[1]*S0.at[SE.i]+ld[0]*.0018*sx,P[5],.0001);CY.surfP(ld[0]*S0.at[SE.i]+ld[1]*.0018*sx,ld[1]*S0.at[SE.i]-ld[0]*.0018*sx,P[6],.0001);CY.surfP(ld[0]*S0.at[SE.i],ld[1]*S0.at[SE.i],P[7],-.0024);
    const e1=hang(P[1],P[5],.003*q,.004*q,.0035*q+.0006),e2=hang(P[2],P[5],.005*q,.016*q,.001);C=th>300*deg?[P[0],P[6],P[7],P[5],e1,e2]:[P[0],P[7],P[5],e1,e2];}
  sew.line(C,r);
  if(back>0){const z=1-back;sew.nd.scale.setScalar(Math.max(.001,z));}else sew.nd.scale.setScalar(1);}
const NARC_=150*Math.PI/180;
/* 持ちかえの札の絵：まがった針と、青い糸（白ニキビ用のまっすぐな「針」とまぎれないように） */
function seIcon2D(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#D6D0C6';x.fillRect(0,0,N,N);x.lineCap='round';x.lineJoin='round';
  const arc=(w,col,a0,a1)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.arc(60,56,32,a0,a1);x.stroke();};
  x.strokeStyle='rgba(20,36,90,.25)';x.lineWidth=5;x.beginPath();x.moveTo(90,47);x.bezierCurveTo(124,60,112,92,84,84);x.bezierCurveTo(58,77,52,104,84,112);x.bezierCurveTo(98,115,108,110,116,104);x.stroke();
  x.strokeStyle='#1c3a86';x.lineWidth=4.2;x.beginPath();x.moveTo(90,45);x.bezierCurveTo(124,58,112,90,84,82);x.bezierCurveTo(58,75,52,102,84,110);x.bezierCurveTo(98,113,108,108,116,102);x.stroke();
  const a0=Math.PI*.62,a1=Math.PI*1.9;arc(8.5,'#6f767d',a0,a1);arc(6.2,'#c9ced3',a0+.02,a1);arc(2.2,'#ffffff',a0+.12,a1-.1);
  x.fillStyle='#8b9299';x.beginPath();const ex=60+Math.cos(a0)*32,ey=56+Math.sin(a0)*32;x.moveTo(ex-3.4,ey-5);x.lineTo(ex+13,ey+4.6);x.lineTo(ex+1,ey+4.2);x.closePath();x.fill();return c.toDataURL('image/png');}
/* --- ガーゼ（道具 gz。2026-12-20 夜、作者の声「ガーゼも、いつでも使えるように」） ---
   粉瘤の近くを押すと、そこに当たる（CC.patch＝1、動きは ccStep）。ほかの所を押すと、持っているガーゼで肌をおさえるだけ。持っているガーゼ gzh は、当てるガーゼと同じ形（テープなし） */
const GZ={mode:false,has:false,show:0,lift:1,k:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),t:new THREE.Vector3(),b:new THREE.Vector3(),m:new THREE.Matrix4()};let gzstroke=null,gzh=null;
function gzAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('T')),y+(type==='mouse'?0:ofY('T')));}
function gzKill(){gzstroke=null;GZ.has=false;GZ.show=0;GZ.lift=1;if(gzh)gzh.g.visible=false;}
/* 当てたガーゼが、下の中身と血を吸う */
function gzSoak(){if(!ooze)return;const a=ooze.take(0,0,.0135,null,(x,y)=>Math.abs(x)<.0108&&Math.abs(y)<.0108),b=ooze.clearWell();if(a||b)ooze.draw();CY.fadeBlood(.6);}
function gzPut(){CC.patch=1;CC.drop=0;CC.land=0;CC.pk=0;S.dirty=true;}
function gzStep(dt){if(!CC_MOD||!ccAny())return false;const act=GZ.mode&&G.ph==='play',ps=gzstroke,tg=act?(ps?ps.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(act&&ps&&ps.hit);
  if(on&&ps.nw){ps.nw=0;if(ccOn()&&cyFree()&&!(CC.patch===1)&&!(CC.patch===2&&CC.pk<1)&&ccNear(ps.hit.p,.015,54)){gzPut();ps.put=1;}else{sndPat();if(navigator.vibrate)try{navigator.vibrate(5);}catch(e){}}}
  const hide=ps&&ps.put||CC.patch===1&&tg&&ccNear(tg.p,.015,54);   /* 当てたあとは、持っているガーゼを消す（当てたガーゼに変わったので） */
  if(tg){GZ.tc.copy(tg.p);GZ.tn.copy(tg.n);if(!GZ.has){GZ.c.copy(GZ.tc);GZ.n.copy(GZ.tn);GZ.has=true;}const k=1-Math.exp(-dt*24);GZ.c.lerp(GZ.tc,k);GZ.n.lerp(GZ.tn,k).normalize();}
  const want=tg&&!hide?1:0;if(hide)GZ.show=0;else GZ.show+=(want-GZ.show)*(1-Math.exp(-dt*(want?26:10)));GZ.lift+=((on?0:1)-GZ.lift)*(1-Math.exp(-dt*18));
  if(GZ.show<.02){if(!tg)GZ.has=false;if(gzh)gzh.g.visible=false;return !!want;}
  if(!gzh){gzh=CC_MOD.createPatch(THREE);scene.add(gzh.g);}
  const n=GZ.n;vR.setFromMatrixColumn(cam.matrixWorld,0);GZ.t.copy(vR).addScaledVector(n,-vR.dot(n));if(GZ.t.lengthSq()<1e-6)GZ.t.set(1,0,0).addScaledVector(n,-n.x);GZ.t.normalize();GZ.b.crossVectors(n,GZ.t);
  tisPrep(GZ.c,GZ.t,GZ.b,n);const up=.0007+GZ.lift*.0032+(1-GZ.show)*.004;gzh.drape((x,y)=>{const h=tisH(x,y);return (h===null?-.003:h)+up;});gzh.shape(1,0,0,0,GZ.show);
  gzh.g.position.copy(GZ.c);gzh.g.quaternion.setFromRotationMatrix(GZ.m.makeBasis(GZ.t,GZ.b,n));return true;}
/* 札の絵：織り目のあるガーゼと、テープ2本 */
function gzIcon2D(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#D6D0C6';x.fillRect(0,0,N,N);x.translate(64,64);x.rotate(-.2);
  x.fillStyle='rgba(60,48,38,.16)';x.fillRect(-32,-30,68,68);x.fillStyle='#f6f4ee';x.fillRect(-34,-34,68,68);x.fillStyle='rgba(160,152,140,.5)';for(let j=0;j<11;j++)for(let i=0;i<11;i++)x.fillRect(-32+i*6,-32+j*6,2.6,2.6);
  x.strokeStyle='rgba(140,132,120,.45)';x.lineWidth=1.4;x.strokeRect(-34,-34,68,68);x.beginPath();x.moveTo(0,-34);x.lineTo(0,34);x.stroke();
  for(const y of [-22,22]){x.fillStyle='rgba(236,222,200,.93)';x.fillRect(-52,y-8,104,16);x.strokeStyle='rgba(130,106,80,.45)';x.lineWidth=1;x.strokeRect(-52,y-8,104,16);}return c.toDataURL('image/png');}
/* ===== 粉瘤の案内（2026-12-20、技術試作2。中身は cystguide.js） =====
   出す・出さない（CYG、スマホに kakusen_cyst_guide、はじめ 出す）。右の×か、設定の「肌と角栓」の「粉瘤の案内」で消せる。ガーゼを当てたら（最後までやったら）「消す」になる＝次からは出さない */
let CYG=store.get('kakusen_cyst_guide',1)!==0,cyGd=null,CYG_MOD=null,cygT=0,cygEnd=0,cyAT=0;
/* えらんだ場所（えらぶ画面の「粉瘤」のタブと、設定の「粉瘤の場所」。同じ class なので、どちらで変えても両方そろう） */
function cyAtUI(){const bs=WHO==='boss',P2=$('#pick');for(const b of document.querySelectorAll('.cychips button')){const on=CYST_ON&&CY_AT.includes(b.dataset.cy);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}
  for(const b of document.querySelectorAll('#cystP button'))b.classList.toggle('on',(b.dataset.cyst==='1')===CYST_ON);if(P2){P2.classList.toggle('nocyst',!CYST_ON);P2.classList.toggle('notboss',!bs);}const r=$('#cystAtRow');if(r)r.hidden=!CYST_OK||!bs||!CYST_ON;}
function cyAtSet(a){a=CY_AT_K.filter(k=>a.includes(k));if(a.join()===CY_AT.join())return;if(!a.length){cystSet(false);return;}CY_AT=a;store.set('kakusen_cyst_at',a);track('cyst_at',{at:a.join('.'),n:a.length});cystApply();}
function cystSet(v){if(v===CYST_ON)return;CYST_ON=v;store.set('kakusen_cyst',v?1:0);track('cyst_set',{on:v?1:0,who:WHO});cystApply();}
function cygUI(){const r=$('#cygRow');if(r)r.hidden=!CYST_OK||WHO!=='boss'||!CYST_ON;for(const b of document.querySelectorAll('#cygRow button'))b.classList.toggle('on',(b.dataset.cyg==='1')===CYG);}
function cygSet(v,where){v=!!v;if(v===CYG)return;CYG=v;store.set('kakusen_cyst_guide',v?1:0);cygUI();if(cyGd)cyGd.hide();cygT=9;cygEnd=0;if(where)track('cyst_guide',{on:v?1:0,where,who:WHO});S.dirty=true;}
/* 粉瘤（穴）が、こちらを向いて、画面の見える所に入っているか */
function cygView(){place();CY.holeP(_cyW);_skN.subVectors(cam.position,_cyW).normalize();const b=pnPx(_cyW),pn=$('#panel'),r=pn&&pn.getBoundingClientRect(),bot=r&&r.height?Math.min(canvas.clientHeight,r.top):canvas.clientHeight;return _skN.dot(CY.N)>.1&&b[0]>14&&b[0]<canvas.clientWidth-14&&b[1]>30&&b[1]<bot-14;}
/* まだ終わっていない粉瘤の数（いまのものをのぞく） */
const cyFin=x=>!!(x.SK.done&&(!sew||x.CC.patch>=1&&x.CC.drop>=1)),cyLeft=()=>CYS.filter(x=>x!==CYA&&x.CY.st.on&&!cyFin(x)).length;
/* 道具をはなしているあいだ：いまの粉瘤が画面の外に出た・終わって少したったら、画面に入っている、まだの粉瘤へ（案内と札の名前が、見ている粉瘤に合うように） */
function cyAuto(dt){if(CYS.length<2)return;cyAT+=dt;if(cyAT<.25)return;cyAT=0;if(G.ph!=='play'||pts.size||!cyFree()||CC.tap||CC.patch===1&&(CC.drop<1||CC.land<6)||CC.patch===2&&CC.pk<1)return;const fin=cyFin(CYA),inv=cygView();if(inv&&!fin)return;
  let b=null,bs=1e9;cyEach(x=>{if(x===CYA||!cygView())return;const p=pnPx(CY.holeP(_cyW)),d=Math.hypot(p[0]-canvas.clientWidth/2,p[1]-(canvas.clientHeight-PANEL)/2)+(cyFin(x)?1e4:0);if(d<bs){bs=d;b=x;}});if(b&&!(inv&&bs>=1e4))cySwitch(b);}
function cygState(){const st=CY.st,B=document.body;let ok=G.ph==='play'&&!svOn()&&SK.ph!=='fly'&&SK.ph!=='away'&&!(B.classList.contains('fine')&&!B.classList.contains('fold'))&&!B.classList.contains('pos')&&!B.classList.contains('fgp')&&!KWG.bar&&!(PZ.kw&&paOn())&&TS.ph!=='fly'&&TS.ph!=='show';
  const inv=cygView();if(ok&&!(cygEnd>0&&cyFin(CYA)))ok=inv;
  return {ok,hush:!!fgAskOn||B.classList.contains('fghint')||!!(FG.mode&&$('#fgGuide')&&$('#fgGuide').classList.contains('on')&&$('#fgGuide').dataset.g==='1'),touch,one:FGH===1,nb:TW_NB,tool:toolNow(),cut:PN.ph!=='idle',snap:PN.snap,hole:!!st.hole,fm:st.fm,skin:ooze?ooze.onSkin():0,lock:FG.lock,snapS:CK.snap&&CK.flow>0,csk:!!CSK_MOD,wiping:TS.ph==='wipe',pull:TW.ph==='sac',out:SK.out,limp:SK.limp,pieces:SK.pieces,done:!!SK.done,care:sew?{dis:CC.dis,n:CC.n,oint:CC.oint,patch:CC.patch,land:CC.land,busy:SE.t>=0}:null,left:cyLeft()};}
function cygStep(dt){if(!cyGd)return;cygT+=dt;if(cygT<.15)return;const d=cygT;cygT=0;if(!CYG&&!(cygEnd>0)){cyGd.hide();return;}
  if(cygEnd>0)cygEnd-=d;cyGd.step(cygState(),d);
  if(CYG&&SK.done&&SK.seen&&SK.ph==='idle'&&(!sew||CC.patch>=1&&CC.drop>=1)){cygSet(0);cygT=0;cygEnd=cyLeft()>0?12:6;cyGd.step(cygState(),0);}}   /* 最後までやった（技術試作3から：ガーゼを当てた所）：「ガーゼを当てた。押すと、はがれる」だけ少し出して、次からは出さない */
for(const b of document.querySelectorAll('#cygRow button'))b.addEventListener('click',()=>cygSet(b.dataset.cyg==='1','fine'));
function punchStep(dt){if(!punch||!CY)return false;const st=CY.st,act=PN.mode&&G.ph==='play'&&st.on,ps=pstroke,tg=act?(ps?ps.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(act&&ps&&ps.hit);
  if(PN.ph==='idle'){
    if(on&&!PN.snap&&!st.hole){CY.loc(tg.p,_cyL);let nr=Math.abs(_cyL[2])<.014&&Math.hypot(_cyL[0],_cyL[1])<.0045;
      if(!nr&&Math.abs(_cyL[2])<.02&&Math.hypot(_cyL[0],_cyL[1])<.012){const a=pnPx(tg.p),ax=a[0],ay=a[1],b=pnPx(CY.holeP(_cyP));nr=Math.hypot(ax-b[0],ay-b[1])<30;}
      if(nr){PN.snap=true;if(navigator.vibrate)try{navigator.vibrate(6);}catch(e){}}}
    if(!on)PN.snap=false;
    if(tg){if(PN.snap){CY.holeP(PN.tc);PN.tn.copy(CY.N);}else{PN.tc.copy(tg.p);PN.tn.copy(tg.n);}if(!PN.has){PN.c.copy(PN.tc);PN.nn.copy(PN.tn);PN.has=true;}const k=1-Math.exp(-dt*24);PN.c.lerp(PN.tc,k);PN.nn.lerp(PN.tn,k).normalize();}
    const want=tg?1:0;PN.show+=(want-PN.show)*(1-Math.exp(-dt*(want?26:10)));if(!tg&&PN.show<.02)PN.has=false;
    PN.lift+=((on?0:1)-PN.lift)*(1-Math.exp(-dt*18));
    const cut=PN.snap&&on&&!st.hole;
    /* ぐりぐりの度合い（wig、0〜1.15）と、回している向き（wd、−1〜1） */
    if(dt>0){const w=cut?Math.min(1.15,PN.mvpx/dt/PN_WPX):0,d=cut?clamp(PN.mvdx/dt/PN_WPX,-1,1):0;PN.wig+=(w-PN.wig)*(1-Math.exp(-dt*(w>PN.wig?9:3.5)));PN.wd+=(d-PN.wd)*(1-Math.exp(-dt*12));}
    if(cut){if(CC.oint)CC.oint=0;PN.prog=Math.min(1,PN.prog+dt*(1/PN_T0+(1/PN_T1-1/PN_T0)*PN.wig));PN.spin+=dt*2.6+PN.mvdx*.035;
      if(BLOOD_ON&&PN.prog>.12&&PN.prog-PN.bl>.03){PN.bl=PN.prog;CY.bleedRing(.5,.24-.14*PN.prog);}}   /* 血は、少しずつ何度も（じわっと）。切れるまでの合計は前と同じくらい */
    PN.mvpx=PN.mvdx=0;
    /* 肌のねじれ：刃に引かれて、穴のまわりの肌が回した向きへ少しねじれる。はなすともどる */
    {const tT=cut?(.05+.27*PN.wd)*ss(0,.12,PN.prog):0,t1=Math.abs(tT-st.tw)<2e-4?tT:st.tw+(tT-st.tw)*(1-Math.exp(-dt*14));if(t1!==st.tw){st.tw=t1;st.dirty=true;}}
    const pdT=cut?.0005+.0009*PN.prog:0;PN.pd+=(pdT-PN.pd)*(1-Math.exp(-dt*16));if(Math.abs(st.pd-PN.pd)>1e-6){st.pd=PN.pd;st.dirty=true;}
    if(!st.hole){const c2=Math.min(1,PN.prog*1.04);if(st.cut!==c2){st.cut=c2;st.dirty=true;}}
    /* 黒い点のほかを押したとき：肌が少しへこむ（肌の沈みの式を、まるい形で使う。粉瘤のまわりは cyst.js が同じ式で受ける） */
    PN.pr+=((on&&!PN.snap?1:0)-PN.pr)*(1-Math.exp(-dt*14));
    if(PN.pr>.01&&!PN.snap){PU.uPrK.value=0;PU.uPrC.value.set(PN.c.x,PN.c.y,PN.c.z,.003);PU.uPrD.value.set(0,0,0,.00045*PN.pr);PN.live=true;}else if(PN.live){PN.live=false;tentOff();}
    if(cut){PN.snd=1;sndMove(3+4*PN.prog);}else if(PN.snd){PN.snd=0;sndMove(0);}
    if(PN.prog>=1&&!st.hole){   /* 切れた：穴があき、栓がパンチについて上がる */
      st.hole=1;st.punct=0;st.cut=1;st.trauma=Math.max(st.trauma,.25);PN.n++;
      PN.plug=CYT_MOD.createPlug(THREE,{R:CY.RH*.95,skin:[.78,.6,.5]});PN.plug.g.position.set(0,0,.0036);punch.sp.add(PN.plug.g);
      if(BLOOD_ON){CY.bleedRing(1,.34);CY.bleedRing(1,.26);}PN.ph='lift';PN.t=0;PN.snd=0;sndMove(0);sndPop(1);if(navigator.vibrate)try{navigator.vibrate(14);}catch(e){}st.dirty=true;}}
  else{PN.t+=dt;PN.wig=PN.wd=0;if(st.tw){st.tw*=Math.exp(-dt*12);if(Math.abs(st.tw)<2e-4)st.tw=0;st.dirty=true;}PN.pd+=(0-PN.pd)*(1-Math.exp(-dt*10));if(Math.abs(st.pd-PN.pd)>1e-7){st.pd=PN.pd;st.dirty=true;}
    if(PN.ph==='lift'&&PN.t>.5){PN.ph='show';PN.t=0;}
    else if(PN.ph==='show'&&PN.t>1.6){PN.ph='away';PN.t=0;}
    else if(PN.ph==='away'&&PN.t>.3){pnPlugOff();PN.ph='idle';PN.prog=0;PN.bl=0;PN.show=0;PN.has=false;PN.snap=false;}
    if(BLOOD_ON&&PN.ph!=='idle'&&Math.random()<dt*3){CY.bleedRing(.4,.12);st.dirty=true;}}   /* 穴があいた直後、ふちから血がにじむ */
  punchPose();
  return PN.show>.02||PN.ph!=='idle'||Math.abs(PN.pd)>1e-6||PN.live||PN.pr>.01;}
function punchPose(){const vis=PN.ph!=='idle'||PN.show>.02;punch.g.visible=vis;if(!vis)return;
  _cyR.setFromMatrixColumn(cam.matrixWorld,0);_cyU.setFromMatrixColumn(cam.matrixWorld,1);_cyB.setFromMatrixColumn(cam.matrixWorld,2);
  const sn=PN.snap||PN.ph!=='idle';_cyN.copy(PN.nn);if(sn)_cyN.lerp(CY.N,.8).normalize();
  /* 軸がカメラへまっすぐ向くと、柄が画面をふさぐ。そのときは、画面の下へ少したおす（右上の向きのときは左下へ） */
  const tc=_cyN.dot(_cyB),tk=.55*ss(.72,.96,tc);_cyH.copy(_cyR).multiplyScalar(.62*HSX()).addScaledVector(_cyU,-.78);PN.ax.copy(_cyN).addScaledVector(_cyH,tk).normalize();
  let dep=0,lift=0,tilt=0,out=0,fade=1;
  if(PN.ph==='idle'){dep=PN.snap?.0001+.0034*PN.prog:.0003*PN.pr;lift=(1-PN.show)*.004+PN.lift*.0018;}
  else if(PN.ph==='lift'){const k=ss(0,.5,PN.t);dep=.0035*(1-k);lift=.016*k;}
  else if(PN.ph==='show'){lift=.016;tilt=ss(0,.35,PN.t);out=ss(.15,.6,PN.t);}
  else{lift=.016;tilt=1;out=1;fade=1-ss(0,.3,PN.t);}
  _cyP.copy(PN.c);if(sn)CY.holeP(_cyP);
  /* 見せるとき：パンチを横にねかせて（柄は画面の右上へ）、栓を刃先から押し出す。栓の横（切り口）と上（肌）が見える */
  if(tilt>0){_cyH.copy(_cyR).multiplyScalar(.8).addScaledVector(_cyU,.42).addScaledVector(_cyB,.42).normalize();PN.ax.lerp(_cyH,tilt).normalize();}
  _cyP.addScaledVector(PN.ax,lift-dep);
  /* 見せる場所：画面のまんなかより少し上（どんな寄り方でも画面に入るように、画面の点から決める） */
  if(tilt>0){CY.holeP(_cyQ,.008);_cyPl.setFromNormalAndCoplanarPoint(_cyB,_cyQ);_rc.setFromCamera(ndc(canvas.clientWidth*.5,Math.max(1,canvas.clientHeight-PANEL)*.36),cam);if(_rc.ray.intersectPlane(_cyPl,_cyQ))_cyP.lerp(_cyQ,tilt);}
  punch.place(_cyP,PN.ax,PN.spin,_cyR);punch.g.scale.setScalar(.6+.4*fade);if(PN.plug)PN.plug.g.position.z=lerp(.0036,.0008,out);}
/* 持ちかえの札の絵（コードで描く。先の刃を左下、柄を右上へ） */
function pnIcon2D(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#D6D0C6';x.fillRect(0,0,N,N);x.save();x.translate(30,100);x.rotate(-Math.PI/4);
  let g=x.createLinearGradient(0,-12,0,12);g.addColorStop(0,'#8fb9c4');g.addColorStop(.35,'#cfe6ec');g.addColorStop(1,'#86aeb9');x.fillStyle=g;x.beginPath();x.roundRect(30,-11,96,22,9);x.fill();
  x.strokeStyle='rgba(60,90,100,.35)';x.lineWidth=1.2;for(let i=0;i<8;i++){x.beginPath();x.moveTo(40+i*7,-10.5);x.lineTo(40+i*7,10.5);x.stroke();}
  g=x.createLinearGradient(0,-10,0,10);g.addColorStop(0,'#9aa0a6');g.addColorStop(.3,'#f4f6f8');g.addColorStop(.7,'#c4c9ce');g.addColorStop(1,'#7d8389');x.fillStyle=g;x.beginPath();x.roundRect(20,-10,12,20,2);x.fill();x.fillRect(-2,-8,24,16);
  x.fillStyle='#5d6268';x.beginPath();x.ellipse(-2,0,2.6,8,0,0,Math.PI*2);x.fill();x.restore();return c.toDataURL('image/png');}
/* ===== 針・消毒の綿球（2026-12-11 夜、白ニキビの道具。作者の希望：粉瘤摘出から持ってくる） =====
   どちらも吸引器と同じ持ち方：1本指で当てる（指のときの先は、指の ofs('N')・ofs('D') 上）。マウスは、のせると出る。
   針：先を白ニキビにのせて、指をとめると（0.14秒）ちょんと刺す。刺したら、1mm 動かすまで次は刺さない。刺すと出口があき（plugs.pierce）、そのあと押す・つまむと出やすい。ふつうの角栓に刺しても、少しうく。
   消毒の綿球：当てた所が茶色くぬれ（stain）、数秒でかわく。血は綿にすわれ、たれた筋もとれる。つぶした所の赤みが早く落ち着く（plugs.swab）。
   時間制限・得点・「消毒しましょう」の案内は入れない（使うかどうかは遊ぶ人が決める） */
const NX={mode:'',has:false,ok:false,was:false,show:0,lift:1,sq:0,z:0,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),hd:new THREE.Vector3(1,0,0),lp:new THREE.Vector3(),still:0,jab:-1,arm:true,mv:0,stm:1,snd:0,pr:0,sw:0};
let nstroke=null,needle=null,swab=null,stain=null,NX_MOD=null;
function nxAim(x,y,type){const k=NX.mode==='ndl'?'N':'D';return hitAt(x+(type==='mouse'?0:ofX(k)),y+(type==='mouse'?0:ofY(k)));}
function nxHome(n,out){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);out.copy(vR).multiplyScalar(.6*HSX()).addScaledVector(vUp,-.8);out.addScaledVector(n,-out.dot(n));if(out.lengthSq()<1e-8)out.set(1,0,0).addScaledVector(n,-n.x);return out.normalize();}
function nxHide(){if(needle){needle.g.visible=false;swab.g.visible=false;}NX.ok=false;if(NX.snd){NX.snd=0;sndWipe(0);}}
function nxKill(){nstroke=null;NX.has=false;NX.show=0;NX.lift=1;NX.sq=0;NX.jab=-1;NX.still=0;NX.was=false;nxHide();}
function nxStep(dt){if(!needle)return false;const sl=stain.step(dt);
  const st=nstroke,tg=NX.mode&&G.ph==='play'?(st?st.hit:(hover&&!touch&&!ORB.on?hover:null)):null,on=!!(NX.mode&&st&&st.hit);
  if(tg){NX.tc.copy(tg.p);NX.tn.copy(tg.n);if(!NX.has){NX.c.copy(NX.tc);NX.n.copy(NX.tn);NX.lp.copy(NX.c);NX.has=true;NX.ok=false;NX.still=0;NX.arm=true;NX.jab=-1;}}
  if(!NX.has){nxHide();return sl;}
  if(on&&!NX.was&&NX.c.distanceToSquared(NX.tc)>1e-6){NX.c.copy(NX.tc);NX.n.copy(NX.tn);NX.lp.copy(NX.tc);NX.still=0;NX.arm=true;NX.stm=1;}   /* 離れた所に置きなおしたら、そこへ飛ぶ */
  const ccT=on&&!NX.was&&ccOn();NX.was=on;
  {const k=1-Math.exp(-dt*(on?26:34));NX.c.lerp(NX.tc,k);NX.n.lerp(NX.tn,k).normalize();}
  const mv=NX.c.distanceTo(NX.lp),spd=dt>0?mv/dt:0;NX.lp.copy(NX.c);
  const want=on?1:(tg?1:0);NX.show+=(want-NX.show)*(1-Math.exp(-dt*(want?30:10)));NX.lift+=((on?0:1)-NX.lift)*(1-Math.exp(-dt*18));
  if(NX.show<=.02){nxHide();if(!tg){NX.has=false;return sl;}return true;}
  nxHome(NX.n,_hb);if(!NX.ok){NX.hd.copy(_hb);NX.ok=true;}else NX.hd.lerp(_hb,.2).normalize();
  if(NX.mode==='ndl'){swab.g.visible=false;
    if(on){NX.mv+=mv;if(!NX.arm&&NX.mv>.0009)NX.arm=true;if(spd<.006&&NX.c.distanceToSquared(NX.tc)<4e-8)NX.still+=dt;else NX.still=0;if(NX.arm&&NX.still>.14&&NX.jab<0){NX.jab=0;NX.arm=false;NX.mv=0;}}else{NX.still=0;NX.arm=true;NX.mv=0;}
    let dep=0;if(NX.jab>=0){const T=.2,t0=NX.jab;NX.jab+=dt;dep=Math.sin(Math.PI*Math.min(1,NX.jab/T));
      if(t0<T*.45&&NX.jab>=T*.45){const r=plugs.pierce(NX.c,.0009);NX.pr++;if(r==='acne'){sndTick(1);if(navigator.vibrate)try{navigator.vibrate(9);}catch(e){}if(!G.ndl){G.ndl=1;track('acne_needle',{who:WHO});}}else if(r){sndTick(.5);if(navigator.vibrate)try{navigator.vibrate(4);}catch(e){}}}
      if(NX.jab>=T)NX.jab=-1;}
    _ha.copy(NX.c).addScaledVector(NX.n,.00045+NX.lift*.003-dep*.001);needle.place(_ha,NX.n,NX.hd,.62);needle.g.visible=true;return true;}
  /* 消毒の綿球：玉の下の肌の高さを見て、めりこまない高さにのせる（吸引器と同じ読み方） */
  needle.g.visible=false;NX.sq+=((on?1:0)-NX.sq)*(1-Math.exp(-dt*16));
  {PR.c.copy(NX.c);PR.n.copy(NX.n);const pc=PU.uPrC.value,w0=pc.w;pc.w=0;surfPrep(NX.hd);pc.w=w0;let mx=0;for(let i=0;i<6;i++){const a=i/6*Math.PI*2,h=surfH(Math.cos(a)*.0024,Math.sin(a)*.0024);if(h!==null&&h>mx)mx=h;}NX.z+=(mx-NX.z)*.5;}
  _ha.copy(NX.c).addScaledVector(NX.n,NX.z*.8+.00005+NX.lift*.003-NX.sq*.00035);swab.place(_ha,NX.n,NX.hd,NX.sq);swab.g.visible=true;
  if(on&&ccOn())ccSwab(ccT,mv);
  if(on&&NX.mode==='oin'){NX.snd=1;sndWipe(Math.min(3,spd*160));}   /* 先が軟膏のときは、消毒液のしみを付けない */
  else if(on){NX.stm+=mv;if(NX.stm>.0011){NX.stm=0;stain.add(NX.c,NX.n);NX.sw++;}plugs.swab(NX.c,.0036,dt*1.25);pusWipe(NX.c,.0036,dt*3.5);if(!G.swb){G.swb=1;track('acne_swab',{who:WHO});}NX.snd=1;sndWipe(Math.min(5,1+spd*260));}
  else if(NX.snd){NX.snd=0;sndWipe(0);}
  return true;}

/* ===== 指（2026-12-11、枝 hanakakusen-finger。粉瘤摘出の指＝手袋の手・広く押す・2本ではさむ・半透明 の逆輸入） =====
   - 手袋の手は hand.js・hand_press.bin（粉瘤摘出のものの写し、約539KB）。はじめて「指」をえらんだときに読む（鼻だけ遊ぶ人の読みこみは前と同じ）。読めなければ、かんたんな指の形で代わり
   - 広く押す（ねらいを定めなくてよい）：指の腹のまわり FW_R（7.2mm）の角栓・ニキビを、まんなか（FW_IN 1.8mm まではいっぱい）に近いほど強く。プッシャーより弱く（強さ×0.85・出る速さ×0.75）・広く。
     押す決まりは plugs.press そのまま（硬い・埋まった・必ず動く PFLOOR も同じ。指でも「何秒押しても何も出ない」はない）
   - 押しているあいだは手を半透明に（FG.see。不透明さ 0.45 まで）。手のかげは落とさない（かげの地図は見る向きが変わったときだけ作るので、動く手のかげは古いまま残るため）
   - 押した瞬間に、その場所に出す（前の場所からすべって行かない）
   - 2本ではさむ（指の端末だけ）：1本目を置いたまま、2本目の指を 24〜260px はなして置くと、2本とも押す指になる。2本のあいだのまんなかがいちばん効き、近づける（つまむ）ほど強い（FG.boost）。
     2本を 35% より広げる・いっしょに 48px より動かすと、いつもの寄り引き・ずらすに切りかわる（粉瘤摘出と同じしきい値）
   - 白ニキビ：針で刺してあれば、すっと出る（しぼむ速さ o.pk）。刺していなくても、少しずつしぼみ（o.ac 0.3）、強くはさむほど速く口が開いてつぶれる（o.ac 1.6 まで）
   - 肌の沈み：プッシャーの輪ではなく、指の腹の広さのまるい沈み（uPrK＝0、広さ R 4.2〜4.8mm、深さ 0.3〜1.1mm）。2本のときは、まんなかに2本ぶんの広さで
   - 手は、いまの肌（沈んだあと）の高さを、手の下の面の点（hand.js の samples）で読んで、めりこまない高さにのせる（fgSurf・fgH。surfPrep・surfH と同じ読み方で、手ごとに別の入れもの）
   - 道具の位置のつまみ・向き（OBASE の F）が効く。指から指の腹まで 72px（プッシャーと同じ） */
const FG={mode:false,has:false,show:0,see:0,lift:1,was:false,live:false,c:new THREE.Vector3(),n:new THREE.Vector3(0,0,1),tc:new THREE.Vector3(),tn:new THREE.Vector3(0,0,1),lp:new THREE.Vector3(),vs:new THREE.Vector3(),
  P:0,Ph:0,g:0,gt:0,fb:0,a:0,v:0,dr:new THREE.Vector3(),two:0,boost:0,has2:false,c2:new THREE.Vector3(),n2:new THREE.Vector3(0,0,1),mid:new THREE.Vector3(),sw:false,
  K:0,hd:new THREE.Vector3(1,0,0),hd2:new THREE.Vector3(1,0,0),hok:false,hok2:false,z:[0,0],zok:[false,false],gap:[0,0],out:0,used2:0,pr:0,hands:null,loading:false,fail:false,bin:null,lock:false,locks:0,uiOn:-1,uiLock:-1,hintOn:-1};
/* 指の強さ・範囲（2026-12-11 夜、作者の感想「感度が高すぎ。ゆるく出るのか、きつく押さないと出ないのか、範囲と強さを変えられると」）。k＝0 ゆるく出る〜100 きつく押さないと出ない、r＝0 せまい〜100 ひろい。50 がはじめ */
/* 片手｜両手（2026-12-20、粉瘤の技術試作。作者の希望：片手でもしぼれる切りかえを、粉瘤摘出と同じ形で）。粉瘤が出ているあいだ（cyOn）だけ効く。
   ちがうのは操作だけ（2026-12-20 夜に作者の声で直した）。どちらも、出てくる指は2本で、両側からはさむ
   片手：指の端末でも、1本の指を当てたまま待つと押す（マウスと同じ強まり方）。もう1本の指は、ひとりでに反対側に出る。2本ではさんでも押せる
   両手（はじめ）：指の端末は今までどおり2本指ではさむ。マウスは1本しかないので、いつも片手と同じ（えらぶ札も出さない）
   中身の出る量は同じ（cyFinger の重み）。スマホに kakusen_fg_hands（1｜2）、えらんだら kakusen_fg_hands_asked */
let FGH=+store.get('kakusen_fg_hands',2)===1?1:2,FGH_ASKED=!!store.get('kakusen_fg_hands_asked',0);const fgOne=()=>cyOn()&&FGH===1,_fgA={p:new THREE.Vector3(),n:new THREE.Vector3(0,0,1)};
const FGT=(()=>{const o=store.get('kakusen_fg',{})||{},n=v=>Number.isFinite(+v)&&v!==null&&v!==''?clamp(Math.round(+v),0,100):50;return {k:n(o.k),r:n(o.r)};})();
let fstroke=null,FG_MOD=null;
const FG_PR=.0068,FW_R=.0072,FW_IN=.0018,_fn=new THREE.Vector3(),_fx=new THREE.Vector3(),_fy=new THREE.Vector3(),_fh=new THREE.Vector3(),_fp=new THREE.Vector3();
function fgAim(x,y,type){return hitAt(x+(type==='mouse'?0:ofX('F')),y+(type==='mouse'?0:ofY('F')));}
/* 手の下の面の点：hand.js の samples（肌に近い所、高さ 22mm まで。指先は 1mm、ほかは 2mm おき）のうち、肌を読む広さ（まんなかから 19mm）の中のもの。
   はじめは 2mm・4mm おきに間引いていたが、間引いた点のあいだで 0.08mm めりこんだので、ぜんぶ使う（かわりに fgH を、ます目で引くようにして軽くした） */
function fgSamples(h){if(!h.samples)return new Float32Array([0,0,0]);const o=[];for(const [x,y] of h.samples){const u=h.under(x,y);if(u>.022||Math.hypot(x,y)>.019)continue;o.push(x,y,u);}return new Float32Array(o);}
/* 読めなかったときの、かんたんな指（手袋の色の丸い棒。腹が原点、+X が手首、48°起きている） */
function fgSimple(){const g=new THREE.Group(),r=.0066,L=.055,a=48*Math.PI/180,d=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),mat=new THREE.MeshStandardMaterial({color:0xE2C9B1,roughness:.42,transparent:true,opacity:1}),m=new THREE.Mesh(new THREE.CapsuleGeometry(r,L,6,18),mat);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);m.position.set(0,0,r).addScaledVector(d,L/2);m.renderOrder=3;g.add(m);g.visible=false;scene.add(g);
  const X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  return {g,mat,samples:null,under:()=>1,place(p,nrm,hd){Z.copy(nrm).normalize();X.copy(hd).addScaledVector(Z,-hd.dot(Z));if(X.lengthSq()<1e-8)X.set(1,0,0).addScaledVector(Z,-Z.x);X.normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);g.quaternion.setFromRotationMatrix(M);g.position.copy(p);},setVis(v){mat.opacity=clamp(v,0,1);g.visible=v>.02;}};}
async function fgLoad(){if(FG.hands||FG.loading)return;FG.loading=true;const t0=performance.now();
  try{FG_MOD=await import('./hand.js?v=1');FG.bin=await FG_MOD.loadHandBin('./hand_press.bin?v=1');FG.hands=[FG_MOD.createHand(THREE,FG.bin,false),FG_MOD.createHand(THREE,FG.bin,true)];for(const h of FG.hands)scene.add(h.g);fgIcon3D();}
  catch(e){console.warn('手を読めませんでした',e);FG.fail=true;FG.hands=[fgSimple(),fgSimple()];}
  for(const h of FG.hands)h.S=fgSamples(h);FG.loading=false;try{track('finger_load',{ok:FG.fail?0:1,ms:Math.round(performance.now()-t0)});}catch(e){}S.dirty=true;}
function fgHide(){if(FG.hands)for(const h of FG.hands)if(h.g.visible)h.setVis(0);}
function fgKill(){fstroke=null;FG.lock=false;FG.pinched=0;FGG.done=false;FGG.t3=0;FGG.key='';if(typeof fgPSet==='function')fgPSet(false);FG.has=false;FG.show=0;FG.see=0;FG.lift=1;FG.was=false;if(FG.live){FG.live=false;tentOff();}FG.a=FG.v=0;FG.dr.set(0,0,0);FG.P=FG.Ph=FG.g=FG.gt=FG.fb=0;FG.two=0;FG.boost=0;FG.has2=false;FG.hok=FG.hok2=false;FG.zok[0]=FG.zok[1]=false;fgHide();}
/* 手の来る向き（手首のほう）：画面の下（指のいるほう）。道具の位置の向きが右上のときは、左下から（ヘラと同じ） */
function fgHome(n,out){vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);out.copy(vR).multiplyScalar(.5*HSX()).addScaledVector(vUp,-.86);out.addScaledVector(n,-out.dot(n));if(out.lengthSq()<1e-8)out.set(1,0,0).addScaledVector(n,-n.x);return out.normalize();}
/* いまの肌（沈んだあと）の高さ：手ごとの入れもの（surfPrep と同じ式。c のまわり 20mm の三角形を、c を原点・X・Y を肌の面・n を上にした座標で持つ） */
const FGC=.0015,FGN=28,FGO=FGN/2;   /* fgH のます目：1.5mm、まんなかから ±21mm */
const fgCell=()=>({c:new THREE.Vector3(1e9,0,0),tris:null,buf:new Float32Array(0),n:0,head:new Int32Array(FGN*FGN),next:new Int32Array(0),cnt:0});
const FGS=[fgCell(),fgCell()];
/* 三角形を、ふくまれるます目に入れる（1つの三角形が4つくらいのますに入る） */
function fgGrid(F){const b=F.buf;F.head.fill(-1);let need=0;const cells=[];
  for(let i=0;i<F.n;i++){const o=i*9,x0=Math.min(b[o],b[o+3],b[o+6]),x1=Math.max(b[o],b[o+3],b[o+6]),y0=Math.min(b[o+1],b[o+4],b[o+7]),y1=Math.max(b[o+1],b[o+4],b[o+7]);
    const a0=Math.max(0,Math.floor(x0/FGC)+FGO),a1=Math.min(FGN-1,Math.floor(x1/FGC)+FGO),c0=Math.max(0,Math.floor(y0/FGC)+FGO),c1=Math.min(FGN-1,Math.floor(y1/FGC)+FGO);if(a0>a1||c0>c1)continue;
    for(let c=c0;c<=c1;c++)for(let a=a0;a<=a1;a++){cells.push(c*FGN+a,i);need++;}}
  if(F.next.length<need*2)F.next=new Int32Array(need*2+64);const nx=F.next;let k=0;for(let j=0;j<cells.length;j+=2){const cell=cells[j];nx[k*2]=cells[j+1];nx[k*2+1]=F.head[cell];F.head[cell]=k;k++;}F.cnt=k;}
function fgSurf(k,c,n,X){const F=FGS[k],I=T.index,B=P.base,Nn=P.A.normal;
  if(!F.tris||F.c.distanceToSquared(c)>4e-6){F.c.copy(c);const l=[];for(let j=0;j<PK.length;j++){const t=PK[j],a=I[t]*3,b=I[t+1]*3,d=I[t+2]*3,dx=(B[a]+B[b]+B[d])/3-c.x,dy=(B[a+1]+B[b+1]+B[d+1])/3-c.y,dz=(B[a+2]+B[b+2]+B[d+2])/3-c.z;if(dx*dx+dy*dy+dz*dz<.02*.02)l.push(t);}F.tris=l;if(F.buf.length<l.length*9)F.buf=new Float32Array(l.length*9);}
  _fy.crossVectors(n,X);const pc=PU.uPrC.value,pd=PU.uPrD.value,R2=pc.w*pc.w,K=PU.uPrK.value,M=+PRM,buf=F.buf;let o=0;
  for(const t of F.tris)for(let j=0;j<3;j++){const v=I[t+j],a=v*3;let x=B[a],y=B[a+1],z=B[a+2];
    if(pc.w>0&&P.soft[v]>0){const qx=x-pc.x,qy=y-pc.y,qz=z-pc.z,r2=(qx*qx+qy*qy+qz*qz)/R2;if(r2<9){const f=(Math.exp(-r2)-K*Math.exp(-r2*M))*P.soft[v];x+=-Nn[a]*pd.w*f+pd.x*f;y+=-Nn[a+1]*pd.w*f+pd.y*f;z+=-Nn[a+2]*pd.w*f+pd.z*f;}}
    x-=c.x;y-=c.y;z-=c.z;buf[o++]=x*X.x+y*X.y+z*X.z;buf[o++]=x*_fy.x+y*_fy.y+z*_fy.z;buf[o++]=x*n.x+y*n.y+z*n.z;}
  F.n=F.tris.length;fgGrid(F);}
function fgH(k,X,Y){const F=FGS[k],b=F.buf,a=Math.floor(X/FGC)+FGO,cc=Math.floor(Y/FGC)+FGO;if(a<0||a>=FGN||cc<0||cc>=FGN)return null;let best=null;
  for(let e=F.head[cc*FGN+a];e>=0;e=F.next[e*2+1]){const i=F.next[e*2],o=i*9,ax=b[o],ay=b[o+1],bx=b[o+3],by=b[o+4],cx=b[o+6],cy=b[o+7],d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(d<1e-12)continue;
    const u=((X-ax)*(cy-ay)-(cx-ax)*(Y-ay))/d,v=((bx-ax)*(Y-ay)-(X-ax)*(by-ay))/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const h=b[o+2]*(1-u-v)+b[o+5]*u+b[o+8]*v;if(h>.008||h<-.008)continue;if(best===null||h>best)best=h;}return best;}
/* 手を1つ置く：k＝0・1（入れもの）、f＝手、c・n＝指の腹の場所と肌の向き、hd＝手首のほう。手の下の面のどの点も、いまの肌より下に行かない高さにのせる。
   小鼻のわきなど曲がった所では、指の腹でないところ（指の横・指先・にぎった指）が先に肌に当たって、指の腹が浮く。そのときは指の腹を中心に、指を起こす・ねかす（th）・左右にかたむける（ph）を
   少しだけ（±0.3rad まで）さがして、指の腹がいちばん肌に近づく向きにする。最後に、その向きでもう一度肌を読んで、めりこまない高さを決めなおす */
const FG_TH=[],FG_PH=[];for(let a=-.25;a<=.351;a+=.05)FG_TH.push(+a.toFixed(2));for(let a=-.3;a<=.301;a+=.05)FG_PH.push(+a.toFixed(2));
const _fz=new THREE.Vector3(),_fx2=new THREE.Vector3(),_fy2=new THREE.Vector3(),_fz2=new THREE.Vector3();FG.th=[0,0];FG.ph=[0,0];
function fgNeed(k,Sm){let need=-1e9;for(let i=0;i<Sm.length;i+=3){const h=fgH(k,Sm[i],Sm[i+1]);if(h===null)continue;const d=h-Sm[i+2];if(d>need)need=d;}return need;}
function fgPlace(k,f,c,n,hd,on){vB.setFromMatrixColumn(cam.matrixWorld,2);_fn.copy(n).lerp(vB,.2).normalize();_fx.copy(hd).addScaledVector(_fn,-hd.dot(_fn));if(_fx.lengthSq()<1e-8)fgHome(_fn,_fx);_fx.normalize();
  const Sm=f.S;fgSurf(k,c,_fn,_fx);
  /* 起こす・かたむける向きをさがす（肌の高さは、まだ向きを変える前の座標で読む。小さい角度なのでほぼ同じ） */
  let bt=0,bp=0;if(Sm.length>3){const L=Sm.length/3,hh=new Float32Array(L);for(let i=0;i<L;i++){const h=fgH(k,Sm[i*3],Sm[i*3+1]);hh[i]=h===null?-1e9:h;}
    let best=1e9;for(const th of FG_TH){const st=Math.sin(th),ct=Math.cos(th);for(const ph of FG_PH){const sp=Math.sin(ph),cp=Math.cos(ph);let need=-1e9;
        for(let i=0;i<L;i++){if(hh[i]<-1e8)continue;const d=hh[i]-(Sm[i*3]*st+Sm[i*3+1]*sp+Sm[i*3+2]*ct*cp);if(d>need)need=d;}
        const sc=need+.0004*(Math.abs(th)+Math.abs(ph));if(sc<best){best=sc;bt=th;bp=ph;}}}}
  if(!FG.zok[k]){FG.th[k]=bt;FG.ph[k]=bp;}else{FG.th[k]+=(bt-FG.th[k])*.3;FG.ph[k]+=(bp-FG.ph[k])*.3;}
  const st=Math.sin(FG.th[k]),ct=Math.cos(FG.th[k]),sp=Math.sin(FG.ph[k]),cp=Math.cos(FG.ph[k]);_fy.crossVectors(_fn,_fx);
  _fx2.copy(_fx).multiplyScalar(ct).addScaledVector(_fn,st);_fz.copy(_fn).multiplyScalar(ct).addScaledVector(_fx,-st);_fy2.copy(_fy).multiplyScalar(cp).addScaledVector(_fz,sp);_fz2.copy(_fz).multiplyScalar(cp).addScaledVector(_fy,-sp);
  /* その向きで、もう一度肌を読む（ここは近似なし） */
  fgSurf(k,c,_fz2,_fx2);let need=fgNeed(k,Sm);if(need<-1e8){const h=fgH(k,0,0);need=h===null?0:h;}
  if(!FG.zok[k]){FG.z[k]=need;FG.zok[k]=true;}else FG.z[k]=Math.max(need,FG.z[k]+(need-FG.z[k])*.5);   /* 上がるのはすぐ、下がるのはゆっくり（めりこまないように） */
  const pad=fgH(k,0,0);FG.gap[k]=pad===null?0:FG.z[k]-pad;   /* 指の腹と肌のすきま（確かめ用） */
  _fp.copy(c).addScaledVector(_fz2,FG.z[k]+.00004+FG.lift*.0016+(1-FG.show)*.004);f.place(_fp,_fz2,_fx2);}
function fgPose(on){const H=FG.hands;if(!H)return;vR.setFromMatrixColumn(cam.matrixWorld,0);vUp.setFromMatrixColumn(cam.matrixWorld,1);
  const two=FG.has2&&FG.two>.02,alpha=1-.55*FG.see,used=[false,false];
  for(let i=0;i<(two?2:1);i++){const hi=two&&FG.sw?1-i:i,f=H[hi],c=i?FG.c2:FG.c,n=i?FG.n2:FG.n,hd=i?FG.hd2:FG.hd;
    if(two){_fh.subVectors(c,i?FG.c:FG.c2);_fh.addScaledVector(n,-_fh.dot(n));if(_fh.lengthSq()<1e-10)fgHome(n,_fh);else _fh.normalize();}else fgHome(n,_fh);   /* 2本のときは、たがいに外から（指の腹が内向き） */
    if(!(i?FG.hok2:FG.hok)){hd.copy(_fh);if(i)FG.hok2=true;else FG.hok=true;}else{hd.lerp(_fh,.18);if(hd.lengthSq()<.02)hd.copy(_fh);hd.normalize();}
    fgPlace(i,f,c,n,hd,on);f.setVis(FG.show*alpha*(i?FG.two:1));used[hi]=true;}
  for(let i=0;i<2;i++)if(!used[i]&&H[i].g.visible)H[i].setVis(0);}
/* 2本目の指（指の端末だけ）：1本目を置いたまま、はなれた所に置く */
function fgTwo(e,p){const st=fstroke;if(!FG.mode||!FG.lock||!st||st.tw2||st.type==='mouse'||ptype(e)==='mouse'||ORB.on||G.ph!=='play')return false;const d=Math.hypot(p[0]-st.x,p[1]-st.y);
  st.tw2={id:e.pointerId,x:p[0],y:p[1],d0:Math.max(30,d),m0:[(p[0]+st.x)/2,(p[1]+st.y)/2]};st.h2=fgAim(p[0],p[1],'touch');FG.boost=0;FG.hok=FG.hok2=false;FG.zok[1]=false;FG.has2=false;FG.sw=p[0]>st.x;return true;}
function fgTwoMove(e,p){const st=fstroke,tw=st.tw2,me=e.pointerId===st.id?st:tw;me.x=p[0];me.y=p[1];
  if(me===st){fingerRead(st,e);const h=fgAim(p[0],p[1],st.type);if(h)st.hit=h;}else{const h=fgAim(p[0],p[1],'touch');if(h)st.h2=h;}
  const d=Math.hypot(tw.x-st.x,tw.y-st.y),mx=(tw.x+st.x)/2,my=(tw.y+st.y)/2;
  /* 12-11 夜：カメラを固定しているあいだは、2本指はいつも「はさむ」。広げても動かしても、カメラは動かない（前は広げる・いっしょに動かすと寄り引きへ移って、カメラが少し動いた）。
     はさむ強さ＝指のあいだがどれだけ縮んだか。どれだけ縮めればいっぱいかは「指の強さ」で決まる（ゆるく出る 10%〜きつく押す 34%） */
  if(d>tw.d0)tw.d0=d;FG.boost=clamp((1-d/tw.d0)/fgQ(),0,1);}
function fgQ(){return .1+.24*FGT.k/100;}
/* 指のカメラ固定（12-11 夜、作者の希望「指を選んだら、まず見たい所でカメラを固定して、指で押す。気持ちよくなったら解除して、またカメラを動かす」）。
   固定する前：1本指で顔をまわす・2本指で寄り引き・ずらす（押さない）。固定中：カメラは動かない。2本指ではさむと押す（マウスは押すと押す）。
   右上の札（#fgBox）の「固定する／解除する」で切りかえる。指を持ちなおすたびに、固定する前から */
function fgUI(){const on=FG.mode&&G.ph==='play'?1:0;if(on!==FG.uiOn){FG.uiOn=on;document.body.classList.toggle('fgidle',!!on);}
  const lk=FG.lock?1:0;if(lk!==FG.uiLock){FG.uiLock=lk;document.body.classList.toggle('fglock',!!lk);const b=$('#fgLock');if(b)b.setAttribute('aria-pressed',lk?'true':'false');}
  fgGuide(on,lk);fgAskStep(on);}
/* 片手｜両手をえらぶ札（#fgAsk。粉瘤摘出の #handsAsk と同じ：小さなお知らせはスルーされるので、はじめて指を持ったとき、えらぶまで出す。道具はそのまま使える）と、右上の札・設定の切りかえ */
let fgAskOn=false;
function fgAskStep(on){if(!fgAskOn&&!(on&&!FGH_ASKED&&cyOn()))return;const B=document.body,show=!!(on&&cyOn()&&touch&&!FGH_ASKED&&$('#toolMenu').hidden&&!B.classList.contains('fgp')&&!(B.classList.contains('fine')&&!B.classList.contains('fold')));
  const el=$('#fgAsk');if(!el)return;if(show){let top=innerHeight;for(const q of ['#panel','#fold','#snd']){const e=$(q);if(!e)continue;const r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&r.top>innerHeight*.5)top=Math.min(top,r.top);}const bt=Math.max(8,Math.round(innerHeight-Math.min(top,innerHeight)+10));if(bt!==fgAskOn.bt)el.style.bottom=bt+'px';if(fgAskOn)fgAskOn.bt=bt;}if(show===!!fgAskOn)return;fgAskOn=show?{bt:-1}:false;el.hidden=!show;B.classList.toggle('fgask',show);S.dirty=true;}
/* 指の札をしまう（2026-12-20、粉瘤の技術試作3）：右上の #fgTog。「強さ・範囲」と「片手｜両手」を、1回押すと出す・しまう。下の板（#fgPanel）が出ていたら、いっしょに閉じる。スマホに kakusen_fg_box（はじめ 出す） */
let FGB=store.get('kakusen_fg_box',1)!==0;
function fgBoxSet(on,where){FGB=!!on;const x=$('#fgBox'),b=$('#fgTog');if(x)x.classList.toggle('open',FGB);if(b)b.setAttribute('aria-expanded',FGB?'true':'false');if(where){store.set('kakusen_fg_box',FGB?1:0);track('tbox',{on:FGB?1:0,where});if(!FGB)fgPSet(false);}S.dirty=true;}
function fgHandsUI(){{const b=$('#fgTog');if(b){b.classList.toggle('one',FGH===1);const l=b.querySelector('.lv');if(l)l.textContent=FGH===1?'片手':'両手';}}for(const b of document.querySelectorAll('[data-fgh]'))b.classList.toggle('on',+b.dataset.fgh===FGH);const r=$('#fghRow');if(r)r.hidden=!cyOn()||!touch;
  const t=$('#fgAsk2');if(t)t.textContent='2本の指ではさむ';const t1=$('#fgAsk1');if(t1)t1.textContent='1本の指で、押して待つ';}
function fgHandsSet(v){v=+v===1?1:2;const ch=v!==FGH;FGH=v;store.set('kakusen_fg_hands',v);if(!FGH_ASKED){FGH_ASKED=true;store.set('kakusen_fg_hands_asked',1);}
  if(ch){fstroke=null;FG.boost=0;FG.has2=false;FG.two=0;FGG.key='';}fgHandsUI();fgUI();S.dirty=true;}
/* 指の案内（12-11 夜、作者の希望：固定する・解除するの意味が分からない人にも分かるように、短い言葉で順に）。
   ① 固定する前：「見たい所まで、1本指で顔をまわす／決まったら、ここで固定」（ボタンも光る）
   ② 固定したら：まんなかに2つの丸がよる絵と「2本指で、はさむように押す」（さわっているあいだは消す）
   ③ はじめてはさんで指をはなしたら、5秒だけ：「カメラを動かすときは、上で解除／強さ・範囲は、下で変えられます」
   ③まで見た回数が2回になったら、もう出さない（kakusen_fg_guide）。③のあとは、その指のあいだ①②も出さない */
const FGG={n:store.get('kakusen_fg_guide',0)|0,step:-1,t3:0,done:false,key:''};
function fgGuide(on,lk){const busy=FGG.n>=2||FGG.done;let st=0;
  if(on&&!busy){if(FGG.t3>0)st=3;else if(!lk)st=1;else if(!FG.pinched)st=2;}
  const tch=st===2&&pts.size>0,o1=fgOne()?1:0;const key=st+'|'+(touch?1:0)+'|'+(tch?1:0)+'|'+o1;if(key===FGG.key)return;FGG.key=key;document.body.classList.toggle('fgone',!!o1);
  document.body.classList.toggle('fgnudge',st===1);document.body.classList.toggle('fghint',st===2&&!tch);
  const g=$('#fgGuide');if(!g)return;g.dataset.g=st;g.classList.toggle('on',st===1||st===3);
  const T0=window.HK&&HK.t?HK.t:(x=>x),T=x=>T0(x).replace(/([、，])/g,'$1\u0001').split('\u0001').filter(Boolean).map(w=>'<span style="display:inline-block">'+w+'</span>').join('');   /* 「、」で区切った語のまんなかで折り返さない */
  if(st===1)g.innerHTML='<p>'+T('見たい所まで、カメラを動かす')+'</p><p>'+T('決まったら、ここで固定')+'</p>';
  else if(st===3)g.innerHTML='<p>'+T('カメラを動かすときは、上で解除')+'</p><p>'+T('強さ・範囲は、下で変えられます')+'</p>';
  const hb=$('#fgHint b');if(hb)hb.textContent=T0(touch?(o1?'1本指で、押したまま待つ':'2本指で、はさむように押す'):'クリックしたまま押す');
  if(st)track('finger_guide',{step:st,n:FGG.n});}
function fgGuideTick(dt){if(FGG.t3>0){FGG.t3-=dt;if(FGG.t3<=0){FGG.t3=0;FGG.done=true;FGG.n++;store.set('kakusen_fg_guide',FGG.n);}}
  if(FG.pinched===1&&!fstroke&&!FGG.done&&FGG.n<2&&FGG.t3===0){FG.pinched=2;FGG.t3=5;}}
/* 強さ・範囲の板 */
function fgPSet(on){const b=$('#fgPanel');if(!b||b.hidden===!on)return;if(on)posSet(false);b.hidden=!on;document.body.classList.toggle('fgp',on);if(on){fgTSync();if(FGG.t3>0)FGG.t3=.01;track('finger_panel',{k:FGT.k,r:FGT.r});}fit();}
function fgLockSet(v,how){v=!!v;if(v===FG.lock)return;FG.lock=v;fstroke=null;FG.boost=0;hover=null;drag=null;pinch=null;camTo=null;
  if(v){orbSet(0);FG.locks++;store.set('kakusen_fg_locked',1);}else if(FG.used2)store.set('kakusen_fg_hint',1);
  fgUI();track('finger_lock',{on:v?1:0,how:how||'btn',who:WHO});S.dirty=true;}
function fgNudge(){const b=$('#fgLock');if(!b||FG.lock)return;b.classList.remove('flash');void b.offsetWidth;b.classList.add('flash');}
function fgTSet(k,v,where){FGT[k]=clamp(Math.round(+v),0,100);store.set('kakusen_fg',{k:FGT.k,r:FGT.r});fgTSync();if(where)track(k==='k'?'finger_k':'finger_r',{v:FGT[k],at:where});}
function fgTSync(){for(const [id,k] of [['#lk_fgk','k'],['#fgK','k'],['#lk_fgr','r'],['#fgR','r']]){const i=$(id);if(i&&+i.value!==FGT[k])i.value=FGT[k];}for(const [id,k] of [['#lv_fgk','k'],['#lv_fgr','r']]){const o=$(id);if(o)o.textContent=FGT[k];}}
function fgUp(e){const st=fstroke;if(!st)return;
  if(st.tw2&&st.tw2.id===e.pointerId){st.tw2=null;st.h2=null;return;}
  if(st.id!==e.pointerId)return;
  if(st.tw2){const t=st.tw2,h=st.h2||fgAim(t.x,t.y,'touch');st.id=t.id;st.x=t.x;st.y=t.y;st.tw2=null;st.h2=null;st.w0=0;if(h){st.hit=h;FG.c.copy(h.p);FG.n.copy(h.n);FG.lp.copy(h.p);FG.tc.copy(h.p);FG.tn.copy(h.n);FG.vs.set(0,0,0);}FG.has2=false;FG.two=0;FG.hok=false;FG.zok[0]=false;return;}   /* 1本目をはなした：2本目がそのまま押す指に */
  fstroke=null;}
function fgStep(dt){fgGuideTick(dt);fgUI();const st=fstroke,tg=FG.mode&&G.ph==='play'&&FG.lock?(st?st.hit:(hover&&!touch&&!ORB.on?hover:null)):null,ms=!!(st&&st.type==='mouse'),one=!!(st&&!ms&&!st.tw2&&fgOne()),hold=ms||one,on=!!(FG.mode&&FG.lock&&st&&st.hit&&(hold||(st.tw2&&st.h2)));   /* 12-11 夜：指の端末は2本指ではさんだときだけ押す（1本指は、手が浮いたまま当てる所を見せるだけ）。マウスは押せば押す */
  if(FG.mode&&!FG.hands)fgLoad();
  if(tg){FG.tc.copy(tg.p);FG.tn.copy(tg.n);if(!FG.has){FG.c.copy(FG.tc);FG.n.copy(FG.tn);FG.lp.copy(FG.c);FG.vs.set(0,0,0);FG.has=true;FG.hok=false;FG.zok[0]=false;FG.lift=1;}}
  if(!FG.has){if(FG.live){FG.live=false;FG.a=FG.v=0;FG.dr.set(0,0,0);tentOff();}fgHide();return false;}
  /* もう1本の指（2026-12-20、作者の声：片手というのは「操作が片手」ということ。粉瘤を片手でしぼる人はいないので、もう1本の指も出す）。
     1本で押したとき（片手の人の指・マウス）、粉瘤の上なら、まんなかをはさんだ反対側にもう1本の指が出て、いつも両側からはさむ。まんなかを押したときは、2本をまんなかの両わきへ開く（FG_PR より内側には置かない）。
     押しこむほど、2本が少し寄る */
  const real=!!(on&&st.tw2&&st.h2);let pairT=0;
  if(on&&!real&&hold&&cyOn()){CY.loc(FG.tc,_cyL1);const x=_cyL1[0],y=_cyL1[1],r=Math.hypot(x,y);
    if(Math.abs(_cyL1[2])<.02)pairT=1-ss(.016,.0185,r);
    if(pairT>.01){if(!FG.was||!FG.pd){vR.setFromMatrixColumn(cam.matrixWorld,0);let a=vR.dot(CY.Tx),b=vR.dot(CY.Ty);const l=Math.hypot(a,b)||1,sg=x*a+y*b<0?-1:1;FG.pd=[a/l*sg,b/l*sg];}
      if(r>.0022){const k=FG.was?1-Math.exp(-dt*16):1;let a=lerp(FG.pd[0],x/r,k),b=lerp(FG.pd[1],y/r,k);const l=Math.hypot(a,b);if(l>.05){FG.pd[0]=a/l;FG.pd[1]=b/l;}}
      const q=Math.max(r,FG_PR)*(1-.14*FG.P*pairT),a=FG.pd[0]*q,b=FG.pd[1]*q;CY.surfP(a,b,FG.tc);CY.surfN(a,b,FG.tn);CY.surfP(-a,-b,_fgA.p);CY.surfN(-a,-b,_fgA.n);}}
  if(on&&!FG.was&&FG.c.distanceToSquared(FG.tc)>1e-6){FG.c.copy(FG.tc);FG.n.copy(FG.tn);FG.lp.copy(FG.tc);FG.vs.set(0,0,0);FG.zok[0]=false;FG.hok=false;}   /* 押した瞬間に、その場所に出す（前の場所からすべって行かない） */
  if(on&&!FG.was){FG.pr++;if(FG.pr===1)track('finger_press',{who:WHO});}if(on&&!FG.pinched&&FG.P>.5)FG.pinched=1;FG.was=on;
  {const k=1-Math.exp(-dt*(on?26:34));FG.c.lerp(FG.tc,k);FG.n.lerp(FG.tn,k).normalize();}
  if(dt>0){_v.subVectors(FG.c,FG.lp).divideScalar(dt);if(_v.length()<.8)FG.vs.lerp(_v,.3);}FG.lp.copy(FG.c);
  /* 2本目 */
  const two=real||pairT>.01;
  if(two){const h=real?st.h2:_fgA;if(!FG.has2){FG.c2.copy(h.p);FG.n2.copy(h.n);FG.has2=true;FG.hok2=false;FG.zok[1]=false;if(!real){vR.setFromMatrixColumn(cam.matrixWorld,0);FG.sw=_v.subVectors(h.p,FG.tc).dot(vR)>0;FG.hok=false;}}const k=1-Math.exp(-dt*22);FG.c2.lerp(h.p,k);FG.n2.lerp(h.n,k).normalize();if(real&&!FG.used2){FG.used2=1;store.set('kakusen_fg_hint',1);track('finger_two',{how:'pinch_on'});}}
  FG.two+=((real?1:pairT)-FG.two)*(1-Math.exp(-dt*18));if(!real)FG.boost=0;if(!two&&FG.two<.02)FG.has2=false;
  FG.see+=((on?1:0)-FG.see)*(1-Math.exp(-dt*(on?14:8)));   /* 押しているあいだは、手を半透明に（粉瘤摘出の作者の声「かぶりすぎて、何が起こっているかわからない」） */
  /* 押す強さ：プッシャーと同じ速さで 0.72 まで、そのまま待つと「ギュッ」。指の当たる広さ・圧、つまむ強さでもギュッ。プッシャーより弱い（0.85倍） */
  /* 押す強さ（12-11 夜に作り直し）。指の端末：はさんだだけ（指をそえただけ）は弱く、ぎゅっと寄せるほど強い。ゆっくり待つだけで強くなる仕組みはやめた（感度が高すぎた）。
     マウス：前と同じく、当てたまま待つと強くなる。どちらも「指の強さ」で、出やすさが変わる */
  const ks=FGT.k/100,vlat=FG.vs.length(),slide=ss(.03,.07,vlat),base=hold?.72:.42-.26*ks,Ph=on?base*(1-.45*slide):0,qc=window.CYSUCK_OK&&on&&cyOn()&&CY.st.hole&&!SK.done&&(CY.loc(FG.tc,_cyL1),Math.abs(_cyL1[2])<.02&&Math.hypot(_cyL1[0],_cyL1[1])<.0185)?1:0;   /* qc（2026-12-22、ご意見箱「指で押し出すとき待たされていらいらする」）：穴のあいた粉瘤の上だけ、強くなるまでの待ちを短く。ほかの角栓・ニキビは前のまま */
  FG.Ph+=(Ph-FG.Ph)*(1-Math.exp(-dt*(Ph>FG.Ph?(qc?7:2.2):16)));
  const fbT=on?fingerBoost(st):0;FG.fb+=(fbT-FG.fb)*(1-Math.exp(-dt*12));
  FG.gt=on&&hold?Math.max(0,FG.gt+dt*(slide>.3?-4:1+1.5*FG.fb)):0;
  const pin=FG.boost*FG.two,gT=on?(hold?Math.max(qc?ss(.2,.8,FG.gt):ss(.75,2,FG.gt),FG.fb*(1-slide)):Math.max(pin,.3*FG.fb*(1-slide))):0,g0=FG.g;FG.g+=(gT-FG.g)*(1-Math.exp(-dt*(gT>FG.g?9:14)));
  FG.P=hold?clamp((FG.Ph*.85+.27*FG.g)*(1.12-.4*ks),0,1):clamp(FG.Ph+FG.g*((1-.12*ks)-FG.Ph),0,1);const FM=.8-.48*ks;   /* FM：出る速さの倍率（ゆるく出る .8〜きつく押す .32） */
  if(g0<.5&&FG.g>=.5&&navigator.vibrate)try{navigator.vibrate(6);}catch(e){}
  /* 効く所と広さ（2本のときは、あいだのまんなか） */
  const sc=.6+FGT.r/100;   /* 指の範囲：せまい .6〜ひろい 1.6 倍 */
  let c=FG.c,r0=FW_IN*sc,r1=FW_R*sc,R=(.0042+.0006*FG.P)*(.7+.3*sc),D=.0003+.0008*FG.P;
  if(FG.has2&&FG.two>.02){c=FG.mid.addVectors(FG.c,FG.c2).multiplyScalar(.5);const half=FG.c.distanceTo(FG.c2)/2;r0=Math.max(FW_IN*sc,half*.55);r1=half+FW_R*.6*sc;R=Math.max(R,half*.8+.0025*sc);D*=1+.3*FG.boost;}
  /* 肌の沈み（まるい・指の腹の広さ） */
  {const tgD=on?D*(1+.02*FG.g*Math.sin(S.t*57)):0,w=on?30:26,zt=on?.85:.4,h=dt/4;for(let i=0;i<4;i++){FG.v+=(w*w*(tgD-FG.a)-2*zt*w*FG.v)*h;FG.a+=FG.v*h;}
    _v.copy(FG.vs).multiplyScalar(on?.015:0);const L=_v.length();if(L>.0007)_v.multiplyScalar(.0007/L);FG.dr.lerp(_v,1-Math.exp(-dt*(on?14:9)));
    const live=on||Math.abs(FG.a)>2e-6||Math.abs(FG.v)>2e-5||FG.dr.lengthSq()>1e-12,was=FG.live;FG.live=live;
    const kq=cyKq(c),k1=1-kq;   /* 粉瘤を2本の指ではさんでいる度合い（0〜1）。そのぶん、まんなかの丸い沈みをやめて、粉瘤の側で2本の指のへこみにする（cyFinger） */
    if(live){PU.uPrK.value=FG.K;PU.uPrC.value.set(c.x,c.y,c.z,R);PU.uPrD.value.set(FG.dr.x*k1,FG.dr.y*k1,FG.dr.z*k1,FG.a*k1);}else{FG.a=FG.v=0;FG.dr.set(0,0,0);if(was)tentOff();}
    if(ooze)cyFinger(dt,on,hold,kq,FM,sc);}
  /* 押し出す：plugs.press に指の広さと、白ニキビのしぼみ方（刺してある＝すっと、刺していない＝はさむほど） */
  if(on){const ev=plugs.press(c,FG.P,vlat,FG.vs,dt*FM,r0,r1,{ac:.3+1.3*pin,pk:1.6+.6*pin});FG.out+=ev.pops.length;onEv(ev);}else sndMove(0);
  /* 手 */
  const want=on?1:(tg?1:0);FG.show+=(want-FG.show)*(1-Math.exp(-dt*(want?26:10)));FG.lift+=((on?0:1)-FG.lift)*(1-Math.exp(-dt*22));
  if(FG.show>.02)fgPose(on);else{fgHide();if(!tg&&!FG.live)FG.has=false;}
  return FG.live||FG.show>.02||on;}
/* 指の札の絵：読みこみのときはコードで描いた手袋の手（重い形を読まないため）。手を読んだら、ゲームの中の手で撮りなおす */
function fgIcon2D(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#D6D0C6';x.fillRect(0,0,N,N);
  x.save();x.translate(70,58);x.rotate(.95);   /* 指先を左下、手首を右上へ（ゲームの中の手で撮った絵と同じ向き） */
  const gl=x.createLinearGradient(-20,0,20,0);gl.addColorStop(0,'#C8A988');gl.addColorStop(.45,'#E9D2BA');gl.addColorStop(1,'#D3B597');
  x.fillStyle=gl;x.strokeStyle='rgba(120,88,64,.5)';x.lineWidth=1.4;x.lineJoin='round';x.lineCap='round';
  /* 手の甲と手首 */
  x.beginPath();x.moveTo(-18,-62);x.lineTo(16,-62);x.quadraticCurveTo(24,-30,22,-8);x.quadraticCurveTo(20,10,8,16);x.lineTo(-14,14);x.quadraticCurveTo(-24,-10,-18,-62);x.closePath();x.fill();x.stroke();
  /* にぎった3本の指（手のひら側にまるまる） */
  for(const [cx,cy,r] of [[14,12,8.5],[12,24,7.5],[8,34,6.5]]){x.beginPath();x.ellipse(cx,cy,r*1.15,r,.2,0,Math.PI*2);x.fill();x.stroke();}
  /* のばした人さし指（先が細く、つめ） */
  x.beginPath();x.moveTo(-14,8);x.quadraticCurveTo(-15,40,-11,62);x.quadraticCurveTo(-6,72,0,62);x.quadraticCurveTo(4,40,4,12);x.closePath();x.fill();x.stroke();
  x.strokeStyle='rgba(120,88,64,.32)';for(const yy of [30,46]){x.beginPath();x.moveTo(-12,yy);x.quadraticCurveTo(-5,yy+2.5,2,yy);x.stroke();}   /* 関節のしわ */
  x.fillStyle='rgba(255,255,255,.28)';x.beginPath();x.ellipse(-4,24,2.2,22,-.03,0,Math.PI*2);x.fill();   /* ラテックスのつや */
  x.restore();return c.toDataURL('image/png');}
function fgIcon3D(o){o=Object.assign({d:.4,px:-.035,py:0,pz:-.015,rx:-1,ry:.4,rz:.75,sx:.008,sy:-.024,d0:0},o||{});o.d=o.d0||.44;if(!FG.bin||!FG_MOD)return;const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2());
  try{const N=128,sc=new THREE.Scene();sc.background=new THREE.Color(0xD6D0C6);sc.environment=scene.environment;sc.environmentIntensity=scene.environmentIntensity;
    const dl=new THREE.DirectionalLight(0xfff6ec,2.4);dl.position.set(-.5,.7,.9);sc.add(new THREE.HemisphereLight(0xfff9f3,0xa8a29b,.9),dl);
    const pc=new THREE.PerspectiveCamera(20,1,.005,1);pc.position.set(0,0,o.d);pc.lookAt(0,0,0);
    const h=FG_MOD.createHand(THREE,FG.bin,false);h.setVis(1);h.g.position.set(o.px,o.py,o.pz);const hm=new THREE.Group();hm.add(h.g);hm.rotation.set(o.rx,o.ry,0);const hq=new THREE.Group();hq.add(hm);hq.rotation.z=o.rz;hq.position.set(o.sx,o.sy,0);sc.add(hq);
    renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.render(sc,pc);const cv=document.createElement('canvas');cv.width=cv.height=N;cv.getContext('2d').drawImage(renderer.domElement,0,0,N,N);
    const url=cv.toDataURL('image/png');for(const t of document.querySelectorAll('#swap .tl[data-t=finger],#toolMenu button[data-t=finger]'))t.querySelector('img').src=url;
    h.g.traverse(o=>{if(o.geometry)o.geometry.dispose();});h.mat.dispose();}catch(e){console.warn('指の絵',e);}
  renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);S.dirty=true;}
/* 確かめ用：手の下の面ぜんぶの点で、いまの肌より下に入っている深さ（m、いちばん深い所）と、指の腹のすきま */
function fgSink(){const H=FG.hands,res=[];if(!H)return res;const two=FG.has2&&FG.two>.02;for(let i=0;i<(two?2:1);i++){const f=H[two&&FG.sw?1-i:i];if(!f.g.visible||!f.samples)continue;f.g.updateMatrixWorld(true);
    const c=i?FG.c2:FG.c;_fn.set(0,0,1).applyQuaternion(f.g.quaternion);_fx.set(1,0,0).applyQuaternion(f.g.quaternion);fgSurf(i,c,_fn,_fx);const off=_fp.copy(f.g.position).sub(c).dot(_fn);let worst=-1e9,n=0;
    for(const [sx,sy] of f.samples){const u=f.under(sx,sy);if(u>.022)continue;const h=fgH(i,sx,sy);if(h===null)continue;n++;const d=h-(off+u);if(d>worst)worst=d;}
    const pad=fgH(i,0,0);res.push({sink:worst,pad:pad===null?null:off-pad,n,see:FG.see});}return res;}

/* ===== 指・マウス ===== */
const pts=new Map();let pinch=null,drag=null;
function cpt(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function strokeKill(){stroke=null;hstroke=null;sstroke=null;nstroke=null;pstroke=null;fstroke=null;sestroke=null;gzstroke=null;CC.tap=null;CT.st=null;if(MK.st){MK.st=null;sndPeel(0);}if(tstroke){tstroke=null;tisEnd();}if(PA.st){PA.st=null;sndPeel(0);}paLayCancel();if(WX.st){if(WX.st.paint)wpEnd();WX.st=null;sndPeel(0);}wxLayCancel();}
canvas.addEventListener('pointerdown',e=>{if(!S.ready)return;e.preventDefault();if(G.ph==='steam'){if(ST.on&&ST.t>ST_MIN)towelOff();return;}
  if((G.ph==='pick'&&PICK2_OK)||(G.ph==='end'&&ANS&&ANS.on)){if(e.isPrimary&&pts.size)resetPts();try{canvas.setPointerCapture(e.pointerId);}catch(err){}const p=cpt(e);pts.set(e.pointerId,p);pickMoved();   /* えらぶ画面（2026-12-14、作者の希望）：顔を、1本指で回す・2本指でつまんで拡大縮小・ずらす。マウスは左ドラッグで回す・右ドラッグでずらす・ホイールで拡大縮小 */
    if(pts.size===2){drag=null;const [a,b]=[...pts.values()];pinch={sv:false,d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};S.dirty=true;return;}
    if(pts.size>2)return;drag={mode:e.pointerType==='mouse'&&e.button!==0?'pan':'orbit',x:p[0],y:p[1]};S.dirty=true;return;}if(G.ph!=='play'&&G.ph!=='care')return;G.worked=1;audioOn();if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume();
  if(e.isPrimary&&pts.size)resetPts();const pt=ptype(e);if(pt!==e.pointerType&&!S.ptK){S.ptK=1;track('ptr_kind',{pt:e.pointerType||'none',coarse:matchMedia('(pointer:coarse)').matches?1:0});}   /* 指なのに mouse と届いた（2026-12-06）。1回の表示で1回だけ知らせる */   /* 前の指の記録が残っていたら捨てる */
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}const p=cpt(e);pts.set(e.pointerId,p);
  if(pts.size===2){if(fgTwo(e,p)){hover=null;S.dirty=true;return;}   /* 指の道具：2本目の指ではさむ */if(FG.mode&&FG.lock&&G.ph==='play'&&!ORB.on){S.dirty=true;return;}   /* カメラを固定しているあいだは、2本指でカメラを動かさない */strokeKill();drag=null;showTap=null;SV.drag=null;const [a,b]=[...pts.values()];pinch={sv:svOn(),d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};coach(false);S.dirty=true;return;}
  if(pts.size>2)return;
  if(e.pointerType==='mouse'&&e.button!==0){drag={mode:svOn()?'svpan':e.button===1||e.shiftKey?'pan':'orbit',x:p[0],y:p[1]};return;}   /* 見せ場では、右ドラッグでティッシュ・パックを動かす */
  if(G.ph==='care'){if(ORB.on){drag={mode:'orbit',x:p[0],y:p[1]};S.dirty=true;return;}careDown(e.pointerId,p[0],p[1],pt);S.dirty=true;return;}   /* 仕上げのあいだも「カメラ」で回せる（2026-12-04、ご意見箱から） */   /* 仕上げの引きしめ：1本指＝コットンでたたく */
  /* 見せ場（ティッシュを裏返した所・はがしたパックの裏）は、遊ぶ人が閉じるまで残す（2026-12-04 夜、ご意見箱「拭いたティッシュ・はがしたパックがすぐ消える」から）。
     前は、浮いて裏返っているとちゅう（fly）でも、どこかを押した瞬間にしまっていたので、続けて拭こうとして押すと、見る前に消えていた。2本指で寄ろうとしても、1本目の指でしまっていた。
     いまは、見せきってから（show）、1本指で「タップ」（動かさずに短く押してはなす）したときと、右下の「しまう」でだけしまう。なぞる・長押し・2本指（ずらす・寄り引き）ではしまわない */
  if(TS.ph==='show'||TS.ph==='fly'||PA.ph==='show'||PA.ph==='fly'||WX.ph==='show'||WX.ph==='fly'||HR.ph==='show'||HR.ph==='fly'||HR.ph==='wipe'||SU.ph==='show'||SU.ph==='fly'||SK.ph==='show'||SK.ph==='fly'||SK.ph==='away'||HR.ph==='away'&&TS.ph==='fly'){showTap={id:e.pointerId,x:p[0],y:p[1],t:performance.now()};SV.drag=svOn()?{id:e.pointerId,x:p[0],y:p[1]}:null;hover=null;return;}   /* 見せきったら、1本指でなぞると回る（SV） */
  if(ORB.on&&(!TS.mode||TS.ph==='idle')&&(PA.ph==='idle'||PA.ph==='on')&&(WX.ph==='idle'||WX.ph==='on')){drag={mode:'orbit',x:p[0],y:p[1]};hover=null;S.dirty=true;return;}   /* カメラのあいだは1本指で回る（パックは乾くのを待っているあいだも回せる。はがすのはカメラを切ってから） */
  if(HR.ph!=='idle'||SU.ph!=='idle')return;
  if(cyOn()&&!ORB.on&&ccGauzeAt(p[0],p[1],pt)){CC.tap={id:e.pointerId,x:p[0],y:p[1]};hover=null;S.dirty=true;return;}   /* 粉瘤に当てたガーゼ：押すとはがれる（はなしたとき。2本指で寄るときは、はがれない） */
  if(SE.mode&&!(ORB.on)){hover=null;sestroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:seAim(p[0],p[1],pt),nw:1};S.dirty=true;return;}   /* 粉瘤の針と糸：穴の近くを押すと1針 */
  if(GZ.mode&&!(ORB.on)){hover=null;gzstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:(h=>h&&cyNear(h.p,.016)?h:gzAim(p[0],p[1],pt))(hitAt(p[0],p[1])),nw:1};S.dirty=true;return;}   /* 粉瘤のガーゼ：粉瘤の上を押すと、当たる（指の真下が粉瘤なら、そこ。ほかは、指の上にずらした先） */
  if(PN.mode&&!(ORB.on)){hover=null;if(PN.ph==='idle')pstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:pnAim(p[0],p[1],pt)};S.dirty=true;return;}   /* 粉瘤のパンチ：1本指＝当てる */
  if(NX.mode&&!(ORB.on)){hover=null;nstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:nxAim(p[0],p[1],pt)};S.dirty=true;return;}   /* 針・消毒の綿球：1本指＝当てる */
  if(FG.mode&&!(ORB.on)&&!FG.lock){drag={mode:'orbit',x:p[0],y:p[1]};hover=null;fgNudge();S.dirty=true;return;}   /* 指：固定する前は、1本指で顔をまわす（2本指はいつもの寄り引き・ずらす）。押すのは「固定する」のあと */
  if(FG.mode&&!(ORB.on)){hover=null;fstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:fgAim(p[0],p[1],pt),t0:performance.now(),w0:0,w:0,pr:0,pr0:0,prVar:0};fingerRead(fstroke,e);S.dirty=true;return;}   /* 指：1本指＝指の腹で広く押す */
  if(SU.mode&&!(ORB.on)){hover=null;sstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:sucAim(p[0],p[1],pt)};S.dirty=true;return;}   /* 吸引器：1本指＝当てる・ゆっくり動かす */
  if(HR.mode&&!(ORB.on)){hover=null;const rd=rideOn()&&CH.hit;hstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],rd:rd?1:0,hit:rd?{p:CH.hit.p.clone(),n:CH.hit.n.clone()}:heraAim(p[0],p[1],pt),t0:performance.now(),w0:0,w:0,pr:0,pr0:0,prVar:0};fingerRead(hstroke,e);S.dirty=true;return;}   /* ヘラ：1本指＝すべらせる */
  if(WX.mode||WX.ph!=='idle'){hover=null;wxDown(e.pointerId,p[0],p[1],pt);return;}
  if(PA.mode||PA.ph!=='idle'){hover=null;paDown(e.pointerId,p[0],p[1]);return;}
  if(TS.mode){hover=null;if(TS.ph==='show'){tisAway();return;}if(TS.ph!=='idle')return;tstroke={id:e.pointerId,type:pt,x:p[0],y:p[1],hit:aimAt(p[0],p[1],pt)};tisBegin();S.dirty=true;return;}
  if(TW.ph==='show'||TW.ph==='away'||TW.ph==='hold'){if(TW.q){plugs.drop(TW.q);TW.q=null;}if(TH.piece){TH.piece=null;HKIT.live(null);}TW.ph='idle';TW.lock=false;S.dirty=true;}   /* 抜いた1本を見せているときに押したら、すぐしまって、そのまま次をつまめる */
  const pad=pt!=='mouse'&&AIM.mode==='b';if(pad&&!PAD.has)padHome();
  stroke={id:e.pointerId,type:pt,x:p[0],y:p[1],pad,fx:p[0],fy:p[1],spd:0,mt:S.t,dn:false,st0:0,t0:performance.now(),w0:0,w:0,pr:0,pr0:0,prVar:0};stroke.hit=aimTool(stroke);fingerRead(stroke,e);if(pt!=='mouse')S.fw=[stroke.w0,stroke.w,stroke.pr];hover=null;S.dirty=true;});
canvas.addEventListener('pointermove',e=>{const p=cpt(e);
  if(ptype(e)==='mouse'&&!pts.size&&S.ready&&G.ph==='care'){CT.hov=careAim(p[0],p[1],'mouse');S.dirty=true;}
  if(ptype(e)==='mouse'&&!pts.size&&S.ready&&G.ph==='play'&&!TS.mode&&!ORB.on&&!PA.mode&&PA.ph==='idle'&&!WX.mode&&WX.ph==='idle'&&!(FG.mode&&!FG.lock)){hover=aimAt(p[0],p[1],'mouse');S.dirty=true;}
  const q=pts.get(e.pointerId);if(!q)return;q[0]=p[0];q[1]=p[1];
  if(showTap&&showTap.id===e.pointerId&&Math.hypot(p[0]-showTap.x,p[1]-showTap.y)>14)showTap=null;
  if(fstroke&&(fstroke.id===e.pointerId||(fstroke.tw2&&fstroke.tw2.id===e.pointerId))){if(fstroke.tw2)fgTwoMove(e,p);else{fingerRead(fstroke,e);if(Math.hypot(p[0]-fstroke.x,p[1]-fstroke.y)>.35){fstroke.x=p[0];fstroke.y=p[1];const h=fgAim(p[0],p[1],fstroke.type);if(h)fstroke.hit=h;}}S.dirty=true;return;}   /* 指の道具 */
  if(pinch&&pts.size===2&&!pinch.sv&&rideOn()){const [a,b]=[...pts.values()],d=Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),an=Math.atan2(b[1]-a[1],b[0]-a[0]);if(pinch.an==null)pinch.an=an;let da=an-pinch.an;da=Math.atan2(Math.sin(da),Math.cos(da));CH.zoom=clamp(CH.zoom*d/pinch.d,.45,3);rideTurn(-da);pinch.d=d;pinch.an=an;S.dirty=true;return;}   /* ヘラ目線：つまむ＝寄る、ひねる＝ヘラの向きを回す */
  if(pinch&&pts.size===2&&pinch.sv){const [a,b]=[...pts.values()],d=Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(svOn()){svPan(m[0]-pinch.m[0],m[1]-pinch.m[1]);svZoom(m[0],m[1],d/pinch.d);}pinch.d=d;pinch.m=m;return;}   /* 見せ場：2本指でずらす＝動かす、つまむ＝寄る・はなれる（カメラは動かさない） */
  if(pinch&&pts.size===2){const [a,b]=[...pts.values()],d=Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];zoomAt(m[0],m[1],d/pinch.d);panPx(m[0]-pinch.m[0],m[1]-pinch.m[1]);   /* 2026-12-03：2本指でなぞる＝ずらす、つまむ＝寄り引き。一度「なぞると回る」にしたが、作者の判断でずらすにもどした（寄ったまま横へずらせないのが気持ち悪い）。回すのは「カメラ」で1本指 */pinch.d=d;pinch.m=m;return;}
  if(SV.drag&&SV.drag.id===e.pointerId&&pts.size===1){if(showTap)return;const dx=p[0]-SV.drag.x,dy=p[1]-SV.drag.y;SV.drag.x=p[0];SV.drag.y=p[1];if(svOn())svTurn(dx,dy);return;}   /* 14px より動いたら（タップでなくなったら）回す。動いた分ははじめから効くように、x・y は押した所から */
  if(drag){const dx=p[0]-drag.x,dy=p[1]-drag.y;drag.x=p[0];drag.y=p[1];if(drag.mode==='svpan'){if(svOn())svPan(dx,dy);}else if(drag.mode==='pan')panPx(dx,dy);else orbit(dx,dy);return;}
  if(CT.st&&CT.st.id===e.pointerId){careMove(e.pointerId,p[0],p[1]);S.dirty=true;return;}
  if(MK.st&&MK.st.id===e.pointerId){mkMove(e.pointerId,p[0],p[1]);S.dirty=true;return;}
  if(PA.st&&PA.st.id===e.pointerId){paMove(e.pointerId,p[0],p[1]);return;}
  if(WX.st&&WX.st.id===e.pointerId){wxMove(e.pointerId,p[0],p[1]);return;}
  if(pstroke&&pstroke.id===e.pointerId){const dx=p[0]-pstroke.x,dy=p[1]-pstroke.y;if(Math.hypot(dx,dy)>.35){PN.mvdx+=dx;PN.mvpx+=Math.abs(dx)+.5*Math.abs(dy);pstroke.x=p[0];pstroke.y=p[1];if(!PN.snap){const h=pnAim(p[0],p[1],pstroke.type);if(h)pstroke.hit=h;}}S.dirty=true;return;}
  if(CC.tap&&CC.tap.id===e.pointerId){if(Math.hypot(p[0]-CC.tap.x,p[1]-CC.tap.y)>18)CC.tap=null;return;}
  if(sestroke&&sestroke.id===e.pointerId){if(Math.hypot(p[0]-sestroke.x,p[1]-sestroke.y)>.35){sestroke.x=p[0];sestroke.y=p[1];const h=seAim(p[0],p[1],sestroke.type);if(h)sestroke.hit=h;}S.dirty=true;return;}
  if(gzstroke&&gzstroke.id===e.pointerId){gzstroke.x=p[0];gzstroke.y=p[1];const h=gzAim(p[0],p[1],gzstroke.type);if(h)gzstroke.hit=h;S.dirty=true;return;}
  if(nstroke&&nstroke.id===e.pointerId){if(Math.hypot(p[0]-nstroke.x,p[1]-nstroke.y)>.35){nstroke.x=p[0];nstroke.y=p[1];const h=nxAim(p[0],p[1],nstroke.type);if(h)nstroke.hit=h;}S.dirty=true;return;}
  if(sstroke&&sstroke.id===e.pointerId){if(Math.hypot(p[0]-sstroke.x,p[1]-sstroke.y)>.35){sstroke.x=p[0];sstroke.y=p[1];const h=sucAim(p[0],p[1],sstroke.type);if(h)sstroke.hit=h;}S.dirty=true;return;}
  if(hstroke&&hstroke.id===e.pointerId){fingerRead(hstroke,e);if(Math.hypot(p[0]-hstroke.x,p[1]-hstroke.y)>.35){const dx=p[0]-hstroke.x,dy=p[1]-hstroke.y;hstroke.x=p[0];hstroke.y=p[1];const h=hstroke.rd?rideMove(hstroke.hit,dx,dy):heraAim(p[0],p[1],hstroke.type);if(h){if(hstroke.rd)rideTrail(hstroke.hit.p,h.p,h.n);hstroke.hit=h;if(hstroke.rd)CH.hit=h;}}S.dirty=true;return;}
  if(tstroke&&tstroke.id===e.pointerId){if(Math.hypot(p[0]-tstroke.x,p[1]-tstroke.y)>.35){tstroke.x=p[0];tstroke.y=p[1];const h=aimAt(p[0],p[1],tstroke.type);if(h)tstroke.hit=h;}S.dirty=true;return;}
  if(stroke&&stroke.id===e.pointerId){fingerRead(stroke,e);
    if(stroke.pad){const dx=p[0]-stroke.fx,dy=p[1]-stroke.fy,dd=Math.hypot(dx,dy);if(dd>.35){stroke.fx=p[0];stroke.fy=p[1];padMove(dx,dy);if(dd>2)stroke.mv=1;const now=S.t;stroke.spd+=(dd/Math.max(.008,now-stroke.mt)-stroke.spd)*.5;stroke.mt=now;stroke.hit=aimTool(stroke);}S.fw=[stroke.w0,stroke.w,stroke.pr];S.dirty=true;return;}
    /* 指の広さが変わっただけ（場所は同じ）のときは、当てている所を動かさない */
    if(Math.hypot(p[0]-stroke.x,p[1]-stroke.y)>.35){stroke.x=p[0];stroke.y=p[1];const h=aimTool(stroke);if(h)stroke.hit=h;}S.fw=[stroke.w0,stroke.w,stroke.pr];S.dirty=true;}});
const up=e=>{if(SV.drag&&SV.drag.id===e.pointerId)SV.drag=null;if(showTap&&showTap.id===e.pointerId){const ok=e.type==='pointerup'&&performance.now()-showTap.t<450&&pts.size===1;showTap=null;if(ok)showClose('tap');}
  if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size)drag=null;if(stroke&&stroke.id===e.pointerId)strokeKill();if(hstroke&&hstroke.id===e.pointerId)hstroke=null;if(sstroke&&sstroke.id===e.pointerId)sstroke=null;if(nstroke&&nstroke.id===e.pointerId)nstroke=null;if(pstroke&&pstroke.id===e.pointerId)pstroke=null;if(sestroke&&sestroke.id===e.pointerId)sestroke=null;if(gzstroke&&gzstroke.id===e.pointerId)gzstroke=null;if(CC.tap&&CC.tap.id===e.pointerId){CC.tap=null;if(e.type==='pointerup')ccPeel();}fgUp(e);if(tstroke&&tstroke.id===e.pointerId){tstroke=null;tisEnd();}paUp(e.pointerId);wxUp(e.pointerId);careUp(e.pointerId);S.dirty=true;};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
/* 指をはなした知らせ（pointerup・pointercancel）が届かないことがある。記録が残ると、つぎの1本指が2本指あつかいになる（アイメイクで直した不具合。引っ越し一覧の表0）。
   新しく最初の1本が置かれたとき・指のつかまえが外れたとき・画面を離れたときに、残った記録と、押しかけを捨てる */
function resetPts(){showTap=null;SV.drag=null;strokeKill();pts.clear();pinch=null;drag=null;S.dirty=true;}
canvas.addEventListener('lostpointercapture',e=>{if(pts.has(e.pointerId))up(e);});
window.addEventListener('blur',()=>{if(pts.size)resetPts();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(pts.size)resetPts();sndStop();}});
canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=null;CT.hov=null;S.dirty=true;}});
canvas.addEventListener('wheel',e=>{e.preventDefault();const p=cpt(e);if(G.ph==='pick')pickMoved();if(FG.mode&&FG.lock&&G.ph==='play'&&!svOn())return;if(svOn()){svZoom(p[0],p[1],Math.exp(-e.deltaY*.0016));return;}if(rideOn()){CH.zoom=clamp(CH.zoom*Math.exp(-e.deltaY*.0016),.45,3);S.dirty=true;return;}zoomAt(p[0],p[1],Math.exp(-e.deltaY*.0016));},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
for(const ev of ['gesturestart','gesturechange'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});

/* ===== 画面の部品 ===== */
/* 2026-12-03 作者の判断：遊んでいるあいだの文字（「途中で折れた」・案内・数えた数）は、一切出さない。数は、こまかく を開いたときの小さい字にだけ出す */
function coach(){}
function ui(){stats();cntUI();}
/* 見た目の強さ：all（まとめて）を動かすと、色の濃さ・大きさ・皮脂の量がいっしょに動く。こまかく、で1つずつ */
function applyLook(){if(PU)PU.uNR.value=nrVal();if(plugs&&plugs.setDeep)plugs.setDeep(Math.pow(2,(lk5(S.look.dp)-.5)*2));const L=S.look;if(plugs){plugs.setLook(lerp(.6,1.3,L.size),lerp(.8,1.15,L.size),L.col,L.oil);plugs.setTint(L.tint,L.opa);}if(skin){skin.U.uRough.value=lerp(1.04,.8,L.oil);skin.U.uPoreK.value=lerp(1.05,1.4,L.oil);}
  for(const k of ['all','col','size','oil','tint','opa','dens']){const i=$('#lk_'+k);if(i){i.value=Math.round(L[k]*100);const o=$('#lv_'+k);if(o)o.textContent=Math.round(L[k]*100);}}amtUI();lkPickUI();S.dirty=true;}
/* えらぶ画面の「大きさ」「長さ」（2026-12-14）：設定の lk_size・lk_len と同じ値（どちらで変えても、もう一方に出る）。大きさは 0〜200（100＝今までの標準、上は特大）、長さは 0〜130（50＝標準） */
const LK_MAX={size:200,len:130};
function lkPickUI(){try{for(const i of document.querySelectorAll('.lkS')){const k=i.dataset.k;if(i===PQ.ldrag)continue;const v=Math.round((k==='len'?lk5(S.look.len):S.look.size)*100);i.value=v;const o=document.querySelector('.lkV[data-k="'+k+'"]');if(o)o.textContent=v;}}catch(e){}}   /* PQ はあとで作る（はじめの applyLook ではまだない） */
/* 角栓の量（2026-12-10）：タイトルの4つ。中身は設定の「角栓の量（毛穴の密度）」のつまみの値そのもの（覚える所も同じ kakusen_look5 の dens）。ふつう＝標準の 50 */
const AMT={few:25,std:50,many:200,max:300};
function amtOf(){const v=S.look.dens*100;for(const k in AMT)if(Math.abs(v-AMT[k])<=(AMT[k]>100?15:8))return k;return '';}
function amtUI(){const a=amtOf();for(const b of document.querySelectorAll('#amt button')){const on=b.dataset.a===a;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}}
for(const k of ['all','col','size','oil','tint','opa']){const i=$('#lk_'+k);i.addEventListener('input',()=>{const v=i.value/100;if(k==='all'){S.look.all=S.look.col=S.look.size=S.look.oil=v;}else S.look[k]=v;applyLook();store.set('kakusen_look5',S.look);});}
for(const b of document.querySelectorAll('#views button'))b.addEventListener('click',()=>setView(b.dataset.v));
/* 段階3のつまみ（2026-12-08）：肌（赤ら鼻・テカリ）はすぐ、角栓（黒さ・長さ・硬さ・新しい種類）は毛穴の密度と同じで、遊びはじめたあとは つめなおす・次にはじめたときから */
function tnUI(){for(const k of ['nr','shine','dull','dirt','len','hrd','dp','nk','hair']){const v=Math.round(lk5(S.look[k])*100),i=$('#lk_'+k),o=$('#lv_'+k);if(i)i.value=v;if(o)o.textContent=v;}try{lkPickUI();}catch(e){}}
let shineT=0;function rebake(){if(!skin||!geo)return;try{skinTex=skin.bake(HEADW,geo,P.H.meta,skinTex,bakeOver());skin.use(skinTex);S.dirty=true;}catch(e){console.warn('テカリ',e);}}
function nrSync(){if(nrUse()&&mesh&&!mesh.material.__nr){mesh.material.__nr=1;mesh.material.needsUpdate=true;}applyLook();S.dirty=true;}
for(const k of ['nr','shine','dull','dirt','len','hrd','dp','nk','hair']){const i=$('#lk_'+k);if(!i)continue;i.addEventListener('input',()=>{$('#lv_'+k).textContent=i.value;if(k==='nr'){S.look.nr=i.value/100;nrSync();}if(k==='dp'){S.look.dp=i.value/100;applyLook();}});
  i.addEventListener('change',()=>{S.look[k]=i.value/100;store.set('kakusen_look5',S.look);track('tune_set',{game_id:'hanakakusen',k,v:+i.value,who:WHO});lkPickUI();
    if(k==='shine'||k==='dull'){clearTimeout(shineT);shineT=setTimeout(rebake,60);}else if(k==='nr')nrSync();else if(k==='dp')applyLook();
    else if(plugs){if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();}});}
onPress($('#tnReset'),()=>{const pl=['dirt','len','hrd','nk','hair'].some(k=>Math.abs(lk5(S.look[k])-.5)>.004),sh=['shine','dull'].some(k=>Math.abs(lk5(S.look[k])-.5)>.004);for(const k of ['nr','shine','dull','dirt','len','hrd','dp','nk','hair'])S.look[k]=.5;store.set('kakusen_look5',S.look);tnUI();nrSync();if(sh)rebake();
  if(pl&&plugs){if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();}track('tune_reset',{game_id:'hanakakusen',who:WHO});});
tnUI();
{const i=$('#lk_dens');i.addEventListener('input',()=>{$('#lv_dens').textContent=i.value;S.look.dens=i.value/100;amtUI();});i.addEventListener('change',()=>{S.look.dens=i.value/100;store.set('kakusen_look5',S.look);if(!plugs)return;
  /* 2026-12-03 ご意見箱「半分くらいとった所で調整をいじったら最初からになった」：遊びはじめたあと（G.worked）は作り直さず、つめなおす・次にはじめたときに作り直す */
  if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();});}
/* 道具の持ちかえ（右上の #swap）。2026-12-03 アップデートで道具が3つ（プッシャー・ピンセット・ウェットティッシュ）になったので、
   札を押すと3つの札が横に並び（#toolMenu）、えらんだものに持ちかえる（順ぐりに回すと、ほしい道具まで2回押すことがあるため）。
   手前の札＝いま持っている道具、奥の札＝その前に持っていた道具 */
const toolNow=()=>TS.mode&&TS.ph!=='away'?'wipe':TW.mode?'tw':PA.mode?'pack':WX.mode?'wax':HR.mode?'hera':SU.mode?'suc':NX.mode?NX.mode:PN.mode?'punch':SE.mode?'sut':GZ.mode?'gz':FG.mode?'finger':'push';let toolPrev='wipe';
function menuSet(on){const m=$('#toolMenu');if(!m)return;m.hidden=!on;if(on&&iconsMissing()){ICON_TRY=0;toolIcons();}$('#swap').setAttribute('aria-expanded',on?'true':'false');if(on)for(const b of m.querySelectorAll('button'))b.classList.toggle('on',b.dataset.t===toolNow());}
function toolSwap(){if(!plugs||!tis)return;if(paOn()||wxOn()){menuSet(false);return;}if(PA.ph==='show')paAway();if(WX.ph==='show')wxAway();if(TW.ph==='show'||TW.ph==='hold')twAway();if(HR.ph==='show'||HR.ph==='fly')heraAway();if(SU.ph==='show'||SU.ph==='fly')sucAway();if(SK.ph!=='idle')skAway();if(TS.ph==='show'||TS.ph==='fly'){tisAway();toolUI();}menuSet($('#toolMenu').hidden);}
function setTool(t){menuSet(false);if(ORB.on)orbSet(0);if(!plugs||!tis)return;const from=toolNow();if(t===from)return;if(TS.ph==='wipe'||paOn()||wxOn())return;if(t==='wax'&&!waxOK())t='push';
  if(PA.ph==='show'||PA.ph==='away'){if(PA.ph==='show')paAway();PA.keep=t==='pack';PA.mode=false;}else PA.mode=t==='pack';
  if(WX.ph==='show'||WX.ph==='away'){if(WX.ph==='show')wxAway();WX.keep=t==='wax';WX.mode=false;}else{if(WX.ph==='lay')wxKill();WX.mode=t==='wax';}if(t==='wax'){waxLoad();wxSubTop();}
  stroke=null;hover=null;PR.has=false;PR.g=0;PUSH.k=0;sndStop();
  /* ヘラ：持つ・はなすとき、肌の沈みをもどす。持つときは、プッシャーをしまう（ヘラのあいだは pressStep を回さないため） */
  hstroke=null;if(HR.ph==='show'||HR.ph==='fly')heraAway();if(from==='hera'||t==='hera'){HR.live=false;HR.a=HR.v=0;HR.dr.set(0,0,0);HR.has=false;HR.show=0;HR.P=0;HR.E=0;HR.gt=0;heraHide();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}
  if(from==='hera'&&t!=='hera'&&HV.mode!=='front')hvSet('front');   /* 施術者・ヘラ目線はヘラのあいだだけ（ほかの道具では正面にもどす） */
  /* 吸引器：持つ・はなすとき、肌のふくらみをもどす。持つときは、プッシャーをしまう */
  if(from==='suc'||t==='suc'){sucKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}
  /* 針・消毒の綿球：持つときは、プッシャーをしまう（持っているあいだは pressStep を回さない） */
  if(t==='oin'&&!(ccAny()&&swab))t='push';if(swab&&CC_MOD&&(t==='swb'||t==='oin'))CC_MOD.ointSwab(swab,t==='oin');
  if(NX.mode||t==='ndl'||t==='swb'||t==='oin'){nxKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}
  /* 指：持つ・はなすとき、肌の沈みをもどす。持つときは、プッシャーをしまう（持っているあいだは pressStep を回さない）。手は、はじめて持ったときに読む */
  const bk=from==='finger'&&t==='wipe'&&cySq()?{lock:FG.lock}:t==='wipe'||t==='finger'?cyBack:null;cyBack=bk;
  if(from==='finger'||t==='finger'){fgKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}
  /* 粉瘤のパンチ：持つときは、プッシャーをしまう（持っているあいだは pressStep を回さない） */
  if(t==='punch'&&!(cyOn()&&punch))t='push';if(PN.mode||t==='punch'){pnKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}PN.mode=t==='punch';
  /* 粉瘤の針と糸：持つときは、プッシャーをしまう（持っているあいだは pressStep を回さない） */
  if(t==='sut'&&!(ccAny()&&sew))t='push';if(SE.mode||t==='sut'){seKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}SE.mode=t==='sut';
  /* 粉瘤のガーゼ：同じ */
  if(t==='gz'&&!(ccAny()&&CC_MOD))t='push';if(GZ.mode||t==='gz'){gzKill();PR.a=PR.v=0;PR.live=false;PR.show=0;PR.dr.set(0,0,0);if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;tentOff();}GZ.mode=t==='gz';
  if(t==='finger'&&!FACE_OK)t='push';   /* 指は、告知まで #face1 の人だけ（FACE_PUB） */
  HR.mode=t==='hera';SU.mode=t==='suc';NX.mode=(t==='ndl'||t==='swb'||t==='oin')&&needle?t:'';FG.mode=t==='finger';if(FG.mode)fgLoad();
  if(SK.ph!=='idle')skAway();if(from==='tw'||t!=='tw')twReset();
  if(TS.ph==='show'||TS.ph==='fly'){tisAway();TS.keep=t==='wipe';}else if(TS.ph==='away')TS.keep=t==='wipe';else TS.mode=t==='wipe';
  if(t==='pack'&&!(PA.ph==='show'||PA.ph==='away'))PA.mode=true;
  TW.mode=t==='tw';document.body.classList.toggle('twheld',TW.mode);orbSet(0);toolPrev=from;toolUI(true);pkIdleSync();heraUI();if(cyBack&&t==='finger')cyBackLock();fgUI();track('tool_swap',{to:t==='tw'?'tweezer':t,from:from==='tw'?'tweezer':from});S.dirty=true;}
function toolUI(spin){const sw=$('#swap');if(!sw)return;if(document.body.classList.contains('pos'))posSync();const now=toolNow(),bk=toolPrev!==now?toolPrev:(now==='push'?'tw':'push');
  for(const t of sw.querySelectorAll('.tl')){t.classList.toggle('fr',t.dataset.t===now);t.classList.toggle('bk',t.dataset.t===bk);}if(spin)sw.classList.toggle('turn');}
$('#swap').addEventListener('click',toolSwap);
for(const b of document.querySelectorAll('#toolMenu button'))b.addEventListener('click',()=>setTool(b.dataset.t));
['pointerdown','pointermove','pointerup','touchstart','touchmove'].forEach(ev=>{$('#swap').addEventListener(ev,e=>e.stopPropagation(),{passive:true});$('#toolMenu').addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
document.addEventListener('pointerdown',()=>menuSet(false));
/* 道具の出し方（調整の中。指のときだけ出す） */
/* 音の種類（いつもの｜新しい）。ヘラの取れやすさ・振動のときの取れやすさ（2026-12-05 夜から本番でも、遊ぶ人がえらべる） */
sndKindUI();for(const b of document.querySelectorAll('#sndRow button'))b.addEventListener('click',()=>setSnd(b.dataset.snd==='new'));
/* 吸引器の強さ（段4） */
{const bs=[...document.querySelectorAll('#spRow button,#suPw button')];const sync=()=>{for(const b of bs)b.classList.toggle('on',+b.dataset.sp===SU_PW);};sync();for(const b of bs)b.addEventListener('click',()=>{SU_PW=+b.dataset.sp;store.set('kakusen_suc_pw2',SU_PW);sync();SU.stuck=0;track('suc_power',{p:SU_PW,where:b.closest('#suPw')?'box':'fine'});});}
/* ノズルの大きさ（2026-12-09）：設定の「吸引器のノズル」（#nzRow）と、右上の札の「ノズル」（#suNz、押すたびに 細い→ふつう→特大）。GA4 の suc_nozzle（n・where） */
function nzUI(){for(const b of document.querySelectorAll('#nzRow button'))b.classList.toggle('on',+b.dataset.nz===SU_NZ);const z=$('#suNz');if(z){const c=z.querySelector('.nzr');if(c)c.setAttribute('r',NZ_R[SU_NZ]);const t=z.querySelector('.lv');if(t)t.textContent=NZ_T[SU_NZ];z.classList.toggle('nz2',SU_NZ===2);}}
function nzSet(k,where){k=clamp(k|0,0,2);if(k===SU_NZ&&suc===SUCS[k]){nzUI();return;}if(SU.ph!=='idle')sucPark();
  ckLeave();if(CSK)CSK.flush();for(const it of SU.items)sucToTank(it.q);SU.items.length=0;if(SU.live){SU.live=false;tentOff();}SU.a=SU.v=0;
  if(suc)suc.g.visible=false;SU_NZ=k;suc=sucFor(k);suc.g.visible=false;SU.ok=false;SU.show=0;SU.stuck=0;store.set('kakusen_suc_nz',k);nzUI();sucUI();
  if(where)track('suc_nozzle',{n:k,where,who:WHO});S.dirty=true;}
nzUI();for(const b of document.querySelectorAll('#nzRow button'))b.addEventListener('click',()=>nzSet(+b.dataset.nz,'fine'));
{const z=$('#suNz');if(z)z.addEventListener('click',()=>nzSet((SU_NZ+1)%3,'box'));}
/* ピンセットでちぎれる（2026-12-15）：設定の「道具」の #twbRow（data-twb 1＝あり・0＝なし）。GA4 の tw_break */
/* 抜いたあとの穴（2026-12-16）：タイトルの #holeT（role=switch）と設定の #holeRow（data-hole 0＝オフ・1＝オン）。遊んでいる途中で変えても、もうあいている穴もその場で変わる（plugs.upload）。GA4 の hole_set */
function holeUI(){for(const b of document.querySelectorAll('#holeRow button'))b.classList.toggle('on',(b.dataset.hole==='1')===HOLE_ON);const t=$('#holeT');if(t)t.setAttribute('aria-checked',HOLE_ON?'true':'false');}
function holeSet(v,where){v=!!v;if(v!==HOLE_ON){HOLE_ON=v;store.set('kakusen_hole',v?1:0);setHole(v);if(plugs){plugs.upload();S.dirty=true;}track('hole_set',{on:v?1:0,where:where||'fine',who:WHO});}holeUI();}
holeUI();for(const b of document.querySelectorAll('#holeRow button'))b.addEventListener('click',()=>holeSet(b.dataset.hole==='1','fine'));
{const t=$('#holeT');if(t)t.addEventListener('click',()=>holeSet(!HOLE_ON,'title'));}
function twNbUI(){for(const b of document.querySelectorAll('#twbRow button,#twSeg button'))b.classList.toggle('on',(b.dataset.twb==='0')===TW_NB);const t=$('#twTog');if(t){t.classList.toggle('nb',TW_NB);const l=t.querySelector('.lv');if(l)l.textContent=TW_NB?'ちぎれない':'ちぎれる';}}
function twNbSet(v,where){v=!!v;if(v!==TW_NB){TW_NB=v;store.set('kakusen_tw_nb',v?1:0);track('tw_break',{v:v?'off':'on',where:where||'fine',who:WHO});}twNbUI();}
twNbUI();for(const b of document.querySelectorAll('#twbRow button'))b.addEventListener('click',()=>twNbSet(b.dataset.twb==='0','fine'));
for(const b of document.querySelectorAll('#twSeg button'))b.addEventListener('click',()=>twNbSet(b.dataset.twb==='0','box'));   /* ピンセットを持っているあいだの右上の札（12-15） */
{const gr=document.getElementById('hgRow'),vr=document.getElementById('hvgRow'),nt=document.getElementById('hgNote');if(gr){gr.hidden=false;vr.hidden=false;nt.hidden=false;
  const sync=()=>{for(const b of gr.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.hg===HR_G);for(const b of vr.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.hvg===HR_VG);};sync();
  for(const b of gr.querySelectorAll('button'))b.addEventListener('click',()=>{HR_G=+b.dataset.hg;store.set('kakusen_hera_gate3',HR_G);sync();track('hera_gate',{g:HR_G});});
  for(const b of vr.querySelectorAll('button'))b.addEventListener('click',()=>{HR_VG=+b.dataset.hvg;store.set('kakusen_hera_vg',HR_VG);sync();track('hera_vg',{g:HR_VG});});}}
for(const b of document.querySelectorAll('#liteRow button')){b.classList.toggle('on',(b.dataset.lite==='1')===LITE);b.addEventListener('click',()=>{const v=b.dataset.lite==='1'?1:0;if((v===1)===LITE)return;store.set('kakusen_lite',v);track('lite_set',{on:v});setTimeout(()=>location.reload(),60);});}
/* 道具の位置の板（#posBox、2026-12-10）：下の帯の右の「道具の位置」から。設定の奥だと気づかれず「指で隠れて見えない」の声が続いたので、距離・向き・見本だけを低い板で出す（鼻が見えたまま、その場で試せる）。設定の中のつまみ #lk_off とは同じ値 */
function posSync(){for(const s of ['#lk_off','#posOff']){const i=$(s);if(i)i.value=AIMK;}const o=$('#lv_off');if(o)o.textContent=AIMK;for(const b of document.querySelectorAll('#posHand button'))b.classList.toggle('on',b.dataset.h===HAND);
  const pv=$('#posPv');if(!pv)return;const k={tw:'TW',wipe:'T',hera:'H',suc:'S',ndl:'N',swb:'D',finger:'F',punch:'P',sut:'N',oin:'D',gz:'T'}[toolNow()]||'A',q=.5,fx=60,fy=90,tx=fx+ofX(k)*q,ty=fy+ofY(k)*q,d=HSX();   /* 見本：指の太さ・指先の出かたは、スマホの画面の上のだいたい本物の大きさ（幅 約84px・押している所から先まで約34px）の半分。道具は指の下にかくれる */
  const dot=`cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="5"`;   /* 左上・右上をえらぶ人は、その手で持つので、指もその向きにかたむけて見せる */
  pv.innerHTML=`<path d="M${tx.toFixed(1)} ${ty.toFixed(1)}l${(d*27).toFixed(1)} 70" stroke="#2A2521" stroke-width="3.4" stroke-linecap="round"/><circle ${dot} fill="#B9781F"/><g transform="rotate(${HAND==='l'?-38:HAND==='r'?38:0} ${fx} ${fy})"><path d="M${fx-20} 190V${fy+3}a20 20 0 0 1 40 0V190" fill="#D9B79C" stroke="#8A6A52" stroke-width="1.2"/><path d="M${fx-11} ${fy+6}v-6a11 11 0 0 1 22 0v6q-11 5-22 0z" fill="#EBD5C4" stroke="#B08C72" stroke-width=".9"/></g><circle ${dot} stroke="#B9781F" stroke-width="1.2" stroke-dasharray="2.2 2.2"/>`;}
function posPick(){OLDOFF=false;store.set('kakusen_off',AIMK);store.set('kakusen_off2',1);if(AIM.mode!=='a')aimSet('a');posSync();S.dirty=true;}   /* 「なぞって動かす」のままだと位置が効かないので、「指の上に出す」にもどす */
for(const s of ['#lk_off','#posOff']){const i=$(s);if(!i)continue;i.addEventListener('input',()=>{AIMK=clamp(Math.round(+i.value),0,100);posPick();});i.addEventListener('change',()=>track('tool_off',{off:AIMK,at:s==='#posOff'?'pos':'set'}));}
for(const b of document.querySelectorAll('#posHand button'))b.addEventListener('click',()=>{HAND=b.dataset.h;store.set('kakusen_hand',HAND);posPick();track('tool_hand',{h:HAND});});
function posSet(on){const b=$('#posBox');if(!b||b.hidden===!on)return;if(on)fgPSet(false);b.hidden=!on;document.body.classList.toggle('pos',on);if(on){posSync();track('tool_pos_open',{off:AIMK,h:HAND});}fit();}
$('#posB').addEventListener('click',()=>posSet(true));$('#posX').addEventListener('click',()=>posSet(false));posSync();
if(DEV)document.documentElement.classList.add('dev');{const c=$('#cnt');if(c)c.addEventListener('animationend',()=>c.classList.remove('lng'));}   /* 開発用の数字（#stat）は確認用の画面だけ */
/* 鼻のほかの場所・ニキビ（設定の「肌と角栓」）：変えると、遊びはじめる前ならすぐ、遊んでいるあいだは つめなおす・次にはじめたときから（毛穴の密度と同じ） */
function faceUI(){setBlood(BLOOD_ON);if(!BLOOD_ON&&splat){splat.clear();S.dirty=true;}for(const b of document.querySelectorAll('#bloodRow button'))b.classList.toggle('on',(b.dataset.blood==='1')===BLOOD_ON);$('#faceRRow').hidden=!FACE_ON;$('#faceAtRow').hidden=!FACE_ON;$('#bloodRow').hidden=!ACNE_ON;$('#acneNRow').hidden=!ACNE_ON;$('#acneAtRow').hidden=!ACNE_ON;$('#lk_facer').value=Math.round(FACE_R*100);$('#lv_facer').textContent=Math.round(FACE_R*100)+'%';
  for(const b of document.querySelectorAll('#faceRow button'))b.classList.toggle('on',(b.dataset.face==='1')===FACE_ON);for(const b of document.querySelectorAll('#acneRow button'))b.classList.toggle('on',(b.dataset.acne==='1')===ACNE_ON);try{pickUI();}catch(e){}}
/* 粉瘤　あり｜なし（設定の「肌と角栓」。#cyst1 の人・部長のときだけ見える）。変えたら、毛穴を置きなおす（白ニキビと同じ：遊びはじめたあとは、つめなおす・次から） */
function cystUI(){const r=$('#cystRow'),n=$('#cystNote'),br=$('#cybRow');if(r)r.hidden=!CYST_OK||WHO!=='boss';if(n)n.hidden=!CYST_OK||WHO!=='boss'||!CYST_ON;for(const b of document.querySelectorAll('#cystRow button'))b.classList.toggle('on',(b.dataset.cyst==='1')===CYST_ON);
  /* 粉瘤の血（つまみ。標準はうすめ）。設定の「ニキビの血 なし」のときは出さない・出ていた血も消す。パンチの札は、粉瘤が出ているあいだだけ（html.cyst） */
  if(br)br.hidden=!CYST_OK||WHO!=='boss'||!CYST_ON||!BLOOD_ON;const i=$('#lk_cyb'),o=$('#lv_cyb');if(i)i.value=CYB;if(o)o.textContent=CYB;
  {const cr=$('#cycRow'),ci=$('#lk_cyc'),co=$('#lv_cyc');if(cr)cr.hidden=!CYST_OK||WHO!=='boss'||!CYST_ON;if(ci&&+ci.value!==CYC)ci.value=CYC;if(co)co.textContent=CYC;}
  cyEach(()=>{CY.DU.uBloodK.value=BLOOD_ON?CYB/100*1.4:0;if(!BLOOD_ON)CY.fadeBlood(1);skWell();},true);
  const on=!!(cyOn()&&punch);cyAtUI();document.documentElement.classList.toggle('cyst',on);if(!on&&PN.mode&&S.ready)setTool('push');fgHandsUI();FGG.key='';cygUI();if(!on&&cyGd)cyGd.hide();}
async function cystApply(){cystUI();if(!S.ready)return;if(cystWant())await cystLoad();else if(cyOn())cySites();cystUI();clampV();pickInit();S.dirty=true;if(!plugs)return;if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();}
{const i=$('#lk_cyc');if(i){i.addEventListener('input',e=>{CYC=clamp(Math.round(+e.target.value)||0,0,100);const o=$('#lv_cyc');if(o)o.textContent=CYC;cyEach(cyRecolor);});i.addEventListener('change',()=>store.set('kakusen_cyst_col',CYC));}}
for(const b of document.querySelectorAll('[data-fgh]'))b.addEventListener('click',e=>{e.stopPropagation();fgHandsSet(b.dataset.fgh);});
{const i=$('#lk_cyb');if(i){i.addEventListener('input',e=>{CYB=clamp(+e.target.value||0,0,100);cystUI();S.dirty=true;});i.addEventListener('change',()=>store.set('kakusen_cyst_blood',CYB));}}
for(const b of document.querySelectorAll('#bloodRow button'))b.addEventListener('click',()=>setTimeout(()=>{cystUI();S.dirty=true;},0));   /* ニキビの血の あり・なし が変わったあとに */
for(const b of document.querySelectorAll('#cystRow button,#cystP button'))b.addEventListener('click',()=>cystSet(b.dataset.cyst==='1'));
for(const b of document.querySelectorAll('.cychips button'))b.addEventListener('click',()=>{const k=b.dataset.cy;if(!CYST_ON){CY_AT=[k];store.set('kakusen_cyst_at',CY_AT);cystSet(true);return;}cyAtSet(CY_AT.includes(k)?CY_AT.filter(x=>x!==k):CY_AT.concat(k));});
{const b=$('#cyBoss');if(b)b.addEventListener('click',()=>{const o=document.querySelector('#who2 button[data-w=boss]');if(o)o.click();});}
async function faceApply(){faceUI();if(ACNE_ON){await acneLoad();if(S.ready&&!needle){await nxLoad();toolIcons();}}nxUI();if(!S.ready)return;pickInit();if(!plugs)return;if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();}
for(const b of document.querySelectorAll('#faceRow button'))b.addEventListener('click',()=>{const v=b.dataset.face==='1';if(v===FACE_ON)return;FACE_ON=v;store.set('kakusen_face2',v?1:0);track('face_set',{on:v?1:0,who:WHO});faceApply();});
for(const b of document.querySelectorAll('#acneRow button'))b.addEventListener('click',()=>{const v=b.dataset.acne==='1';if(v===ACNE_ON)return;ACNE_ON=v;store.set('kakusen_acne2',v?1:0);if(!v&&ACNE_ONLY){ACNE_ONLY=false;store.set('kakusen_acne_only',0);}track('acne_set',{on:v?1:0,who:WHO});faceApply();});
for(const b of document.querySelectorAll('#bloodRow button'))b.addEventListener('click',()=>{const v=b.dataset.blood==='1';if(v===BLOOD_ON)return;BLOOD_ON=v;store.set('kakusen_blood',v?1:0);track('blood_set',{on:v?1:0,who:WHO});faceUI();});
/* 鼻とほかの場所の割合（2026-12-11 夜、作者の希望：上限の数はふやさず、割合でやりくり）。0〜70%。指をはなしたときに作り直す */
$('#lk_facer').addEventListener('input',e=>{$('#lv_facer').textContent=e.target.value+'%';});
$('#lk_facer').addEventListener('change',e=>{const v=clamp(+e.target.value,0,70)/100;if(Math.abs(v-FACE_R)<.005)return;FACE_R=v;store.set('kakusen_face_r',Math.round(v*100));track('face_ratio',{v:Math.round(v*100),who:WHO});faceApply();});faceUI();cystUI();
for(const b of document.querySelectorAll('#cntRow button'))b.addEventListener('click',()=>{const v=b.dataset.cnt==='1';if(v===CNT_ON)return;cntSet(v);track('cnt_set',{on:v?1:0});});cntSet(CNT_ON);
for(const b of document.querySelectorAll('#aimRow button'))b.addEventListener('click',()=>{aimSet(b.dataset.aim);PAD.has=false;track('aim_mode',{mode:AIM.mode});});aimSet(AIM.mode);
if(touch)document.body.classList.add('touch');
let rsArm=0;onPress($('#redo'),()=>{if(!plugs)return;if(S.t>rsArm){rsArm=S.t+2.5;$('#redo').textContent='もう一度押す';return;}rsArm=0;$('#redo').textContent='つめなおす';paKill();wxKill();heraKill();if(G.densPend)densApply();else plugs.reset();ui();S.dirty=true;});
function doneLbl(a){const b=$('#done');if(!b)return;b.classList.toggle('arm',!!a);const t=b.querySelector('.bl');if(t)t.textContent=a?'もう一度押す':'ケアへ';}
const sndUI=()=>{{const b=$('#snd'),t=b.querySelector('.bl');if(t){t.textContent=sndOn()?'音あり':'音なし';b.setAttribute('aria-pressed',sndOn()?'true':'false');}b.classList.toggle('off',!sndOn());}const i=$('#lk_vol');if(i){i.value=VOL;$('#lv_vol').textContent=VOL;}};
$('#snd').addEventListener('click',()=>{S.sound=sndOn()?0:1;if(S.sound&&!VOL){VOL=100;store.set('kakusen_vol',VOL);}store.set('kakusen_sound',S.sound);if(S.sound){if(AU.ctx)audioRebuild('btn');else audioOn();}else sndStop();volApply();sndUI();});
/* 音の大きさ（調整の中）。動かすと、音なしのときでも音ありにもどる。0 にすると音なし */
{const i=$('#lk_vol');if(i){i.addEventListener('input',()=>{VOL=clamp(Math.round(+i.value),0,150);store.set('kakusen_vol',VOL);if(VOL>0&&!S.sound){S.sound=1;store.set('kakusen_sound',1);}if(!sndOn())sndStop();audioOn();audioWake();volApply();sndUI();});
  i.addEventListener('change',()=>{track('sound_vol',{vol:VOL});sndTick(1);});}}
sndUI();
function fit(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const pr=renderer.getPixelRatio();if(canvas.width!==Math.round(w*pr)||canvas.height!==Math.round(h*pr))renderer.setSize(w,h,false);const pp0=PANEL,pn=$('#panel'),pb=$('#pbox');PANEL=G.ph==='pick'&&pb&&!document.body.classList.contains('tset')?pb.offsetHeight:pn?(document.body.classList.contains('fold')&&G.ph==='play'?0:pn.offsetHeight):150;if(window.__adbKeep)PANEL=pp0;   /* 広告の帯（adbar.js）が出入りするときだけ：顔の寄り方を今までと同じにする */
  if(OPVIEW_OK){const hb=$('#hrBar');if(hb){hb.style.bottom=(PANEL+6)+'px';let x=0;if(document.body.classList.contains('hrheld')&&G.ph==='play'&&hb.offsetHeight)x=hb.offsetHeight+10;PANEL+=x;document.body.style.setProperty('--hrb',x+'px');}}   /* 視点の列のぶん。帯をたたむつまみ・音の札は列の上へ（--hrb） */
  S.dirty=true;}
/* 2026-12-03 ご意見箱「顔が動いたあと固定され、その後動かない。取れない部分ができる」：前は、ピンセット・ティッシュのときにカメラを押すとプッシャーに持ちかわり、
   ピンセットにもどすとカメラが切れたので、ピンセット・ティッシュでは顔を回せなかった。いまはカメラを押しても道具はそのまま。道具をえらぶとカメラは切れる */
$('#shX').addEventListener('click',e=>{e.stopPropagation();showClose('button');});
/* ヘラの札（右上）：ふつう｜振動、見る */
/* ヘラの視点の列（#hrBar、#opview のときだけ出る）と、ヘラ目線の向きのくらべ（設定の #rfRow、#opview のときだけ） */
if(OPVIEW_OK){for(const b of document.querySelectorAll('#hrView button'))b.addEventListener('click',e=>{e.stopPropagation();hvSet(b.dataset.hv);});
  const x=$('#hrBar');if(x)['pointerdown','pointermove','pointerup','touchstart','touchmove'].forEach(ev=>x.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  const r=$('#rfRow');if(r){r.hidden=false;const sync=()=>{for(const b of r.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.rf===CH.fol);};sync();
    for(const b of r.querySelectorAll('button'))b.addEventListener('click',()=>{CH.fol=+b.dataset.rf;store.set('kakusen_ride_fol',CH.fol);sync();track('ride_fol',{on:CH.fol});});}
  opUI();}
for(const b of document.querySelectorAll('#hrMode button'))b.addEventListener('click',e=>{e.stopPropagation();heraVib(b.dataset.v==='1');});
{for(const [id,f] of [['#hrWipe',heraWipe],['#shWipe',heraWipe]]){const b=$(id);if(b)['pointerdown','pointerup'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));if(b)b.addEventListener('click',e=>{e.stopPropagation();f();});}}
tboxSet(TBOX);for(const id of ['#suTog','#hrTog','#twTog']){const b=$(id);if(b)b.addEventListener('click',e=>{e.stopPropagation();tboxSet(!TBOX,id==='#suTog'?'suc':id==='#twTog'?'tw':'hera');});}
{const b=$('#suSee');if(b)b.addEventListener('click',e=>{e.stopPropagation();sucSee();});}
{for(const id of ['#suOut','#shOut']){const b=$(id);if(b){['pointerdown','pointerup'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));b.addEventListener('click',e=>{e.stopPropagation();sucOut();});}}const x=$('#suBox');if(x)['pointerdown','pointermove','pointerup','touchstart'].forEach(ev=>x.addEventListener(ev,e=>e.stopPropagation()));}
fgBoxSet(FGB);{const b=$('#fgTog');if(b)b.addEventListener('click',e=>{e.stopPropagation();fgBoxSet(!FGB,'finger');});}
{const b=$('#fgLock');if(b)b.addEventListener('click',e=>{e.stopPropagation();fgLockSet(!FG.lock,'btn');});const x=$('#fgBox');if(x)['pointerdown','pointermove','pointerup','touchstart','touchmove'].forEach(ev=>x.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  const st=$('#fgSet');if(st)st.addEventListener('click',e=>{e.stopPropagation();fgPSet($('#fgPanel').hidden);});{const x2=$('#fgPX');if(x2)x2.addEventListener('click',()=>fgPSet(false));}
  for(const [id,k] of [['#lk_fgk','k'],['#lk_fgr','r'],['#fgK','k'],['#fgR','r']]){const i=$(id);if(!i)continue;i.addEventListener('input',()=>fgTSet(k,i.value));i.addEventListener('change',()=>fgTSet(k,i.value,id[1]==='f'?'panel':'set'));}fgTSync();}
{const b=$('#hrSee');if(b)b.addEventListener('click',e=>{e.stopPropagation();heraSee();});const x=$('#hrBox');if(x)['pointerdown','pointermove','pointerup','touchstart','touchmove'].forEach(ev=>x.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));}
$('#camBtn').addEventListener('click',()=>{$('#orb').click();track('cam_btn',{on:ORB.on?1:0});});
$('#orb').addEventListener('click',()=>{orbSet(!ORB.on);if(ORB.on&&FG.lock)fgLockSet(false,'cam');if(ORB.on&&TW.mode)twReset();if(ORB.on){hstroke=null;sstroke=null;nstroke=null;pstroke=null;sestroke=null;gzstroke=null;fstroke=null;if(SK.ph!=='idle')skAway();if(SU.ph==='show'||SU.ph==='fly')sucAway();if(HR.ph==='show'||HR.ph==='fly')heraAway();}if(ORB.on&&PA.ph==='show')paAway();if(ORB.on&&(TS.ph==='show'||TS.ph==='fly')){tisAway();toolUI();}});
addEventListener('resize',fit);/* 設定（2026-12-08、作者の OK：帯は 設定・ケアへ・音 の3つ、設定は 道具／見た目／肌と角栓／音／表示 のまとまり。中身のつまみ・覚え方は前の「調整」のまま） */
const SETG=['tool','look','skin','snd','view'];let setG=store.get('kakusen_set_g','tool');if(!SETG.includes(setG))setG='tool';
function setTab(g,ui){if(!SETG.includes(g))return;setG=g;const b=$('#fineBox');b.dataset.g=g;for(const x of document.querySelectorAll('#setTabs button')){const on=x.dataset.g===g;x.classList.toggle('on',on);x.setAttribute('aria-selected',on?'true':'false');}const bd=$('#setBody');if(bd)bd.scrollTop=0;if(ui){store.set('kakusen_set_g',g);track('set_tab',{game_id:'hanakakusen',g,who:WHO});}}
function fineSet(open,how){const b=$('#fineBox');if(b.hidden===!open)return;b.hidden=!open;$('#fine').classList.toggle('on',open);document.body.classList.toggle('fine',open);if(!open)document.body.classList.remove('tset');if(open){setTab(setG);track('set_open',{game_id:'hanakakusen',g:setG,how:how||'band',who:WHO});}fit();}
setTab(setG);for(const x of document.querySelectorAll('#setTabs button'))x.addEventListener('click',()=>setTab(x.dataset.g,1));
$('#fine').addEventListener('click',()=>fineSet($('#fineBox').hidden,'band'));$('#setX').addEventListener('click',()=>fineSet(false));


/* ===== ゲームの流れ（技術試作6、2026-12-03 作者の「ゲームの形にする」から）=====
   タイトル → 蒸しタオル（あたためると角栓がやわらかくなり、押し出しやすい） → 押す・ふきとる（いままでどおり） → 仕上げる（2回押し） → 結果画像
   遊んでいるあいだ、顔の上に文字は出さない（下の板のボタンだけ） */
/* ことば（i18n.js。読めなければ日本語） */
const HK=window.HK||null,HKL=HK?HK.lang:'ja',TT=s=>HK?HK.t(s):s,TL=HKL==='th';
const NAME='KOMEDOIN',TAG='#KOMEDOIN',SITE=location.origin+location.pathname,QUOTE_POST='';   /* 極みのパック（クリスマス）の告知ポスト（2026-12-24 夜）。前は粉瘤の吸引器 2135678675064607140。粉瘤の吸引器の告知ポスト（2026-12-23 夜）。前は粉瘤の告知（2134586177441440014、12-20 夜）、その前はサンタの告知（2133897915194286334）。結果のポストはこの引用になる。前は公開の告知（2026-12-03 20時）…/status/2128448325892612219 */
const G={ph:'',t0:0,sec:0,before:null,after:null,tisShot:null,tisN:-1,doneArm:0,steamK:0};
/* GA4（本番のドメインでだけ送る。送る先は index.html の window.track）。game_id は URL と同じ hanakakusen */
const track=(n,p)=>{try{window.track&&window.track(n,Object.assign({game_id:'hanakakusen',lang:HKL},p||{}));}catch(e){}};
let tries=store.get('kakusen_tries',0)|0;
const lookP=()=>({look:Math.round(S.look.all*100),dens:Math.round(S.look.dens*100),amount:amtOf()||'custom',who:WHO,acne_at:FACE_OK&&ACNE_ON?(ACNE_AT.join('.')||'auto'):'off',acne_n:FACE_OK&&ACNE_ON?ACNE_NSEL:-1,face_at:FACE_OK&&FACE_ON?(FACE_AT.join('.')||'auto'):'off',size:Math.round(S.look.size*100),len:Math.round(lk5(S.look.len)*100),acne_only:onlyOn()?1:0});
function setPh(ph){if(ph==='care')pkCareSet(1);else if(ph!=='end')pkCareSet(0);if(ph!=='play'){posSet(false);fgPSet(false);}if(ph!=='title')document.body.classList.remove('tset');else G.worked=0;G.ph=ph;document.body.dataset.ph=ph;S.dirty=true;pkIdleSync();if(ph==='end'){try{window.OCAd&&OCAd.show(document.getElementById('result'));}catch(e){}}if(ANS){if(ph!=='end')ansKill();else try{ansUI();}catch(e){}}}
/* 下の帯をたたむ（右上の小さなつまみ）。たたむと顔が画面のまんなかに来る。蒸しタオルのあいだは、たたまない */
function foldSet(on,quiet){on=!!on;const B=document.body;if(B.classList.contains('fold')===on)return;B.classList.toggle('fold',on);const b=$('#fold');b.setAttribute('aria-expanded',on?'false':'true');b.setAttribute('aria-label',on?'帯を開く':'帯をたたむ');if(on){foldSet.pp=PANEL;fit();}else if(OPVIEW_OK)fit();else{PANEL=foldSet.pp==null?PANEL:foldSet.pp;S.dirty=true;}if(!quiet)track('panel_fold',{on:on?1:0});}
$('#fold').addEventListener('click',()=>foldSet(!document.body.classList.contains('fold')));
/* 鼻のまんなかと向き（毛穴の平均） */
function noseC(){const c=new THREE.Vector3(),n=new THREE.Vector3();let m=0;for(const p of plugs.pores){if(p.face||p.acne)continue;m++;c.x+=p.x;c.y+=p.y;c.z+=p.z;n.x+=p.nx;n.y+=p.ny;n.z+=p.nz;}c.divideScalar(m||1);n.normalize();return {c,n};}   /* 鼻の毛穴だけ（眉間・あご・ニキビは入れない） */
/* 眉間・あごの毛穴や白ニキビを1つでも取ったか（結果の写真を顔の写し方にする） */
const faceTaken=()=>!!plugs&&plugs.pores.some(p=>(p.face||p.acne)&&(p.open>0||!p.plug));
/* --- 蒸しタオル --- */
const ST_MIN=2.5,ST_FULL=5;   /* 秒：とれるようになるまで／いちばんやわらかくなるまで */
const ST={on:false,t:0,ph:'',k:0,c:new THREE.Vector3(),n:new THREE.Vector3(),q:new THREE.Quaternion(),pts:null,P:[],emit:0};
function steamInit(){const N=70,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3),col=new Float32Array(N*4);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,4));
  const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const m=new THREE.PointsMaterial({size:.016,map:new THREE.CanvasTexture(cv),vertexColors:true,transparent:true,depthWrite:false,sizeAttenuation:true});
  ST.pts=new THREE.Points(g,m);ST.pts.frustumCulled=false;ST.pts.renderOrder=6;ST.pts.visible=false;scene.add(ST.pts);for(let i=0;i<N;i++)ST.P.push({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,L:1});}
function densApply(){G.densPend=0;$('#densNote').hidden=true;makePlugs();}
/* サンタの蒸しタオル（2026-12-18、作者の判断：ほかの人と同じ大きさで、ひげにかぶってよい）：肌・ひげ・帽子のふちの、いちばん手前の高さを 4mm のます目にとって、その上にかける */
function sntTop(c){const N=56,S=.004,h=N*S/2;let z=new Float32Array(N*N).fill(-1);const put=(x,y,v)=>{const i=Math.floor((x-c.x+h)/S),j=Math.floor((y-c.y+h)/S);if(i>=0&&j>=0&&i<N&&j<N&&v-c.z>z[j*N+i])z[j*N+i]=v-c.z;};
  const B=P.base;for(let k=0;k<B.length;k+=3)put(B[k],B[k+1],B[k+2]);SNT.g.updateMatrixWorld(true);SNT.g.traverse(o=>{if(!o.isMesh||!/beard|Fur/.test(o.name))return;const a=o.geometry.attributes.position;for(let k=0;k<a.count;k++){_tv.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);put(_tv.x,_tv.y,_tv.z);}});
  for(let it=0;it<3;it++){const q=z.slice();for(let j=0;j<N;j++)for(let i=0;i<N;i++){let m=-1,t=0,n=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=N||y>=N)continue;const v=q[y*N+x];if(v<=-1)continue;m=Math.max(m,v);t+=v;n++;}if(n)z[j*N+i]=it?t/n:m;}}
  return (X,Y)=>{const u=clamp((X+h)/S-.5,0,N-1.001),v=clamp((Y+h)/S-.5,0,N-1.001),i=u|0,j=v|0,f=u-i,g=v-j,q=z[j*N+i]*(1-f)*(1-g)+z[j*N+i+1]*f*(1-g)+z[(j+1)*N+i]*(1-f)*g+z[(j+1)*N+i+1]*f*g;return q>-.06?q+.002:null;};}
function startSteam(){G.worked=0;if(G.densPend)densApply();setView('front');camTo=null;viewReset();V.yaw=0;V.pitch=0;V.span=VIEWS.front[2];V.zoom=1;V.tgt.copy(NOSE);place();
  freeCv(G.before);G.before=shoot();freeCv(G.beforeF);G.cyF=CYS.some(x=>x.CY.st.on&&x.id==='fore');G.beforeF=wideOn()||CYS.some(x=>x.CY.st.on)?shoot(true):null;G.fxOn=0;setPh('steam');const f=noseC();ST.c.copy(f.c);ST.n.copy(f.n);
  /* 顔ぜんぶのタオル（2026-12-14、作者の希望）：鼻のほかの場所・ニキビが あり のときは、おでこ〜あごを1枚でおおう。なし のときは今までの鼻のタオル */
  const wide=(SNT||wideOn())&&FACE2_OK;if(wide&&!towelF){towelF=createTissue(THREE,{towel:1,W:.158,H:.172,RX:.085,RY:.092,fr:.1,NX:53,NY:57,smooth:7});scene.add(towelF.g);towelF.g.visible=false;}
  const tw=ST.tw=wide?towelF:towel;if(wide){ST.c.set(0,-.016,.045);ST.n.set(0,0,1);V.span=.27;V.tgt.set(0,-.016,.07);place();}   /* タオルのあいだだけ、顔ぜんぶが入る見え方（とったら、いつもの正面へ） */
  const t=new THREE.Vector3(1,0,0).addScaledVector(ST.n,-ST.n.x).normalize(),b=new THREE.Vector3().crossVectors(ST.n,t);
  if(wide){TB.hi=.085;TB.lo=-.06;tisPrep(ST.c,t,b,ST.n,.125);}else{TB.hi=.03;TB.lo=-.03;tisPrep(ST.c,t,b,ST.n,.05);}tw.drape(SNT&&wide?sntTop(ST.c):tisH).shape(0);TB.hi=.012;TB.lo=-.02;_tm.makeBasis(t,b,ST.n);ST.q.setFromRotationMatrix(_tm);tw.g.quaternion.copy(ST.q);tw.g.scale.setScalar(1);
  ST.on=true;ST.t=0;ST.ph='in';ST.k=0;ST.emit=0;ST.tw.g.visible=true;ST.pts.visible=true;for(const p of ST.P)p.life=0;$('#towelOff').classList.remove('on');$('#sfill').style.width='0';}
function towelOff(){if(!ST.on||ST.ph==='off')return;if(ST.tw===towelF)setView('front');G.steamK=Math.min(1,ST.t/ST_FULL);ST.ph='off';ST.k=0;
  /* あたためた分だけ、角栓がやわらかく（押し出しやすく）、肌が少し赤らむ */
  for(const p of plugs.pores){const q=p.plug;if(q)q.hard*=1-.45*G.steamK;p.red=Math.min(1,p.red+.18*G.steamK);}plugs.upload();}
function steamStep(dt){if(!ST.on)return false;ST.t+=dt;ST.k+=dt;const towel=ST.tw,g=towel.g;
  if(ST.ph==='in'){const e=ss(0,1,ST.k/.45);g.position.copy(ST.c).addScaledVector(ST.n,.03*(1-e));if(ST.k>=.45)ST.ph='on';}
  else if(ST.ph==='on'){g.position.copy(ST.c);const f=Math.min(1,ST.t/ST_FULL);$('#sfill').style.width=(f*100).toFixed(1)+'%';$('#towelOff').classList.toggle('on',ST.t>ST_MIN);}
  else if(ST.ph==='off'){const e=ss(0,1,ST.k/.5);g.position.copy(ST.c).addScaledVector(ST.n,.05*e).addScaledVector(_ty,.06*e*e);
    if(ST.k>=.5){g.visible=false;ST.on=false;ST.pts.visible=false;setPh('play');G.t0=S.t;mawStart();}}
  /* 湯気：タオルの上から、ゆらゆら立ちのぼって消える */
  const pa=ST.pts.geometry.attributes.position,ca=ST.pts.geometry.attributes.color;ST.emit+=dt*(ST.ph==='off'?6:22);
  for(let i=0;i<ST.P.length;i++){const p=ST.P[i];
    if(p.life<=0&&ST.emit>=1&&ST.ph!=='off'){ST.emit-=1;_tv.set((Math.random()-.5)*towel.W*.8,(Math.random()-.5)*towel.H*.7,0);const h=towel.hAt(_tv.x,_tv.y);_tv.z=h+.002;g.localToWorld(_tv);
      p.x=_tv.x;p.y=_tv.y;p.z=_tv.z;p.vx=(Math.random()-.5)*.004+ST.n.x*.006;p.vy=.012+Math.random()*.008;p.vz=ST.n.z*.006;p.L=1.6+Math.random()*1.2;p.life=p.L;}
    if(p.life>0){p.life-=dt;p.x+=p.vx*dt+Math.sin(S.t*2+i)*.0015*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
    const a=p.life>0?Math.sin(Math.PI*(1-p.life/p.L))*.3:0;pa.setXYZ(i,p.x,p.y,p.z);ca.setXYZW(i,1,1,1,a);}
  pa.needsUpdate=true;ca.needsUpdate=true;return true;}
$('#mawX').addEventListener('click',()=>mawEnd('skip'));
$('#towelOff').addEventListener('click',()=>{if(ST.on&&ST.t>ST_MIN)towelOff();});
/* --- 写真（まえ・あと）：鼻を正面から、いつも同じ写し方で。道具・ティッシュは写さない --- */
/* 使い終わった絵（canvas）を、すぐ手放す（2026-12-06、ご意見箱「長くやると固まる」から）。iPhone の Safari は canvas の中身のメモリを、ページが捨てても
   すぐには返さず、ぜんぶで決まった量をこえると描けなくなる。大きさを 0 にすると、その場で返る。差しかえる前の写真・アルバムに残したあとの切りぬき */
function freeCv(c){try{if(c&&c.getContext&&c.width){c.width=0;c.height=0;}}catch(e){}}
function shoot(fw){const w=540,h=400,pc=new THREE.PerspectiveCamera(12,w/h,.05,6),f=plugs?noseC():{c:NOSE},tg=f.c.clone(),FL=fw&&faceL();let D=(.034/2)/Math.tan(6*Math.PI/180);
  if(FL){const top=foreOn()||G.cyF?FL.tr-.011:FL.gy;tg.y=(top+FL.pg)/2-.002;tg.z-=.008;D=((top-FL.pg+.016)/2)/Math.tan(6*Math.PI/180);}   /* 2026-12-14：おでこに角栓・ニキビがあるときは、おでこからあごまで */   /* fw：眉間からあごまで（眉間・あごの分を取ったとき） */
  pc.position.set(tg.x,tg.y+.003,tg.z+D);pc.lookAt(tg);pc.updateMatrixWorld();
  const hid=[pusher&&pusher.g,AO.mesh,tis&&tis.g,towel&&towel.g,towelF&&towelF.g,ST.pts,pack&&pack.g,cotton&&cotton.g,tweez&&tweez.g,lotion&&lotion.g,lotion&&lotion.stream,mask&&mask.g,hera&&hera.g,hera&&hera.mist,suc&&suc.g].filter(Boolean).map(o=>[o,o.visible]);for(const [o] of hid)o.visible=false;
  rig.position.copy(tg);rig.quaternion.copy(pc.quaternion);rig.updateMatrixWorld(true);LDIR.value.copy(key.position).normalize().applyQuaternion(pc.quaternion);renderer.shadowMap.needsUpdate=true;
  const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2());renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.render(scene,pc);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
  renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);for(const [o,v] of hid)o.visible=v;place();renderer.shadowMap.needsUpdate=true;S.vsig='';S.dirty=true;return c;}
/* ティッシュを見せているときの絵を、いちばん多くとれた1枚だけ残す（描いた直後に画面から切りぬく） */
function tisShotGrab(){if(!tis||TS.ph!=='show'||TS.shot||TS.k<.15)return;TS.shot=1;if(tis.got.length<G.tisN)return;
  const cv=renderer.domElement,W=cv.width,H=cv.height;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;tis.g.updateMatrixWorld();
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){_tv.set(a*tis.W/2,b*tis.H/2,0);tis.g.localToWorld(_tv);_tv.project(cam);const px=(_tv.x+1)/2*W,py=(1-_tv.y)/2*H;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,S2=Math.max(x1-x0,y1-y0)*1.04,c=document.createElement('canvas');c.width=c.height=540;
  c.getContext('2d').drawImage(cv,cx-S2/2,cy-S2/2,S2,S2,0,0,540,540);freeCv(G.tisShot);G.tisShot=c;G.tisN=tis.got.length;}
/* 見返せるアルバム（2026-12-05）：見せるたびに、その絵を1枚スマホに残す（album.js。何も取れていないティッシュ・パックは残さない）。描いた直後に画面から正方形に切りぬく */
function cropOf(g,W2,H2,pad,N){const cv=renderer.domElement,W=cv.width,H=cv.height;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;g.updateMatrixWorld();
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){_tv.set(a*W2/2,b*H2/2,0);g.localToWorld(_tv);_tv.project(cam);const px=(_tv.x+1)/2*W,py=(1-_tv.y)/2*H;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
  /* 正方形が画面からはみ出す所（たてに長いパックの左右など）は黒くなるので、先に地の色でぬって、画面にある所だけ写す */
  const S2=Math.max(x1-x0,y1-y0)*pad,cx=(x0+x1)/2,cy=(y0+y1)/2,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#d9d3ca';x.fillRect(0,0,N,N);
  const sx=Math.max(0,cx-S2/2),sy=Math.max(0,cy-S2/2),ex=Math.min(W,cx+S2/2),ey=Math.min(H,cy+S2/2),k=N/S2;if(ex>sx&&ey>sy)x.drawImage(cv,sx,sy,ex-sx,ey-sy,(sx-(cx-S2/2))*k,(sy-(cy-S2/2))*k,(ex-sx)*k,(ey-sy)*k);return c;}
function albumGrab(){try{
  if(tis&&TS.ph==='show'&&!TS.alb&&TS.k>=.15){TS.alb=1;if(tis.got.length||TS.cyN>3)albumAdd(cropOf(tis.g,tis.W,tis.H,1.06,480),{k:'wipe',who:WHO});}
  if(pack&&PA.ph==='show'&&!PA.alb&&PA.k>=.35){PA.alb=1;if(PA.spikes.length)albumAdd(cropOf(pack.g,pack.W,pack.H,1.08,480),{k:'pack',who:WHO});}
  if(skPaper&&SK.ph==='show'&&!SK.alb&&SK.k>=.3){SK.alb=1;if(!G.skShot||SK.len>=(G.skL||0)){freeCv(G.skShot);G.skShot=cropOf(skPaper.g,skPaper.W,skPaper.H,1.04,540);G.skL=SK.len;}   /* 結果画像にも（いちばん長い切れはし） */albumAdd(cropOf(skPaper.g,skPaper.W,skPaper.H,1.04,480),{k:'sac',who:WHO});}}catch(e){}}
/* --- 仕上げる → 結果 --- */
/* タイトルの「角栓の量」と、設定への案内の一行。量は、押した印を先に出してから作りなおす（まだのうちに「はじめる」を押したら、startSteam が densApply で作りなおす） */
{let tm=0;const n=$('#amtN');if(n)n.textContent=TT({boss:'2000本〜',senmu:'2000本〜',santa:'1000本〜',shin:'1800本〜',senpai:'800本〜'}[WHO]||'');
  for(const b of document.querySelectorAll('#amt button'))b.addEventListener('click',()=>{const a=b.dataset.a,v=AMT[a];if(!v||G.ph!=='title'||!plugs)return;track('amount_pick',{amount:a,v,from:Math.round(S.look.dens*100),who:WHO});
    if(Math.abs(S.look.dens*100-v)<.5)return;S.look.dens=v/100;store.set('kakusen_look5',S.look);G.densPend=1;applyLook();clearTimeout(tm);tm=setTimeout(()=>{if(G.ph==='title'&&G.densPend)densApply();},50);});
  const m=$('#amtMore');if(m)m.addEventListener('click',()=>{if(G.ph!=='title')return;$('#fineBox').hidden=true;document.body.classList.add('tset');fineSet(true,'title_hint');setTab('look');track('settings_open',{from:'title_hint',who:WHO});});}
/* お客さまをえらぶ：スマホに覚えて読みこみ直す（URL の who は外す） */
document.querySelectorAll('#who button').forEach(b=>{b.classList.toggle('on',b.dataset.w===WHO);b.addEventListener('click',()=>{const w=b.dataset.w;if(w===WHO||!WHOS.includes(w))return;
  store.set('kakusen_who',w);track('who_pick',{game_id:'hanakakusen',who:w,from:WHO});
  try{const u=new URL(location.href),h=new URLSearchParams(u.hash.slice(1));u.searchParams.delete('who');h.delete('who');u.hash=h.toString();busy.classList.add('on');history.replaceState(null,'',u.toString());}catch(e){}location.reload();});});
function goStart(){audioOn();startSteam();tries++;store.set('kakusen_tries',tries);track('game_start',Object.assign({tries,gpu:GPU,lite:LITE?1:0,hole:HOLE_ON?1:0},lookP()));}
$('#go').addEventListener('click',()=>{if(FACE_OK){audioOn();pickOpen();return;}goStart();});
/* えらぶ画面（2026-12-11、作者の希望：タイトルはすっきり。「はじめる」のあと、顔を見ながら お客さま・角栓の量・白ニキビ をえらぶ。#face1 の人だけ。
   お客さまをえらぶと、今までどおり読みこみ直して、この画面にもどる（sessionStorage の kakusen_go）。角栓の量は設定の「毛穴の密度」と同じ値（kakusen_look5 の dens）。
   白ニキビは 設定の「ニキビ」「ニキビの血」と同じ値。場所（kakusen_acne_at）・数（kakusen_acne_n）は新しく。どれも変えたらその場で作り直す（遊ぶ前なので） */
const PICK_TBL={boss:[[0,180],[10,209],[25,265],[50,431],[75,582],[100,829],[150,1195],[200,1511],[250,1974],[300,2690]],shin:[[0,121],[10,143],[25,180],[50,294],[75,398],[100,567],[150,817],[200,1034],[250,1350],[300,1837]],senpai:[[0,60],[10,69],[25,87],[50,144],[75,193],[100,276],[150,397],[200,503],[250,657],[300,893]],santa:[[0,228],[10,261],[25,337],[50,545],[75,740],[100,1054],[150,1520],[200,1877],[250,2313],[300,2993]],senmu:[[0,265],[10,306],[25,390],[50,633],[75,833],[100,1150],[150,1551],[200,1832],[250,2220],[300,2697]]};   /* 密度ごとの角栓の数の目安（種3つの平均、鼻のほかの場所 45%） */
function tblN(v){const t=PICK_TBL[WHO]||PICK_TBL.boss;for(let i=1;i<t.length;i++)if(v<=t[i][0]){const a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0]);}return t[t.length-1][1];}
function plugN(){if(!plugs)return 0;let n=0;for(const p of plugs.pores)if(!p.acne)n++;return n;}
let PQ={tab:'who',v0:-1,n0:0};
/* おでこに角栓・白ニキビがあるか（結果の写真・えらぶ画面の見え方を、おでこまで入れる） */
function foreOn(){if(cystWant()&&CY_AT.includes('fore'))return true;const L=faceL();if(!FACE2_OK||!plugs||!L)return false;for(const p of plugs.pores)if((p.face||p.acne)&&p.y>L.gy+.016)return true;return false;}
let PV_F=null;
function pickMoved(){if(G.ph!=='pick'||!PICK2_OK)return;const b=$('#pReset');if(b&&b.hidden){b.hidden=false;track('pick_zoom',{who:WHO});}const h=$('#pHint');if(h&&!h.hidden){h.hidden=true;store.set('kakusen_phint',1);}}
function pickView(){const pr=$('#pReset');if(pr)pr.hidden=true;const L=faceL();if(!L)return;const fo=foreOn(),top=fo?L.tr-.009:L.gy;PV_F=fo;const tg=new THREE.Vector3(0,(top+L.pg)/2,NOSE.z),sp=(top-L.pg)*(fo?1.2:1.32)*(SNT?fo?1.62:2:1);if(SNT)tg.y+=.004;/* サンタは、帽子とひげまで入れる（だれをえらんだかが、ひと目で分かるように） */camTo={yaw:0,pitch:0,span:sp,tgt:tg,t:0,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone()}};S.view='';S.dirty=true;}
function pickTab(t){if(!['who','amt','acne','hair','cyst'].includes(t)||(t==='hair'&&!HAIR_OK)||(t==='cyst'&&!CYST_OK))t='who';PQ.tab=t;$('#pick').dataset.p=t;for(const b of document.querySelectorAll('.ptabs button')){const on=b.dataset.p===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');}try{sessionStorage.setItem('kakusen_ptab',t);}catch(e){}}
function pickOpen(t){if(!S.ready)return;if(G.densPend)densApply();setPh('pick');let tt=t;if(!tt)try{tt=sessionStorage.getItem('kakusen_ptab');}catch(e){}pickTab(tt||'who');pickUI();fit();pickView();{const h=$('#pHint');if(h)h.hidden=!PICK2_OK||!!store.get('kakusen_phint',0);}track('pick_open',{who:WHO});}
function amtTxt(v){const a=Math.round(S.look.dens*100),n=plugs&&Math.abs(v-a)<.5?plugN():PQ.v0===a&&PQ.n0?PQ.n0*tblN(v)/Math.max(1,tblN(a)):tblN(v);return HK&&HK.about?HK.about(Math.round(n)):'約'+Math.round(n)+'本';}
function acneTxt(){const r=ACNE_MOD&&ACNE_MOD.ACNE_N?ACNE_MOD.ACNE_N[WHO]||ACNE_MOD.ACNE_N.boss:null,pc=n=>HK&&HK.pcs?HK.pcs(n):n+'個';
  return ACNE_NSEL?pc(ACNE_NSEL):r?r[0]+'〜'+pc(r[1]):'';}
function acnePl(){return ACNE_ON&&plugs&&ACNE_NSEL&&ACNE_PLACED<ACNE_NSEL?(HK&&HK.placed?HK.placed(ACNE_PLACED):'置けたのは'+ACNE_PLACED+'個'):'';}
function pickUI(){const P2=$('#pick');if(!P2)return;
  for(const b of document.querySelectorAll('#who2 button'))b.classList.toggle('on',b.dataset.w===WHO);
  const a=Math.round(S.look.dens*100),sl=$('#amtS');if(sl&&!PQ.drag){sl.value=a;if(plugs){PQ.v0=a;PQ.n0=plugN();}$('#amtV').textContent=amtTxt(a);$('#amtW').hidden=a<=150;}
  for(const b of document.querySelectorAll('#faceP button'))b.classList.toggle('on',(b.dataset.face==='1')===FACE_ON);for(const b of document.querySelectorAll('#acneP button'))b.classList.toggle('on',(b.dataset.acne==='1')===ACNE_ON);for(const b of document.querySelectorAll('#bloodP button'))b.classList.toggle('on',(b.dataset.blood==='1')===BLOOD_ON);P2.classList.toggle('noacne',!ACNE_ON);
  const r=ACNE_MOD&&ACNE_MOD.ACNE_N?ACNE_MOD.ACNE_N[WHO]||ACNE_MOD.ACNE_N.boss:[6,10];
  for(const b of document.querySelectorAll('.nauto'))b.classList.toggle('on',!ACNE_NSEL);for(const i of document.querySelectorAll('.acnenS')){if(i===PQ.ndrag)continue;i.value=ACNE_NSEL||Math.round((r[0]+r[1])/2);i.classList.toggle('dim',!ACNE_NSEL);}
  for(const o of document.querySelectorAll('.acnenV'))o.textContent=o.tagName==='OUTPUT'?(ACNE_NSEL?String(ACNE_NSEL):''):acneTxt();{const e=$('#acnePl');if(e)e.textContent=acnePl();}
  for(const b of document.querySelectorAll('.fatch button')){const k=b.dataset.fat,on=k?FACE_AT.includes(k):!FACE_AT.length;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}for(const e of document.querySelectorAll('.pfat'))e.hidden=!FACE_ON;
  for(const b of document.querySelectorAll('.atchips:not(.fatch) button')){const k=b.dataset.at,on=k?ACNE_AT.includes(k):!ACNE_AT.length;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}
  {const o=onlyOn(),b=$('#onlyP');if(b){b.classList.toggle('on',o);b.setAttribute('aria-pressed',o?'true':'false');}P2.classList.toggle('aonly',o);const n=$('#onlyN');if(n)n.hidden=!o;if(o&&!PQ.drag)$('#amtV').textContent=HK&&HK.about?HK.about(0):'約0本';}lkPickUI();}
function acneAgain(){if(!S.ready||!plugs){pickUI();return;}if(G.worked){G.densPend=1;$('#densNote').hidden=false;pickUI();}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();else pickUI();}
for(const b of document.querySelectorAll('.ptabs button'))b.addEventListener('click',()=>{pickTab(b.dataset.p);track('pick_tab',{tab:b.dataset.p});});
for(const b of document.querySelectorAll('#who2 button'))b.addEventListener('click',()=>{const w=b.dataset.w;if(w===WHO||!WHOS.includes(w))return;try{sessionStorage.setItem('kakusen_go','pick');}catch(e){}const o=document.querySelector('#who button[data-w="'+w+'"]');if(o)o.click();});
{const sl=$('#amtS');sl.addEventListener('input',()=>{PQ.drag=1;const v=+sl.value;$('#amtV').textContent=amtTxt(v);$('#amtW').hidden=v<=150;});
  sl.addEventListener('change',()=>{PQ.drag=0;const v=clamp(+sl.value,0,300),from=Math.round(S.look.dens*100);if(Math.abs(v-from)<.5){pickUI();return;}if(plugs){PQ.v0=from;PQ.n0=plugN();}S.look.dens=v/100;store.set('kakusen_look5',S.look);applyLook();track('amount_slide',{v,from,who:WHO});if(G.ph==='pick'||!G.worked)densApply();else{G.densPend=1;$('#densNote').hidden=false;}});}
for(const i of document.querySelectorAll('.lkS')){const k=i.dataset.k,o=()=>document.querySelector('.lkV[data-k="'+k+'"]');
  i.addEventListener('input',()=>{PQ.ldrag=i;const v=clamp(+i.value,0,LK_MAX[k]);if(o())o().textContent=v;if(k==='size'){S.look.size=v/100;applyLook();}});   /* 大きさは見た目だけなので、動かしたその場で */
  i.addEventListener('change',()=>{PQ.ldrag=null;const v=clamp(Math.round(+i.value),0,LK_MAX[k]);track('pick_look',{k,v,who:WHO});
    if(k==='size'){S.look.size=v/100;store.set('kakusen_look5',S.look);applyLook();return;}
    if(Math.abs(v/100-lk5(S.look.len))<.005){lkPickUI();return;}S.look.len=v/100;store.set('kakusen_look5',S.look);tnUI();   /* 長さは毛穴の密度と同じ：遊ぶ前ならすぐ作り直す */
    if(plugs){if(G.worked){G.densPend=1;$('#densNote').hidden=false;}else if(TS.ph==='idle'&&PA.ph==='idle')makePlugs();}});}
$('#onlyP').addEventListener('click',()=>{const v=!onlyOn();ACNE_ONLY=v;store.set('kakusen_acne_only',v?1:0);track('acne_only',{on:v?1:0,who:WHO});if(v&&!ACNE_ON){ACNE_ON=true;store.set('kakusen_acne2',1);track('acne_set',{on:1,who:WHO});}faceApply();});
$('#pSet').addEventListener('click',()=>{if(G.ph!=='pick')return;$('#fineBox').hidden=true;document.body.classList.add('tset');fineSet(true,'pick');setTab('skin');track('settings_open',{from:'pick',who:WHO});});
for(const b of document.querySelectorAll('#acneP button'))b.addEventListener('click',()=>{const o=document.querySelector('#acneRow button[data-acne="'+b.dataset.acne+'"]');if(o)o.click();});
for(const b of document.querySelectorAll('#faceP button'))b.addEventListener('click',()=>{const o=document.querySelector('#faceRow button[data-face="'+b.dataset.face+'"]');if(o)o.click();});
for(const b of document.querySelectorAll('#bloodP button'))b.addEventListener('click',()=>{const o=document.querySelector('#bloodRow button[data-blood="'+b.dataset.blood+'"]');if(o)o.click();});
for(const b of document.querySelectorAll('.nauto'))b.addEventListener('click',()=>{if(!ACNE_NSEL)return;ACNE_NSEL=0;store.set('kakusen_acne_n',0);track('acne_n',{n:0,who:WHO});acneAgain();});
for(const i of document.querySelectorAll('.acnenS')){i.addEventListener('input',()=>{PQ.ndrag=i;const pc=n=>HK&&HK.pcs?HK.pcs(n):n+'個';for(const o of document.querySelectorAll('.acnenV'))o.textContent=o.tagName==='OUTPUT'?i.value:pc(+i.value);for(const b of document.querySelectorAll('.nauto'))b.classList.remove('on');i.classList.remove('dim');});
  i.addEventListener('change',()=>{PQ.ndrag=null;const v=clamp(Math.round(+i.value),1,100);if(v===ACNE_NSEL){pickUI();return;}ACNE_NSEL=v;store.set('kakusen_acne_n',v);track('acne_n',{n:v,who:WHO});acneAgain();});}
for(const b of document.querySelectorAll('.atchips:not(.fatch) button'))b.addEventListener('click',()=>{const k=b.dataset.at;let a;if(!k)a=[];else{a=ACNE_AT.includes(k)?ACNE_AT.filter(x=>x!==k):ACNE_AT.concat(k);a=ACNE_AT_K.filter(x=>a.includes(x));}if(a.join()===ACNE_AT.join())return;ACNE_AT=a;store.set('kakusen_acne_at',a);track('acne_at',{at:a.join('.')||'auto',who:WHO});acneAgain();});
for(const b of document.querySelectorAll('.fatch button'))b.addEventListener('click',()=>{const k=b.dataset.fat;let a;if(!k)a=[];else{a=FACE_AT.includes(k)?FACE_AT.filter(x=>x!==k):FACE_AT.concat(k);a=FACE_AT_K.filter(x=>a.includes(x));}if(a.join()===FACE_AT.join())return;FACE_AT=a;store.set('kakusen_face_at',a);track('face_at',{at:a.join('.')||'auto',who:WHO});faceApply();pickUI();});
$('#pBack').addEventListener('click',()=>{if(G.ph!=='pick')return;setPh('title');fit();setView('front');});
$('#pReset').addEventListener('click',()=>{if(G.ph==='pick')pickView();});$('#pGo').addEventListener('click',()=>{if(G.ph!=='pick')return;goStart();});
/* あそびかた（タイトルのメニュー）：前のタイトルの手順の一覧を、下から出す板に写す */
{const sh=$('#howSh'),ls=$('#howList');const show=on=>{if(on&&!ls.children.length)for(const li of document.querySelectorAll('#title .how li'))ls.append(li.cloneNode(true));sh.classList.toggle('on',on);sh.setAttribute('aria-hidden',on?'false':'true');if(on)track('how_open',{});};
  $('#howOpen').addEventListener('click',e=>{e.stopPropagation();show(true);});$('#howX').addEventListener('click',()=>show(false));sh.addEventListener('click',e=>{if(e.target===sh)show(false);});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on'))show(false);});for(const t of ['pointerdown','pointermove','pointerup','touchstart','touchmove','wheel'])sh.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  $('#newsBtn').addEventListener('click',e=>{e.stopPropagation();const o=$('#newsOpen');if(o)o.click();});}
/* ボタンを押す（2026-12-06、ご意見箱「iPhone の Safari で『仕上げる』を押しても仕上げに行けない」2人から）。
   「仕上げる」は2回押す。iPhone の Safari は、続けてすばやく2回たたくと2回目の click を出さないことがある（ダブルタップのあつかい）。指で押したときは、
   その場ではなした（pointerup、24px まで）ことで押したことにし、あとから来る click（800ms 以内）は数えない。マウス・キーボードは今までどおり click */
function onPress(el,fn){if(!el)return;let pd=null,last=0;
  el.addEventListener('pointerdown',e=>{pd=e.pointerType==='mouse'?null:{id:e.pointerId,x:e.clientX,y:e.clientY};});
  el.addEventListener('pointercancel',()=>{pd=null;});
  el.addEventListener('pointerup',e=>{const d=pd;pd=null;if(!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.x,e.clientY-d.y)>24)return;last=performance.now();fn(e);});
  el.addEventListener('click',e=>{if(performance.now()-last<800)return;fn(e);});}
onPress($('#done'),()=>{if(G.ph!=='play')return;if(!G.doneArm){G.doneArm=S.t+2.5;doneLbl(1);return;}G.doneArm=0;doneLbl(0);
  try{careStart();}catch(err){try{track('care_fail',{msg:String(err&&err.message||err).slice(0,90)});}catch(e2){}console.warn('仕上げ',err);try{finish();}catch(e3){}}});   /* 仕上げの準備でつまずいても、止まらずに結果へ（つまずいた所は GA4 の care_fail と js_error に） */   /* 2026-12-04：結果の前に、仕上げの引きしめの段 */
/* 道具をぜんぶしまう（仕上げの引きしめに入るとき・結果へ行くとき） */
function toolsOff(){svReset();if(SK.ph!=='idle')skPark();if(TS.ph!=='idle'||TS.mode){tstroke=null;tis.g.visible=false;tis.clear();TS.ph='idle';TS.mode=false;toolUI();}if(PA.ph==='show'||PA.ph==='away')paClear();else paKill();PA.mode=false;PA.keep=false;if(wax){if(WX.ph==='show'||WX.ph==='away')wxClear();else wxKill();}WX.mode=false;WX.keep=false;twReset();TW.mode=false;document.body.classList.remove('twheld');TWZ.k=0;heraKill();HR.mode=false;sucKill();SU.mode=false;nxKill();NX.mode='';if(SE.mode||SE.t>=0){seKill();SE.mode=false;}if(GZ.mode||GZ.has){gzKill();GZ.mode=false;}if(PN.mode){pnKill();PN.mode=false;}fgKill();FG.mode=false;heraUI();menuSet(false);toolUI();
  stroke=null;hover=null;PR.has=false;PR.g=0;PUSH.k=0;if(pusher)pusher.g.visible=false;if(AO.mesh)AO.mesh.visible=false;sndStop();}
/* 結果へ（引きしめのあと。確かめ用に、遊んでいる途中から直接よんでもよい） */
function finish(){const care=G.ph==='care';toolsOff();document.body.classList.remove('cdone');if(!care)G.sec=S.t-G.t0;
  G.fin=[];if(care){if(CT.user)G.fin.push('化粧水');if(MK.done||(MK.ph!=='idle'&&MK.t>3))G.fin.push('シートマスク');}   /* 結果画像の「仕上げ」：使ったものだけ */
  mkClear();if(LO.t>=0){LO.t=-1;lotion.show(0);}
  if(CT.on){CT.on=false;CT.st=null;CT.hov=null;cotton.setVis(0);tentOff();renderer.toneMappingExposure=1.06;WET.U.uSwK.value=0;}G.care=plugs.cooled();
  {const cy=cyStat();if(cy.pad)G.fin.push('ガーゼ');const fx=G.fxOn||(!!G.beforeF&&(faceTaken()||cy.cut>0));freeCv(G.after);G.after=shoot(fx);if(fx&&G.beforeF){freeCv(G.before);G.before=G.beforeF;G.beforeF=null;G.fxOn=1;}}setPh('end');drawCert();
  {const r=stat();track('game_finish',Object.assign({out:r.out,wiped:r.wiped,broke:r.broke,left:r.left,all:r.all,sec:Math.round(r.sec),steam:Math.round(G.steamK*100),tries,tw:r.tw,tw_nb:TW_NB?1:0,hole:HOLE_ON?1:0,ndl:NX.pr,swb:NX.sw,fin:FG.out,fin_press:FG.pr,fin_two:FG.used2,fin_lock:FG.locks,fin_k:FGT.k,fin_r:FGT.r,long:r.mm,pack:r.pkAll,pack_out:r.pk,sheets:r.sheets,wax:WX.cnt,cy_n:r.cy.n,cy_cut:r.cy.cut,cy_sac:r.cy.sac,cy_pad:r.cy.pad,hera:r.hr,suc:r.su,suc_show:SU.shown,suc_out:SU.outN,suc_pw:SU_PW,suc_nz:SU_NZ,hera_vib:HR.vibUsed?1:0,hera_show:HR.shown,snd:SNEW?'new':'old',hera_gate:HR_G,hera_vg:HR_VG,aim:touch?AIM.mode:'mouse',off:touch?AIMK:-1,hand:touch?HAND:'',vol:sndOn()?VOL:0,care:Math.round(G.care*100),lotion:G.fin.includes('化粧水')?1+LO.n:0,mask:MK.done||0},lookP()));}}
/* いちばん長い1本（mm）：根元まで抜けたもの（プッシャー・ピンセット・ティッシュ）。見た目の大きさのつまみの分も入れる（画面で見えている長さ） */
/* 粉瘤（2026-12-20）：cut＝穴をあけた数、sac＝袋をぜんぶ抜いた数、pad＝ガーゼまで当てた数、n＝出ていた数。粉瘤のない人はぜんぶ 0 */
function cyStat(){const o={n:0,cut:0,sac:0,pad:0};for(const x of CYS){if(!x.CY.st.on)continue;o.n++;if(x.CY.st.hole)o.cut++;if(x.SK.done)o.sac++;if(x.CC.patch>=1)o.pad++;}return o;}
function stat(){const st=plugs.st;return {cy:cyStat(),out:st.out,broke:st.broke,wiped:TS.got,left:plugs.left(),all:plugs.pores.length,sec:G.sec,tw:st.tw,pk:st.pk,pkAll:st.pk+st.pkHead,hr:st.hr||0,su:st.su||0,sheets:PA.sheets,fin:G.fin||[],mm:Math.round(st.long*1000*lerp(.8,1.15,S.look.size)*10)/10};}
async function drawCert(){
  const c=$('#cert'),x=c.getContext('2d'),r=stat(),F=(HK&&HK.font)||'"Zen Kaku Gothic New","Noto Sans KR","Noto Sans TC","Noto Sans Thai",sans-serif',INK='#2A2521';
  try{await Promise.all([document.fonts.load('700 40px "Zen Kaku Gothic New"'),document.fonts.load('900 40px "Zen Kaku Gothic New"')]);}catch(e){}
  const YELLOW='#F2EC4B',PAPER='#F4F0DF';
  x.fillStyle=PAPER;x.fillRect(0,0,1080,1080);x.fillStyle=YELLOW;x.fillRect(18,18,1044,78);x.strokeStyle=INK;x.lineWidth=5;x.strokeRect(18.5,18.5,1043,77);
  x.fillStyle=INK;x.fillRect(32,32,50,50);x.fillStyle=YELLOW;x.beginPath();x.arc(57,57,12,0,Math.PI*2);x.fill();x.fillStyle=INK;x.beginPath();x.arc(57,57,4,0,Math.PI*2);x.fill();x.fillStyle=INK;x.textBaseline='alphabetic';
  const sp=(t,X,Y,ls,al)=>{if('letterSpacing' in x)x.letterSpacing=ls+'px';x.textAlign=al||'left';x.fillText(t,X,Y);if('letterSpacing' in x)x.letterSpacing='0px';};
  const fitText=(value,X,Y,maxWidth,startSize,weight,align='left',spacing=0)=>{const text=String(value),chars=Array.from(text).length;let size=startSize;for(;size>15;size--){x.font=weight+' '+size+'px '+F;if(x.measureText(text).width+Math.max(0,chars-1)*spacing<=maxWidth)break;}x.font=weight+' '+Math.max(15,size)+'px '+F;x.fillStyle=INK;sp(text,X,Y,spacing,align);};
  x.font='700 24px '+F;const bn=HKL==='id'?'SESI PERAWATAN KOMEDO 3D':'3D PORE CARE SESSION';sp(bn,1032,76,TL?0:2,'right');const bw=x.measureText(bn).width+(TL?0:2*bn.length);{let fs=44;const nm=TT(NAME),ls=TL?0:(HKL==='ja'||HKL.slice(0,2)==='zh'?10:3);for(;fs>24;fs-=2){x.font='900 '+fs+'px '+F;if(x.measureText(nm).width+ls*nm.length<1032-bw-104-40)break;}x.fillStyle=INK;sp(nm,104,78,ls);}
  const ph=(img,X,lab)=>{x.fillStyle='#d8d2c8';x.fillRect(X,104,490,363);if(img)x.drawImage(img,X,104,490,363);x.strokeStyle=INK;x.lineWidth=5;x.strokeRect(X+2.5,106.5,485,359);x.fillStyle=INK;x.fillRect(X,468,490,48);x.fillStyle=YELLOW;x.font='800 22px '+F;sp(lab,X+16,501,TL?0:2);};
  ph(G.before,40,TT('\u307e\u3048'));ph(G.after,550,TT('\u3042\u3068'));
  let shot=G.pkShot&&(!G.tisShot||(G.pkN||0)>=Math.max(0,G.tisN))?G.pkShot:G.tisShot;
  if(G.hrShot&&(G.hrN||0)>=Math.max(shot===G.pkShot?(G.pkN||0):0,shot===G.tisShot?G.tisN:0,1))shot=G.hrShot;
  {const cur=shot===G.hrShot?(G.hrN||0):shot===G.pkShot?(G.pkN||0):shot===G.tisShot?G.tisN:0;if(G.suShot&&(G.suN||0)>=Math.max(cur,1))shot=G.suShot;}
  if(G.skShot)shot=G.skShot;
  if(shot)x.drawImage(shot,41,541,439,439);else{x.font='700 22px '+F;x.fillStyle='rgba(42,37,33,.65)';sp(TT('\u30c6\u30a3\u30c3\u30b7\u30e5\u306f\u4f7f\u308f\u306a\u304b\u3063\u305f'),260,770,TL?0:2,'center');}x.strokeStyle=INK;x.lineWidth=5;x.strokeRect(40.5,540.5,439,439);
  x.fillStyle=YELLOW;x.fillRect(510,540,540,212);x.strokeStyle=INK;x.lineWidth=5;x.strokeRect(512.5,542.5,535,207);
  const cyM=!r.out&&r.cy.sac>0,big=cyM?r.cy.sac:r.out,unit=cyM?(HK&&HK.pcs?HK.pcs('').trim():'\u500b'):HK?HK.unit():'\u672c';
  fitText(TT(cyM?'\u888b\u3054\u3068\u629c\u3044\u305f\u7c89\u7624':'\u3068\u308c\u305f\u89d2\u6808'),530,585,492,26,'800','left',TL?0:4);
  let numSize=150,unitSize=40,numWidth=0,unitWidth=0;
  for(;numSize>=68;numSize-=4,unitSize=Math.max(16,unitSize-1)){x.font='900 '+numSize+'px '+F;numWidth=x.measureText(String(big)).width;x.font='800 '+unitSize+'px '+F;unitWidth=x.measureText(String(unit)).width;if(numWidth+unitWidth+18<=492)break;}
  const totalWidth=numWidth+unitWidth+18,startX=530+Math.max(0,(500-totalWidth)/2);x.fillStyle=INK;x.font='900 '+Math.max(68,numSize)+'px '+F;sp(String(big),startX,718,0);x.font='800 '+Math.max(16,unitSize)+'px '+F;sp(String(unit),startX+numWidth+18,718,0);
  const C=n=>HK?HK.cnt(n):n+'\u672c',PC=n=>HK&&HK.pcs?HK.pcs(n):n+'\u500b',rows=[...(r.cy.cut&&!cyM?[[TT(r.cy.sac?'\u888b\u3054\u3068\u629c\u3044\u305f\u7c89\u7624':'\u3057\u307c\u3063\u305f\u7c89\u7624'),PC(r.cy.sac||r.cy.cut)]]:[]),[TT('\u3044\u3061\u3070\u3093\u9577\u30441\u672c'),r.mm?r.mm.toFixed(1)+' mm':'?'],...(r.pkAll?[[TT('\u30d1\u30c3\u30af\u306b\u3064\u3044\u305f'),C(r.pkAll)]]:[]),...(r.hr?[[TT('\u30d8\u30e9\u306b\u306e\u3063\u305f'),C(r.hr)]]:[]),...(r.su?[[TT('\u5438\u5f15\u5668\u3067\u5438\u3063\u305f'),C(r.su)]]:[]),...((r.hr||r.su)&&!r.wiped?[]:[[TT('\u30c6\u30a3\u30c3\u30b7\u30e5\u306b\u306e\u3063\u305f'),C(r.wiped)]]),[TT('\u9014\u4e2d\u3067\u6298\u308c\u305f'),C(r.broke)],[TT('\u306e\u3053\u308a'),r.left+' / '+r.all],[TT('\u304b\u304b\u3063\u305f\u6642\u9593'),HK?HK.time(Math.floor(r.sec/60),Math.floor(r.sec%60)):Math.floor(r.sec/60)+'\u5206'+String(Math.floor(r.sec%60)).padStart(2,'0')+'\u79d2'],[TT('\u84b8\u3057\u30bf\u30aa\u30eb'),TT(G.steamK>=.99?'\u3057\u3063\u304b\u308a':G.steamK>.6?'\u307b\u3069\u3088\u304f':'\u3055\u3063\u3068')],...(r.fin.length?[[TT('\u4ed5\u4e0a\u3052'),r.fin.map(TT).join(HKL==='ja'||HKL==='zh-hant'?'\u30fb':', ')]]:[])];
  const rowStart=777,rowGap=rows.length>1?Math.min(30,Math.max(19,Math.floor(200/(rows.length-1)))):28,rowSize=rows.length>9?21:rows.length>7?23:25;
  rows.forEach(([a,b],i)=>{const Y=rowStart+i*rowGap;fitText(a,532,Y,242,rowSize,'700','left',TL?0:1);fitText(b,1036,Y,242,rowSize,'700','right',TL?0:1);x.fillStyle='rgba(42,37,33,.4)';x.fillRect(532,Y+8,504,2);x.fillStyle=INK;});
  x.fillStyle=INK;x.fillRect(20,1012,1040,48);x.fillStyle=PAPER;x.font='800 20px '+F;sp('KOMEDOIN / 3D PORE CARE',42,1043,1);sp('DEVELOPED BY DIAWW.DEV',1036,1043,1,'right');x.strokeStyle=INK;x.lineWidth=10;x.strokeRect(5,5,1070,1070);
}
function shareText(){const r=stat(),cy=r.cy.sac,cyT=cy?(HK&&HK.cyst?HK.cyst(cy,!r.out):(r.out?`粉瘤も${cy}個、袋ごと抜いた`:`部長の粉瘤を${cy}個、袋ごと抜いた`)):'';const l1=cy&&!r.out?cyT:HK?HK.share(r.out,r.wiped,WHO):`${WNAME[WHO]}の鼻から、角栓を${r.out}本とった${r.wiped?`（ティッシュに${r.wiped}本）`:''}`,l2=r.mm?'\n'+(HK&&HK.longest?HK.longest(r.mm.toFixed(1)):`いちばん長い1本は${r.mm.toFixed(1)}mm`):'',l3=cy&&r.out?'\n'+cyT:'';return `${l1}${l2}${l3}\n${TAG}\n${HK?HK.by():'作：@oichi_konnyaku'}\n${QUOTE_POST?SITE+'\n'+QUOTE_POST:SITE}`;}
$('#rShare').addEventListener('click',()=>{$('#cert').toBlob(async b=>{if(!b)return;const f=new File([b],'KOMEDOIN.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:shareText()});track('share',{method:'share_sheet'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='KOMEDOIN.png';document.body.appendChild(a);a.click();track('share',{method:'download'});setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);},'image/png');});
$('#rX').addEventListener('click',()=>{track('share',{method:'x_post'});window.open('https://x.com/intent/post?text='+encodeURIComponent(shareText()),'_blank','noopener');});
$('#rAgain').addEventListener('click',()=>{wetReset();CT.on=false;mkClear();MK.n=0;MK.done=0;LO.n=0;G.fin=[];twReset();paKill();wxKill();WX.mode=false;WX.cnt=0;heraKill();HR.mode=false;sucKill();sucClear();SU.mode=false;nxKill();NX.mode='';NX.pr=0;NX.sw=0;fgKill();FG.mode=false;FG.out=0;FG.used2=0;FG.pr=0;FG.locks=0;fgUI();G.ndl=0;G.swb=0;if(stain)stain.clear();SU.got=0;SU.used=0;SU.shown=0;SU.outN=0;freeCv(G.suShot);G.suShot=null;G.suN=0;HR.shown=0;HR.vibUsed=0;freeCv(G.hrShot);G.hrShot=null;G.hrN=0;PA.mode=false;PA.sheets=0;PAD.has=false;S.seed=newSeed();G.densPend=0;$('#densNote').hidden=true;makePlugs();TS.got=0;freeCv(G.tisShot);G.tisShot=null;G.tisN=-1;freeCv(G.skShot);G.skShot=null;G.skL=0;freeCv(G.pkShot);G.pkShot=null;G.pkN=0;freeCv(G.before);freeCv(G.after);G.before=G.after=null;G.steamK=0;orbSet(0);setView('front');setPh('title');ui();});

/* ===== まわす ===== */
let last=performance.now(),acc=0,accN=0,frames=0,fpsT=0;
function sim(dt){S.t+=dt;newKinds();cyPickNow();camStep(dt);if(OPVIEW_OK){rollStep(dt);rideStep(dt);if(BL.t<1){BL.t=Math.min(1,BL.t+dt/.45);S.dirty=true;}}padStep(dt);place();if(steamStep(dt))S.dirty=true;if(TW.mode){if(twStep(dt))S.dirty=true;}else{if(twStep(dt))S.dirty=true;if(!HR.mode&&!SU.mode&&!NX.mode&&!FG.mode&&!PN.mode&&!SE.mode&&!GZ.mode&&pressStep(dt))S.dirty=true;}if((PN.mode||PN.ph!=='idle'||PN.show>.02||PN.live)&&punchStep(dt))S.dirty=true;   /* 粉瘤のパンチ：持っていなければ、1行も回らない */if((SE.mode||SE.show>.02||SE.t>=0)&&seStep(dt))S.dirty=true;   /* 粉瘤の針と糸：同じ */if((GZ.mode||GZ.has)&&gzStep(dt))S.dirty=true;   /* 粉瘤のガーゼ：同じ */if((FG.mode||FG.has||FG.live)&&fgStep(dt))S.dirty=true;if(CY&&CY.st.on&&cySteps(dt))S.dirty=true;   /* 粉瘤の中身：粉瘤がなければ、1行も回らない */   /* 指を持っていなければ、指の処理は1行も回らない */if((NX.mode||NX.has||(stain&&stain.on()))&&nxStep(dt))S.dirty=true;if((SU.mode||SU.has||SU.items.length||SU.ph!=='idle')&&sucStep(dt))S.dirty=true;if((HR.mode||HR.ph!=='idle'||HR.has||(hera&&hera.mist.visible))&&heraStep(dt))S.dirty=true;   /* ヘラを持っているあいだは、プッシャーの押す処理は回さない（肌の沈みは、ヘラが決める）。持っていなければ、ヘラの処理は1行も回らない */if(splat&&splat.busy()&&splat.step(dt))S.dirty=true;   /* 膿のしぶき：飛んでいるあいだだけ */if(tisStep(dt))S.dirty=true;if(paStep(dt))S.dirty=true;if(WX.ph!=='idle'&&wxStep(dt))S.dirty=true;if(WP.mesh&&wpStep(dt))S.dirty=true;if(careStep(dt))S.dirty=true;if(wetStep(dt))S.dirty=true;if(plugs.step(dt))S.dirty=true;if(HKIT&&HKIT.step(dt))S.dirty=true;}
function frame(now){requestAnimationFrame(frame);if(now-last>1500&&AU.ctx)AU.bad=1;   /* 画面の書きかえが 1.5秒以上とまった＝ほかのアプリへ行っていた（音の仕組みを、次に触ったとき作り直す） */
  const dt=Math.min(.05,(now-last)/1000);last=now;if(!S.ready)return;
  pkIdleSync();wxModeSync();heraUI();sucUI();showSync();svHintSync();cntUI();{const n=/^(fly|show|away)$/;SV.near=(n.test(TS.ph)||n.test(PA.ph)||n.test(HR.ph)||n.test(SU.ph)||n.test(WX.ph)||n.test(SK.ph)||SU.ph.startsWith('out'))?1:0;}
  frames++;if(now-fpsT>1000){S.fps=frames*1000/(now-fpsT);frames=0;fpsT=now;stats();}
  if(!S.manual)sim(dt);
  if(rsArm&&S.t>rsArm){rsArm=0;$('#redo').textContent='つめなおす';}if(G.doneArm&&S.t>G.doneArm){G.doneArm=0;doneLbl(0);}
  kwSync();
  if(WX.lp){WX.lp=0;if(WX.ph==='lay'&&WX.lay)wxLayShow();}
  if(ANS&&ANS.on)ansTick(now);   /* 答え合わせの輪：ゆっくり明るさが変わる */
  if(!S.dirty)return;S.dirty=false;place();
  {const sg=V.yaw.toFixed(2)+','+V.pitch.toFixed(2)+','+(V.span/V.zoom).toFixed(5)+','+V.tgt.x.toFixed(4)+','+V.tgt.y.toFixed(4)+','+V.tgt.z.toFixed(4);if(sg!==S.vsig){S.vsig=sg;renderer.shadowMap.needsUpdate=true;}}
  if(CYS.length)cyEach(()=>{CY.pre(cam);ccPose();});   /* 粉瘤：道具の押しが変わっていたら、粉瘤のまわりの肌を作り直す */
  const t0=performance.now();renderer.render(scene,cam);tisShotGrab();paShotGrab();heraShotGrab();sucShotGrab();albumGrab();paHandles();paTabMark();acc+=performance.now()-t0;accN++;if(accN>=20){S.ms=acc/accN;acc=0;accN=0;}}
/* 取り残しの答え合わせ（2026-12-16、枝 hanakakusen-answer。ご意見箱 12/14〜16 の約40人「見つけられなかった所を、最後に教えて」から）：
   - 遊んでいるあいだは何も出さない。結果画面で、のこりが1本以上あるときだけ「のこりを見る」（#rAns）
   - 押すと結果画面を隠して、終わったときの顔にもどる（カメラは今の見え方のまま。勝手に寄らない）。残っていた角栓・白ニキビ・毛に、うすく光る輪（色で3種類）
   - 見るだけ：1本指で回す・2本指で寄り引き・ずらす（えらぶ画面と同じ入口）。道具は出ない・取れない。「結果にもどる」で結果画面へ
   - 輪は THREE.Points 1つ（種類は色。何百本でも描く回数は1回）。肌から 0.9mm 浮かせ、かげの向こうの輪は肌にかくれる（深さを見る）
   - 数え方は plugs.left()（角栓＋白ニキビ）と、いまの毛のつまめる条件（hairNear と同じ：抜いていない・nb でない）。state は読むだけ */
var ANS={on:false,pts:null,mat:null,n:[0,0,0],sc:0,t0:0};
var ANS_COL=[[1,.82,.28],[1,.42,.64],[.3,.8,1]];   /* 角栓・白ニキビ・毛 */
function ansCount(){const n=[0,0,0];if(plugs)for(const p of plugs.pores){const q=p.plug;if(!q)continue;n[p.acne&&q.ac?1:0]++;}
  for(const [src,,list] of hairSrcs())for(const h of list){if(h.st===2||h.pk||h.nb||(src==='beard'&&h.kind!=='beard')||(src==='stray'&&h.kind!=='stray'))continue;n[2]++;}return n;}
function ansBuild(){const P=[],C=[],n=[0,0,0],v=new THREE.Vector3(),OFF=.0009;
  const add=(x,y,z,nx,ny,nz,k)=>{P.push(x+nx*OFF,y+ny*OFF,z+nz*OFF);C.push(...ANS_COL[k]);n[k]++;};
  if(plugs)for(const p of plugs.pores){const q=p.plug;if(!q)continue;add(p.x,p.y,p.z,p.nx||0,p.ny||0,p.nz||1,p.acne&&q.ac?1:0);}
  for(const [src,,list] of hairSrcs())for(const h of list){if(h.st===2||h.pk||h.nb||(src==='beard'&&h.kind!=='beard')||(src==='stray'&&h.kind!=='stray'))continue;
    if(h.inL)hairPt(h,clamp(h.inL/h.len+.06,0,h.cut),v);else v.copy(h.p0);   /* 鼻毛は穴の口、ほかは根元 */const nn=h.n||{x:0,y:0,z:1};add(v.x,v.y,v.z,h.inL?0:nn.x,h.inL?0:nn.y,h.inL?0:nn.z,2);}
  if(ANS.pts){scene.remove(ANS.pts);ANS.pts.geometry.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  if(!ANS.mat)ANS.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,vertexColors:true,
    uniforms:{uT:{value:0},uS:{value:1},uMin:{value:14},uMax:{value:30}},
    vertexShader:'uniform float uS,uMin,uMax;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(.0034*uS/max(.001,-mv.z),uMin,uMax);}',
    fragmentShader:'uniform float uT;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float pu=.72+.28*sin(uT*3.1);'+
      'float ring=smoothstep(.5,.66,d)*(1.-smoothstep(.8,.94,d));float edge=smoothstep(.86,.95,d)*(1.-smoothstep(.95,1.,d));float glow=(1.-smoothstep(0.,.9,d))*.22*pu;'+
      'vec3 c=mix(vC,vec3(.16,.13,.11),edge*.85);float a=max(max(ring*(.55+.45*pu),edge*.6),glow);gl_FragColor=vec4(mix(c,vec3(1.),ring*.25*pu),a);}'});
  ANS.pts=new THREE.Points(geo,ANS.mat);ANS.pts.renderOrder=20;ANS.pts.frustumCulled=false;ANS.pts.visible=false;scene.add(ANS.pts);ANS.n=n;return n;}
function ansUI(){const n=ansCount(),all=n[0]+n[1]+n[2],b=$('#rAns');if(b)b.hidden=!all;return n;}
function ansOpen(){if(G.ph!=='end'||ANS.on)return;const n=ansBuild(),all=n[0]+n[1]+n[2];if(!all){ansUI();return;}
  const r=$('#result');ANS.sc=r?r.scrollTop:0;ANS.on=true;ANS.t0=performance.now();ANS.pts.visible=true;resetPts();orbSet(0);
  $('#anP').textContent=n[0];$('#anA').textContent=n[1];$('#anH').textContent=n[2];for(const [k,i] of [['p',0],['a',1],['h',2]]){const e=$('#an_'+k);if(e)e.hidden=!n[i];}
  document.body.classList.add('ans');S.dirty=true;track('answer_open',{left:plugs?plugs.left():0,plug:n[0],acne:n[1],hair:n[2],who:WHO});}
/* 「ぜんぶ見える所へ」：押したときだけ、のこりの輪がぜんぶ入る正面の見え方へ（勝手には動かさない。押した人の操作） */
function ansFit(){if(!ANS.on||!ANS.pts)return;const P=ANS.pts.geometry.attributes.position.array;if(!P.length)return;
  const W=canvas.clientWidth||1,H=canvas.clientHeight||1,rb=s=>{const e=$(s);return e?e.getBoundingClientRect():null;},hd=rb('#ans .ahd'),ht=rb('#ans .ahint'),fb=rb('#ansFit');
  const top=(hd?hd.bottom:0)+14,bot=Math.min(ht&&ht.height?ht.top:H,fb&&fb.height?fb.top:H)-14,L=14,R=W-14;   /* 輪が入る場所：上の数の帯と、下のボタンのあいだ */
  const keep={yaw:V.yaw,pitch:V.pitch,span:V.span,zoom:V.zoom,tgt:V.tgt.clone(),roll:V.roll,flip:V.flip},v=new THREE.Vector3();let x0=1,x1=-1,y0=1,y1=-1;
  for(let i=0;i<P.length;i+=3){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);y0=Math.min(y0,P[i+1]);y1=Math.max(y1,P[i+1]);}
  V.yaw=0;V.pitch=0;V.roll=0;V.flip=0;V.zoom=1;V.span=VIEWS.front[2];V.tgt.set((x0+x1)/2,(y0+y1)/2,NOSE.z);let best=null;
  for(let it=0;it<28;it++){place();let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<P.length;i+=3){v.set(P[i],P[i+1],P[i+2]).project(cam);const x=(v.x+1)/2*W,y=(1-v.y)/2*H;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);}
    const k=2*cam.position.distanceTo(V.tgt)*Math.tan(cam.fov*Math.PI/360)/H,dx=(a+b)/2-(L+R)/2,dy=(c+d)/2-(top+bot)/2;V.tgt.x+=dx*k;V.tgt.y-=dy*k;   /* まんなかを、空いている所のまんなかへ */
    if(b-a<=R-L&&d-c<=bot-top){best={span:V.span,tgt:V.tgt.clone()};if(Math.abs(dx)<2&&Math.abs(dy)<2)break;}else V.span*=1.12;}
  if(!best)best={span:V.span,tgt:V.tgt.clone()};Object.assign(V,{yaw:keep.yaw,pitch:keep.pitch,span:keep.span,zoom:keep.zoom,roll:keep.roll,flip:keep.flip});V.tgt.copy(keep.tgt);
  camTo={yaw:0,pitch:0,span:best.span,tgt:best.tgt,t:0,roll:0,from:{yaw:V.yaw,pitch:V.pitch,span:V.span/V.zoom,tgt:V.tgt.clone(),roll:V.roll||0}};V.flip=0;S.view='';S.dirty=true;track('answer_fit',{n:P.length/3});}
function ansClose(){if(!ANS.on)return;ANS.on=false;if(ANS.pts)ANS.pts.visible=false;resetPts();document.body.classList.remove('ans');S.dirty=true;const r=$('#result');if(r)requestAnimationFrame(()=>{r.scrollTop=ANS.sc;});}
function ansKill(){ansClose();if(ANS.pts){scene.remove(ANS.pts);ANS.pts.geometry.dispose();ANS.pts=null;}}
function ansTick(now){if(!ANS.on||!ANS.mat)return;const U=ANS.mat.uniforms,pr=renderer.getPixelRatio();U.uT.value=(now-ANS.t0)/1000;U.uS.value=renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));const n=ANS.n[0]+ANS.n[1]+ANS.n[2],f=n>400?.7:n>120?.85:1;U.uMin.value=17*pr*f;U.uMax.value=28*pr*f;   /* 輪が何百本のときは少し小さく（かさならないように） */S.dirty=true;}
$('#rAns')&&$('#rAns').addEventListener('click',ansOpen);$('#ansClose')&&$('#ansClose').addEventListener('click',ansClose);$('#ansFit')&&$('#ansFit').addEventListener('click',ansFit);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&ANS.on)ansClose();});
/* のこりの本数（2026-12-07、ご意見箱の「のこりの本数を知りたい」から）：遊ぶ人向けに、左上に「のこり◯本」「抜けた◯本」だけを小さく。
   いちばん長い1本は、更新したときだけ少し出す。最初から出す・「調整」の「のこりの本数を出す」で消せる（スマホに kakusen_cnt）。
   数え方は plugs.left() のまま（作者の判断：全部取ったのに「のこり1」でも、短い角栓を探してもらえる）。開発用の数字（#stat）は確認用の画面だけ */
function cntSet(on){CNT_ON=!!on;store.set('kakusen_cnt',CNT_ON?1:0);document.body.classList.toggle('nocnt',!CNT_ON);for(const b of document.querySelectorAll('#cntRow button'))b.classList.toggle('on',(b.dataset.cnt==='1')===CNT_ON);CN.sig='';cntUI();}
function cntUI(){if(!plugs)return;const el=$('#cnt');if(!el)return;const st=plugs.st,tr=s=>HK?HK.t(s):s,u=HK?HK.unit():'本',sp=HK&&HK.lang!=='ja'&&!u?' ':'';
  if(st.long<CN.long-1e-9)CN.long=0;   /* つめなおした・もう一度（0にもどる） */
  if(st.out>0&&st.long>CN.long+1e-6){CN.long=st.long;const mm=(st.long*1000*lerp(.8,1.15,S.look.size)).toFixed(1);$('#cntL').textContent=tr('いちばん長い')+' '+mm+'mm';el.classList.remove('lng');void el.offsetWidth;el.classList.add('lng');}
  const hl=hairOn()?hairLeft():-1,sig=plugs.left()+','+st.out+','+u+','+hl;if(sig===CN.sig)return;CN.sig=sig;
  {const e=$('#cntH');if(e){e.hidden=hl<0;if(hl>=0)e.innerHTML=`<span>${tr('毛のこり')}</span> <b>${hl}</b>${sp}<i>${u}</i>`;}}   /* 毛ののこり（2026-12-16、ご意見箱「毛の残り本数も出してほしい」から）。毛が ぜんぶ なしのときは出さない */
  $('#cntN').innerHTML=`<span>${tr('のこり')}</span> <b>${plugs.left()}</b>${sp}<i>${u}</i>`;$('#cntO').innerHTML=`<span>${tr('抜けた')}</span> <b>${st.out}</b>${sp}<i>${u}</i>`;}
function stats(){if(!plugs)return;const i=renderer.info.render,st=plugs.st;$('#stat').textContent=`抜けた ${st.out}（ピンセット ${st.tw}・いちばん長い ${(st.long*1000).toFixed(1)}mm）・折れた ${st.broke}・のこり ${plugs.left()}・拭いた ${TS.got}・吸引 ${st.su||0}・パック ${st.pk}+${st.pkHead}／毛穴 ${plugs.pores.length}・角栓の三角 ${(plugs.tris()/1000).toFixed(1)}千・ぜんぶで ${(i.triangles/1000).toFixed(0)}千・描く ${i.calls}回・1コマ ${S.ms.toFixed(1)}ms・毎秒 ${S.fps.toFixed(0)}コマ${S.ring?'':'・輪なし'}${CY?`・粉瘤 ${CY.st.on?'あり':'なし'}（点 ${CY.count}・三角 ${CY.tris}）`:''}${S.fw?`・指の広さ ${S.fw[0].toFixed(0)}→${S.fw[1].toFixed(0)}・圧 ${S.fw[2].toFixed(2)}`:''}`;}

albumInit({track});   /* アルバムの入口（タイトル・結果）。読みこみのあいだも開ける */
fit();setView('front');camTo=null;viewReset();V.yaw=0;V.pitch=0;V.span=VIEWS.front[2];
boot().then(()=>{fit();requestAnimationFrame(frame);try{if(FACE_OK&&sessionStorage.getItem('kakusen_go')==='pick'){sessionStorage.removeItem('kakusen_go');pickOpen();}}catch(e){}}).catch(e=>{console.error(e);busy.classList.remove('on');$('#fail').classList.add('on');$('#failMsg').textContent=String(e&&e.message||e);try{track('boot_fail',{game_id:'hanakakusen',why:'boot',msg:String(e&&e.message||e).slice(0,90),lite:LITE?1:0,gpu:GPU});}catch(x){}});
/* 3Dの画面が消えたとき（2026-12-04、ご意見箱の「顔が出ない・白いまま」（Android）から。メイクシミュレーターの glBack を写した）
   スマホがほかのアプリに切りかわる・メモリが足りないと、WebGL がなくなる（context lost）。three.js が戻すのを待ち、戻ったら GPU で作った絵（肌・映りこみ）を作りなおす。
   なくなったら次から軽い画質にする（えらんでいない人だけ）。6秒たっても戻らなければ、読みこみ直しの案内（#ctxdead）。GA4：context_lost・context_restored・context_dead */
{let n=0,t0=0,tm=0;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();n++;t0=performance.now();const vis=document.visibilityState==='visible';if(vis&&LITE_PICK==null)store.set('kakusen_lite_auto',1);   /* 画面を見ているあいだに消えた＝重さで消えた見こみ。ほかのアプリへ切りかえて消えたぶんは数えない */
    track('context_lost',{n,ph:G.ph,sec:Math.round(S.t),vis:vis?1:0,lite:LITE?1:0,gpu:GPU});
    clearTimeout(tm);tm=setTimeout(()=>{let lost=true;try{lost=renderer.getContext().isContextLost();}catch(x){}if(lost){if(LITE_PICK==null)store.set('kakusen_lite_auto',1);track('context_dead',{n,lite:LITE?1:0,gpu:GPU});$('#ctxdead').classList.add('on');}},6000);});
  canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(tm);$('#ctxdead').classList.remove('on');const ok=glBack();track('context_restored',{n,ms:Math.round(performance.now()-t0),ok:ok?1:0});});}
function glBack(){let ok=true;
  try{if(ROOM&&ROOM.restoreEnv)scene.environment=ROOM.restoreEnv();}catch(e){ok=false;console.warn('映りこみを作りなおせませんでした',e);}
  try{if(skin&&geo){skinTex=skin.bake(HEADW,geo,P.H.meta,skinTex,bakeOver());skin.use(skinTex);}}catch(e){ok=false;console.warn('肌を焼きなおせませんでした',e);}
  renderer.shadowMap.needsUpdate=true;S.vsig='';if(plugs)plugs.upload();S.dirty=true;if(iconsMissing()){ICON_TRY=0;setTimeout(toolIcons,300);}return ok;}
for(const b of document.querySelectorAll('.reload'))b.addEventListener('click',()=>location.reload());
for(const b of document.querySelectorAll('.reloadLite'))b.addEventListener('click',()=>{store.set('kakusen_lite',1);track('lite_set',{on:1,from:b.closest('[id]')?b.closest('[id]').id:''});location.reload();});
window.HK_BOOT=1;   /* さいごまで読めた（index.html の起動の見張り） */

/* 確かめ用（本番のドメインでは出さない） */
if(LOCAL)window.__k={get PZ(){return PZ;},PZS,KW,KWG,get packK(){return packK;},packOf:k=>k==='b'?packB:k==='k'?packK:packN,kwPeelStart,kwSnt,paDefault,paEndPx,poreEnv,NOSES,get SNT(){return SNT;},get CSK(){return CSK;},CK,sucN,ckFm,shareText,cyStat,get CY(){return CY;},get CQ(){return CQ;},get CYS(){return CYS;},get CYA(){return CYA;},cyUse:id=>cySwitch(CYS.find(x=>x.id===id)),get CY_AT(){return CY_AT;},cyAtSet,cyAuto,cyNear,get ooze(){return ooze;},get paste(){return paste;},get SK(){return SK;},get sac(){return sac;},get cyGd(){return cyGd;},get CYG(){return CYG;},cygSet,cygState,cyRebuild,get skPaper(){return skPaper;},PN,CCU,get CC(){return CC;},SE,get sew(){return sew;},get stch(){return stch;},get oint(){return oint;},get gzp(){return gzp;},seGo,ccPeel,ccRip,GZ,get gzh(){return gzh;},get punch(){return punch;},get pstroke(){return pstroke;},cystLoad,cystApply,get P(){return P;},get PU(){return PU;},get mesh(){return mesh;},get V(){return V;},get renderer(){return renderer;},toolNow,Vector3:THREE.Vector3,get plugs(){return plugs;},get ANS(){return ANS;},ansOpen,ansClose,ansCount,hairSrcs,clampV,get PANEL(){return PANEL;},get PK(){return PK;},get PKG(){return PKG;},set PKG(v){PKG=v;},get HAIR(){return HAIR;},TH,hairSet,hairPt,hairNear,hairVis,hairReset,hairLoad,get HE(){return HE;},get HB(){return HB;},get HKIT(){return HKIT;},get WHO(){return WHO;},WX,WP,waxV,wxSub,wpClear,wxWSet,wxWOpen,get WX_W(){return WX_W;},get ST_W(){return ST_W;},get WX_SUB(){return WX_SUB;},get wax(){return wax;},get WX_FIT(){return WX_FIT;},set WX_FIT(v){WX_FIT=v;},wxPtPx,waxOK,waxLoad,wxShape,wxApply,wxDown,wxMove,wxUp,wxLayShow,wxEndPx,wxHit,wxAway,wxKill,hairLeft,hitAt,careApply,wscr(x,y,z){place();const v=new THREE.Vector3(x,y,z).project(cam);return [(v.x+1)/2*canvas.clientWidth,(1-v.y)/2*canvas.clientHeight];},get WX_SET(){return WX_SET;},
  /* 毛の、つまむ所（t）の画面の場所（指のときは、ピンセットの「指の上に出す」の分だけ下） */
  hairScreen(h,t=.8){place();const v=hairPt(h,t*h.cut,new THREE.Vector3()).project(cam),w=canvas.clientWidth,hh=canvas.clientHeight;return [(v.x+1)/2*w-(touch?ofX(offKey()):0),(1-v.y)/2*hh-(touch?ofY(offKey()):0)];},
  HV,CH,hitRay,zfAt,fitDef,GO,rideD,ZF,gripAim,gripLen,gripL,hvSet,rideOn,flipView,OPVIEW_OK,get ORB(){return ORB;},
  /* 施術者の視点で、刃先を画面の (x,y) に置くときの指の場所（op_check.py 用） */
  gripFinger(x,y){place();const q=hitAt(x,y);const L=Math.max(40,gripL(q?q.p:NOSE));return [x,y+L];},
  get splat(){return splat;},pusWipe,buchi:(C,o,k)=>buchiGraph(C,o,0,k,1,null),FGG,fgPSet,FG,FGT,fgTSet,fgLockSet,fgQ,fgIcon3D,fgIcon2D,fgH,get fstroke(){return fstroke;},fgLoad,fgSink,fgKill,FGS,get ACNE_AT(){return ACNE_AT;},set ACNE_AT(v){ACNE_AT=v;},get ACNE_NSEL(){return ACNE_NSEL;},set ACNE_NSEL(v){ACNE_NSEL=v;},get ACNE_PLACED(){return ACNE_PLACED;},pickOpen,pickTab,pickView,get camTo(){return camTo;},NX,get nstroke(){return nstroke;},get needle(){return needle;},get swab(){return swab;},get stain(){return stain;},sucOut,sucToTank,get paper(){return paper;},tboxSet,CN,cntUI,SU,SU_GATE,get SU_PW(){return SU_PW;},set SU_PW(v){SU_PW=v;},get SU_NZ(){return SU_NZ;},nzSet,get TW_NB(){return TW_NB;},twNbSet,get HOLE_ON(){return HOLE_ON;},holeSet,SUCS,sucClear,sucSee,get suc(){return suc;},get sstroke(){return sstroke;},sucKill,get stroke(){return stroke;},get hstroke(){return hstroke;},get tstroke(){return tstroke;},ofX,ofY,get HAND(){return HAND;},posSet,get touch(){return touch;},HR,heraWipe,SX,get SNEW(){return SNEW;},setSnd,get HR_G(){return HR_G;},set HR_G(v){HR_G=v;},get HR_VG(){return HR_VG;},set HR_VG(v){HR_VG=v;},heraSee,heraVib,heraClear,get hera(){return hera;},albumAdd,SV,svTurn,svZoom,svPan,svReset,WHO,AU,get AIMK(){return AIMK;},get VOL(){return VOL;},ofs,audioWake,sndOn,showClose,get showTap(){return showTap;},kind(k,zone){return plugs.pores.map((p,i)=>(k==='after'?p.after:k==='std'?!p.kind&&!p.big:p.kind===k)&&(!zone||p.zone===zone)?i:-1).filter(i=>i>=0);},glBack,get LITE(){return LITE;},get P(){return P;},get T(){return T;},makePlugs,S,V,PR,TS,G,ST,TW,TWZ,AIM,PAD,PA,CT,WET,careStart,get cotton(){return cotton;},MK,LO,get mask(){return mask;},get lotion(){return lotion;},mkEndPx,mkApply,lotionPour,bubPx(){place();mask.g.updateMatrixWorld();const w=canvas.clientWidth,h=canvas.clientHeight,v=new THREE.Vector3();return mask.bubbles.filter(b=>b.h>0).map(b=>{mask.sample(b.X,b.Y,v);v.applyMatrix4(mask.g.matrixWorld).project(cam);return [(v.x+1)/2*w,(1-v.y)/2*h,b.h];});},patAt(i){const p=plugs.pores[i];patBegin({p:new THREE.Vector3(p.x,p.y,p.z),n:new THREE.Vector3(p.nx,p.ny,p.nz)});},setTool,get pack(){return pack;},paDown,paMove,paUp,paKill,paApply,pkSize,aimSet,get tweez(){return tweez;},get towel(){return towel;},startSteam,towelOff,finish,THREE,get tis(){return tis;},get plugs(){return plugs;},get skin(){return skin;},get ready(){return S.ready;},get bakeMs(){return bakeMs;},renderer,scene,cam,setView,place,hitAt,
  /* 毛穴 i の上にプッシャーを当てたまま止める（P＝強さ、sim＝押し出しも進める） */
  hold(i,Pv=1,sim=true){const p=plugs.pores[i];if(p)PR.s=p.soft;PR.hold=p?{c:new THREE.Vector3(p.x,p.y,p.z),n:new THREE.Vector3(p.nx,p.ny,p.nz),P:Pv,sim}:null;PR.has=!!p;if(!p){PR.live=true;}S.dirty=true;},
  /* 毛穴の画面の上の場所（CSS の px） */
  screen(i,off){const p=plugs.pores[i];place();const v=new THREE.Vector3(p.x,p.y,p.z).project(cam),w=canvas.clientWidth,h=canvas.clientHeight;return [(v.x+1)/2*w-(touch&&off==null?ofX(SU.mode?'S':offKey()):0),(1-v.y)/2*h+(touch?(off==null?-ofY(SU.mode?'S':offKey()):off):0)];},   /* 指のときは、プッシャー・ピンセットの「指の上に出す」の分だけ下（off＝34 でティッシュ）   吸引器を持っているときは吸引器の分（2026-12-09） */
  big(){return plugs.pores.map((p,i)=>p.big?i:-1).filter(i=>i>=0);},
  look(o){Object.assign(S.look,o);applyLook();},
  /* 場所と種類で毛穴をさがす（x・y は mm） */
  find(x,y,zone){let b=-1,bd=1e9;plugs.pores.forEach((p,i)=>{if(zone&&p.zone!==zone)return;const d=Math.hypot(p.x*1000-x,p.y*1000-y);if(d<bd){bd=d;b=i;}});return b;},
  /* 時間を手で進める（撮るとき。manual＝true のあいだ、ひとりでには進まない） */
  /* ウェットティッシュ：毛穴 i0 から i1 へ、なぞる（本物の指は shot.py の mwipe・twipe） */
  manual(v){S.manual=!!v;},tick(sec){const n=Math.max(1,Math.round(sec*60));for(let i=0;i<n;i++)sim(1/60);S.dirty=true;},pts,draw(){S.dirty=true;}};
