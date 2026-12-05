/* ================= THE IPHONE APP (Capacitor) =================
   Everything here only does something inside the app (BF_APP), except vibration, which also works
   in Android browsers. Native features go through Capacitor's plugins (window.Capacitor.Plugins):
   - daily reminder (local notification at a time the user picks; at most 1 a day, none once the
     day's goal is done) - vibration on right / wrong / taps - swipe from the left edge to go back
   - links open in an in-app browser - share images with the system share sheet
   - "airplane mode" note when offline - the save is mirrored to native storage
   - asks before anything is first sent to the AI (App Store rule 5.1.2(i))
   - the class / paid-plan test screens are off (the App Store version is free for now) */
function nat(name){try{var p=window.Capacitor&&window.Capacitor.Plugins;return (p&&p[name])||null;}catch(e){return null;}}
/* 自作のネイティブ機能 (WidgetBridge / LiveActivity) は window.Capacitor.Plugins に載らないことがあるので、ブリッジを直接呼ぶ */
function ownCall(name,method,arg){
  try{var C=window.Capacitor;if(C&&typeof C.nativePromise==='function')return Promise.resolve(C.nativePromise(name,method,arg||{}));}catch(e){return Promise.reject(e);}
  return Promise.reject(new Error('bridge missing'));
}
function natCall(name,method,arg){
  var p=nat(name);if(!p||typeof p[method]!=='function')return Promise.reject(new Error('unavailable'));
  try{return Promise.resolve(p[method](arg));}catch(e){return Promise.reject(e);}
}

/* ---- settings that belong to this device (not synced) ---- */
var DEV_KEY='babelflight.device';
function devSet(){
  var d={vib:true,rem:false,remT:'19:00'};
  try{var v=JSON.parse(localStorage.getItem(DEV_KEY)||'null');if(v&&typeof v==='object'){
    if(typeof v.vib==='boolean')d.vib=v.vib;if(typeof v.rem==='boolean')d.rem=v.rem;
    if(typeof v.remT==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.remT))d.remT=v.remT;}}catch(e){}
  return d;
}
function devPut(d){try{localStorage.setItem(DEV_KEY,JSON.stringify(d));}catch(e){}natMirrorSoon();}

/* ---- vibration ---- */
var VIB_WEB=false;
try{VIB_WEB=!BF_APP&&typeof navigator.vibrate==='function'&&/Android/i.test(navigator.userAgent||'');}catch(e){}
/* iPhone: the Haptics plugin is called through the native bridge directly. window.Capacitor.Plugins only
   lists plugins the web page has registered, and this page never registers Haptics, so the old check
   (nat('Haptics')) was false and every buzz was silently skipped. */
function vibOK(){return BF_APP?true:VIB_WEB;}
function hapCall(method,arg){
  return ownCall('Haptics',method,arg).catch(function(){return natCall('Haptics',method,arg);});
}
function hapt(kind){
  if(!vibOK()||!devSet().vib)return;
  if(BF_APP){
    var p;
    if(kind==='ok')p=hapCall('notification',{type:'SUCCESS'});
    else if(kind==='ng')p=hapCall('notification',{type:'ERROR'});
    else if(kind==='big')p=hapCall('impact',{style:'HEAVY'});
    else p=hapCall('impact',{style:'LIGHT'});
    p.catch(function(){});
    return;
  }
  try{navigator.vibrate(kind==='ok'?18:kind==='ng'?[30,40,30]:kind==='big'?[20,40,70]:8);}catch(e){}
}
(function(){
  var g=fxGood,b=fxBad,c=confetti,t=tapTick;
  fxGood=function(){hapt('ok');return g.apply(this,arguments);};
  fxBad=function(){hapt('ng');return b.apply(this,arguments);};
  confetti=function(){hapt('big');return c.apply(this,arguments);};
  tapTick=function(){if(save.tap)hapt('tap');return t.apply(this,arguments);};
})();
/* the 振動 row in 学習の設定 (only where the device can vibrate) */
function vibRowHTML(){
  if(!vibOK())return '';
  var on=devSet().vib;
  return '<div class="set-row"><span>振動</span><button class="ghost" type="button" data-toggle-vib aria-pressed="'+on+'">'+(on?'ON':'OFF')+'</button>'+
    '<button class="ghost" type="button" data-vib-test>テスト</button><span id="vibTestOut" style="font-size:12px;opacity:.75"></span></div>';
}
/* 振動テスト: 結果（成功か、どんなエラーか）を設定の行に出す。原因の切り分け用 */
function vibTestRun(){
  var out=document.getElementById('vibTestOut');if(!out)return;
  var C=window.Capacitor;
  var info='ブリッジ:'+(C&&typeof C.nativePromise==='function'?'あり':'なし')+' / 振動設定:'+(devSet().vib?'ON':'OFF');
  /* 試すパターン。[方式, 引数, 何ms後に鳴らすか] を並べたもの。1つずつ順に鳴らす */
  var I=function(st){return ['impact',{style:st}];};
  var V=function(ms){return ['vibrate',{duration:ms}];};
  var pats=[
    {n:'強衝撃',c:[I('HEAVY').concat(0)]},
    {n:'強衝撃3連',c:[I('HEAVY').concat(0),I('HEAVY').concat(130),I('HEAVY').concat(260)]},
    {n:'中衝撃3連',c:[I('MEDIUM').concat(0),I('MEDIUM').concat(130),I('MEDIUM').concat(260)]},
    {n:'弱衝撃3連',c:[I('LIGHT').concat(0),I('LIGHT').concat(130),I('LIGHT').concat(260)]},
    {n:'選択3連',c:[['selectionChanged',{},0],['selectionChanged',{},130],['selectionChanged',{},260]]},
    {n:'成功通知',c:[['notification',{type:'SUCCESS'},0]]},
    {n:'失敗通知',c:[['notification',{type:'ERROR'},0]]},
    {n:'長振動',c:[V(400).concat(0)]},
    {n:'振動2回',c:[V(150).concat(0),V(150).concat(300)]},
    {n:'振動3回',c:[V(150).concat(0),V(150).concat(300),V(150).concat(600)]},
    {n:'振動ブブブ',c:[V(200).concat(0),V(200).concat(120),V(200).concat(240),V(200).concat(360)]}
  ];
  var log=[];
  out.textContent='テスト中…';
  pats.reduce(function(p,pat){
    return p.then(function(){
      var ok=true,err='';
      var calls=pat.c.map(function(c){
        return new Promise(function(res){setTimeout(res,c[2]);}).then(function(){
          return ownCall('Haptics',c[0],c[1]).catch(function(e){ok=false;err=(e&&(e.message||e.errorMessage))||String(e);});
        });
      });
      return Promise.all(calls).then(function(){log.push(pat.n+(ok?'○':'×('+err+')'));return new Promise(function(r){setTimeout(r,900);});});
    });
  },Promise.resolve()).then(function(){out.textContent=log.join(' ')+' ('+info+')';});
}

/* ---- AI: ask once before anything is sent (shown on the first AI use in the app) ---- */
var AI_OK_KEY='babelflight.aiok';
function aiConsented(){try{return localStorage.getItem(AI_OK_KEY)==='1';}catch(e){return false;}}
var AIC={wait:null};
function aiConsentAsk(){
  if(AIC.wait){if(document.querySelector('.aic-sheet'))return AIC.wait.p;aiConsentDone(false);}
  var w={};w.p=new Promise(function(res){w.res=res;});AIC.wait=w;
  $('sheetHost').innerHTML='<div class="sheet aic-sheet" role="alertdialog" aria-label="AIに送る内容"><div class="sheet-in">'+
    '<h3>AIに送る内容の確認</h3>'+
    '<p class="dim acct-lead">「AIに質問」「AI管制官」「AIの例文練習」では、答えを作るために次の内容を <b>Anthropic社のAI「Claude」</b> に送ります。</p>'+
    '<ul class="aic-list"><li>あなたが書いた質問・返事の文章</li><li>学習中のフレーズとその意味</li></ul>'+
    '<p class="dim acct-lead">名前・メールアドレス・ユーザーIDは送りません。送った文章はこのアプリのサーバーには保存しません。文章に住所や学校名などの個人情報は書かないでね。</p>'+
    '<a class="acct-pp" href="'+bfSiteUrl('/privacy')+'" target="_blank" rel="noopener">プライバシーポリシーを見る</a>'+
    '<button class="go" type="button" data-aic="yes">同意して使う</button>'+
    '<button class="ghost" type="button" data-aic="no">やめる</button></div></div>';
  return w.p;
}
function aiConsentDone(ok){
  var w=AIC.wait;AIC.wait=null;
  if(ok){try{localStorage.setItem(AI_OK_KEY,'1');}catch(e){}natMirrorSoon();}
  var s=document.querySelector('.aic-sheet');if(s)$('sheetHost').innerHTML='';
  if(w)w.res(!!ok);
}

/* ---- daily reminder (local notification; nothing goes through a server) ---- */
var REM_BASE=4100,REM_DAYS=14;
var REM_LINES=[
  function(){return 'Babel Flight便、まもなく搭乗開始です。今日のレッスンで'+LANGS[save.lang].name+'を一歩すすめよう。';},
  function(i){var s=streakNow();return i===0&&s>0&&save.lastDay!==dayStr()?'機長よりお知らせします。連続'+(s+1)+'日目のフライトの準備が整いました。':'機長よりお知らせします。本日のフライトの準備が整いました。';},
  function(){return '搭乗手続きのお時間です。3分のレッスンからどうぞ。';},
  function(i){var r=i===0?Math.max(1,save.goal-todayCount()):save.goal;return '本日の目標まで、あと'+r+'レッスン。ゲートでお待ちしています。';}
];
var REM={busy:false,again:false,timer:0,denied:false};
function remIds(){var a=[];for(var i=0;i<REM_DAYS;i++)a.push({id:REM_BASE+i});return a;}
/* ---- ホーム画面のウィジェット (iOS): 3行だけ App Group に置く。表示の言葉は今の表示言語で作る ---- */
function widgetPush(){
  if(!BF_APP)return;
  try{
    var s=streakNow(),t=todayCount(),due=dueList(save.lang).length;
    var LGw=LANGS[save.lang]||{};
    /* ランク（RANKS と同じ区切り）：今のランクの始まりと、次のランクの始まりのマイル数 */
    var mi=Math.max(0,Math.round(+save.miles||0)),cur=RANKS[0],nxt=null;
    for(var ri=0;ri<RANKS.length;ri++){if(mi>=RANKS[ri][2]){cur=RANKS[ri];nxt=RANKS[ri+1]||null;}}
    ownCall('WidgetBridge','setSummary',{
      line1:'Babel Flight',
      line2:uiF('連続{0}日',[s]),
      line3:uiF('今日 {0}/{1}レッスン',[t,save.goal])+(due?' ・ '+uiF('復習 {0}フレーズ',[due]):''),
      streak:s,done:t,goal:save.goal,reviews:due,dest:LGw.city||'',rankEn:cur[1],miles:mi,milesFrom:cur[2],milesTo:nxt?nxt[2]:0,flights:Math.max(0,Math.round(+save.flights||0))
    }).catch(function(){});
  }catch(e){}
}
/* ---- Dynamic Island / ロック画面 (iOS 16.2+): レッスン中だけ表示。対応していない端末では何もしない ---- */
var LIVE={on:false};
function liveState(){
  var n=F&&F.queue?F.queue.length:0,LG=F?LANGS[F.lang]:null;
  return {done:F?Math.min(F.idx,n):0,goal:Math.max(1,n),dest:LG?LG.city:'',phase:F?(MODE_TITLE[F.mode]||'レッスン'):'',hit:false,mi:Math.max(0,Math.round(+save.miles||0))};
}
function liveStart(){
  if(!BF_APP)return;
  ownCall('LiveActivity','start',liveState()).then(function(r){LIVE.on=!!(r&&r.started);}).catch(function(){LIVE.on=false;});
}
/* 起動時: 前のレッスンで出たままになっている Dynamic Island を消す */
function liveClearLeft(){if(BF_APP)ownCall('LiveActivity','end',{}).catch(function(){});}
function liveUpdate(){if(LIVE.on)ownCall('LiveActivity','update',liveState()).catch(function(){});}
function liveEnd(delay){if(!LIVE.on)return;LIVE.on=false;setTimeout(function(){ownCall('LiveActivity','end',{}).catch(function(){});},delay||0);}
function remSchedule(){
  if(!BF_APP||!nat('LocalNotifications'))return Promise.resolve();
  widgetPush();
  if(REM.busy){REM.again=true;return Promise.resolve();}
  REM.busy=true;
  var d=devSet();
  return natCall('LocalNotifications','cancel',{notifications:remIds()}).catch(function(){}).then(function(){
    if(!d.rem||!save.onboarded)return;
    var hm=d.remT.split(':'),now=new Date(),list=[];
    for(var i=0;i<REM_DAYS;i++){
      var at=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,+hm[0],+hm[1],0,0);
      if(at.getTime()<=now.getTime()+60000)continue;
      if(i===0&&todayCount()>=save.goal)continue;   /* today's goal is done: no reminder today */
      /* today's notice names the reviews waiting (復習の時期): the one notice a day stays, only its words change */
      var dn=i===0?dueList(save.lang).length:0;
      list.push({id:REM_BASE+i,title:T('✈️ 搭乗のご案内'),body:T(dn>0?'復習の時期のフレーズが'+dn+'個たまっています。搭乗前にひと回しして、記憶を新しくしよう。':REM_LINES[(at.getDate()+i)%REM_LINES.length](i)),
        schedule:{at:at,allowWhileIdle:true},extra:{kind:'daily'}});
    }
    if(list.length)return natCall('LocalNotifications','schedule',{notifications:list});
  }).catch(function(){}).then(function(){REM.busy=false;if(REM.again){REM.again=false;remSchedule();}});
}
function remSoon(){clearTimeout(REM.timer);REM.timer=setTimeout(remSchedule,1500);}
function remTurnOn(){
  natCall('LocalNotifications','requestPermissions').then(function(r){
    var ok=r&&r.display==='granted';REM.denied=!ok;
    var d=devSet();d.rem=ok;devPut(d);
    if(ok)remSchedule();
    if(view==='record')render();
  },function(){REM.denied=true;if(view==='record')render();});
}
function remCheckPermission(){
  natCall('LocalNotifications','checkPermissions').then(function(r){
    var ok=r&&r.display==='granted';
    if(!ok&&devSet().rem){var d=devSet();d.rem=false;devPut(d);REM.denied=r&&r.display==='denied';if(view==='record')render();}
  },function(){});
}

/* ---- the App card on 記録 (takes the place of the website's "add to home screen" card) ---- */
function appCardHTML(){
  var d=devSet(),canRem=!!nat('LocalNotifications');
  var h='<section class="card app-card"><div class="card-h"><h2>App</h2><span class="lbl">この端末の設定</span></div>';
  if(canRem){
    h+='<div class="set-row"><span>毎日のリマインド<br><small class="dim">1日1回まで。その日の目標を達成した日は届きません</small></span>'+
       '<button class="ghost" type="button" data-rem-toggle aria-pressed="'+d.rem+'">'+(d.rem?'ON':'OFF')+'</button></div>';
    if(d.rem)h+='<label class="set-row app-time"><span>届く時間</span><input id="remTime" type="time" step="300" value="'+d.remT+'"></label>';
    if(REM.denied)h+='<p class="acct-msg" role="status">通知がオフになっています。iPhoneの「設定」→「Babel Flight」→「通知」から許可してね。</p>';
  }
  return h+'</section>';
}

/* ---- swipe from the left edge = back (like other iPhone apps) ---- */
var SWB={x:0,y:0,on:false,el:null};
function swbTarget(){
  var sh=document.querySelector('#sheetHost .sheet');
  if(sh){if(sh.classList.contains('lesson-sheet'))return null;return sh.querySelector('[data-close-sheet],[data-abort-no],[data-aic="no"]');}
  var sel=['[data-abort]','[data-sc-end]','[data-atc-back]','[data-role-back]','[data-ai-drill-close]','[data-picker-close]','[data-ob-back]'];
  for(var i=0;i<sel.length;i++){
    var b=document.querySelector('#main '+sel[i]);
    if(b&&!b.disabled&&b.offsetParent!==null)return b;
  }
  return null;
}
function swbArrow(){
  if(SWB.el)return SWB.el;
  var e=document.createElement('div');e.className='swb';e.setAttribute('aria-hidden','true');
  e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  document.body.appendChild(e);SWB.el=e;return e;
}
function swbEnd(){SWB.on=false;if(SWB.el){SWB.el.classList.remove('show','go');SWB.el.style.transform='';}}

/* ---- keep a copy of the save in native storage (iOS may clear web storage when space runs low) ---- */
var NAT_KEYS=[KEY,BF_TOK_KEY,'babelflight.acct','babelflight.vid',DEV_KEY,'babelflight.aiok','babelflight.shareName'];
var natMirrorT=0;
function natMirror(){
  if(!BF_APP||!nat('Preferences'))return;
  NAT_KEYS.forEach(function(k){
    var v=null;try{v=localStorage.getItem(k);}catch(e){}
    (v===null?natCall('Preferences','remove',{key:k}):natCall('Preferences','set',{key:k,value:v})).catch(function(){});
  });
}
function natMirrorSoon(){if(!BF_APP)return;clearTimeout(natMirrorT);natMirrorT=setTimeout(natMirror,800);}
function natRestore(){
  /* web storage came back empty but the native copy has progress: put it back and reload once */
  var has=false;try{has=!!localStorage.getItem(KEY);}catch(e){}
  if(has||!nat('Preferences'))return Promise.resolve(false);
  return natCall('Preferences','get',{key:KEY}).then(function(r){
    if(!r||!r.value)return false;
    return Promise.all(NAT_KEYS.map(function(k){return natCall('Preferences','get',{key:k}).then(function(x){
      if(x&&typeof x.value==='string'){try{localStorage.setItem(k,x.value);}catch(e){}}},function(){});})).then(function(){
      try{if(sessionStorage.getItem('bf.restored'))return false;sessionStorage.setItem('bf.restored','1');}catch(e){}
      location.reload();return true;
    });
  },function(){return false;});
}

/* ---- offline note ---- */
function offlineSync(){
  var off=false;try{off=navigator.onLine===false;}catch(e){}
  var el=$('offNote');
  if(off&&!el){
    el=document.createElement('div');el.id='offNote';el.className='off-note';el.setAttribute('role','status');
    el.innerHTML='<b>✈ 機内モードで飛行中</b><span>レッスンと復習はこのまま続けられます。AIと記録の同期は、電波が戻ったら動きます。</span>';
    document.body.appendChild(el);
  }else if(!off&&el)el.remove();
}

/* ---- status bar text colour follows the app's light / dark theme ---- */
function natStatusBar(){
  if(!nat('StatusBar'))return;
  var t=rootEl.getAttribute('data-theme'),dark=t?t==='dark':!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  natCall('StatusBar','setStyle',{style:dark?'DARK':'LIGHT'}).catch(function(){});
}

/* ---- share images through the system share sheet ---- */
function natShareImage(){
  var f=SHR&&SHR.file;if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){
    var b64=String(rd.result||'').split(',')[1]||'';
    natCall('Filesystem','writeFile',{path:'babel-flight-share.png',data:b64,directory:'CACHE'}).then(function(w){
      return natCall('Share','share',{title:'Babel Flight',files:[w.uri]});
    }).catch(function(){});
  };
  rd.readAsDataURL(f);
}

if(BF_APP){
  /* paid-plan previews stay on the website's test account; the App Store version is the free app */
  cabinTester=function(){return false;};
  try{applyCabin();}catch(e){}
  pwaCardHTML=appCardHTML;
  if(nat('Share')&&nat('Filesystem'))shrCanFiles=function(){return true;};

  (function(){
    var a0=applyTheme;applyTheme=function(){var r=a0.apply(this,arguments);natStatusBar();return r;};
    var remKey='';
    var p0=persistLocal;persistLocal=function(){
      var r=p0.apply(this,arguments);natMirrorSoon();
      var k=[todayCount()>=save.goal,save.onboarded,save.lang,dayStr()].join('|');if(k!==remKey){remKey=k;remSoon();}
      return r;
    };
    var c0=closeSheet;closeSheet=function(){var r=c0.apply(this,arguments);if(AIC.wait)aiConsentDone(false);return r;};
    var t0=bfSetToken;bfSetToken=function(){var r=t0.apply(this,arguments);natMirrorSoon();return r;};
  })();
  try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',natStatusBar);}catch(e){}

  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest&&e.target.closest('a[href],[data-shr="img"]');if(!t)return;
    if(t.hasAttribute('data-shr')){e.preventDefault();e.stopPropagation();natShareImage();return;}
    var href=t.getAttribute('href')||'';
    if(/^https?:\/\//i.test(href)){
      e.preventDefault();
      natCall('Browser','open',{url:href,presentationStyle:'popover'}).catch(function(){try{window.open(href,'_blank');}catch(x){}});
    }
  },true);

  document.addEventListener('touchstart',function(e){
    var p=e.touches&&e.touches[0];if(!p||e.touches.length>1){SWB.on=false;return;}
    SWB.on=p.clientX<24;SWB.x=p.clientX;SWB.y=p.clientY;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!SWB.on)return;var p=e.touches[0],dx=p.clientX-SWB.x,dy=Math.abs(p.clientY-SWB.y);
    if(dy>60&&dy>dx){swbEnd();return;}
    if(dx>12&&swbTarget()){var a=swbArrow();a.classList.add('show');a.classList.toggle('go',dx>90);a.style.transform='translate('+Math.min(dx,120)*0.5+'px,'+p.clientY+'px)';}
  },{passive:true});
  document.addEventListener('touchend',function(e){
    if(!SWB.on)return;var p=e.changedTouches&&e.changedTouches[0],dx=p?p.clientX-SWB.x:0,dy=p?Math.abs(p.clientY-SWB.y):0;
    swbEnd();
    if(dx>90&&dy<70){var b=swbTarget();if(b)b.click();}
  },{passive:true});
  document.addEventListener('touchcancel',swbEnd,{passive:true});

  window.addEventListener('online',offlineSync);window.addEventListener('offline',offlineSync);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){natMirror();return;}
    offlineSync();remCheckPermission();remSchedule();
  });
  var bootNat=function(){
    natRestore().then(function(reloading){
      if(reloading)return;
      offlineSync();natStatusBar();remCheckPermission();remSchedule();natMirrorSoon();liveClearLeft();
      natCall('SplashScreen','hide',{fadeOutDuration:250}).catch(function(){});
    });
  };
  setTimeout(bootNat,0);
}

document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest&&e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-aic')){aiConsentDone(t.getAttribute('data-aic')==='yes');return;}
  if(t.hasAttribute('data-vib-test')){vibTestRun();return;}
  if(t.hasAttribute('data-toggle-vib')){var d=devSet();d.vib=!d.vib;devPut(d);if(d.vib)hapt('tap');render();return;}
  if(t.hasAttribute('data-rem-toggle')){
    var r=devSet();
    if(r.rem){r.rem=false;devPut(r);remSchedule();render();}
    else remTurnOn();
    return;
  }
});
document.addEventListener('change',function(e){
  if(e.target&&e.target.id==='remTime'){
    var v=e.target.value||'';if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))return;
    var d=devSet();d.remT=v;devPut(d);remSchedule();
  }
});

/* ---- the three tabs as the system's tab bar (iOS 26: Liquid Glass), in the app only.
   The web tab bar (#tabs) is hidden by body.native-tabs; a tap goes through go() like a web tap. ---- */
var NTAB={on:false,last:'',listening:false};
var NTAB_SYM={home:'house',review:'arrow.left.arrow.right',record:'doc.text'};
function natTabsSync(show,view){
  if(!BF_APP||!nat('NativeTabs'))return;
  /* iPad（幅760px以上）はネイティブのタブバーを使わず、HTML版の大きなタブバーを出す（f60_ipad_css.html） */
  if(window.innerWidth>=760){document.body.classList.remove('native-tabs');if(NTAB.on){NTAB.on=false;NTAB.last='';natCall('NativeTabs','hide',{}).catch(function(){});}return;}
  document.body.classList.add('native-tabs');
  natTabsListen();
  if(!show){if(NTAB.on){NTAB.on=false;NTAB.last='';natCall('NativeTabs','hide',{}).catch(function(){});}return;}
  try{
    var items=[].map.call(document.querySelectorAll('#tabs .tab'),function(el){
      var t=[].filter.call(el.childNodes,function(n){return n.nodeType===3;}).map(function(n){return n.nodeValue;}).join('').trim();
      var id=el.getAttribute('data-tab');
      return {id:id,title:t,symbol:NTAB_SYM[id]||'circle'};});
    var key=JSON.stringify(items);
    if(NTAB.on&&key===NTAB.last){natCall('NativeTabs','select',{id:view}).catch(function(){});return;}
    NTAB.on=true;NTAB.last=key;
    natCall('NativeTabs','show',{items:items,selected:view}).catch(function(){});
  }catch(e){}
}
function natTabsListen(){
  var p=nat('NativeTabs');if(!p||NTAB.listening||typeof p.addListener!=='function')return;
  NTAB.listening=true;
  p.addListener('tab',function(d){
    var id=d&&d.id;if(!id)return;
    if(id==='home'&&view!=='home')HOME_ANIM='tab';
    go(id);
  });
}
