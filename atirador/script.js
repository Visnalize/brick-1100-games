// Atirador - based on the built-in game of the Samsung Slim STH-N275 (2001), adapted to Brick 1100 (ES5)
// The pistol stays fixed at center-right, the target moves up and down on the left,
// the bullet is a tiny dash across the middle, and every hit makes the target faster.
// On the original phone the side key fired; here OK (or 5) is the trigger.
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var y,dir,speed,score,shots,bullet,flash,timer,recoil,mode,state,bulletsLeft,timeLeft,hintText,scenario,menuIndex,weapon;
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
  mode=1;state="menu";scenario=1;menuIndex=0;weapon=1;bulletsLeft=10;timeLeft=60;
  hintText="2/8 navega 4/6 muda OK";
  clearInterval(timer);timer=setInterval(tick,33);draw();
}
function start(m){
  mode=m;state="playing";score=0;shots=0;speed=1.1;bullet=null;
  bulletsLeft=10;timeLeft=60;updateHint();
}
function updateHint(){
  if(state==="menu")hintText="2/8 navega 4/6 muda OK";
  else if(state==="over")hintText="FIM "+score+" - 1/2/3 de novo";
  else if(mode===2)hintText="balas: "+bulletsLeft;
  else if(mode===3)hintText="tempo: "+Math.ceil(timeLeft)+"s";
  else hintText="OK atira";
}
function gameOver(){state="over";bullet=null;beep(330,0.3);updateHint();}
function fire(){
  if(state!=="playing"||bullet)return;
  if(mode===2&&bulletsLeft<=0)return;
  bullet={x:68,sp:WEAPONS[weapon].speed};shots++;recoil=WEAPONS[weapon].recoil;beep(1200,0.07);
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
    bullet.x-=bullet.sp;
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

var WEAPONS=[
 {name:"PISTOLA",speed:5.5,recoil:3,map:PISTOL},
 {name:"REVOLVER OESTE",speed:6,recoil:4,map:[
  "....##............................",
  "...####...........................",
  "..#############################...",
  ".#...........................#o...",
  "#..ooooooooooooooooooooooooo##o...",
  ".#####################oooo##o....",
  "...##......#########ooooooo#......",
  "....#.....#.......#oooooooo#......",
  ".....#...#..###..#ooooooooo#......",
  "......###.#...#.##ooooooooo#......",
  "...........#...#.#ooooooooo#......",
  "..........#.....##ooooooooo#......",
  "..........#......#ooooooooo#......",
  "...........#....#oooooooooo#......",
  "...........#...#ooooooooooo#......",
  "............#.#oooooooooooo#......",
  "............##ooooooooooooo#......",
  ".............#ooooooooooooo#......",
  ".............###############......"]},
 {name:"SNIPER",speed:9,recoil:5,map:[
  "..................######..........",
  ".................#......#.........",
  "..................######..........",
  ".....##..............##...........",
  "....####.............##...........",
  "..################################",
  ".#..............................#o",
  "#..oooooooooooooooooooooooooooo#oo",
  ".##############################oo.",
  "...##.....#####################...",
  "....#....#....................#...",
  ".....#..#....###.............#o...",
  "......##....#...#...........#oo...",
  "...........#.....#.........#ooo...",
  "..........#.......#.......#oooo...",
  "..........#........#.....#ooooo...",
  "...........#......#.....#oooooo...",
  "...........#.....#.....#ooooooo...",
  "............#...#.....#oooooooo...",
  "............#..#.....#ooooooooo...",
  ".............##.....#oooooooooo...",
  "...................#ooooooooooo...",
  "...................############..."]},
 {name:"ESCOPETA",speed:4.5,recoil:6,map:[
  ".....##...........................",
  "....####..........................",
  "..##############################..",
  ".#............................#o..",
  "#..oooooooooooooooooooooooooo#oo..",
  ".############################oo...",
  "...##.....###################.....",
  "....#....#....oooooooooo....#.....",
  ".....#..#....oooooooooooo..#o.....",
  "......##....oooooooooooooo#oo.....",
  "...........################.......",
  "..........#.......#...............",
  "..........#........#....#######...",
  "...........#......#....#oooooo#...",
  "...........#.....#....#ooooooo#...",
  "............#...#....#oooooooo#...",
  "............#..#....#ooooooooo#...",
  ".............##....#oooooooooo#...",
  "..................#ooooooooooo#...",
  "..................#############..."]},
 {name:"FUZIL",speed:7,recoil:4,map:[
  ".....##...........##..............",
  "....####.........####.............",
  "..##############################..",
  ".#............................#o..",
  "#..oooooooooooooooooooooooooo#oo..",
  "#..o.o.o.o.o.o.o.o.o.o.o.o.o.#oo..",
  ".############################oo...",
  "...##.....###################.....",
  "....#....#..........#........#....",
  ".....#..#....###...#........#o....",
  "......##....#...#.#........#oo....",
  "...........#.....##.......#ooo....",
  "..........#.......#......#oooo....",
  "..........#........#....#ooooo....",
  "...........#......#....#oooooo....",
  "...........#.....#....#ooooooo....",
  "............#...#....#oooooooo....",
  "............#..#....#ooooooooo....",
  ".............##....#oooooooooo....",
  "..................#ooooooooooo....",
  "..................############...."]}
];
function mid(){return "rgba(26,36,16,0.35)";}
var SCENARIOS=["CLASSICO","BAR OESTE","DESERTO","FLORESTA","PRAIA","CIDADE","ESPACO","FUNDO DO MAR","NEVE","CASTELO","NAVIO PIRATA","SELVA","FAZENDA","CIRCO","ESCOLA","ESCRITORIO","ESTADIO","TREM","VULCAO","NATAL"];
function R(x,y,w,h,c){ctx.fillStyle=c||fg();ctx.fillRect(x,y,w,h);}
function C(x,y,r,c){ctx.fillStyle=c||fg();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function L(x1,y1,x2,y2,c){ctx.strokeStyle=c||fg();ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function T(x1,y1,x2,y2,x3,y3,c){ctx.fillStyle=c||fg();ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.closePath();ctx.fill();}
function ground(y){R(0,y,96,1);}
function tree(x,y,s){R(x-1,y-8*s,2,8*s);T(x-6*s,y-6*s,x+6*s,y-6*s,x,y-18*s);T(x-5*s,y-12*s,x+5*s,y-12*s,x,y-22*s);}
function drawBackground(){
  var i,bx;
  if(scenario===0){ground(56);return;}
  if(scenario===1){ // old west saloon bar
    for(i=0;i<96;i+=8)L(i,11,i,50,mid());
    R(2,13,20,24,bg());ctx.strokeStyle=fg();ctx.strokeRect(2.5,13.5,20,24);
    L(12,13,12,37);L(2,25,22,25);R(2,13,5,10,mid());R(17,13,5,10,mid());
    R(27,14,11,14,bg());ctx.strokeRect(27.5,14.5,11,14);C(32,20,3);R(29,25,7,1);R(30,27,5,1);
    R(44,24,34,2);
    for(i=0;i<5;i++){bx=46+i*7;R(bx,16,4,8);R(bx+1,13,2,3);R(bx+1,19,2,3,bg());}
    R(60,11,1,5);T(54,20,67,20,60,15);C(60,22,3,mid());
    R(0,50,96,7,mid());R(0,49,96,2);
    for(i=0;i<96;i+=12)R(i,51,1,6);
    R(30,42,4,7);R(31,39,2,3);R(40,44,3,5);R(52,45,4,4);R(31,45,2,2,bg());
    R(84,38,11,12,mid());ctx.strokeStyle=fg();ctx.strokeRect(84.5,38.5,11,12);L(84,42,95,42);L(84,47,95,47);
    return;
  }
  if(scenario===2){ // desert
    ctx.strokeStyle=mid();ctx.beginPath();ctx.arc(82,18,6,0,7);ctx.stroke();
    ctx.beginPath();ctx.arc(82,18,3,0,7);ctx.stroke();
    T(0,44,18,30,34,44,mid());T(28,44,48,26,66,44,mid());ground(50);
    for(i=0;i<24;i++)R((i*37)%96,53+(i*13)%6,2,1);
    R(58,38,3,14);R(54,42,4,2);R(54,38,2,6);R(61,40,4,2);R(63,36,2,6);
    ctx.strokeStyle=mid();ctx.beginPath();ctx.arc(38,53,3,0,7);ctx.stroke();
    return;
  }
  if(scenario===3){ // forest
    C(84,17,5,mid());tree(30,52,1);tree(46,54,1.2);tree(64,52,0.9);tree(80,54,1.1);
    ground(54);for(i=0;i<16;i++)R((i*23)%96,55+(i*7)%4,1,2,mid());
    C(38,44,3);R(35,42,2,2);R(40,42,2,2);return;
  }
  if(scenario===4){ // beach
    C(80,17,6,mid());for(i=0;i<4;i++)L(24,38+i*4,70,38+i*4,mid());
    T(34,50,58,50,46,34);R(45,34,2,18);R(0,52,96,1);
    for(i=0;i<12;i++)R((i*29)%96,54+(i*5)%4,3,1,mid());
    C(66,48,3);L(66,48,72,42);return;
  }
  if(scenario===5){ // city
    for(i=0;i<6;i++){bx=i*16;R(bx,22+(i%3)*6,13,34,mid());
      for(var w=0;w<6;w++)R(bx+2+(w%3)*4,26+(i%3)*6+((w/3)|0)*8,2,3,bg());}
    ground(56);R(40,48,16,6);C(44,55,3);C(53,55,3);R(43,44,10,5);return;
  }
  if(scenario===6){ // space
    for(i=0;i<40;i++)R((i*37)%96,12+(i*17)%42,1,1,i%3?fg():mid());
    C(78,22,8,mid());ctx.strokeStyle=fg();ctx.beginPath();ctx.ellipse(78,22,14,4,-0.4,0,7);ctx.stroke();
    T(34,48,48,48,41,34);C(41,42,3,bg());T(34,48,28,54,36,54);T(48,48,54,54,46,54);return;
  }
  if(scenario===7){ // underwater
    for(i=0;i<20;i++){ctx.strokeStyle=mid();ctx.beginPath();ctx.arc((i*31)%96,14+(i*19)%38,2,0,7);ctx.stroke();}
    for(i=0;i<5;i++){bx=26+i*14;L(bx,56,bx+3,44,mid());L(bx+3,44,bx,36,mid());}
    C(48,30,4);T(52,30,58,26,58,34);C(46,29,1,bg());
    C(70,42,3);T(73,42,78,39,78,45);ground(56);return;
  }
  if(scenario===8){ // snow mountain
    T(6,50,34,20,62,50,mid());T(26,28,34,20,42,28,bg());
    T(48,50,72,26,96,50,mid());T(66,33,72,26,78,33,bg());
    tree(30,56,0.8);tree(84,56,0.9);ground(56);
    for(i=0;i<30;i++)R((i*29)%96,12+(i*13)%40,1,1);return;
  }
  if(scenario===9){ // castle
    R(30,28,36,28,mid());R(26,20,10,36);R(60,20,10,36);
    T(24,20,38,20,31,12);T(58,20,72,20,65,12);R(30,12,1,6);T(31,12,38,14,31,16);
    R(43,42,10,14,bg());C(48,42,5,bg());R(30,32,4,6,bg());R(62,32,4,6,bg());ground(56);return;
  }
  if(scenario===10){ // pirate ship
    for(i=0;i<4;i++)L(0,48+i*3,96,48+i*3,mid());
    T(24,46,74,46,64,54);R(24,54,40,2);R(47,16,2,30);
    T(49,18,49,38,66,38,bg());T(47,20,47,36,32,36,bg());
    R(47,12,1,5);T(48,12,56,14,48,16);C(38,50,2,bg());C(50,50,2,bg());C(62,50,2,bg());return;
  }
  if(scenario===11){ // jungle
    for(i=0;i<7;i++){bx=8+i*14;L(bx,56,bx+4,30,mid());C(bx+4,28,6,mid());}
    L(20,11,26,26);L(70,11,64,24);C(48,42,5);R(43,38,3,3);R(51,38,3,3);ground(56);return;
  }
  if(scenario===12){ // farm
    R(28,34,34,22,mid());T(24,34,66,34,45,22);R(41,42,9,14,bg());L(41,42,50,56);L(50,42,41,56);
    R(72,26,8,30);C(76,24,6,mid());ground(56);
    for(i=0;i<10;i++)L(4+i*4,56,6+i*4,50,mid());return;
  }
  if(scenario===13){ // circus
    T(18,52,78,52,48,18,mid());T(34,52,62,52,48,18,bg());R(47,10,1,9);T(48,10,56,12,48,15);
    R(42,42,12,10,bg());ground(54);
    for(i=0;i<8;i++)C(10+i*11,16+(i%2)*4,2,i%2?fg():mid());return;
  }
  if(scenario===14){ // school
    R(24,26,48,30,mid());T(20,26,76,26,48,16);R(44,40,9,16,bg());
    for(i=0;i<4;i++)R(28+i*11,31,6,7,bg());
    C(48,22,4,bg());L(48,22,48,19);L(48,22,50,23);ground(56);tree(86,56,0.8);return;
  }
  if(scenario===15){ // office
    for(i=0;i<96;i+=12)L(i,11,i,50,mid());
    R(28,18,34,20,bg());ctx.strokeStyle=fg();ctx.strokeRect(28.5,18.5,34,20);
    for(i=0;i<4;i++)L(31,23+i*4,58,23+i*4,mid());
    R(24,46,48,3);R(28,49,3,7);R(65,49,3,7);R(56,38,10,8);R(59,46,4,1);
    R(34,40,8,6,bg());ground(56);return;
  }
  if(scenario===16){ // stadium
    for(i=0;i<4;i++)L(6,20+i*6,90,20+i*6,mid());
    for(i=0;i<24;i++)C(10+(i%12)*7,18+((i/12)|0)*7,2,mid());
    R(0,44,96,12,mid());L(48,44,48,56,bg());
    ctx.strokeStyle=bg();ctx.beginPath();ctx.arc(48,50,6,0,7);ctx.stroke();
    R(8,34,2,12);R(86,34,2,12);C(9,32,3);C(87,32,3);return;
  }
  if(scenario===17){ // train
    R(18,30,62,18,mid());R(66,22,14,26);R(70,26,7,7,bg());
    for(i=0;i<5;i++)R(23+i*10,34,7,7,bg());
    C(28,52,5);C(46,52,5);C(72,52,6);ground(58);
    for(i=0;i<12;i++)R(i*8,57,4,1);C(74,16,3,mid());C(80,13,4,mid());return;
  }
  if(scenario===18){ // volcano
    T(18,54,48,18,78,54,mid());T(40,27,48,18,56,27,bg());
    L(48,24,44,38);L(48,24,54,40);L(46,32,40,46);
    C(48,13,4,mid());C(55,10,3,mid());ground(54);tree(86,56,0.7);return;
  }
  // christmas
  tree(48,56,1.6);
  for(i=0;i<14;i++)C(38+(i*13)%22,24+(i*7)%26,1,i%2?fg():bg());
  R(30,50,7,6);R(60,50,7,6);L(33,50,33,56,bg());L(63,50,63,56,bg());
  for(i=0;i<26;i++)R((i*31)%96,12+(i*11)%40,1,1,mid());
  ground(56);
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
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(14,y,9,0,7);ctx.fill();
  ctx.fillStyle=flash>0?bg():fg();
  ctx.beginPath();ctx.arc(14,y,8,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(14,y,6,0,7);ctx.fill();
  ctx.fillStyle=flash>0?bg():fg();ctx.beginPath();ctx.arc(14,y,4,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(14,y,2,0,7);ctx.fill();
  ctx.fillStyle=fg();ctx.fillRect(13,y-1,2,2);
  ctx.fillStyle=bg();ctx.fillRect(9,y-6,3,2);
  // pistol only, fixed at center-right, 2.5D pixel art
  drawSprite(WEAPONS[weapon].map,73+recoil,25,0.6);
  if(bullet){
    // bullet adapts to the scenario: halo + contrasting core + tracer
    var busy=[1,5,6,7,11,13,15,16,17,19].indexOf(scenario)>=0;
    ctx.fillStyle=busy?fg():bg();
    ctx.fillRect(bullet.x-1,28,16,6);
    ctx.fillStyle=busy?bg():fg();
    ctx.fillRect(bullet.x,30,5,2);
    ctx.fillStyle=busy?"rgba(199,214,164,0.7)":"rgba(26,36,16,0.55)";
    ctx.fillRect(bullet.x+6,30,4,2);
    ctx.fillStyle=busy?"rgba(199,214,164,0.35)":"rgba(26,36,16,0.25)";
    ctx.fillRect(bullet.x+11,30,4,2);
    if(bullet.x>58){ctx.fillStyle=busy?bg():fg();
      ctx.fillRect(66,27,4,1);ctx.fillRect(66,34,4,1);ctx.fillRect(63,30,4,2);}
  }
}
function handleKey(key){
  if(state==="menu"||state==="over"){
    if(key==="2")menuIndex=(menuIndex+3)%4;
    else if(key==="8")menuIndex=(menuIndex+1)%4;
    else if(key==="4"||key==="6"){
      var d=key==="6"?1:-1;
      if(menuIndex===0)scenario=(scenario+d+20)%20;
      else if(menuIndex===1)weapon=(weapon+d+WEAPONS.length)%WEAPONS.length;
      else if(menuIndex===2)mode=((mode-1+d+3)%3)+1;
    }
    else if(key==="ok"||key==="5"){
      if(menuIndex===3||state==="over")start(mode);
      else menuIndex=(menuIndex+1)%4;
    }
    else if(key==="1"||key==="3")start(Number(key));
    else if(key==="0")init();
    updateHint();return;
  }
  if(key==="ok"||key==="5")fire();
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
