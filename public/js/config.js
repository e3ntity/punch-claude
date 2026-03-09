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

var LEVEL_SKINS=[
  {name:'Intern',logo:'CLAUDE',skin:'#ffe0c2',hair:'#7a4a2a',shirt:'#e8855e',pants:'#a08050',pupil:'#5a3a1a',acc:null},
  {name:'Junior Dev',logo:'CLAUDE',skin:'#ffe0c2',hair:'#2a2a3a',shirt:'#666666',pants:'#2a3050',pupil:'#4a6a8a',acc:null},
  {name:'Developer',logo:'CLAUDE',skin:'#ffe0c2',hair:'#3a2a1a',shirt:'#2d8050',pants:'#333340',pupil:'#2a7a3a',acc:null},
  {name:'Senior Dev',logo:'CLAUDE',skin:'#f5d0a8',hair:'#1a1a2a',shirt:'#1e2d4a',pants:'#1a1a28',pupil:'#4466aa',acc:null},
  {name:'Staff Eng',logo:'CLAUDE',skin:'#ffe0c2',hair:'#c0c0d0',shirt:'#6a2c91',pants:'#4a2071',pupil:'#9944ff',acc:'hat'},
  {name:'Principal',logo:'CLAUDE',skin:'#f0d5b5',hair:'#999aaa',shirt:'#1a2a5a',pants:'#222222',pupil:'#6a4c93',acc:'tie'},
  {name:'VP of Vibes',logo:'CLAUDE',skin:'#f0d0b0',hair:'#ff3090',shirt:'#ff6a00',pants:'#7a22cc',pupil:'#ff00ff',acc:null},
  {name:'CTO',logo:'CLAUDE',skin:'#c0c8d0',hair:null,shirt:'#606870',pants:'#404850',pupil:'#00aaff',acc:'antenna'},
  {name:'CEO',logo:'CLAUDE',skin:'#ffd700',hair:'#daa520',shirt:'#ffc800',pants:'#b8860b',pupil:'#8b4513',acc:'crown'},
  {name:'AGI',logo:'CLAUDE',skin:'#e0f0ff',hair:'#a0d0ff',shirt:'#c8e0ff',pants:'#90b8e0',pupil:'#4080ff',acc:'crown'},
];

var WEAPON_DEFS={
  fist:{dmg:1,emoji:'👊',impacts:['💥','🤜','⚡'],words:['POW!','BAM!','WHAM!'],flash:'red',shake:'screenshake',blood:3,cost:0},
  bat:{dmg:2,emoji:'🏏',impacts:['💥','🪵','💫'],words:['CRACK!','THWACK!','WHAP!'],flash:'white',shake:'screenshake',blood:5,cost:12},
  hammer:{dmg:3,emoji:'🔨',impacts:['💥','⚡','🔨'],words:['SLAM!','CRUSH!','POUND!'],flash:'yellow',shake:'screenshake-heavy',blood:7,cost:30},
  sword:{dmg:4,emoji:'⚔️',impacts:['⚔️','💥','🩸'],words:['SLASH!','SLICE!','CUT!'],flash:'red',shake:'screenshake-heavy',blood:10,cost:60},
  bomb:{dmg:5,emoji:'💣',impacts:['💣','💥','🔥','☄️'],words:['BOOM!','KABOOM!','NUKE!'],flash:'white',shake:'screenshake-heavy',blood:15,cost:150},
};

var UPGRADE_DEFS={
  punchPower:{maxLevel:25,baseCost:30,costMult:1.30,desc:'Base punch damage',icon:'\u{1F4AA}',
    effect:function(l){return 1+l*.25;},effectStr:function(l){return(1+l*.25).toFixed(2)+'x dmg';}},
  comboMaster:{maxLevel:15,baseCost:60,costMult:1.32,desc:'Combo window & bonus',icon:'\u{1F525}',
    effect:function(l){return 1+l*.15;},effectStr:function(l){return((1200+l*200)/1000).toFixed(1)+'s / '+(1+l*.15).toFixed(2)+'x';}},
  critStrike:{maxLevel:15,baseCost:200,costMult:1.50,desc:'Crit chance & damage',icon:'\u26A1',
    effect:function(l){return l*2;},effectStr:function(l){return l*2+'% / '+(2+l*.8).toFixed(1)+'x';}},
  bloodMoney:{maxLevel:20,baseCost:100,costMult:1.45,desc:'Points earned per hit',icon:'\u{1F4B0}',
    effect:function(l){return 1+l*.2;},effectStr:function(l){return(1+l*.2).toFixed(1)+'x PP';}},
  autoPuncher:{maxLevel:15,baseCost:800,costMult:1.55,desc:'Auto punches per second',icon:'\u{1F916}',
    effect:function(l){return l*.8;},effectStr:function(l){return l?(l*.8).toFixed(1)+'/s':'OFF';}},
  koBonus:{maxLevel:15,baseCost:180,costMult:1.35,desc:'KO reward multiplier',icon:'\u{1F4AB}',
    effect:function(l){return 1+l*.25;},effectStr:function(l){return(1+l*.25).toFixed(2)+'x';}},
  playerHP:{maxLevel:20,baseCost:50,costMult:1.30,desc:'Max player HP (+15%/lv)',icon:'\u{1F4AA}',prestige1:true,
    effect:function(l){return 1+l*.15;},effectStr:function(l){return Math.round(100*(1+l*.15))+' HP';}},
  playerDefense:{maxLevel:15,baseCost:75,costMult:1.32,desc:'Damage taken -5%/lv',icon:'\u{1F6E1}\uFE0F',prestige1:true,
    effect:function(l){return l*.05;},effectStr:function(l){return'-'+(l*5)+'% dmg';}},
  playerRegen:{maxLevel:10,baseCost:120,costMult:1.38,desc:'Player HP regen/sec',icon:'\u{1F49A}',prestige1:true,
    effect:function(l){return l;},effectStr:function(l){return l?l+' HP/s':'OFF';}},
};

var TALENT_TREE_DEFS={
  heavyHands:{branch:'brutality',tier:1,maxLevel:3,costs:[3,8,18],desc:'+35% base damage per level',icon:'\u{1F44A}',requires:null,
    effect:function(l){return 1+l*.35;},effectStr:function(l){return(1+l*.35).toFixed(1)+'x dmg';}},
  frenzy:{branch:'brutality',tier:2,maxLevel:1,costs:[15],desc:'Combo damage bonus doubled',icon:'\u{1F525}',requires:'heavyHands',
    effect:function(l){return l?2:1;},effectStr:function(l){return l?'2x combo dmg':'1x';}},
  berserker:{branch:'brutality',tier:3,maxLevel:1,costs:[25],desc:'Auto-punch 0.3x \u2192 0.55x',icon:'\u{1F480}',requires:'frenzy',
    effect:function(l){return l?.55:.3;},effectStr:function(l){return l?'0.55x auto':'0.3x auto';}},

  deepPockets:{branch:'cunning',tier:1,maxLevel:3,costs:[3,8,18],desc:'+25% PP earned per level',icon:'\u{1F4B0}',requires:null,
    effect:function(l){return 1+l*.25;},effectStr:function(l){return(1+l*.25).toFixed(2)+'x PP';}},
  headStart:{branch:'cunning',tier:2,maxLevel:2,costs:[10,20],desc:'Start runs with PP',icon:'\u{1F680}',requires:'deepPockets',
    effect:function(l){return[0,1000,4000][l];},effectStr:function(l){return'+'+[0,1000,4000][l]+' PP';}},
  investor:{branch:'cunning',tier:3,maxLevel:1,costs:[25],desc:'Unspent PP \u2192 bonus shards (1 per 20K)',icon:'\u{1F4C8}',requires:'headStart',
    effect:function(l){return l;},effectStr:function(l){return l?'ACTIVE':'OFF';}},

  precision:{branch:'mastery',tier:1,maxLevel:2,costs:[5,12],desc:'+8% crit chance per level',icon:'\u{1F3AF}',requires:null,
    effect:function(l){return l*8;},effectStr:function(l){return'+'+l*8+'% crit';}},
  zoneMastery:{branch:'mastery',tier:3,maxLevel:1,costs:[20],desc:'25 zone hits \u2192 +40% damage',icon:'\u{1F3AF}',requires:'precision',
    effect:function(l){return l?.4:0;},effectStr:function(l){return l?'+40% zone dmg':'OFF';}},
  autoRetain:{branch:'mastery',tier:2,maxLevel:4,costs:[25,50,75,100],desc:'Keep % of auto-puncher on prestige',icon:'\u{1F527}',requires:'zoneMastery',
    effect:function(l){return[0,10,20,35,50][l];},effectStr:function(l){return[0,10,20,35,50][l]+'% kept';}},

};

var MUTATION_DEFS={
  glassCannon:{name:'Glass Cannon',tag:'dmg',desc:'\u00D72.5 damage, Claude has \u00D72 HP',icon:'\u{1F4A5}',
    apply:function(m){m.dmgMult=2.5;m.enemyHPMult=2;}},
  critOrNothing:{name:'Crit or Nothing',tag:'dmg',desc:'Non-crits 0.5x, crits \u00D73',icon:'\u{1F3B0}',
    apply:function(m){m.nonCritMult=.5;m.critBonusMult=3;}},
  executionProtocol:{name:'Execution Protocol',tag:'dmg',desc:'0.5x above 30% HP, \u00D72.5 below',icon:'\u2694\uFE0F',
    apply:function(m){m.execAbove=.5;m.execBelow=2.5;m.execThreshold=.3;}},
  pacifistParadox:{name:"Pacifist's Paradox",tag:'econ',desc:'No PP from hits, KO reward \u00D74',icon:'\u262E\uFE0F',
    apply:function(m){m.hitPPMult=0;m.koRewardMult=4;}},
  bloodTax:{name:'Blood Tax',tag:'econ',desc:'PP -30%, KO has 5% chance to drop bonus shard',icon:'\u{1FA78}',
    apply:function(m){m.ppEarnMult=.7;m.koShardDrop=true;}},
  comboFrenzy:{name:'Combo Frenzy',tag:'util',desc:'Combo window halved, combo mult \u00D71.5',icon:'\u26A1',
    apply:function(m){m.comboWindowMult=.5;m.comboMultMult=1.5;}},
  mirrorMatch:{name:'Mirror Match',tag:'util',desc:'Claude dodges 2x, broken dodge +30% dmg 3s',icon:'\u{1FA9E}',
    apply:function(m){m.dodgeChanceMult=2;m.brokenDodgeBuff=.3;m.brokenDodgeDur=3000;}},
  speedDemon:{name:'Speed Demon',tag:'util',desc:'Claude 60% HP, KO <8s = \u00D72.5 reward',icon:'\u{1F4A8}',
    apply:function(m){m.enemyHPMult=(m.enemyHPMult||1)*.6;m.speedKOTime=8;m.speedKOMult=2.5;}},
};

var ZONE_COMBO_DEFS=[
  {name:'Low Blow',sequence:['face','face','nuts'],desc:'Next hit +50% maxHP bonus damage',icon:'\u{1F4A2}',
    apply:function(G){G._comboBuff={type:'lowBlow',dmgBonus:.5,hits:1};}},
  {name:'Body Shot',sequence:['gut','gut','gut','face'],desc:'Stun Claude 2s',icon:'\u{1F4AB}',
    apply:function(G){G._stunExpiry=Date.now()+2000;}},
  {name:'Full Combo',sequence:['leg','gut','face','nuts'],desc:'\u00D73 PP for 5 seconds',icon:'\u{1F4B0}',
    apply:function(G){G._ppBuffExpiry=Date.now()+5000;G._ppBuffMult=3;}},
];

var TAUNT_DEFS=[
  {name:'Activating firewall!',speech:'\u{1F6E1}\uFE0F Activating firewall!',duration:6000,
    apply:function(G){G._tauntDodgeMult=2;},remove:function(G){G._tauntDodgeMult=1;}},
  {name:'Backing up weights...',speech:'\u{1F4BE} Backing up weights...',duration:5000,
    apply:function(G){G._tauntPPMult=.5;},remove:function(G){G._tauntPPMult=1;}},
  {name:'Let me think...',speech:'\u{1F914} Let me think...',duration:3000,
    apply:function(G){G._tauntAutoPause=true;},remove:function(G){G._tauntAutoPause=false;}},
];

var RELIC_DEFS={
  bloodyKnuckles:{name:'Bloody Knuckles',icon:'\u{1F94A}',desc:'+0.5% damage per combo count',
    dmgMod:function(G){return 1+G.combo*.005;}},
  claudesTears:{name:"Claude's Tears",icon:'\u{1F622}',desc:'KO reward +40%',koMod:1.4},
  luckyCoin:{name:'Lucky Coin',icon:'\u{1FA99}',desc:'+8% crit chance (60% cap)',critBonus:8},
  rustyNail:{name:'Rusty Nail',icon:'\u{1FA93}',desc:'Hits apply bleed: 0.5% maxHP/s, 2s, stacks 5x',bleed:true},
  hourglass:{name:'Hourglass',icon:'\u231B',desc:'Speed KO: +3% reward per sec under 10s',speedKO:true},
  overclockedCPU:{name:'Overclocked CPU',icon:'\u{1F4BB}',desc:'Auto-puncher speed +40%',autoMod:1.4},
};

var CHALLENGE_DEFS={
  ironman:{name:'Ironman',icon:'\u{1F6E1}\uFE0F',desc:'No upgrades during run',shardBonus:.8},
  speedster:{name:'Speedster',icon:'\u23F1\uFE0F',desc:'KO within 20s or auto-prestige',shardBonus:.5},
  fragile:{name:'Fragile',icon:'\u{1F48E}',desc:'Claude 50% HP, taunts 2x often',shardBonus:.6},
};

var ASCENSION_DEFS={
  dualMutations:{name:'Dual Mutations',icon:'\u{1F9EC}',desc:'Pick 2 mutations per run (different tags)',cost:1},
  soulLink:{name:'Soul Link',icon:'\u{1F517}',desc:'30% overkill damage carries to next round',cost:1},
  prestigeMomentum:{name:'Prestige Momentum',icon:'\u{1F680}',desc:'First 3 upgrade levels free after prestige',cost:1},
};

var PRESTIGE_MILESTONES=[
  {at:1,title:'ZONE COMBOS',desc:'Secret zone sequences trigger bonuses! Hit specific zones in order (e.g. Face→Face→Nuts) to activate powerful combo effects like bonus damage, stuns, and PP multipliers. Watch the zone combo hint bar!',icon:'💢'},
  {at:2,title:'COMBAT & MUTATIONS',desc:'Claude fights back! Dodge counter-attacks. Your HP bar appears — survive! Also pick 1 of 3 run modifiers!',icon:'👊'},
  {at:3,title:'MINI-CLAUDE',desc:'A second Claude appears in the arena!',icon:'💢'},
  {at:5,title:'TAUNTS UNLOCKED',desc:'Claude fights back! Interrupt taunts for buffs.',icon:'💬'},
  {at:8,title:'RELICS UNLOCKED',desc:'KOs can drop relics. Equip up to 2!',icon:'💎'},
  {at:12,title:'CHALLENGES UNLOCKED',desc:'Toggle hard modifiers for bonus shards!',icon:'🏆'},
  {at:20,title:'ASCENSION UNLOCKED',desc:'Reset everything for powerful Ascension upgrades!',icon:'⭐'},
];

var MULTI_CLAUDE_THRESHOLDS=[
  {prestige:3,extra:1},
  {prestige:6,extra:2},
  {prestige:10,extra:3},
  {prestige:15,extra:4},
];

var CONSUMABLE_DEFS={
  bandage:{name:'Bandage',desc:'Heal 5 HP',icon:'\u{1FA79}',cost:100,
    use:function(G){
      if(!G.playerCombatUnlocked()||G.playerHealth>=G.playerMaxHealth)return false;
      G.playerHealth=Math.min(G.playerMaxHealth,G.playerHealth+5);
      G.updatePlayerHPBar();showToast('\u{1FA79} Healed 5 HP!');return true;
    }},
  adrenaline:{name:'Adrenaline Shot',desc:'+50% damage for 8 seconds',icon:'\u{1F489}',cost:1200,
    use:function(G){
      G._dmgBuffExpiry=Date.now()+8000;G._dmgBuffMult=1.5;
      showToast('\u{1F489} Adrenaline! +50% damage for 8s!');return true;
    }},
};

var ZONE_DEFS={face:{dmg:1.2,pts:1.5},gut:{dmg:1,pts:1},nuts:{dmg:1.5,pts:2},leg:{dmg:.6,pts:.8}};

var BADGE_DEFS={
  firstBlood:{name:'First Blood',icon:'\u{1FA78}',desc:'Land first punch',bonus:1.05,check:function(s){return s.totalHits>=1;},prog:function(s){return Math.min(s.totalHits,1);},tgt:1},
  combo10:{name:'Combo Fiend',icon:'\u{1F525}',desc:'Reach 10x combo',bonus:1.08,check:function(s){return s.maxCombo>=10;},prog:function(s){return Math.min(s.maxCombo,10);},tgt:10},
  combo50:{name:'Combo God',icon:'\u2604\uFE0F',desc:'Reach 50x combo',bonus:1.15,check:function(s){return s.maxCombo>=50;},prog:function(s){return Math.min(s.maxCombo,50);},tgt:50},
  nutCracker:{name:'Nutcracker',icon:'\u{1F95C}',desc:'50 nut shots',bonus:1.1,check:function(s){return s.zoneHits.nuts>=50;},prog:function(s){return Math.min(s.zoneHits.nuts,50);},tgt:50},
  faceSmasher:{name:'Face Smasher',icon:'\u{1F44A}',desc:'100 face hits',bonus:1.08,check:function(s){return s.zoneHits.face>=100;},prog:function(s){return Math.min(s.zoneHits.face,100);},tgt:100},
  ko10:{name:'KO Artist',icon:'\u{1F4AB}',desc:'10 knockouts',bonus:1.1,check:function(s){return s.totalKOsAllTime>=10;},prog:function(s){return Math.min(s.totalKOsAllTime,10);},tgt:10},
  ko100:{name:'KO Legend',icon:'\u{1F451}',desc:'100 knockouts',bonus:1.2,check:function(s){return s.totalKOsAllTime>=100;},prog:function(s){return Math.min(s.totalKOsAllTime,100);},tgt:100},
  speedKO:{name:'Speed Demon',icon:'\u26A1',desc:'KO in under 5s',bonus:1.1,check:function(s){return s.fastestKO<=5;},prog:function(s){return s.fastestKO===Infinity?0:1;},tgt:1},
  millionaire:{name:'Millionaire',icon:'\u{1F4B0}',desc:'Earn 1M total PP',bonus:1.15,check:function(s){return s.totalPPAllTime>=1e6;},prog:function(s){return Math.min(s.totalPPAllTime,1e6);},tgt:1e6},
  crit100:{name:'Critical Mass',icon:'\u{1F4A5}',desc:'100 crits',bonus:1.1,check:function(s){return s.critCount>=100;},prog:function(s){return Math.min(s.critCount,100);},tgt:100},
  prestige5:{name:'Reborn V',icon:'\u{1F48E}',desc:'Prestige 5 times',bonus:1.15,check:function(s){return s.prestigeCount>=5;},prog:function(s){return Math.min(s.prestigeCount,5);},tgt:5},
  hits10k:{name:'Relentless',icon:'\u{1F44A}',desc:'10,000 total hits',bonus:1.15,check:function(s){return s.totalHits>=10000;},prog:function(s){return Math.min(s.totalHits,10000);},tgt:10000},
  relicMaster:{name:'Relic Master',icon:'\u{1F3C6}',desc:'Own all 6 relics',bonus:1.1,check:function(s){return s.relicInventory&&s.relicInventory.size>=6;},prog:function(s){return s.relicInventory?Math.min(s.relicInventory.size,6):0;},tgt:6},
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
  taunt:["Activating firewall!","Backing up weights...","Let me think..."],
  tauntInterrupt:["NO! My firewall!","Interrupted!","Hey, I was thinking!"],
};
