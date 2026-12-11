/* ================= VIEWS ================= */
var view='home',F=null,board=null,confirmReset=false,obStep=0,obDraft=null,pickerBack='home';
function fmtIn(ms){
  var d=ms-Date.now();if(d<=0)return 'いま';
  var h=Math.ceil(d/3600000);if(h<24)return h+'時間後';
  return Math.ceil(h/24)+'日後';
}
function bez(t,a,c,b){var u=1-t;return {x:u*u*a.x+2*u*t*c.x+t*t*b.x,y:u*u*a.y+2*u*t*c.y+t*t*b.y,
  dx:2*u*(c.x-a.x)+2*t*(b.x-c.x),dy:2*u*(c.y-a.y)+2*t*(b.y-c.y)};}
function ringSVG(n,goal){
  var p=clamp(n/goal,0,1);
  /* 計器の目盛り: リングの内側に12本(3本ごとに長い目盛り) */
  var tk='';
  for(var i=0;i<12;i++){var a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a),long=i%3===0,r0=long?9.2:10,r1=11;
    tk+='<line x1="'+(18+r0*c).toFixed(2)+'" y1="'+(18+r0*s).toFixed(2)+'" x2="'+(18+r1*c).toFixed(2)+'" y2="'+(18+r1*s).toFixed(2)+'" stroke="currentColor" stroke-width="'+(long?.7:.45)+'" opacity="'+(long?.7:.4)+'"/>';}
  return '<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><g class="ring-ticks" style="color:var(--ink2)">'+tk+'</g><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="4"/>'+
    '<circle cx="18" cy="18" r="15" fill="none" stroke="'+(p>=1?'var(--good)':'var(--signal)')+'" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="'+(p*100).toFixed(1)+' 100" transform="rotate(-90 18 18)"/></svg>';
}
function topBar(title,share,plain){
  var n=todayCount();
  return '<header class="top"><div class="brand">'+planeIcon()+(title?esc(title):'Babel<b>Flight</b>')+'</div>'+
    (share&&typeof shareIconHTML==='function'?shareIconHTML(share):'')+
    (plain?'':'<div class="stats-top"><div class="goal-pill" title="今日の目標">'+ringSVG(n,save.goal)+'<span><span class="lbl">今日</span><span class="v">'+n+'/'+save.goal+'</span></span></div>'+
    '<div class="pill"><span class="lbl">連続</span><span class="v">'+streakNow()+'日</span></div>'+
    '<div class="pill"><span class="lbl">マイル</span><span class="v">'+fmt(save.miles)+'</span></div></div>')+'</header>';
}
function destChips(){
  var h='<div class="dests" role="group" aria-label="学ぶ言語">';
  (typeof myLangs==='function'?myLangs():ORDER).forEach(function(k){
    h+='<button class="dest" type="button" data-lang="'+k+'" style="--dc:var(--c-'+k+')" aria-pressed="'+(k===save.lang)+'"><span class="code">'+LANGS[k].code+'</span><span class="nm">'+esc(LANGS[k].name)+'</span></button>';
  });
  if(typeof myLangs==='function')h+='<button class="dest dest-more" type="button" data-lang-pick aria-label="言語を選ぶ"><span class="code">＋</span><span class="nm">ほかの言語</span></button>';
  return h+'</div>';
}
function passHTML(L,uid){
  var LG=LANGS[L],u=UNITS[L][uid],rec=unitRec(L,uid),rk=statusIdx(),m=Math.round(unitMastery(L,uid)*100);
  var tp=profById(u.track),track=tp?tp.jp+'コース':({travel:'旅行フレーズ',daily:'日常会話',study:'留学'}[u.track]||'基本の会話');
  return '<section class="pass'+((typeof perkHas==='function'?perkHas(4):rk>=4)?' diamond':'')+'" aria-label="搭乗券"><div class="pass-main"><div class="card-h" style="margin:4px 0 0"><span class="lbl">搭乗券 ・ '+esc(track)+'</span><span class="lbl">'+RANKS[rk][1]+'</span></div>'+
    '<div class="pass-route"><div class="ap">HND<small>東京 羽田</small></div>'+planeIcon()+'<div class="ap">'+LG.code+'<small>'+esc(LG.city)+'</small></div></div>'+
    '<div class="pass-title">'+esc(unitTitle(uid))+'</div><div class="lbl" style="margin-top:4px">'+'<span>'+esc(unitLat(uid))+'</span>'+(rec.n>0?'  ・  <span>'+rec.n+'回クリア</span>':'')+'</div>'+
    '<div class="pass-grid"><div><span class="lbl">便名</span><div class="v">'+flightNo(L,uid)+'</div></div>'+
    '<div><span class="lbl">ゲート</span><div class="v">'+gateNo(L,uid)+'</div></div>'+
    '<div><span class="lbl">問題数</span><div class="v">'+(u.items.length*2)+'問</div></div>'+
    '<div><span class="lbl">定着度</span><div class="v">'+m+'%</div></div></div></div>'+
    (BF_APP?
      '<div class="pass-stub"><div class="tear-line tear-h" role="button" tabindex="0" data-tear="'+esc(uid)+'" aria-label="ミシン目を右へスライドして、このレッスンを始める">'+tearTeethHTML()+'</div><div class="stub-row"><div class="barcode">'+barcodeSVG(flightNo(L,uid)+L)+'</div></div>'+
      tearHTML(uid)+'</div></section>'
    :
      '<div class="pass-stub"><button class="go web-pass-btn" type="button" data-web-start="'+esc(uid)+'">レッスンを始める</button>'+
      '<p class="dim hint">ボタンを押すと、搭乗券が切り取られて出発</p></div></section>');
}
function reviewHTML(){
  var L=save.lang,LG=LANGS[L],due=dueList(L),weak=weakList(L),learned=learnedList(L),nd=nextDueIn(L),h=topBar('復習');
  h+=destChips();
  if(typeof reportCardHTML==='function')h+=reportCardHTML(L);
  h+='<section class="card mode"><div class="big-count"><div class="due-board" aria-label="復習 '+due.length+'フレーズ">'+pad2(Math.min(due.length,99))+'</div><div><h2 class="jh">忘れかけた頃の復習</h2><p class="dim" style="font-size:13.5px;margin-top:4px">';
  if(due.length)h+='今がちょうど復習のタイミング。思い出すほど記憶が長持ちします。';
  else if(learned.length)h+='今は復習するものがありません。次は'+fmtIn(nd)+'です。';
  else h+='まだ学習したフレーズがありません。ホームから1レッスンやってみよう。';
  h+='</p></div></div><button class="go" type="button" data-mode="review"'+(due.length?'':' disabled')+'>復習をはじめる<small>'+(due.length?Math.min(10,due.length)+'問':'復習するものはありません')+'</small></button></section>';
  h+=remCardHTML(L);
  if(typeof loungeCardHTML==='function')h+=loungeCardHTML(L);
  h+='<div class="mode-grid">';
  h+='<section class="card mode"><span class="lbl">WEAK POINTS</span><h2 class="jh">弱点コース</h2><p class="dim">間違えたことのあるフレーズを、間違えた回数が多い順に出します。2回続けて正解すると卒業。</p><div class="mcount mono">'+weak.length+'<small> フレーズ</small></div><button class="go sm" type="button" data-mode="weak"'+(weak.length?'':' disabled')+'>はじめる</button></section>';
  var annOK=!!UNITS[L]['pilot-ann']&&ttsAvail(LG.tts);
  /* 機長アナウンス (every display language): only for the courses that have the announcements */
  if(UNITS[L]['pilot-ann'])h+='<section class="card mode"><span class="lbl">LISTENING</span><h2 class="jh">リスニング特訓</h2><p class="dim">機長アナウンスを'+esc(LG.name)+'で聞いて、内容を当てよう。長い文の聞き取り練習です。</p><div class="mcount mono">'+UNITS[L]['pilot-ann'].items.length+'<small data-tk="問(問題数)"> 問</small></div>'+
     (annOK?'<button class="go sm" type="button" data-mode="ann">はじめる</button>':'<p class="warn">この端末では'+esc(LG.name)+'の音声が使えません</p>')+'</section>';
  if(typeof cursiveCardHTML==='function')h+=cursiveCardHTML(L);
  if(!BF_APP)h+='<section class="card mode atc-card"><span class="lbl">AI ROLEPLAY ・ 英語</span><h2 class="jh">AI管制官と交信練習</h2><p class="dim">管制官役のAIと英語で無線交信。あなたの返答を採点して、お手本も教えてくれます。</p>'+
     (typeof aiAtcEntryHTML==='function'?aiAtcEntryHTML():AI.ok?'<button class="go sm" type="button" data-atc>交信をはじめる</button>':'<p class="warn">'+(AI.checked?'この環境ではAI機能が使えません(Claudeで開くと使えます)':'AI機能を確認中…')+'</p>')+'</section>';
  if(typeof roleCardHTML==='function')h+=roleCardHTML(L);
  h+='<section class="card mode"><span class="lbl">FREE</span><h2 class="jh">自由練習</h2><p class="dim">学習ずみのフレーズからランダムに10問。復習のタイミングに関係なく練習できます。</p><div class="mcount mono">'+learned.length+'<small> フレーズ</small></div><button class="go sm" type="button" data-mode="free"'+(learned.length?'':' disabled')+'>はじめる</button></section>';
  h+='</div>';
  var counts=[0,0,0,0,0,0,0];
  learned.forEach(function(x){counts[Math.min(6,itemRec(L,x.uid,x.i).b)]++;});
  h+='<section class="card explain"><div class="card-h"><h2 class="jh">なぜ間隔をあけて復習するの？</h2></div>'+
     '<div class="ladder">'+[1,2,4,8,16,32].map(function(d,i){return '<div class="'+(counts[i+1]?'on':'')+'">'+d+'日<small>'+counts[i+1]+'</small></div>';}).join('')+'</div>'+
     '<p><b>忘れかけた頃に思い出す</b>と、記憶は前より長持ちします。正解が続くと復習までの間隔が1→2→4→8→16→32日と伸び、間違えると短くなります。</p>'+
     '<p>同じ日に何度解いても間隔は伸びません。<b>次の日に思い出せるか</b>が本当のチェックです。</p></section>';
  return h;
}
/* permanent stamp for having reached Captain (the status itself lasts 6 months) */
function capStampHTML(){
  var d=fmtDate(save.cap);
  return '<div class="cap-stamp" role="img" aria-label="キャプテン到達スタンプ '+d+'"><svg viewBox="0 0 120 120" aria-hidden="true">'+
    '<defs><path id="capT" d="M22 60A38 38 0 0 1 98 60"/><path id="capB" d="M14 60A46 46 0 0 0 106 60"/></defs>'+
    '<g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="3.2"/><circle cx="60" cy="60" r="33" stroke-width="1.4"/></g>'+
    '<g fill="currentColor" font-family="B612 Mono,monospace" font-weight="700" text-anchor="middle">'+
    '<text font-size="11" letter-spacing="2.6"><textPath href="#capT" startOffset="50%">CAPTAIN</textPath></text>'+
    '<text font-size="7.5" letter-spacing="1.6"><textPath href="#capB" startOffset="50%">BABEL FLIGHT</textPath></text>'+
    '<g transform="translate(60 54) scale(.95)"><path d="'+PLANE_D+'"/></g>'+
    '<text x="60" y="80" font-size="7" letter-spacing=".5">'+d+'</text></g></svg></div>';
}
function stampSVG(L,uid,rec,uidSuffix){
  var LG=LANGS[L],lat=unitLat(uid),r=seeded(hash(L+uid))(),rot=Math.round(r*24-12),id='sp'+uidSuffix.replace(/[^a-zA-Z0-9-]/g,''),col='var(--c-'+L+')';
  var dt=stampDate(rec.last).split(' '),round=hash(uid)%2===0;
  var h='<svg viewBox="0 0 120 120" style="color:'+col+';--rot:'+rot+'deg;transform:rotate('+rot+'deg)" role="img" aria-label="'+esc(unitTitle(uid))+'のスタンプ">';
  if(round){
    h+='<defs><path id="'+id+'t" d="M20 60A40 40 0 0 1 100 60"/><path id="'+id+'b" d="M12 60A48 48 0 0 0 108 60"/></defs>'+
       '<g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="3"/><circle cx="60" cy="60" r="34" stroke-width="1.4"/></g>'+
       '<g fill="currentColor" font-family="B612 Mono,monospace" font-weight="700" text-anchor="middle">'+
       '<text font-size="9.5" letter-spacing="2.4"><textPath href="#'+id+'t" startOffset="50%">'+LG.cityEn+'</textPath></text>'+
       '<text font-size="'+(lat.length>11?6.5:8)+'" letter-spacing="1.6"><textPath href="#'+id+'b" startOffset="50%">'+esc(lat)+'</textPath></text>'+
       '<text x="60" y="58" font-size="19">'+LG.code+'</text>'+
       '<text x="60" y="71" font-size="6.5" letter-spacing=".6">'+dt[0]+' '+dt[1]+'</text><text x="60" y="79" font-size="6.5" letter-spacing=".6">'+dt[2]+'</text></g>';
  }else{
    h+='<g fill="none" stroke="currentColor"><rect x="6" y="24" width="108" height="72" rx="6" stroke-width="3"/><rect x="11.5" y="29.5" width="97" height="61" rx="3" stroke-width="1.2"/></g>'+
       '<g fill="currentColor" font-family="B612 Mono,monospace" font-weight="700" text-anchor="middle">'+
       '<text x="60" y="44" font-size="8.5" letter-spacing="3">ARRIVED</text>'+
       '<text x="60" y="68" font-size="24">'+LG.code+'</text>'+
       '<text x="60" y="79" font-size="'+(lat.length>11?6:7.5)+'" letter-spacing="1.2">'+esc(lat)+'</text>'+
       '<text x="60" y="88" font-size="6.5" letter-spacing=".6">'+dt.join(' ')+'</text></g>';
  }
  return h+'</svg>';
}
function seg(attr,cur,list){return '<div class="seg" role="group">'+list.map(function(t){return '<button type="button" '+attr+'="'+t[0]+'" aria-pressed="'+(String(cur)===String(t[0]))+'">'+t[1]+'</button>';}).join('')+'</div>';}
var LEVELS=[['beg','はじめて'],['mid','少しわかる'],['adv','日常会話OK']];
var GOALS=[[1,'1回'],[2,'2回'],[3,'3回'],[5,'5回']];
/* the gear at the top of 記録: opens 学習の設定 (the share button used to be here) */
/* the record tab's layout: パスポート (pass) or 数字 (num). The switch shows only in the test room build */
var recStyle='pass';
function recGearHTML(){return '<button class="share-ic" type="button" data-rec-settings aria-label="学習の設定" title="学習の設定"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>';}
/* one number of the record tab: a small label over a value */
function recN(label,v){return '<div class="rec-n"><span class="lbl">'+label+'</span><b class="mono">'+v+'</b></div>';}
/* 記録 (minimal): the summary first, then the friends, the words, one row per language, and the rest folded away */
/* 学習の設定: opened only from the gear at the top of 記録 (not a fold on the page) */
function settingsCardHTML(){
  var p=profById(save.prof);
  return '<section class="card"><div class="card-h"><h2 class="jh">学習の設定</h2></div>'+
     '<div class="set-block"><span class="lbl">表示言語 ・ Language</span>'+uiPickHTML()+'</div>'+
     '<div class="set-row"><span>職業コース<br><b>'+(p?esc(p.jp):'未設定')+'</b></span><button class="ghost" type="button" data-picker>変更</button></div>'+
     lvBlockHTML()+whyRowHTML()+
     (typeof enVarHTML==='function'?enVarHTML():'')+
     '<div class="set-block"><span class="lbl">1日の目標(レッスン数)</span>'+seg('data-goal',save.goal,GOALS)+'</div>'+
     '<div class="set-block"><span class="lbl">表示</span>'+seg('data-theme-set',save.theme,[['auto','自動'],['light','ライト'],['dark','ダーク']])+'</div>'+
     (typeof accentHTML==='function'?accentHTML():'')+
     '<div class="set-row"><span>効果音</span><button class="ghost" type="button" data-toggle-sound aria-pressed="'+save.sound+'">'+(save.sound?'ON':'OFF')+'</button></div>'+
     '<div class="set-row"><span>タップ音</span><button class="ghost" type="button" data-toggle-tap aria-pressed="'+save.tap+'">'+(save.tap?'ON':'OFF')+'</button></div>'+
     (typeof vibRowHTML==='function'?vibRowHTML():'')+
     '<div class="set-row"><span class="dim" style="font-size:13px">進捗は'+(cloud.doc?'アカウントに保存されています':'この端末のブラウザに保存されます')+'</span>'+
     (confirmReset?'<span class="row2"><button class="ghost danger" type="button" data-reset-yes>消去する</button><button class="ghost" type="button" data-reset-no data-tk="やめる(取り消し)">やめる</button></span>':'<button class="ghost danger" type="button" data-reset>リセット</button>')+'</div></section>';
}
function openSettingsSheet(){
  $('sheetHost').innerHTML='<div class="sheet" role="dialog" aria-label="学習の設定"><div class="sheet-in">'+settingsCardHTML()+'<button class="ghost" type="button" data-close-sheet>閉じる</button></div></div>';
}
/* the lower part of 記録: 特典・アカウント・このアプリについて・できることリスト.
   The test room can try three layouts (ページ / タブ / 一覧); everything else keeps the folds. */
var lowerStyle='tabs',lowerTab='perk';
function lowerItems(){
  var can=typeof cdCardHTML==='function'?cdCardHTML():'';
  var all=[
    {k:'perk',t:'ステータス特典・搭乗クラス',s:'',body:(typeof perksCardHTML==='function'?perksCardHTML():'')+(typeof cabinCardHTML==='function'?cabinCardHTML():'')},
    {k:'acct',t:'アカウント・アプリ',s:'',body:(typeof acctCardHTML==='function'?acctCardHTML():'')+(typeof pwaCardHTML==='function'?pwaCardHTML():'')},
    {k:'can',t:'できることリスト',s:'実際の場面で、何ができるようになったか',body:can}
  ];
  return all.filter(function(x){return !!x.body;});
}
function lowerGroupHTML(){
  var items=lowerItems(),h='',sim=typeof BF_SIM_FORCE!=='undefined'&&BF_SIM_FORCE;
  if(!sim){
    items.forEach(function(x){h+='<details class="rec-fold"><summary>'+x.t+(x.s?'<small>'+x.s+'</small>':'')+'</summary><div class="rec-body">'+x.body+'</div></details>';});
    return h;
  }
  h+='<div class="rec-style">'+seg('data-lower-style',lowerStyle,[['page','ページ'],['tabs','タブ'],['list','一覧']])+'</div>';
  if(lowerStyle==='tabs'){
    var cur=items.filter(function(x){return x.k===lowerTab;})[0]||items[0];
    h+='<div class="seg lower-tabs" role="group">'+items.map(function(x){return '<button type="button" data-lower-tab="'+x.k+'" aria-pressed="'+(x.k===cur.k)+'">'+x.t.split('・')[0]+'</button>';}).join('')+'</div>';
    h+='<div class="lower-body-wrap">'+cur.body+'</div>';
  } else if(lowerStyle==='list'){
    h+='<section class="lower-list">'+items.map(function(x){
      return '<button class="lower-row" type="button" data-lower-open="'+x.k+'"><span class="txt"><b>'+x.t+'</b>'+(x.s?'<small>'+x.s+'</small>':'')+'</span><span class="chev" aria-hidden="true">›</span></button>';
    }).join('')+'</section>';
  } else {
    h+='<section class="lower-page">'+items.map(function(x){
      return '<details class="lower-sec"><summary><b>'+x.t+'</b>'+(x.s?'<small>'+x.s+'</small>':'')+'</summary><div class="lower-body">'+x.body+'</div></details>';
    }).join('')+'</section>';
  }
  return h;
}
/* このアプリについて is not grouped: it sits below the groups, always open */
function lowerHTML(){
  return lowerGroupHTML()+'<section class="lower-about" aria-label="このアプリについて">'+creditsHTML()+skipListHTML()+'</section>';
}
function openLowerSheet(k){
  var x=lowerItems().filter(function(y){return y.k===k;})[0];
  if(!x)return;
  $('sheetHost').innerHTML='<div class="sheet" role="dialog" aria-label="'+x.t+'"><div class="sheet-in"><h3>'+x.t+'</h3>'+x.body+'<button class="ghost" type="button" data-close-sheet>閉じる</button></div></div>';
}
function recordHTML(){
  var now=Date.now(),win=milesWindow(now),rk=statusIdx(now),nx=RANKS[rk+1],cur=RANKS[rk];
  var kept=!!(save.st&&save.st.until>now&&save.st.lv===rk&&rk>0);
  var h=topBar('記録','',true).replace('</header>',recGearHTML()+'</header>'),stamps=0;
  ORDER.forEach(function(l){ALL_IDS[l].forEach(function(uid){if(unitRec(l,uid).n>0)stamps++;});});
  /* friends (the friends card is put here by f38_social.js) */
  if(typeof BF_SIM_FORCE!=='undefined'&&BF_SIM_FORCE)h+='<div class="rec-style">'+seg('data-rec-style',recStyle,[['pass','パスポート'],['num','数字']])+'</div>';
  if(recStyle==='num'){
    h+='<section class="rec-big"><div><span>今日</span><b>'+todayCount()+'<small> / '+save.goal+'</small></b></div><div><span>連続</span><b>'+streakNow()+'<small> 日</small></b></div><div><span>マイル</span><b>'+fmt(save.miles)+'</b></div><div><span>レッスン</span><b>'+fmt(save.flights)+'</b></div></section>';
  }
  h+='<!--friends-->';
  h+='<section class="card rec-res"><div class="card-h"><h2 class="jh">ことばの実績</h2><span class="lbl">WORDS</span></div><div class="rec-nums2">'+
     recN('学習',fmt(totalLearned()))+recN('定着',fmt(totalMastered()))+recN('スタンプ',stamps)+'</div></section>';
  /* one row per language: a folded row (数字) or a passport page (パスポート) */
  (typeof myLangs==='function'?myLangs():ORDER).forEach(function(l){
    var LG=LANGS[l],ids=pathIdsFor(l),stampsHTML='';
    ids.forEach(function(uid){
      var rec=unitRec(l,uid);
      stampsHTML+=rec.n>0?'<div class="slot got">'+stampSVG(l,uid,rec,'-'+l+uid)+'</div>':'<div class="slot empty">'+esc(unitTitle(uid))+'</div>';
    });
    if(recStyle==='pass'){
      h+='<section class="pass-page" style="--lc:var(--c-'+l+')"><div class="pass-h"><span class="pass-code">'+LG.cityEn+' '+LG.code+'</span><b>'+esc(LG.name)+'</b><span class="lbl">'+unitsDone(l,ids)+' / '+ids.length+'</span></div><div class="pass-row">'+stampsHTML+'</div></section>';
    } else {
      h+='<details class="rec-fold rec-lang" style="--lc:var(--c-'+l+')"><summary><span>'+LG.cityEn+' '+LG.code+'<small>'+esc(LG.name)+'</small></span><span class="lbl">'+unitsDone(l,ids)+' / '+ids.length+'</span></summary><div class="stamps">'+stampsHTML+'</div></details>';
    }
  });
  h+=lowerHTML();
  return h;
}
/* credits: who made the app and the services it was built with (bottom of 記録) */
var CREDITS={by:'戸井慶成',byEn:'Yoshinari Toi',year:2026,links:[
 ['Claude','https://claude.ai','設計・プログラミング・AI'],
 ['Higgsfield','https://higgsfield.ai','公開・サーバー'],
 ['GitHub','https://github.com/Yoshiusagi/babel-flight','コードの保存場所']
]};
function creditsHTML(){
  return '<section class="card credits"><div class="card-h"><h2 class="jh">このアプリについて</h2></div>'+
    '<div class="cr-app" lang="en">Babel Flight</div>'+
    '<div class="cr-by"><span class="lbl">制作</span><b>'+esc(CREDITS.by)+'</b><span lang="en">('+esc(CREDITS.byEn)+')</span></div>'+
    '<span class="lbl cr-h">使ったサービス</span><ul class="cr-links">'+
    CREDITS.links.map(function(l){return '<li><a href="'+l[1]+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(l[0]+': '+l[2]+'(新しいタブで開きます)')+'"><b lang="en">'+esc(l[0])+'<i aria-hidden="true">↗</i></b><small>'+esc(l[2])+'</small></a></li>';}).join('')+
    '</ul>'+(typeof notamBtnHTML==='function'?notamBtnHTML():'')+'<p class="cr-copy" lang="en">© '+CREDITS.year+' '+esc(CREDITS.byEn)+'</p></section>';
}
var LEVEL_HINT={beg:'はじめの一歩から。新しいフレーズはカードで見てから解きます。読み方のヒントつき、選択肢は3つ。',mid:'標準。並べ替えや入力問題も出ます。',adv:'入力問題が多め。職業コースが先に表示されます。'};
function pathIdsFor(l){
  var ids=(firstOn(l)?['first']:[]).concat(dailyIds(l),LANGS[l].units.map(function(u){return u.id;}),TRAVEL_SC,localOn(l)?['sc-local']:[],STUDY_ALL,UNITS[l].usuk&&UI==='ja'?['usuk']:[]),p=profById(save.prof);
  if(p&&jobOpen(p.id))ids=ids.concat(p.units[l]);
  ALL_IDS[l].forEach(function(uid){if(ids.indexOf(uid)<0&&unitRec(l,uid).n>0)ids.push(uid);});
  return ids.filter(function(uid){return !!UNITS[l][uid];}); /* a スターター language has no 職業・留学 units yet */
}
function profGrid(sel,attr){
  return '<div class="prof-grid">'+PROF.map(function(p){
    if(!jobOpen(p.id))return '<button class="prof soon" type="button" disabled aria-disabled="true"><span class="pcode">'+p.code+'</span><b>'+esc(p.jp)+'</b><small>準備中</small></button>';
    return '<button class="prof" type="button" '+attr+'="'+p.id+'" aria-pressed="'+(sel===p.id)+'"><span class="pcode">'+p.code+'</span><b>'+esc(p.jp)+'</b><small>'+p.en+'</small></button>';
  }).join('')+'<button class="prof none" type="button" '+attr+'="" aria-pressed="'+(!sel)+'"><span class="pcode">—</span><b>まだ決めていない</b><small>あとで選べます</small></button></div>';
}
function pickerHTML(){
  return '<div class="fl-top"><button class="x" type="button" data-picker-close aria-label="戻る">'+closeIcon()+'</button><div class="fl-id"><span class="lbl">職業コース</span><b>どんな仕事で活躍したい？</b></div></div>'+
    '<p class="dim lead">選んだ職業の専門会話が、ホームのロードマップに追加されます。4言語すべてに対応しています。</p>'+profGrid(save.prof,'data-pick');
}
function openIconSheet(){
  var cur=save.icon||'',anyLk=false;
  $('sheetHost').innerHTML='<div class="sheet" role="dialog" aria-label="アイコンを選ぶ"><div class="sheet-in"><h3>アイコンを選ぶ</h3><div class="icon-grid">'+
    [['','','標準(飛行機)']].concat(ICONS).map(function(x){
      var fc=x[3]==='F';if(fc&&!(typeof fcOn==='function'&&fcOn()))return '';
      var lk=!!x[3]&&!fc&&!(typeof perkHas==='function'&&perkHas(x[3]));if(lk)anyLk=true;
      return '<button type="button" data-icon-set="'+x[0]+'" aria-pressed="'+(cur===x[0])+'" aria-label="'+x[2]+(lk?'(シルバーで解放)':fc?'(ファースト)':'')+'"'+(lk?' class="locked" disabled':fc?' class="fc-ic"':'')+'>'+avatarHTML(x[0])+(lk?'<i class="lock" aria-hidden="true">🔒</i>':'')+'</button>';}).join('')+
    '</div>'+(anyLk?'<p class="dim hint">🔒のアイコンは、シルバーになると使えます(一度なればずっと使えます)。</p>':'')+
    (typeof fcOn==='function'&&fcOn()?'<p class="dim hint">金色のふちのアイコンは、ファーストクラスの間だけ使えます。</p>':'')+
    '<div class="icon-photo"><label class="ghost icon-photo-btn">アルバムから写真をえらぶ<input id="iconFile" type="file" accept="image/*"></label>'+
    '<p class="dim hint">'+(cur.indexOf('data:')===0?'今は写真をつかっています。':'お気に入りの写真を、正方形にして使えます。')+'顔が写っていない写真がおすすめです(フレンドには見えます)。</p></div>'+
    '<button class="ghost" type="button" data-close-sheet>閉じる</button></div></div>';
}
/* the first questions: 言語 → 学ぶ理由 → (仕事なら)職業 → レベル → 苦手なこと → 1日の目標 */
function obSteps(){var s=['lang','why'];if(obDraft&&obDraft.why==='work')s.push('job');return s.concat(['level','weak','goal']);}
function onboardHTML(){
  var D=obDraft,steps=obSteps(),at=clamp(obStep,0,steps.length-1),st=steps[at],LG=LANGS[D.lang],h='<div class="ob"><div class="ob-dots" aria-label="ステップ '+(at+1)+' / '+steps.length+'">'+steps.map(function(i,j){return '<i class="'+(j<=at?'on':'')+'"></i>';}).join('')+'</div>';
  if(st==='lang'){
    h+=uiPickHTML()+'<div class="brand ob-brand">'+planeIcon()+'Babel<b>Flight</b></div><h1 class="ob-h">日本から世界へ。<br>仕事で使う言葉を、フライト形式で。</h1>'+
       '<p class="dim lead">はじめに少しだけ質問させてね。あなたに合わせて学ぶ内容を組み立てます。</p>'+(typeof acctObHTML==='function'?acctObHTML():'')+'<h2 class="ob-q">どの言語を学ぶ？</h2><div class="lang-grid">'+
       learnOrder().map(function(k){var LG=LANGS[k];return '<button class="langc" type="button" data-ob-lang="'+k+'" style="--dc:var(--c-'+k+')" aria-pressed="'+(D.lang===k)+'"><span class="code">'+LG.code+'</span><b>'+esc(LG.name)+(LG.starter?'<em class="lp-tag">スターター</em>':'')+'</b><small><span class="'+lfc(k)+'">'+esc(LG.native)+'</span> ・ '+esc(LG.city)+'行き</small></button>';}).join('')+'</div>';
  }else if(st==='why'){
    h+='<h2 class="ob-q">なぜ'+esc(LG.name)+'を学ぶ？</h2><p class="dim lead">いちばんの理由を1つ選んでね。始める場所が変わります。</p>'+whyChoicesHTML(D.why,'data-ob-why',D.lang);
  }else if(st==='job'){
    h+='<h2 class="ob-q">どんな仕事で活躍したい？</h2><p class="dim lead">選んだ職業の専門会話を、基本の会話にプラスして学べます。</p>'+profGrid(D.prof,'data-ob-prof');
  }else if(st==='level'){
    h+='<h2 class="ob-q">'+esc(LG.name)+'のレベルは？</h2><div class="opt-list">'+
       LEVELS.map(function(t){return '<button class="choice" type="button" data-ob-level="'+t[0]+'" aria-pressed="'+(D.level===t[0])+'"><b>'+t[1]+'</b><small>'+LEVEL_HINT[t[0]]+'</small></button>';}).join('')+'</div>';
  }else if(st==='weak'){
    h+='<h2 class="ob-q">苦手なことは？</h2><p class="dim lead">いくつでも選べます。問題の出し方を合わせます。</p>'+weakChoicesHTML(D.weak,'data-ob-weak');
  }else{
    h+='<h2 class="ob-q">1日の目標は？</h2><div class="opt-list">'+
       [[1,'気軽に','1日1レッスン ・ 約3分'],[2,'ふつう','1日2レッスン ・ 約6分'],[3,'しっかり','1日3レッスン ・ 約10分'],[5,'本気','1日5レッスン ・ 約15分']].map(function(t){return '<button class="choice" type="button" data-ob-goal="'+t[0]+'" aria-pressed="'+(D.goal===t[0])+'"><b>'+t[1]+'</b><small>'+t[2]+'</small></button>';}).join('')+'</div>';
  }
  var last=at===steps.length-1;
  h+='<div class="ob-acts">'+(at>0?'<button class="ghost" type="button" data-ob-back>戻る</button>':'<span></span>')+
     '<button class="go" type="button" data-ob-next'+(st==='why'&&!D.why?' disabled':'')+'>'+(last?'はじめる':'次へ')+'</button></div></div>';
  return h;
}
function obDraftNew(){var d={lang:save.lang,prof:save.prof,level:'beg',goal:save.goal,why:save.why,weak:(save.weak||[]).slice()};if(d.lang===UI)d.lang=learnOrder()[0];return d;}
/* finishing the first questions */
function obFinish(){
  var D=obDraft;
  save.lang=D.lang;save.prof=D.prof;save.level=D.level;save.goal=D.goal;
  if(!save.lv)save.lv={};save.lv[D.lang]=D.level;
  save.onboarded=true;save.mode='daily';
  applyWhy(D.why||'hobby',D.weak,D.lang,D.prof);
  if(typeof notamSeenAll==='function')notamSeenAll();   /* everything is new to a new user: no update notice */
  store();go('home');
  if(typeof bootFx==='function')bootFx({kind:'climb',text:'いってらっしゃい！'});
}
function render(){
  if(typeof applyEnVar==='function')applyEnVar();
  var main=$('main'),L=save.lang;
  rootEl.style.setProperty('--lc','var(--c-'+(view==='onboard'&&obDraft?obDraft.lang:L)+')');
  var showTabs=(view==='home'||view==='review'||view==='record'||view==='profile');
  $('tabs').hidden=!showTabs;
  if(view==='home')main.innerHTML=homeHTML();
  else if(view==='review')main.innerHTML=reviewHTML();
  else if(view==='record')main.innerHTML=recordHTML();
  else if(view==='profile')main.innerHTML=profileHTML();
  else if(view==='picker')main.innerHTML=pickerHTML();
  else if(view==='onboard')main.innerHTML=onboardHTML();
  else if(view==='tune')main.innerHTML=tuneHTML();
  else if(view==='atc')main.innerHTML=atcHTML();
  else if(view==='scene')main.innerHTML=sceneHTML();
  else if(view==='role'&&typeof roleHTML==='function')main.innerHTML=roleHTML();
  var TABS=['home','review','record','profile'],pi=TABS.indexOf(PREVVIEW),nx=TABS.indexOf(view),cls='enter';
  if(pi>=0&&nx>=0&&pi!==nx)cls=nx>pi?'enter-r':'enter-l';
  /* a mode change on home: the screen itself does not slide or fade (that was the stutter); the mode bar and the map carry the motion */
  else if(HOME_ANIM==='mode')cls='';
  main.classList.remove('enter','enter-l','enter-r');void main.offsetWidth;if(cls)main.classList.add(cls);
  PREVVIEW=view;
  if(view==='home'){mapMount();revealRows();}
  if(view==='review'||view==='record'||view==='picker')animateView();
  document.body.classList.toggle('dark-ui',view==='scene');
  /* on the home screen (dark theme) the sky's lower part takes the map's navy, so the map seems to carry on down */
  document.body.classList.toggle('home-map',view==='home');
  var tabs=document.querySelectorAll('.tab');
  for(var i=0;i<tabs.length;i++){if(tabs[i].getAttribute('data-tab')===view)tabs[i].setAttribute('aria-current','page');else tabs[i].removeAttribute('aria-current');}
  tabIndMove();
  var n=dueList(L).length,b=$('dueBadge');b.textContent=n>99?'99+':n;b.hidden=n===0;
  if(typeof natTabsSync==='function')natTabsSync(showTabs,view);
}

/* ---- 搭乗券を破って出発（ミシン目の上を指でなぞった分だけ、本物の紙のように切れて垂れる）---- */
var TEAR_TEETH=18;
function tearHTML(uid){
  return '<p class="dim hint tear-hint">ミシン目を右へ引っ張ると、半券が破れて出発</p>';
}
function tearTeethHTML(){
  /* ミシン目の小さな穴。指が通った順に、少しずらして切れる */
  var h='';
  for(var i=0;i<TEAR_TEETH;i++){
    var x=(4+i*(92/(TEAR_TEETH-1))).toFixed(2),y=((i*37)%5-2)*0.5;
    h+='<i class="tooth" style="left:'+x+'%;margin-top:'+y.toFixed(1)+'px" data-i="'+i+'"></i>';
  }
  return h;
}
(function(){
  var st=document.createElement('style');
  st.textContent='.tear-line{position:absolute;left:0;right:0;top:0;height:30px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}'+
    '.tear-line::before{display:none}'+
    /* 触れる範囲を広げる（上下に余白）。見た目のミシン目はそのまま */
    '.tear-line::after{content:"";position:absolute;left:0;right:0;top:-12px;bottom:-24px}'+
    '.tear-line .tooth{position:absolute;top:0;width:7px;height:7px;margin-left:-3.5px;margin-top:-3.5px;border-radius:50%;background:var(--sc,var(--good));opacity:0;transition:transform .2s ease,opacity .2s ease}'+
    '.tear-fibres{position:absolute;pointer-events:none;overflow:visible}'+
    '.tear-line .tooth.cut{transform:translateY(4px) rotate(24deg) scale(.55);opacity:0}'+
    '.pass-stub.tearing .tooth{transition:none}'+
    '.tear-cue{position:relative;padding:4px 12px;border-radius:999px;background:var(--surface);font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--sc,var(--good))}'+
    '.tear-line:focus-visible{outline:3px solid currentColor;outline-offset:2px}'+
    /* ミシン目（上の点線）は、指の左側から消えていく */
    '.pass-stub::before{-webkit-mask-image:linear-gradient(to right,transparent calc(var(--p,0)*100%),#000 calc(var(--p,0)*100% + 1px));mask-image:linear-gradient(to right,transparent calc(var(--p,0)*100%),#000 calc(var(--p,0)*100% + 1px))}'+
    '.tear-fall{pointer-events:none;will-change:transform,clip-path}'+
    '.tear-core{position:absolute;top:0;bottom:0;left:0;right:0;pointer-events:none;background:rgba(255,250,236,.5);opacity:0;transition:opacity .15s ease}'+
    '.tear-stress{position:absolute;top:0;bottom:0;pointer-events:none;opacity:0}'+
    '.pass-stub::after{content:"";position:absolute;top:0;bottom:0;left:var(--x,0px);width:7px;pointer-events:none;background:linear-gradient(to right,rgba(0,0,0,.22),rgba(0,0,0,0));opacity:var(--seam,0)}'+
    '.pass-stub.tear-fall::after{left:calc(var(--x,0px) - 7px);background:linear-gradient(to left,rgba(0,0,0,.22),rgba(0,0,0,0))}'+
    '.tear-hint{text-align:center;margin:6px 4px 0}'+
    '.web-pass-btn{margin:12px 0 0;width:100%;min-height:52px}'+
    '.lesson-scrim{position:fixed;inset:0;z-index:29;touch-action:none;background:transparent}'+
    '.lesson-sheet{touch-action:none;overscroll-behavior:none}';
  document.head.appendChild(st);
})();
function tearCutTo(band,headX){
  /* 一度切れた穴は戻らない。左端から、いちばん遠くまで引いた所までの穴を切れたままにする */
  var l=TEAR.bl,w=TEAR.bw,ts=band.querySelectorAll('.tooth');
  for(var i=0;i<ts.length;i++){
    var ax=l+(parseFloat(ts[i].style.left)/100)*w;
    if(ax<=headX)ts[i].classList.add('cut');
  }
}
function tearCutAll(band,on){
  if(!band)return;
  var ts=band.querySelectorAll('.tooth');
  for(var i=0;i<ts.length;i++)ts[i].classList.toggle('cut',on);
}
function tearStressEl(parent,dir){
  /* 引っ張られて白っぽくなる紙（ストレス白化）。切れ目のそばほど強く、引くほど広がる */
  var s=document.createElement('i');
  s.className='tear-stress';
  s.setAttribute('aria-hidden','true');
  var c='255,250,238';
  s.style.background=dir==='L'
    ?'linear-gradient(to left,rgba('+c+',.4) 0%,rgba('+c+',.14) 45%,rgba('+c+',0) 100%)'
    :'linear-gradient(to right,rgba('+c+',.4) 0%,rgba('+c+',.14) 45%,rgba('+c+',0) 100%)';
  parent.appendChild(s);
  return s;
}
var TEAR={el:null,stub:null,clone:null,torn:null,x0:0,dx:0,bl:0,bw:300,sl:0,sw:300,sh:100,done:false};
function tearMakeClone(stub){
  /* 切れた左側の紙：同じ半券をもう1枚作り、そこだけ残して垂らす */
  var cl=stub.cloneNode(true),b2=cl.querySelector('.tear-line');
  if(b2&&b2.parentNode)b2.parentNode.removeChild(b2);
  var oc=cl.querySelectorAll('.tear-core,.tear-stress');for(var k=0;k<oc.length;k++)oc[k].parentNode.removeChild(oc[k]);
  cl.removeAttribute('id');cl.setAttribute('aria-hidden','true');cl.classList.add('tear-fall');
  cl.style.position='absolute';cl.style.margin='0';cl.style.transition='none';
  cl.style.left=stub.offsetLeft+'px';cl.style.top=stub.offsetTop+'px';
  cl.style.width=stub.offsetWidth+'px';cl.style.height=stub.offsetHeight+'px';
  cl.style.setProperty('--p','1');
  stub.parentNode.appendChild(cl);
  stub.style.transition='none';
  stub._torn={X:0,f:0,cl:cl,core:tearCoreEl(cl),stress:tearStressEl(cl,'L'),topcore:tearCoreEl(cl)};
  return stub._torn;
}
function tearStart(band,cx){
  var stub=band.parentNode,sr=stub.getBoundingClientRect(),br=band.getBoundingClientRect();
  TEAR.el=band;TEAR.stub=stub;TEAR.x0=cx;TEAR.dx=0;TEAR.done=false;TEAR.popN=null;TEAR.bz=null;TEAR.bzT=0;
  TEAR.bl=br.left;TEAR.bw=br.width||300;TEAR.sl=sr.left;TEAR.sw=sr.width||300;TEAR.sh=sr.height||100;
  /* もう破り始めていたら、その続きから。切れた紙はそのまま垂れて残っている */
  var T=stub._torn||tearMakeClone(stub);
  if(!stub._core)stub._core=tearCoreEl(stub);
  if(!stub._stress)stub._stress=tearStressEl(stub,'R');
  stub.classList.add('tearing');
  TEAR.torn=T;TEAR.clone=T.cl;
}
function tearSeam(X,W,H,bow){
  /* 切れ目はまっすぐではなく、紙の繊維のようにガタガタにする（同じ線で左右が噛み合う）。
     1点ごとに大きさの違うギザつき＋ときどき繊維が飛び出す小さな山。
     bow：引っ張りで切れ目が真ん中だけ少し膨らむ（紙が伸びて反っている感じ） */
  var N=60,a=[];
  for(var i=0;i<=N;i++){
    /* 細かく細かくゆらぐ線にする（三角形のギザギザにすると、人工的に見えるため） */
    var j=tearRough(i)*1.5*((i===0||i===N)?0.3:1);
    if(bow)j+=bow*Math.sin(Math.PI*i/N);
    a.push([Math.max(0,Math.min(W,X+j)),H*i/N]);
  }
  return a;
}
function tearRough(i){
  /* 周期がばれない、なめらかな揺れ（-1〜1くらい）。点ごとの小さなばらつきを足す */
  var smooth=Math.sin(i*0.91+1.3)*0.5+Math.sin(i*2.37+0.4)*0.3+Math.sin(i*5.93+2.1)*0.2;
  var grain=(Math.abs(Math.sin(i*12.9898+3.1)*43758.5453)%1)-0.5;
  return smooth*0.8+grain*0.3;
}
function tearBand(a,dx,H){
  /* 切れ目から dx(px) 離れた帯（紙の芯が白く見える幅）。切れ目の線を往復して作る */
  var q=[],i;
  for(i=0;i<a.length;i++)q.push(a[i][0].toFixed(1)+'px '+a[i][1].toFixed(1)+'px');
  for(i=a.length-1;i>=0;i--)q.push(Math.max(0,a[i][0]+dx).toFixed(1)+'px '+a[i][1].toFixed(1)+'px');
  return 'polygon('+q.join(',')+')';
}
function tearCoreEl(parent){
  /* 破れた断面の、白っぽい紙の芯（繊維が見える所）。切れた側の縁だけに出す */
  var c=document.createElement('i');
  c.className='tear-core';
  c.setAttribute('aria-hidden','true');
  parent.appendChild(c);
  return c;
}
function tearPolyL(a,H){
  var q=['0px 0px'];
  for(var i=0;i<a.length;i++)q.push(a[i][0].toFixed(1)+'px '+a[i][1].toFixed(1)+'px');
  q.push('0px '+H.toFixed(1)+'px');
  return 'polygon('+q.join(',')+')';
}
function tearPolyR(a,W,H){
  var q=[a[0][0].toFixed(1)+'px 0px',W.toFixed(1)+'px 0px',W.toFixed(1)+'px '+H.toFixed(1)+'px'];
  for(var i=a.length-1;i>=0;i--)q.push(a[i][0].toFixed(1)+'px '+a[i][1].toFixed(1)+'px');
  return 'polygon('+q.join(',')+')';
}
function tearTopPts(x){
  /* 切れた上の縁（ミシン目の所）のギザギザ。引きちぎった跡は、まっすぐではなく高さがそろわない */
  var M=40,a=[];
  for(var k=0;k<=M;k++)a.push([x*k/M,2+tearRough(k+200)*1.1]);
  return a;
}
function tearPolyLTop(seam,W,H){
  /* 垂れる側の形：上の縁はギザギザに切れていて、切れ目の線で右と噛み合う */
  var top=tearTopPts(seam[0][0]),q=['0px '+top[0][1].toFixed(1)+'px'],i;
  for(i=1;i<top.length;i++)q.push(top[i][0].toFixed(1)+'px '+top[i][1].toFixed(1)+'px');
  for(i=0;i<seam.length;i++)q.push(seam[i][0].toFixed(1)+'px '+seam[i][1].toFixed(1)+'px');
  q.push('0px '+H.toFixed(1)+'px');
  return 'polygon('+q.join(',')+')';
}
function tearBandTop(x){
  /* 上の縁に沿った白い紙の芯の帯（厚み約2px） */
  var top=tearTopPts(x),q=[],i;
  for(i=0;i<top.length;i++)q.push(top[i][0].toFixed(1)+'px '+top[i][1].toFixed(1)+'px');
  for(i=top.length-1;i>=0;i--)q.push(top[i][0].toFixed(1)+'px '+(top[i][1]+1.4).toFixed(1)+'px');
  return 'polygon('+q.join(',')+')';
}
/* 垂れ具合：引いた量の二乗で重力っぽく下がる。離した後は少しだけ余計に垂れて、そこで止まる */
function tearPose(f,sag){
  /* 引いている間は紙が一枚のまま。切れた側は数pxだけ開いて、ほとんど元の位置にいる */
  var g=f*f,k=sag?1:0;
  return 'translateY('+(g*8+k*4*f).toFixed(1)+'px) rotate('+(-(g*4+k*2*f)).toFixed(2)+'deg)';
}
function tearPaintX(X){
  var st=TEAR.stub,cl=TEAR.clone,W=TEAR.sw,H=TEAR.sh,T=TEAR.torn;
  /* 切れた所より手前へは戻らない（指を戻しても、紙はくっつかない） */
  T.X=Math.max(T.X,Math.min(W,Math.max(0,X)));
  var x=T.X,f=W?x/W:0;
  T.f=f;
  st.style.setProperty('--p',f.toFixed(3));
  var seam=tearSeam(x,W,H,6*f);
  st.style.clipPath=tearPolyR(seam,W,H);
  cl.style.clipPath=tearPolyLTop(seam,W,H);
  /* 上の縁：ちぎれた跡の白い芯（切れた所だけ） */
  if(T.topcore){T.topcore.style.clipPath=tearBandTop(seam[0][0]);T.topcore.style.opacity=f>0.01?'1':'0';}
  /* 切れた断面の白い芯：残る側は右（+）、垂れる側は左（-）の細い帯だけ見せる */
  var shown=f>0.01?'1':'0';
  if(st._core){st._core.style.clipPath=tearBand(seam,3.5,H);st._core.style.opacity=shown;}
  if(T.core){T.core.style.clipPath=tearBand(seam,-3.5,H);T.core.style.opacity=shown;}
  /* 引っ張られた所は白く伸びる（引くほど幅が広がる。切れた側と残る側の両方） */
  var sw=(4+16*f).toFixed(1)+'px',so=f>0.01?'1':'0';
  if(st._stress){st._stress.style.left=x.toFixed(1)+'px';st._stress.style.width=sw;st._stress.style.opacity=so;}
  if(T.stress){T.stress.style.left=(x-(4+16*f)).toFixed(1)+'px';T.stress.style.width=sw;T.stress.style.opacity=so;}
  tearFibres(T,st,x,W,H,f,seam);
  cl.style.transformOrigin=x.toFixed(1)+'px 0px';
  cl.style.transform=tearPose(f,false);
  st.style.setProperty('--x',x.toFixed(1)+'px');
  cl.style.setProperty('--x',x.toFixed(1)+'px');
  st.style.setProperty('--seam',f>0.01?'1':'0');
  cl.style.setProperty('--seam',f>0.01?'1':'0');
  tearCutTo(TEAR.el,TEAR.sl+x);
  return f;
}
var TEAR_FIBRES=14;
function tearFibres(T,st,x,W,H,f,seam){
  /* まだ切れきっていない所は、紙の繊維がつながっている。
     繊維は一本ずつ長さと切れる位置が違い、引っ張るほど1本ずつ切れて消えていく */
  var NS='http://www.w3.org/2000/svg';
  if(!T.fib){
    var svg=document.createElementNS(NS,'svg');
    svg.setAttribute('class','tear-fibres');svg.setAttribute('aria-hidden','true');
    svg.setAttribute('width',W);svg.setAttribute('height',H);
    svg.style.left=st.offsetLeft+'px';svg.style.top=st.offsetTop+'px';
    svg.style.width=W+'px';svg.style.height=H+'px';
    T.fibP=[];T.fibT=[];
    for(var k=0;k<TEAR_FIBRES;k++){
      var p=document.createElementNS(NS,'path');
      p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round');
      p.setAttribute('stroke-width',(k%3===0?0.9:0.6).toFixed(1));
      p.style.stroke='var(--core,#fffbf1)';
      p.style.strokeOpacity='.6';
      svg.appendChild(p);T.fibP.push(p);
      /* 切れる位置（引いた量）。0.35〜0.95の間で、繊維ごとにバラバラ */
      T.fibT.push(0.35+((k*0.618)%1)*0.6);
    }
    st.parentNode.appendChild(svg);T.fib=svg;
  }
  var on=f>0.02&&f<0.97;
  T.fib.style.display=on?'block':'none';
  if(!on)return;
  for(var j=0;j<T.fibP.length;j++){
    var yy=H*(0.05+((j*0.618)%1)*0.9);
    /* この高さでの切れ目の位置に、繊維をくっつける */
    var si=Math.max(0,Math.min(seam.length-1,Math.round(yy/H*(seam.length-1))));
    var sx=seam[si][0];
    var l1=2+((j*5)%4),l2=2+((j*7)%4),c=((j*13)%5-2)*1.2;
    T.fibP[j].style.display=f<T.fibT[j]?'block':'none';
    T.fibP[j].setAttribute('d','M'+(sx-l1).toFixed(1)+' '+yy.toFixed(1)+' Q'+(sx+c).toFixed(1)+' '+(yy+1.5).toFixed(1)+' '+(sx+l2).toFixed(1)+' '+(yy+c*0.5).toFixed(1));
  }
}
function tearPaint(cx){return tearPaintX(cx-TEAR.sl);}
function tearOff(){
  /* 最後まで引き切った：切れた半券が、重力で下へ落ちる。止まって見えないよう、切れた瞬間に動き出す */
  var st=TEAR.stub,cl=TEAR.clone,band=TEAR.el;
  if(!st||!band)return;
  var uid=band.getAttribute('data-tear');
  if(typeof hapt==='function')hapt('ok');
  tearFall(cl,cl?cl.style.transform:'',['translateY(74px) rotate(-22deg)','translateY(520px) rotate(-24deg)']);
  tearFall(st,'translateY(0px) rotate(0deg)',['translateY(10px) rotate(5deg)','translateY(520px) rotate(14deg)']);
  setTimeout(function(){
    if(cl&&cl.parentNode)cl.parentNode.removeChild(cl);
    closeSheet();startUnitFlight(uid);
  },1300);
}
function tearFall(el,from,pose){
  /* 0〜14%：最後の繊維が切れて、ほんの少し沈む（ease-outで最初から動く）。14〜85%：重力で加速して落ちる（ゆっくり目）。85〜100%：消える */
  if(!el)return;
  var gravity='cubic-bezier(.55,0,1,.45)';
  if(!el.animate){el.style.transition='transform .8s '+gravity;el.style.transform=pose[1];el.style.opacity='0';return;}
  el.animate([
    {transform:from||'none',opacity:1,easing:'ease-out'},
    {transform:pose[0],opacity:1,offset:.14,easing:gravity},
    {transform:pose[1],opacity:1,offset:.85},
    {transform:pose[1],opacity:0}
  ],{duration:1300,fill:'forwards'});
}
document.addEventListener('touchstart',function(e){
  var band=e.target&&e.target.closest&&e.target.closest('.tear-line');
  if(!band||!e.touches||e.touches.length!==1)return;
  tearStart(band,e.touches[0].clientX);
},{passive:true});
document.addEventListener('touchmove',function(e){
  if(TEAR.el&&e.touches&&e.touches[0]){
    if(e.cancelable)e.preventDefault();
    if(TEAR.done)return;
    var cx=e.touches[0].clientX;
    TEAR.dx=Math.max(0,cx-TEAR.x0);
    var f=tearPaint(cx);
    /* ミシン目（TEAR_TEETH個）を越えるたびに一つずつ「パチッ」。既に切れている所から再開した時は鳴らさない */
    var nT=Math.max(2,TEAR_TEETH);
    var thr=function(k){return 0.04+k*0.92/(nT-1)-0.005;};
    if(TEAR.popN==null){TEAR.popN=0;while(TEAR.popN<nT&&f>=thr(TEAR.popN))TEAR.popN++;}
    while(TEAR.popN<nT&&f>=thr(TEAR.popN)){TEAR.popN++;try{tearPop();}catch(e){}}
    /* 紙を引っ張っている間の小刻みな振動: 2.5%進むごと（70ms以上あけて）に30msの細かい振動 */
    if(TEAR.bz==null){TEAR.bz=f;TEAR.bzT=0;}
    var nowT=Date.now();
    if(f-TEAR.bz>=0.025&&nowT-TEAR.bzT>=70){TEAR.bz=f;TEAR.bzT=nowT;try{if(typeof hapShort==='function')hapShort(30);}catch(e){}}
    if(f>=0.985){TEAR.done=true;tearOff();}
    return;
  }
  /* 後ろの画面を触らせない（レッスン表示中の透明な部分） */
  if(e.cancelable&&e.target&&e.target.closest&&e.target.closest('[data-lesson-scrim]'))e.preventDefault();
},{passive:false});
function tearRelease(){
  /* 途中で離しても戻さない。切れた紙は少しだけ垂れて止まり、その角度のまま残る */
  var T=TEAR.torn;
  if(T&&!TEAR.done&&T.X>0){
    if(T.cl){T.cl.style.transition='transform .9s cubic-bezier(.3,.6,.4,1)';T.cl.style.transform=tearPose(T.f,true);}
  }
  TEAR.el=null;TEAR.stub=null;TEAR.clone=null;TEAR.torn=null;TEAR.done=false;
}
document.addEventListener('touchend',function(){tearRelease();},{passive:true});
document.addEventListener('touchcancel',function(){tearRelease();},{passive:true});
document.addEventListener('keydown',function(e){
  var band=e.target&&e.target.closest&&e.target.closest('.tear-line');
  if(band&&(e.key==='Enter'||e.key===' ')){e.preventDefault();closeSheet();startUnitFlight(band.getAttribute('data-tear'));}
});
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target:null;if(!t)return;
  /* 支援技術のダブルタップなど（detail=0）だけ、クリックで破る */
  var band=t.closest('.tear-line');
  if(band&&e.detail===0){closeSheet();startUnitFlight(band.getAttribute('data-tear'));return;}
  /* 上の、重なっていない部分を押すと、前の画面に戻る */
  if(t.closest('[data-lesson-scrim]'))closeSheet();
});
/* ---- 記録タブ：飛び級できるレッスン ---- */
function skipListHTML(){
  var L=save.lang,ids=Object.keys(UNITS[L]||{}).filter(function(uid){return skipEligible(L,uid);}).slice(0,8);
  if(!ids.length)return '';
  return '<section class="card mode skip-list" aria-label="飛び級"><span class="lbl">SKIP ・ 飛び級</span><h2 class="jh">飛び級できるレッスン</h2>'+
    '<p class="dim">知っているレッスンは、飛び級テストに挑戦して飛ばせます。</p>'+
    ids.map(function(uid){return '<div class="skip-row" style="margin-top:8px"><span style="display:block;font-weight:700;margin-bottom:4px">'+esc(unitTitle(uid))+'</span>'+skipBtnHTML(L,uid)+'</div>';}).join('')+
    '</section>';
}
