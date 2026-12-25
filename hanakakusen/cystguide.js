/* 鼻の角栓除去：粉瘤の案内（技術試作2、2026-12-20、枝 hanakakusen-cyst-b）。粉瘤が出ているあいだ（main.js の cystLoad）だけ読む
   作者の決めたこと：粉瘤のときだけ、次にやることの短い文字を1行。次の道具の札が光る。消せる。一度最後までやった人には出さない。文は日本語だけ
   - 出すのは、遊んでいるあいだ・粉瘤が画面に入っているときだけ（main.js の cygState が、いまの様子を渡す）。見せ場・設定・道具の札をひらいているあいだは出さない
   - 指の案内（#fgGuide・#fgHint）や「片手｜両手」をえらぶ札（#fgAsk）が出ているあいだは、そちらに任せる（同じことを2つ出さない）
   - 文は関数で書く（片手・両手、指・マウス、ちぎれる あり・なし で変わるため。粉瘤摘出の GTX と同じ考え）。320px で1行に入る長さ（18字くらいまで）にする */
const TX={
  toPunch:()=>'パンチに持ちかえて、黒い点をくり抜く',
  punch:()=>'パンチで、黒い点をくり抜く',
  punching:()=>'そのまま、ぐりぐり回す',
  toFinger:s=>s.csk?'指か吸引器に持ちかえて、中身を出す':s.one||!s.touch?'指に持ちかえて、粉瘤を押す':'指に持ちかえて、はさんで押す',   /* 2026-12-22：吸引器でも吸えるようになった（csk＝吸う部品が読めている） */
  suck:()=>'吸引器を穴に当てて、そのまま待つ',
  sucking:()=>'そのまま、吸いきるまで待つ',
  suckSkin:()=>'肌に出た中身も、当てて吸う',
  lock:()=>'見やすい向きで、「固定する」を押す',
  squeeze:s=>s.one||!s.touch?'ふくらみを、押したまま待つ':'2本の指で、両側からはさんで押す',
  more:()=>'向きを変えて、なくなるまでしぼる',
  midWipe:()=>'いったん、ティッシュでふきとる',
  mid:()=>'たまった中身を、なぞってふきとる',
  toBack:()=>'指にもどって、つづきをしぼる',
  toWipe:()=>'ティッシュに持ちかえて、ふきとる',
  wipe:()=>'出た中身と血を、なぞってふきとる',
  toTw:()=>'ピンセットに持ちかえて、袋を抜く',
  pull:()=>'穴の袋をつまんで、ゆっくり引く',
  pulling:s=>s.nb?'そのまま、引き抜く':'ゆっくり引く。速いと、破れる',
  limp:()=>'出ている袋をつまんで、つづきを引く',
  again:()=>'破れた。のこりも、ゆっくり引く',
  done:()=>'袋が、ぜんぶ取れた',
  toDis:()=>'「消毒」に持ちかえて、消毒する',
  dis:()=>'穴のまわりを、トントンと消毒する',
  toSew:()=>'「針と糸」に持ちかえて、縫う',
  sew:()=>'穴を押して、1針ずつ縫う',
  toOint:()=>'「軟膏」に持ちかえて、塗る',
  oint:()=>'傷の上に、トントンと塗る',
  toGz:()=>'「ガーゼ」に持ちかえて、当てる',
  gz:()=>'傷の上を押して、ガーゼを当てる',
  gauze:()=>'ガーゼを当てた。押すと、はがれる',
  next:()=>'顔をまわして、つぎの粉瘤へ'};
const TOOL={toPunch:'punch',toFinger:'finger,suc',midWipe:'wipe',toBack:'finger',toWipe:'wipe',toTw:'tw',toDis:'swb',toSew:'sut',toOint:'oin',toGz:'gz'};
/* しぼっている途中のうながし（技術試作3）：肌の上の中身（粒の数。ぜんぶで約170）が MW_ON をこえたら「いったん、ふきとる」、ふいて MW_OFF より減ったら「指にもどる」。
   出す量と消す量に差をつけてあるので、しぼっている最中に文がちらちら入れかわらない（m.wp） */
const MW_ON=72,MW_OFF=20;
/* いまの様子 → つぎにやること */
function idOf(s,m){if(s.done){if(m.doneT>0||!s.care)return m.doneT>0?'done':'';const c=s.care;   /* 袋を抜いたあと：消毒 → 縫う → 軟膏 → ガーゼ（技術試作3） */
    if(c.patch>=1)return s.left>0&&(c.patch===2||c.land>5)?'next':c.patch===1?'gauze':'';   /* ほかにも粉瘤があるときは、少したったら、つぎへ */
    /* 道具は、いつでもどれでも使える（2026-12-20 夜）。持っている道具でできることがあれば、それを先に言う。なければ、おすすめの次 */
    if(s.tool==='swb'&&c.dis<1)return 'dis';if(s.tool==='sut'&&c.n<3)return 'sew';if(s.tool==='oin'&&c.oint<1)return 'oint';if(s.tool==='gz')return 'gz';
    return c.oint>=1?'toGz':c.dis<1&&c.n===0?'toDis':c.n<3?'toSew':c.dis<1?'toDis':'toOint';}
  if(s.care&&s.care.patch===1)return s.care.land>.5?'gauze':'';   /* 途中でガーゼを当てた：押すと、はがれる */
  if(s.cut)return '';if(!s.hole){m.wp=0;return s.tool!=='punch'?'toPunch':s.snap?'punching':'punch';}
  if(s.pull)return 'pulling';
  const started=s.out>.001||s.pieces>0;
  if(s.tool==='tw')return s.limp?'limp':s.pieces>0?'again':'pull';   /* ピンセットを持っていれば、しぼりきる前・ふく前でも、袋の抜き方を言う */
  /* 吸引器を持っているとき（2026-12-22）：ふきとりはうながさない（出た中身も吸えるため） */
  if(s.tool==='suc'&&s.csk){m.wp=0;if(!started&&s.fm>.06)return s.snapS?'sucking':'suck';if(!started&&s.skin>=14)return 'suckSkin';}
  if(!started&&s.fm>.12){if(s.skin>=MW_ON)m.wp=1;else if(s.skin<MW_OFF)m.wp=0;if(m.wp||s.wiping)return s.tool==='wipe'?'mid':'midWipe';if(s.tool==='wipe'&&s.fm<.97)return 'toBack';}else m.wp=0;
  if(!started&&s.fm>.12)return s.tool!=='finger'?'toFinger':!s.lock?'lock':s.fm>.93?'squeeze':'more';
  if(!started&&s.skin>=14)return s.tool!=='wipe'?'toWipe':'wipe';
  return s.tool!=='tw'?'toTw':s.limp?'limp':s.pieces>0?'again':'pull';}
export function createGuide({off}){
  const $=q=>document.querySelector(q),box=document.createElement('div');box.id='cyGuide';box.hidden=true;box.setAttribute('role','status');
  const p=document.createElement('p'),x=document.createElement('button');x.type='button';x.setAttribute('aria-label','案内を消す');x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';box.append(p,x);document.body.appendChild(box);
  x.addEventListener('click',e=>{e.stopPropagation();off();});for(const ev of ['pointerdown','pointermove','pointerup','touchstart','touchmove'])x.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  const m={doneT:0,was:0,wp:0},M={key:'',tg:null,bt:-1,id:''};
  /* t は、いくつかを「,」でつないでもよい（どれでもよいとき、ぜんぶ光る） */
  function glow(t){const menu=$('#toolMenu'),el=!t?[]:menu&&!menu.hidden?t.split(',').map(k=>menu.querySelector(`button[data-t="${k}"]`)).filter(Boolean):[$('#swap')],old=M.tg||[];if(el.length===old.length&&el.every((e,i)=>e===old[i]))return;for(const e of old)if(!el.includes(e))e.classList.remove('cyglow');for(const e of el)if(e)e.classList.add('cyglow');M.tg=el;}
  function hide(){if(!box.hidden)box.hidden=true;glow(null);M.key='';M.id='';}
  /* s＝いまの様子（null なら出さない）。dt＝前に呼んでからの秒 */
  function step(s,dt){if(!s){hide();return;}
    if(s.done&&!m.was){m.was=1;m.doneT=s.care?2.4:6;}if(!s.done){m.was=0;m.doneT=0;}
    const id=s.ok?idOf(s,m):'';if(s.ok&&m.doneT>0)m.doneT-=dt;M.id=id;
    const menu=$('#toolMenu'),open=menu&&!menu.hidden;glow(id==='toFinger'&&!s.csk?'finger':id?TOOL[id]:null);
    if(!id||open||s.hush){if(!box.hidden)box.hidden=true;M.key='';return;}
    const t=TX[id](s);if(t!==M.key){M.key=t;p.textContent=t;}
    let top=innerHeight;for(const q of ['#panel','#fold','#snd']){const e=$(q);if(!e)continue;const r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&r.top>innerHeight*.5)top=Math.min(top,r.top);}
    const bt=Math.max(8,Math.round(innerHeight-top+8));if(bt!==M.bt){M.bt=bt;box.style.bottom=bt+'px';}if(box.hidden)box.hidden=false;}
  return {step,hide,get id(){return M.id;},get text(){return box.hidden?'':p.textContent;},box};}
