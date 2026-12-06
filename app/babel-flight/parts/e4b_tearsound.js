/* チケットを破る音: 録音した波形を見て作った合成音。
   背景のかすかな擦れ（録音の前半のシャーという音）と、裂けるたびのパチパチ（録音の山の位置と強さ）。
   破り始めた時に一度だけ鳴らす。録音そのものは使わない */
var TEAR_EVT=[[.05,.0034,.006],[.10,.0028,.006],[.15,.0031,.006],[.40,.0098,.008],[.55,.0066,.008],[.80,.008,.008],[1.05,.0048,.006],[1.40,.0051,.006],[1.70,.0023,.006],[1.80,.0226,.01],[2.05,.0213,.01],[2.20,.0042,.006],[2.25,.0134,.008],[2.55,.007,.008],[2.65,.0101,.008],[2.75,.0148,.009],[2.80,.0061,.006],[3.05,.0125,.009],[3.10,.0039,.006],[3.15,.0078,.008],[3.20,.0056,.006],[.85,.057,.012],[1.50,.071,.012],[1.75,.079,.012],[2.00,.084,.012],[2.30,.08,.012],[2.35,.096,.014],[2.60,.113,.016]];
var tearNoiseBuf=null;
function tearNoise(a){
  if(tearNoiseBuf&&tearNoiseBuf.sampleRate===a.sampleRate)return tearNoiseBuf;
  var n=Math.floor(a.sampleRate*4),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
  for(var i=0;i<n;i++)c[i]=Math.random()*2-1;
  tearNoiseBuf=b;return b;
}
/* 指定の音声コンテキスト(a)に、時刻t0から破る音を書き込む（オフライン検証でも使う） */
function tearRipAt(a,t0,dest){
  var nb=tearNoise(a);
  var h=a.createBufferSource(),hf=a.createBiquadFilter(),hg=a.createGain();
  h.buffer=nb;hf.type='bandpass';hf.frequency.value=3000;hf.Q.value=0.6;
  hg.gain.setValueAtTime(0.0001,t0);hg.gain.exponentialRampToValueAtTime(0.004,t0+0.08);
  hg.gain.setValueAtTime(0.004,t0+2.2);hg.gain.exponentialRampToValueAtTime(0.0001,t0+2.9);
  h.connect(hf);hf.connect(hg);hg.connect(dest);h.start(t0,Math.random()*1.0,3);
  TEAR_EVT.forEach(function(e){
    var t=t0+e[0],big=e[1]>0.04,A=big?Math.min(0.6,14*e[1]):Math.min(0.4,TEAR_GAIN*e[1]),d=big?0.03:e[2];
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
    s.buffer=nb;f.type='bandpass';f.frequency.value=1800+Math.random()*3500;f.Q.value=1.2;
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(A,t+0.002);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*3,d+0.02);
  });
}
var TEAR_GAIN=22;
function tearRip(){
  if(!save.sound)return;var a=audio();if(!a)return;
  try{tearRipAt(a,a.currentTime,a.destination);}catch(e){}
}
