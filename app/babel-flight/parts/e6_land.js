/* ================= LESSON END (shared by phrase lessons and scenes) ================= */
function nextPathUnit(L,cur){
  if(typeof examNext==='function'){var xn=examNext(L,cur);if(xn!==undefined)return xn;}
  var ids=pathIds(L),i,best=null,bd=0;
  if(!ids.length)return null;
  /* stay in the same group: the next unit not flown yet (入国審査 → カフェ), then the next group */
  var secs=pathSections(L);
  for(var s=0;cur&&s<secs.length;s++){
    var g=secs[s].ids,k=g.indexOf(cur),j;
    if(k<0)continue;
    for(j=1;j<g.length;j++){var u=g[(k+j)%g.length];if(unitRec(L,u).n===0)return u;}
    if(k+1<g.length)return g[k+1];
    for(j=1;j<secs.length;j++){var g2=secs[(s+j)%secs.length].ids;for(i=0;i<g2.length;i++)if(unitRec(L,g2[i]).n===0)return g2[i];}
    break;
  }
  for(i=0;i<ids.length;i++)if(unitRec(L,ids[i]).n===0)return ids[i];
  for(i=0;i<ids.length;i++){var d=unitDue(L,ids[i]);if(d>bd){bd=d;best=ids[i];}}
  return best||ids[0];
}
function land(){
  var L=F.lang,now=Date.now(),P=save.prog[L];
  var uniq={},keys=[];
  F.items.forEach(function(it){var k=ik(it.uid,it.i);if(!uniq[k]){uniq[k]=it;keys.push(k);}});
  if(F.mode==='ai'){landAi();return;}
  if(F.mode==='mock'&&typeof landMock==='function'){landMock();return;}
  keys.forEach(function(k){
    var rec=P.items[k]||{b:0,d:0},w=F.wrong[k]||0;
    /* the interval follows how it was answered (srsNext, f37_common.js) */
    P.items[k]=srsNext(rec,w,now,F.rt&&F.rt[k]);
  });
  var mist=F.mist,stars=mist===0?3:mist<=2?2:1;
  var grade=mist===0?['完璧な着陸','PERFECT LANDING','ミスなし！バターのようになめらか']:mist<=2?['なめらかな着陸','SMOOTH LANDING','いい調子。この感覚で続けよう']:mist<=5?['しっかり着陸','FIRM LANDING','間違えたフレーズは復習に回るよ']:['ちょっと揺れた着陸','HARD LANDING','大丈夫。間違えた分だけ記憶に残りやすいよ'];
  var wrongKeys=keys.filter(function(k){return F.wrong[k];});
  var wrong=wrongKeys.slice(0,5).map(function(k){var it=uniq[k];return UNITS[L][it.uid].items[it.i];});
  if(F.mode==='skip'){landSkip(L,keys,stars,wrong);return;}
  if(F.mode==='rem'){
    var cleared=F.mist<=1;remDone(L,F.uid,cleared?[]:wrongKeys);
    if(cleared)grade=['補習クリア！','REMEDIAL CLEARED','苦手だったフレーズを卒業。この調子！'];
  }
  completeLesson({L:L,uid:F.uid,mode:F.mode==='unit'?'unit':F.mode,stars:stars,corr:F.corr,answered:F.corr+F.mist,wrongKeys:wrongKeys,grade:grade,wrong:wrong,wrongTitle:'間違えたフレーズ',wrongNote:'弱点コースに追加'});
}
/* 飛び級テスト: pass = the unit counts as flown; unasked phrases join the review list */
function landSkip(L,keys,stars,wrong){
  var pass=F.mist<=SKIP_MAX_MISS,uid=F.uid,P=save.prog[L],now=Date.now();
  if(pass){
    UNITS[L][uid].items.forEach(function(x,i){var k=ik(uid,i);if(keys.indexOf(k)<0&&!P.items[k])P.items[k]={b:1,d:now+DAY};});
    completeLesson({L:L,uid:uid,mode:'unit',stars:Math.max(2,stars),corr:F.corr,answered:F.corr+F.mist,skip:true,
      grade:['飛び級合格！','SKIP TEST PASSED','このレッスンは合格扱い。どんどん先へ進もう'],wrong:wrong,wrongTitle:'間違えたフレーズ',wrongNote:'弱点コースに追加'});
  }else{
    completeLesson({L:L,uid:uid,mode:'skip',stars:1,corr:F.corr,answered:F.corr+F.mist,lessonUid:uid,
      grade:['今回は普通のレッスンで','NOT THIS TIME','間違えたところがあったので、レッスンで固めよう'],wrong:wrong,wrongTitle:'間違えたフレーズ',wrongNote:'弱点コースに追加'});
  }
}
/* AI example drill: practice only, nothing is added to the phrase records */
function landAi(){
  var mist=F.mist,stars=mist===0?3:mist<=1?2:1;
  completeLesson({L:F.lang,uid:null,mode:'ai',stars:stars,corr:F.corr,answered:F.corr+F.mist,
    grade:mist===0?['全問正解！','ALL CORRECT','新しい文でも意味がわかった！']:['おつかれさま','PRACTICE DONE','新しい文で使い方をつかもう'],wrong:[],wrongTitle:'',wrongNote:''});
}
function completeLesson(o){
  var landing=ISL.on;
  if(typeof gimmickOnDone==='function')gimmickOnDone(o.L);
  liveEnd(landing?1600:0);
  var L=o.L,LG=LANGS[L],today=dayStr(),P=save.prog[L],rankBefore=statusIdx(),unitMode=(o.mode==='unit'||o.mode==='scene');
  if(!save.daily||save.daily.d!==today)save.daily={d:today,n:0};
  save.daily.n++;
  if(typeof widgetPush==='function')widgetPush();   /* ホーム画面のウィジェットを今日の数に合わせる */
  var goalJust=save.daily.n===save.goal;
  var base=unitMode?20:15,c3=o.corr*3,sp=o.stars*(unitMode?15:10),miles=base+c3+sp;
  var lines=[[o.mode==='scene'?'通話完了':'レッスン完了',base],[(o.corrLabel||'正解')+' × '+o.corr,c3],['着陸評価 ★'+o.stars,sp]];
  if(goalJust){miles+=20;lines.push(['今日の目標達成',20]);}
  if(o.mode==='lounge'){miles+=LOUNGE_BONUS;lines.push(['ラウンジボーナス',LOUNGE_BONUS]);}
  if(typeof gimmickIslandMiles==='function')gimmickIslandMiles(miles);
  var rec=null,ix=-1;
  if(unitMode){
    rec=P.units[o.uid]||{n:0,stars:0,last:''};
    if(rec.n===0){miles+=30;lines.push(['はじめての到着',30]);}
    rec.n++;rec.stars=Math.max(rec.stars,o.stars);rec.last=today;P.units[o.uid]=rec;
    ix=pathIds(L).indexOf(o.uid);
    if(ix>=0){
      if(!save.pos)save.pos={};
      var from=curPos(L);
      if(from!==ix){pendingFly={key:posKey(L),from:from,to:ix};save.pos[posKey(L)]=ix;}
    }
  }
  var streakUp=save.lastDay!==today,dlyUsed='';
  if(save.lastDay!==today&&dlyPending()){dlyUsed=dayAgo(1);save.dly=dlyList().concat([dlyUsed]).slice(-12);save.lastDay=dlyUsed;}
  if(save.lastDay!==today){
    save.streak=(save.lastDay===yesterdayStr())?save.streak+1:1;
    save.lastDay=today;save.bestStreak=Math.max(save.bestStreak||0,save.streak);
  }
  save.miles+=miles;save.flights++;
  save.tq=(save.tq||0)+(o.answered||0);
  /* 隠しディテール: 早朝5時台のレッスン・連続日数・全場面 (f10_fx.js) */
  if(new Date().getHours()===5)hidGrant('dawn');
  hidCheck();
  if(o.mode!=='ai'){accNote(L,o.corr,o.answered);if(typeof rewardTick==='function')rewardTick(o.corr);}
  /* many mistakes in a lesson: add a remedial flight made of those phrases */
  var remAdded=0;
  if(o.mode==='unit'&&!o.skip&&o.wrongKeys&&o.wrongKeys.length>=2&&o.answered>0&&o.corr/o.answered<0.75){remAdd(L,o.uid,o.wrongKeys);remAdded=o.wrongKeys.length;}
  AID.wrong=o.mode==='ai'||o.noAid?null:(o.wrong||[]).slice(0,3);  /* noAid: English lines in another course (現地の人と英語で話す) */AID.L=L;
  var firstCap=statusEarn(miles);
  store();
  var rankAfter=statusIdx(),gpct=clamp(save.daily.n/save.goal,0,1)*100;
  var c=o.city||(ix>=0?cityFor(L,ix):[LG.cityEn,LG.city,0,0]);
  var h='<div class="land"><span class="lbl">'+(unitMode?flightNo(L,o.uid)+' ・ '+esc(c[0])+' に到着':'おつかれさま！')+'</span>';
  if(unitMode)h+='<div class="stamp-wrap slam">'+stampSVG(L,o.uid,rec,'-land')+'</div>';
  h+='<div class="grade">'+o.grade[0]+'</div><div class="lbl" style="margin-top:4px">'+o.grade[1]+'</div><div class="dim" style="font-size:14px;margin-top:6px">'+o.grade[2]+'</div>'+
     '<div class="stars">'+[1,2,3].map(function(n){return starIcon(n<=o.stars);}).join('')+'</div>';
  h+='<div class="goalbox"><div class="card-h" style="margin:0"><span>今日の目標</span><b class="mono">'+save.daily.n+' / '+save.goal+' レッスン</b></div><div class="gbar"><i style="width:'+gpct+'%"></i></div>'+
     (save.daily.n>=save.goal?'<div class="gdone">'+(goalJust?'今日の目標を達成しました！':'目標達成ずみ。おかわりフライト中')+'</div>':'')+'</div>';
  if(dlyUsed)h+='<div class="up-note dly-note">🎫 フライト遅延チケットを使いました。昨日のお休みをカバーして、連続記録がつながりました(チケットは1週間に1枚)</div>';
  if(streakUp&&save.streak>1)h+='<div class="streak-up" aria-label="連続'+save.streak+'日"><span class="su-fl" aria-hidden="true">🔥</span><span class="su-n mono"><i>'+(save.streak-1)+'</i><i>'+save.streak+'</i></span><span>日連続のフライト！</span></div>';
  h+='<div class="receipt" aria-label="獲得マイルの明細">'+lines.map(function(x){return '<div class="ln"><span>'+esc(x[0])+'</span><span>+'+x[1]+'</span></div>';}).join('')+
     '<div class="ln tot"><span>獲得マイル</span><span>+'+miles+' mi</span></div></div>';
  if(firstCap)h+='<div class="up-note">キャプテンに到達！ 記念のキャプテンスタンプをもらいました(ずっと残ります)</div>';
  else if(rankAfter>rankBefore)h+='<div class="up-note"><span>ステータスアップ！ '+RANKS[rankAfter][0]+'になりました(6ヶ月有効)</span>'+(typeof perkNote==='function'?perkNote(rankAfter):'')+'</div>';
  if(remAdded)h+='<div class="up-note rem-note">苦手が多かったので「補習フライト」を追加しました(苦手 '+remAdded+'フレーズ)</div>';
  if(o.wrong&&o.wrong.length){
    h+='<div class="card" style="text-align:left"><div class="card-h"><h2 class="jh">'+esc(o.wrongTitle)+'</h2><span class="lbl">'+esc(o.wrongNote)+'</span></div>'+
       o.wrong.map(function(d){return '<p style="font-size:14px;margin-top:6px"><b class="'+lfc(L)+'">'+esc(d.t)+'</b><br><span class="dim" style="font-size:12.5px">'+esc(d.jp)+'</span></p>';}).join('')+'</div>';
  }
  h+='<div class="acts">';
  if(remAdded)h+='<button class="go" type="button" data-rem="'+esc(o.uid)+'">補習フライトへ<small>苦手を別の形で練習 ・ 約'+Math.max(1,Math.round(remAdded*0.6))+'分</small></button>';
  if(o.lessonUid)h+='<button class="go" type="button" data-go="'+esc(o.lessonUid)+'">このレッスンを受ける<small>'+esc(unitTitle(o.lessonUid))+'</small></button>';
  h+=aiDrillBtnHTML();
  if(typeof shareLandBtnHTML==='function')h+=shareLandBtnHTML({L:L,mode:o.mode,uid:o.uid,unit:unitMode,flight:unitMode?flightNo(L,o.uid):'',city:c[0],cityJp:c[1],stars:o.stars,miles:miles,grade:o.grade,rank:rankAfter,rankUp:rankAfter>rankBefore,cap:!!firstCap});
  if(unitMode){var nu=nextPathUnit(L,o.uid);if(nu)h+='<button class="go" type="button" data-next-lesson="'+esc(nu)+'">次のレッスンへ<small>'+esc(unitTitle(nu))+' ・ 地図で飛行機が進みます</small></button>';}
  if(o.acts)h+=o.acts;  /* extra buttons from the caller (国語の検定: 次のステップ・苦手の復習) */
  h+='<button class="ghost" type="button" data-home>ホームに戻る(地図を見る)</button></div></div>';
  view='land';F=null;board=null;closeSheet();$('tabs').hidden=true;
  try{speechSynthesis.cancel();}catch(e){}
  cineLanding({no:o.landNo,city:c[0],cityJp:c[1],coord:ix>=0&&!o.city?fmtCoord(c):'',grade:o.grade[1]},function(){
    var main=$('main');main.innerHTML=h;main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter');
    window.scrollTo(0,0);chimeLand();
    setTimeout(function(){try{coinSound();}catch(e){}},700);
    if(goalJust)setTimeout(function(){try{bellPingPong();hapt('goal');}catch(e){}},1500);
    setTimeout(function(){try{stampSound();}catch(e){}},380);
    if(rankAfter>rankBefore)setTimeout(function(){try{rankUpSound();}catch(e){}},1100);
    if(goalJust)confetti();
    if(typeof fxLand==='function')fxLand(goalJust,streakUp&&save.streak>1);
  });
}
