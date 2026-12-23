// Enduro - padroes do classico de 1983 adaptados ao Brick 1100 (ES5)
// Cota de carros por dia, odometro, dia, fases (amanhecer/dia/gelo/entardecer/noite/neblina),
// noite so lanternas, gelo escorregadio, neblina curta, batida reduz velocidade e devolve cota.
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var ui=window.bridge&&window.bridge.ui;
var carX,speed,dist,passed,cars,curve,curveDir,day,paused,over,timer,frame,level,started,quota,dayFrame,flags;
var LEVELS=[{name:'BAIXA',cap:3,rate:0.004,gap:0.8,app:0.0055,quota:24},
            {name:'MEDIA',cap:5,rate:0.012,gap:0.55,app:0.0095,quota:28},
            {name:'ALTA',cap:7,rate:0.02,gap:0.4,app:0.013,quota:32}];
var DAY_LEN=3600; // quadros por dia (~2 min)
function fg(){return getComputedStyle(document.body).getPropertyValue("--background")||"#1a2410";}
function bg(){return getComputedStyle(document.body).getPropertyValue("--foreground")||"#c7d6a4";}
function stop(){if(window.bridge)window.bridge.send(window.parent,{event:"stop"});}
var AC=null;
function beep(freq,dur,type,vol){try{
  AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  var o=AC.createOscillator(),g=AC.createGain();
  o.type=type||"square";o.frequency.value=freq;
  g.gain.setValueAtTime(vol||0.08,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur);
}catch(e){}}
function playAudio(id){
  if(id==="crash")beep(90,0.35,"sawtooth",0.15);
  else if(id==="pass")beep(880,0.1,"square",0.05);
  else if(id==="flag"){beep(660,0.15);setTimeout(function(){beep(990,0.25);},150);}
  else if(id==="over"){beep(440,0.2);setTimeout(function(){beep(330,0.35);},200);}
}
function phase(){var t=dayFrame/DAY_LEN;
  if(t<0.15)return"AMANHECER"; if(t<0.4)return"DIA"; if(t<0.55)return"GELO";
  if(t<0.7)return"ENTARDECER"; if(t<0.85)return"NOITE"; return"NEBLINA";}
function init(){
  carX=0;speed=0;dist=0;passed=0;cars=[];curve=0;curveDir=1;day=0;paused=false;over=false;
  frame=0;level=1;started=false;quota=0;dayFrame=0;flags=false;
  document.getElementById("score").textContent="0";
  clearInterval(timer);timer=setInterval(tick,50);draw();
}
function spawn(){
  // padroes do original: sozinho, par diagonal, grupo e bloqueio com brecha
  var spread=Math.min(1.2,0.9+day*0.08+level*0.05),base=0.4+Math.random()*0.35+day*0.04;
  function add(lane,z){cars.push({lane:lane*spread,z:z,sp:base+Math.random()*0.12});}
  var r=Math.random(),lane=(Math.random()*3|0)-1;
  if(r<0.4)add(lane,1);
  else if(r<0.65){add(lane,1);add(lane===1?-1:lane+1,0.88);} // par diagonal
  else if(r<0.85){add(-1,1);add(0,0.9);add(1,0.8);} // grupo em escada
  else{var gap=(Math.random()*3|0)-1;[-1,0,1].forEach(function(l){if(l!==gap)add(l,1);});add(gap,0.82);} // bloqueio com brecha
}
function roadCenter(y){var t=y/64;return 48+curve*t*t*22;}
function drawCar(x,y,s,dark){
  var w=10*s,h=6*s;
  ctx.fillStyle=dark?fg():bg();
  ctx.fillRect(x-w/2,y-h,w,h);
  ctx.fillRect(x-w/3,y-h-3*s,w*2/3,3*s);
  ctx.fillStyle=dark?bg():fg();
  ctx.fillRect(x-w/2+1,y-2*s,2*s,2*s);ctx.fillRect(x+w/2-3*s,y-2*s,2*s,2*s);
}
function draw(){
  var ph=phase(),night=(ph==="NOITE"),fog=(ph==="NEBLINA"),ice=(ph==="GELO");
  ctx.fillStyle=night?fg():bg();ctx.fillRect(0,0,96,64);
  ctx.fillStyle=night?bg():fg();
  for(var m=0;m<6;m++){var mx=m*18-4;ctx.beginPath();ctx.moveTo(mx,18);ctx.lineTo(mx+9,6+(m%3)*3);ctx.lineTo(mx+18,18);ctx.fill();}
  for(var y=18;y<64;y+=2){
    var t=(y-18)/46,c=roadCenter(y),half=5+t*41;
    ctx.fillStyle=night?bg():fg();
    ctx.fillRect(c-half,y,2,2);ctx.fillRect(c+half-2,y,2,2);
    if(((y+frame*(1+speed*4))%10)<5)ctx.fillRect(c-1,y,2,2);
    if(ice&&y%6===0){ctx.fillRect(c-half+4,y,3,1);ctx.fillRect(c+half-7,y,3,1);}
  }
  var sorted=cars.slice().sort(function(a,b){return b.z-a.z;});
  for(var i=0;i<sorted.length;i++){
    var c=sorted[i],t=1-c.z,y=20+t*t*42,x=roadCenter(y)+c.lane*(3+t*27);
    if(fog&&t<=0.45)continue;
    if(night){ctx.fillStyle=bg();ctx.fillRect(x-3*t-1,y-3,2,2);ctx.fillRect(x+3*t-1,y-3,2,2);}
    else drawCar(x,y,0.18+t*0.85,true);
  }
  drawCar(48+carX*34,62,1.05,!night);
  ctx.fillStyle=night?bg():fg();ctx.font="7px monospace";ctx.textAlign="left";
  ctx.fillText((dist/1000).toFixed(1)+"mi DIA "+(day+1)+" "+ph+(day>=4?" TROFEU":""),2,8);
  ctx.textAlign="right";
  ctx.fillText(flags?"BANDEIRAS!":"FALTAM "+quota,94,8);
  if(!started){ctx.textAlign="center";ctx.fillText("CARROS:",48,26);ctx.fillText("1 BAIXA 2 MEDIA",48,36);ctx.fillText("3 ALTA",48,46);}
  if(paused){ctx.textAlign="center";ctx.fillText("PAUSA",48,34);}
  if(over){ctx.textAlign="center";ctx.fillText("FIM DO DIA",48,30);ctx.fillText(passed+" carros "+(dist/1000).toFixed(1)+"mi",48,40);}
}
function gameOver(){
  over=true;clearInterval(timer);playAudio("over");draw();
  if(window.bridge)window.bridge.send(window.parent,{event:"progress",data:{type:"over"}});
  if(ui)ui.confirm({text:"Fim! Dia "+(day+1)+", "+passed+" carros, "+(dist/1000).toFixed(1)+"mi",action:"De novo",onDone:function(s){s.close();init();},onBack:stop});
}
function tick(){
  if(paused||over||!started)return;
  frame++;dayFrame++;
  if(dayFrame>=DAY_LEN){
    if(quota>0)return gameOver();
    day++;dayFrame=0;flags=false;quota=LEVELS[level].quota+5;
  }
  curve+=curveDir*0.0009*(0.4+speed);
  if(curve>1||curve<-1)curveDir*=-1;
  carX-=curve*speed*0.004;
  if(carX<-1.25||carX>1.25){speed=Math.max(0,speed-0.05);carX=Math.max(-1.35,Math.min(1.35,carX));}
  dist+=speed*9;
  if(Math.random()<LEVELS[level].rate+speed*0.009&&cars.length<LEVELS[level].cap+3&&!cars.some(function(c){return c.z>LEVELS[level].gap;}))spawn();
  for(var i=cars.length-1;i>=0;i--){
    var c=cars[i];c.z-=(speed-c.sp)*LEVELS[level].app+0.0008;
    if(c.z<0.14&&Math.abs(c.lane-carX)<0.34&&speed>0.15&&!c.hit){
      // encostou: recuo lateral + perde velocidade
      c.hit=true;speed=0.12;playAudio("crash");if(!flags)quota+=3;
      carX=Math.max(-1.35,Math.min(1.35,carX+(carX<c.lane?-0.3:0.3)));
      cars.splice(i,1);continue;
    }
    if(c.z<0.04){
      passed++;if(quota>0)quota--;if(quota===0&&!flags){flags=true;playAudio("flag");}else playAudio("pass");
      document.getElementById("score").textContent=String(passed);
      cars.splice(i,1);
    }else if(c.z>1.2)cars.splice(i,1);
  }
  draw();
}
function handleKey(key){
  if(!started&&(key===1||key===2||key===3)){
    level=key-1;started=true;speed=0.35;quota=LEVELS[level].quota;draw();return;
  }
  if(!started)return;
  var steer=(phase()==="GELO")?0.13:0.25; // gelo: direcao escorregadia
  if(key===4)carX=Math.max(-1.35,carX-steer);
  else if(key===6)carX=Math.min(1.35,carX+steer);
  else if(key===2)speed=Math.min(1,speed+0.18);
  else if(key===8)speed=Math.max(0,speed-0.22);
  else if(key===5||key==="ok"){paused=!paused;draw();}
  else if(key===0)init();
  else if(key==="clear")stop();
}
if(window.bridge){window.bridge.on("keypress",handleKey);window.bridge.on("numpress",handleKey);}
document.addEventListener("keydown",function(e){
  var map={ArrowUp:2,ArrowDown:8,ArrowLeft:4,ArrowRight:6,Enter:"ok",Escape:"clear"};
  if(map[e.key]!==undefined)handleKey(map[e.key]);
});
init();
