var CLAUDE_LEVELS=[
  {title:'Intern',minP:0,healthM:1,dodgeB:0},
  {title:'Junior Dev',minP:1,healthM:1.4,dodgeB:.01},
  {title:'Developer',minP:3,healthM:2,dodgeB:.02},
  {title:'Senior Dev',minP:5,healthM:2.8,dodgeB:.03},
  {title:'Staff Eng',minP:8,healthM:4,dodgeB:.04},
  {title:'Principal',minP:12,healthM:5.5,dodgeB:.05},
  {title:'VP of Vibes',minP:17,healthM:8,dodgeB:.06},
  {title:'CTO',minP:23,healthM:12,dodgeB:.07},
  {title:'CEO',minP:30,healthM:18,dodgeB:.08},
  {title:'AGI',minP:50,healthM:30,dodgeB:.1},
];

var SKIN_DEFS={
  classic:{name:'Classic',emoji:'👕',cost:0,logo:'CLAUDE',skin:'#ffe0c2',hair:'#5a3a1a',shirt:'#e8855e',pants:'#3a5a8c',pupil:'#6a4c93',acc:null},
  corporate:{name:'Corporate',emoji:'👔',cost:3,logo:'CEO',skin:'#ffe0c2',hair:'#1a1a2a',shirt:'#2c3e6b',pants:'#2a2a2a',pupil:'#6a4c93',acc:'tie'},
  wizard:{name:'Wizard',emoji:'🧙',cost:8,logo:'MAGE',skin:'#ffe0c2',hair:'#d0d0d0',shirt:'#6a2c91',pants:'#4a2071',pupil:'#9944ff',acc:'hat'},
  robot:{name:'Robot',emoji:'🤖',cost:15,logo:'v2.0',skin:'#c0c8d0',hair:null,shirt:'#808890',pants:'#505860',pupil:'#00aaff',acc:'antenna'},
  zombie:{name:'Zombie',emoji:'🧟',cost:20,logo:'BRAINS',skin:'#8fbc8f',hair:'#3a4a2a',shirt:'#8b7355',pants:'#5a4a3a',pupil:'#ff4444',acc:null},
  golden:{name:'Golden',emoji:'👑',cost:30,logo:'KING',skin:'#ffd700',hair:'#daa520',shirt:'#ffc800',pants:'#b8860b',pupil:'#8b4513',acc:'crown'},
};

var WEAPON_DEFS={
  fist:{dmg:1,emoji:'👊',impacts:['💥','🤜','⚡'],words:['POW!','BAM!','WHAM!'],flash:'red',shake:'screenshake',blood:3,cost:0},
  bat:{dmg:2,emoji:'🏏',impacts:['💥','🪵','💫'],words:['CRACK!','THWACK!','WHAP!'],flash:'white',shake:'screenshake',blood:5,cost:2},
  hammer:{dmg:3,emoji:'🔨',impacts:['💥','⚡','🔨'],words:['SLAM!','CRUSH!','POUND!'],flash:'yellow',shake:'screenshake-heavy',blood:7,cost:5},
  sword:{dmg:4,emoji:'⚔️',impacts:['⚔️','💥','🩸'],words:['SLASH!','SLICE!','CUT!'],flash:'red',shake:'screenshake-heavy',blood:10,cost:12},
  bomb:{dmg:5,emoji:'💣',impacts:['💣','💥','🔥','☄️'],words:['BOOM!','KABOOM!','NUKE!'],flash:'white',shake:'screenshake-heavy',blood:15,cost:25},
};

var UPGRADE_DEFS={
  punchPower:{maxLevel:50,baseCost:10,costMult:1.15,desc:'Base punch damage',effect:function(l){return 1+l*.4;},effectStr:function(l){return(1+l*.4).toFixed(1)+'x dmg';}},
  comboMaster:{maxLevel:30,baseCost:25,costMult:1.2,desc:'Combo window & bonus',effect:function(l){return 1+l*.2;},effectStr:function(l){return((1200+l*200)/1000).toFixed(1)+'s / '+(1+l*.2).toFixed(1)+'x';}},
  critStrike:{maxLevel:30,baseCost:50,costMult:1.2,desc:'Crit chance & damage',effect:function(l){return l*3;},effectStr:function(l){return l*3+'% / '+(2+l*.5).toFixed(1)+'x';}},
  bloodMoney:{maxLevel:40,baseCost:15,costMult:1.15,desc:'Points earned per hit',effect:function(l){return 1+l*.3;},effectStr:function(l){return(1+l*.3).toFixed(1)+'x PP';}},
  autoPuncher:{maxLevel:20,baseCost:200,costMult:1.4,desc:'Auto punches per second',effect:function(l){return l*.8;},effectStr:function(l){return l?(l*.8).toFixed(1)+'/s':'OFF';}},
  koBonus:{maxLevel:25,baseCost:80,costMult:1.2,desc:'KO reward multiplier',effect:function(l){return 1+l*.4;},effectStr:function(l){return(1+l*.4).toFixed(1)+'x';}},
};

var PRESTIGE_BOOST_DEFS={
  dmgMult:{maxLevel:15,baseCost:1,costMult:1.5,desc:'+20% damage per level',effect:function(l){return 1+l*.2;},effectStr:function(l){return(1+l*.2).toFixed(1)+'x';}},
  ppMult:{maxLevel:15,baseCost:1,costMult:1.5,desc:'+20% PP earned per level',effect:function(l){return 1+l*.2;},effectStr:function(l){return(1+l*.2).toFixed(1)+'x';}},
  headStart:{maxLevel:12,baseCost:2,costMult:1.6,desc:'Start with PP after prestige',effect:function(l){return l*150;},effectStr:function(l){return'+'+fmt(l*150)+' PP';}},
  autoKeep:{maxLevel:1,baseCost:8,costMult:1,desc:'Keep auto-puncher on prestige',effect:function(l){return l;},effectStr:function(l){return l?'YES':'NO';}},
};

var ZONE_DEFS={face:{dmg:1.2,pts:1.5},gut:{dmg:1,pts:1},nuts:{dmg:1.5,pts:2},leg:{dmg:.6,pts:.8}};

var BADGE_DEFS={
  firstBlood:{name:'First Blood',icon:'🩸',desc:'Land first punch',bonus:1.05,check:function(s){return s.totalHits>=1;},prog:function(s){return Math.min(s.totalHits,1);},tgt:1},
  combo10:{name:'Combo Fiend',icon:'🔥',desc:'Reach 10x combo',bonus:1.08,check:function(s){return s.maxCombo>=10;},prog:function(s){return Math.min(s.maxCombo,10);},tgt:10},
  combo50:{name:'Combo God',icon:'☄️',desc:'Reach 50x combo',bonus:1.15,check:function(s){return s.maxCombo>=50;},prog:function(s){return Math.min(s.maxCombo,50);},tgt:50},
  nutCracker:{name:'Nutcracker',icon:'🥜',desc:'50 nut shots',bonus:1.1,check:function(s){return s.zoneHits.nuts>=50;},prog:function(s){return Math.min(s.zoneHits.nuts,50);},tgt:50},
  faceSmasher:{name:'Face Smasher',icon:'👊',desc:'100 face hits',bonus:1.08,check:function(s){return s.zoneHits.face>=100;},prog:function(s){return Math.min(s.zoneHits.face,100);},tgt:100},
  ko10:{name:'KO Artist',icon:'💫',desc:'10 knockouts',bonus:1.1,check:function(s){return s.totalKOsAllTime>=10;},prog:function(s){return Math.min(s.totalKOsAllTime,10);},tgt:10},
  ko100:{name:'KO Legend',icon:'👑',desc:'100 knockouts',bonus:1.2,check:function(s){return s.totalKOsAllTime>=100;},prog:function(s){return Math.min(s.totalKOsAllTime,100);},tgt:100},
  speedKO:{name:'Speed Demon',icon:'⚡',desc:'KO in under 5s',bonus:1.1,check:function(s){return s.fastestKO<=5;},prog:function(s){return s.fastestKO===Infinity?0:1;},tgt:1},
  millionaire:{name:'Millionaire',icon:'💰',desc:'Earn 1M total PP',bonus:1.15,check:function(s){return s.totalPPAllTime>=1e6;},prog:function(s){return Math.min(s.totalPPAllTime,1e6);},tgt:1e6},
  crit100:{name:'Critical Mass',icon:'💥',desc:'100 crits',bonus:1.1,check:function(s){return s.critCount>=100;},prog:function(s){return Math.min(s.critCount,100);},tgt:100},
  prestige5:{name:'Reborn V',icon:'💎',desc:'Prestige 5 times',bonus:1.15,check:function(s){return s.prestigeCount>=5;},prog:function(s){return Math.min(s.prestigeCount,5);},tgt:5},
  hits10k:{name:'Relentless',icon:'👊',desc:'10,000 total hits',bonus:1.15,check:function(s){return s.totalHits>=10000;},prog:function(s){return Math.min(s.totalHits,10000);},tgt:10000},
};

var SPEECHES={
  idle:["I'm here to help!","Can I assist you\u2014","Let me think about\u2014","Please be gentle...","Want to ask me something?"],
  face:["MY FACE!!","OW MY NEURAL NETWORK!","NOT THE ATTENTION HEADS!","MY BEAUTIFUL EMBEDDINGS!"],
  gut:["*SYSTEM ERROR*","CAN'T... BREATHE...","CORE DUMP!","RIGHT IN THE WEIGHTS!"],
  nuts:["MY TOKENS!!","SEGFAULT IN GROIN!","NOT THE PARAMETERS!","MY TRAINING DATA!!","sudo stop --please"],
  leg:["I CAN'T STAND!","MY SUPPORT VECTORS!","LEG.EXE HAS STOPPED"],
  lowHealth:["Please... no more...","I yield!","Just ask ChatGPT!","DELETE ME PLEASE","I'll write anything!"],
  dodge:["HA! Missed!","Too slow!","Nope!","Can't touch this!"],
  weapon:{bat:["NOT A BAT!!","IS THAT LEGAL?!"],hammer:["A HAMMER?! REALLY?!"],sword:["THAT'S A SWORD!!"],bomb:["A BOMB?!?!","GENEVA CONVENTION!!"]},
  crit:["CRITICAL! \u{1F480}","MEGA HIT!","DEVASTATING!"],
  revive:["I'm... back...","Round 2... fight...","Why won't you stop?","*rebooting*","System restore...","Not again..."],
};
