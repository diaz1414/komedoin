/* お知らせメールの登録（2026-12-20〜。「鼻の角栓除去」のアプリ版・Steam版）。CLAUDE.md「お知らせメール」
   - ページに <script src="/shirase/shirase.js?v=3" defer></script> と、<button type="button" data-nt="result" hidden></button>（home でも）を置くだけ。文字はここが言語に合わせて入れる
   - 押すと下から欄が開く。広告のそばに入力欄を置かないため（押しまちがいを作らない）
   - result のボタンは「画像を保存・シェアする」のすぐ下＝2番目（ここだけ色をつける。2026-12-20 夜、作者の希望で上から入れかえた）。home も全部の言語で出る
   - 止めるときは ON を false に（ボタンは hidden のまま何も出ない）。読めなくてもゲームは止まらない
   - 同意にかかわる文（sub・note）を変えたら VER と functions/_lib/shirase.js の VER を上げる。訳は Claude */
(function(){try{
  var ON=true,VER=1;if(!ON||window.Shirase)return;
  var T={
  ja:{bs:'アプリ版・Steam版を準備中',btn:'出たらメールで知らせてもらう',home:'「鼻の角栓除去」のアプリ・Steam版を準備中です',hb:'出たら知らせてもらう',h:'出たら、お知らせします',sub:'「鼻の角栓除去」のアプリ版とSteam版を準備しています。Steamのページができたときと、配信・発売が始まったときに、メールでお知らせします。',
    want:'どれで遊びたいですか（いくつでも）',pc:'パソコン（Steam）',an:'Android版は、出すかどうかをこれから決めます。',mail:'メールアドレス',go:'お知らせを受け取る',note:'押すと、アプリ版・Steam版のお知らせメールを受け取ることに同意したことになります。ほかのことには使いません。いつでも取り消せます。16歳以上の方が登録できます。',pv:'プライバシーポリシー',
    bad:'メールアドレスをもう一度たしかめてください',one:'どれで遊びたいかを、1つ以上えらんでください',wait:'送っています',err:'いまは登録できませんでした。少したってから、もう一度お願いします。',many:'この回線からの登録が多いため、少し時間をおいてからお願いします。',done:'登録しました',dsub:'準備ができたら、このアドレスにお知らせします。',off:'登録を取り消す',offd:'取り消しました。このブラウザから登録したアドレスは消えています。',x:'閉じる',did:'お知らせに登録ずみです'},
  en:{bs:'App and Steam versions coming',btn:'Email me when they are out',home:'App and Steam versions of Nose Blackhead Removal are in the works',hb:'Get notified',h:'Get notified',sub:'App and Steam versions of Nose Blackhead Removal are in the works. We will email you when the Steam page goes up and when each version is released.',
    want:'Where would you like to play? (choose any)',pc:'PC (Steam)',an:'An Android version has not been decided yet.',mail:'Email address',go:'Notify me',note:'By tapping the button, you agree to receive emails about the app and Steam versions. We will not use your address for anything else. You can cancel at any time. You must be 16 or older.',pv:'Privacy policy',
    bad:'Please check your email address',one:'Please choose at least one',wait:'Sending',err:'Could not sign you up right now. Please try again a little later.',many:'Too many sign-ups from this network. Please try again a little later.',done:'You are on the list',dsub:'We will email this address when there is news.',off:'Cancel my sign-up',offd:'Cancelled. Any address signed up from this browser has been deleted.',x:'Close',did:'You are signed up for updates'},
  ko:{bs:'앱·Steam 버전 준비 중',btn:'나오면 이메일로 알림 받기',home:'‘코 블랙헤드 제거’의 앱·Steam 버전을 준비 중입니다',hb:'나오면 알림 받기',h:'나오면 알려 드릴게요',sub:'‘코 블랙헤드 제거’의 앱 버전과 Steam 버전을 준비하고 있습니다. Steam 페이지가 열릴 때와 출시될 때 이메일로 알려 드립니다.',
    want:'어디에서 플레이하고 싶으세요? (여러 개 선택 가능)',pc:'PC (Steam)',an:'Android 버전은 출시 여부를 아직 정하지 않았습니다.',mail:'이메일 주소',go:'알림 받기',note:'버튼을 누르면 앱·Steam 버전 소식 메일 수신에 동의하는 것으로 봅니다. 다른 용도로는 사용하지 않습니다. 언제든지 취소할 수 있습니다. 16세 이상만 등록할 수 있습니다.',pv:'개인정보 처리방침',
    bad:'이메일 주소를 다시 확인해 주세요',one:'하나 이상 선택해 주세요',wait:'보내는 중',err:'지금은 등록할 수 없습니다. 잠시 후 다시 시도해 주세요.',many:'이 네트워크에서 등록이 많습니다. 잠시 후 다시 시도해 주세요.',done:'등록되었습니다',dsub:'소식이 있으면 이 주소로 알려 드립니다.',off:'등록 취소',offd:'취소했습니다. 이 브라우저에서 등록한 주소는 삭제되었습니다.',x:'닫기',did:'알림 등록 완료'},
  'zh-hant':{bs:'App、Steam 版準備中',btn:'推出時用 Email 通知我',home:'《鼻頭粉刺清除》的 App 與 Steam 版準備中',hb:'推出時通知我',h:'推出時通知你',sub:'《鼻頭粉刺清除》的 App 版與 Steam 版正在準備中。Steam 頁面開放時，以及正式推出時，會以電子郵件通知你。',
    want:'想在哪裡玩？（可複選）',pc:'電腦（Steam）',an:'Android 版是否推出，目前尚未決定。',mail:'電子郵件地址',go:'接收通知',note:'按下按鈕，即表示同意接收 App 版與 Steam 版的相關通知郵件。不會用於其他用途，隨時可以取消。需年滿 16 歲才能登記。',pv:'隱私權政策',
    bad:'請再確認一次電子郵件地址',one:'請至少選擇一項',wait:'傳送中',err:'目前無法登記，請稍後再試。',many:'此網路的登記次數過多，請稍後再試。',done:'登記完成',dsub:'有消息時，會寄到這個地址。',off:'取消登記',offd:'已取消。從這個瀏覽器登記的地址已刪除。',x:'關閉',did:'已登記通知'},
  'zh-hans':{bs:'App、Steam 版准备中',btn:'推出时发邮件通知我',home:'《鼻头粉刺清除》的 App 与 Steam 版准备中',hb:'推出时通知我',h:'推出时通知你',sub:'《鼻头粉刺清除》的 App 版与 Steam 版正在准备中。Steam 页面开放时，以及正式推出时，会通过电子邮件通知你。',
    want:'想在哪里玩？（可多选）',pc:'电脑（Steam）',an:'Android 版是否推出，目前尚未决定。',mail:'电子邮箱地址',go:'接收通知',note:'点击按钮，即表示同意接收 App 版与 Steam 版的相关通知邮件。不会用于其他用途，随时可以取消。需年满 16 岁才能登记。',pv:'隐私政策',
    bad:'请再确认一次邮箱地址',one:'请至少选择一项',wait:'发送中',err:'目前无法登记，请稍后再试。',many:'此网络的登记次数过多，请稍后再试。',done:'登记成功',dsub:'有消息时，会发到这个地址。',off:'取消登记',offd:'已取消。从这个浏览器登记的地址已删除。',x:'关闭',did:'已登记通知'},
  th:{bs:'กำลังเตรียมเวอร์ชันแอปและ Steam',btn:'แจ้งฉันทางอีเมลเมื่อออก',home:'กำลังเตรียม “กำจัดสิวเสี้ยนที่จมูก” เวอร์ชันแอปและ Steam',hb:'แจ้งเตือนเมื่อออก',h:'รับแจ้งเตือน',sub:'เรากำลังเตรียม “กำจัดสิวเสี้ยนที่จมูก” เวอร์ชันแอปและ Steam เราจะส่งอีเมลแจ้งเมื่อหน้า Steam เปิด และเมื่อเกมวางจำหน่าย',
    want:'อยากเล่นบนอะไร (เลือกได้หลายข้อ)',pc:'PC (Steam)',an:'ยังไม่ได้ตัดสินใจว่าจะทำเวอร์ชัน Android หรือไม่',mail:'อีเมล',go:'รับแจ้งเตือน',note:'เมื่อกดปุ่ม ถือว่าคุณยินยอมรับอีเมลแจ้งข่าวเกี่ยวกับเวอร์ชันแอปและ Steam เราจะไม่ใช้อีเมลเพื่อการอื่น ยกเลิกได้ทุกเมื่อ ผู้ลงทะเบียนต้องมีอายุ 16 ปีขึ้นไป',pv:'นโยบายความเป็นส่วนตัว',
    bad:'โปรดตรวจสอบอีเมลอีกครั้ง',one:'โปรดเลือกอย่างน้อยหนึ่งข้อ',wait:'กำลังส่ง',err:'ตอนนี้ลงทะเบียนไม่ได้ โปรดลองใหม่อีกครั้งภายหลัง',many:'มีการลงทะเบียนจากเครือข่ายนี้มากเกินไป โปรดลองใหม่ภายหลัง',done:'ลงทะเบียนแล้ว',dsub:'เมื่อมีข่าว เราจะส่งไปที่อีเมลนี้',off:'ยกเลิกการลงทะเบียน',offd:'ยกเลิกแล้ว อีเมลที่ลงทะเบียนจากเบราว์เซอร์นี้ถูกลบแล้ว',x:'ปิด',did:'ลงทะเบียนรับแจ้งเตือนแล้ว'},
  vi:{bs:'Sắp có bản app và Steam',btn:'Báo cho tôi qua email khi ra mắt',home:'“Nặn mụn đầu đen ở mũi” sắp có bản ứng dụng và Steam',hb:'Nhận thông báo',h:'Nhận thông báo',sub:'Bản ứng dụng và bản Steam của “Nặn mụn đầu đen ở mũi” đang được chuẩn bị. Chúng tôi sẽ gửi email khi trang Steam mở và khi game phát hành.',
    want:'Bạn muốn chơi ở đâu? (chọn bao nhiêu cũng được)',pc:'PC (Steam)',an:'Chưa quyết định có làm bản Android hay không.',mail:'Địa chỉ email',go:'Nhận thông báo',note:'Khi nhấn nút, bạn đồng ý nhận email về bản ứng dụng và bản Steam. Chúng tôi không dùng địa chỉ này cho việc khác. Bạn có thể hủy bất cứ lúc nào. Bạn phải từ 16 tuổi trở lên.',pv:'Chính sách quyền riêng tư',
    bad:'Vui lòng kiểm tra lại địa chỉ email',one:'Vui lòng chọn ít nhất một mục',wait:'Đang gửi',err:'Hiện không thể đăng ký. Vui lòng thử lại sau ít phút.',many:'Có quá nhiều lượt đăng ký từ mạng này. Vui lòng thử lại sau.',done:'Đã đăng ký',dsub:'Khi có tin, chúng tôi sẽ gửi đến địa chỉ này.',off:'Hủy đăng ký',offd:'Đã hủy. Địa chỉ đăng ký từ trình duyệt này đã được xóa.',x:'Đóng',did:'Đã đăng ký nhận thông báo'}};
  function lang(){var l=(document.documentElement.lang||'ja').toLowerCase();if(l.indexOf('zh')===0)return /hans|cn|sg/.test(l)?'zh-hans':'zh-hant';l=l.slice(0,2);return T[l]?l:'en';}
  var mem={};
  function get(k){try{var v=localStorage.getItem(k);return v===null?mem[k]||'':v;}catch(e){return mem[k]||'';}}
  function set(k,v){mem[k]=v;try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}catch(e){}}
  function key(){var k=get('oc_nt_key');if(!/^[0-9a-f]{32}$/.test(k)){var a=new Uint8Array(16);crypto.getRandomValues(a);k='';for(var i=0;i<16;i++)k+=('0'+a[i].toString(16)).slice(-2);set('oc_nt_key',k);}return k;}
  function tr(n,p){try{window.track&&window.track(n,Object.assign({game_id:'hanakakusen',from:cur},p||{}));}catch(e){}}
  var css='#result button.ntx-b:not(.ntx-did){min-height:60px;padding:8px 10px;border:0;background:#A8560F;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;line-height:1.35;letter-spacing:.04em}#result button.ntx-did{border:0;font-size:12px;letter-spacing:.06em;text-decoration:underline;text-underline-offset:4px}#result button.ntx-b[hidden]{display:none!important}.ntx-b small{font-size:11.5px;font-weight:400}.ntx-b b{font-size:15.5px;font-weight:500}'+
  '#nt{position:fixed;left:0;right:0;top:0;height:100%;z-index:2147483000;background:rgba(42,37,33,.32);opacity:0;visibility:hidden;transition:opacity .24s,visibility 0s .24s;font-family:inherit;letter-spacing:.04em;pointer-events:auto;touch-action:auto}'+
  '#nt.on{opacity:1;visibility:visible;transition:opacity .24s}'+
  '#nt .ntx-nsh{position:absolute;left:0;right:0;bottom:0;max-height:100%;overflow-y:auto;box-sizing:border-box;max-width:560px;margin:0 auto;padding:14px 18px calc(18px + env(safe-area-inset-bottom));background:var(--ki,#fff);color:var(--sumi,#3A332F);text-align:left;transform:translateY(16px);transition:transform .24s}'+
  '#nt.on .ntx-nsh{transform:none}@media (prefers-reduced-motion:reduce){#nt,#nt .ntx-nsh{transition:none!important}}'+
  '#nt p{margin:0}#nt [hidden]{display:none!important}'+
  '#nt button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;letter-spacing:inherit;-webkit-tap-highlight-color:transparent}'+
  '#nt .ntx-nhd{display:flex;align-items:center;justify-content:space-between;gap:12px}#nt .ntx-nh{font-size:17px;font-weight:500;line-height:1.5}'+
  '#nt .ntx-nx{flex:none;min-height:44px;min-width:44px;font-size:12px;text-decoration:underline;text-underline-offset:4px}'+
  '#nt .ntx-ns{margin:2px 0 14px;font-size:13px;line-height:1.8}#nt .ntx-nl{display:block;margin:0 0 6px;font-size:12.5px;line-height:1.6}'+
  '#nt .ntx-nw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}#nt .ntx-nw button{min-height:44px;padding:6px 14px;font-size:14px;border:1px solid rgba(42,37,33,.4)}#nt .ntx-nw button[aria-pressed=true]{background:var(--sumi,#3A332F);color:var(--ki,#fff)}'+
  '#nt .ntx-na{font-size:11.5px;line-height:1.7;opacity:.8}'+
  '#nt input{display:block;width:100%;box-sizing:border-box;min-height:48px;padding:8px 10px;font:inherit;font-size:16px;letter-spacing:.02em;color:inherit;background:rgba(255,255,255,.6);border:1px solid rgba(42,37,33,.5);border-radius:0;-webkit-appearance:none;appearance:none;-webkit-user-select:text;user-select:text}'+
  '#nt .ntx-nf{margin:12px 0 0}#nt .ntx-ngo{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin:10px 0 0;font-size:15px;font-weight:500;background:var(--sumi,#3A332F);color:var(--ki,#fff)}#nt .ntx-ngo:disabled{opacity:.5}'+
  '#nt .ntx-nst{font-size:13px;line-height:1.7}#nt .ntx-nst:not(:empty){margin:8px 0 0}#nt .ntx-nn{margin:10px 0 0;font-size:11.5px;line-height:1.75;opacity:.85}#nt a{color:inherit;display:inline-block;padding:6px 0;text-underline-offset:3px}'+
  '#nt .ntx-nd{padding:16px 0 4px}#nt .ntx-nd p{font-size:14px;line-height:1.9}#nt .ntx-nd b{font-weight:500;overflow-wrap:anywhere}#nt .ntx-noff{min-height:44px;margin:8px 0 0;font-size:12.5px;text-decoration:underline;text-underline-offset:4px}'+
  '#nt .ntx-nsh{outline:none}#nt button:focus-visible,#nt a:focus-visible,#nt input:focus-visible{outline:2px solid currentColor;outline-offset:2px}'+
  '.nt-home{margin:0 auto;padding:0 16px;text-align:center;font-size:.82rem;font-weight:400;line-height:1.7;text-wrap:balance;word-break:auto-phrase}.nt-home button{min-height:44px;padding:0 6px;border:0;background:none;color:inherit;font:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:5px}';
  var root,sh,form,doneB,inp,st,go,wb={},want={},cur='',last=null,busy=false,L,t;
  function el(g,c,x){var e=document.createElement(g);if(c)e.className=c;if(x!=null)e.textContent=x;if(g==='button')e.type='button';return e;}
  function build(){
    L=lang();t=T[L];
    root=el('div');root.id='nt';root.setAttribute('aria-hidden','true');
    sh=el('div','ntx-nsh');sh.tabIndex=-1;sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label',t.h);
    var hd=el('div','ntx-nhd'),x=el('button','ntx-nx',t.x);hd.appendChild(el('p','ntx-nh',t.h));hd.appendChild(x);sh.appendChild(hd);
    form=el('form');form.noValidate=true;form.appendChild(el('p','ntx-ns',t.sub));form.appendChild(el('p','ntx-nl',t.want));
    var w=el('div','ntx-nw'),an=el('p','ntx-na',t.an);an.hidden=true;
    [['ios','iPhone'],['and','Android'],['pc',t.pc]].forEach(function(a){var b=el('button','',a[1]);wb[a[0]]=b;w.appendChild(b);b.addEventListener('click',function(){pick(a[0],!want[a[0]]);});});
    function pick(k,v){want[k]=v;wb[k].setAttribute('aria-pressed',v?'true':'false');an.hidden=!want.and;}
    var u=navigator.userAgent||'',d=/iPhone|iPad|iPod/.test(u)?'ios':/Android/.test(u)?'and':'pc';['ios','and','pc'].forEach(function(k){pick(k,k===d);});
    form.appendChild(w);form.appendChild(an);
    var lb=el('label','ntx-nl ntx-nf',t.mail);lb.htmlFor='ntMail';form.appendChild(lb);
    inp=el('input');inp.id='ntMail';inp.type='email';inp.inputMode='email';inp.autocomplete='email';inp.maxLength=254;inp.setAttribute('autocapitalize','off');inp.setAttribute('autocorrect','off');inp.spellcheck=false;inp.setAttribute('aria-describedby','ntSt');form.appendChild(inp);
    st=el('p','ntx-nst');st.id='ntSt';st.setAttribute('role','status');form.appendChild(st);
    go=el('button','ntx-ngo',t.go);go.type='submit';form.appendChild(go);
    var n=el('p','ntx-nn',t.note+' '),pv=el('a','',t.pv);pv.href='/privacy/#mail';pv.target='_blank';pv.rel='noopener';n.appendChild(pv);form.appendChild(n);
    form.addEventListener('submit',function(e){e.preventDefault();send();});sh.appendChild(form);
    doneB=el('div','ntx-nd');doneB.hidden=true;sh.appendChild(doneB);root.appendChild(sh);document.body.appendChild(root);
    x.addEventListener('click',close);root.addEventListener('click',function(e){if(e.target===root&&!inp.value)close();});
    root.addEventListener('keydown',function(e){if(e.key==='Escape')close();if(e.key==='Tab'){var f=[].filter.call(sh.querySelectorAll('button,input,a'),function(q){return q.offsetParent!==null;}),a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
    /* 下のゲームに指・キーを渡さない */
    ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','wheel','keydown','keyup','click'].forEach(function(q){root.addEventListener(q,function(e){e.stopPropagation();},{passive:true});});
    /* キーボードが出ても欄が隠れないように、見えている高さに合わせる */
    var v=window.visualViewport;if(v){var f=function(){root.style.height=v.height+'px';root.style.top=v.offsetTop+'px';};v.addEventListener('resize',f);v.addEventListener('scroll',f);f();}
  }
  function showDone(m){form.hidden=true;doneB.hidden=false;doneB.textContent='';var p=el('p');p.appendChild(el('b','',t.done));doneB.appendChild(p);if(m)doneB.appendChild(el('p','',m));doneB.appendChild(el('p','',t.dsub));
    var o=el('button','ntx-noff',t.off),s=el('p','ntx-nst');s.setAttribute('role','status');doneB.appendChild(o);doneB.appendChild(s);
    o.addEventListener('click',function(){if(busy)return;busy=true;s.textContent=t.wait;post('/api/shirase/off',{k:key()},function(ok){busy=false;if(!ok){s.textContent=t.err;return;}set('oc_nt','');doneB.textContent='';doneB.appendChild(el('p','',t.offd));label();tr('notify_off');});});}
  function post(u,b,f){var c=window.AbortController?new AbortController():null,tm=setTimeout(function(){try{c&&c.abort();}catch(e){}},10000);
    fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),signal:c?c.signal:undefined}).then(function(r){return r.json().then(function(j){clearTimeout(tm);f(r.ok&&j.ok===true,j&&j.error);});}).catch(function(){clearTimeout(tm);f(false,'net');});}
  function send(){if(busy)return;var m=inp.value;try{m=m.normalize('NFKC');}catch(e){}m=m.trim();var w=['ios','and','pc'].filter(function(k){return want[k];});
    if(!w.length){st.textContent=t.one;return;}if(!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(m)){st.textContent=t.bad;inp.focus();return;}
    busy=true;go.disabled=true;st.textContent=t.wait;
    post('/api/shirase/add',{m:m,w:w,l:L,s:cur,k:key(),v:VER},function(ok,er){busy=false;go.disabled=false;
      if(!ok){st.textContent=er==='mail'?t.bad:er==='many'?t.many:t.err;tr('notify_err',{code:String(er||'')});return;}
      set('oc_nt','1');st.textContent='';inp.value='';inp.blur();showDone(m);label();tr('notify_done',{lang:L,want:w.join('_')});});}
  function open(from){if(!root)build();cur=from==='home'?'home':'result';last=document.activeElement;if(get('oc_nt')==='1')showDone('');else{form.hidden=false;doneB.hidden=true;st.textContent='';}
    sh.scrollTop=0;root.classList.add('on');root.setAttribute('aria-hidden','false');try{sh.focus({preventScroll:true});}catch(e){}tr('notify_open',{lang:L});}
  function close(){root.classList.remove('on');root.setAttribute('aria-hidden','true');try{inp.blur();last&&last.focus({preventScroll:true});}catch(e){}}
  /* result＝結果画面の2番目の、色をつけた2段のボタン（登録ずみの人には、ふつうの線だけのボタン）。home＝全部の言語で出る（2026-12-20、作者の判断。一度、英語だけにしていた） */
  function label(){var L=lang(),q=T[L],on=get('oc_nt')==='1',l=document.querySelectorAll('[data-nt]');for(var i=0;i<l.length;i++){var b=l[i];
    if(b.getAttribute('data-nt')==='home'){var p=b.parentNode,s=p.querySelector('span');b.textContent=on?q.did:q.hb;if(s)s.textContent=on?'':q.home;b.hidden=p.hidden=false;continue;}
    b.textContent='';b.classList.add('ntx-b');b.classList.toggle('ntx-did',on);if(on)b.textContent=q.did;else{var a=el('small'),c=el('b');a.textContent=q.bs;c.textContent=q.btn;b.appendChild(a);b.appendChild(c);}b.hidden=false;}}
  function start(){var s=el('style');s.textContent=css;document.head.appendChild(s);label();
    document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-nt]');if(b){e.preventDefault();open(b.getAttribute('data-nt'));}});
    try{new MutationObserver(function(){label();if(root&&!root.classList.contains('on')){root.remove();root=null;}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});}catch(e){}}
  window.Shirase={open:open};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
}catch(e){}})();
