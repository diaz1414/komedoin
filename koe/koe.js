/* ご意見箱（2026-11-24〜。サイト共通。作者の希望：Xのリプはためらう人が多いので、ゲームの中から気軽に送れるように）
   - Endpoint: /api/koe/post (worker.js); feedback is forwarded to the configured Discord webhook.
   - 使い方：ページに <script src="/koe/koe.js?v=1" defer></script> を入れて、
       ボタンに data-koe="作品の id"（例 eyemake）と data-koe-ctx="title"（どこから開いたか）を付けると、押したときに開く。
       スクリプトからは window.Koe.open({game:'eyemake', ctx:'result'})
   - 見た目はゲームの色（CSS の --ki 紙・--sumi 墨）を使う。なければ白い紙とこげ茶
   - 送れなかったときは「いまは送れませんでした」と出すだけで、ゲームは止まらない。全体を try で囲んでいる
   - ボタンに記号・絵文字は付けない。収益化に見える言葉（ご依頼など）は入れない
   - Feedback payload contains category, message, game id, and title/result context only. */
(function(){try{
  if(window.Koe)return;
  /* Feedback sends only the selected category, text, game id, and title/result context. */
  var KINDS=[['tool','ほしい道具・技','例：アイブロウペンシルがほしい／グラデーションをぼかす筆'],['look','質感・色','例：マットをもっとさらっと／ラメの粒を大きく'],
    ['bug','うまく動かない','例：iPhone で、ライナーが途中で消える'],['nice','よかった所','（書かなくても送れます）'],['other','その他','なんでもどうぞ']];
  /* 作品ごとの例文（2026-12-03〜、なくてよい）：ページに window.KOE_HINT={tool:'例：…',look:'…',bug:'…'} があれば、その種類の例文だけ入れかえる */
  try{var KH=window.KOE_HINT;if(KH)KINDS.forEach(function(k){if(typeof KH[k[0]]==='string')k[2]=KH[k[0]];});}catch(e){}
  var css='#koe{position:fixed;inset:0;z-index:2147483000;background:rgba(42,37,33,.32);opacity:0;visibility:hidden;transition:opacity .24s,visibility 0s .24s;font-family:inherit;letter-spacing:.08em}'+
  '#koe.on{opacity:1;visibility:visible;transition:opacity .24s}'+
  '#koe .ksh{position:absolute;left:0;right:0;bottom:0;max-height:92%;overflow-y:auto;background:var(--ki,#fff);color:var(--sumi,#3A332F);padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;transform:translateY(16px);transition:transform .24s;max-width:560px;margin:0 auto}'+
  '#koe.on .ksh{transform:none}'+
  '#koe .khd{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}'+
  '#koe .kh{margin:0;font-size:16px;font-weight:500;letter-spacing:.3em}'+
  '#koe button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
  '#koe .kcl{min-height:44px;min-width:44px;font-size:12px;letter-spacing:.2em;border-bottom:1px solid rgba(42,37,33,.25)}'+
  '#koe .ksub{margin:0 0 14px;font-size:11px;line-height:1.8;opacity:.75}'+
  '#koe .kprivacy{margin:-8px 0 14px;font-size:10px;line-height:1.4;text-align:right}'+
  '#koe .kprivacy a{font-weight:800;text-underline-offset:2px}'+
  '#koe .kk{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}'+
  '#koe .kk button{min-height:40px;padding:6px 10px;font-size:13px;letter-spacing:.08em;border:1px solid rgba(42,37,33,.35)}'+
  '#koe .kk button.on{background:var(--sumi,#3A332F);color:var(--ki,#fff);border-color:var(--sumi,#3A332F)}'+
  '#koe textarea{display:block;width:100%;box-sizing:border-box;min-height:7.5em;resize:vertical;font:inherit;font-size:16px;line-height:1.7;letter-spacing:.04em;color:inherit;background:rgba(255,255,255,.55);border:1px solid rgba(42,37,33,.35);border-radius:0;padding:10px;-webkit-user-select:text;user-select:text}'+
  '#koe .kn{margin:4px 0 12px;font-size:11px;text-align:right;opacity:.6}'+
  '#koe .kgo{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;font-size:14px;letter-spacing:.3em;background:var(--sumi,#3A332F);color:var(--ki,#fff)}'+
  '#koe .kgo:disabled{opacity:.35;cursor:default}'+
  '#koe .kst{margin:10px 0 0;font-size:12px;line-height:1.8;text-align:center;min-height:1.8em}'+
  '#koe .kdone{padding:18px 0 6px;font-size:14px;line-height:2;text-align:center}'+
  '#koe .kdone small{display:block;font-size:11px;opacity:.75}';
  var root,sheet,ta,go,st,kk,cnt,body,done,cur={game:'',ctx:''},kind='',last=null,busy=false;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function tr(n,p){try{window.track&&window.track(n,Object.assign({game_id:cur.game},p||{}));}catch(e){}}
  function build(){
    var s=el('style');s.textContent=css;document.head.appendChild(s);
    root=el('div');root.id='koe';root.setAttribute('aria-hidden','true');
    sheet=el('div','ksh');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','ご意見箱');
    var hd=el('div','khd');hd.appendChild(el('p','kh','ご意見箱'));var cl=el('button','kcl','閉じる');cl.type='button';hd.appendChild(cl);
    sheet.appendChild(hd);
    body=el('div');
    body.appendChild(el('p','ksub','作者だけが読みます。名前は送りません。ほしい道具、直してほしい所、なんでもどうぞ。いただいた声から作ったものは、更新の記録でお知らせします。'));
    var privacy=el('p','kprivacy'),privacyLink=el('a','','PRIVACY POLICY');privacyLink.href='/privacy.html';privacyLink.target='_blank';privacyLink.rel='noopener noreferrer';privacy.appendChild(privacyLink);body.appendChild(privacy);
    kk=el('div','kk');KINDS.forEach(function(k){var b=el('button','',k[1]);b.type='button';b.dataset.k=k[0];b.addEventListener('click',function(){setKind(k[0]);});kk.appendChild(b);});
    body.appendChild(kk);
    ta=el('textarea');ta.maxLength=600;ta.rows=4;ta.setAttribute('aria-label','送る文');ta.addEventListener('input',sync);body.appendChild(ta);
    cnt=el('p','kn','');body.appendChild(cnt);
    go=el('button','kgo','送る');go.type='button';go.addEventListener('click',send);body.appendChild(go);
    st=el('p','kst','');st.setAttribute('aria-live','polite');body.appendChild(st);
    sheet.appendChild(body);
    done=el('div','kdone');done.style.display='none';sheet.appendChild(done);
    root.appendChild(sheet);document.body.appendChild(root);
    cl.addEventListener('click',function(){show(false);});
    root.addEventListener('click',function(e){if(e.target===root)show(false);});
    window.addEventListener('keydown',function(e){if(e.key==='Escape'&&root.classList.contains('on'))show(false);});
    /* 下のゲームに指を渡さない */
    ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','wheel','keydown','keyup'].forEach(function(t){root.addEventListener(t,function(e){e.stopPropagation();},{passive:true});});
  }
  function setKind(k){kind=k;Array.prototype.forEach.call(kk.children,function(b){b.classList.toggle('on',b.dataset.k===k);});
    var d=KINDS.filter(function(x){return x[0]===k;})[0];ta.placeholder=d?d[2]:'';sync();}
  function sync(){var n=ta.value.trim().length;cnt.textContent=ta.value.length?ta.value.length+' / 600':'';go.disabled=busy||!kind||(!n&&kind!=='nice');}
  function show(on){if(!root)build();
    root.classList.toggle('on',on);root.setAttribute('aria-hidden',on?'false':'true');
    if(on){last=document.activeElement;body.style.display='';done.style.display='none';st.textContent='';if(!kind)setKind('tool');sync();sheet.scrollTop=0;tr('koe_open',{from:cur.ctx});}
    else{try{ta.blur();}catch(e){}if(last&&last.focus){try{last.focus({preventScroll:true});}catch(e){}}}}
  function send(){if(go.disabled)return;busy=true;sync();st.textContent='送っています';
    var c=String(cur.ctx||'').slice(0,16);
    var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){try{ctl&&ctl.abort();}catch(e){}},8000);
    fetch('/api/koe/post',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({g:cur.game,kind:kind,t:ta.value,c:c.slice(0,40)}),signal:ctl?ctl.signal:undefined})
    .then(function(r){clearTimeout(tm);if(!r.ok)throw 0;return r.json();})
    .then(function(){busy=false;tr('koe_send',{kind:kind,len:ta.value.trim().length,from:cur.ctx});ta.value='';sync();
      body.style.display='none';done.textContent='';done.appendChild(document.createTextNode('届きました。ありがとうございます。'));
      done.appendChild(el('small','','いただいた声から作ったものは、更新の記録でお知らせします。'));done.style.display='';})
    .catch(function(){clearTimeout(tm);busy=false;sync();st.textContent='いまは送れませんでした。少しあとで、もう一度お願いします。';});}
  window.Koe={open:function(o){o=o||{};cur={game:String(o.game||'site').slice(0,24),ctx:String(o.ctx||'').slice(0,16)};show(true);},close:function(){if(root)show(false);}};
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-koe]');if(!b)return;e.preventDefault();e.stopPropagation();
    window.Koe.open({game:b.getAttribute('data-koe'),ctx:b.getAttribute('data-koe-ctx')||''});},true);
}catch(e){}})();
