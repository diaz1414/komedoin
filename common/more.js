/* ほかのゲームも遊ぶ（結果画面の横に流れるサムネイルの一覧。2026-12-21〜、作者の希望：サイトの中を回ってもらう）
   置き方：ページに <div class="ocm" data-more="作品の id" hidden></div> と <script src="/common/more.js?v=1" defer></script>
   - 並びは今週のプレイ回数（/popular.json の play_week）の多い順。読めなければホームの並び（新しい順）。いまの作品は出さない
   - 一覧（LIST）は python3 tools/more_list.py でホームの GAMES と site.js の訳から作り直す（新作を足したら実行する）
   - 言語：鼻の角栓除去などの HK.lang、なければ <html lang>。訳があれば訳の題名、多言語の作品には ?lang= を付ける
   - GA4：more_view（一覧が半分以上見えた最初の1回）、more_click（to・pos）。どちらも game_id・where:result
   - 全体を try で囲む。何が起きても、ゲームと結果画面には何もしない（一覧が出ないだけ） */
(function(){try{
/*LIST-START*/const LIST=[["remaster2","部長と峠5","Boss and the Pass 5","부장과 고개 5","部長與山道5",["ja","ko","en","zh","th"]],["odori2","面接中ですが、踊ります2","In a Job Interview, but I'm Dancing 2","면접 중이지만, 춤춥니다 2","面試中，但我要跳舞2",["ja","ko","en","zh","th","hans","vi"]],["remaster","部長と峠4","Boss and the Pass 4","부장과 고개 4","部長與山道4",["ja","ko","en","zh","th"]],["hanakakusen","鼻の角栓除去","Nose Blackhead Removal","코 블랙헤드 제거","鼻頭粉刺清除",["ja","ko","en","zh","th","hans","vi"]],["facemake","メイクシミュレーター","Makeup Simulator","메이크업 시뮬레이터","化妝模擬器",["ja","ko","en","zh","th","hans","vi"]],["eyemake","アイメイクシミュレーター","Eye Makeup Simulator","아이메이크업 시뮬레이터","眼妝模擬器",["ja","ko","en","zh","th","hans","vi"]],["matsuge","まつげサロンシミュレーター","Eyelash Salon Simulator","속눈썹 살롱 시뮬레이터","睫毛沙龍模擬器",["ja","ko","en","zh","th","hans","vi"]],["racing","わんにゃん三輪車グランプリ","Wan-Nyan Tricycle Grand Prix","멍냥 세발자전거 그랑프리","汪喵三輪車大賽"],["mayuge","眉毛サロンシミュレーター","Eyebrow Salon Simulator","눈썹 살롱 시뮬레이터","眉毛沙龍模擬器",["ja","ko","en","zh","th","hans","vi"]],["wanwan","わんわんおそうじロボ","Wan-Wan Robot Vacuum","멍멍 청소 로봇","汪汪掃地機器人"],["bowling","座布団おばちゃん雪上100万ボウリング","Zabuton Grannies' Million-Pin Snow Bowling","방석 할머니 설원 100만 볼링","坐墊阿嬤雪地百萬保齡球"],["kotoba","この言葉、渡れる？","Can You Cross These Words?","이 말, 건널 수 있어?","這句話，走得過去嗎？"],["moji","あからんまで","Akaranmade: あ to ん","아카란마데: あ부터 ん까지","從あ到ん（Akaranmade）"],["gum","頂上ガム","Summit Gum","정상 껌","登頂口香糖"],["yuki","本気の雪だるま作り","Serious Snowman Making","진심 눈사람 만들기","認真堆雪人"],["tenjo","天井のボール","The Ball in the Ceiling","천장의 공","天花板上的球"],["hanger","ハンガー掛け","Hanger Toss","옷걸이 걸기","掛衣架"],["seibi","校庭に絵を描く","Drawing on the Schoolyard","운동장에 그림 그리기","在操場上畫畫"],["hammer","肉まん人間ハンマー投げ","Nikuman Man Hammer Throw","고기만두 인간 해머던지기","肉包人鏈球"],["nikuman","肉まん人間","Nikuman Man","고기만두 인간","肉包人"],["kao","みんな同じ顔","Everyone's Same Face","모두 같은 얼굴","大家同一張臉"],["kumiame","組み飴シミュレーター","Kumiame Candy Simulator","쿠미아메 사탕 시뮬레이터","組合糖模擬器"],["board","部長と峠3k8","The Boss and the Pass 3k8","부장과 고갯길 3k8","部長與山道3k8"],["abc","ABCスープ配膳シミュレーター","ABC Soup Serving Simulator","ABC 수프 배식 시뮬레이터","ABC湯配餐模擬器"],["futari","部長と峠2k2","The Boss and the Pass 2k2","부장과 고갯길 2k2","部長與山道2k2"],["touge","部長と峠","The Boss and the Pass","부장과 고갯길","部長與山道"],["rental","閉店後のレンタルビデオ店で運命の1本に出会った件","After Closing at the Video Rental Shop, I Met the One","폐점 후 비디오 대여점에서 운명의 한 편을 만난 건","打烊後的錄影帶出租店，我遇見了命中注定的一部"],["sekai","全世界12万駅 靴とばし","Kick Your Shoe to 120,000 Stations Worldwide","전 세계 12만 역 신발 날리기","全世界12萬站 踢鞋子"],["kutsu","全国9000駅 靴とばし","Kick Your Shoe to 9,000 Stations in Japan","일본 전국 9000역 신발 날리기","日本全國9000站 踢鞋子"],["sekkyaku","接客中ですが、踊ります","Serving Customers, but I'm Dancing","접객 중이지만, 춤춥니다","接待客人中，但我要跳舞"],["odori","面接中ですが、踊ります","In a Job Interview, but I'm Dancing","면접 중이지만, 춤춥니다","面試中，但我要跳舞"],["owari","今日世界が終わるならどうしても推しに会いたい","If the World Ends Today, I Must See My Oshi","오늘 세상이 끝난다면 꼭 최애를 만나고 싶어","如果世界今天就要毀滅，無論如何都想見到我推"],["hagashi","剥がしまでの10秒","10 Seconds Until I'm Pulled Away","떼어지기까지 10초","被拉開前的10秒"],["yasai","やさいマシますか？","Extra Veggies?","야채 추가할까요?","要加蔬菜嗎？"],["nabe","鍋モノポリー","Hot Pot Monopoly","전골 모노폴리","火鍋大富翁"]];/*LIST-END*/
var MAX=15;
var W={ja:['ほかのゲームも遊ぶ','すべて見る','横にスワイプ','下にスクロール'],ko:['다른 게임도 해보기','전체 보기','옆으로 넘기기','아래로 스크롤'],en:['More games to play','See all','Swipe','Scroll down'],'zh-hant':['也玩玩其他遊戲','查看全部','左右滑動','往下滑'],'zh-hans':['也玩玩其他游戏','查看全部','左右滑动','往下滑'],th:['เล่นเกมอื่นด้วย','ดูทั้งหมด','ปัดดูเพิ่ม','เลื่อนลง'],vi:['Chơi thêm trò khác','Xem tất cả','Vuốt ngang','Cuộn xuống']};
/* 案内（2026-12-21、作者の希望：画面によっては広告・結果画像・見出しだけが見えて、下にスクロールできると気づかない。横にすべらせられることも伝わりにくい）
   - 横：見出しに「横にスワイプ」と矢印、右はしに薄いぼかしと › の丸（いちばん右まで来たら消える）。はじめて半分以上見えたとき、一度だけ少し右へすべって戻る（ふれていなければ）
   - 下：結果画面が出て、すぐ下のボタン（画像を保存・シェアする）が見えていないときだけ、結果画像の下のほうに「下にスクロール」。画面にふれる・スクロール・8秒で消える。押すと少し下へ。広告には重ねない（重なるなら出さない）。自分で下までスクロールした人には、このページではもう出さない */
var DOWN_MS=8000,PEEK=72;

function lang(){var l='';try{l=(window.HK&&HK.lang)||document.documentElement.lang||'ja';}catch(e){l='ja';}l=String(l).toLowerCase();if(l==='zh-hant'||l==='zh-tw')return'zh-hant';if(l.indexOf('zh')===0)return'zh-hans';return W[l]?l:(l.indexOf('ja')===0?'ja':'en');}
function title(r,L){var t=L==='en'||L==='th'||L==='vi'?r[2]:L==='ko'?r[3]:L.indexOf('zh')===0?r[4]:'';return t||r[1];}
function href(r,L){var u='/'+r[0]+'/',ls=r[5];if(L==='ja'||!ls)return u;var m={ja:'ja',ko:'ko',en:'en',zh:'zh-hant',th:'th',hans:'zh-hans',vi:'vi'},want=L==='zh-hant'?'zh':L==='zh-hans'?'hans':L,c='';
  if(ls.indexOf(want)>=0)c=m[want];else if(L==='zh-hans'&&ls.indexOf('zh')>=0)c='zh-hant';else if(ls.indexOf('en')>=0)c='en';return c?u+'?lang='+c:u;}
function track(n,p){try{window.track&&window.track(n,p);}catch(e){}}
function css(){if(document.getElementById('ocm-css'))return;var s=document.createElement('style');s.id='ocm-css';s.textContent=
'.ocm{align-self:stretch;min-width:0;max-width:none;margin:2px -16px 4px;padding:0;--ocm-fg:var(--sumi,#2A2521);--ocm-bg:var(--ki,#ECE8E1);--ocm-bg0:rgba(236,232,225,0);--ocm-dot:var(--sumi,#2A2521);--ocm-arr:#fff}.ocm[hidden]{display:none}'+
'.ocm-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:0 16px;margin:0 0 8px}'+
'.ocm-h b{font-weight:500;font-size:13px;letter-spacing:.14em;color:var(--ocm-fg)}'+
'.ocm-h a{flex:none;padding:8px 0;font-size:11.5px;letter-spacing:.1em;color:var(--ocm-fg);opacity:.7;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;line-height:1.4}'+
'.ocm-s{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:0 16px 4px;scroll-snap-type:x proximity;scroll-padding:0 16px;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;touch-action:pan-x pan-y}'+
'.ocm-s::-webkit-scrollbar{display:none}'+
'.ocm-c{flex:0 0 100px;width:100px;scroll-snap-align:start;color:var(--ocm-fg);text-decoration:none;-webkit-tap-highlight-color:transparent}'+
'.ocm-c img{display:block;width:100px;height:100px;object-fit:cover;background:rgba(42,37,33,.06)}'+
'.ocm-c span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:6px;font-size:11.5px;line-height:1.45;letter-spacing:.04em;word-break:break-word}'+
'.ocm-c:active img{opacity:.75}'+
'html.xl .ocm-h b,html.th .ocm-h b{letter-spacing:.04em}'+'.ocm-h b{flex:none}.ocm-sw{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:5px;font-size:11px;letter-spacing:.08em;color:var(--ocm-fg);opacity:.55;white-space:nowrap;overflow:hidden}'+'.ocm-sw svg{flex:none;width:22px;height:10px;animation:ocmSw 1.6s ease-in-out infinite}'+'@keyframes ocmSw{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}'+'.ocm-w{position:relative}'+'.ocm-r{position:absolute;top:0;right:0;width:46px;height:100px;pointer-events:none;background:linear-gradient(to right,var(--ocm-bg0),var(--ocm-bg) 78%);display:flex;align-items:center;justify-content:flex-end;padding-right:6px;transition:opacity .25s}'+'.ocm-r i{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--ocm-dot);opacity:.82;animation:ocmSw 1.6s ease-in-out infinite}'+'.ocm-r i svg{width:9px;height:12px;color:var(--ocm-arr)}'+'.ocm-w.end .ocm-r{opacity:0}'+'.ocm-dn{position:fixed;left:50%;z-index:60;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 18px 0 14px;border:0;border-radius:22px;background:rgba(42,37,33,.86);color:#fff;font:inherit;font-size:13px;letter-spacing:.12em;transform:translateX(-50%);box-shadow:0 2px 10px rgba(0,0,0,.18);opacity:0;transition:opacity .3s;-webkit-tap-highlight-color:transparent;cursor:pointer}'+'.ocm-dn.on{opacity:1}.ocm-dn svg{width:14px;height:16px;animation:ocmDn 1.2s ease-in-out infinite}'+'@keyframes ocmDn{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}'+'html.xl .ocm-dn,html.th .ocm-dn{letter-spacing:.04em}'+'@media (prefers-reduced-motion:reduce){.ocm-sw svg,.ocm-r i,.ocm-dn svg{animation:none}}';
document.head.appendChild(s);}
/* 地の色・字の色を、置いた画面に合わせる（暗い結果画面でも読めるように） */
function rgb(c){var m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;var v=m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);return{r:v[0],g:v[1],b:v[2],a:v.length>3?v[3]:1};}
function tone(box){try{var e=box.parentElement,bg=null;while(e&&e.nodeType===1){var c=rgb(getComputedStyle(e).backgroundColor);if(c&&c.a>=.5){bg=c;break;}e=e.parentElement;}if(!bg)return;var fg=rgb(getComputedStyle(box.parentElement).color);if(!fg)return;
  var k=function(c){return'rgb('+Math.round(c.r)+','+Math.round(c.g)+','+Math.round(c.b)+')';},y=(.299*bg.r+.587*bg.g+.114*bg.b)/255,st=box.style;
  st.setProperty('--ocm-bg',k(bg));st.setProperty('--ocm-bg0','rgba('+Math.round(bg.r)+','+Math.round(bg.g)+','+Math.round(bg.b)+',0)');st.setProperty('--ocm-fg',k(fg));st.setProperty('--ocm-dot',k(fg));st.setProperty('--ocm-arr',k(bg));
  if(y<.45)st.setProperty('--ocm-dot','rgba(250,248,244,.92)');}catch(e){}}
function order(pop){var r=LIST.slice();if(pop){r.sort(function(a,b){return(pop[b[0]]||0)-(pop[a[0]]||0);});}return r;}
function build(box,pop){var me=box.getAttribute('data-more')||'',L=lang(),w=W[L]||W.en,rows=order(pop).filter(function(r){return r[0]!==me;}).slice(0,MAX);if(!rows.length)return;
  css();box.textContent='';box.classList.add('raw','notranslate');box.setAttribute('translate','no');tone(box);
  var h=document.createElement('div');h.className='ocm-h';var b=document.createElement('b');b.textContent=w[0];var all=document.createElement('a');all.href='/#works';all.textContent=w[1];
  all.addEventListener('click',function(){track('more_click',{game_id:me,to:'home',pos:0,where:'result',lang:L});});var sw=document.createElement('span');sw.className='ocm-sw';sw.innerHTML='<span></span><svg viewBox="0 0 22 10" aria-hidden="true"><path d="M1 5h18M15 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';sw.firstChild.textContent=w[2];
  h.appendChild(b);h.appendChild(sw);h.appendChild(all);box.appendChild(h);
  var s=document.createElement('div');s.className='ocm-s';
  rows.forEach(function(r,i){var a=document.createElement('a');a.className='ocm-c';a.href=href(r,L);a.setAttribute('data-to',r[0]);
    var im=document.createElement('img');im.src='/'+r[0]+'/thumb.webp';im.alt='';im.width=200;im.height=200;im.loading='lazy';im.decoding='async';
    var t=document.createElement('span');t.textContent=title(r,L);a.appendChild(im);a.appendChild(t);
    a.addEventListener('click',function(){track('more_click',{game_id:me,to:r[0],pos:i+1,where:'result',lang:L});});s.appendChild(a);});
  var wr=document.createElement('div');wr.className='ocm-w';wr.appendChild(s);
  var rg=document.createElement('div');rg.className='ocm-r';rg.innerHTML='<i><svg viewBox="0 0 9 12" aria-hidden="true"><path d="M2 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';wr.appendChild(rg);
  var touched=0;function edge(){try{if(!s.clientWidth)return;wr.classList.toggle('end',s.scrollLeft+s.clientWidth>=s.scrollWidth-6);}catch(e){}}
  s.addEventListener('scroll',edge,{passive:true});['pointerdown','touchstart','wheel'].forEach(function(n){s.addEventListener(n,function(){touched=1;},{passive:true});});
  box.appendChild(wr);box.hidden=false;edge();
  function peek(){if(touched||s.scrollLeft>4||s.scrollWidth<=s.clientWidth+PEEK)return;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;}catch(e){}
    var sn=s.style.scrollSnapType;s.style.scrollSnapType='none';try{s.scrollTo({left:PEEK,behavior:'smooth'});}catch(e){s.scrollLeft=PEEK;}
    setTimeout(function(){if(!touched){try{s.scrollTo({left:0,behavior:'smooth'});}catch(e){s.scrollLeft=0;}}setTimeout(function(){s.style.scrollSnapType=sn;edge();},500);},700);}
  /* 見えたか（結果画面が opacity・visibility で隠れているあいだは数えない。作品によって隠し方がちがうため、0.4秒ごとに見る） */
  var pk=0,seen=0,lastIn=0,vt=setInterval(function(){try{var a=frac(s);if(a>0&&!lastIn)edge();lastIn=a>0;
    if(!pk&&a>=.5&&document.visibilityState==='visible'){pk=1;setTimeout(peek,1300);}
    if(!seen&&frac(box)>=.5&&document.visibilityState==='visible'){seen=1;track('more_view',{game_id:me,where:'result',lang:L});}
    if(pk&&seen)clearInterval(vt);}catch(e){}},400);
  try{hint(box,me,L,w);}catch(e){}
}
/* 本当に見えているか：自分と親が display・visibility で隠れていない、opacity が .5 以上 */
function shownEl(el){if(!el||!el.getClientRects().length)return false;for(var e=el;e&&e.nodeType===1;e=e.parentElement){var c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none'||parseFloat(c.opacity)<.5)return false;}return true;}
/* 画面に入っている割合（0〜1） */
function frac(el){if(!shownEl(el))return 0;var r=el.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,w=Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0)),h=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0)),A=r.width*r.height;return A>0?w*h/A:0;}
function scroller(el){var p=el.parentElement;while(p&&p!==document.body){var o='';try{o=getComputedStyle(p).overflowY;}catch(e){}if(o==='auto'||o==='scroll')return p;p=p.parentElement;}return null;}
function hint(box,me,L,w){var sc=scroller(box);if(!sc)return;var vis=0,el=null,tm=0,t0=0,knows=0,pend=0,gone=0;try{knows=sessionStorage.getItem('oc_more_knows')==='1';}catch(e){}
  function shown(){return sc.clientHeight>0&&shownEl(sc)&&shownEl(box);}
  sc.addEventListener('scroll',function(){if(el)hide('scroll');if(!knows&&sc.scrollTop>sc.clientHeight*.5){knows=1;try{sessionStorage.setItem('oc_more_knows','1');}catch(e){}}},{passive:true});
  function hide(how){if(!el)return;var e=el;el=null;clearTimeout(tm);if(how!=='close')gone=1;document.removeEventListener('pointerdown',pd,true);document.removeEventListener('wheel',wh,true);document.removeEventListener('keydown',wh,true);
    e.classList.remove('on');setTimeout(function(){try{e.remove();}catch(x){}},320);track('scroll_hint',{game_id:me,how:how,sec:Math.round((Date.now()-t0)/100)/10,where:'result',lang:L});}
  function pd(ev){if(!el)return;var tap=el.contains(ev.target);if(tap){ev.preventDefault();var d=Math.round(sc.clientHeight*.55);try{sc.scrollBy({top:d,behavior:'smooth'});}catch(x){sc.scrollTop+=d;}}hide(tap?'tap':'touch');}
  function wh(){hide('wheel');}
  function show(){pend=0;if(el||gone||knows||!shown()||sc.scrollTop>20)return;if(sc.scrollHeight-sc.clientHeight-sc.scrollTop<48)return;
    var R=sc.getBoundingClientRect(),nx=box.nextElementSibling;while(nx&&!nx.getClientRects().length)nx=nx.nextElementSibling;if(nx&&nx.getBoundingClientRect().bottom<=R.bottom-4)return;
    var b=document.createElement('button');b.type='button';b.className='ocm-dn';b.innerHTML='<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M7 1v13M2 9l5 5 5-5" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';b.lastChild.textContent=w[3];
    b.style.top='-200px';document.body.appendChild(b);var hh=b.offsetHeight||44,cw=sc.querySelector('.cert-wrap'),y;
    if(cw){var C=cw.getBoundingClientRect();y=Math.min(C.bottom,R.bottom)-hh-16;if(y<C.top+8)y=R.bottom-hh-18;}else y=R.bottom-hh-18;
    var ad=sc.querySelector('.oc-ad');if(ad&&ad.getClientRects().length){var A=ad.getBoundingClientRect();if(A.height>4&&y<A.bottom+12&&y+hh>A.top-12){b.remove();return;}}
    b.style.top=Math.round(y)+'px';el=b;t0=Date.now();requestAnimationFrame(function(){b.classList.add('on');});
    document.addEventListener('pointerdown',pd,true);document.addEventListener('wheel',wh,{capture:true,passive:true});document.addEventListener('keydown',wh,true);
    tm=setTimeout(function(){hide('time');},DOWN_MS);track('scroll_hint_show',{game_id:me,where:'result',lang:L});}
  setInterval(function(){var v=shown();if(v&&!vis){clearTimeout(pend);pend=setTimeout(show,1200);}if(!v&&vis){clearTimeout(pend);pend=0;gone=0;if(el)hide('close');}vis=v;},400);}   /* 予約は1つだけ。ふれて消したら、その結果画面のあいだは出さない（出てくるとちゅうに見える・見えないが切りかわると、2つ重なってまた出ていた） */
function go(){var boxes=document.querySelectorAll('[data-more]');if(!boxes.length||!LIST.length)return;var done=0;
  function run(pop){if(done)return;done=1;for(var i=0;i<boxes.length;i++){try{build(boxes[i],pop);}catch(e){}}}
  var t=setTimeout(function(){run(null);},4000);
  try{fetch('/popular.json',{cache:'default'}).then(function(r){return r.ok?r.json():null;}).then(function(j){clearTimeout(t);run(j&&j.play_week||null);}).catch(function(){clearTimeout(t);run(null);});}catch(e){clearTimeout(t);run(null);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
}catch(e){}})();
