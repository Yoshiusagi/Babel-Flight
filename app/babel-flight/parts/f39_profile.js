/* ================= プロフィール (its own page; the record page keeps its ID card and friends card) =================
   The page shows the pass (夢・学習言語・目標・連続・ランク), edits the name and the 夢, sets 公開/非公開 (the same setting
   the friends card reads: save.profVis), and lists the results and the stamps. Friends stay on the record page. */
function pfStampHTML(label,on){return '<span class="pf-stamp'+(on?' on':'')+'">'+label+'</span>';}
function pfVisText(v){return v?'公開：このプロフィールを開いた人は、全員この内容を見られます。':'非公開：フレンドだけが、この内容を見られます。';}
function profileHTML(){
  var now=Date.now(),rk=statusIdx(now),rank=RANKS[rk]||RANKS[0],p=profById(save.prof),lg=LANGS[save.lang];
  var nm=save.name&&save.name!=='PASSENGER'?save.name:'',vis=save.profVis===1?1:0;
  var t=null;try{t=examTarget(save.lang);}catch(e){}
  var goalTxt=t?t.name:(save.goal?'1日'+save.goal+'レッスン':'未設定');
  var streak=streakNow()||0;
  if(ACCT&&ACCT.me&&!SOC.data&&!SOC.busy&&!SOC.err)setTimeout(socLoad,0);
  var h=topBar('プロフィール');
  /* the pass */
  h+='<section class="pf-pass" aria-label="搭乗券">'+
    '<div class="pf-pass-top"><span class="lbl">BOARDING PASS</span><span class="pf-rank">'+esc(rank[0])+'</span></div>'+
    '<div class="pf-who"><span class="pf-av">'+avatarHTML()+'</span><b class="pf-name" translate="no">'+esc(nm||'PASSENGER')+'</b></div>'+
    '<div class="pf-route"><span class="pf-code">HND</span><span class="pf-line" aria-hidden="true"></span><span class="pf-code">'+esc(lg?lg.code:'---')+'</span></div>'+
    '<dl class="pf-dl">'+
    '<div><dt>将来の夢</dt><dd>'+esc(p?p.jp:'未設定')+'</dd></div>'+
    '<div><dt>学習言語</dt><dd>'+esc(lg?lg.name:'未設定')+'</dd></div>'+
    '<div><dt>目標</dt><dd>'+esc(goalTxt)+'</dd></div>'+
    '<div><dt>連続</dt><dd class="mono">'+streak+'日</dd></div>'+
    '</dl>'+
    '<div class="pf-tear" aria-hidden="true"></div>'+
    '<div class="pf-stub"><span class="lbl">'+(vis?'公開中':'非公開')+'</span><span class="pf-stamps">'+pfStampHTML('初便',save.flights>=1)+pfStampHTML('3日',streak>=3)+pfStampHTML('7日',streak>=7)+'</span></div>'+
    '</section>';
  /* edit */
  h+='<section class="card pf-edit"><div class="card-h"><h2 class="jh">編集</h2><span class="lbl">EDIT</span></div>'+
    '<label class="lbl" for="pname">名前(14文字まで)</label>'+
    '<input id="pname" maxlength="14" value="'+esc(save.name)+'" aria-label="名前" autocomplete="off" spellcheck="false">'+
    '<div class="row2"><button class="ghost" type="button" data-icon-open>アイコンを変える</button><button class="ghost" type="button" data-pf-prof>将来の夢を変える</button></div>'+
    '<p class="dim hint">学習言語と目標は、学習の設定から変わります。</p></section>';
  /* visibility */
  h+='<section class="card pf-vis"><div class="card-h"><h2 class="jh">公開設定</h2><span class="lbl">VISIBILITY</span></div>'+
    seg('data-soc-vis',String(vis),[['0','非公開'],['1','公開']])+
    '<p class="dim hint">'+esc(pfVisText(vis))+'</p></section>';
  /* results */
  h+='<section class="card pf-res"><div class="card-h"><h2 class="jh">実績</h2><span class="lbl">RESULTS</span></div>'+
    '<div class="pf-kpis">'+
    [['マイル',fmt(save.miles)],['レッスン',fmt(save.flights)],['連続日数',streak+'日'],['学習したフレーズ',fmt(totalLearned())],['定着したフレーズ',fmt(totalMastered())]].map(function(k){
      return '<div class="pf-kpi"><span class="lbl">'+k[0]+'</span><b class="mono">'+k[1]+'</b></div>';}).join('')+
    '</div></section>';
  /* friends: the list is on the record page */
  var n=SOC.data&&SOC.data.friends?SOC.data.friends.length:null;
  h+='<section class="card pf-fr"><div class="card-h"><h2 class="jh">フレンド</h2><span class="lbl">FRIENDS</span></div>'+
    (!ACCT||!ACCT.me?'<p class="dim">ログインすると、フレンドと公開プロフィールが使えます。</p>':
     '<p class="pf-fr-n">'+(n===null?'読み込み中…':'<b class="mono">'+n+'</b><small> / '+(SOC.data.max||30)+' 人</small>')+'</p>'+
     '<button class="ghost" type="button" data-tab="record">フレンドを見る</button>')+
    '</section>';
  return h;
}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest&&e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-pf-prof')){pickerBack='profile';go('picker');}
  if(t.hasAttribute('data-rec-settings')){openSettingsSheet();}
  if(t.hasAttribute('data-rec-style')){recStyle=t.getAttribute('data-rec-style');render();}
  if(t.hasAttribute('data-lower-style')){lowerStyle=t.getAttribute('data-lower-style');render();}
  if(t.hasAttribute('data-lower-tab')){lowerTab=t.getAttribute('data-lower-tab');render();}
  if(t.hasAttribute('data-lower-open')){openLowerSheet(t.getAttribute('data-lower-open'));}
});

/* the album photo as the icon: a square crop, 96px, saved as a small JPEG (about 5 KB; the server takes up to 12 KB) */
function iconPhotoSave(file){
  if(!file||!/^image\//.test(file.type||''))return;
  var url=URL.createObjectURL(file),img=new Image();
  img.onload=function(){
    var S=96,c=document.createElement('canvas'),x=c.getContext('2d'),side=Math.min(img.naturalWidth,img.naturalHeight);
    c.width=S;c.height=S;
    x.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,S,S);
    var d='';[0.72,0.5,0.35].some(function(q){d=c.toDataURL('image/jpeg',q);return d.length<=8000;});
    URL.revokeObjectURL(url);
    if(d.length>8000)return;
    save.icon=d;store();SOC.sentMe='';closeSheet();render();socMe();
  };
  img.onerror=function(){URL.revokeObjectURL(url);};
  img.src=url;
}
document.addEventListener('change',function(e){
  var t=e.target;if(!t||t.id!=='iconFile'||!t.files||!t.files[0])return;
  iconPhotoSave(t.files[0]);t.value='';
});
