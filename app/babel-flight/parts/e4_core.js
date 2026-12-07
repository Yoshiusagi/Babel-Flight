/* ================= UTILS ================= */
var $=function(id){return document.getElementById(id);};
var clamp=function(v,a,b){return v<a?a:v>b?b:v;};
var fmt=function(n){return Math.floor(n).toLocaleString('en-US');};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var reduceMotion=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function pad2(n){return (n<10?'0':'')+n;}
function dayStr(d){d=d||new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}
function yesterdayStr(){var d=new Date();d.setDate(d.getDate()-1);return dayStr(d);}
var MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function stampDate(s){var p=(s||dayStr()).split('-');return parseInt(p[2],10)+' '+MON[parseInt(p[1],10)-1]+' '+p[0];}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function seeded(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ================= ICONS ================= */
var PLANE_D='M14 0C14 -1.5 10 -2.2 4 -2.2L-3 -12.5L-7 -12.5L-4 -2.2L-11 -2.2L-15 -6L-18 -6L-16 -1.6L-18 0L-16 1.6L-18 6L-15 6L-11 2.2L-4 2.2L-7 12.5L-3 12.5L4 2.2C10 2.2 14 1.5 14 0Z';
function planeIcon(){return '<svg viewBox="-20 -14 36 28" aria-hidden="true"><path d="'+PLANE_D+'" fill="currentColor"/></svg>';}
/* profile icons (record screen ID card); '' = the default plane */
var ICONS=[['pilot','🧑‍✈️','パイロット'],['globe','🌏','地球'],['bag','🧳','スーツケース'],['map','🗺️','地図'],['music','🎧','音楽'],
  ['book','📚','本'],['sakura','🌸','さくら'],['bike','🚲','自転車'],['penguin','🐧','ペンギン'],['fox','🦊','キツネ'],['star','⭐','星'],
  /* silver status perk (kept once unlocked) */
  ['takeoff','🛫','離陸',1],['landing','🛬','着陸',1],['smallplane','🛩️','小型機',1],['heli','🚁','ヘリコプター',1],['compass','🧭','コンパス',1],['rocket','🚀','ロケット',1],
  /* ファーストクラスの間だけ ('F', f32_first.js) */
  ['bell','🛎️','コンシェルジュ','F'],['seat','💺','1Aシート','F'],['key','🗝️','ラウンジの鍵','F'],['moon','🌙','夜間飛行','F'],['tea','🫖','ティータイム','F'],['crown','👑','クラウン','F']];
var ICON_MAP={};ICONS.forEach(function(x){ICON_MAP[x[0]]=x;});
function avatarHTML(id){var sid=id===undefined?save.icon:id;if(typeof sid==='string'&&sid.indexOf('data:image/')===0)return '<span class="pfp pfp-img" role="img" aria-label="いまの写真"><img src="'+sid+'" alt=""></span>';var ic=ICON_MAP[sid];if(ic&&ic[3]==='F'&&id===undefined&&!(typeof fcOn==='function'&&fcOn()))ic=null;return ic?'<span class="pfp" role="img" aria-label="'+ic[2]+'">'+ic[1]+'</span>':planeIcon();}
function starIcon(on){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="'+(on?'var(--signal)':'none')+'" stroke="'+(on?'#b88a00':'var(--line)')+'" stroke-width="1.6" stroke-linejoin="round"/></svg>';}
function closeIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';}
function speakerIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';}
function barcodeSVG(seed){
  var r=seeded(hash(seed)),x=0,out='';
  while(x<200){var w=1+Math.floor(r()*4);if(r()>0.42)out+='<rect x="'+x+'" y="0" width="'+w+'" height="40" fill="currentColor"/>';x+=w+1+Math.floor(r()*2);}
  return '<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">'+out+'</svg>';
}

/* ================= SAVE ================= */
/* the font class for text in a learning language: Korean and Chinese need their own fonts; Japanese (learnt from
   another display language) keeps a Japanese font, and the class also keeps the translation away from it */
function lfc(L){return L==='ko'?'ko':L==='zh'?'zh':L==='ar'?'ar':L==='ja'?'ja':'';}
var KEY='babelflight.save.v1';
var OLD_ORDER=['checkin','inflight','immigration','hotel','restaurant','city','atc1','atc2'];
function blankProg(){var p={};ORDER.forEach(function(k){p[k]={items:{},units:{}};});return p;}
function defaults(){return {v:2,t:0,name:'PASSENGER',icon:'',rz:0,lang:'ko',prof:'',level:'mid',lv:{},nw:'',why:'',weak:[],why0:0,seen:'',goal:2,onboarded:false,theme:'auto',sound:true,mode:'daily',amb:false,tap:true,pos:{},
  miles:0,flights:0,streak:0,lastDay:'',bestStreak:0,dly:[],wb:{},trip:null,daily:{d:'',n:0},hid:{},mh:null,st:null,cap:0,tq:0,enVar:'us',acc:{},rem:{},stMax:0,accent:'',atcApt:{},atcAcc:1,df:null,kk:null,prog:blankProg()};}
function mergeSave(raw){
  var d=defaults();
  if(!raw||typeof raw!=='object')return d;
  Object.keys(d).forEach(function(k){if(raw[k]!==undefined&&k!=='prog'&&k!=='daily')d[k]=raw[k];});
  if(raw.daily&&typeof raw.daily==='object'){
    if(raw.daily.d!==undefined)d.daily={d:raw.daily.d,n:raw.daily.n||0};
    else{var ks=Object.keys(raw.daily);if(ks.length)d.daily={d:ks[0],n:raw.daily[ks[0]]||0};}
  }
  ORDER.forEach(function(k){
    var p=raw.prog&&raw.prog[k];if(!p)return;
    var items={};
    Object.keys(p.items||{}).forEach(function(key){
      var m=/^(\d+)\.(\d+)$/.exec(key);
      if(m&&OLD_ORDER[+m[1]])items[OLD_ORDER[+m[1]]+'.'+m[2]]=p.items[key];
      else items[key]=p.items[key];
    });
    d.prog[k].items=items;d.prog[k].units=p.units||{};
  });
  /* progress in a language this version doesn't know yet (made by a newer version) is kept as it is */
  if(raw.prog&&typeof raw.prog==='object')Object.keys(raw.prog).forEach(function(k){
    if(ORDER.indexOf(k)<0&&/^[a-z]{2}$/.test(k)&&raw.prog[k]&&typeof raw.prog[k]==='object')d.prog[k]=raw.prog[k];
  });
  if(ORDER.indexOf(d.lang)<0)d.lang='ko';
  if(d.prof==='study'){d.prof='';if(d.mode==='job'){d.mode='study';ORDER.forEach(function(l){if(typeof d.pos[l+'-job']==='number')d.pos[l+'-study']=d.pos[l+'-job'];});}}
  if(d.prof&&!profById(d.prof))d.prof='';
  if(['beg','mid','adv'].indexOf(d.level)<0)d.level='mid';
  /* レベルは言語ごと (lv). An older save had one level for everything: it becomes the level of every language already
     started; a language never opened asks for its own level the first time. A はじめて language shows はじめの一歩 first,
     so the map position of its 日常会話 path moves one stop along (unless あいさつ is already flown). */
  var lv={};
  if(raw.lv&&typeof raw.lv==='object')Object.keys(raw.lv).forEach(function(l){if(/^[a-z]{2}$/.test(l)&&['beg','mid','adv'].indexOf(raw.lv[l])>=0)lv[l]=raw.lv[l];});
  else if(d.onboarded)ORDER.forEach(function(l){
    var u=d.prog[l]&&d.prog[l].units,st=l===d.lang;if(u)for(var id in u)if(u[id]&&u[id].n>0)st=true;
    if(!st)return;lv[l]=d.level;
    if(d.level==='beg'&&!(u&&u.greet&&u.greet.n>0)&&d.pos&&typeof d.pos[l+'-daily']==='number'&&d.pos[l+'-daily']>=0)d.pos[l+'-daily']++;
  });
  d.lv=lv;
  if(d.nw!=='card'&&d.nw!=='hint')d.nw='';
  if(typeof d.why!=='string'||!/^[a-z]{0,8}$/.test(d.why))d.why='';
  d.weak=Array.isArray(d.weak)?d.weak.filter(function(x,i,a){return typeof x==='string'&&/^[a-z]{1,8}$/.test(x)&&a.indexOf(x)===i;}).slice(0,8):[];
  d.why0=+d.why0>0?+d.why0:0;
  if(typeof d.seen!=='string'||!/^[0-9.]{0,16}$/.test(d.seen))d.seen='';
  d.goal=clamp(parseInt(d.goal,10)||2,1,5);
  if(d.mode!=='job'&&d.mode!=='study'&&d.mode!=='exam')d.mode='daily';
  if(typeof d.icon!=='string'||!ICON_MAP[d.icon])d.icon='';
  d.rz=+d.rz||0;
  /* miles per day (for the 6-month status); older saves start with their total as of today */
  var mh={};
  if(raw.mh&&typeof raw.mh==='object'){Object.keys(raw.mh).forEach(function(k){var v=+raw.mh[k];if(/^\d{4}-\d\d-\d\d$/.test(k)&&v>0)mh[k]=Math.round(v);});}
  else if(d.miles>0)mh[dayStr()]=Math.round(+d.miles||0);
  d.mh=mh;
  var st=raw.st;d.st=(st&&typeof st==='object'&&st.lv>=0&&st.lv<RANKS.length&&+st.until>0)?{lv:Math.floor(st.lv),until:+st.until}:null;
  if(d.enVar!=='uk')d.enVar='us';
  var acc={},rem={};
  ORDER.forEach(function(l){
    var a=raw.acc&&raw.acc[l];if(a&&+a.n>0&&+a.a>=0&&+a.a<=1)acc[l]={a:+a.a,n:Math.floor(+a.n)};
    var r=raw.rem&&raw.rem[l];
    if(Array.isArray(r))rem[l]=r.filter(function(x){return x&&typeof x.u==='string'&&UNITS[l][x.u]&&Array.isArray(x.k)&&x.k.length;}).slice(0,6).map(function(x){
      return {u:x.u,k:x.k.filter(function(k){return typeof k==='string'&&/^.+\.\d+$/.test(k);}).slice(0,8),t:+x.t||0};}).filter(function(x){return x.k.length;});
  });
  d.acc=acc;d.rem=rem;
  d.stMax=Math.max(0,Math.min(RANKS.length-1,Math.floor(+d.stMax||0)));
  if(typeof d.accent!=='string'||!/^[a-z]{0,10}$/.test(d.accent))d.accent='';
  /* the AI管制官's airport per course and 訛りの強さ (f43_accent.js) */
  var aa={};if(raw.atcApt&&typeof raw.atcApt==='object')Object.keys(raw.atcApt).forEach(function(l){var v=raw.atcApt[l];if(/^[a-z]{2}$/.test(l)&&typeof v==='string'&&/^[A-Z]{3}$/.test(v))aa[l]=v;});
  d.atcApt=aa;if(d.atcAcc!==0&&d.atcAcc!==2)d.atcAcc=1;
  d.cap=+d.cap>0?+d.cap:0;d.tq=+d.tq>0?Math.floor(+d.tq):0;
  /* DUTY FREE (f44_duty.js): items, what is worn, miles exchanged, yen per month, the monthly limit */
  d.df=raw.df&&typeof raw.df==='object'?(typeof DF_MAP==='object'&&DF_MAP?dfClean(raw.df):raw.df):null;
  d.kk=kkClean(raw.kk);
  return d;
}
/* 国語の検定 (f46_kokugo.js): the level chosen, the best score of each step, the questions answered wrong */
function kkClean(x){
  if(!x||typeof x!=='object')return null;
  var key=/^[a-z0-9]{2,6}$/,o={sel:typeof x.sel==='string'&&key.test(x.sel)?x.sel:'',b:{},w:{},m:{}};
  ['b','w','m'].forEach(function(f){
    var s=x[f];if(!s||typeof s!=='object')return;
    Object.keys(s).slice(0,40).forEach(function(k){
      var v=s[k];if(!key.test(k)||!Array.isArray(v))return;
      if(f==='b')o.b[k]=v.slice(0,40).map(function(n){return n==null?null:Math.max(0,Math.min(40,Math.floor(+n||0)));});
      else if(f==='w')o.w[k]=v.filter(function(q){return typeof q==='string'&&/^m?\d{1,2}\.\d{1,3}$/.test(q);}).slice(-300);
      else o.m[k]=v.slice(0,10).filter(function(r){return r&&typeof r==='object';}).map(function(r){return {d:+r.d||0,s:Math.floor(+r.s||0),t:Math.floor(+r.t||0),v:Math.floor(+r.v||1)};});
    });
  });
  return o;
}
function loadLocal(){try{return mergeSave(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){return defaults();}}
var save=loadLocal();
function persistLocal(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}}
var cloud={doc:null,ready:false,timer:0,busy:false,again:false};
function store(){save.t=Date.now();persistLocal();pushCloud();}
function pushCloud(){
  if(!cloud.doc)return;
  clearTimeout(cloud.timer);
  cloud.timer=setTimeout(function(){
    if(cloud.busy){cloud.again=true;return;}
    cloud.busy=true;
    cloud.doc.set({v:2,t:save.t,s:JSON.stringify(save)}).catch(function(){}).then(function(){
      cloud.busy=false;if(cloud.again){cloud.again=false;pushCloud();}
    });
  },1500);
}
function initCloud(){
  if(!window.claude||typeof claude.use!=='function')return;
  Promise.all([claude.use('db'),claude.use('user')]).then(function(r){
    var db=r[0],user=r[1];
    if(!db||!user)return null;
    return user.id().then(function(id){
      if(!id)return null;
      cloud.doc=db.doc('data/users/'+id+'/app');
      return cloud.doc.get();
    });
  }).then(function(snap){
    if(!cloud.doc)return;
    cloud.ready=true;
    var d=snap&&snap.exists?snap.data():null;
    if(d&&d.s){
      var remote=null;try{remote=mergeSave(JSON.parse(d.s));remote.t=d.t||0;}catch(e){}
      if(remote&&remote.t>(save.t||0)&&view!=='flight'&&view!=='atc'){save=remote;persistLocal();applyTheme();if(save.onboarded&&view==='onboard')view='home';render();return;}
    }
    if(save.flights>0||save.t>0)pushCloud();
  }).catch(function(){});
}

/* ================= PROGRESS HELPERS ================= */
var DAY=86400000;
function ik(uid,i){return uid+'.'+i;}
function unitOf(lang,uid){return UNITS[lang][uid];}
function itemRec(lang,uid,i){return save.prog[lang].items[ik(uid,i)]||{b:0,d:0};}
function unitRec(lang,uid){return save.prog[lang].units[uid]||{n:0,stars:0,last:''};}
function unitMastery(lang,uid){
  var u=unitOf(lang,uid),s=0;
  if(u.kind==='scene')return (unitRec(lang,uid).stars||0)/3;
  for(var i=0;i<u.items.length;i++)s+=Math.min(itemRec(lang,uid,i).b,4)/4;
  return s/u.items.length;
}
function unitDue(lang,uid){
  var n=0,now=Date.now(),u=unitOf(lang,uid);
  for(var i=0;i<u.items.length;i++){var r=itemRec(lang,uid,i);if(r.b>=1&&r.d<=now)n++;}
  return n;
}
function eachItem(lang,fn){ALL_IDS[lang].forEach(function(uid){unitOf(lang,uid).items.forEach(function(it,i){fn(uid,i,itemRec(lang,uid,i));});});}
function dueList(lang){
  var out=[],now=Date.now();
  eachItem(lang,function(uid,i,r){if(r.b>=1&&r.d<=now)out.push({uid:uid,i:i,d:r.d});});
  out.sort(function(a,b){return a.d-b.d;});
  return out;
}
function learnedList(lang){var out=[];eachItem(lang,function(uid,i,r){if(r.b>=1)out.push({uid:uid,i:i});});return out;}
function weakList(lang){
  var out=[];
  eachItem(lang,function(uid,i,r){if((r.m||0)>0&&(r.k||0)<2)out.push({uid:uid,i:i,m:r.m});});
  out.sort(function(a,b){return b.m-a.m;});
  return out;
}
function nextDueIn(lang){var m=Infinity;eachItem(lang,function(uid,i,r){if(r.b>=1&&r.d<m)m=r.d;});return m===Infinity?null:m;}
function pathSections(lang){
  if(typeof uiModeOpen==='function'&&!uiModeOpen(save.mode))return [];
  if(save.mode==='exam'&&typeof examSections==='function'){var xs=examSections(lang);if(xs)return xs;}
  if(save.mode==='job'){
    var p=profById(save.prof);
    if(!p||!jobOpen(p.id))return [];
    var pids=p.units[lang].filter(function(u){return !!UNITS[lang][u];});
    return pids.length?[{key:p.id,title:p.jp+'の専門会話',sub:p.en+' ・ 仕事で使う会話',ids:pids,prof:p}]:[];
  }
  if(save.mode==='study'){
    var has=function(ids){return ids.filter(function(u){return !!UNITS[lang][u];});};
    return [
      {key:'study-talk',title:'留学先の学校で話す',sub:'自己紹介・先生への質問・ホームステイ・学校生活',ids:has(STUDY_TALK)},
      {key:'study-subj',title:'授業の用語',sub:'数学・理科・社会・国語・歴史・音楽・体育・情報',ids:has(STUDY_SUBJ)}
    ];
  }
  var secs=[
    {key:'basic',title:'基本の日常会話',sub:'あいさつ・自己紹介・数字・気持ち',ids:dailyIds(lang)},
    {key:'travel',title:'旅行フレーズ',sub:'空港・機内・入国・ホテル・街',ids:LANGS[lang].units.map(function(u){return u.id;})},
    {key:'scenes',title:'旅行の場面で話す',sub:'入国審査からトラブルまで、会話で練習',ids:TRAVEL_SC.slice()}
  ].concat(localOn(lang)?[{key:'local',title:'現地の人と英語で話す',sub:'旅先の人が、その国の訛りのある英語で話しかけてくる',ids:['sc-local']}]:[]);
  /* 学ぶ理由「旅行」: the travel phrases and scenes come first */
  if(save.why==='travel')secs=[secs[1],secs[2],secs[0]].concat(secs.slice(3));
  if(firstOn(lang))secs.unshift({key:'first',title:'はじめの一歩',sub:'はい・いいえ・ありがとう … 短い言葉から',ids:['first']});
  return secs.concat(lang==='en'&&UNITS.en.usuk?[{key:'usuk',title:'アメリカ英語とイギリス英語',sub:'同じ意味でも、国によって言い方やつづりが変わる',ids:['usuk']}]:[]).concat(tripSecs(lang));
}
function pathIds(lang){var a=[];pathSections(lang).forEach(function(s){a=a.concat(s.ids);});return a;}
function unitsDone(lang,ids){var n=0;(ids||pathIds(lang)).forEach(function(uid){if(unitRec(lang,uid).n>0)n++;});return n;}
/* フライト遅延チケット: one a week (Monday to Sunday, of the day missed). Missing a single day doesn't break the
   streak: the next lesson uses the ticket by itself and covers that day (save.dly: the days covered). */
function dayAgo(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return dayStr(d);}
function weekOfDay(s){var p=String(s).split('-'),d=new Date(+p[0],+p[1]-1,+p[2],12);d.setDate(d.getDate()-((d.getDay()+6)%7));return dayStr(d);}
function dlyList(){return Array.isArray(save.dly)?save.dly.filter(function(x){return typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);}):[];}
function dlyFree(day){var w=weekOfDay(day);return !dlyList().some(function(x){return weekOfDay(x)===w;});}
/* yesterday was missed, the day before was flown, and that week's ticket is unused: today keeps the streak */
function dlyPending(){return save.streak>0&&save.lastDay===dayAgo(2)&&dlyFree(dayAgo(1));}
function streakNow(){return(save.lastDay===dayStr()||save.lastDay===yesterdayStr()||dlyPending())?save.streak:0;}
function todayCount(){return save.daily&&save.daily.d===dayStr()?save.daily.n:0;}
function rankIdx(m){var r=0;for(var i=0;i<RANKS.length;i++)if(m>=RANKS[i][2])r=i;return r;}
/* miles earned in the last 6 months (never more than the lifetime total) */
function milesWindow(now){var from=dayStr(new Date((now||Date.now())-STATUS_DAYS*DAY)),n=0,mh=save.mh||{};Object.keys(mh).forEach(function(k){if(k>from)n+=mh[k]||0;});return Math.min(n,save.miles||0);}
/* the status shown now: the one kept from the last 6 months, or what the recent miles reach */
function statusIdx(now){now=now||Date.now();var w=rankIdx(milesWindow(now)),st=save.st;return st&&st.until>now?Math.max(st.lv,w):w;}
/* after a lesson: record the miles; reaching (or holding) a status keeps it for 6 more months */
function statusEarn(add){
  var now=Date.now(),today=dayStr(),from=dayStr(new Date(now-(STATUS_DAYS+14)*DAY));
  if(!save.mh)save.mh={};
  save.mh[today]=(save.mh[today]||0)+add;
  Object.keys(save.mh).forEach(function(k){if(k<from)delete save.mh[k];});
  var R=rankIdx(milesWindow(now)),cur=save.st&&save.st.until>now?save.st.lv:-1,firstCap=false;
  if(R>=cur)save.st={lv:R,until:now+STATUS_DAYS*DAY};
  save.stMax=Math.max(save.stMax||0,statusIdx(now));
  if(R===RANKS.length-1&&!save.cap){save.cap=now;firstCap=true;}
  return firstCap;
}
function fmtDate(ms){var d=new Date(ms);return d.getFullYear()+'.'+pad2(d.getMonth()+1)+'.'+pad2(d.getDate());}
function unitIndex(lang,uid){return Math.max(0,ALL_IDS[lang].indexOf(uid));}
function flightNo(lang,uid){return 'BF'+(ORDER.indexOf(lang)+1)+pad2(unitIndex(lang,uid)+1);}
function gateNo(lang,uid){return LANGS[lang].letter+(unitIndex(lang,uid)+1);}
function totalMastered(){var n=0;ORDER.forEach(function(l){eachItem(l,function(uid,i,r){if(r.b>=4)n++;});});return n;}
function totalLearned(){var n=0;ORDER.forEach(function(l){n+=learnedList(l).length;});return n;}
function unitTitle(uid){return UM[uid]?UM[uid].jp:uid;}
function unitLat(uid){return UM[uid]?UM[uid].lat:uid.toUpperCase();}

/* ================= THEME ================= */
var rootEl=document.documentElement,origTheme=rootEl.getAttribute('data-theme');
function applyTheme(){
  var t=save.theme;
  if(t==='light'||t==='dark')rootEl.setAttribute('data-theme',t);
  else if(origTheme)rootEl.setAttribute('data-theme',origTheme);
  else rootEl.removeAttribute('data-theme');
  if(typeof applyAccent==='function')applyAccent();
}

/* ================= AUDIO + SPEECH ================= */
var ac=null;
function audio(){
  if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){ac=null;}}
  if(ac&&ac.state==='suspended'){try{ac.resume();}catch(e){}}
  return ac;
}
function tone(f,d,type,vol,delay,slide){
  if(!save.sound)return;var a=audio();if(!a)return;
  try{
    var t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.08,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+0.05);
  }catch(e){}
}
function clack(){
  if(!save.sound)return;var a=audio();if(!a)return;
  try{
    var n=Math.floor(a.sampleRate*0.018),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
    for(var i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
    s.buffer=b;f.type='bandpass';f.frequency.value=1800+Math.random()*1200;g.gain.value=0.18;
    s.connect(f);f.connect(g);g.connect(a.destination);s.start();
  }catch(e){}
}
function chimeOK(){tone(988,0.5,'sine',0.07,0);tone(1319,0.7,'sine',0.06,0.12);}
function chimeBad(){tone(180,0.35,'triangle',0.1,0,-70);tone(140,0.4,'triangle',0.08,0.12,-50);}
function chimeLand(){tone(784,0.6,'sine',0.08,0);tone(988,0.9,'sine',0.07,0.35);tone(784,0.9,'sine',0.05,0.75);}
/* スタンプを押す音: 低いドンという打撃音 + 紙の上で跳ねる短いノイズ */
function stampSound(){
  if(!save.sound)return;var a=audio();if(!a)return;
  try{
    var n=Math.floor(a.sampleRate*0.09),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
    for(var i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
    s.buffer=b;f.type='lowpass';f.frequency.value=900;g.gain.value=0.5;
    s.connect(f);f.connect(g);g.connect(a.destination);s.start();
  }catch(e){}
  tone(120,0.18,'sine',0.09,0,-40);
}
/* 搭乗チャイム（ピンポーン） */
function boardChime(){tone(1046,0.35,'sine',0.05,0);tone(784,0.6,'sine',0.05,0.28);}
/* ランクアップのファンファーレ */
function rankUpSound(){[523,659,784,1046].forEach(function(f,i){tone(f,0.3,'triangle',0.06,i*0.11);});tone(1046,0.8,'sine',0.05,0.5);}
/* ボタンを押した時の小さなカチッ音（ごく短く、音量は控えめ） */
function tapTick(){tone(1900,0.025,'square',0.012,0);}
/* ---- 場面ごとの音（質感を変えて聞き分けやすく） ---- */
function noiseBurst(dur,type,freq,vol,delay){
  if(!save.sound)return;var a=audio();if(!a)return;
  try{
    var n=Math.floor(a.sampleRate*dur),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
    for(var i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime+(delay||0);
    s.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol;
    s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);
  }catch(e){}
}
/* 単語（問題）をめくる: 紙がシャッと滑る音 */
function pageFlip(){noiseBurst(0.16,'bandpass',2600,0.22,0);}
/* 録音の開始: 短いピッ */
function recBeep(){tone(1400,0.08,'sine',0.05,0);}
/* マイルがたまる: 小さなコイン音「チリン」が連続 */
function coinSound(){[1319,1568,1976,2637].forEach(function(f,i){tone(f,0.16,'triangle',0.04,i*0.06);});}
/* コンボの節目（5問目以降）: 上がっていくアルペジオ */
function arpeggioUp(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,0.3,'sine',0.05,i*0.08);});}
/* 日次目標の達成: ベルの「ピンポーン」（搭乗チャイムとは音色を変える） */
function bellPingPong(){tone(1046,0.9,'triangle',0.06,0);tone(1318,1.2,'triangle',0.05,0.35);}
/* レッスンへ入る: 扉が閉まるような金属のガチャッ */
function doorClick(){noiseBurst(0.05,'highpass',3500,0.3,0);tone(1800,0.03,'square',0.03,0);}
/* 復習に入る: やわらかい「ポン」 */
function softPon(){tone(660,0.25,'sine',0.05,0,-80);}
/* 読み込み失敗: 低い「ブー」 */
function failBoo(){tone(160,0.5,'sawtooth',0.035,0,-30);tone(120,0.5,'sawtooth',0.035,0.15,-20);}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('button,.card,.slot'):null;
  if(t&&!t.disabled)tapTick();
  if(t&&t.getAttribute&&t.getAttribute('data-mode')==='review'&&!t.disabled){try{softPon();}catch(err){}}
},true);
/* iPhone app: navigator.vibrate does nothing inside the native WebView, so use the Haptics plugin (hapt) */
function buzz(ms){if(BF_APP){try{hapt('tap');}catch(e){}return;}try{if(navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
var tts={ok:('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window),voices:[]};
function loadVoices(){try{tts.voices=speechSynthesis.getVoices()||[];}catch(e){}}
if(tts.ok){loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices;}catch(e){}}
/* ---- the most natural voice the device has ----
   iPhone, iPad and Mac also list joke voices (Bubbles, Zarvox …) and the robotic "Eloquence" voices (Eddy, Flo,
   Reed …), often before the good ones. Skip those, and prefer downloaded Enhanced/Premium voices, Microsoft's
   "Online (Natural)" voices (Edge) and Google's voices (Chrome). */
var VOICE_JOKE=/^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
var VOICE_M=/\bmale\b|daniel|\balex\b|aaron|arthur|evan|nathan|\btom\b|\bguy\b|ryan|thomas|david|\bmark\b|george|gordon|oliver|james|\blee\b|rishi|william|christopher|\beric\b|roger|andrew|brian|steffan|jorge|diego|juan|pablo|carlos|alvaro|luca|cosimo|diego|giorgio|injoon|hyunsu|otoya|hattori|ichiro|keita/i,
    VOICE_F=/female|google us english|google español|google italiano|google 한국의|samantha|karen|moira|tessa|victoria|susan|zira|\bkate\b|serena|allison|\bava\b|jenny|aria|libby|sonia|emma|martha|catherine|nicky|\bzoe\b|michelle|natasha|clara|joanna|salli|kimberly|monica|paulina|marisol|helena|elsa|alice|federica|isabella|elvira|yuna|sunhi|sun-hi|kyoko|o-ren|nanami|haruka|ayumi|ting-ting|mei-jia|sin-ji|xiaoxiao|huihui|yaoyao/i;
function voiceScore(v){
  var n=String(v.name||''),u=String(v.voiceURI||''),s=0;
  if(VOICE_JOKE.test(n)||/eloquence|novelty/i.test(u))return -100;
  if(/espeak/i.test(n+' '+u))s-=50;
  if(/premium/i.test(n+' '+u))s+=40;else if(/enhanced|neural|natural/i.test(n+' '+u))s+=30;
  if(/microsoft/i.test(n)&&/online/i.test(n))s+=35;
  if(/^google\b/i.test(n))s+=20;
  if(/siri/i.test(u))s+=20;
  if(/desktop/i.test(n))s-=10;
  return s;
}
function voiceSex(v){var n=String(v.name||'');return VOICE_F.test(n)?'f':VOICE_M.test(n)?'m':'';}
/* voices for a language, best first: the exact locale, then the main locales, then the rest; joke voices never */
function voicesFor(code){
  var c=String(code).toLowerCase().replace('_','-'),p=c.slice(0,2),nl=function(v){return String(v.lang||'').replace('_','-').toLowerCase();};
  var main=/^(en-(us|gb|au|ca|ie|nz)|es-es|it-it|ko-kr|ja-jp|zh-cn|fr-fr|de-de|pt-br)$/;
  return (tts.voices||[]).map(function(v,i){var l=nl(v),sc=voiceScore(v);return {v:v,i:i,ok:l.slice(0,2)===p&&sc>-100,k:(l===c?1000:main.test(l)?500:0)+sc};})
    .filter(function(x){return x.ok;}).sort(function(a,b){return b.k-a.k||a.i-b.i;}).map(function(x){return x.v;});
}
/* the best voice of a sex ('m' / 'f'), else one that is not clearly the other sex, else the best */
function voicePick(code,sex){
  var vs=voicesFor(code);if(!sex)return vs[0]||null;
  return vs.filter(function(v){return voiceSex(v)===sex;})[0]||vs.filter(function(v){return !voiceSex(v);})[0]||vs[0]||null;
}
function voiceFor(code){return voicePick(code,'');}
/* long text read as one utterance can stop halfway (Chrome) or sound flat: read it sentence by sentence */
function ttsChunks(text){
  var t=String(text).replace(/\s+/g,' ').trim(),out=[],cur='',re=/[^.!?。！？]+(?:[.!?。！？]+["'”’)]*|$)\s*/g,m;
  while((m=re.exec(t))&&m[0]){
    var piece=m[0];cur+=piece;
    if(!/\s$/.test(piece)&&re.lastIndex<t.length)continue;   /* 3.5, U.S. — no space, no new sentence */
    /* "Mr. Brown", "a.m." and short bits stay with the next sentence */
    if(/\b(Mr|Mrs|Ms|Dr|St|Mt|vs|etc|No|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K)\.\s*$/i.test(cur)||cur.trim().length<12)continue;
    out.push(cur.trim());cur='';
  }
  if(cur.trim())out.push(cur.trim());
  return out.length?out:[t];
}
/* speak the sentences one after another; done() once at the end (or on an error) */
function ttsQueue(text,setup,done){
  var parts=ttsChunks(text),fired=false,fin=function(){if(fired)return;fired=true;done&&done();};
  parts.forEach(function(p,i){
    var u=new SpeechSynthesisUtterance(p);setup(u);
    u.onerror=fin;if(i===parts.length-1)u.onend=fin;
    speechSynthesis.speak(u);
  });
}
/* ---- recorded voices ----
   Natural voices recorded ahead of time (babel-flight/voice, .github/workflows/voices.yml) for the interview examiners
   and the mock tests' listening, served from /voice/<set>/<key>.mp3 (a set: a voice, or a voice at one speed such as
   af_heart-82). A line plays from the recordings only when every sentence of it (ttsChunks) has one in that set;
   otherwise the device's voice reads it, as before. Files are kept compressed and decoded just before they play. */
var REC={load:null,idx:null,src:null,files:null};
function recIdx(){
  if(REC.load)return REC.load;
  var can=typeof fetch==='function'&&!!(window.crypto&&crypto.subtle)&&typeof TextEncoder==='function'&&typeof Set==='function'&&typeof Map==='function'&&(bfOnSite()||BF_APP);
  REC.load=(can?fetch(bfSiteUrl('/voice/index.json')).then(function(r){return r.ok?r.json():null;}):Promise.resolve(null))
    .then(function(j){var o={};if(j&&j.voices)for(var v in j.voices)o[v]=new Set(j.voices[v]);REC.idx=o;return o;})
    .catch(function(){REC.idx={};return REC.idx;});
  return REC.load;
}
function recKey(set,s){
  return crypto.subtle.digest('SHA-1',new TextEncoder().encode(set+'|'+s)).then(function(b){var a=new Uint8Array(b),h='';for(var i=0;i<8;i++)h+=('0'+a[i].toString(16)).slice(-2);return h;});
}
function recFile(u){
  if(!REC.files)REC.files=new Map();
  var p=REC.files.get(u);
  if(!p){
    p=fetch(u).then(function(r){if(!r.ok)throw new Error('http');return r.arrayBuffer();});
    p.catch(function(){REC.files.delete(u);});
    REC.files.set(u,p);
    if(REC.files.size>600)REC.files.delete(REC.files.keys().next().value);   /* about 20 KB each */
  }
  return p;
}
/* the files of a line's sentences, or null when any of them has no recording */
function recUrls(set,text){
  return recIdx().then(function(idx){
    var have=idx&&idx[set];if(!have)return null;
    return Promise.all(ttsChunks(text).map(function(p){return recKey(set,p);})).then(function(keys){
      return keys.every(function(k){return have.has(k);})?keys.map(function(k){return bfSiteUrl('/voice/'+set+'/'+k+'.mp3');}):null;
    });
  }).catch(function(){return null;});
}
/* fetch a line ahead, so it is ready when its turn comes */
function recFetch(set,text){recUrls(set,text).then(function(us){if(us)us.forEach(function(u){recFile(u).catch(function(){});});});}
/* the decoded sentences of a line, or null */
function recGet(set,text){
  return recUrls(set,text).then(function(us){
    var ctx=us&&audio();if(!ctx)return null;
    return Promise.all(us.map(function(u){return recFile(u).then(function(ab){return new Promise(function(res,rej){
      var r=ctx.decodeAudioData(ab.slice(0),res,rej);if(r&&r.then)r.catch(rej);
    });});}));
  }).catch(function(){return null;});
}
/* plays the sentences one after another while alive() says so; done() after the last */
function recPlay(bufs,alive,done){
  var ctx=audio(),i=0;
  (function next(){
    if(!alive())return;
    if(i>=bufs.length){done();return;}
    var s=ctx.createBufferSource();s.buffer=bufs[i++];s.connect(ctx.destination);REC.src=s;
    s.onended=function(){if(REC.src===s)REC.src=null;if(alive())setTimeout(next,i<bufs.length?220:0);};
    try{s.start();}catch(e){done();}
  })();
}
function recLen(bufs){var t=0;bufs.forEach(function(b){t+=b.duration||0;});return t+bufs.length*0.25;}
function recStop(){var s=REC.src;REC.src=null;if(s){s.onended=null;try{s.stop();}catch(e){}}}
/* on a tap: wake the audio (iPhone / iPad play nothing until a tap has started it) */
function recWake(){
  var ctx=audio();
  if(ctx){try{var b=ctx.createBuffer(1,1,22050),s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start(0);}catch(e){}}
  recIdx();
}
function ttsAvail(code){if(!tts.ok)return false;if(!tts.voices.length)return true;return !!voiceFor(code);}
function speak(text,code,slow,force){
  if(!tts.ok)return;if(!force&&!save.sound)return;
  try{
    speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(String(text).replace(/\u2060/g,''));u.lang=code;
    var v=voiceFor(code);if(v)u.voice=v;
    u.rate=slow?0.6:0.9;speechSynthesis.speak(u);
  }catch(e){}
}

/* ================= SPLIT-FLAP BOARD ================= */
var CH_LAT='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
var CH_KO='가나다라마바사아자차카타파하한국어서울공항비행기';
var HANGUL=/[가-힣]/;
function randCh(target){
  var pool=HANGUL.test(target)?CH_KO:CH_LAT;
  return pool.charAt(Math.floor(Math.random()*pool.length));
}
function Board(host){this.host=host;this.cols=0;this.rows=0;this.cells=[];this.text=null;}
Board.prototype.layout=function(text,minCols){
  var up=text.toUpperCase(),words=up.split(/\s+/).filter(Boolean),longest=0;
  words.forEach(function(w){if(w.length>longest)longest=w.length;});
  var cols=Math.max(minCols,longest),lines=[],cur='';
  words.forEach(function(w){
    if(!cur)cur=w;else if((cur+' '+w).length<=cols)cur+=' '+w;else{lines.push(cur);cur=w;}
  });
  if(cur)lines.push(cur);
  var rows=Math.max(3,lines.length),off=Math.floor((rows-lines.length)/2),grid=[];
  for(var r=0;r<rows;r++){
    var line=lines[r-off]||'',pad=Math.floor((cols-line.length)/2),arr=[];
    for(var c=0;c<cols;c++){var ch=line.charAt(c-pad);arr.push(c>=pad&&ch?ch:' ');}
    grid.push(arr);
  }
  return {cols:cols,rows:rows,grid:grid};
};
Board.prototype.build=function(cols,rows){
  var h='<div class="bgrid" style="--cols:'+cols+'">',r,c;
  for(r=0;r<rows;r++){h+='<div class="brow">';for(c=0;c<cols;c++)h+='<div class="cell"><div class="h t"><span></span></div><div class="h b"><span></span></div><div class="f ft"><span></span></div><div class="f fb"><span></span></div></div>';h+='</div>';}
  h+='</div>';
  this.host.innerHTML=h;
  var els=this.host.querySelectorAll('.cell');
  this.cells=[];
  for(var i=0;i<els.length;i++){
    var e=els[i];
    this.cells.push({el:e,top:e.querySelector('.t span'),bot:e.querySelector('.b span'),ft:e.querySelector('.ft'),fb:e.querySelector('.fb'),
      ftS:e.querySelector('.ft span'),fbS:e.querySelector('.fb span'),cur:' ',target:' ',steps:0,busy:false});
  }
  this.cols=cols;this.rows=rows;
};
function setTxt(s,ch){s.textContent=ch===' '?'':ch;}
function flipStep(cell,from,to,done){
  var T=48;
  if(reduceMotion||!cell.ft.animate){setTxt(cell.top,to);setTxt(cell.bot,to);done();return;}
  setTxt(cell.top,to);setTxt(cell.bot,from);setTxt(cell.ftS,from);setTxt(cell.fbS,to);
  cell.ft.style.visibility='visible';cell.fb.style.visibility='visible';
  var a=cell.ft.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(-90deg)'}],{duration:T,easing:'ease-in',fill:'forwards'});
  var b=cell.fb.animate([{transform:'rotateX(90deg)'},{transform:'rotateX(0deg)'}],{duration:T,delay:T,easing:'ease-out',fill:'both'});
  b.onfinish=function(){
    setTxt(cell.bot,to);cell.ft.style.visibility='hidden';cell.fb.style.visibility='hidden';
    try{a.cancel();b.cancel();}catch(e){}
    done();
  };
}
function runCell(cell){
  (function loop(){
    if(cell.cur===cell.target&&cell.steps<=0){cell.busy=false;return;}
    var nxt;
    if(cell.steps>0){cell.steps--;nxt=randCh(cell.target===' '?cell.cur:cell.target);}
    else nxt=cell.target;
    flipStep(cell,cell.cur,nxt,function(){cell.cur=nxt;loop();});
  })();
}
/* the phrase on the board is the language being learnt: never translated (its label included) */
Board.prototype.noTr=function(text){if(text)this.host.setAttribute('translate','no');else this.host.removeAttribute('translate');};
Board.prototype.set=function(text){
  /* right-to-left scripts join their letters, so the board shows the whole phrase instead of one letter per flap */
  if(this.rtl){
    this.cells=[];this.cols=0;this.rows=0;
    this.host.innerHTML='<div class="brtl ar" dir="rtl" lang="'+(this.lang||'ar')+'">'+esc(text||'')+'</div>';
    this.host.setAttribute('role','img');this.host.setAttribute('aria-label',text?text:'表示ボード(空白)');this.noTr(text);
    return;
  }
  var minCols=this.minCols||13;
  var L=this.layout(text||'',minCols);
  if(L.cols!==this.cols||L.rows!==this.rows||!this.cells.length)this.build(L.cols,L.rows);
  this.host.setAttribute('role','img');
  this.host.setAttribute('aria-label',text?text:'表示ボード(空白)');this.noTr(text);
  var n=0,idx=0;
  for(var r=0;r<L.rows;r++)for(var c=0;c<L.cols;c++){
    var cell=this.cells[idx],ch=L.grid[r][c];idx++;
    if(cell.target===ch&&!(cell.cur!==ch&&!cell.busy))continue;
    cell.target=ch;n++;
    if(reduceMotion){cell.cur=ch;cell.steps=0;setTxt(cell.top,ch);setTxt(cell.bot,ch);continue;}
    cell.steps=ch===' '?1+Math.floor(Math.random()*2):2+Math.floor(Math.random()*5);
    if(!cell.busy){cell.busy=true;(function(cl,d){setTimeout(function(){runCell(cl);},d);})(cell,idx*9+Math.random()*140);}
  }
  var clicks=Math.min(9,Math.ceil(n/3));
  for(var k=0;k<clicks;k++)setTimeout(clack,k*75+Math.random()*40);
  this.text=text;
};
