// Enduro - corrida original estilo Enduro para Brick 1100 (ES5)
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var ui=window.bridge&&window.bridge.ui;
var carX,speed,dist,passed,cars,curve,curveDir,day,paused,over,timer,frame,level,started;
var LEVELS=[{name:'BAIXA',cap:3,rate:0.004,gap:0.8,app:0.0055},{name:'MEDIA',cap:5,rate:0.012,gap:0.55,app:0.007},{name:'ALTA',cap:7,rate:0.02,gap:0.4,app:0.0085}];
function fg(){return getComputedStyle(document.body).getPropertyValue("--background")||"#1a2410";}
function bg(){return getComputedStyle(document.body).getPropertyValue("--foreground")||"#c7d6a4";}
function stop(){if(window.bridge)window.bridge.send(window.parent,{event:"stop"});}
function init(){
  carX=0;speed=0;dist=0;passed=0;cars=[];curve=0;curveDir=1;day=0;paused=false;over=false;frame=0;level=1;started=false;
  document.getElementById("score").textContent="0";
  clearInterval(timer);timer=setInterval(tick,50);draw();
}
function spawn(){
  cars.push({lane:(Math.random()*3|0)-1,z:1,sp:0.45+Math.random()*0.3});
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
  var night=(day%4===3),fog=(day%4===2);
  ctx.fillStyle=night?fg():bg();ctx.fillRect(0,0,96,64);
  // montanhas / horizonte
  ctx.fillStyle=night?bg():fg();
  for(var m=0;m<6;m++){var mx=m*18-4;ctx.beginPath();ctx.moveTo(mx,18);ctx.lineTo(mx+9,6+(m%3)*3);ctx.lineTo(mx+18,18);ctx.fill();}
  // estrada em perspectiva
  for(var y=18;y<64;y+=2){
    var t=(y-18)/46,c=roadCenter(y),half=5+t*41;
    ctx.fillStyle=night?bg():fg();
    ctx.fillRect(c-half,y,2,2);ctx.fillRect(c+half-2,y,2,2);
    if(((y+frame*(1+speed*4))%10)<5)ctx.fillRect(c-1,y,2,2);
  }
  // carros rivais (longe -> perto)
  var sorted=cars.slice().sort(function(a,b){return b.z-a.z;});
  for(var i=0;i<sorted.length;i++){
    var c=sorted[i],t=1-c.z,y=20+t*t*42,x=roadCenter(y)+c.lane*(3+t*27);
    if(!fog||t>0.45)drawCar(x,y,0.18+t*0.85,!night);
  }
  drawCar(48+carX*34,62,1.05,!night);
  ctx.fillStyle=night?bg():fg();ctx.font="7px monospace";ctx.textAlign="left";
  ctx.fillText((dist/1000).toFixed(1)+"km DIA "+(day+1),2,8);
  if(!started){ctx.textAlign="center";ctx.fillText("CARROS:",48,26);ctx.fillText("1 BAIXA 2 MEDIA",48,36);ctx.fillText("3 ALTA",48,46);}
  if(paused){ctx.textAlign="center";ctx.fillText("PAUSA",48,34);}
}
function gameOver(){
  over=true;clearInterval(timer);
  if(window.bridge)window.bridge.send(window.parent,{event:"progress",data:{type:"over"}});
  if(ui)ui.confirm({text:"Fim! "+passed+" carros, "+(dist/1000).toFixed(1)+"km",action:"De novo",onDone:function(s){s.close();init();},onBack:stop});
}
function tick(){
  if(paused||over||!started)return;
  frame++;
  curve+=curveDir*0.0009*(0.4+speed);
  if(curve>1||curve<-1)curveDir*=-1;
  carX-=curve*speed*0.004; // curva empurra o carro
  if(carX<-1.25||carX>1.25){speed=Math.max(0,speed-0.05);carX=Math.max(-1.35,Math.min(1.35,carX));}
  dist+=speed*9;
  if(dist>=(day+1)*3000)day++;
  if(Math.random()<LEVELS[level].rate+speed*0.009&&cars.length<LEVELS[level].cap&&!cars.some(function(c){return c.z>LEVELS[level].gap;}))spawn();
  for(var i=cars.length-1;i>=0;i--){
    var c=cars[i];c.z-=(speed-c.sp)*LEVELS[level].app+0.0008;
    if(c.z<0.04){
      if(Math.abs(c.lane-carX)<0.22&&speed>0.15){speed=0.12;document.getElementById('score').textContent=String(passed);cars.splice(i,1);continue;}
      passed++;document.getElementById("score").textContent=String(passed);
      cars.splice(i,1);
    }else if(c.z>1.2)cars.splice(i,1);
  }
  draw();
}
function handleKey(key){
  if(!started&&(key===1||key===2||key===3)){level=key-1;started=true;speed=0.35;draw();return;}
  if(!started)return;
  if(key===4)carX=Math.max(-1.35,carX-0.25);
  else if(key===6)carX=Math.min(1.35,carX+0.25);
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
