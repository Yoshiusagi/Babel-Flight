/* ================= 起動アニメ・ところどころのアニメ・アップデートのお知らせ (NOTAM) =================
   - Opening the app: a plane climbs out of the bottom of the screen (under 1 s, tap to skip, none with
     reduced motion). The sky follows the time of day; the flight path changes every time (7 kinds).
   - Short ones elsewhere: right answers in a row (a plane flies past with the count), leaving the first
     questions (takeoff), the daily goal and the streak on the landing screen.
   - NOTAM: after an update, a notice of what is new, once (never for someone who just started). */
var FXP={on:false,last:''};
function fxReduced(){return reduceMotion;}
/* a flight path for the viewport: [d, how planes are placed] */
function fxPath(kind,W,H){
  var cx=W/2;
  if(kind==='bank')return 'M -70 '+(H*0.88)+' C '+(W*0.35)+' '+(H*0.8)+' '+(W*0.6)+' '+(H*0.42)+' '+(W+90)+' -60';
  if(kind==='swoop')return 'M '+(W+70)+' '+(H*0.92)+' C '+(W*0.25)+' '+(H*1.02)+' '+(W*0.1)+' '+(H*0.42)+' '+(W*0.62)+' -90';
  if(kind==='loop')return 'M '+(W*0.22)+' '+(H+60)+' C '+(W*0.22)+' '+(H*0.42)+' '+(W*0.84)+' '+(H*0.3)+' '+(W*0.74)+' '+(H*0.56)+' S '+(W*0.3)+' '+(H*0.44)+' '+(W*0.58)+' -90';
  if(kind==='zig')return 'M '+(cx-30)+' '+(H+60)+' C '+(cx+W*0.32)+' '+(H*0.7)+' '+(cx-W*0.32)+' '+(H*0.35)+' '+(cx+20)+' -90';
  return 'M '+cx+' '+(H+60)+' C '+(cx-18)+' '+(H*0.62)+' '+(cx+18)+' '+(H*0.3)+' '+cx+' -90';   /* climb, clouds, formation, runway */
}
var FX_KINDS=['climb','bank','swoop','clouds','formation','loop','zig','runway'];
function fxPick(){
  var last='';try{last=localStorage.getItem('babelflight.fxLast')||'';}catch(e){}
  var list=FX_KINDS.filter(function(k){return k!==last;}),k=list[Math.floor(Math.random()*list.length)];
  try{localStorage.setItem('babelflight.fxLast',k);}catch(e){}
  return k;
}
/* fly planes along a path inside an svg; returns a stop function */
function fxFly(svg,d,o){
  var NS='http://www.w3.org/2000/svg',n=o.n||1,dur=o.dur||780,trails=[],planes=[],guide=document.createElementNS(NS,'path');
  guide.setAttribute('d',d);guide.setAttribute('fill','none');svg.appendChild(guide);
  var len=guide.getTotalLength(),offs=n===3?[-46,0,46]:[0];
  offs.forEach(function(dx,i){
    var tr=document.createElementNS(NS,'path');tr.setAttribute('d',d);tr.setAttribute('class','fx-trail'+(n===3&&i===1?' c':''));
    tr.setAttribute('transform','translate('+dx+' '+(n===3?Math.abs(dx)*0.9:0)+')');
    tr.style.strokeDasharray=len+' '+len;tr.style.strokeDashoffset=len;svg.appendChild(tr);trails.push(tr);
    var g=document.createElementNS(NS,'g');g.setAttribute('class','fx-plane');
    g.innerHTML='<path d="'+PLANE_D+'" transform="scale('+(o.scale||2.1)+')"/>';svg.appendChild(g);planes.push([g,dx,n===3?Math.abs(dx)*0.9:0]);
  });
  var t0=performance.now(),stop=false;
  function ease(t){return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}
  (function step(now){
    if(stop)return;
    var t=Math.min(1,(now-t0)/dur),e=o.linear?t:ease(t),s=e*len,p=guide.getPointAtLength(s),q=guide.getPointAtLength(Math.min(len,s+1)),pb=guide.getPointAtLength(Math.max(0,s-1));
    var ang=Math.atan2(q.y-pb.y,q.x-pb.x)*180/Math.PI;
    planes.forEach(function(x){x[0].setAttribute('transform','translate('+(p.x+x[1]).toFixed(1)+' '+(p.y+x[2]).toFixed(1)+') rotate('+ang.toFixed(1)+')');});
    trails.forEach(function(tr){tr.style.strokeDashoffset=(len-s).toFixed(1);});
    if(t<1)requestAnimationFrame(step);
  })(t0);
  return function(){stop=true;};
}
/* ---- opening the app ---- */
var BOOT_SUBS=['日本から世界へ','今日のフライトへ','離陸します','よいフライトを','Cleared for takeoff'];
function bootFx(opt){
  opt=opt||{};
  if(fxReduced()||FXP.on)return;
  var kind=opt.kind||fxPick(),ph=skyPhase(),W=window.innerWidth,H=window.innerHeight,o=document.createElement('div');
  FXP.on=true;
  o.id='bootfx';o.className='bootfx '+ph+' k-'+kind;o.setAttribute('aria-hidden','true');
  var deco='';
  if(ph==='night')deco+='<i class="bf-stars"></i><i class="bf-moon"></i>';
  else if(ph==='dawn'||ph==='dusk')deco+='<i class="bf-sun"></i>';
  if(kind==='clouds')deco+='<i class="bf-cl l1"></i><i class="bf-cl r1"></i><i class="bf-cl l2"></i><i class="bf-cl r2"></i>';
  else deco+='<i class="bf-cl f1"></i><i class="bf-cl f2"></i>';
  if(kind==='runway')deco+='<div class="bf-runway"><i></i><i></i><i></i><i></i><i></i></div>';
  o.innerHTML=deco+'<svg class="bf-svg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"></svg>'+
    '<div class="bf-brand"><b>Babel<span>Flight</span></b><small>'+esc(opt.text||BOOT_SUBS[Math.floor(Math.random()*BOOT_SUBS.length)])+'</small></div>';
  document.body.appendChild(o);
  var stop=fxFly(o.querySelector('svg'),fxPath(kind,W,H),{n:kind==='formation'?3:1,dur:kind==='loop'?900:780});
  var gone=false;
  function end(){if(gone)return;gone=true;stop();if(o.parentNode)o.parentNode.removeChild(o);FXP.on=false;if(opt.done)opt.done();}
  o.addEventListener('click',function(){o.classList.add('out');setTimeout(end,160);});
  requestAnimationFrame(function(){o.classList.add('play');});
  setTimeout(function(){o.classList.add('out');},kind==='loop'?760:660);
  setTimeout(end,kind==='loop'?1080:980);
}
/* coming back to the app after a while (the app was not reloaded) also takes off */
var FX_HID=0;
document.addEventListener('visibilitychange',function(){
  if(document.hidden){FX_HID=Date.now();return;}
  if(FX_HID&&Date.now()-FX_HID>=15*60*1000&&(view==='home'||view==='review'||view==='record')&&!F)bootFx({done:notamMaybe});
  FX_HID=0;
});
/* ---- right answers in a row: a plane flies past with the count ---- */
var COMBO_AT=[3,5,8,12,16,20],COMBO_TXT=['連続正解！','いい流れ！','止まらない！','絶好調！','パーフェクト・フライト！'];
function fxCombo(n){
  if(n>=5){try{arpeggioUp();hapt('combo');}catch(e){}}
  if(fxReduced())return;
  var old=document.querySelector('.fx-combo');if(old&&old.parentNode)old.parentNode.removeChild(old);
  var W=window.innerWidth,H=Math.round(Math.min(220,window.innerHeight*0.3)),o=document.createElement('div'),dir=Math.random()<0.5;
  o.className='fx-combo';o.setAttribute('aria-hidden','true');
  o.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"></svg><div class="fc-badge"><b class="mono">'+n+'</b><span>'+COMBO_TXT[Math.min(COMBO_TXT.length-1,COMBO_AT.indexOf(n))]+'</span></div>';
  document.body.appendChild(o);
  var y0=H*(0.35+Math.random()*0.3),arc=(Math.random()-0.5)*H*0.6;
  var d=dir?'M -60 '+y0+' Q '+(W/2)+' '+(y0+arc)+' '+(W+60)+' '+(y0-20):'M '+(W+60)+' '+y0+' Q '+(W/2)+' '+(y0+arc)+' -60 '+(y0-20);
  fxFly(o.querySelector('svg'),d,{dur:820,scale:1.3,linear:true});
  setTimeout(function(){if(o.parentNode)o.parentNode.removeChild(o);},1250);
}
/* ---- small things on the landing screen: the goal bar fills, the streak ticks over ---- */
function fxLand(goalJust,streakUp){
  var m=$('main');if(!m)return;
  /* 着陸の揺れ: the landing screen shakes once, as the wheels touch down */
  if(!fxReduced()){m.classList.remove('quake');void m.offsetWidth;m.classList.add('quake');setTimeout(function(){m.classList.remove('quake');},700);}
  var gb=m.querySelector('.gbar i');
  if(gb&&!fxReduced()){var w=gb.style.width;gb.style.transition='none';gb.style.width=Math.max(0,parseFloat(w)-100/Math.max(1,save.goal))+'%';void gb.offsetWidth;gb.style.transition='width .7s cubic-bezier(.2,.8,.2,1) .35s';gb.style.width=w;}
  if(goalJust){var gd=m.querySelector('.goalbox');if(gd)gd.classList.add('goal-burst');}
  if(streakUp){var sp=m.querySelector('.streak-up');if(sp)sp.classList.add('go');}
}
/* ---- NOTAM: what is new (newest first). Item: [icon, title, text, go (tune|first|exam|''), paid plans (never in the
   iPhone app), display languages it is for (all when left out)]. A notice with nothing for this person is marked seen. ---- */
var NOTAM=[
 {v:'2026.12.06',items:[
  ['📖','「単語をさがす」が英和辞典に','英語の「単語をさがす」が、英和辞典になりました。約47,000語に加えて、いまの英語 約1,900語(rizz・no cap などのスラング、SNSの略語、新しい言葉や新しい意味、航空英語、ゲーム・筋トレ・美容・学校の言葉など)を、例文と注意つきで引けます。日本語からも引けて、見つからない言葉はAIにきけます。「復習」の「英和辞典」からどうぞ(すべてのクラスで無料)。','',0,['ja']]
 ]},
 {v:'2026.12.05',items:[
  ['📚','授業の用語(くわしく)がすべての言語に','留学モードの「授業の用語(くわしく)」が、英語以外の11言語にも登場しました。数学・理科・社会・国語・情報・保健体育・音楽・美術の大事な用語を16語ずつ(1言語128語)、読みと先生が授業で言いそうな文つきで学べます(プレミアムエコノミーから)。','study',1,['ja']],
  ['📚','Class terms (in depth) in every language','The "Class terms (in depth)" of the study abroad mode now come in the other 11 languages too: 16 key terms from each of 8 subjects (math, science, social studies, language arts, computing, P.E. and health, music and art), with readings and a sentence a teacher might say in class (from Premium Economy).','study',1,['en']],
  ['📚','수업 용어(자세히)를 모든 언어로','유학 모드의 "수업 용어(자세히)"가 영어 외의 11개 언어에도 생겼어요. 수학, 과학, 사회, 국어, 정보, 보건 체육, 음악, 미술의 중요한 용어를 16개씩(언어마다 128개), 읽는 법과 선생님이 수업에서 할 법한 문장과 함께 배울 수 있어요(프리미엄 이코노미부터).','study',1,['ko']],
  ['📚','课堂术语（详细）扩展到所有语言','留学模式的“课堂术语（详细）”现在除英语外的11种语言也有了。数学、理科、社会、语文、信息科技、体育与健康、音乐、美术各16个重要术语（每种语言128个），附带读音和老师上课时可能会说的句子（高级经济舱起）。','study',1,['zh']]
 ]},
 {v:'2026.12.04',items:[
  ['📚','授業の用語(くわしく)が8教科に','留学モード(英語)の「授業の用語(くわしく)」に、社会・国語(英語の授業)・情報・保健体育・音楽・美術が加わりました。数学・理科と合わせて8教科512語を、意味と先生が授業で言いそうな英文つきで学べます(プレミアムエコノミーから)。','study',1,['ja']],
  ['📚','수업 용어(자세히)가 8과목으로','유학 모드(영어)의 "수업 용어(자세히)"에 사회, 국어(영어 수업), 정보, 보건 체육, 음악, 미술이 추가됐어요. 수학, 과학과 합쳐 8과목 512개 용어를 뜻과 선생님이 수업에서 할 법한 영어 문장과 함께 배울 수 있어요(프리미엄 이코노미부터).','study',1,['ko']],
  ['📚','课堂术语（详细）扩展到8个科目','留学模式（英语）的“课堂术语（详细）”新增了社会、语文（英语课）、信息科技、体育与健康、音乐和美术。加上数学和理科，共8个科目512个术语，附带含义和老师上课时可能会说的英语句子（高级经济舱起）。','study',1,['zh']]
 ]},
 {v:'2026.12.03',items:[
  ['🇷🇺','ロシア語に職業モード・留学モードが登場','ロシア語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、カタカナの読みつきで学べます。','lang:ru',1,['ja']],
  ['🇷🇺','Russian: job mode and study abroad mode','Russian is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:ru',1,['en']],
  ['🇷🇺','러시아어에 직업 모드와 유학 모드 추가','러시아어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:ru',1,['ko']],
  ['🇷🇺','俄语新增职业模式和留学模式','俄语也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:ru',1,['zh']]
 ]},
 {v:'2026.12.02',items:[
  ['🇮🇩','インドネシア語に職業モード・留学モードが登場','インドネシア語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、カタカナの読みつきで学べます。','lang:id',1,['ja']],
  ['🇮🇩','Indonesian: job mode and study abroad mode','Indonesian is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:id',1,['en']],
  ['🇮🇩','인도네시아어에 직업 모드와 유학 모드 추가','인도네시아어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:id',1,['ko']],
  ['🇮🇩','印度尼西亚语新增职业模式和留学模式','印度尼西亚语也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:id',1,['zh']]
 ]},
 {v:'2026.12.01',items:[
  ['🇹🇷','トルコ語に職業モード・留学モードが登場','トルコ語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、カタカナの読みつきで学べます。','lang:tr',1,['ja']],
  ['🇹🇷','Turkish: job mode and study abroad mode','Turkish is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:tr',1,['en']],
  ['🇹🇷','터키어에 직업 모드와 유학 모드 추가','터키어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:tr',1,['ko']],
  ['🇹🇷','土耳其语新增职业模式和留学模式','土耳其语也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:tr',1,['zh']]
 ]},
 {v:'2026.11.30',items:[
  ['🗣️','現地の人と英語で話す','旅行モードに新しい会話「現地の人と英語で話す」が登場。ドバイのタクシー、ソウルの屋台、イスタンブールのバザールなどで、現地の人がその国の訛りのある英語で話しかけてきます。ワンポイントで「なぜそう聞こえるのか」もわかります。','local',1,['ja']],
  ['🗣️','현지 사람과 영어로 말하기','여행 모드에 새 회화 "현지 사람과 영어로 말하기"가 추가됐어요. 두바이의 택시, 이스탄불의 바자르 등에서 현지 사람이 그 나라 억양이 있는 영어로 말을 걸어와요. 원포인트에서 왜 그렇게 들리는지도 알 수 있어요.','local',1,['ko']],
  ['🗣️','用英语和当地人交谈','旅行模式新增会话“用英语和当地人交谈”。在迪拜的出租车、首尔的小吃摊、伊斯坦布尔的大巴扎等地，当地人会用带有本国口音的英语跟你搭话。小贴士还会告诉你为什么听起来是那样。','local',1,['zh']]
 ]},
 {v:'2026.11.29',items:[
  ['🇧🇷','ポルトガル語に職業モード・留学モードが登場','ポルトガル語(ブラジル)も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、カタカナの読みつきで学べます。','lang:pt',1,['ja']],
  ['🇧🇷','Portuguese: job mode and study abroad mode','Portuguese (Brazil) is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:pt',1,['en']],
  ['🇧🇷','포르투갈어에 직업 모드와 유학 모드 추가','포르투갈어(브라질)도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:pt',1,['ko']],
  ['🇧🇷','葡萄牙语新增职业模式和留学模式','葡萄牙语（巴西）也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:pt',1,['zh']]
 ]},
 {v:'2026.11.28',items:[
  ['🎧','AI管制官が世界の空港へ','AI管制官が、学んでいる言語の国の空港(ジャカルタ・ドバイ・仁川など)で交信するようになりました。管制官はその国の訛りのある英語で話します。訛りの強さは「なし・弱・強」から選べて、英語圏の空港(ロンドン・シドニー・デリーなど)も選べます。','atc',1,['ja']],
  ['🎧','The AI controller goes abroad','The AI controller now works at the airport of the language you learn (Jakarta, Dubai, Incheon and more) and speaks English with that country\'s accent. Choose the accent strength (Off, Light or Strong), or pick an airport in the English-speaking world such as London, Sydney or Delhi.','atc',1,['en']],
  ['🎧','AI 관제사가 세계의 공항으로','AI 관제사가 배우는 언어 나라의 공항(자카르타, 두바이, 인천 등)에서 교신하게 됐어요. 관제사는 그 나라 억양의 영어로 말해요. 억양의 세기(없음, 약, 강)를 고를 수 있고, 런던, 시드니, 델리 같은 영어권 공항도 고를 수 있어요.','atc',1,['ko']],
  ['🎧','AI管制员走向世界机场','AI管制员现在会在你所学语言国家的机场（雅加达、迪拜、仁川等）通话，并用带有该国口音的英语说话。可以选择口音强度（无、弱、强），也可以选择伦敦、悉尼、德里等英语国家的机场。','atc',1,['zh']]
 ]},
 {v:'2026.11.27',items:[
  ['🇦🇪','アラビア語に職業モード・留学モードが登場','アラビア語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、カタカナの読みつきで学べます。','lang:ar',1,['ja']],
  ['🇦🇪','Arabic: job mode and study abroad mode','Arabic is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:ar',1,['en']],
  ['🇦🇪','아랍어에 직업 모드와 유학 모드 추가','아랍어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:ar',1,['ko']],
  ['🇦🇪','阿拉伯语新增职业模式和留学模式','阿拉伯语也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:ar',1,['zh']]
 ]},
 {v:'2026.11.26',items:[
  ['🇨🇳','中国語に職業モード・留学モードが登場','中国語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を、ピンインつきで学べます。','lang:zh',1,['ja']],
  ['🇨🇳','Chinese: job mode and study abroad mode','Chinese is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations), all with pinyin.','lang:zh',1,['en']],
  ['🇨🇳','중국어에 직업 모드와 유학 모드 추가','중국어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 병음과 함께 배울 수 있어요.','lang:zh',1,['ko']]
 ]},
 {v:'2026.11.25',items:[
  ['🇩🇪','ドイツ語に職業モード・留学モードが登場','ドイツ語も「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を学べます。','lang:de',1,['ja']],
  ['🇩🇪','German: job mode and study abroad mode','German is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:de',1,['en']],
  ['🇩🇪','독일어에 직업 모드와 유학 모드 추가','독일어도 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:de',1,['ko']],
  ['🇩🇪','德语新增职业模式和留学模式','德语也已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:de',1,['zh']]
 ]},
 {v:'2026.11.24',items:[
  ['🇫🇷','フランス語に職業モード・留学モードが登場','フランス語が「スターター」を卒業しました。13の職業(パイロット・客室乗務員・医療・ITなど)の専門会話と、留学モード(教科の用語・授業やホームステイの会話)を学べます。','lang:fr',1,['ja']],
  ['🇫🇷','French: job mode and study abroad mode','French is no longer a starter language. You can now learn the 13 jobs (pilot, cabin crew, medical, IT and more) and the study abroad mode (school subjects, class and homestay conversations).','lang:fr',1,['en']],
  ['🇫🇷','프랑스어에 직업 모드와 유학 모드 추가','프랑스어가 스타터 과정을 졸업했어요. 13가지 직업(파일럿, 객실 승무원, 의료, IT 등)의 전문 회화와 유학 모드(교과 용어, 수업과 홈스테이 회화)를 배울 수 있어요.','lang:fr',1,['ko']],
  ['🇫🇷','法语新增职业模式和留学模式','法语已不再是入门语言。现在可以学习13种职业（飞行员、空乘、医疗、IT等）的专业会话，以及留学模式（学科用语、课堂和寄宿家庭会话）。','lang:fr',1,['zh']]
 ]},
 {v:'2026.11.23',items:[
  ['🏅','TOPIK・DELE・CILS も120フレーズに','韓国語(TOPIK Ⅰ・Ⅱ)・スペイン語(DELE A2・B1)・イタリア語(CILS A2・B1)の検定コースに、ステップ6〜15を追加しました。仕事・社会・ニュース・空港と機内・慣用句まで、本番によく出る表現を学べます。','exam',1,['ja']],
  ['🎙','面接が終わったあとのマイクの音','面接が終わったあとは、次に画面をタップしたときにマイクを切るようにしました。同じ級で「もう一度」を選ぶとマイクはつけたままなので、切りかえの音は鳴りません。','exam',1,['ja']],
  ['🏅','TOPIK, DELE and CILS now have 120 phrases','Steps 6 to 15 were added to Korean (TOPIK I and II), Spanish (DELE A2 and B1) and Italian (CILS A2 and B1): work, society, the news, airports and flights, and idioms.','exam',1,['en']],
  ['🏅','DELE·CILS도 120문장으로','스페인어(DELE A2·B1)와 이탈리아어(CILS A2·B1) 검정 코스에 6~15단계를 추가했어요. 일, 사회, 뉴스, 공항과 기내, 관용구까지 시험에 자주 나오는 표현을 배울 수 있어요.','exam',1,['ko']],
  ['🎙','면접이 끝난 뒤 마이크 소리','면접이 끝나면 다음에 화면을 탭할 때 마이크를 끄도록 했어요. 같은 면접을 다시 하면 마이크가 켜진 채로 이어져서 전환음이 나지 않아요.','exam',1,['ko']],
  ['🏅','TOPIK、DELE、CILS 扩充到120句','韩语（TOPIK I、II）、西班牙语（DELE A2、B1）和意大利语（CILS A2、B1）的考试课程新增了第6至15步，涵盖工作、社会、新闻、机场与机舱、惯用语等常考表达。','exam',1,['zh']],
  ['🎙','面试结束后的麦克风提示音','面试结束后，麦克风会在你下次点按屏幕时才关闭。再来一次同样的面试时麦克风保持开启，不会响起切换提示音。','exam',1,['zh']]
 ]},
 {v:'2026.11.22',items:[
  ['🎧','模試のリスニングも自然な声に','英検の模試(5級〜1級・全3回)のリスニングを、あらかじめ自然な声で録音しました。会話の2人とナレーターはそれぞれ違う声で、級ごとに本番に近い速さで読みます。','exam',1,['ja']],
  ['🎙','面接中のマイクのオン・オフをやめました','面接練習で、答えるたびにマイクをつけたり消したりしていたのをやめ、面接のあいだはマイクをつけたままにしました。iPhone・iPad で切りかえの音が何度も鳴って、面接官の声が聞こえにくくなるのを防ぎます。使うのは答える時間に話した言葉だけです。','exam',1,['ja']],
  ['🎙','면접 중 마이크를 껐다 켰다 하지 않아요','OPIc 연습에서 대답할 때마다 마이크를 껐다 켰다 하던 것을 그만두고, 면접 동안 마이크를 계속 켜 두도록 했어요. iPhone·iPad에서 전환음이 여러 번 울려 면접관의 말이 잘 안 들리던 문제를 막아요. 사용하는 것은 대답 시간에 말한 내용뿐이에요.','exam',1,['ko']],
  ['🎙','面试中不再反复开关麦克风','CET 口语练习中，不再在每次回答时开关麦克风，而是在整个面试过程中保持开启。这样可以避免 iPhone、iPad 上反复响起切换提示音，盖过考官的声音。只会使用回答时间内说的话。','exam',1,['zh']]
 ]},
 {v:'2026.11.21',items:[
  ['🎙','面接官の声が人間らしくなりました','英検・IELTS・TOEFL・DELE・CILS などの面接練習で、面接官のセリフをあらかじめ自然な声で録音しておきました。どの端末でも聞き取りやすい声で話します。模試のリスニングなども、端末に入っている声の中からいちばん自然な声を選ぶようにしました。','exam',1,['ja']],
  ['📚','TOEIC・IELTS・TOEFL のフレーズが3倍に','TOEIC・IELTS・TOEFL のフレーズが40から120になりました(ステップ6〜15)。会議やメールの決まり文句、ライティング・スピーキングの型、新しい形式の問題の表現まで入っています。','exam',1,['ja']],
  ['🎙','면접관 목소리가 자연스러워졌어요','OPIc 연습에서 면접관의 말을 미리 자연스러운 목소리로 녹음해 두었어요. 어느 기기에서도 알아듣기 쉬운 목소리로 말해요. TOEIC·IELTS·TOEFL 표현도 40개에서 120개로 늘었어요.','exam',1,['ko']],
  ['🎙','考官的声音更自然了','CET 口语练习中，考官的话已提前用自然的声音录好，在任何设备上都清晰易懂。TOEIC、IELTS、TOEFL 的短语也从40个增加到了120个。','exam',1,['zh']]
 ]},
 {v:'2026.11.20',items:[
  ['📝','英検の模試が全部の級で3回分に','英検5級・4級・準2級プラス・2級・準1級・1級の本番形式の模試にも第2回・第3回を追加し、5級から1級まで全部の級が第1回〜第3回の3回分になりました(すべてオリジナル問題)。長文やリスニングには、飛行機や空港の話題も入っています。模試の画面の上で回を選べます。','exam',1,['ja']]
 ]},
 {v:'2026.11.19',items:[
  ['📝','英検3級・準2級の模試が3回分に','英検3級と英検準2級の本番形式の模試が、第1回〜第3回の3回分になりました(すべてオリジナル問題)。模試の画面の上で回を選べます。開くと、まだ解いていない回から始まります。ほかの級も順番に増やしていきます。','exam',1,['ja']]
 ]},
 {v:'2026.11.18',items:[
  ['🎤','面接・スピーキングの練習が大幅に増えました','英検の面接は3級から1級まで、どの級もカードが10枚に(新しく30枚・1級は新しいトピック25個)。IELTS・TOEFL・航空英語能力証明・DELE・CILS・OET・客室乗務員・全国通訳案内士も、それぞれ5セットになりました。カードを裏返したあとの質問や Part 1・Part 3 の質問も約2倍になったので、同じ質問に当たりにくくなっています。','exam',1,['ja']],
  ['🎙','OPIc 연습이 5세트로','OPIc 스피킹 연습이 5세트로 늘었어요. 새로운 설문 주제(국내 여행·카페·요리·공연·조깅·집), 롤플레이, 돌발 주제가 추가되었어요.','exam',1,['ko']],
  ['🎙','CET 口语练习增加到五套','大学英语四、六级口语考试(CET-SET4・CET-SET6)练习各增加到五套题,有新的短文朗读、个人陈述和两人讨论话题。','exam',1,['zh']]
 ]},
 {v:'2026.11.17',items:[
  ['🏅','英検のフレーズが3倍に','英検の5級から1級まで、すべての級にステップ6〜15が加わりました(各級+80フレーズで、どの級も120フレーズに。全部で640フレーズの追加です)。疑問詞・過去形・比較・不定詞・仮定法・分詞構文・熟語・英作文と要約の型・長文の論理・面接の受け答えなど、本番に出る形をオリジナルの例文で練習できます。合格圏メーターはフレーズ全体から計算し直すので、数字が一度下がることがありますが、覚えた記録はそのまま残っています。','exam',1,['ja']]
 ]},
 {v:'2026.11.16',items:[
  ['🎙','OPIc 스피킹 연습','시험 코스(영어)에서 OPIc을 실제 시험과 같은 흐름으로 연습할 수 있게 되었어요. 자기소개 → 설문 주제 콤보 → 롤플레이 → 돌발 주제. 답변은 모범 예시와 비교해서 스스로 채점해요(비즈니스부터).','exam',1,['ko']],
  ['🎙','CET 口语考试练习','考试课程(英语)新增大学英语四、六级口语考试(CET-SET4・CET-SET6)练习,流程与正式考试相同:自我介绍、朗读、简短回答、个人陈述、两人互动(搭档由语音模拟)。','exam',1,['zh']],
  ['🎙','面接・スピーキングの練習が増えました','英語の検定コースに IELTS Speaking・TOEFL iBT Speaking(2026年からの新形式)・航空英語能力証明(パイロット)、スペイン語に DELE A2・B1、イタリア語に CILS A2・B1 の会話テストが加わりました。職業によって、OET(医療)・客室乗務員の英語面接・全国通訳案内士の口述試験(英語・韓国語・スペイン語・イタリア語)も練習できます。どれも本番と同じ流れです。','exam',1,['ja']]
 ]},
 {v:'2026.11.15',items:[
  ['🎤','面接練習がもっと本番に近く','英検の面接練習で、3級から1級まで、どの級もカードが5枚ずつになりました(新しく32枚)。どのカードが出るかは本番と同じでおまかせ(選ぶこともできます)。カードを裏返したあとの質問は毎回変わり、面接官も毎回変わります。入室して面接カードを渡すところから、退室まで練習できます。','exam',1,['ja']],
  ['💼','職業「ビジネス」の資格を訂正しました','ケンブリッジ英検ビジネス(BEC)は、2024年から中国以外では受けられなくなっていました。職業「ビジネス」の資格は TOEIC L&R にして、ビジネス英語の40フレーズは練習として残しています。','exam',1,['ja','ko']]
 ]},
 {v:'2026.11.14',items:[
  ['💼','職業の資格も40フレーズに','航空無線通信士・OET・TOLES・ケンブリッジ英検ビジネス・ServSafe・CELTA・観光英語検定・全国通訳案内士・研究・大学院・客室乗務員などの資格も、ステップ1〜5の40フレーズになりました。職業モードで職業を選ぶと、検定タブに並びます。','exam',1,['ja']],
  ['💼','職業の資格も検定タブに','職業モードで選んだ職業の資格(OET・TOLES・ケンブリッジ英検ビジネス・ServSafe・CELTA・研究・大学院・客室乗務員など)が、検定タブにも並ぶようになりました。どれもステップ1〜5の40フレーズです。','exam',1,['en','ko','zh']],
  ['📐','授業の用語(くわしく)も','留学モード(英語)で、数学と理科の用語128語を、意味と授業での使われ方つきで学べるようになりました(プレミアムエコノミーから)。','',1,['ko','zh']]
 ]},
 {v:'2026.11.13',items:[
  ['🏅','英語の検定も40フレーズに','TOEIC・IELTS・TOEFL・航空英語(ICAO)・英検準1級・1級も、ステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['ja']],
  ['🏅','英語の検定も40フレーズに','TOEIC・IELTS・TOEFL・航空英語(ICAO)・TOEIC Speaking・OPIcも、ステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['ko']],
  ['🏅','英語の検定も40フレーズに','TOEIC・IELTS・TOEFL・航空英語(ICAO)・CET-4・CET-6も、ステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['zh']]
 ]},
 {v:'2026.11.12',items:[
  ['💡','ヒントは「考える」ヒントに','ヒントで答えが出なくなりました。1回目は手がかり、2回目はまちがいの選択肢を1つ消します。ヒントを使った問題は、あとでヒントなしでもう一度出ます。','',0,['ja','en','ko','zh']]
 ]},
 {v:'2026.11.11',items:[
  ['🏅','DELE・CILS・TOPIKも40フレーズに','スペイン語(DELE)・イタリア語(CILS)・韓国語(TOPIK)の検定も、レベルごとにステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['ja','en','zh']],
  ['🏅','DELE・CILSも40フレーズに','スペイン語(DELE)・イタリア語(CILS)の検定も、レベルごとにステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['ko']]
 ]},
 {v:'2026.11.10',items:[
  ['🎧','リスニング特訓','機長アナウンスを聞いて内容を当てる「リスニング特訓」(復習タブ)が、この表示言語でも使えるようになりました。','',0,['en','ko','zh']],
  ['💺','搭乗クラス','「記録」の搭乗クラスの説明が、この表示言語でも見られるようになりました。','',1,['en','ko','zh']]
 ]},
 {v:'2026.11.09',items:[
  ['🏅','検定コースが40フレーズに','スターター言語の検定(HSK・DELF・Goethe・ТРКИ・TYS・Celpe-Bras・UKBI・アラビア語)が、レベルごとにステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['ja','en','ko']],
  ['🏅','検定コースが40フレーズに','スターター言語の検定(DELF・Goethe・ТРКИ・TYS・Celpe-Bras・UKBI・アラビア語)が、レベルごとにステップ1〜5の40フレーズになりました。目標を選ぶと合格圏メーターが動きます。','exam',1,['zh']],
  ['🗾','JLPTも40フレーズに','JLPT N5・N4・N3も、レベルごとにステップ1〜5の40フレーズになりました。','exam',1,['en','ko','zh']]
 ]},
 {v:'2026.11.08',items:[
  ['🤖','AIの機能','AI会話ロールプレイ・AI管制官・AIの例文練習・AIコーチが、この表示言語でも使えるようになりました。アドバイスや訳もこの言語で出ます。','',1,['en','ko','zh']]
 ]},
 {v:'2026.11.07',items:[
  ['🏅','スターター言語の検定','中国語(HSK)・フランス語(DELF)・ドイツ語(Goethe)・ロシア語(ТРКИ)・トルコ語(TYS)・ポルトガル語(Celpe-Bras)・インドネシア語(UKBI)・アラビア語の検定コースが加わりました。','exam',1,['ja','en','ko']],
  ['🏅','スターター言語の検定','フランス語(DELF)・ドイツ語(Goethe)・ロシア語(ТРКИ)・トルコ語(TYS)・ポルトガル語(Celpe-Bras)・インドネシア語(UKBI)・アラビア語の検定コースが加わりました。','exam',1,['zh']],
  ['🗾','JLPT(日本語能力試験)','日本語コースに、JLPT N5・N4・N3の検定コースが加わりました。','exam',1,['en','ko','zh']]
 ]},
 {v:'2026.11.06',items:[
  ['💼','職業モード','パイロット・医療・IT・ビジネス・ホテル観光など13職業の、仕事で使う会話を学べるようになりました。','job',0,['en','ko','zh']]
 ]},
 {v:'2026.11.05',items:[
  ['🎓','留学モード','留学先の学校での会話(自己紹介・先生への質問・ホームステイ)と、授業で使う用語(数学・理科・社会など)を学べるようになりました。','study',0,['en','ko','zh']]
 ]},
 {v:'2026.11.04',items:[
  ['🗾','日本語コース','日本語も学べるようになりました。行き先は東京です。','ja',0,['en','ko','zh']],
  ['✨','なめらかな動き','画面の切り替えやボタンの動きが、なめらかになりました。','',0],
  ['🏅','検定モードが使えるように','TOEIC・IELTS・TOEFL・TOPIK・DELE・CILSなどの検定コースが、この表示言語でも使えるようになりました。','exam',1,['en','ko','zh']],
  ['🎤','TOEIC Speaking・OPIc','韓国でよく使われる英語スピーキング試験のコースが加わりました。','',1,['ko']],
  ['📝','CET-4・CET-6','中国の大学英語試験(四級・六級)のコースが加わりました。','',1,['zh']]
 ]},
 {v:'2026.11.03',items:[
  ['🌱','はじめてでも、やさしく','「はじめの一歩」レッスンと、新しいフレーズを先に見られるカードが加わりました。「はじめて」レベルは選択肢が3つになります。','first'],
  ['🎯','あなたに合わせたレッスン','学ぶ理由と苦手なことに合わせて、始める場所と問題の出し方が変わります。レベルも言語ごとに選べます。','tune'],
  ['✈️','離陸アニメーション','アプリを開いたときや、正解が続いたときなどに短いアニメが加わりました。','']
 ]}
];
/* 留学モード: the language to try it in (this one if it has the course, otherwise the first that does) */
function studyLangFor(){
  var has=function(L){return !!(UNITS[L]&&STUDY_ALL.some(function(u){return !!UNITS[L][u];}));};
  if(has(save.lang))return save.lang;
  var o=learnOrder();for(var i=0;i<o.length;i++)if(has(o[i]))return o[i];
  return '';
}
function notamLatest(){return NOTAM[0].v;}
function notamSeenAll(){save.seen=notamLatest();}
function notamItems(n){return n.items.filter(function(x){return !(x[4]&&typeof BF_APP!=='undefined'&&BF_APP)&&!(x[5]&&x[5].indexOf(UI)<0);});}
function notamHTML(n,first){
  return '<div class="nt-items">'+notamItems(n).map(function(x){
    var btn='';
    if(first&&x[3]==='tune')btn='<button class="ghost nt-go" type="button" data-notam-go="tune">試してみる</button>';
    else if(first&&x[3]==='exam'&&typeof examModeOn==='function'&&examModeOn())btn='<button class="ghost nt-go" type="button" data-notam-go="exam">試してみる</button>';
    else if(first&&x[3]==='ja'&&LANGS.ja&&learnOrder().indexOf('ja')>=0&&save.lang!=='ja')btn='<button class="ghost nt-go" type="button" data-notam-go="ja">試してみる</button>';
    else if(first&&x[3]==='local'&&localOn(save.lang))btn='<button class="ghost nt-go" type="button" data-notam-go="local">試してみる</button>';
    else if(first&&x[3]==='atc')btn='<button class="ghost nt-go" type="button" data-notam-go="atc">試してみる</button>';
    else if(first&&x[3]==='job')btn='<button class="ghost nt-go" type="button" data-notam-go="job">試してみる</button>';
    else if(first&&x[3]==='study'&&studyLangFor())btn='<button class="ghost nt-go" type="button" data-notam-go="study">試してみる</button>';
    else if(first&&/^lang:/.test(x[3])&&LANGS[x[3].slice(5)]&&save.lang!==x[3].slice(5)&&learnOrder().indexOf(x[3].slice(5))>=0)btn='<button class="ghost nt-go" type="button" data-notam-go="'+x[3]+'">試してみる</button>';
    else if(first&&x[3]==='first')btn='<button class="ghost nt-go" type="button" data-notam-go="'+(firstOn(save.lang)?'first':'settings')+'">'+(firstOn(save.lang)?'試してみる':'レベルを見る')+'</button>';
    return '<div class="nt-item"><span class="nt-ic" aria-hidden="true">'+x[0]+'</span><div class="nt-tx"><b>'+x[1]+'</b><p>'+x[2]+'</p>'+btn+'</div></div>';
  }).join('')+'</div>';
}
/* the notices not seen yet (newest first) that have something for this person */
function notamUnseen(){var s=save.seen||'';return NOTAM.filter(function(n){return n.v>s&&notamItems(n).length;});}
function notamSheet(all){
  var list=(all?NOTAM:notamUnseen()).filter(function(n){return notamItems(n).length;});
  $('sheetHost').innerHTML='<div class="sheet plain notam-sheet" role="dialog" aria-label="アップデートのお知らせ"><div class="sheet-in">'+
    '<div class="nt-head"><span class="nt-tag mono">NOTAM</span><span class="lbl">'+(all?'これまでのお知らせ':'新しいお知らせ')+'</span></div><h3>アップデートのお知らせ</h3>'+
    list.map(function(n){return (all||list.length>1?'<span class="lbl nt-date mono">'+n.v+'</span>':'')+notamHTML(n,!all);}).join('')+
    '<button class="go" type="button" data-notam-ok>OK</button></div></div>';
}
function notamMaybe(){
  if(!save.onboarded||(save.seen||'')>=notamLatest()||view!=='home'||F)return;
  var sh=$('sheetHost');if(sh&&sh.innerHTML)return;
  if(!notamUnseen().length){notamSeenAll();store();return;}   /* nothing new for this display language */
  notamSheet(false);
}
function notamBtnHTML(){return '<button class="ghost nt-all" type="button" data-notam-all>アップデートのお知らせ<small>新しくなったところ</small></button>';}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('button');if(!t)return;
  var a=function(n){return t.hasAttribute(n);};
  if(a('data-notam-all')){notamSheet(true);return;}
  if(a('data-notam-ok')||a('data-notam-go')){
    var g=t.getAttribute('data-notam-go')||'';
    if((save.seen||'')<notamLatest()){notamSeenAll();store();}
    closeSheet();
    if(g==='tune'){TUNE={step:0,why:save.why,weak:(save.weak||[]).slice()};view='tune';render();window.scrollTo(0,0);}
    else if(g==='settings')go('record');
    else if(g==='atc'){ATC.sc=null;go('atc');}
    else if(g==='local'){go('home');if(localOn(save.lang))openNodeSheet('sc-local');}
    else if(g==='ja'){save.lang='ja';HOME_ANIM='lang';store();go('home');if(typeof lvNeed==='function'&&lvNeed('ja'))lvSheet('ja');}
    else if(g==='exam'){if(save.mode!=='exam'){save.mode='exam';HOME_ANIM='mode';store();}go('home');}
    else if(g==='job'){if(profById(save.prof)&&jobOpen(save.prof)){save.mode='job';HOME_ANIM='mode';store();go('home');}else{pickerBack='home';go('picker');}}
    else if(g==='study'){var L=studyLangFor();if(L){var sw=save.lang!==L;save.lang=L;save.mode='study';HOME_ANIM=sw?'lang':'mode';store();go('home');if(sw&&typeof lvNeed==='function'&&lvNeed(L))lvSheet(L);}}
    else if(g==='first'&&typeof openNodeSheet==='function')openNodeSheet('first');
    else if(/^lang:/.test(g)){var L2=g.slice(5);if(LANGS[L2]){save.lang=L2;if(profById(save.prof)&&jobOpen(save.prof))save.mode='job';HOME_ANIM='lang';store();go('home');if(typeof lvNeed==='function'&&lvNeed(L2))lvSheet(L2);}}
    return;
  }
});
/* the overlay goes up before the first screen is drawn, so the home screen never flashes first */
if(!fxReduced())bootFx({done:function(){setTimeout(notamMaybe,150);}});
else setTimeout(notamMaybe,600);
