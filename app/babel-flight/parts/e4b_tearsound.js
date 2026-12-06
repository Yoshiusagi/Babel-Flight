/* ミシン目が一つ切れるごとの「パチッ」。指が通ったミシン目の位置で一回ずつ鳴らす（録音の波形に似せた短い破裂音） */
function tearPop(){
  if(!save.sound)return;
  noiseBurst(0.022,'bandpass',2200+Math.random()*2800,0.35,0);
  tone(1500+Math.random()*600,0.012,'square',0.01,0);
}
