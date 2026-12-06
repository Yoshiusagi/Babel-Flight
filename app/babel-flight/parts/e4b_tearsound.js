/* ミシン目が一つ切れるごとの「パチッ」（候補2: 電子音なし、低め、余韻あり）。指が通ったミシン目の位置で一回ずつ鳴らす */
var tearNoiseBuf=null;
function tearNoise(a){
  if(tearNoiseBuf&&tearNoiseBuf.sampleRate===a.sampleRate)return tearNoiseBuf;
  var n=Math.floor(a.sampleRate*1),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
  for(var i=0;i<n;i++)c[i]=Math.random()*2-1;
  tearNoiseBuf=b;return b;
}
function tearPop(){
  try{if(typeof hapShort==='function')hapShort(60);}catch(e){}
  if(!save.sound)return;var a=audio();if(!a)return;
  try{
    var t=a.currentTime,dur=0.06,k=0.8+Math.random()*0.4;
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
    s.buffer=tearNoise(a);
    f.type='bandpass';f.frequency.setValueAtTime(1200,t);f.frequency.exponentialRampToValueAtTime(2800,t+dur);f.Q.value=1.2;
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.35*k,t+0.002);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    s.connect(f);f.connect(g);g.connect(a.destination);s.start(t,Math.random()*0.5,dur+0.02);
  }catch(e){}
}
