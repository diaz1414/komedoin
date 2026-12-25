/* 結果画面の広告（Google AdSense）。2026-12-16〜。CLAUDE.md「AdSense」の「結果画面の広告」
   - オン・オフはこのファイルの ON だけ。false のあいだは何もしない（枠は高さ0、AdSense のファイルも読まない）
   - 置き場所（2026-12-20 夜〜、全作品）：結果画面のいちばん上、結果画像の前（data-top）。ボタンとのあいだに結果画像が入る。広告が来なければ、すっとたたむ（foldTop）
     鼻の角栓除去だけ、ページに枠を直接置いている（hidden を付けておく。付けないと、並びの gap のぶん画面がずれる）
   - ゲームは結果画面を出したときに window.OCAd && OCAd.show() を呼ぶだけ
   - 自動の置き方（2026-12-16〜）：枠を置いていないページでも、このファイルを読みこめば、結果画像の枠（.cert-wrap）が画面に見えた瞬間に、
     結果画面のいちばん上へ枠を足して読む。ゲームの JS にはさわらない。オフのときは何も足さない（ページは前とまったく同じ）
   - 決まり（AdSense の規約）：遊んでいる画面には出さない／自動で入れかえない（1回の表示で1度だけ読む）／ボタンからはなす／自分で押さない
   - 出てすぐ（SAFE ミリ秒）は押せない（結果画面を開いた指のタップがそのまま広告に当たらないように）
   - ホーム（/、2026-12-16〜）：新作の下・作品一覧のあいだ（数枚おき）・一覧のいちばん下・くわしい画面の「遊ぶ」の下。
     ページ（public/index.html の「広告の枠」）が、枠の前のものが画面に近づいたら OCAd.fill(枠) を呼ぶ。data-game は home（くわしい画面は作品の id）
   - 本番のドメインでだけ出す。手元・確認用の画面では ?adtest を付けると、同じ大きさの見本の枠が出る（レイアウトの確かめ用） */
(function () {
  'use strict';
  var ON = true;                                    /* 止めるときは false に（2026-12-20 にオン） */
  var CLIENT = 'ca-pub-9429923786540488';
  var SLOT = '7650794576';                          /* AdSense の「ディスプレイ広告」の広告ユニット「結果画面」（300×250 固定）の番号 */
  var SLOTS = {};                                   /* ゲームごとに分けたいときだけ { hanakakusen: '…' } */
  var SKIP = { rental: 1, kutsu: 1, sekai: 1 };     /* 非商用の条件でデータを使っている作品には出さない */
  var ONLY = null;                                  /* 出す作品をしぼるときだけ { hanakakusen: 1 } のように書く。null＝ぜんぶ（SKIP のほか） */
  function off(g) { return !!(SKIP[g] || (ONLY && !ONLY[g])); }
  var NOAUTO = /^\/eyemake\/classic\//;             /* 前の版のアイメイクには出さない */
  var GAME = (location.pathname.split('/')[1] || '');
  var BELOW = { cmpx: 1 };                          /* 結果画像の下に置く作品 */
  var SAFE = 1200;
  var W = 300, H = 250;
  /* 広告の下のあき（2026-12-20〜）：結果画面は、押しまちがいをへらすため、下のボタンまで150px以上あける（Google がゲームと広告のあいだにすすめている幅）。
     ホームは前と同じ44px。米国の時間帯は、あいだに断るリンク（8＋44px）が入るので、その分を引く */
  var GAP = GAME ? 150 : 44;

  var host = location.hostname;
  var PROD = /^(www\.)?oichikonnyaku\.com$/.test(host);
  var TEST = !PROD && /[?&]adtest\b/.test(location.search + location.hash);

  /* ---- 米国の州の決まり（カリフォルニア州の CCPA など、2026-12-20〜）：個人情報の販売・共有を断るリンク ----
     - Google の「米国の州の規制」のメッセージは使わない（画面の下の黒い帯がゲームにかぶる。自分のリンクへの置きかえは Ad Manager だけで、AdSense では使えない）
     - かわりに、断った人の広告にだけ data-restrict-data-processing="1" を付ける（Google の説明：AdSense のタグで使える。広告は出るが、その人に合わせた広告ではなくなる）
     - リンクは3か所：結果画面・ホームの広告のすぐ下、ホームのいちばん下（どちらも米国の時間帯のスマホにだけ）、/privacy/ の「US State Privacy Rights」（だれにでも）
     - 断ったかはスマホに oc_dns（'1'）。米国の時間帯で、ブラウザが GPC（Global Privacy Control）を送っているときは、断ったものとして扱う
     - それ以外の人（日本など）には何も足さない。広告も前とまったく同じ。確かめは手元で ?adtest&adus */
  var US = false, UZ = /^(US\/|America\/(New_York|Detroit|Kentucky\/|Louisville|Indiana\/|Indianapolis|Fort_Wayne|Chicago|Menominee|North_Dakota\/|Denver|Boise|Phoenix|Shiprock|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Atka)|Pacific\/Honolulu$)/;
  try { US = UZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) {}
  if (!PROD && /[?&]adus\b/.test(location.search + location.hash)) US = true;
  var DNS = 'Do Not Sell or Share My Personal Information', dnsMem = null;
  function gpc() { return US && navigator.globalPrivacyControl === true; }
  function chosen() { if (dnsMem !== null) return dnsMem; try { return localStorage.getItem('oc_dns') === '1'; } catch (e) { return false; } }
  function optedOut() { return gpc() || chosen(); }
  function setOut(v) {
    dnsMem = !!v;
    try { if (v) localStorage.setItem('oc_dns', '1'); else localStorage.removeItem('oc_dns'); } catch (e) {}
    try { if (PROD && typeof window.gtag === 'function') window.gtag('event', 'ad_optout', { game_id: GAME || 'home', on: v ? 1 : 0 }); } catch (e) {}
  }
  var dlg = null;
  function dnsClose() { if (dlg) { dlg.parentNode.removeChild(dlg); dlg = null; } }
  function dnsOpen(from) {
    dnsClose(); addCss();
    dlg = document.createElement('div'); dlg.className = 'oc-dlg'; dlg.setAttribute('lang', 'en');
    var box = document.createElement('div'); box.className = 'oc-dbox';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', DNS);
    dlg.appendChild(box);
    function put(cls, text) { var d = document.createElement('div'); d.className = cls; d.textContent = text; box.appendChild(d); return d; }
    function btn(cls, text, f) {
      var b = put('oc-db ' + cls, text); b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.addEventListener('click', f);
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } });
      return b;
    }
    function draw() {
      box.textContent = '';
      put('oc-dh', DNS);
      var out = optedOut(), b;
      put('oc-dp', gpc() ? 'Your browser is sending a Global Privacy Control signal, so you are already opted out on this site.'
        : out ? 'You have opted out. You will still see ads, but Google is told not to personalize them using your information.'
        : 'This site shows ads through Google AdSense, which may use cookies and similar data to personalize them. You can opt out of the sale or sharing of your personal information for that purpose. You will still see ads.');
      put('oc-dp oc-ds', 'This choice is saved in this browser and applies to ads loaded from now on. If you clear your browser data, please opt out again.');
      if (!gpc()) b = out ? btn('', 'Undo opt-out', function () { setOut(false); draw(); }) : btn('oc-dm', 'Opt out', function () { setOut(true); draw(); });
      var c = btn('', 'Close', function () { dnsClose(); try { if (from) from.focus(); } catch (e) {} });
      try { (b || c).focus({ preventScroll: true }); } catch (e) {}
    }
    draw();
    /* うしろのゲームに指・キーを渡さない */
    ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'wheel', 'keydown', 'keyup', 'click'].forEach(function (n) {
      dlg.addEventListener(n, function (e) {
        e.stopPropagation();
        if (n === 'click' && e.target === dlg) dnsClose();
        if (n === 'keydown' && e.key === 'Escape') dnsClose();
      });
    });
    document.body.appendChild(dlg);
    try { var f = box.querySelector('.oc-db'); if (f) f.focus({ preventScroll: true }); } catch (e) {}
  }
  function dnsLink() {
    var a = document.createElement('span'); a.className = 'oc-dns'; a.setAttribute('role', 'button'); a.setAttribute('lang', 'en'); a.tabIndex = 0; a.textContent = DNS;
    a.addEventListener('click', function (e) { e.stopPropagation(); dnsOpen(a); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); dnsOpen(a); } });
    return a;
  }
  /* ページに書いてあるリンク：data-oc-dns＝押すと開く、data-oc-us＝米国の時間帯のときだけ hidden を外す */
  function dnsWire() {
    var i, l = document.querySelectorAll('[data-oc-dns]');
    for (i = 0; i < l.length; i++) (function (a) { a.addEventListener('click', function (e) { e.preventDefault(); dnsOpen(a); }); })(l[i]);
    if (US) { l = document.querySelectorAll('[data-oc-us]'); for (i = 0; i < l.length; i++) l[i].hidden = false; }
  }

  var LABEL = { ja: '広告', ko: '광고', en: 'Advertisement', 'zh-hant': '廣告', 'zh-hans': '广告', th: 'โฆษณา', vi: 'Quảng cáo' };
  function label() {
    var l = (document.documentElement.lang || 'ja').toLowerCase();
    if (l.indexOf('zh') === 0) return l.indexOf('hans') > 0 || l === 'zh-cn' ? LABEL['zh-hans'] : LABEL['zh-hant'];
    return LABEL[l.slice(0, 2)] || LABEL.ja;
  }

  var css = '.oc-ad{display:none}' +
    '.oc-ad.on{display:block;margin:24px calc(50% - ' + W / 2 + 'px) ' + GAP + 'px;width:' + W + 'px;text-align:center}' +
    '.oc-ad .oc-al{display:block;font-size:10px;letter-spacing:.12em;opacity:.55;margin:0 0 4px;line-height:1.4}' +
    '.oc-ad .oc-ab{width:' + W + 'px;height:' + H + 'px;margin:0 auto;overflow:hidden}' +
    '.oc-ad.lock .oc-ab{pointer-events:none}' +
    '.oc-ad.gone{display:none!important}' +
    '.oc-ad.on[data-top]{margin-top:0;margin-bottom:16px}.oc-ad.us[data-top]{margin-bottom:4px}.oc-hold>*{pointer-events:none!important}' +
    /* 広告が上に出ているあいだの結果画像：なるべく大きく、低い画面でだけ少し小さくして、下のボタンの頭がのぞくように */
    '.cert-wrap.oc-cut{width:min(100%,max(300px,calc(100vh - 356px)))!important;width:min(100%,max(300px,calc(100svh - 356px)))!important}' +
    '.oc-ad.us{margin-bottom:' + (GAME ? GAP - 52 : 12) + 'px}' +
    '.oc-ad .oc-dns{display:flex;pointer-events:auto;align-items:center;justify-content:center;min-height:44px;margin:8px 0 0;font-size:11px;line-height:1.4;letter-spacing:0;text-decoration:underline;text-underline-offset:3px;opacity:.7;cursor:pointer;-webkit-user-select:none;user-select:none}' +
    '.oc-dlg{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.45);pointer-events:auto;touch-action:auto}' +
    '.oc-dlg .oc-dbox{box-sizing:border-box;width:100%;max-width:340px;max-height:100%;overflow:auto;padding:20px 18px 14px;background:#fff;color:#222;font:400 14px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0;text-align:left;writing-mode:horizontal-tb}' +
    '.oc-dlg .oc-dh{font-size:16px;font-weight:600;line-height:1.4;margin:0 0 10px}' +
    '.oc-dlg .oc-dp{margin:0 0 10px}.oc-dlg .oc-ds{font-size:12px;color:#666}' +
    '.oc-dlg .oc-db{display:flex;align-items:center;justify-content:center;min-height:46px;margin:8px 0 0;border:1px solid #bbb;cursor:pointer;-webkit-user-select:none;user-select:none}' +
    '.oc-dlg .oc-db.oc-dm{background:#222;border-color:#222;color:#fff}' +
    '.oc-ad .oc-test{box-sizing:border-box;width:100%;height:100%;border:1px dashed currentColor;opacity:.45;display:flex;align-items:center;justify-content:center;font-size:12px}';
  function addCss() {
    if (document.getElementById('oc-ad-css')) return;
    var s = document.createElement('style'); s.id = 'oc-ad-css'; s.textContent = css; document.head.appendChild(s);
  }

  var loaded = false;
  function loadLib() {
    if (loaded) return; loaded = true;
    /* ホームは審査用のコードで、もう読んでいる（2回読まない） */
    if (document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) return;
    var s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT;
    document.head.appendChild(s);
  }

  function fill(el) {
    var game = el.getAttribute('data-game') || GAME;
    if (off(game)) return;
    var slot = SLOTS[game] || SLOT;
    var live = ON && PROD && slot;
    if (!live && !TEST) return;
    if (el.getAttribute('data-done')) return;       /* 1回の表示で1度だけ。もう一度・結果を開き直しても読みこみ直さない */
    el.setAttribute('data-done', '1');
    addCss();
    el.innerHTML = '';
    var lb = document.createElement('span'); lb.className = 'oc-al'; lb.textContent = label();
    var box = document.createElement('div'); box.className = 'oc-ab';
    el.appendChild(lb); el.appendChild(box);
    if (US) { el.classList.add('us'); el.appendChild(dnsLink()); }
    el.hidden = false;
    el.classList.add('on', 'lock');
    /* 画面ぜんたいを縮めて見せている作品（居酒屋ドリンク道場の低い画面など）では、広告も縮んでしまうので出さない（広告の大きさは変えない決まり） */
    if (el.getBoundingClientRect().width < W - 1) { el.classList.remove('on'); el.classList.add('gone'); el.hidden = true; return; }
    setTimeout(function () { el.classList.remove('lock'); }, SAFE);
    if (!live) { var t = document.createElement('div'); t.className = 'oc-test'; t.textContent = '広告の見本 ' + W + '×' + H; box.appendChild(t); if (el.hasAttribute('data-top') && /[?&]adnone\b/.test(location.search)) setTimeout(function () { foldTop(el); }, 900); return; }
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.cssText = 'display:inline-block;width:' + W + 'px;height:' + H + 'px';
    ins.setAttribute('data-ad-client', CLIENT);
    ins.setAttribute('data-ad-slot', slot);
    if (optedOut()) ins.setAttribute('data-restrict-data-processing', '1');   /* 米国の州の決まりで断った人だけ */
    box.appendChild(ins);
    loadLib();
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { el.classList.add('gone'); return; }
    if (el.hasAttribute('data-top')) { waitTop(el, ins); return; }
    /* 広告が来なかったら（unfilled）、枠ごとたたむ */
    var n = 0, iv = setInterval(function () {
      var st = ins.getAttribute('data-ad-status');
      if (st === 'unfilled') { el.classList.add('gone'); el.hidden = true; clearInterval(iv); }
      else if (st === 'filled' || ++n > 40) clearInterval(iv);
    }, 500);
  }

  /* いちばん上の枠（data-top）：来なかったら（unfilled）すぐ、返事がないまま TOPMAX たっても（広告ブロッカーなど）たたむ。上に空き地を残さないため */
  var TOPMAX = 4000;
  function waitTop(el, ins) {
    var t0 = Date.now(), iv = setInterval(function () {
      var st = ins.getAttribute('data-ad-status');
      if (st === 'filled') clearInterval(iv);
      else if (st === 'unfilled' || Date.now() - t0 > TOPMAX) { clearInterval(iv); foldTop(el); }
    }, 100);
  }
  /* 下のボタンが上へ動くので、動いているあいだ（と、そのすぐあと）は押せなくする（ねらったのと別のボタンを押さないように） */
  function hold(box, ms) { if (!box) return; box.classList.add('oc-hold'); setTimeout(function () { box.classList.remove('oc-hold'); }, ms); }
  function foldTop(el) {
    var box = el.parentElement;
    el.style.height = el.offsetHeight + 'px'; el.style.overflow = 'hidden';
    void el.offsetHeight;
    el.style.transition = 'height .3s ease,margin .3s ease,opacity .15s';
    hold(box, 600);
    el.classList.add('fold');
    if (el.__cert) el.__cert.classList.remove('oc-cut');
    el.style.height = '0px'; el.style.marginTop = '0px'; el.style.marginBottom = '0px'; el.style.opacity = '0';
    setTimeout(function () { el.classList.add('gone'); el.hidden = true; }, 320);
  }

  /* ---- 結果画面の数え方（GA4、2026-12-16〜）。広告のオン・オフに関係なく、本番のドメインで送る ----
     広告が出るのと同じ「結果画像が見えた瞬間」を、1回開くごとに1回だけ数える。ページの形はまったく変えない（見るだけ）
     - ad_slot_view：結果画像（.cert-wrap）がはじめて見えた（広告がオンなら、ここで広告を1つ読む＝広告の表示回数と同じ）
     - ad_slot_1s ：そのまま1秒見えていた（AdSense が「見られた」と数える目安。広告の半分以上が1秒）
     - ad_slot_5s ：そのまま5秒見えていた
     どれもパラメータは game_id（作品）と ad（広告を出す設定だったか 1／0）。作品ごとの数は GA4 のページパスでも分けられる
     数えるのは、はじめて見えた結果画面だけ（「もう一度」のあとの結果画面は数えない。広告も1回の表示で1度だけなので同じ）
     手元・確認用の画面では送らない。?adlog を付けると、送るかわりにコンソールに出す（確かめ用） */
  var LOG = !PROD && /[?&]adlog\b/.test(location.search + location.hash);
  var MEASURE = (PROD || LOG) && !NOAUTO.test(location.pathname);
  var PLACE = ((ON && PROD) || TEST) && !off(GAME) && !NOAUTO.test(location.pathname);   /* 広告の枠を足すか */
  function now() { try { return performance.now(); } catch (e) { return Date.now(); } }
  function ga(name) {
    var p = { game_id: GAME, ad: (ON && PROD && (SLOTS[GAME] || SLOT) && !off(GAME)) ? 1 : 0 };
    try {
      if (LOG) console.log('[oc-ad]', name, JSON.stringify(p));
      else if (PROD && typeof window.gtag === 'function') window.gtag('event', name, p);
    } catch (e) {}
  }

  /* 本当に見えているか：画面に半分以上入っていて、ページが表に出ていて、自分と親がどれも隠れていない（display・visibility・opacity）
     ゲームによっては結果画面をうすく（opacity 0）重ねたまま置いているので、交差だけでは見えているか分からない */
  function shown(el) {
    if (document.hidden) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 100 || r.height < 100) return false;
    var vw = window.innerWidth || document.documentElement.clientWidth, vh = window.innerHeight || document.documentElement.clientHeight;
    var iw = Math.min(r.right, vw) - Math.max(r.left, 0), ih = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if (iw <= 0 || ih <= 0 || iw * ih < r.width * r.height * 0.5) return false;
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.5) return false;
    }
    return true;
  }

  /* 結果画像の枠が見えたら：広告の枠を足す（オンのとき）・数える（本番のとき） */
  var M = { st: 0, el: null, vt: 0, f1: 0, f5: 0 };   /* st 0＝まだ 1＝見ている 2＝おわり */
  function measure(el, vis) {
    if (!MEASURE || M.st === 2) return;
    if (M.st === 0) {
      if (!vis) return;
      M.st = 1; M.el = el; M.vt = now(); ga('ad_slot_view'); return;
    }
    if (el !== M.el) return;
    if (!vis) { M.st = 2; return; }                  /* はなれたら、この結果画面の数えはおわり */
    var t = now() - M.vt;
    if (!M.f1 && t >= 1000) { M.f1 = 1; ga('ad_slot_1s'); }
    if (!M.f5 && t >= 5000) { M.f5 = 1; ga('ad_slot_5s'); M.st = 2; }
  }
  var placed = 0;
  function placeAd(w) {
    if (!PLACE || w.__ocA) return;
    w.__ocA = 1; placed = 1;
    try {
      /* ページが結果画像の前に枠を置いている（data-top）なら、それを使う。足さない */
      var own = w.parentNode.querySelector('.oc-ad[data-top]');
      if (own) { fill(own); return; }
      /* 結果画面のいちばん上に置く（2026-12-20 夜〜、作者。前は結果画像のすぐ下で、最初の画面にボタンが入らず「もう一度」に気づかれにくかった）。
         画像の前が見出しの文字だけなら、その上（見出しが広告の題に見えないように）。ボタンなどがあれば、画像のすぐ前 */
      var pr = w.parentNode, at = pr.firstElementChild, n = at, el;
      /* CMPX診断だけは前の形（結果画像の説明文の下、ボタンまで150px以上）。上に置くと、見出し「結果の画像」のすぐ下・「閉じる」のそばになるため */
      if (BELOW[GAME]) {
        var nx = w.nextElementSibling; if (nx && nx.tagName === 'P') w = nx;
        el = document.createElement('div'); el.className = 'oc-ad'; el.hidden = true;
        pr.insertBefore(el, w.nextSibling); fill(el); return;
      }
      for (; n && n !== w; n = n.nextElementSibling) if (n.matches('a,button,input,canvas,img,video') || n.querySelector('a,button,input,canvas,img,video')) { at = w; break; }
      el = document.createElement('div'); el.className = 'oc-ad'; el.hidden = true; el.setAttribute('data-top', '');
      pr.insertBefore(el, at); hold(pr, 400);
      el.__cert = w; if (GAME !== 'osake') w.classList.add('oc-cut');
      fill(el);
      if (!el.classList.contains('on')) w.classList.remove('oc-cut');
    } catch (x) {}
  }
  function auto() {
    try { dnsWire(); } catch (e) {}
    if (!GAME) return;                               /* ホーム（/）は結果画面がないので、自動の置き方も数え方もしない（枠はページが OCAd.fill で読む） */
    if (!(MEASURE || PLACE) || !('IntersectionObserver' in window)) return;
    var near = [], iv = 0, done = 0;
    function finished() { return (!MEASURE || M.st === 2) && (!PLACE || placed); }
    function check() {
      try {
        for (var i = 0; i < near.length; i++) {
          var w = near[i], v = shown(w);
          if (v) placeAd(w);
          measure(w, v);
        }
        if (M.st === 1 && near.indexOf(M.el) < 0) M.st = 2;   /* 画面の外へ出た */
        if (!near.length || finished()) stop();
        if (finished()) shutdown();
      } catch (e) { shutdown(); }
    }
    function start() { if (!iv && !done) iv = setInterval(check, 250); }
    function stop() { if (iv) { clearInterval(iv); iv = 0; } }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var k = near.indexOf(e.target);
        if (e.isIntersecting) { if (k < 0) near.push(e.target); }
        else if (k >= 0) near.splice(k, 1);
      });
      check(); if (near.length) start();
    });
    function watch() {
      if (done) return;
      var l = document.querySelectorAll('.cert-wrap');
      for (var i = 0; i < l.length; i++) if (!l[i].__ocW) { l[i].__ocW = 1; io.observe(l[i]); }
    }
    var mo = null;
    function shutdown() { done = 1; stop(); try { io.disconnect(); if (mo) mo.disconnect(); } catch (e) {} }
    watch();
    /* あとから作られる結果画面（居酒屋ドリンク道場など）のために、ページが変わったら見直す */
    var pend = 0;
    try { mo = new MutationObserver(function () { if (pend) return; pend = 1; setTimeout(function () { pend = 0; watch(); }, 400); }); mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    /* ほかのアプリへ切りかえた・ページを閉じる：続けて見えていたことにはしない */
    try { document.addEventListener('visibilitychange', function () { if (document.hidden && M.st === 1) M.st = 2; }); } catch (e) {}
  }

  /* 同意の画面を先に出す（ページの読みこみの1.2秒あとに adsbygoogle.js だけ先に読む）は、2026-12-21 に入れて同じ日に外した。
     入れたあと広告の表示回数がほぼ止まったため（原因が直しか、Google の制限かは未確定）。入れなおすときは、本物の広告で確かめてから */

  window.OCAd = {
    on: function () { return !!(ON && PROD) || TEST; },
    /* 枠を1つだけ読む（ホームの一覧・新作の下・くわしい画面。2026-12-16〜） */
    fill: function (el) { try { if (el) fill(el); } catch (e) {} },
    /* 結果画面を出したときに呼ぶ。root を渡せば、その中の枠だけ */
    show: function (root) {
      try {
        var list = (root || document).querySelectorAll('.oc-ad');
        for (var i = 0; i < list.length; i++) fill(list[i]);
      } catch (e) { /* 広告で遊びを止めない */ }
    }
  };
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); } catch (e) {}
})();
