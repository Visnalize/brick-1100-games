// Top Race - arcade racer for Brick 1100 (96x65 LCD), inspired by the 1992 SNES classic.
(function(){
"use strict";
var canvas=document.getElementById("game");
var ctx=canvas.getContext("2d");
var _fg=null,_bg=null;
function fg(){if(!_fg)_fg=getComputedStyle(document.body).getPropertyValue("--foreground").trim()||"#1a2410";return _fg;}
function bg(){if(!_bg)_bg=getComputedStyle(document.body).getPropertyValue("--background").trim()||"#c7d6a4";return _bg;}
function mid(){return "rgba(26,36,16,0.45)";}
function light(){return "rgba(26,36,16,0.18)";}

var CARS=[
 {name:"CANNIBAL",top:235,grip:0.7,fuel:1.5,acc:1.1},
 {name:"RAZOR",top:220,grip:0.75,fuel:1.0,acc:1.0},
 {name:"SIDEWINDER",top:210,grip:1.2,fuel:0.6,acc:0.9},
 {name:"WEASEL",top:220,grip:1.0,fuel:1.0,acc:1.0}
];
var TRACKS=["BRASIL","EUA","JAPAO","ALEMANHA","FRANCA","ITALIA","INGLATERRA","ESCANDINAVIA"];
var state="menu",menuRow=0,car=0,track=0,countdown=0;
var mode=0,fuelLimit=1; // 0 arcade, 1 sandbox, 2 time trial
var diff=1,lapSel=1,weather=0,unitMph=0,soundOn=1,cpuMode=0;
var DIFFS=["AMADOR","PROFISSIONAL","CAMPEONATO"];
var WEATHERS=["DIA","ENTARDECER","NOITE","CHUVA"];
var champRace=1,champPoints=0;
var records=[],ghost=[],ghostRec=[],bestLap=null,lapStartT=0,lastLap=0;
var obstacles=[];var slip=0,drift=0,tire=100;
try{records=JSON.parse(localStorage.getItem("toprace_records")||"[]");}catch(e){}
var audioCtx=null;
function beep(f,d){if(!soundOn)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
 var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;g.gain.value=0.05;
 o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+(d||0.12));}catch(e){}}
function medal(t){var gold=laps*42,silver=laps*55,bronze=laps*72;
 return t<=gold?"OURO":t<=silver?"PRATA":t<=bronze?"BRONZE":"-";}
var player="MARCELAO",best=null;
try{player=localStorage.getItem("toprace_player")||player;best=JSON.parse(localStorage.getItem("toprace_best")||"null");}catch(e){}
function saveBest(){
 if(mode===1)return;
 records.push({player:player,pos:position(),time:raceT,track:TRACKS[track]});
 records.sort(function(a,b){return a.pos-b.pos||a.time-b.time;});
 records=records.slice(0,5);
 try{localStorage.setItem("toprace_records",JSON.stringify(records));}catch(e){}
 if(mode!==0)return;
 var pos=position(),rec={player:player,pos:pos,time:raceT,track:TRACKS[track],car:CARS[car].name};
 if(!best||pos<best.pos||(pos===best.pos&&raceT<best.time)){best=rec;
  try{localStorage.setItem("toprace_player",player);localStorage.setItem("toprace_best",JSON.stringify(best));}catch(e){}}
}
var speed=0,dist=0,totalDist=0,lap=1,laps=3,carX=0,steer=0,curve=0,curveT=0;
var fuel=100,nitro=3,nitroT=0,raceT=0,paused=false,finished=false,msg="",msgT=0;
var rivals=[],keys={};
var LAP_LEN=2600;

function reset(){
 laps=[1,3,5,999][lapSel];speed=0;dist=0;totalDist=0;lap=1;carX=0;steer=0;curve=0;curveT=0;ghostRec=[];lapStartT=0;lastLap=0;slip=0;drift=0;tire=100;
 obstacles=[];for(var oi=0;oi<4;oi++)obstacles.push({d:900+oi*1700+Math.random()*500,x:Math.random()*1.2-0.6});
 fuel=100;nitro=3;nitroT=0;raceT=0;paused=false;finished=false;msg="";msgT=0;
 rivals=[];
 for(var i=0;i<19;i++){
   rivals.push({d:120+i*170+Math.random()*80,x:(Math.random()*1.4-0.7),
     v:(i===0?0.82:0.55+Math.random()*0.3)*[0.82,1,1.14][diff],skill:i===0?1.2:0.7+Math.random()*0.5});
 }
}
function position(){
 var ahead=0;
 for(var i=0;i<rivals.length;i++)if(rivals[i].d>totalDist)ahead++;
 return ahead+1;
}
function curveAt(d){
 var seg=Math.floor(d/420)%8;
 var seq=[0,0.9,0,-1.1,0.6,0,-0.8,1.2];
 return seq[seg];
}
function update(){
 if(state!=="race"||paused||finished)return;
 var vg=ctx.createRadialGradient(48,34,20,48,34,62);
 vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(26,36,16,0.28)");
 ctx.fillStyle=vg;ctx.fillRect(0,0,96,65);
 if(countdown>0){countdown--;return;}
 raceT+=1/30;
 var c=CARS[car];
 var topKmh=c.top+(nitroT>0?55:0);
 var top=topKmh/280;
 speed=Math.min(top,speed+0.0045*c.acc*(1-speed*0.5)); // automatic acceleration
 if(keys["8"])speed=Math.max(0,speed-0.012);
 if(nitroT>0)nitroT--;
 steer=(keys["4"]?-1:0)+(keys["6"]?1:0);
 if(cpuMode){
   var targetLine=-curveAt(totalDist+320)*0.4;
   for(var ci=0;ci<rivals.length;ci++){var cdz=rivals[ci].d-totalDist;
     if(cdz>0&&cdz<90&&Math.abs(rivals[ci].x-carX)<0.4)targetLine=rivals[ci].x+(carX>=rivals[ci].x?0.6:-0.6);}
   for(var co=0;co<obstacles.length;co++){
     if(Math.abs(obstacles[co].d-(dist%(LAP_LEN*laps)))<90&&Math.abs(obstacles[co].x-carX)<0.4)
       targetLine=obstacles[co].x+(carX>=obstacles[co].x?0.65:-0.65);}
   steer=targetLine>carX+0.05?1:targetLine<carX-0.05?-1:0;
   if(Math.abs(curve)>0.9&&speed>0.72)speed=Math.max(0,speed-0.01);
   if(nitro>0&&nitroT===0&&Math.abs(curve)<0.2&&speed>0.6&&Math.random()<0.01){nitro--;nitroT=110;msg="NITRO CPU!";msgT=40;}
 }
 curve=curveAt(totalDist+300);
 slip=0;
 for(var sli=0;sli<rivals.length;sli++){var sdz=rivals[sli].d-totalDist;
   if(sdz>18&&sdz<90&&Math.abs(rivals[sli].x-carX)<0.22)slip=1;}
 if(slip)speed=Math.min(1.12,speed+0.0018);
 drift=steer*speed;
 tire=Math.max(55,tire-Math.abs(drift)*0.012-(weather===3?0.004:0.002));
 carX+=steer*0.045*c.grip*(tire/100)*(weather===3?0.65:1)*(0.35+speed);
 carX-=curve*speed*0.007/c.grip;
 // pit lane on the right near start/finish
 var inPitZone=(dist%LAP_LEN)<260;
 if(inPitZone&&carX>0.85){
   speed=Math.max(0,speed-0.02);
   if(speed<0.05&&fuel<100){fuel=Math.min(100,fuel+1.6);msg="ABASTECENDO...";msgT=30;}
 }else if(carX>1.15||carX<-1.15){
   speed=Math.max(0,speed-0.008); // off road
 }
 carX=Math.max(-1.5,Math.min(1.5,carX));
 // fuel
 if(fuelLimit&&mode===0)fuel-=speed*0.055*c.fuel*(nitroT>0?2.2:1);else fuel=100;
 if(fuel<=0){fuel=0;finished=true;msg="SEM GASOLINA!";return;}
 var hill=Math.cos(totalDist*0.004);
 speed=Math.max(0,Math.min(1.15,speed+hill*0.0006));
 var step=speed*6.4;
 dist+=step;totalDist+=step;
 if(dist>=LAP_LEN*laps){finished=true;msg="CHEGOU P"+position()+" "+medal(raceT)+"!";saveBest();beep(1046,0.3);
   if(mode===0){var pts=[20,15,12,10,8][position()-1]||0;champPoints+=pts;
     if(position()<=5){champRace++;if(champRace>4){champRace=1;track=(track+1)%8;msg="NOVO PAIS: "+TRACKS[track];}}
     else msg="FORA DO TOP 5";}
   return;}
 var newLap=Math.min(laps,Math.floor(dist/LAP_LEN)+1);
 if(newLap>lap){lastLap=raceT-lapStartT;lapStartT=raceT;
   if(!bestLap||lastLap<bestLap){bestLap=lastLap;ghost=ghostRec.slice();}
   ghostRec=[];msg="VOLTA "+lastLap.toFixed(1)+"s";msgT=60;beep(880,0.15);}
 lap=newLap;
 if(Math.floor(raceT*10)%2===0)ghostRec.push({d:dist%LAP_LEN,x:carX});
 for(var ob=0;ob<obstacles.length;ob++){var odz=obstacles[ob].d-(dist%(LAP_LEN*laps));
   if(Math.abs(odz)<12&&Math.abs(obstacles[ob].x-carX)<0.28&&speed>0.2){speed*=0.5;msg="PEDRA!";msgT=50;beep(160,0.2);}}
 // rivals AI
 for(var i=0;i<rivals.length;i++){
   var r=rivals[i];
   var rc=Math.abs(curveAt(r.d+300));
   var target=r.v*(rc>0.9?0.72:1);
   if(i===0){var gap=r.d-totalDist;target*=gap>500?0.9:gap<-300?1.12:1;}
   r.d+=target*4.2;
   var line=-curveAt(r.d+300)*0.35;
   // advanced AI: avoid player, dodge rocks, overtake slower rival, defend position
   var pdz=r.d-totalDist;
   if(Math.abs(pdz)<70&&Math.abs(r.x-carX)<0.4)line=carX+(r.x>=carX?0.55:-0.55);
   for(var ao=0;ao<obstacles.length;ao++){
     if(Math.abs(obstacles[ao].d-(r.d%(LAP_LEN*laps)))<90&&Math.abs(obstacles[ao].x-r.x)<0.4)
       line=obstacles[ao].x+(r.x>=obstacles[ao].x?0.6:-0.6);}
   if(i===0&&pdz>-160&&pdz<0)line=carX; // leader defends / chases
   r.x+=(line-r.x)*0.03*r.skill;
   r.x=Math.max(-1.1,Math.min(1.1,r.x));
   // collision: frontal / lateral / rear, like the real game
   var dz=r.d-totalDist,dx=r.x-carX;
   if(Math.abs(dz)<16&&Math.abs(dx)<0.34){
     if(dz>4&&Math.abs(dx)<0.2){
       // frontal: player rear-ends rival -> hard slowdown, rival pushed ahead
       speed*=0.45;r.d+=26;carX+=(dx>0?-0.12:0.12);
       msg="SAI DA FRENTE!";msgT=60;beep(140,0.2);
     }else if(dz<-4&&Math.abs(dx)<0.2){
       // rear: rival rear-ends player -> player pushed forward, rival slowed
       speed=Math.min(1.1,speed*1.18+0.05);r.d-=30;r.v*=0.92;
       carX+=(dx>0?-0.1:0.1);
       msg="BATERAM ATRAS!";msgT=60;beep(180,0.2);
     }else{
       // lateral: side swipe -> both pushed apart, small speed loss, sparks
       var push=dx>0?-1:1;
       carX+=push*0.22;r.x-=push*0.18;speed*=0.82;
       msg="LADO A LADO!";msgT=50;beep(320,0.12);
     }
   }
 }
 // no car inside another: hard separation player<->rivals and rival<->rival
 for(var si=0;si<rivals.length;si++){
   var sr=rivals[si],sdz=sr.d-totalDist,sdx=sr.x-carX;
   if(Math.abs(sdz)<18&&Math.abs(sdx)<0.36){
     if(Math.abs(sdx)>=Math.abs(sdz)/50){var sp2=sdx>0?1:-1;sr.x=carX+sp2*0.36;carX-=sp2*0.04;}
     else if(sdz>0){sr.d=totalDist+18;}
     else{sr.d=totalDist-18;}
   }
   for(var sj=si+1;sj<rivals.length;sj++){
     var sr2=rivals[sj];
     if(Math.abs(sr2.d-sr.d)<18&&Math.abs(sr2.x-sr.x)<0.36){
       sr2.d=sr.d+(sr2.d>=sr.d?18:-18);
       sr2.x+=(sr2.x>=sr.x?0.12:-0.12);
     }
   }
 }
 if(msgT>0)msgT--;
}
function drawCar(x,y,s,shade){
 // soft shadow with light falloff
 var sh=ctx.createRadialGradient(x,y,1,x,y,11*s);
 sh.addColorStop(0,"rgba(26,36,16,0.35)");sh.addColorStop(1,"rgba(26,36,16,0)");
 ctx.fillStyle=sh;ctx.beginPath();ctx.ellipse(x,y,11*s,2.6*s,0,0,7);ctx.fill();
 ctx.fillStyle="rgba(26,36,16,0.25)";
 var w=16*s,h=9*s;
 ctx.fillRect(x-w/2-1,y-h-1,w+2,h*0.55+2); // AA edge
 ctx.fillStyle=shade;
 ctx.fillRect(x-w/2,y-h,w,h*0.55);              // body
 ctx.fillRect(x-w*0.55,y-h*1.32,w*1.1,1.8*s);  // rear spoiler
 ctx.fillRect(x-w*0.4,y-h*1.32,1.6*s,h*0.35);  // spoiler struts
 ctx.fillRect(x+w*0.32,y-h*1.32,1.6*s,h*0.35);
 ctx.fillRect(x-w*0.32,y-h*1.25,w*0.64,h*0.5); // cabin
 ctx.fillStyle=bg();
 ctx.fillRect(x-w*0.26,y-h*1.18,w*0.52,h*0.32); // window
 ctx.fillStyle=shade;
 ctx.fillRect(x-w/2-1.5*s,y-h*0.45,3*s,h*0.45); // wheels
 ctx.fillRect(x+w/2-1.5*s,y-h*0.45,3*s,h*0.45);
 ctx.fillStyle=bg();
 ctx.fillRect(x-w*0.42,y-h*0.52,w*0.2,1.6*s);   // tail lights
 ctx.fillRect(x+w*0.22,y-h*0.52,w*0.2,1.6*s);
 ctx.fillRect(x-w*0.2,y-h*0.28,w*0.4,1.4*s);    // plate
 ctx.fillStyle=shade;
 ctx.fillRect(x-w*0.3,y-1.2*s,2.4*s,1.2*s);     // exhausts
 ctx.fillRect(x+w*0.18,y-1.2*s,2.4*s,1.2*s);
}
function draw(){
 // painted sky with sun glow and drifting clouds (LCD tones)
 ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);
 var sun=ctx.createRadialGradient(80,12,1,80,12,15);
 sun.addColorStop(0,"rgba(255,252,220,0.9)");sun.addColorStop(1,"rgba(255,252,220,0)");
 ctx.fillStyle=sun;ctx.beginPath();ctx.arc(80,12,15,0,7);ctx.fill();
 ctx.fillStyle="rgba(255,255,245,0.8)";
 for(var cl=0;cl<3;cl++){
   var cx=((cl*38-totalDist*0.1)%120+120)%120-12,cy=11+cl*3;
   ctx.beginPath();ctx.ellipse(cx,cy,9,2.3,0,0,7);ctx.fill();
   ctx.beginPath();ctx.ellipse(cx+5,cy-1.3,6,1.9,0,0,7);ctx.fill();
 }
 ctx.fillStyle=fg();ctx.font="7px monospace";ctx.textAlign="left";
 if(state==="manual"){
   ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);ctx.fillStyle=fg();
   ctx.textAlign="center";ctx.font="bold 9px monospace";
   ctx.fillText("MANUAL",48,11);ctx.font="7px monospace";ctx.textAlign="left";
   var lines=["4/6  virar o carro","8    frear","5    nitro (3 por corrida)",
     "Velocidade automatica.","Gasolina acaba: pare no","PIT a direita p/ abastecer.",
     "Termine no top 5 de 20.","ARCADE: campeonato+recorde","SANDBOX: sem limites","TEMPO: fantasma+medalha","7 reinicia na hora","OK pausa/continua","0  sair pro menu"];
   for(var li=0;li<lines.length;li++)ctx.fillText(lines[li],6,21+li*5);
   ctx.textAlign="center";ctx.fillText("OK voltar",48,63);ctx.textAlign="left";
   return;
 }
 if(state==="records"){
   ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);ctx.fillStyle=fg();
   ctx.textAlign="center";ctx.font="bold 9px monospace";ctx.fillText("RECORDES",48,11);
   ctx.font="7px monospace";
   if(!records.length)ctx.fillText("Sem recordes ainda",48,30);
   for(var rc=0;rc<records.length;rc++)
     ctx.fillText((rc+1)+". "+records[rc].player+" P"+records[rc].pos+" "+records[rc].time.toFixed(1)+"s "+records[rc].track,48,22+rc*8);
   ctx.fillText("OK voltar",48,63);ctx.textAlign="left";return;
 }
 if(state==="menu"){
   ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);
   // Nokia-style text menu: header bar, numbered list, scrollbar, softkeys
   ctx.fillStyle=fg();ctx.fillRect(0,0,96,10);
   ctx.fillStyle=bg();ctx.textAlign="left";ctx.font="bold 8px monospace";
   ctx.fillText("Top Race",3,8);
   ctx.textAlign="right";ctx.fillText((menuRow+1)+"/14",93,8);ctx.textAlign="left";
   ctx.fillStyle=fg();ctx.font="7px monospace";
   var rows=["MODO: "+["ARCADE","SANDBOX","CONTRA TEMPO"][mode],"CONTROLE: "+(cpuMode?"CPU (ASSISTIR)":"JOGADOR"),"JOGADOR: "+player,"CARRO: "+CARS[car].name,"PAIS: "+TRACKS[track],"DIFICULDADE: "+DIFFS[diff],"VOLTAS: "+[1,3,5,"SEM LIMITE"][lapSel],"CLIMA: "+WEATHERS[weather],"GASOLINA: "+(mode===1||!fuelLimit?"SEM LIMITE":"COM LIMITE"),"VELOCIMETRO: "+(unitMph?"MPH":"KM/H"),"SOM: "+(soundOn?"LIGADO":"DESLIGADO"),"RECORDES","MANUAL","INICIAR"];
   var start=Math.max(0,Math.min(menuRow-3,rows.length-6));
   for(var i=0;i<6;i++){var ri=start+i;
     if(ri===menuRow)ctx.fillRect(0,12+i*7,90,7);
     ctx.fillStyle=ri===menuRow?bg():fg();
     ctx.fillText((ri+1)+". "+rows[ri],3,17+i*7);
     ctx.fillStyle=fg();
   }
   ctx.fillRect(92,12,2,42);
   ctx.fillRect(91,12+Math.round(36*menuRow/13),4,6);
   ctx.fillRect(0,55,96,1);
   ctx.font="bold 7px monospace";
   ctx.fillText("Selecionar",2,63);
   ctx.textAlign="right";ctx.fillText("Voltar",94,63);ctx.textAlign="left";
   
   return;
 }
 // sky + scenery per country
 var scroll=(totalDist*0.8)%120;
 ctx.fillStyle=mid();
 if(track===0){ // BRASIL: dunes/mountains + cactus
   for(var mt=0;mt<4;mt++){var mx=((mt*34-scroll*0.35)%136+136)%136-20;
     ctx.beginPath();ctx.moveTo(mx,26);ctx.lineTo(mx+17,10+(mt%2)*5);ctx.lineTo(mx+34,26);ctx.closePath();ctx.fill();}
   ctx.fillStyle=fg();
   for(var cc=0;cc<3;cc++){var cxx=((cc*42-scroll)%126+126)%126-8;
     ctx.fillRect(cxx,17,2,9);ctx.fillRect(cxx-3,19,3,1.6);ctx.fillRect(cxx-3,16,1.6,4);
     ctx.fillRect(cxx+2,21,3,1.6);ctx.fillRect(cxx+3.4,18,1.6,4);}
   ctx.fillStyle=mid();
 }else if(track===4){ // FRANCA: tower silhouette
   var tx=70-(scroll%40);
   ctx.beginPath();ctx.moveTo(tx,26);ctx.lineTo(tx+4,6);ctx.lineTo(tx+8,26);ctx.closePath();ctx.fill();
   for(var b=0;b<4;b++){var bx=((b*26-scroll)%120+120)%120-14;ctx.fillRect(bx,17,11,9);}
 }else if(track===7){ // ESCANDINAVIA: pines
   for(var t=0;t<8;t++){var trx=((t*16-scroll)%128+128)%128-16;
     ctx.beginPath();ctx.moveTo(trx,26);ctx.lineTo(trx+5,10+(t%3)*2);ctx.lineTo(trx+10,26);ctx.closePath();ctx.fill();}
 }else if(track===2){ // JAPAO: pagoda + torii
   var pgx=64-(scroll%50);
   for(var lv=0;lv<3;lv++){ctx.fillRect(pgx+lv*2,20-lv*6,14-lv*4,2);ctx.fillRect(pgx+3+lv*2,22-lv*6,8-lv*4,4);}
   for(var b3=0;b3<3;b3++){var bx3=((b3*34-scroll)%120+120)%120-16;ctx.fillRect(bx3,18,10,8);}
 }else if(track===5){ // ITALIA: leaning tower + arches
   var twx=66-(scroll%46);
   ctx.save();ctx.translate(twx,26);ctx.rotate(-0.08);ctx.fillRect(-3,-18,6,18);ctx.restore();
   for(var b4=0;b4<4;b4++){var bx4=((b4*28-scroll)%120+120)%120-14;ctx.fillRect(bx4,18,12,8);}
 }else if(track===6){ // INGLATERRA: clock tower
   var ckx=68-(scroll%48);
   ctx.fillRect(ckx,8,6,18);ctx.beginPath();ctx.moveTo(ckx-1,8);ctx.lineTo(ckx+3,3);ctx.lineTo(ckx+7,8);ctx.closePath();ctx.fill();
   ctx.fillStyle=bg();ctx.beginPath();ctx.arc(ckx+3,13,2,0,7);ctx.fill();ctx.fillStyle=mid();
   for(var b5=0;b5<4;b5++){var bx5=((b5*28-scroll)%120+120)%120-14;ctx.fillRect(bx5,18,12,8);}
 }else{ // EUA / ALEMANHA: skyline
   for(var b2=0;b2<6;b2++){var bx2=((b2*22-scroll)%132+132)%132-18;ctx.fillRect(bx2,14+(b2%3)*2,10,12-(b2%3)*2);}
 }
 // road: clear trapezoid segments, grass bands, curbs, dashes
 var horizon=26+Math.sin(totalDist*0.004)*3;
 for(var s2=0;s2<112;s2++){
   var z0=s2/112,z1=(s2+1)/112;
   var y0=horizon+Math.pow(z0,1.7)*(65-horizon);
   var y1=horizon+Math.pow(z1,1.7)*(65-horizon);
   var d0=totalDist+(1-z0)*900;
   var bend0=curveAt(d0)*Math.pow(1-z0,2)*13;
   var cx0=48+bend0-carX*Math.pow(z0,1.4)*34;
   var rw0=5+Math.pow(z0,1.6)*62;
   var band=Math.floor(d0/6.5)%2;
   ctx.fillStyle=band?"rgba(26,36,16,0.16)":"rgba(26,36,16,0.05)";
   ctx.fillRect(0,y0,96,y1-y0+1);
   ctx.fillStyle="rgba(26,36,16,0.55)";
   ctx.beginPath();
   ctx.moveTo(cx0-rw0/2,y0);ctx.lineTo(cx0+rw0/2,y0);
   ctx.lineTo(cx0+rw0/2+2,y1);ctx.lineTo(cx0-rw0/2-2,y1);
   ctx.closePath();ctx.fill();
   ctx.fillStyle=band?fg():bg();
   ctx.fillRect(cx0-rw0/2-3,y0,3,y1-y0+1);
   ctx.fillRect(cx0+rw0/2,y0,3,y1-y0+1);
   // anti-aliased curb edges
   ctx.fillStyle="rgba(26,36,16,0.3)";
   ctx.fillRect(cx0-rw0/2-4,y0,1,y1-y0+1);
   ctx.fillRect(cx0+rw0/2+3,y0,1,y1-y0+1);
   ctx.fillRect(cx0-rw0/2-1,y0,1,y1-y0+1);
   ctx.fillRect(cx0+rw0/2,y0,1,y1-y0+1);
   if(band){ctx.fillStyle=bg();ctx.fillRect(cx0-0.8,y0,1.6,y1-y0);}
 }
 // pit lane hint
 if((dist%LAP_LEN)<400){
   ctx.fillStyle=fg();ctx.textAlign="right";
   ctx.fillText("PIT >",94,34);ctx.textAlign="left";
 }
 // rivals (max 3 visible, from horizon)
 var vis=mode===2?[]:rivals.filter(function(r){var dz=r.d-totalDist;return dz>10&&dz<700;})
   .sort(function(a,b){return b.d-a.d;}).slice(0,3);
 for(var v=0;v<vis.length;v++){
   var r=vis[v],dz=r.d-totalDist;
   var sc=Math.max(0.1,1.0-dz/560);
   var ry=64-dz*0.052;
   var bend2=curveAt(r.d)*26*Math.pow(Math.max(0,1-dz/900),2);
   var rx=48+bend2+(r.x-carX)*(34-dz*0.03);
   if(ry>27&&ry<66)drawCar(rx,ry,sc,mid());
 }
 for(var ov=0;ov<obstacles.length;ov++){var odz2=obstacles[ov].d-(dist%(LAP_LEN*laps));
   if(odz2>10&&odz2<700){var ory=64-odz2*0.052,osc=Math.max(0.15,1-odz2/700);
     var orx=48+(obstacles[ov].x-carX)*(34-odz2*0.03);
     if(ory>27){var rw=7*osc+2,rh=5*osc+1.5;
       ctx.fillStyle=fg();ctx.beginPath();
       ctx.moveTo(orx-rw,ory);ctx.lineTo(orx-rw*0.55,ory-rh);ctx.lineTo(orx-rw*0.1,ory-rh*1.25);
       ctx.lineTo(orx+rw*0.45,ory-rh*0.9);ctx.lineTo(orx+rw,ory-rh*0.35);ctx.lineTo(orx+rw*0.7,ory);
       ctx.closePath();ctx.fill();
       ctx.fillStyle=bg();ctx.fillRect(orx-rw*0.3,ory-rh*0.95,rw*0.35,1);
       ctx.fillStyle=fg();}}}
 // ghost of best lap
 if(ghost.length){var gd=(dist%LAP_LEN);
   for(var gi=0;gi<ghost.length;gi++){var gdz=ghost[gi].d-gd;
     if(gdz>10&&gdz<500){var gry=64-gdz*0.052,gsc=Math.max(0.12,0.9-gdz/650);
       var grx=48+(ghost[gi].x-carX)*(34-gdz*0.03);
       if(gry>27)drawCar(grx,gry,gsc,"rgba(26,36,16,0.25)");break;}}}
 // player car
 var bob=Math.sin(totalDist*0.6)*speed*0.8;
 drawCar(48,64+bob,1.0,fg());
 if(nitroT>0){ // nitro flames
   ctx.fillStyle=fg();
   ctx.beginPath();ctx.moveTo(40,64);ctx.lineTo(43,64);ctx.lineTo(41.5,64+4+Math.random()*4);ctx.closePath();ctx.fill();
   ctx.beginPath();ctx.moveTo(53,64);ctx.lineTo(56,64);ctx.lineTo(54.5,64+4+Math.random()*4);ctx.closePath();ctx.fill();
 }
 if(weather===1){ctx.fillStyle="rgba(26,36,16,0.18)";ctx.fillRect(0,0,96,65);}
 if(weather===2){
   ctx.fillStyle="rgba(10,16,8,0.5)";ctx.fillRect(0,0,96,65);
   // ray-traced headlight pool: soft falloff cone from the car
   var hl=ctx.createRadialGradient(48,54,2,48,38,34);
   hl.addColorStop(0,"rgba(255,250,205,0.28)");
   hl.addColorStop(0.55,"rgba(255,250,205,0.12)");
   hl.addColorStop(1,"rgba(255,250,205,0)");
   ctx.fillStyle=hl;
   ctx.beginPath();ctx.moveTo(42,52);ctx.lineTo(54,52);ctx.lineTo(64,28);ctx.lineTo(32,28);ctx.closePath();ctx.fill();
   // moon glow + taillight glow
   var mg=ctx.createRadialGradient(82,9,1,82,9,13);
   mg.addColorStop(0,"rgba(255,252,225,0.9)");mg.addColorStop(1,"rgba(255,252,225,0)");
   ctx.fillStyle=mg;ctx.beginPath();ctx.arc(82,9,13,0,7);ctx.fill();
   ctx.fillStyle="rgba(255,240,190,0.85)";
   ctx.fillRect(39,58,3,2);ctx.fillRect(54,58,3,2);
 }
 if(weather===3){ctx.strokeStyle="rgba(26,36,16,0.5)";ctx.beginPath();
   for(var rn=0;rn<26;rn++){var rx2=(rn*37+raceT*160)%96,ry2=(rn*23+raceT*260)%65;
     ctx.moveTo(rx2,ry2);ctx.lineTo(rx2-1,ry2+4);}ctx.stroke();}
 // HUD
 ctx.fillStyle=fg();ctx.font="7px monospace";
 ctx.fillText(mode===2?"TEMPO V"+lap+"/"+(laps>90?"∞":laps):"P"+position()+"/20 V"+lap+"/"+(laps>90?"∞":laps),2,8);
 ctx.fillText(cpuMode?"CPU JOGANDO":mode===0?("CAMP "+champRace+"/4 "+champPoints+"pts"):"RIVAL ZE",2,15);
 var mm=Math.floor(raceT/60),ss=Math.floor(raceT%60);
 ctx.textAlign="right";
 ctx.fillText(mm+":"+(ss<10?"0":"")+ss,94,8);
 ctx.font="bold 10px monospace";
 ctx.fillText(Math.round(speed*280*(unitMph?0.621:1))+(unitMph?"mph":"kmh"),94,15);
 ctx.font="7px monospace";
 ctx.textAlign="left";
 // fuel gauge
 ctx.strokeStyle=fg();ctx.strokeRect(91,20,4,34);
 ctx.fillRect(92,21+32*(1-fuel/100),2,32*fuel/100);
 ctx.fillText("F",91,18);
 // nitro charges
 ctx.fillText("N x"+nitro+(slip?" VACUO!":""),2,62);
 if(fuel<25&&Math.floor(raceT*2)%2===0){
   ctx.textAlign="center";ctx.fillText("! GASOLINA !",48,30);ctx.textAlign="left";
 }
 if(msgT>0&&msg){
   ctx.textAlign="center";
   ctx.fillStyle=bg();ctx.fillRect(18,36,60,10);
   ctx.strokeStyle=fg();ctx.strokeRect(18,36,60,10);
   ctx.fillStyle=fg();ctx.fillText(msg,48,43);
   ctx.textAlign="left";
 }
 var vg=ctx.createRadialGradient(48,34,20,48,34,62);
 vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(26,36,16,0.28)");
 ctx.fillStyle=vg;ctx.fillRect(0,0,96,65);
 if(countdown>0){
   ctx.fillStyle=fg();ctx.textAlign="center";ctx.font="bold 16px monospace";
   ctx.fillText(countdown>60?"3":countdown>30?"2":countdown>5?"1":"VAI!",48,38);
   ctx.font="7px monospace";ctx.textAlign="left";
 }
 if(paused){
   ctx.fillStyle="rgba(199,214,164,0.85)";ctx.fillRect(0,0,96,65);
   ctx.fillStyle=fg();ctx.textAlign="center";ctx.font="bold 9px monospace";
   ctx.fillText("PAUSA",48,28);
   ctx.font="7px monospace";
   ctx.fillText("OK continuar",48,40);
   ctx.fillText("0 voltar ao menu / sair",48,49);
   ctx.textAlign="left";
 }
 if(finished){
   ctx.fillStyle="rgba(199,214,164,0.88)";ctx.fillRect(0,0,96,65);
   ctx.fillStyle=fg();ctx.textAlign="center";ctx.font="bold 9px monospace";
   ctx.fillText(msg||"FIM",48,30);
   ctx.font="7px monospace";
   ctx.fillText(position()<=5?"Classificado!":"Fora do top 5",48,42);
   ctx.fillText("OK menu",48,53);
   ctx.textAlign="left";
 }
}
function tick(){update();draw();}
document.addEventListener("keydown",function(e){
 var k=e.key;
 keys[k]=true;
 if(state==="manual"||state==="records"){if(k==="Enter"||k==="0")state="menu";return;}
 if(state==="menu"){
   if(k==="2")menuRow=(menuRow+13)%14;
   if(k==="8")menuRow=(menuRow+1)%14;
   if(k==="4"||k==="6"){
     var d=k==="6"?1:-1;
     if(menuRow===0)mode=(mode+d+3)%3;
     if(menuRow===1)cpuMode=cpuMode?0:1;
     if(menuRow===2){var names=["MARCELAO","BRUCE","ZE","ONCA","PILOTO"];var ni=names.indexOf(player);player=names[(ni+d+names.length)%names.length];
       try{localStorage.setItem("toprace_player",player);}catch(e){}}
     if(menuRow===3)car=(car+d+4)%4;
     if(menuRow===4)track=(track+d+8)%8;
     if(menuRow===5)diff=(diff+d+3)%3;
     if(menuRow===6)lapSel=(lapSel+d+4)%4;
     if(menuRow===7)weather=(weather+d+4)%4;
     if(menuRow===8)fuelLimit=fuelLimit?0:1;
     if(menuRow===9)unitMph=unitMph?0:1;
     if(menuRow===10)soundOn=soundOn?0:1;
   }
   if(k==="Enter"){if(menuRow===11)state="records";else if(menuRow===12)state="manual";else if(menuRow<13)menuRow++;else{reset();state="race";countdown=90;beep(660,0.15);}}
   return;
 }
 if(finished){if(k==="Enter"||k==="0")state="menu";return;}
 if(k==="Enter")paused=!paused;
 if(k==="0"&&paused){paused=false;state="menu";}
 if(k==="7"&&!paused){reset();countdown=30;msg="REINICIOU";msgT=40;}
 if(k==="5"&&!paused&&(nitro>0||mode!==0)&&nitroT===0){if(mode===0)nitro--;nitroT=110;msg="NITRO!";msgT=40;beep(1200,0.2);}
});
document.addEventListener("keyup",function(e){keys[e.key]=false;});
setInterval(tick,33);
})();
