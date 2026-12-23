// Atirador - based on the built-in game of the Samsung Slim STH-N275 (2001), adapted to Brick 1100 (ES5)
// The pistol stays fixed at center-right, the target moves up and down on the left,
// the bullet is a tiny dash across the middle, and every hit makes the target faster.
// On the original phone the side key fired; here OK (or 5) is the trigger.
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var y,dir,speed,score,shots,bullet,flash,timer,recoil,mode,state,bulletsLeft,timeLeft,hintText;
function fg(){return getComputedStyle(document.body).getPropertyValue("--background")||"#1a2410";}
function bg(){return getComputedStyle(document.body).getPropertyValue("--foreground")||"#c7d6a4";}
function stop(){if(window.bridge)window.bridge.send(window.parent,{event:"stop"});}
var AC=null;
function beep(freq,dur){try{
  AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  var o=AC.createOscillator(),g=AC.createGain();
  o.type="square";o.frequency.value=freq;
  g.gain.setValueAtTime(0.06,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur);
}catch(e){}}
function init(){
  y=32;dir=1;speed=1.1;score=0;shots=0;bullet=null;flash=0;recoil=0;
  mode=1;state="menu";bulletsLeft=10;timeLeft=60;
  hintText="1 livre 2 balas 3 tempo";
  clearInterval(timer);timer=setInterval(tick,33);draw();
}
function start(m){
  mode=m;state="playing";score=0;shots=0;speed=1.1;bullet=null;
  bulletsLeft=10;timeLeft=60;updateHint();
}
function updateHint(){
  if(state==="menu")hintText="1 livre 2 balas 3 tempo";
  else if(state==="over")hintText="FIM "+score+" - 1/2/3 de novo";
  else if(mode===2)hintText="balas: "+bulletsLeft;
  else if(mode===3)hintText="tempo: "+Math.ceil(timeLeft)+"s";
  else hintText="OK atira";
}
function gameOver(){state="over";bullet=null;beep(330,0.3);updateHint();}
function fire(){
  if(state!=="playing"||bullet)return;
  if(mode===2&&bulletsLeft<=0)return;
  bullet={x:68};shots++;recoil=3;beep(1200,0.07);
  if(mode===2){bulletsLeft--;updateHint();}
}
function tick(){
  if(state==="playing"&&mode===3){
    timeLeft-=0.033;updateHint();
    if(timeLeft<=0){timeLeft=0;gameOver();}
  }
  y+=dir*speed;
  if(y<14){y=14;dir=1;}
  if(y>50){y=50;dir=-1;}
  if(flash>0)flash--; if(recoil>0)recoil--;
  if(bullet){
    bullet.x-=5.5;
    if(bullet.x<=20){
      if(Math.abs(y-32)<8){
        score++;speed=Math.min(4.5,speed*1.13);flash=6;beep(880,0.12);
      }else beep(220,0.15);
      bullet=null;
      if(state==="playing"&&mode===2&&bulletsLeft<=0)gameOver();
    }
  }
  draw();
}

// 2.5D pixel-art pistol: # = dark, o = mid tone, . = highlight
var PISTOL=[
".....##...........................oo  ",
"....####.......................ooooo  ",
"..###############################ooo  ",
".#.................................#o ",
"#..oooooooooooooooooooooooooooooo..#o ",
"#..o.o.o.o.o.o.o.o.o.o.o.o.o.o.o..#o  ",
".#################################oo  ",
"...##.....#########################   ",
"    #    #             #oooooooooo#   ",
"     #  #    ###       #oooooooooo#   ",
"      ##    #   #      #oooooooooo#   ",
"           #     #     #oooooooooo#   ",
"          #       #     #oooooooooo#  ",
"          #        #    #oooooooooo#  ",
"           #      #     #oooooooooo#  ",
"           #     #      #oooooooooo#  ",
"            #   #        #oooooooooo# ",
"            #  #         #oooooooooo# ",
"             ##          #oooooooooo# ",
"                         #oooooooooo# ",
"                          #oooooooooo#",
"                          #oooooooooo#",
"                          ############",
];
function drawSprite(map,ox,oy,scale){
  scale=scale||1;
  for(var r=0;r<map.length;r++)for(var c=0;c<map[r].length;c++){
    var ch=map[r][c];if(ch===" ")continue;
    ctx.fillStyle=ch==="#"?fg():(ch==="o"?"rgba(26,36,16,0.45)":bg());
    ctx.fillRect(ox+c*scale,oy+r*scale,scale+0.4,scale+0.4);
  }
}
function draw(){
  // LCD persistence: previous frame fades slowly, like the real monochrome display
  ctx.fillStyle="rgba(199,214,164,0.55)";ctx.fillRect(0,0,96,65);
  ctx.fillStyle=fg();ctx.font="bold 8px monospace";ctx.textAlign="left";
  ctx.fillText("ATIRADOR",2,8);
  ctx.textAlign="right";ctx.fillText(String(score),94,8);
  ctx.fillRect(0,10,96,1);
  ctx.textAlign="center";ctx.font="7px monospace";
  ctx.fillText(hintText||"",48,63);
  ctx.fillStyle=fg();ctx.fillRect(0,60,96,4);
  // target on the left: shaded 2.5D rings with drop shadow
  ctx.fillStyle="rgba(26,36,16,0.35)";
  ctx.beginPath();ctx.arc(16,y+2,8,0,7);ctx.fill();
  ctx.fillStyle=flash>0?bg():fg();
  ctx.beginPath();ctx.arc(14,y,8,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(14,y,6,0,7);ctx.fill();
  ctx.fillStyle=flash>0?bg():fg();ctx.beginPath();ctx.arc(14,y,4,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(14,y,2,0,7);ctx.fill();
  ctx.fillStyle=fg();ctx.fillRect(13,y-1,2,2);
  ctx.fillStyle=bg();ctx.fillRect(9,y-6,3,2);
  // pistol only, fixed at center-right, 2.5D pixel art
  drawSprite(PISTOL,73+recoil,25,0.6);
  if(bullet)ctx.fillRect(bullet.x,30,4,2);
}
function handleKey(key){
  if(key==="1"||key==="2"||key==="3"){if(state!=="playing")start(Number(key));}
  else if(key==="ok"||key==="5")fire();
  else if(key==="0")init();
}
if(window.bridge){
  window.bridge.on("keypress",function(key){handleKey(String(key).toLowerCase());});
  window.bridge.on("numpress",function(key){handleKey(String(key));});
}
document.addEventListener("keydown",function(e){
  if(e.key==="Enter"||e.key===" ")handleKey("ok");
  else handleKey(e.key);
});
init();
