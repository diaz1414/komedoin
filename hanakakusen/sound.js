/* 鼻の角栓除去：音の作り直し（2026-12-05、ヘラの技術試作といっしょに。ご意見箱の整理 12-04 夜の「音」から）
   種類・道具ごとに音を分ける。音には名前（id）があり、どれも「コードで作った仮の音」と「録った音のファイル」のどちらでも鳴らせる。

   ■ 録った音に差しかえるとき（作者がスマホで録った音など）
     1. ファイルを public/hanakakusen/snd/ に置く（mp3 か m4a。tools/kakusen/snd_prep.py が、前後の無音を切って大きさをそろえた mp3 を作る）
     2. 下の FILES の、その音の所にファイル名を書く（いくつ書いてもよい。鳴らすたびに、ちがう1つをえらぶ＝同じ音のくり返しに聞こえにくい）
     3. main.js の「sound.js?v=」を1つ上げる
     ファイルが読めない・こわれているときは、コードの音のまま鳴る（止まらない）

   ■ 音の一覧（kind：shot＝1回鳴らす／loop＝動いているあいだ鳴らしつづける。loop のファイルは、同じ調子が2〜4秒つづくもの）
     nuchi  ぬちっ    ふつうの角栓が出た（プッシャー・ヘラ）。押しているあいだの小さな「ぬち」も同じ音を小さく
     nyuru  にゅるる  白くてやわらかい角栓が出ているあいだ（loop）
     nupo   にゅぽっ  白くてやわらかい角栓が、出きった
     puchi  ぷちっ    硬い角栓・大物が出た
     putsu  ぷつっ    ピンセットで根元まで抜けた
     peri   ぺりぺり  パックをはがしているあいだ（loop。コードの音は、細かい粒をはがす速さで鳴らす）
     nuruu  ぬるーっ  ヘラをすべらせているあいだ（loop）
     jii    ジー      振動（ウォーターピーリング）のあいだ（loop）
     suu    すーっ    吸引器を当てているあいだ（loop。12-07）
     zubo   ずぼぼ    吸引器で粉瘤の中身を吸っているあいだ（loop。12-22）

   どの音も out（main.js の AU.out＝音の大きさのつまみ）を通す。直接スピーカーにつながない */
export const FILES={nuchi:[],nyuru:[],nupo:[],puchi:[],putsu:[],peri:[],nuruu:[],jii:[],suu:[],zubo:[]};
const KIND={nuchi:'shot',nupo:'shot',puchi:'shot',putsu:'shot',nyuru:'loop',peri:'loop',nuruu:'loop',jii:'loop',suu:'loop',zubo:'loop'};
/* ファイルの音の大きさ（録った音が大きい・小さいとき、ここで合わせる。1＝そのまま） */
export const FILE_GAIN={nuchi:1,nyuru:1,nupo:1,puchi:1,putsu:1,peri:1,nuruu:1,jii:1,suu:1,zubo:1};

export function createSounds({base='./snd/',on=()=>true}={}){
  let C=null,out=null,nb=null,pb=null,L={},last={},raw={},bufs={},gen=0,pt=0,pacc=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+(b-a)*Math.random();
  /* 雑音（白・ピンク寄り）。2秒ぶん作って、くり返す */
  function noise(){if(nb)return nb;const n=C.sampleRate*2,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return nb=b;}
  function pink(){if(pb)return pb;const n=C.sampleRate*2,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b0=.99765*b0+w*.099046;b1=.963*b1+w*.2965164;b2=.57*b2+w*1.0526913;d[i]=(b0+b1+b2+w*.1848)*.22;}
    /* つなぎ目でプチッと鳴らないように、はしを 30ms 重ねてなじませる */
    const f=Math.floor(C.sampleRate*.03);for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k);}return pb=b;}
  const src=(buf,loop)=>{const s=C.createBufferSource();s.buffer=buf;s.loop=!!loop;if(loop)s.loopStart=0;return s;};
  const filt=(type,f,q)=>{const x=C.createBiquadFilter();x.type=type;x.frequency.value=f;if(q!=null)x.Q.value=q;return x;};
  const gain=v=>{const g=C.createGain();g.gain.value=v;return g;};
  /* 1回の音の形：a 秒で立ち上がり、d 秒で消える */
  const env=(g,t,peak,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
  const burst=(t,dur,chain,peak,a,d,off)=>{const s=src(noise()),g=gain(0);let n=s;for(const f of chain){n.connect(f);n=f;}n.connect(g).connect(out);env(g,t,peak,a,d);s.start(t,off==null?Math.random()*1.5:off,dur+.02);s.stop(t+dur+.03);};
  const tone=(t,type,f0,f1,ft,peak,a,d)=>{const o=C.createOscillator(),g=gain(0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+ft);o.connect(g).connect(out);env(g,t,peak,a,d);o.start(t);o.stop(t+a+d+.02);};

  /* ===== コードで作った仮の音（1回の音）。v＝大きさ 0〜1、r＝高さの倍（鳴らすたびに少し変える） ===== */
  const SHOT={
    /* ぬちっ：ねばったものがはなれる。こもった低い「ぬ」のすぐあとに、しめった短い「ちっ」 */
    nuchi(t,v,r){const f=filt('bandpass',700*r,1.1);f.frequency.setValueAtTime(480*r,t);f.frequency.exponentialRampToValueAtTime(1500*r,t+.024);
      burst(t,.06,[filt('lowpass',600*r,.7)],.42*v,.004,.035);burst(t+.012,.05,[f],.3*v,.003,.03);tone(t,'sine',185*r,100*r,.055,.26*v,.006,.06);},
    /* にゅぽっ：やわらかいものが抜けきる。下から上がる、小さな泡のような音 */
    nupo(t,v,r){tone(t,'sine',150*r,330*r,.07,.26*v,.01,.11);burst(t,.06,[filt('lowpass',850*r,.9)],.2*v,.006,.045);},
    /* ぷちっ：かたい粒がはじける。高くて短い */
    puchi(t,v,r){tone(t,'sine',1150*r,420*r,.022,.2*v,.0015,.032);burst(t,.02,[filt('highpass',2000,.7),filt('lowpass',6000,.7)],.11*v,.001,.012);tone(t+.004,'triangle',500*r,230*r,.03,.15*v,.002,.04);},
    /* ぷつっ：毛を抜くような、にぶい短い音 */
    putsu(t,v,r){burst(t,.03,[filt('lowpass',1500*r,.8)],.42*v,.0015,.016);tone(t,'sine',400*r,150*r,.04,.26*v,.002,.045);},
  };
  /* パックをはがす細かい粒（ぺり）。1つは 6〜14ms */
  function grain(t,v){const d=rnd(.006,.014),f=filt('bandpass',rnd(2600,6200),rnd(2,4.5));burst(t,d,[filt('highpass',1900,.7),f],rnd(.12,.34)*v,.001,d);}

  /* ===== 鳴らしつづける音（loop）：音の仕組みを作ったときに、大きさ 0 で流しておき、level() で大きさを上げ下げする ===== */
  function buildLoops(){L={};
    /* にゅるる：雑音を、ゆれる山（700Hz のまわりを 1秒に6回ゆらす）に通す。口の中で「にゅ・る・る」と言う感じ */
    {const s=src(noise(),true),bp=filt('bandpass',720,4.2),lp=filt('lowpass',2100,.6),g=gain(0),lf=C.createOscillator(),lg=gain(310),l2=C.createOscillator(),g2=gain(90);
      lf.frequency.value=6.2;l2.frequency.value=2.3;lf.connect(lg).connect(bp.frequency);l2.connect(g2).connect(bp.frequency);s.connect(bp).connect(lp).connect(g).connect(out);s.start();lf.start();l2.start();L.nyuru={g,k:.5,rate:[lf.frequency,6.2]};}
    /* ぬるーっ：こもった低い雑音（ぬめり）に、ゆっくりゆれる中くらいの高さを少し。金属の刃が、ぬれた肌をすべる */
    {const s=src(pink(),true),lp=filt('lowpass',430,1.1),bp=filt('bandpass',980,2.2),g=gain(0),gb=gain(.32),lf=C.createOscillator(),lg=gain(120);
      lf.frequency.value=.8;lf.connect(lg).connect(bp.frequency);s.connect(lp).connect(g);s.connect(bp).connect(gb).connect(g);g.connect(out);s.start();lf.start();L.nuruu={g,k:.1,tone:[lp.frequency,430]};}
    /* ジー：小さな機械のうなり（のこぎり波を高い所だけ通す）＋水がはじける細かい音。肌に当てているあいだは、水の音が増える */
    {const o=C.createOscillator(),o2=C.createOscillator(),hp=filt('highpass',700,.7),bp=filt('bandpass',2000,2),g=gain(0),go=gain(.6),s=src(noise(),true),sh=filt('highpass',2600,.7),sl=filt('lowpass',7000,.7),gs=gain(.0),am=C.createOscillator(),ag=gain(.5),gm=gain(.5);
      o.type='sawtooth';o.frequency.value=196;o2.type='square';o2.frequency.value=392.7;am.type='square';am.frequency.value=98;
      o.connect(hp);o2.connect(hp);hp.connect(bp).connect(go).connect(g);am.connect(ag).connect(gm.gain);s.connect(sh).connect(sl).connect(gm).connect(gs).connect(g);g.connect(out);o.start();o2.start();s.start();am.start();L.jii={g,k:.06,wet:gs};}
    /* すーっ（吸引器、12-07）：空気を吸う、こもった「すー」（雑音を中くらいの高さの山に通す）＋ごく小さい低いうなり（小さなポンプ）。よく吸えているほど、山が高くなる（x） */
    {const s=src(pink(),true),bp=filt('bandpass',560,1.3),hp=filt('highpass',240,.7),g=gain(0),o=C.createOscillator(),go=gain(.05),ol=filt('lowpass',300,.7);
      o.type='triangle';o.frequency.value=92;s.connect(bp).connect(hp).connect(g);o.connect(ol).connect(go).connect(g);g.connect(out);s.start();o.start();L.suu={g,k:.085,tone:[bp.frequency,560],hum:[o.frequency,92,go.gain,.05],bq:bp.Q};}   /* hum・bq：特大・最強の「低く太い」（level の w。2026-12-09） */
    /* ずぼぼ（粉瘤の中身を吸う、2026-12-22）：ねばったものと空気がまじって吸われる音。こもった雑音を、1秒に約11回の「ぼ」で区切る（ふた山を重ねて、間をそろえすぎない）＋同じ区切りの低い音 */
    if(window.CYSUCK_OK){const s=src(noise(),true),lp=filt('lowpass',1100,.7),bp=filt('bandpass',330,1.5),am=gain(.42),g=gain(0),lf=C.createOscillator(),l2=C.createOscillator(),a1=gain(.38),a2=gain(.2),o=C.createOscillator(),go=gain(.3),fm=gain(120);
      lf.frequency.value=11;l2.frequency.value=4.3;o.type='sine';o.frequency.value=96;lf.connect(a1).connect(am.gain);l2.connect(a2).connect(am.gain);lf.connect(fm).connect(bp.frequency);
      s.connect(lp).connect(bp).connect(am);o.connect(go).connect(am);am.connect(g).connect(out);s.start();lf.start();l2.start();o.start();L.zubo={g,k:.34,rate:[lf.frequency,11]};}
    /* ぺりぺりの下地：ごく小さい、かわいた高い雑音（粒のあいだをつなぐ） */
    {const s=src(noise(),true),hp=filt('highpass',2400,.7),lp=filt('lowpass',7000,.7),g=gain(0);s.connect(hp).connect(lp).connect(g).connect(out);s.start();L.peri={g,k:.05};}}

  /* ===== 録った音のファイル ===== */
  /* mp3 は前後に少し無音がつく。くり返す音は、音のある所だけをくり返す（つなぎ目に間があかないように） */
  const edges=b=>{const d=b.getChannelData(0);let a=0,e=d.length-1;while(a<e&&Math.abs(d[a])<2e-4)a++;while(e>a&&Math.abs(d[e])<2e-4)e--;return e-a>b.sampleRate*.2?[a/b.sampleRate,(e+1)/b.sampleRate]:[0,b.duration];};
  function loadFiles(){const my=gen;for(const id in FILES){const list=FILES[id]||[];if(!list.length)continue;bufs[id]=[];
      list.forEach((name,i)=>{const dec=ab=>C.decodeAudioData(ab.slice(0)).then(b=>{if(my!==gen)return;bufs[id][i]=b;if(KIND[id]==='loop'&&!L[id+'_f']){const s=src(b,true),g=gain(0),ed=edges(b);s.loopStart=ed[0];s.loopEnd=ed[1];s.connect(g).connect(out);s.start(0,ed[0]);L[id+'_f']={g,k:FILE_GAIN[id]||1};}}).catch(()=>{});
        if(raw[name]){dec(raw[name]);return;}fetch(base+name).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(ab=>{raw[name]=ab;if(my===gen)dec(ab);}).catch(()=>{});});}}
  const fileBuf=id=>{const l=(bufs[id]||[]).filter(Boolean);if(!l.length)return null;let i=Math.floor(Math.random()*l.length);if(l.length>1&&i===last[id+'_i'])i=(i+1)%l.length;last[id+'_i']=i;return l[i];};

  /* 音の仕組みを作った・作り直したとき（main.js の audioOn から）。C＝AudioContext、o＝音の大きさのつまみ（AU.out） */
  function build(ctx,o){C=ctx;out=o;nb=null;pb=null;bufs={};gen++;last={};pt=0;pacc=0;try{buildLoops();}catch(e){L={};}try{loadFiles();}catch(e){}}
  /* 1回鳴らす。v＝大きさ 0〜1、gap＝同じ音を続けて鳴らさない間（秒） */
  function shot(id,v=1,gap=.03){if(!C||!on()||v<=.001)return;const t=C.currentTime;if(last[id]&&t-last[id]<gap)return;last[id]=t;
    try{const b=fileBuf(id);if(b){const s=src(b),g=gain(clamp(v,0,1.5)*(FILE_GAIN[id]||1));s.playbackRate.value=rnd(.94,1.06);s.connect(g).connect(out);s.start(t);return;}
      const f=SHOT[id];if(f)f(t+.001,v,rnd(.9,1.12));}catch(e){}}
  /* 鳴らしつづける音の大きさ（0＝止める〜1）。x＝音ごとのおまけ（jii＝肌に当てているか 0〜1、nyuru＝速さ、nuruu＝押しつけ） */
  /* w＝音の低さ・太さ（0〜1。吸引器の特大・最強だけ。0 なら前と同じ） */
  function level(id,v,x=0,w=0){if(!C)return;const t=C.currentTime,a=on()?clamp(v,0,1):0,f=L[id+'_f'],s=L[id];
    try{if(f){f.g.gain.setTargetAtTime(a*f.k,t,.045);if(s)s.g.gain.setTargetAtTime(0,t,.03);return;}if(!s)return;s.g.gain.setTargetAtTime(a*s.k,t,a>0?.04:.07);
      if(s.wet)s.wet.gain.setTargetAtTime(.2+1.0*clamp(x,0,1),t,.05);if(s.rate)s.rate[0].setTargetAtTime(s.rate[1]*(1+.5*clamp(x,0,1)),t,.1);if(s.tone)s.tone[0].setTargetAtTime(s.tone[1]*(1+.7*clamp(x,0,1))*(1-.45*clamp(w,0,1)),t,.08);
      if(s.hum){const k=clamp(w,0,1);s.hum[0].setTargetAtTime(s.hum[1]*(1-.32*k),t,.1);s.hum[2].setTargetAtTime(s.hum[3]*(1+7*k),t,.08);s.bq.setTargetAtTime(1.3*(1-.5*k),t,.1);}}catch(e){}}
  /* パックをはがす：v＝はがす速さ 0〜9（毎コマよぶ）。ファイルがあればそれを、なければ細かい粒を速さに合わせて */
  function peel(v){if(!C)return;const t=C.currentTime,k=on()?clamp(v/9,0,1):0;if(L.peri_f){level('peri',k);return;}level('peri',k>0?.35+.65*k:0);
    const dt=Math.min(.1,Math.max(0,t-pt));pt=t;if(k<=0){pacc=0;return;}pacc+=dt*(12+k*58);let n=0;while(pacc>=1&&n<6){pacc-=rnd(.6,1.5);n++;try{grain(t+Math.random()*.02,.5+.5*k);}catch(e){}}}
  /* ぜんぶ止める（鳴らしつづける音） */
  function quiet(){for(const id of ['nyuru','nuruu','jii','peri','suu','zubo'])level(id,0);pacc=0;}
  return {build,shot,level,peel,quiet,KIND,get ready(){return !!C;},get loops(){return L;}};
}
