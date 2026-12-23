// Atirador - based on the built-in game of the Samsung Slim STH-N275 (2001), adapted to Brick 1100 (ES5)
// The pistol stays fixed at center-right, the target moves up and down on the left,
// the bullet is a tiny dash across the middle, and every hit makes the target faster.
// On the original phone the side key fired; here OK (or 5) is the trigger.
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var y,dir,speed,score,shots,bullet,flash,timer,recoil,mode,state,bulletsLeft,timeLeft,hintText,scenario;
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
  mode=1;state="menu";scenario=1;bulletsLeft=10;timeLeft=60;
  hintText="BAR OESTE 7/8/9";
  clearInterval(timer);timer=setInterval(tick,33);draw();
}
function start(m){
  mode=m;state="playing";score=0;shots=0;speed=1.1;bullet=null;
  bulletsLeft=10;timeLeft=60;updateHint();
}
function updateHint(){
  if(state==="menu")hintText=["CLASSICO","BAR OESTE","DESERTO"][scenario]+" 7/8/9";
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

function mid(){return "rgba(26,36,16,0.35)";}
function drawBackground(){
  var i;
  if(scenario===0){ // classic plain LCD
    ctx.fillStyle=fg();ctx.fillRect(0,56,96,1);
    return;
  }
  if(scenario===2){ // desert
    ctx.strokeStyle=mid();ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(82,18,6,0,7);ctx.stroke();
    ctx.beginPath();ctx.arc(82,18,3,0,7);ctx.stroke();
    ctx.fillStyle=mid();
    ctx.beginPath();ctx.moveTo(0,44);ctx.lineTo(18,30);ctx.lineTo(34,44);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(28,44);ctx.lineTo(48,26);ctx.lineTo(66,44);ctx.closePath();ctx.fill();
    ctx.fillStyle=fg();
    ctx.fillRect(0,50,96,1);
    for(i=0;i<24;i++)ctx.fillRect((i*37)%96,53+(i*13)%6,2,1);
    // cactus
    ctx.fillRect(58,38,3,14);ctx.fillRect(54,42,4,2);ctx.fillRect(54,38,2,6);
    ctx.fillRect(61,40,4,2);ctx.fillRect(63,36,2,6);
    // tumbleweed
    ctx.strokeStyle=mid();ctx.beginPath();ctx.arc(38,53,3,0,7);ctx.stroke();
    return;
  }
  // old west saloon bar
  ctx.strokeStyle=mid();ctx.lineWidth=1;
  for(i=0;i<96;i+=8){ctx.beginPath();ctx.moveTo(i,11);ctx.lineTo(i,50);ctx.stroke();}
  // window with curtains, left
  ctx.fillStyle=bg();ctx.fillRect(2,13,20,24);
  ctx.strokeStyle=fg();ctx.strokeRect(2.5,13.5,20,24);
  ctx.beginPath();ctx.moveTo(12,13);ctx.lineTo(12,37);ctx.moveTo(2,25);ctx.lineTo(22,25);ctx.stroke();
  ctx.fillStyle=mid();ctx.fillRect(2,13,5,10);ctx.fillRect(17,13,5,10);
  // wanted poster
  ctx.fillStyle=bg();ctx.fillRect(27,14,11,14);
  ctx.strokeStyle=fg();ctx.strokeRect(27.5,14.5,11,14);
  ctx.fillStyle=fg();ctx.beginPath();ctx.arc(32,20,3,0,7);ctx.fill();
  ctx.fillRect(29,25,7,1);ctx.fillRect(30,27,5,1);
  // shelf with bottles
  ctx.fillStyle=fg();ctx.fillRect(44,24,34,2);
  for(i=0;i<5;i++){
    var bx=46+i*7;
    ctx.fillRect(bx,16,4,8);ctx.fillRect(bx+1,13,2,3);
    ctx.fillStyle=bg();ctx.fillRect(bx+1,19,2,3);ctx.fillStyle=fg();
  }
  // hanging lamp
  ctx.fillRect(60,11,1,5);
  ctx.beginPath();ctx.moveTo(54,20);ctx.lineTo(67,20);ctx.lineTo(63,15);ctx.lineTo(58,15);ctx.closePath();ctx.fill();
  ctx.fillStyle=mid();ctx.beginPath();ctx.arc(60,22,3,0,7);ctx.fill();
  // bar counter / table in perspective, foreground
  ctx.fillStyle=mid();
  ctx.beginPath();ctx.moveTo(0,50);ctx.lineTo(96,50);ctx.lineTo(96,57);ctx.lineTo(0,57);ctx.closePath();ctx.fill();
  ctx.fillStyle=fg();ctx.fillRect(0,49,96,2);
  for(i=0;i<96;i+=12)ctx.fillRect(i,51,1,6);
  // bottles and glasses on the bar table
  ctx.fillRect(30,42,4,7);ctx.fillRect(31,39,2,3);
  ctx.fillRect(40,44,3,5);ctx.fillRect(52,45,4,4);
  ctx.fillStyle=bg();ctx.fillRect(31,45,2,2);ctx.fillRect(53,46,2,2);
  // barrel at right
  ctx.fillStyle=mid();ctx.fillRect(84,38,11,12);
  ctx.strokeStyle=fg();ctx.strokeRect(84.5,38.5,11,12);
  ctx.beginPath();ctx.moveTo(84,42);ctx.lineTo(95,42);ctx.moveTo(84,47);ctx.lineTo(95,47);ctx.stroke();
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
  drawBackground();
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
  if(key==="7"||key==="8"||key==="9"){scenario=Number(key)-7;updateHint();}
  else if(key==="1"||key==="2"||key==="3"){if(state!=="playing")start(Number(key));}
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
