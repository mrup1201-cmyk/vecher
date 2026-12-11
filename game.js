(()=>{
"use strict";
/* ===== Пепел короны · v2 ===== */
const $=id=>document.getElementById(id);
const canvas=$("game"),ctx=canvas.getContext("2d",{alpha:false});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rand=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>Math.floor(rand(a,b+1));
const norm=(x,y)=>{const l=Math.hypot(x,y);return l?{x:x/l,y:y/l}:{x:1,y:0}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function seeded(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const AX=620,AY=400,SPAWN={x:-540,y:0},GATE={x:560,y:0};
const RN=["Обычный","Редкий","Реликтовый"],RC=["#d8c28c","#86b9ec","#d99ce0"];
const SKILL_CD=[5,8,12],SKILL_NAME=["Рывок-удар","Волна звона","Исцеление"],SKILL_KEY=["Q","R","T"];
const BOSS_NAMES=["Пепельный князь","Матка корней","Утопленный владыка","Безликий палач","Король Бездны"];

const ZONES=[
{name:"Пепельный причал",bg:"#101823",ground:"#222c2f",tint:"#9d6f91",
 waves:[["husk","husk","husk","husk"],["husk","husk","husk","wisp"]],
 chests:[[150,-290]],npc:{id:"mara",name:"Мара",x:-430,y:-100}},
{name:"Лес шепчущих корней",bg:"#0e1b20",ground:"#1a302b",tint:"#5db69a",
 waves:[["husk","husk","husk","husk","wisp","wisp"],["husk","husk","husk","wisp","wisp","brute"]],
 chests:[[120,270],[-60,-310]],camp:[-440,120]},
{name:"Затопленные катакомбы",bg:"#0f1a2a",ground:"#1a2934",tint:"#63b9d1",
 waves:[["husk","husk","wisp","wisp","husk"]],
 seals:[[-60,-290],[140,300],[380,-210]],ambush:["husk","husk","wisp","brute"],
 chests:[[-250,280],[300,250]],camp:[-440,120]},
{name:"Квартал без окон",bg:"#1f1826",ground:"#332630",tint:"#c27a7a",
 waves:[["husk","husk","husk","husk","wisp","wisp"],["brute","brute","husk","husk","husk","wisp"],["elite","wisp","wisp"]],
 chests:[[0,-310],[250,300]],camp:[-440,120],trader:{id:"hob",name:"Хоб",x:-440,y:-120}},
{name:"Святилище под городом",bg:"#16142a",ground:"#29233a",tint:"#9b8cff",
 waves:[["boss"]],camp:[-440,120],boss:true}
];
const TYPES={
 husk:{hp:42,dmg:13,spd:68,r:13,xp:18,name:"Бес-бродяга"},
 brute:{hp:132,dmg:27,spd:44,r:19,xp:38,poise:true,name:"Демон-костолом"},
 wisp:{hp:32,dmg:11,spd:86,r:12,xp:22,name:"Огненный черт"},
 imp:{hp:30,dmg:10,spd:112,r:10,xp:18,name:"Шустрый бес"},
 hound:{hp:74,dmg:18,spd:102,r:15,xp:28,name:"Адская гончая"},
 cultist:{hp:58,dmg:15,spd:58,r:13,xp:30,name:"Демон-заклинатель"},
 elite:{hp:760,dmg:32,spd:54,r:26,xp:170,poise:true,name:"Адский надзиратель"},
 boss:{hp:1850,dmg:30,spd:60,r:34,xp:600,poise:true,name:"Владыка Бездны"}
};

/* ===== состояние ===== */
let W=0,H=0,DPR=1,SC=1,state="title",last=0,clock=0,endT=0;
const camera={x:0,y:0,shake:0},keys={},held={attack:false},touch={x:0,y:0};
const pad={mx:0,my:0,attack:false,aim:{x:1,y:0},aimT:-99};
const mouse={on:false,cx:0,cy:0,t:-99},heroScr={x:0,y:0};
let aim={x:1,y:0},moveDir={x:1,y:0},aimSource="move";
let enemies=[],projectiles=[],particles=[],drops=[],floaters=[],objects=[],obstacles=[],decor=[];
let zone=0,floor=1,FLOOR=null,runSeed=1,wave=0,waveTimer=null,kills=0,flags={},done={},inventory=[],playTime=0,cycle=0,menuBack=null,rewardChoices=[];
const hero={};
const S={shake:true,atmo:true,amb:true,music:.35,sfx:.65,touch:null};
const SAVE_KEY="pepelKorony_save_v2",SET_KEY="pepelKorony_settings_v1";

function resetHero(){Object.assign(hero,{x:SPAWN.x,y:SPAWN.y,vx:0,vy:0,r:13,hp:100,maxHp:100,xp:0,next:100,lvl:1,gold:0,pots:3,atkB:0,defB:0,
 weapon:{name:"Ржавый клинок",power:8,rarity:0,kind:"weapon"},armor:{name:"Плащ дозорного",power:2,rarity:0,kind:"armor"},skillHaste:1,
 attackT:0,attackA:0,dodgeCd:0,invuln:0,hit:0,dashT:0,dashV:{x:0,y:0},dashDmg:0,cd:[0,0,0]})}
resetHero();
const atkPower=()=>hero.weapon.power+hero.atkB+hero.lvl*2;
const defPower=()=>hero.armor.power+hero.defB;

/* ===== настройки ===== */
try{Object.assign(S,JSON.parse(localStorage.getItem(SET_KEY))||{})}catch(e){}
const saveSettings=()=>{try{localStorage.setItem(SET_KEY,JSON.stringify(S))}catch(e){}};
function applyTouch(){const on=S.touch===null?("ontouchstart" in window||(navigator.maxTouchPoints||0)>0):!!S.touch;document.body.classList.toggle("touch",on)}
applyTouch();

/* ===== экран и звук ===== */
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;SC=clamp(Math.min(H/540,W/760),.75,1.25);canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR)}
addEventListener("resize",resize);resize();
let audio=null;
function audioStart(){if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(A)try{audio=new A()}catch(e){}}if(audio&&audio.state==="suspended")audio.resume()}
function tone(f,d,type="sine",vol=.08){if(!audio||S.sfx<=0)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol*S.sfx,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+d)}
let ambT=0;function ambienceTick(dt){if(!S.amb||!audio||S.music<=0)return;ambT+=dt;if(ambT>4.5){ambT=0;const f=[55,65,73,49][rint(0,3)];const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05*S.music,t+1.2);g.gain.linearRampToValueAtTime(.0001,t+3.6);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+3.7)}}
let toastTimer=0;function toast(t){const el=$("toast");el.textContent=t;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}

/* ===== сохранение ===== */
const num=(v,d)=>Number.isFinite(+v)?+v:d;
function cleanItem(i){if(!i||typeof i.name!=="string")return null;const kind=i.kind==="armor"?"armor":"weapon";return{name:i.name.slice(0,40),power:clamp(num(i.power,1),1,99),rarity:clamp(num(i.rarity,0)|0,0,2),kind}}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({v:3,zone,floor,runSeed,cycle,kills,flags,done,inventory,playTime,
 hero:{hp:hero.hp,maxHp:hero.maxHp,xp:hero.xp,next:hero.next,lvl:hero.lvl,gold:hero.gold,pots:hero.pots,weapon:hero.weapon,armor:hero.armor,atkB:hero.atkB,defB:hero.defB,skillHaste:hero.skillHaste}}))}catch(e){}}
const hasSave=()=>{try{return !!JSON.parse(localStorage.getItem(SAVE_KEY))?.hero}catch(e){return false}};
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(!s||!s.hero)return false;resetHero();const h=s.hero;
 hero.maxHp=clamp(num(h.maxHp,100),50,9999);hero.hp=clamp(num(h.hp,hero.maxHp),1,hero.maxHp);hero.lvl=clamp(num(h.lvl,1)|0,1,99);hero.next=Math.max(50,num(h.next,100));hero.xp=clamp(num(h.xp,0),0,hero.next);
 hero.gold=Math.max(0,num(h.gold,0)|0);hero.pots=clamp(num(h.pots,3)|0,0,6);hero.atkB=clamp(num(h.atkB,0),0,10);hero.defB=clamp(num(h.defB,0),0,5);
 hero.weapon=cleanItem(h.weapon)||hero.weapon;hero.armor=cleanItem(h.armor)||hero.armor;
 hero.skillHaste=clamp(num(h.skillHaste,1),.55,1);
 zone=clamp(num(s.zone,0)|0,0,4);floor=clamp(num(s.floor,1)|0,1,5);runSeed=num(s.runSeed,1);cycle=clamp(num(s.cycle,0)|0,0,20);kills=num(s.kills,0)|0;flags=s.flags&&typeof s.flags==="object"?s.flags:{};done=s.done&&typeof s.done==="object"?s.done:{};
 inventory=(Array.isArray(s.inventory)?s.inventory:[]).map(cleanItem).filter(Boolean).slice(0,30);playTime=num(s.playTime,0);
 enterGame();startZone(zone,floor);toast("Путь продолжен · этап "+(zone+1)+"."+floor);return true}catch(e){return false}}
function enterGame(){state="play";$("overlay").classList.add("hidden");$("modal").classList.add("hidden");$("hud").classList.remove("hidden");audioStart()}
function newGame(){resetHero();zone=0;floor=1;runSeed=rint(1,2147483000);cycle=0;kills=0;flags={};done={};inventory=[];playTime=0;enterGame();startZone(0,1)}
function toTitle(){$("modal").classList.add("hidden");state="title";$("hud").classList.add("hidden");$("overlay").classList.remove("hidden");$("continueGame").classList.toggle("hidden",!hasSave())}

/* ===== 25 roguelike-этапов: 5 глав × 5 этажей ===== */
function makeFloor(chapter,stage){
 const biome=ZONES[chapter],rng=seeded(runSeed+chapter*7919+stage*104729+cycle*997);
 const pick=a=>a[Math.floor(rng()*a.length)];
 const pools=[
  ["husk","imp","wisp","brute","hound"],
  ["husk","hound","cultist","brute","wisp"],
  ["wisp","cultist","hound","brute","imp"],
  ["hound","cultist","brute","elite","wisp"],
  ["imp","hound","cultist","brute","elite","wisp"]
 ];
 const pool=pools[chapter],waves=[];
 if(stage===5){
  waves.push(["boss"]);
 }else{
  const count=stage>=3?3:2;
  for(let w=0;w<count;w++){
   const n=4+chapter+stage*2+w*2;
   const waveTypes=[];
   for(let j=0;j<n;j++){
    let t=pick(pool);
    if(j===n-1&&stage>=3&&rng()>.45)t="elite";
    waveTypes.push(t);
   }
   waves.push(waveTypes);
  }
 }
 return {...biome,waves,boss:stage===5,
  seals:chapter===2&&stage===3?[[-60,-290],[140,300],[380,-210]]:[],
  ambush:["imp","hound","cultist","brute"]};
}
function startZone(n,f=1){zone=n;floor=f;FLOOR=makeFloor(zone,floor);wave=0;waveTimer=null;endT=0;enemies=[];projectiles=[];particles=[];drops=[];floaters=[];
 Object.assign(hero,{x:SPAWN.x,y:SPAWN.y,vx:0,vy:0,invuln:1.5,dashT:0,dashDmg:0});camera.x=hero.x;camera.y=hero.y;
 buildObjects();buildObstacles();spawnWave(0);
 $("zoneName").textContent=`ЭТАП ${zone+1}.${floor} · ${ZONES[n].name.toUpperCase()}`;$("bossbar").classList.add("hidden");
 toast(`Этап ${zone+1}.${floor} · ${ZONES[n].name}`);save()}
function advanceFloor(){if(floor<5)startZone(zone,floor+1);else if(zone<4)startZone(zone+1,1);else ending()}
function buildObjects(){objects=[];const Z=ZONES[zone];
 if(Z.npc&&floor===1)objects.push({type:"npc",id:Z.npc.id,name:Z.npc.name,x:Z.npc.x,y:Z.npc.y});
 if(Z.trader&&floor>=3)objects.push({type:"trader",id:Z.trader.id,name:Z.trader.name,x:Z.trader.x,y:Z.trader.y});
 (Z.chests||[]).forEach((p,i)=>objects.push({type:"chest",id:`c${zone}_${floor}_${i}`,x:p[0],y:p[1]}));
 (FLOOR.seals||[]).forEach((p,i)=>objects.push({type:"seal",id:`s${zone}_${floor}_${i}`,x:p[0],y:p[1]}));
 if(Z.camp)objects.push({type:"camp",id:`k${zone}_${floor}`,x:Z.camp[0],y:Z.camp[1]});
 if(!FLOOR.boss)objects.push({type:"gate",x:GATE.x,y:GATE.y})}
function buildObstacles(){const Z=ZONES[zone],rnd=seeded(runSeed+zone*977+floor*389);obstacles=[];decor=[];let tries=0;
 while(obstacles.length<(FLOOR.boss?4:7)&&tries++<300){const r=24+rnd()*16,x=(rnd()*2-1)*(AX-90),y=(rnd()*2-1)*(AY-70),p={x,y};
  if(dist(p,SPAWN)<190||dist(p,GATE)<150||objects.some(o=>dist(o,p)<r+80)||obstacles.some(o=>dist(o,p)<r+o.r+70))continue;
  if(FLOOR.boss&&Math.hypot(x-300,y)<190)continue;obstacles.push({x,y,r})}
 for(let i=0;i<16;i++)decor.push({x:(rnd()*2-1)*AX,y:(rnd()*2-1)*AY,r:2+rnd()*6,s:rnd()*9})}
const sealCount=()=>Object.keys(done).filter(k=>k.startsWith(`s${zone}_${floor}_`)).length;
const alive=()=>enemies.filter(e=>!e.dead).length;
function freeSpot(cx,cy,rmin,rmax){for(let i=0;i<60;i++){let x,y;if(cx===undefined){x=rand(-300,AX-60);y=rand(-AY+60,AY-60)}else{const a=rand(0,6.283),d=rand(rmin,rmax);x=cx+Math.cos(a)*d;y=cy+Math.sin(a)*d}
 x=clamp(x,-AX+30,AX-30);y=clamp(y,-AY+30,AY-30);if(Math.hypot(x-hero.x,y-hero.y)<(cx===undefined?280:110))continue;if(obstacles.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+26))continue;return{x,y}}
 return{x:clamp(rand(0,AX-60),-AX,AX),y:rand(-200,200)}}
function spawnWave(i){FLOOR.waves[i].forEach(t=>{const p=t==="boss"?{x:320,y:0}:freeSpot();spawnEnemy(t,p.x,p.y)});if(FLOOR.waves.length>1)toast(`Волна ${i+1} из ${FLOOR.waves.length}`)}
function spawnEnemy(type,x,y){const T=TYPES[type],hm=(1+zone*.32+((floor-1)*.14))*(1+cycle*.7),dm=(1+zone*.2+((floor-1)*.10))*(1+cycle*.35);
 const e={type,x,y,hp:Math.round(T.hp*hm),dmg:Math.round(T.dmg*dm),spd:T.spd,r:T.r,xp:Math.round(T.xp*(1+zone*.15)),name:type==="boss"?BOSS_NAMES[zone]:T.name,poise:!!T.poise,
  cd:rand(.7,1.6),wind:0,windMax:1,atk:"",stun:0,kx:0,ky:0,charge:0,dead:false,phase:0,t:rand(0,6),slamR:0,flash:0,n:0};e.max=e.hp;enemies.push(e);burst(x,y,"#8c7bb0",8);return e}

/* ===== бой ===== */
function burst(x,y,color,n=12){if(particles.length>350)return;for(let i=0;i<n;i++){const a=rand(0,6.283),v=rand(25,190);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.2,.7),max:.7,color,r:rand(1,4)})}}
function floater(x,y,text,color){floaters.push({x,y,text,color,t:.9})}
function damageEnemy(e,base,kb=1){if(e.dead)return;let d=Math.round(base*rand(.9,1.12));const crit=Math.random()<.1;if(crit)d=Math.round(d*1.6);
 e.hp-=d;e.flash=.1;if(!e.poise){e.stun=Math.max(e.stun,.14);e.wind=0;e.atk=""}
 const v=norm(e.x-hero.x,e.y-hero.y),k=(e.type==="boss"?50:e.type==="elite"?120:e.poise?170:270)*kb;e.kx+=v.x*k;e.ky+=v.y*k;
 floater(e.x,e.y-e.r-6,String(d),crit?"#ffd36b":"#f0e6d2");burst(e.x,e.y,"#e8b76e",crit?10:5);tone(crit?140:95,.08,"triangle",.09);
 camera.shake=S.shake?Math.min(6,camera.shake+(crit?3:1.2)):0;if(e.hp<=0)kill(e)}
function kill(e){e.dead=true;kills++;hero.xp+=e.xp;hero.gold+=rint(3,8)+zone*2;burst(e.x,e.y,"#b68bd0",16);tone(70,.2,"sawtooth",.08);
 if(e.type==="boss"){endT=1.8;enemies.forEach(o=>{if(!o.dead&&o!==e){o.dead=true;burst(o.x,o.y,"#b68bd0",10)}});projectiles=[];return}
 if(e.type==="elite"||Math.random()<.28)drops.push({x:e.x,y:e.y,item:makeLoot(zone,e.type==="elite")});else if(Math.random()<.14)drops.push({x:e.x,y:e.y,pot:true});
 checkLevel()}
function checkLevel(){let up=false;while(hero.xp>=hero.next){hero.xp-=hero.next;hero.lvl++;hero.next=Math.floor(hero.next*1.3);hero.maxHp+=12;hero.hp=hero.maxHp;up=true}
 if(up){toast("Уровень повышен! Уровень "+hero.lvl);tone(520,.4,"sine",.12);burst(hero.x,hero.y,"#f0d58a",24);save()}}
function makeLoot(z,bonus){const kind=Math.random()<.5?"weapon":"armor",r=Math.random()+(bonus?.2:0),rar=r>.93?2:r>.68?1:0;
 const base=(kind==="weapon"?[10,14,18,23,28][z]+(floor-1)*3:[3,5,8,11,14][z]+(floor-1)),power=base+rar*(kind==="weapon"?3:2)+rint(0,2);
 const names={weapon:["Обломок адского железа","Клинок угольного ветра","Клык затмения"],armor:["Кожа беса","Облачение пепельного дозора","Мантия безымянных"]};
 return{name:names[kind][rar],power,rarity:rar,kind}}
const itemValue=it=>Math.round(it.power*(6+it.rarity*4));
function hurtHero(raw){if(hero.invuln>0||state!=="play")return false;const d=Math.max(1,Math.round(raw-defPower()*.7));hero.hp-=d;hero.invuln=.5;hero.hit=.1;
 camera.shake=S.shake?8:0;burst(hero.x,hero.y,"#d35c5c",10);floater(hero.x,hero.y-24,"-"+d,"#ff8a8a");tone(65,.16,"sawtooth",.1);return true}
function aoe(src,rad,dmg,stun){for(const e of enemies){if(e.dead||dist(src,e)>rad+e.r)continue;damageEnemy(e,dmg,1.3);if(stun&&!e.poise){e.stun=stun;e.wind=0;e.atk=""}else if(stun&&e.type==="brute"){e.stun=.6;e.wind=0;e.atk=""}}}
function nearestEnemy(r){let b=null,bd=r;for(const e of enemies){if(e.dead)continue;const d=dist(hero,e);if(d<bd){bd=d;b=e}}return b}
function attack(){if(state!=="play"||hero.attackT>0)return;hero.attackT=.3;
 if(aimSource!=="mouse"&&aimSource!=="pad"){const t=nearestEnemy(135);if(t)aim=norm(t.x-hero.x,t.y-hero.y)}
 hero.attackA=Math.atan2(aim.y,aim.x);let hit=0;
 for(const e of enemies){if(e.dead)continue;const dx=e.x-hero.x,dy=e.y-hero.y,d=Math.hypot(dx,dy);if(d>76+e.r)continue;let da=Math.abs(Math.atan2(dy,dx)-hero.attackA);if(da>Math.PI)da=6.283-da;if(da<1.15||d<e.r+22){damageEnemy(e,atkPower());hit++}}
 if(!hit){burst(hero.x+aim.x*30,hero.y+aim.y*30,"#d4c6a2",3);tone(150,.05,"triangle",.04)}}
function skill(i){if(state!=="play"||hero.cd[i]>0)return;audioStart();hero.cd[i]=SKILL_CD[i]*(hero.skillHaste||1);
 if(i===0){hero.dashT=.18;hero.dashV={x:aim.x*620,y:aim.y*620};hero.invuln=Math.max(hero.invuln,.3);hero.dashDmg=22+hero.lvl*3;burst(hero.x,hero.y,"#b8e3d3",18);tone(260,.2,"sawtooth",.1)}
 else if(i===1){aoe(hero,165,17+hero.lvl*2,.65);burst(hero.x,hero.y,"#7dc6d0",34);tone(430,.35,"sine",.1)}
 else{const h=30+hero.lvl*4;hero.hp=Math.min(hero.maxHp,hero.hp+h);floater(hero.x,hero.y-24,"+"+h,"#a4d49b");burst(hero.x,hero.y,"#a4d49b",22);tone(680,.25,"sine",.1)}}
function dodge(){if(state!=="play"||hero.dodgeCd>0)return;hero.dodgeCd=.8;hero.invuln=Math.max(hero.invuln,.35);hero.dashT=.16;hero.dashDmg=0;
 const d=(Math.hypot(touch.x+pad.mx,touch.y+pad.my)>.2||keys.__mv)?moveDir:aim;hero.dashV={x:d.x*600,y:d.y*600};burst(hero.x,hero.y,"#b5b8d5",10);tone(200,.12,"triangle",.06)}
function potion(){if(state!=="play")return;if(hero.pots<=0){toast("Зелья закончились");return}if(hero.hp>=hero.maxHp){toast("Здоровье полное");return}
 hero.pots--;const h=Math.round(hero.maxHp*.45);hero.hp=Math.min(hero.maxHp,hero.hp+h);floater(hero.x,hero.y-24,"+"+h,"#a4d49b");burst(hero.x,hero.y,"#e17d85",14);tone(580,.3,"sine",.08)}

/* ===== враги ===== */
function startWind(e,atk,t){e.atk=atk;e.wind=e.windMax=t}
function shoot(e,v,speed=230,dmg=e.dmg){projectiles.push({x:e.x,y:e.y,vx:v.x*speed,vy:v.y*speed,life:3.4,dmg,r:7})}
function ring(e,n,off=0){for(let i=0;i<n;i++){const a=off+i*6.283/n;shoot(e,{x:Math.cos(a),y:Math.sin(a)},185,Math.round(e.dmg*.7))}}
function resolveAttack(e,v,d){const reach=e.r+hero.r;
 if(e.atk==="melee"){if(d<reach+34)hurtHero(e.dmg);burst(e.x+v.x*e.r,e.y+v.y*e.r,"#db8068",6)}
 else if(e.atk==="slam"){if(d<e.slamR+hero.r)hurtHero(e.dmg);burst(e.x,e.y,"#d88f5e",18);camera.shake=S.shake?Math.max(camera.shake,5):0;tone(60,.25,"sawtooth",.1)}
 else if(e.atk==="shot")shoot(e,v);
 else if(e.atk==="ring")ring(e,e.type==="boss"?10+e.phase*3:8,e.t);
 else if(e.atk==="charge"){e.charge=.45;e.cv=v;e.chHit=false}
 e.atk=""}
function summon(e,ph){toast("Босс взывает к легионам!");for(let i=0;i<2+ph;i++){const p=freeSpot(e.x,e.y,90,170);spawnEnemy("husk",p.x,p.y)}if(ph===2)for(let i=0;i<2;i++){const p=freeSpot(e.x,e.y,120,200);spawnEnemy("wisp",p.x,p.y)}}
function bossAI(e,dt,v,d,reach){const ratio=e.hp/e.max,ph=ratio>.66?0:ratio>.33?1:2;if(ph>e.phase){e.phase=ph;summon(e,ph)}
 const sp=e.spd*(1+ph*.2);if(d>reach+40){e.x+=v.x*sp*dt;e.y+=v.y*sp*dt}
 if(e.cd<=0){const r=Math.random();
  if(ph>=1&&r<.28)startWind(e,"charge",.7);
  else if(r<.62&&d<200){e.slamR=105+ph*12;startWind(e,"slam",.95-ph*.12)}
  else startWind(e,"ring",.7);
  e.cd=2.1-ph*.35}}
function enemyAI(e,dt){e.t+=dt;e.cd-=dt;e.stun=Math.max(0,e.stun-dt);e.flash=Math.max(0,e.flash-dt);
 e.x+=e.kx*dt;e.y+=e.ky*dt;const f=Math.pow(.01,dt);e.kx*=f;e.ky*=f;if(e.stun>0)return;
 const dx=hero.x-e.x,dy=hero.y-e.y,d=Math.hypot(dx,dy),v=norm(dx,dy),reach=e.r+hero.r;
 if(e.charge>0){e.charge-=dt;e.x+=e.cv.x*480*dt;e.y+=e.cv.y*480*dt;if(!e.chHit&&d<reach+8){e.chHit=true;hurtHero(e.dmg*1.3)}return}
 if(e.wind>0){e.wind-=dt;if(e.wind<=0)resolveAttack(e,v,d);return}
 if(e.type==="boss")return bossAI(e,dt,v,d,reach);
 if(e.type==="wisp"||e.type==="cultist"){const perp={x:-v.y,y:v.x};
  if(d<150){e.x-=v.x*e.spd*dt;e.y-=v.y*e.spd*dt}else if(d>260){e.x+=v.x*e.spd*dt;e.y+=v.y*e.spd*dt}else{const s=Math.sin(e.t*.9)>0?1:-1;e.x+=perp.x*s*e.spd*.6*dt;e.y+=perp.y*s*e.spd*.6*dt}
  if(e.cd<=0&&d<460){startWind(e,"shot",.5);e.cd=2.2+rand(0,.6)}return}
 const close=["husk","imp","hound"].includes(e.type)?reach+22:reach+46;
 if(d>close){e.x+=v.x*e.spd*dt;e.y+=v.y*e.spd*dt}
 else if(e.cd<=0){if(["husk","imp","hound"].includes(e.type)){startWind(e,"melee",.5);e.cd=e.type==="hound"?1.05:1.3}
  else{const r=e.type==="elite"&&(++e.n%3===0);e.slamR=e.type==="elite"?95:70;startWind(e,r?"ring":"slam",r?.7:.85);e.cd=e.type==="elite"?2.1:2.4}}}
function pushOut(o,r){for(const b of obstacles){const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy),m=b.r+r;if(d<m&&d>0){o.x=b.x+dx/d*m;o.y=b.y+dy/d*m}}}

/* ===== взаимодействие ===== */
function nearObject(){let b=null,bd=62;for(const o of objects){if(o.id&&done[o.id]&&o.type!=="npc"&&o.type!=="trader")continue;const d=dist(hero,o);if(d<bd){bd=d;b=o}}return b}
function interact(){if(state!=="play")return;const o=nearObject();if(!o)return;const Z=FLOOR;
 if(o.type==="npc"&&!flags.mara){state="dialog";flags.mara=true;save();toast("Получен ключ из чёрного стекла");
  showModal(`<h2>Мара, хранительница причала</h2><p>«Ты всё-таки пришёл. Слышишь? Колокол зовёт не живых. Он считает тех, кто ещё помнит своё имя. Под городом есть старый путь. Не верь голосу, который назовёт тебя по имени».</p><p>Мара протягивает тебе ключ из чёрного стекла. «Когда вернёшься живым — загляни. У меня есть припасы».</p><button class="action-btn" data-act="close">Взять ключ и идти</button>`);return}
 if(o.type==="npc"||o.type==="trader"){state="dialog";menuBack=null;shopMenu(o.name);return}
 if(o.type==="seal"){done[o.id]=true;burst(o.x,o.y,"#75d7d0",30);tone(500,.4,"sine",.1);const n=sealCount();toast(`Печать пробуждена · ${n}/3`+(n<3?" · из тьмы выходят стражи":""));
  for(let i=0;i<Z.ambush.length;i++){const p=freeSpot(o.x,o.y,110,190);spawnEnemy(Z.ambush[i],p.x,p.y)}save();return}
 if(o.type==="chest"){done[o.id]=true;const g=30+zone*15;hero.gold+=g;hero.pots=Math.min(6,hero.pots+1);drops.push({x:o.x+18,y:o.y+10,item:makeLoot(zone,true)});burst(o.x,o.y,"#e2bf83",16);toast(`Сундук: ${g} золота, зелье и находка`);tone(760,.22);save();return}
 if(o.type==="camp"){done[o.id]=true;hero.hp=hero.maxHp;hero.pots=Math.max(hero.pots,3);burst(o.x,o.y,"#f0a05a",20);toast("Костёр: здоровье восстановлено");tone(400,.4,"sine",.08);save();return}
 if(o.type==="gate"){if(alive()||wave<Z.waves.length-1)toast("Путь закрыт: рядом ещё демоны");else if(zone===0&&floor===1&&!flags.mara)toast("Сначала поговори с Марой");else if(Z.seals&&Z.seals.length&&sealCount()<3)toast("Пробуди три рунические печати");else floorRewardMenu()}}
function objectiveText(){const Z=FLOOR||ZONES[zone],a=alive();if(zone===0&&floor===1&&!flags.mara)return"Поговори с Марой";if(Z.boss)return a?"Одолей босса главы":"Тишина…";
 if(a||wave<Z.waves.length-1)return"Одолей демонов"+(Z.waves.length>1?` · волна ${wave+1}/${Z.waves.length}`:"")+(Z.seals&&Z.seals.length?` · печати ${sealCount()}/3`:"");
 if(Z.seals&&Z.seals.length&&sealCount()<3)return`Пробуди печати ${sealCount()}/3`;return"Этап очищен · выбери реликвию у портала"}

/* ===== выбор реликвии после каждого этажа ===== */
const RELICS=[
 {name:"Клык легиона",desc:"+4 к силе оружия",apply:()=>{hero.atkB+=4}},
 {name:"Пепельная кожа",desc:"+2 к защите",apply:()=>{hero.defB+=2}},
 {name:"Сердце беса",desc:"+25 к максимуму здоровья и лечение",apply:()=>{hero.maxHp+=25;hero.hp=Math.min(hero.maxHp,hero.hp+60)}},
 {name:"Быстрые руны",desc:"Перезарядка навыков быстрее на 10%",apply:()=>{hero.skillHaste=Math.max(.55,(hero.skillHaste||1)*.9)}},
 {name:"Кошель мародёра",desc:"+100 золота",apply:()=>{hero.gold+=100+zone*25}},
 {name:"Кровавый флакон",desc:"+2 зелья и восстановление здоровья",apply:()=>{hero.pots=Math.min(6,hero.pots+2);hero.hp=Math.min(hero.maxHp,hero.hp+45)}},
 {name:"Осколок памяти",desc:"Большая порция опыта",apply:()=>{hero.xp+=Math.round(hero.next*.75);checkLevel()}}
];
function floorRewardMenu(){
 if(state==="reward"||state==="ending")return;
 state="reward";
 const pool=RELICS.slice();
 rewardChoices=[];
 while(rewardChoices.length<3&&pool.length){const i=rint(0,pool.length-1);rewardChoices.push(pool.splice(i,1)[0])}
 const boss=FLOOR&&FLOOR.boss;
 showModal(`<div class="eyebrow">НАГРАДА ЗА ЭТАП ${zone+1}.${floor}</div><h2>${boss?"Демон повержен":"Портал открыт"}</h2><p>Выбери одну реликвию. Она останется с тобой до конца забега.</p>${rewardChoices.map((r,i)=>`<button class="action-btn relic-choice" data-act="reward" data-i="${i}"><b>${r.name}</b><br><small>${r.desc}</small></button>`).join("")}`);
}
function chooseReward(b){
 const r=rewardChoices[+b.dataset.i];if(!r)return;
 r.apply();toast("Получена реликвия: "+r.name);save();
 $("modal").classList.add("hidden");state="play";
 if(zone===4&&floor===5)ending();else advanceFloor();
}
/* ===== меню ===== */
function showModal(html){$("modalContent").innerHTML=html;$("modal").classList.remove("hidden")}
function closeModal(){$("modal").classList.add("hidden");if(state==="pause"||state==="dialog")state="play";else if(state==="reward"){state="play";if(FLOOR&&FLOOR.boss)floorRewardMenu()}else if(state==="ending")toTitle()}
function pauseGame(){if(state!=="play")return;state="pause";save();pauseMenu()}
function togglePause(){if(state==="play")pauseGame();else if(state==="pause"||state==="dialog")closeModal()}
function pauseMenu(){showModal(`<h2>Пауза</h2><p class="muted">Контрольная точка — начало зоны; предметы и золото сохраняются сразу.</p><button class="action-btn" data-act="close">Продолжить</button><button class="action-btn" data-act="inv">Инвентарь</button><button class="action-btn" data-act="journal">Журнал</button><button class="action-btn" data-act="settings">Настройки</button><button class="action-btn alt" data-act="exit">В главное меню</button>`);menuBack=null}
function inventoryMenu(){const cmp=it=>{const cur=it.kind==="weapon"?hero.weapon:hero.armor,d=it.power-cur.power;return(d>=0?"+":"")+d};
 const rows=inventory.map((it,i)=>`<div class="item"><b style="color:${RC[it.rarity]}">${esc(it.name)}</b> · ${it.kind==="weapon"?"оружие":"броня"} +${it.power} <small>(${cmp(it)} к текущему)</small><br><button class="action-btn" data-act="equip" data-i="${i}">Надеть</button><button class="action-btn alt" data-act="sell" data-i="${i}">Продать · ${itemValue(it)} з</button></div>`).join("")||"<p>Пока пусто. Ищи сундуки и побеждай врагов.</p>";
 showModal(`<h2>Снаряжение</h2><p>Оружие: <b style="color:${RC[hero.weapon.rarity]}">${esc(hero.weapon.name)}</b> (+${hero.weapon.power}${hero.atkB?` +${hero.atkB} заточка`:""}) · Урон за удар: ${atkPower()}</p><p>Броня: <b style="color:${RC[hero.armor.rarity]}">${esc(hero.armor.name)}</b> (+${hero.armor.power}${hero.defB?` +${hero.defB} пластины`:""}) · Защита: ${defPower()}</p><p>Золото: ${hero.gold} · Зелья: ${hero.pots}/6</p>${rows}<button class="action-btn alt" data-act="back">Назад</button>`)}
function shopMenu(who){const a=60+35*(hero.atkB/2),d=60+35*hero.defB,btn=(act,label,cost,off)=>`<button class="action-btn" data-act="${act}" ${hero.gold<cost||off?"disabled":""}>${label} · ${cost} з</button>`;
 showModal(`<h2>${esc(who)}</h2><p class="muted">«Припасы для тех, кто ещё помнит своё имя.»</p><p>Золото: ${hero.gold} · Зелья: ${hero.pots}/6</p>
 <p>${btn("buyPot","Зелье",30,hero.pots>=6)}</p><p>${btn("buyAtk","Точильный камень (+2 урона)",a,hero.atkB>=10)}</p><p>${btn("buyDef","Пластины на плащ (+1 защиты)",d,hero.defB>=5)}</p>
 <button class="action-btn alt" data-act="shopInv">Продать вещи</button><button class="action-btn alt" data-act="close">Уйти</button>`)}
function journalMenu(){const Z=ZONES,st=[["Поговорить с Марой на причале",flags.mara||zone>0],["Пройти Лес шепчущих корней",zone>1],["Пробудить печати в катакомбах",zone>2],["Пробиться через Квартал без окон",zone>3],["Остановить Звонаря в святилище",cycle>0]];
 showModal(`<h2>Журнал странника</h2><p><b>Главная цель:</b> найти источник колокольного звона под мёртвым городом.</p><ol>${st.map(s=>`<li>${s[1]?"✓":"○"} ${s[0]}</li>`).join("")}</ol><p>Сейчас: ${zone+1}.${floor} · ${esc(Z[zone].name)} · ${esc(objectiveText())}</p><p>Прогресс: ${zone*5+floor}/25 · Побеждено: ${kills} · Время в пути: ${Math.floor(playTime/60)} мин.${cycle?` · Новая игра+ ${cycle}`:""}</p><button class="action-btn alt" data-act="back">Назад</button>`)}
function settingsMenu(){const ck=v=>v?"checked":"";showModal(`<h2>Настройки</h2><p><label><input id="sShake" type="checkbox" ${ck(S.shake)}> Тряска камеры</label></p><p><label><input id="sAtmo" type="checkbox" ${ck(S.atmo)}> Атмосферное затемнение</label></p><p><label><input id="sAmb" type="checkbox" ${ck(S.amb)}> Эмбиент</label></p><p><label><input id="sTouch" type="checkbox" ${ck(document.body.classList.contains("touch"))}> Сенсорные кнопки</label></p><p>Музыка <input id="sMusic" type="range" min="0" max="1" step=".05" value="${S.music}"></p><p>Эффекты <input id="sSfx" type="range" min="0" max="1" step=".05" value="${S.sfx}"></p><p class="muted">На iPhone Safari программный полноэкранный режим недоступен: используй «Добавить на экран Домой».</p><button class="action-btn" data-act="full">Полный экран</button><button class="action-btn" data-act="pad">Геймпад</button><button class="action-btn alt" data-act="back">Назад</button>`)}
function gamepadMenu(){const f=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean);showModal(`<h2>Контроллер</h2><p>${f.length?"Обнаружен: "+f.map(p=>esc(p.id)).join(", "):"Геймпад не обнаружен. Подключи его и нажми любую кнопку."}</p><ul><li>Левый стик / крестовина — движение, правый стик — направление</li><li>A — удар (рядом с объектом — действие), RT — удар</li><li>B — рывок · X — рывок-удар · Y — волна звона · LB — исцеление</li><li>RB — зелье · Select — действие · Start — пауза</li></ul><button class="action-btn" data-act="pad">Обновить</button><button class="action-btn alt" data-act="settings">Назад</button>`)}
function controlsText(){return`<h2>Управление</h2><p>ПК: WASD / стрелки — движение, мышь — направление, ЛКМ / Space — удар, Shift — рывок, Q / R / T — навыки, E — действие, F — зелье, Esc / Tab — пауза.</p><p>Телефон: левый стик и кнопки справа. Удар автоматически поворачивается к ближайшему врагу. Поверни телефон горизонтально.</p><p>Геймпад: см. «Настройки → Геймпад».</p><button class="action-btn" data-act="closeTitle">Понятно</button>`}
function ending(){state="ending";const st=`Уровень ${hero.lvl} · Золото ${hero.gold} · Побеждено ${kills} · ${Math.floor(playTime/60)} мин.`;
 cycle++;zone=0;floor=1;flags={mara:true};done={};hero.hp=hero.maxHp;save();
 showModal(`<div class="eyebrow">КОНЕЦ ПЯТОЙ ГЛАВЫ</div><h2>Пепел помнит имя</h2><p>Пять печатей погасли, и Король Бездны рухнул с трона. Под землёй впервые за много лет стало слышно, как город дышит. Ты не вернул корону — ты освободил тех, чьи имена она удерживала.</p><p>На ладони остался чёрный осколок. Внутри него кто-то тихо произнёс: «Это был только первый звон».</p><p><b>Кампания из 25 этапов завершена.</b> ${st}</p><p class="muted">Сохранена «Новая игра+»: снаряжение остаётся, враги сильнее.</p><button class="action-btn" data-act="ng">Новая игра+</button><button class="action-btn alt" data-act="title">В главное меню</button>`)}

const ACT={
 reward:b=>chooseReward(b),
 close:()=>closeModal(),closeTitle:()=>$("modal").classList.add("hidden"),
 inv:()=>{menuBack=pauseMenu;inventoryMenu()},journal:()=>{menuBack=pauseMenu;journalMenu()},settings:()=>{menuBack=pauseMenu;settingsMenu()},
 back:()=>{(menuBack||pauseMenu)()},exit:()=>{save();toTitle()},title:()=>toTitle(),ng:()=>{$("modal").classList.add("hidden");load()},
 pad:()=>gamepadMenu(),full:()=>{const d=document.documentElement;if(d.requestFullscreen)d.requestFullscreen().catch(()=>toast("Не удалось включить полный экран"));else toast("Здесь полный экран недоступен: добавь игру на экран «Домой»")},
 equip:b=>{const i=+b.dataset.i,it=inventory[i];if(!it)return;const cur=it.kind==="weapon"?hero.weapon:hero.armor;inventory.splice(i,1);inventory.push(cur);if(it.kind==="weapon")hero.weapon=it;else hero.armor=it;toast("Экипировано: "+it.name);save();inventoryMenu()},
 sell:b=>{const i=+b.dataset.i,it=inventory[i];if(!it)return;hero.gold+=itemValue(it);inventory.splice(i,1);toast("Продано за "+itemValue(it)+" з");save();inventoryMenu()},
 shopInv:()=>{menuBack=()=>shopMenu(ZONES[zone].trader?.name||ZONES[zone].npc?.name||"Торговец");inventoryMenu()},
 buyPot:()=>{if(hero.gold>=30&&hero.pots<6){hero.gold-=30;hero.pots++;save();shopMenu(shopName())}},
 buyAtk:()=>{const c=60+35*(hero.atkB/2);if(hero.gold>=c&&hero.atkB<10){hero.gold-=c;hero.atkB+=2;save();shopMenu(shopName())}},
 buyDef:()=>{const c=60+35*hero.defB;if(hero.gold>=c&&hero.defB<5){hero.gold-=c;hero.defB++;save();shopMenu(shopName())}}
};
const shopName=()=>{const o=objects.find(o=>o.type==="npc"||o.type==="trader");return o?o.name:"Торговец"};
$("modalContent").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b&&!b.disabled&&ACT[b.dataset.act]){audioStart();ACT[b.dataset.act](b)}});
$("modalContent").addEventListener("change",e=>{const id=e.target.id;if(id==="sShake")S.shake=e.target.checked;else if(id==="sAtmo")S.atmo=e.target.checked;else if(id==="sAmb")S.amb=e.target.checked;else if(id==="sTouch"){S.touch=e.target.checked;applyTouch()}saveSettings()});
$("modalContent").addEventListener("input",e=>{if(e.target.id==="sMusic")S.music=+e.target.value;else if(e.target.id==="sSfx")S.sfx=+e.target.value;saveSettings()});
$("closeModal").onclick=()=>{if($("modal").classList.contains("hidden"))return;if(state==="title")$("modal").classList.add("hidden");else closeModal()};
$("pauseBtn").onclick=pauseGame;
$("journalBtn").onclick=()=>{if(state==="play"){state="pause";save()}if(state==="pause"){menuBack=pauseMenu;journalMenu()}};
$("newGame").onclick=()=>{audioStart();if(!hasSave()){newGame();return}showModal(`<h2>Начать заново?</h2><p>Текущее сохранение будет перезаписано.</p><button class="action-btn" data-act="reallyNew">Да, начать заново</button><button class="action-btn alt" data-act="closeTitle">Отмена</button>`)};
ACT.reallyNew=()=>newGame();
$("continueGame").onclick=()=>{audioStart();if(!load())toast("Сохранение не найдено — начни новую игру")};
$("controlsBtn").onclick=()=>showModal(controlsText());

/* ===== ввод ===== */
addEventListener("keydown",e=>{
 if(["Space","Tab","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)&&state!=="title")e.preventDefault();
 keys[e.code]=true;if(e.repeat)return;
 if(e.code==="Escape"||e.code==="Tab"||e.code==="KeyP"){togglePause();return}
 if(state!=="play")return;
 if(e.code==="ShiftLeft"||e.code==="ShiftRight")dodge();
 else if(e.code==="KeyQ"||e.code==="Digit1")skill(0);
 else if(e.code==="KeyR"||e.code==="Digit2")skill(1);
 else if(e.code==="KeyT"||e.code==="Digit3")skill(2);
 else if(e.code==="KeyF")potion();
 else if(e.code==="KeyE")interact()});
addEventListener("keyup",e=>{keys[e.code]=false});
addEventListener("blur",()=>{for(const k in keys)keys[k]=false;held.attack=false});
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mouse.on=true;mouse.cx=e.clientX;mouse.cy=e.clientY;mouse.t=clock}});
canvas.addEventListener("pointerdown",e=>{audioStart();if(e.pointerType==="mouse"){mouse.on=true;mouse.cx=e.clientX;mouse.cy=e.clientY;mouse.t=clock;held.attack=true}});
addEventListener("pointerup",()=>{held.attack=false});addEventListener("pointercancel",()=>{held.attack=false});
addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&S.touch===null&&!document.body.classList.contains("touch"))document.body.classList.add("touch")},true);
$("touchUI").addEventListener("pointerdown",e=>{const b=e.target.closest("[data-action]");if(!b)return;e.preventDefault();audioStart();const a=b.dataset.action;
 if(a==="attack"){held.attack=true;attack()}else if(a==="dodge")dodge();else if(a==="potion")potion();else if(a==="interact")interact();else if(a.startsWith("skill"))skill(+a.slice(-1)-1)});
const stick=$("stick"),nub=$("nub");let stickId=null;
function moveStick(e){const r=stick.getBoundingClientRect(),R=r.width/2-8;let x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);const m=Math.min(R,Math.hypot(x,y)),a=Math.atan2(y,x),k=m/R;
 nub.style.left=(r.width/2-22+Math.cos(a)*m)+"px";nub.style.top=(r.height/2-22+Math.sin(a)*m)+"px";touch.x=k>.15?Math.cos(a)*k:0;touch.y=k>.15?Math.sin(a)*k:0}
function resetStick(){stickId=null;touch.x=touch.y=0;const r=stick.getBoundingClientRect();nub.style.left=(r.width/2-22)+"px";nub.style.top=(r.height/2-22)+"px"}
stick.addEventListener("pointerdown",e=>{e.preventDefault();stickId=e.pointerId;try{stick.setPointerCapture(stickId)}catch(_){}moveStick(e)});
stick.addEventListener("pointermove",e=>{if(e.pointerId===stickId)moveStick(e)});
["pointerup","pointercancel","lostpointercapture"].forEach(n=>stick.addEventListener(n,e=>{if(e.pointerId===stickId||n==="lostpointercapture")resetStick()}));
addEventListener("touchmove",e=>{if(!e.target.closest(".panel"))e.preventDefault()},{passive:false});
addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play")pauseGame()});
addEventListener("gamepadconnected",()=>toast("Геймпад подключён"));addEventListener("gamepaddisconnected",()=>toast("Геймпад отключён — доступно сенсорное управление"));
let prevBtn=[];
function pollPad(){const list=navigator.getGamepads?navigator.getGamepads():[];let gp=null;for(const g of list)if(g&&g.connected){gp=g;break}
 if(!gp){pad.mx=pad.my=0;pad.attack=false;prevBtn=[];return}
 const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),edge=i=>b(i)&&!prevBtn[i],dz=(x,y,t)=>Math.hypot(x,y)>t?{x,y}:{x:0,y:0};
 const m=dz(gp.axes[0]||0,gp.axes[1]||0,.2);pad.mx=m.x;pad.my=m.y;if(b(14))pad.mx=-1;if(b(15))pad.mx=1;if(b(12))pad.my=-1;if(b(13))pad.my=1;
 const a=dz(gp.axes[2]||0,gp.axes[3]||0,.3);if(a.x||a.y){pad.aim=norm(a.x,a.y);pad.aimT=clock}
 if(edge(9))togglePause();
 if(state==="play"){const near=nearObject();if(edge(0)&&near)interact();pad.attack=(b(0)&&!near)||b(7);
  if(edge(1))dodge();if(edge(2))skill(0);if(edge(3))skill(1);if(edge(4))skill(2);if(edge(5))potion();if(edge(8))interact()}
 else{pad.attack=false;if(state==="dialog"&&edge(0)){const x=$("modalContent").querySelector("[data-act]");if(x)x.click()}else if((state==="pause"||state==="dialog")&&edge(1))closeModal()}
 prevBtn=gp.buttons.map(x=>x.pressed)}

/* ===== обновление ===== */
let hudCache={};
function setText(id,t){if(hudCache[id]!==t){hudCache[id]=t;$(id).textContent=t}}
function updateHud(){const hp=hero.hp/hero.maxHp*100,xp=hero.xp/hero.next*100;
 $("hpbar").style.width=hp.toFixed(1)+"%";$("xpbar").style.width=xp.toFixed(1)+"%";setText("level",`УР. ${hero.lvl} · ${zone+1}.${floor}`);
 setText("stats",`Здоровье ${Math.ceil(hero.hp)} / ${hero.maxHp} · Опыт ${hero.xp} / ${hero.next} · Золото ${hero.gold} · Зелья ${hero.pots}`);
 setText("skillbar",SKILL_NAME.map((n,i)=>`${SKILL_KEY[i]} ${n} ${hero.cd[i]>0?hero.cd[i].toFixed(1):"✓"}`).join(" · "));
 setText("objective",objectiveText());
 document.querySelectorAll("[data-action^=skill]").forEach(b=>{const i=+b.dataset.action.slice(-1)-1;b.style.opacity=hero.cd[i]>0?".45":"1"});
 const named=enemies.find(e=>!e.dead&&(e.type==="boss"||e.type==="elite"));if(named){$("bossbar").classList.remove("hidden");setText("bossname",named.name.toUpperCase()+(named.type==="boss"?" · ФАЗА "+(named.phase+1):""));$("bosshp").style.width=clamp(named.hp/named.max*100,0,100)+"%"}else $("bossbar").classList.add("hidden");
 const near=nearObject(),T={npc:"Поговорить",trader:"Торговать",seal:"Пробудить печать",chest:"Открыть сундук",camp:"Отдохнуть у костра",gate:"Войти"};
 setText("interactHint",near?"◎ "+T[near.type]+(document.body.classList.contains("touch")?"":" (E)"):"")}
function update(dt){
 playTime+=dt;ambienceTick(dt);const vw=W/SC,vh=H/SC;
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),iy=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);keys.__mv=ix||iy;
 ix+=touch.x+pad.mx;iy+=touch.y+pad.my;const n=Math.hypot(ix,iy);if(n>1){ix/=n;iy/=n}const moving=n>.12;if(moving)moveDir=norm(ix,iy);
 if(pad.aimT>clock-1.5){aim=pad.aim;aimSource="pad"}
 else if(mouse.on&&mouse.t>clock-3.5){aim=norm(mouse.cx-heroScr.x,mouse.cy-heroScr.y);aimSource="mouse"}
 else if(moving){aim=moveDir;aimSource="move"}
 if(held.attack||keys.Space||pad.attack)attack();
 if(hero.dashT>0){hero.dashT-=dt;hero.x+=hero.dashV.x*dt;hero.y+=hero.dashV.y*dt;hero.vx=hero.vy=0;if(hero.dashT<=0&&hero.dashDmg){aoe(hero,95,hero.dashDmg,.5);hero.dashDmg=0}}
 else{const k=Math.min(1,dt*12);hero.vx+=(ix*215-hero.vx)*k;hero.vy+=(iy*215-hero.vy)*k;hero.x+=hero.vx*dt;hero.y+=hero.vy*dt}
 hero.x=clamp(hero.x,-AX+14,AX-14);hero.y=clamp(hero.y,-AY+14,AY-14);pushOut(hero,hero.r);
 for(const k of["attackT","dodgeCd","invuln","hit"])hero[k]=Math.max(0,hero[k]-dt);hero.cd=hero.cd.map(v=>Math.max(0,v-dt));
 for(const e of enemies){if(!e.dead)enemyAI(e,dt)}
 const al=enemies.filter(e=>!e.dead);
 for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],b=al[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r;if(d<m&&d>0){const p=(m-d)/2/d;a.x-=dx*p;a.y-=dy*p;b.x+=dx*p;b.y+=dy*p}}
 for(const e of al){e.x=clamp(e.x,-AX+e.r,AX-e.r);e.y=clamp(e.y,-AY+e.r,AY-e.r);pushOut(e,e.r)}
 for(const p of projectiles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(Math.hypot(p.x-hero.x,p.y-hero.y)<p.r+hero.r&&hurtHero(p.dmg))p.life=0;if(Math.abs(p.x)>AX||Math.abs(p.y)>AY)p.life=0}
 projectiles=projectiles.filter(p=>p.life>0);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt}particles=particles.filter(p=>p.life>0);
 for(const f of floaters){f.y-=26*dt;f.t-=dt}floaters=floaters.filter(f=>f.t>0);
 for(const d of drops){if(dist(hero,d)<32){d.taken=true;if(d.pot){hero.pots=Math.min(6,hero.pots+1);toast("Найдено зелье");tone(900,.16,"sine",.08)}
  else if(inventory.length>=30){hero.gold+=itemValue(d.item);toast("Рюкзак полон: "+d.item.name+" продан")}else{inventory.push(d.item);toast("Найдено: "+d.item.name+" (+"+d.item.power+")");tone(900,.16,"sine",.08);save()}}}
 drops=drops.filter(d=>!d.taken);
 if(!al.length&&!endT&&wave<FLOOR.waves.length-1){if(waveTimer===null){waveTimer=1.6;toast("Затишье…");save()}else{waveTimer-=dt;if(waveTimer<=0){waveTimer=null;wave++;spawnWave(wave)}}}
 if(endT>0){endT-=dt;if(endT<=0){endT=0;floorRewardMenu()}}
 if(hero.hp<=0&&!endT){hero.hp=Math.round(hero.maxHp*.6);hero.gold=Math.max(0,hero.gold-15);hero.x=SPAWN.x;hero.y=SPAWN.y;hero.vx=hero.vy=0;hero.invuln=2;projectiles=[];
  for(const e of enemies){if(e.dead)continue;const d=dist(e,hero);if(d<300){const v=norm(e.x-hero.x,e.y-hero.y);e.x=clamp(hero.x+v.x*300,-AX+e.r,AX-e.r);e.y=clamp(hero.y+v.y*300,-AY+e.r,AY-e.r);e.wind=0;e.atk="";e.charge=0}}
  toast("Ты очнулся у границы тумана. −15 золота");save()}
 const tx=vw>=AX*2?0:clamp(hero.x,-AX+vw/2,AX-vw/2),ty=vh>=AY*2?0:clamp(hero.y,-AY+vh/2,AY-vh/2);
 camera.x+=(tx-camera.x)*Math.min(1,dt*6);camera.y+=(ty-camera.y)*Math.min(1,dt*6);camera.shake=Math.max(0,camera.shake-dt*20);
 updateHud()}

/* ===== 8-bit pixel sprites ===== */
const PIXEL={
 hero:{rows:["....HHHH....","...HGGHHH...","..HGGGGGHH..",".HHGGGGGGHH.",".HGGGGGGGGH.","..HGGGGGGH..","...BBBBBB...","..BBKKKBB...","..BBKKKBB...","...BB..BB...","...BB..BB...","..SS....SS.."],pal:{H:"#1d2634",G:"#d5b68b",B:"#405c70",K:"#8bafbb",S:"#28232c"}},
 husk:{rows:["....RRRR....","...RRDDRR...","..RRDDDDRR..",".RRDDDDDDRR.",".RDRDDDDRDR.","..RDRRRRDR..","...RCCCCR...","..RRCCCCRR..","..RCCCCCCR..","...CC..CC...","..CC....CC..","..D......D.."],pal:{R:"#281b2b",D:"#a34f59",C:"#642d3e"}},
 imp:{rows:["...HH..HH...","..HHHHHHHH..",".HHHRRRRHHH.",".HHRRRRRRHH.","..RRD..DRR..","..RRRRRRRR..","...RCCCCR...","..RRCCCCRR..","..RCCKKCCR..","...CC..CC...","..CC....CC..","..H......H.."],pal:{H:"#e4a45e",R:"#5c2634",D:"#ffcf82",C:"#a64c49",K:"#e8c178"}},
 brute:{rows:["..HH......HH..",".HHHH....HHHH.",".HHRRRRRRRRHH.","..RRDDRRDDRR..",".RRRRRRRRRRRR.",".RRRRRRRRRRRR.","..RRCCCCCCRR..","..RRCCCCCCRR..","...RRCCCCRR...","...RR....RR...","..RR......RR..","..HH......HH.."],pal:{H:"#d6a35c",R:"#3b2432",D:"#e1b18b",C:"#74404a"}},
 wisp:{rows:[".....TT.....","...TTTTTT...","..TTTCCCTT..",".TTTCCCCCTT.","TTTCCCCCCCTT","TTCCCCCCCCCT","TTCCCCCCCCCT",".TTCCCCCCCT.","..TTCCCCCT..","...TTTTTT...",".....TT.....","............"],pal:{T:"#6ac6c9",C:"#b8ffff"}},
 hound:{rows:["...HH..HH...","..HHHHHHHH..",".HHHRRRRHHH.",".HHRRRRRRHH.","..RRDDDDRR..","..RRRRRRRR..","...RRCCRR...","..RRRCCRRR..","..RR....RR..",".RR......RR.","HH........HH","............"],pal:{H:"#a45d43",R:"#40232c",D:"#d79a69",C:"#d4b078"}},
 cultist:{rows:["....PPPP....","...PPPPPP...","..PPDDDDPP..",".PPDDDDDDPP.",".PPPPPPPPPP.","..PPPPPPPP..","...PPCCPP...","..PPCCCCPP..","..PCCKKCCP..","...CC..CC...","..CC....CC..","............"],pal:{P:"#342345",D:"#d08b75",C:"#7a4c91",K:"#e7c56e"}},
 elite:{rows:["..HH......HH..",".HHHH....HHHH.",".HHRRRRRRRRHH.","..RRDDRRDDRR..",".RRRRRRRRRRRR.",".RRRRRRRRRRRR.","..RRCCCCCCRR..","..RRCCCCCCRR..","...RRCCCCRR...","..RRR....RRR..",".HHH......HHH.","HH..........HH"],pal:{H:"#e2b66f",R:"#4c203c",D:"#f3c6a2",C:"#a43e5d"}},
 boss:{rows:["HH..HH....HH..HH","HHHHHH....HHHHHH",".HHHHHHHHHHHHHH.","..RRRRRRRRRRRR..",".RRDDRRRRRRDDRR.","RRRRRRRRRRRRRRRR","RRRCCRRRRRRCCRRR",".RRRRRRRRRRRRRR.","..RRCCCCCCCCRR..","..RRRCCCCCCRRR..","...RRRRRRRRRR...","...HH......HH...","..HH........HH..",".HH..........HH."],pal:{H:"#f1b85c",R:"#4b172f",D:"#ffcf9b",C:"#a82e54"}}
};
function drawPixelSprite(sprite,x,y,size,flash=false){
 const rows=sprite.rows,cols=Math.max(...rows.map(r=>r.length)),cell=size/Math.max(rows.length,cols),ox=-cols*cell/2,oy=-rows.length*cell/2;
 ctx.imageSmoothingEnabled=false;
 for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){
  const ch=rows[yy][xx];if(ch==="." )continue;
  ctx.fillStyle=flash?"#fff":(sprite.pal[ch]||"#fff");
  ctx.fillRect(Math.round(ox+xx*cell),Math.round(oy+yy*cell),Math.ceil(cell),Math.ceil(cell));
 }
}
/* ===== отрисовка ===== */
function drawEnemy(e){ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));const t=e.t;
 ctx.fillStyle="#0009";ctx.fillRect(-e.r*.85,e.r*.62,e.r*1.7,Math.max(3,e.r*.42));
 const sprite=PIXEL[e.type]||PIXEL.husk;
 const bob=e.type==="wisp"?Math.round(Math.sin(t*4)*2):0;
 drawPixelSprite(sprite,0,bob,e.r*2.65,e.flash>0);
 if(!e.name||e.type!=="boss"){ctx.fillStyle="#1b1019";ctx.fillRect(-e.r,-e.r-10,e.r*2,4);ctx.fillStyle="#e04e57";ctx.fillRect(-e.r,-e.r-10,e.r*2*clamp(e.hp/e.max,0,1),4)}
 ctx.restore()}
function drawTelegraph(e){if(e.wind<=0&&e.charge<=0)return;const k=1-e.wind/e.windMax;ctx.save();ctx.translate(e.x,e.y);
 if(e.atk==="slam"){ctx.fillStyle=`rgba(230,80,70,${.08+.2*k})`;ctx.strokeStyle="#e65d62";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.slamR,0,7);ctx.fill();ctx.stroke()}
 else if(e.atk==="melee"){ctx.strokeStyle="#e65d62";ctx.lineWidth=3;ctx.globalAlpha=.4+.5*k;ctx.beginPath();ctx.arc(0,0,e.r+30,0,7);ctx.stroke()}
 else if(e.atk==="shot"||e.atk==="ring"||e.atk==="charge"){ctx.strokeStyle="#9fe8ff";ctx.lineWidth=2;ctx.globalAlpha=.3+.6*k;ctx.beginPath();ctx.arc(0,0,e.r+6+k*14,0,7);ctx.stroke();
  if(e.atk==="charge"){ctx.strokeStyle="#e65d62";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo((hero.x-e.x),(hero.y-e.y));ctx.stroke()}}
 ctx.restore()}
function drawObject(o){const used=o.id&&done[o.id]&&o.type!=="npc"&&o.type!=="trader";ctx.save();ctx.translate(o.x,o.y);
 if(o.type==="gate"){const open=!alive()&&wave>=FLOOR.waves.length-1;ctx.strokeStyle=open?"#d6b77c":"#8b5555";ctx.lineWidth=4;ctx.shadowBlur=open?18:0;ctx.shadowColor="#e8c47b";ctx.beginPath();ctx.arc(0,0,26,Math.PI,0);ctx.lineTo(26,22);ctx.moveTo(-26,0);ctx.lineTo(-26,22);ctx.stroke();ctx.fillStyle=open?"#e8c47b30":"#00000040";ctx.fillRect(-24,-2,48,24)}
 else if(o.type==="npc"||o.type==="trader"){ctx.fillStyle="#d0b38b";ctx.beginPath();ctx.arc(0,-8,8,0,7);ctx.fill();ctx.fillStyle=o.type==="npc"?"#37444c":"#4a3b2c";ctx.fillRect(-9,0,18,24);ctx.fillStyle="#f1d6a0";ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillText(o.name.toUpperCase(),0,-24);
  if(o.type==="npc"&&!flags.mara){ctx.fillStyle="#ffd36b";ctx.fillText("!",0,-36)}}
 else if(o.type==="seal"){ctx.shadowBlur=used?0:18;ctx.shadowColor="#75d7d0";ctx.strokeStyle=used?"#536a69":"#8ce7dc";ctx.lineWidth=3;const pulse=Math.round(Math.sin(clock*3)*2);ctx.fillStyle=used?"#536a69":"#8ce7dc";ctx.fillRect(-3,-15+pulse,6,30-pulse*2);ctx.fillRect(-15+pulse,-3,30-pulse*2,6);ctx.fillStyle=used?"#293b3b":"#d4ffff";ctx.fillRect(-3,-3,6,6)}
 else if(o.type==="camp"){ctx.fillStyle="#2a2018";ctx.fillRect(-12,6,24,5);ctx.fillStyle=used?"#4a4038":"#f0a05a";ctx.shadowBlur=used?0:22;ctx.shadowColor="#f0a05a";ctx.beginPath();ctx.moveTo(-7,6);ctx.quadraticCurveTo(-3,-10+Math.sin(clock*9)*2,0,-14);ctx.quadraticCurveTo(4,-6,7,6);ctx.closePath();ctx.fill()}
 else{ctx.fillStyle=used?"#3a3b42":"#9d6b43";ctx.fillRect(-13,-9,26,18);ctx.strokeStyle=used?"#555":"#e2bf83";ctx.lineWidth=2;ctx.strokeRect(-13,-9,26,18);if(!used){ctx.fillStyle="#e2bf83";ctx.fillRect(-2,-3,4,6)}}
 ctx.restore()}
function draw(){const vw=W/SC,vh=H/SC,Z=ZONES[zone];
 ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle="#05060a";ctx.fillRect(0,0,W,H);
 ctx.setTransform(DPR*SC,0,0,DPR*SC,0,0);ctx.save();
 let ox=vw/2-camera.x,oy=vh/2-camera.y;if(S.shake&&camera.shake>0){ox+=rand(-camera.shake,camera.shake);oy+=rand(-camera.shake,camera.shake)}
 ctx.translate(ox,oy);heroScr.x=(hero.x-camera.x+vw/2)*SC;heroScr.y=(hero.y-camera.y+vh/2)*SC;
 ctx.fillStyle=Z.bg;ctx.fillRect(-AX,-AY,AX*2,AY*2);ctx.fillStyle=Z.ground;ctx.fillRect(-AX,-AY,AX*2,AY*2);
 for(let tx=-AX;tx<AX;tx+=32)for(let ty=-AY;ty<AY;ty+=32){const shade=((Math.floor((tx+AX)/32)*7+Math.floor((ty+AY)/32)*11+zone*5+floor*3)%5);ctx.fillStyle=shade===0?"#ffffff08":shade===1?"#00000012":"#ffffff03";ctx.fillRect(tx,ty,31,31);if(shade===2){ctx.fillStyle="#00000016";ctx.fillRect(tx+8,ty+7,4,3);ctx.fillRect(tx+21,ty+22,3,4)}}
 ctx.strokeStyle="#c6ad7b18";ctx.lineWidth=2;ctx.beginPath();for(let x=-AX;x<=AX;x+=64){ctx.moveTo(x,-AY);ctx.lineTo(x,AY)}for(let y=-AY;y<=AY;y+=64){ctx.moveTo(-AX,y);ctx.lineTo(AX,y)}ctx.stroke();
 ctx.strokeStyle="#d6b77c55";ctx.lineWidth=3;ctx.strokeRect(-AX,-AY,AX*2,AY*2);
 for(const d of decor){const p=.6+Math.sin(clock*2+d.s)*.3;ctx.globalAlpha=.25*p;ctx.fillStyle=Z.tint;ctx.beginPath();ctx.arc(d.x,d.y,d.r+2,0,7);ctx.fill()}ctx.globalAlpha=1;
 for(const b of obstacles){ctx.fillStyle="#0006";ctx.beginPath();ctx.ellipse(b.x,b.y+b.r*.6,b.r*1.1,b.r*.5,0,0,7);ctx.fill();ctx.fillStyle="#151a24";ctx.strokeStyle="#323c4c";ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.stroke();ctx.fillStyle="#1d2430";ctx.beginPath();ctx.arc(b.x-b.r*.2,b.y-b.r*.2,b.r*.55,0,7);ctx.fill()}
 for(const o of objects)drawObject(o);
 for(const d of drops){const c=d.pot?"#e17d85":RC[d.item.rarity];ctx.fillStyle=c;ctx.shadowBlur=18;ctx.shadowColor=c;ctx.beginPath();ctx.arc(d.x,d.y,6+Math.sin(clock*5)*1.5,0,7);ctx.fill();ctx.shadowBlur=0}
 for(const e of enemies)if(!e.dead)drawTelegraph(e);
 for(const e of enemies)if(!e.dead)drawEnemy(e);
 for(const p of projectiles){ctx.fillStyle="#9fe8ff";ctx.fillRect(Math.round(p.x-p.r),Math.round(p.y-p.r),Math.ceil(p.r*2),Math.ceil(p.r*2))}
 for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;const s=Math.max(2,Math.round(p.r*1.5));ctx.fillRect(Math.round(p.x-s/2),Math.round(p.y-s/2),s,s)}ctx.globalAlpha=1;
 ctx.save();ctx.translate(Math.round(hero.x),Math.round(hero.y));ctx.globalAlpha=hero.invuln>0?.6+Math.sin(clock*35)*.3:1;ctx.fillStyle="#0009";ctx.fillRect(-13,10,26,6);
 drawPixelSprite(PIXEL.hero,0,Math.round(Math.sin(clock*9)*1.2),34,hero.hit>0);
 ctx.fillStyle="#e6d3a6";const sx=Math.round(aim.x*18),sy=Math.round(aim.y*18);ctx.fillRect(sx-2,sy-2,5,5);
 if(hero.attackT>0){const a=hero.attackA;ctx.globalAlpha=hero.attackT/.3;ctx.translate(Math.round(Math.cos(a)*25),Math.round(Math.sin(a)*25));ctx.rotate(a);ctx.fillStyle="#ffe39b";ctx.fillRect(-3,-25,6,50);ctx.fillStyle="#fff3c8";ctx.fillRect(-1,-30,3,14)}ctx.restore();
 ctx.font="bold 13px system-ui,sans-serif";ctx.textAlign="center";for(const f of floaters){ctx.globalAlpha=clamp(f.t/.5,0,1);ctx.fillStyle="#000";ctx.fillText(f.text,f.x+1,f.y+1);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y)}ctx.globalAlpha=1;
 ctx.restore();ctx.setTransform(DPR,0,0,DPR,0,0);
 if(S.atmo){const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.75);v.addColorStop(0,"#0000");v.addColorStop(1,"#050711aa");ctx.fillStyle=v;ctx.fillRect(0,0,W,H)}}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;clock+=dt;pollPad();if(state==="play")update(dt);draw();requestAnimationFrame(loop)}
$("continueGame").classList.toggle("hidden",!hasSave());
requestAnimationFrame(loop);
/*TEST_HOOK*/
})();
