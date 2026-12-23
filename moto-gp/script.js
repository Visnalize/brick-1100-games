// Moto GP - Brick 1100
// Based on the built-in MotoGP game of the Motorola C350/C333 (2003):
// Quick Race (1 lap), Time Attack and Grand Prix (3 races), team and
// track selection. Controls: 2 accelerate, 8 brake, 4/6 turn.
(function(){
"use strict";
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var _fg=null,_bg=null;
function fg(){if(!_fg)_fg=getComputedStyle(document.body).getPropertyValue("--foreground").trim()||"#1a2410";return _fg;}
function bg(){if(!_bg)_bg=getComputedStyle(document.body).getPropertyValue("--background").trim()||"#c7d6a4";return _bg;}
function mid(){return "rgba(26,36,16,0.35)";}
var MODES=["CORRIDA RAPIDA","CONTRA O TEMPO","GRANDE PREMIO"];
var TEAMS=[
 {name:"VERMELHA",top:1.0,pat:0},
 {name:"AZUL",top:0.97,pat:1},
 {name:"VERDE",top:0.94,pat:2},
 {name:"PRETA",top:1.03,pat:3}
];
var TRACKS=[
 {name:"PISTA DE CORRIDA",curve:0.9,circuit:true},
 {name:"CIRCUITO SUL",curve:0.6},
 {name:"PISTA NORTE",curve:1.0},
 {name:"MONTANHA",curve:1.5}
];
var state,menuIndex,mode,team,track,night=false,timed=true;
var bikeX,speed,lean,dist,totalDist=0,lap,raceNo,points,time,curve,curveDir,rivals,keys,paused,finished,position,throttle;
var LAP_LEN=2600;
function init(){
  state="menu";menuIndex=0;mode=0;team=0;track=0;
  resetRace();raceNo=1;points=0;
  ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);
}
function resetRace(){
  bikeX=0;speed=0;lean=0;dist=0;lap=1;time=0;curve=0;curveDir=1;
  rivals=[];keys={};throttle=false;paused=false;finished=false;position=1;
  var n=7; // 8 pilots total with the player
  for(var i=0;i<n;i++)rivals.push({lane:[-0.75,-0.25,0.3,0.75,-0.5,0.05,0.55][i],z:0.35+i*0.42,sp:0.55+Math.random()*0.25,passed:false,skill:0.75+Math.random()*0.35,aggro:Math.random(),line:Math.random()*2-1});
}
function startRace(){
  state="playing";resetRace();throttle=true;
}
function beep(f,d){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var ac=beep.ac||(beep.ac=new AC());
    var o=ac.createOscillator(),g=ac.createGain();
    o.type="square";o.frequency.value=f;
    g.gain.setValueAtTime(0.05,ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);
    o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d);
  }catch(e){}
}
function tick(){
  if(state==="playing"&&!paused&&!finished){
    time+=1/40;
    var top=TEAMS[team].top;
    if(keys["2"]||throttle)speed=Math.min(top,speed+0.0045*(1-speed*0.55));
    else speed=Math.max(0,speed-0.002); // subtle engine braking
    if(keys["8"])speed=Math.max(0,speed-0.03);
    var steer=0;
    if(keys["4"])steer=-1;
    if(keys["6"])steer=1;
    lean+= ((steer+curve*0.45)-lean)*(0.26-speed*0.07);
    bikeX+=steer*0.055*(0.4+speed);
    // track curves push the bike outward
    var targetCurve=(Math.sin(dist/220)*1.7+Math.sin(dist/83)*0.6)*TRACKS[track].curve;
    curve+=(targetCurve-curve)*0.025;
    bikeX-=curve*speed*0.005;
    if(bikeX<-1.15||bikeX>1.15){ // off track: grass slows down
      speed=Math.max(0.25,speed-0.02);
      bikeX=Math.max(-1.3,Math.min(1.3,bikeX));
    }
    // grip limit: too fast for the curve pushes wide and scrubs speed
    if(Math.abs(curve)>0.9&&speed>0.72){
      bikeX-=curve*0.004;speed=Math.max(0.6,speed-0.004);
    }
    dist+=speed*4.2;totalDist+=speed*4.2;
    if(dist>=LAP_LEN){
      dist-=LAP_LEN;lap++;
      var totalLaps=mode===1?3:1;
      if(timed&&lap>totalLaps){finishRace();}
      else beep(880,0.15);
    }
    for(var i=0;i<rivals.length;i++){
      var r=rivals[i];
      // AI rider: racing line into curves, brakes for sharp bends,
      // overtakes, defends, rubber-bands to keep the race close
      var idealLine=Math.max(-0.85,Math.min(0.85,-curve*0.45+r.line*0.25));
      r.lane+=(idealLine-r.lane)*0.02*r.skill;
      var curveBrake=1-Math.min(0.35,Math.abs(curve)*0.16)*(1.15-r.skill*0.4);
      var targetSp=(0.62+r.skill*0.22)*curveBrake;
      if(r.z>1.1)targetSp*=0.94;              // leader eases off
      if(r.z<0.15&&r.aggro>0.5)targetSp*=1.08; // chaser attacks
      r.sp+=(targetSp-r.sp)*0.03;
      // avoid the player and each other
      if(Math.abs(r.z-0.06)<0.25&&Math.abs(r.lane-bikeX)<0.4)
        r.lane+=r.lane<bikeX?-0.01:0.01;
      r.z+=(speed-r.sp)*0.02;
      if(r.z<0.06&&Math.abs(r.lane-bikeX)<0.32){ // touch rival: push back
        speed=Math.max(0.2,speed*0.55);
        bikeX+=bikeX<r.lane?-0.25:0.25;
        r.z=0.12;beep(180,0.15);
      }
      if(r.z<-0.2){if(!r.passed){r.passed=true;}r.z=2.6+Math.random()*1.2;r.lane=-0.7+Math.random()*1.4;r.sp=0.55+Math.random()*0.3;}
      if(r.z>3.4)r.z=3.4;
    }
    position=1;
    for(var j=0;j<rivals.length;j++)if(!rivals[j].passed&&rivals[j].z>0.06)position++;
  }
  draw();
}
function finishRace(){
  finished=true;
  var pts=[10,8,6,4,2,1][Math.min(5,position-1)];
  if(mode===2)points+=pts;
  beep(660,0.2);setTimeout(function(){beep(880,0.3);},180);
}
function drawBike(x,y,s,lean,pat){
  ctx.save();ctx.translate(x,y);ctx.rotate(lean*0.55);ctx.scale(s,s);
  ctx.fillStyle=fg();
  // rear wheel
  ctx.beginPath();ctx.arc(0,6,4,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.beginPath();ctx.arc(0,6,2,0,7);ctx.fill();
  // body / fairing
  ctx.fillStyle=fg();
  ctx.beginPath();ctx.moveTo(-5,5);ctx.lineTo(-3,-4);ctx.lineTo(3,-4);ctx.lineTo(5,5);ctx.closePath();ctx.fill();
  if(pat===0){ctx.fillStyle=bg();ctx.fillRect(-1,-4,2,9);}
  if(pat===1){ctx.fillStyle=bg();ctx.fillRect(-4,0,8,2);}
  if(pat===2){ctx.fillStyle=bg();ctx.beginPath();ctx.arc(0,1,2,0,7);ctx.fill();}
  if(pat===3){ctx.fillStyle=mid();ctx.fillRect(-3,-3,6,7);}
  // rider back + helmet
  ctx.fillStyle=fg();ctx.fillRect(-3,-9,6,6);
  ctx.beginPath();ctx.arc(0,-11,3.4,0,7);ctx.fill();
  ctx.fillStyle=bg();ctx.fillRect(-3,-12,6,1.6);
  // arms to handlebar
  ctx.fillStyle=fg();ctx.fillRect(-6,-6,3,2);ctx.fillRect(3,-6,3,2);
  ctx.restore();
}


var BIKE=[
"......######......",
"....##oooooo##....",
"...#oooooooooo#...",
"...#oo######oo#...",
"....#oooooooo#....",
"..###oooooooo###..",
".#o#oooooooooo#o#.",
".#o#oooooooooo#o#.",
"..##oooooooooo##..",
"...#oo######oo#...",
"..#oo#......#oo#..",
".#ooo#......#ooo#.",
".#ooo#.####.#ooo#.",
"..#oo#.#oo#.#oo#..",
"...##..#oo#..##...",
".......#oo#.......",
"......##oo##......",
".....#oooooo#.....",
".....#oooooo#.....",
"......##oo##......",
".......####......."];

// 5 hand-positioned lean frames, like a sprite sheet: -2 -1 0 +1 +2.
// Each frame bakes the rider/bike pose for that lean; nothing is rotated.
function leanFrame(lv){
  var rows=[];
  for(var r=0;r<BIKE.length;r++){
    var shift=r<9?Math.round(lv*(9-r)/12):0;
    var row=BIKE[r];
    if(shift>0)row=new Array(shift+1).join(".")+row;
    if(shift<0)row=row.substring(-shift);
    rows.push(row);
  }
  return rows;
}
var LEAN_FRAMES=[];
for(var lf=-6;lf<=6;lf++)LEAN_FRAMES.push(leanFrame(lf));
function drawBikeSprite(x,y,s,lean,pat){
  var lv=Math.max(-6,Math.min(6,Math.round(lean*6)));
  var frame=LEAN_FRAMES[lv+6];
  var px=Math.max(0.8,s);
  for(var r=0;r<frame.length;r++)for(var c=0;c<frame[r].length;c++){
    var ch=frame[r][c];if(ch===" "||ch===".")continue;
    ctx.fillStyle=ch==="#"?fg():(pat===3?"#8fa876":(pat===1?"#b9c99b":"#a3b98a"));
    var bob=(state==="playing"&&r<10)?Math.sin(time*18+r)*0.15*px*speed:0;
    ctx.fillRect(x+(c-9)*px,y+(r-10)*px+bob,px,px);
  }
  if(Math.abs(lv)>=3){
    ctx.fillStyle=fg();
    var kx=x+(lv>0?10*px:-11*px);
    ctx.fillRect(kx,y+2*px,px*1.6,px*1.6);
    ctx.fillStyle=bg();ctx.fillRect(kx+px*0.4,y+2*px+px*0.4,px*0.8,px*0.8);
  }
}
function draw(){
  // painted sky: gradient, sun glow, drifting clouds
  var sky=ctx.createLinearGradient(0,0,0,28);
  sky.addColorStop(0,night?"#5a6b4a":"#dfe9c4");
  sky.addColorStop(1,"#c7d6a4");
  ctx.fillStyle=sky;ctx.fillRect(0,0,96,65);
  if(!night){
    var sun=ctx.createRadialGradient(78,14,1,78,14,16);
    sun.addColorStop(0,"rgba(255,252,220,0.9)");
    sun.addColorStop(1,"rgba(255,252,220,0)");
    ctx.fillStyle=sun;ctx.beginPath();ctx.arc(78,14,16,0,7);ctx.fill();
    ctx.fillStyle="rgba(255,255,245,0.85)";
    for(var cl=0;cl<3;cl++){
      var cx=((cl*38-totalDist*0.12)%120+120)%120-12,cy=13+cl*3;
      ctx.beginPath();ctx.ellipse(cx,cy,9,2.4,0,0,7);ctx.fill();
      ctx.beginPath();ctx.ellipse(cx+5,cy-1.4,6,2,0,0,7);ctx.fill();
    }
  }
  ctx.fillStyle=fg();ctx.font="bold 7px monospace";ctx.textAlign="left";
  if(state==="playing"){
    var totalLaps=mode===1?3:1;
    var totalRiders=rivals.length+1;
    var mm=Math.floor(time/60),ss=(time%60).toFixed(1);
    if(ss.length<4)ss="0"+ss;
    ctx.fillText(timed?"P"+position+"/"+totalRiders+"  L"+Math.min(lap,totalLaps)+"/"+totalLaps+"  T "+mm+":"+ss:"P"+position+"/"+totalRiders+"  L"+lap,2,8);
  }else{ctx.fillText("MOTO GP",2,8);ctx.textAlign="right";ctx.fillText("2003",94,8);}
  ctx.fillRect(0,10,96,1);
  // horizon / scenery
  ctx.fillStyle=mid();
  var scroll=(totalDist*0.9)%120;
  if(track===3){ // MONTANHA: layered peaks with snow caps
    for(var mt=0;mt<5;mt++){var mx=((mt*30-scroll*0.4)%150+150)%150-27;
      ctx.beginPath();ctx.moveTo(mx,26);ctx.lineTo(mx+14,8+(mt%2)*4);ctx.lineTo(mx+28,26);ctx.closePath();ctx.fill();
      ctx.fillStyle=bg();ctx.beginPath();ctx.moveTo(mx+11,12+(mt%2)*4);ctx.lineTo(mx+14,8+(mt%2)*4);ctx.lineTo(mx+17,12+(mt%2)*4);ctx.closePath();ctx.fill();ctx.fillStyle=mid();}
  }else if(track===2){ // PISTA NORTE: pine forest
    for(var tr=0;tr<8;tr++){var tx=((tr*16-scroll)%128+128)%128-16;
      ctx.fillRect(tx+4,20,2,6);
      ctx.beginPath();ctx.moveTo(tx,20);ctx.lineTo(tx+5,9+(tr%3)*2);ctx.lineTo(tx+10,20);ctx.closePath();ctx.fill();}
  }else{ // city / circuit buildings
    for(var bld=0;bld<6;bld++){var bx=((bld*22-scroll)%132+132)%132-18;ctx.fillRect(bx,15+(bld%3)*2,10,11-(bld%3)*2);}
  }
  ctx.fillStyle=bg();
  for(var bw=0;bw<8;bw++)ctx.fillRect(4+(bw%4)*5,17+((bw/4)|0)*4,2,2);
  for(var bw2=0;bw2<6;bw2++)ctx.fillRect(78+(bw2%3)*5,18+((bw2/3)|0)*4,2,2);
  if(TRACKS[track].circuit){
    // grandstand with crowd
    ctx.fillStyle=mid();ctx.fillRect(0,13,26,13);
    ctx.fillStyle=fg();ctx.fillRect(0,12,28,2);
    for(var cr=0;cr<24;cr++)ctx.fillRect(2+(cr%8)*3,16+((cr/8)|0)*3,1,1);
    ctx.fillStyle=mid();ctx.fillRect(72,13,24,13);
    ctx.fillStyle=fg();ctx.fillRect(70,12,26,2);
    for(var cr2=0;cr2<21;cr2++)ctx.fillRect(74+(cr2%7)*3,16+((cr2/7)|0)*3,1,1);
    // start gantry
    ctx.fillStyle=fg();ctx.fillRect(34,12,2,14);ctx.fillRect(60,12,2,14);ctx.fillRect(32,11,32,4);
    ctx.fillStyle=bg();ctx.font="bold 6px monospace";ctx.textAlign="center";ctx.fillText("MOTO GP",48,14);
    // tire stacks
    for(var ts=0;ts<3;ts++){ctx.fillStyle=fg();ctx.beginPath();ctx.arc(8,52-ts*5,3,0,7);ctx.fill();
      ctx.fillStyle=bg();ctx.beginPath();ctx.arc(8,52-ts*5,1.4,0,7);ctx.fill();}
  }
  // billboard signs by the track
  ctx.fillStyle=fg();ctx.fillRect(30,14,12,7);ctx.fillRect(35,21,2,5);
  ctx.fillStyle=bg();ctx.font="bold 6px monospace";ctx.textAlign="center";ctx.fillText("GP",36,20);
  ctx.fillStyle=fg();ctx.fillRect(58,16,10,6);ctx.fillRect(62,22,2,4);
  ctx.fillStyle=bg();ctx.fillText("M",63,21);
  ctx.fillStyle=fg();ctx.fillRect(0,26,96,1);
  // road in perspective with curve offset
  var horizonX=48+curve*22;
  ctx.fillStyle="rgba(26,36,16,0.05)";
  for(var seg=0;seg<12;seg++){
    var t0=seg/12,t1=(seg+1)/12;
    var y0=27+t0*t0*35,y1=27+t1*t1*35;
    var c0=48+curve*22*(1-t0)*(1-t0),c1=48+curve*22*(1-t1)*(1-t1);
    var w0=7+t0*33,w1=7+t1*33;
    ctx.beginPath();ctx.moveTo(c0-w0,y0);ctx.lineTo(c0+w0,y0);ctx.lineTo(c1+w1,y1);ctx.lineTo(c1-w1,y1);ctx.closePath();ctx.fill();
  }
  // edge lines + center dashes moving
  ctx.strokeStyle=fg();ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(horizonX-7,27);ctx.lineTo(8,62);ctx.moveTo(horizonX+7,27);ctx.lineTo(88,62);ctx.stroke();
  if(TRACKS[track].circuit){
    for(var cb=0;cb<7;cb++){
      var ct=((cb/7)+(totalDist%30)/210)%1,cy=28+ct*ct*33,cw=1+ct*4;
      ctx.fillStyle=cb%2?fg():bg();
      ctx.fillRect(horizonX-7+(8-(horizonX-7))*ct*ct-cw,cy,cw,2+ct*3);
      ctx.fillRect(horizonX+7+(88-(horizonX+7))*ct*ct,cy,cw,2+ct*3);
    }
  }
  ctx.fillStyle=bg();
  for(var i=0;i<6;i++){
    var t=((i/6)+(totalDist%40)/240)%1;
    var y=28+t*t*33,w=1+t*3;
    ctx.fillRect(horizonX+(48-horizonX)*t*t-w/2,y,w,1+t*3);
  }
  // rivals
  if(state==="playing"){
    var sorted=rivals.slice().sort(function(a,b){return b.z-a.z;});
    var shown=0;
    for(var r=0;r<sorted.length;r++){
      if(shown>=3)break;
      var rv=sorted[r];if(rv.z<0.02||rv.z>1.9)continue;shown++;
      // perspective-correct placement on the road segment at rival z,
      // sprite size in fixed steps like classic sprite-scaling racers
      var scale=1.1/(0.35+rv.z*2.2);
      scale=Math.round(scale*4)/4;
      var ry=Math.max(30,58-rv.z*20);
      var segT=Math.max(0,Math.min(1,rv.z/2.2));
      var roadCx=48+curve*22*segT*segT;
      var rx=roadCx+rv.lane*(30-rv.z*11);
      ctx.fillStyle="rgba(26,36,16,0.25)";
      ctx.beginPath();ctx.ellipse(rx+2,ry+11*scale*0.55,9*scale*0.55,2.2*scale*0.55,0,0,7);ctx.fill();
      drawBikeSprite(rx,ry,scale*0.55,curve*0.25,rv.passed?1:3);
    }
  }
  // player bike
  ctx.fillStyle="rgba(26,36,16,0.3)";
  ctx.beginPath();ctx.ellipse(50+bikeX*26,59,11,2.6,0,0,7);ctx.fill();
  drawBikeSprite(48+bikeX*26,47,1.05,lean,TEAMS[team].pat);
  if(night){
    // realistic light falloff: dark ambient, soft headlight pool ahead,
    // moon glow, vignette - gradients instead of a hard cone
    var hx=48+bikeX*26+(horizonX-48)*0.35;
    var pool=ctx.createRadialGradient(hx,40,2,hx,40,34);
    pool.addColorStop(0,"rgba(26,36,16,0.05)");
    pool.addColorStop(0.55,"rgba(26,36,16,0.35)");
    pool.addColorStop(1,"rgba(26,36,16,0.72)");
    ctx.fillStyle=pool;ctx.fillRect(0,0,96,65);
    var beam=ctx.createRadialGradient(hx,38,1,hx,38,18);
    beam.addColorStop(0,"rgba(230,240,200,0.35)");
    beam.addColorStop(1,"rgba(230,240,200,0)");
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.ellipse(hx,38,18,10,0,0,7);ctx.fill();
    var moon=ctx.createRadialGradient(84,16,1,84,16,12);
    moon.addColorStop(0,"rgba(230,240,200,0.5)");
    moon.addColorStop(1,"rgba(230,240,200,0)");
    ctx.fillStyle=moon;ctx.beginPath();ctx.arc(84,16,12,0,7);ctx.fill();
    ctx.fillStyle=bg();ctx.beginPath();ctx.arc(84,16,3,0,7);ctx.fill();
    ctx.fillRect(10,14,1,1);ctx.fillRect(30,12,1,1);ctx.fillRect(58,15,1,1);
  }
  // speed
  if(state==="playing"){
    ctx.fillStyle=bg();ctx.beginPath();ctx.arc(86,53,9,0,7);ctx.fill();
    ctx.strokeStyle=fg();ctx.beginPath();ctx.arc(86,53,9,0,7);ctx.stroke();
    ctx.fillStyle=fg();ctx.font="6px monospace";ctx.textAlign="center";
    ctx.fillText("km/h",86,51);
    ctx.font="bold 8px monospace";
    var mph=String(Math.round(speed*320));
    while(mph.length<3)mph="0"+mph;
    ctx.fillText(mph,86,59);
  }
  ctx.textAlign="center";
  if(state==="menu"){
    var rows=["MODO","EQUIPE","PISTA","HORARIO","TEMPO","INICIAR"];
    var vals=["< "+MODES[mode]+" >","< "+TEAMS[team].name+" >","< "+TRACKS[track].name+" >","< "+(night?"NOITE":"DIA")+" >","< "+(timed?"COM TEMPO":"SEM TEMPO")+" >",">>>"];
    ctx.fillStyle="rgba(199,214,164,0.9)";ctx.fillRect(4,12,88,47);
    ctx.strokeStyle=fg();ctx.strokeRect(4.5,12.5,88,47);
    for(var mi=0;mi<6;mi++){
      var my=19+mi*7;
      if(mi===menuIndex){ctx.fillStyle=fg();ctx.fillRect(7,my-6,82,8);ctx.fillStyle=bg();}
      else ctx.fillStyle=fg();
      ctx.font="bold 7px monospace";ctx.textAlign="left";ctx.fillText(rows[mi],10,my);
      ctx.textAlign="right";ctx.fillText(vals[mi],86,my);
    }
    ctx.fillStyle=fg();ctx.textAlign="center";ctx.font="7px monospace";
    ctx.fillText("2/8 navega 4/6 muda OK",48,63);
  }else if(finished){
    ctx.fillStyle="rgba(199,214,164,0.92)";ctx.fillRect(10,18,76,34);
    ctx.strokeStyle=fg();ctx.strokeRect(10.5,18.5,76,34);
    ctx.fillStyle=fg();ctx.font="bold 9px monospace";ctx.textAlign="center";
    if(mode===1){ctx.fillText("TEMPO",48,30);ctx.fillText(time.toFixed(1)+"s",48,42);}
    else{
      ctx.fillText("CHEGOU P"+position,48,30);
      ctx.font="7px monospace";
      ctx.fillText(mode===2?("corrida "+raceNo+"/3  pts "+points):MODES[mode],48,42);
    }
    ctx.font="7px monospace";
    ctx.fillText(mode===2&&raceNo<3?"OK proxima corrida":"OK menu",48,63);
  }else if(paused){
    ctx.fillStyle="rgba(199,214,164,0.95)";ctx.fillRect(14,16,68,36);
    ctx.strokeStyle=fg();ctx.strokeRect(14.5,16.5,68,36);
    ctx.fillStyle=fg();ctx.font="bold 9px monospace";ctx.textAlign="center";
    ctx.fillText("PAUSA",48,27);
    ctx.font="bold 7px monospace";
    ctx.fillText("OK CONTINUAR",48,38);
    ctx.fillText("0 SAIR",48,47);
  }
}
function handleKey(key){
  if(state==="menu"){
    if(key==="2")menuIndex=(menuIndex+5)%6;
    else if(key==="8")menuIndex=(menuIndex+1)%6;
    else if(key==="4"||key==="6"){
      var d=key==="6"?1:-1;
      if(menuIndex===0)mode=(mode+d+3)%3;
      else if(menuIndex===1)team=(team+d+TEAMS.length)%TEAMS.length;
      else if(menuIndex===2)track=(track+d+TRACKS.length)%TRACKS.length;
      else if(menuIndex===3)night=!night;
      else if(menuIndex===4)timed=!timed;
    }
    else if(key==="ok"||key==="5"){
      if(menuIndex===5){raceNo=1;points=0;startRace();}
      else menuIndex=(menuIndex+1)%6;
    }
    return;
  }
  if(finished){
    if(key==="ok"||key==="5"){
      if(mode===2&&raceNo<3){raceNo++;startRace();}
      else{state="menu";finished=false;}
    }
    else if(key==="0"){state="menu";finished=false;}
    return;
  }
  if(key==="2")throttle=true;
  else if(key==="8")speed=Math.max(0,speed-0.15);
  else if(key==="ok"||key==="5")paused=!paused;
  else if(key==="0"){state="menu";paused=false;}
}
document.addEventListener("keydown",function(e){
  if(e.repeat)return;
  var k=e.key.toLowerCase();
  if(k==="enter")k="ok";
  keys[k]=true;handleKey(k);
});
document.addEventListener("keyup",function(e){keys[e.key.toLowerCase()]=false;});
if(window.bridge&&bridge.lcd){
  bridge.lcd.on("keypress",function(e){
    var k=String(e.key||e).toLowerCase();
    if(k==="clear"){if(bridge.exit)bridge.exit();return;}
    keys[k]=true;handleKey(k);
    setTimeout(function(){keys[k]=false;},180);
  });
  bridge.lcd.on("numpress",function(e){
    var k=String(e.key||e);
    keys[k]=true;handleKey(k);
    setTimeout(function(){keys[k]=false;},180);
  });
}
init();
setInterval(tick,25);
})();
