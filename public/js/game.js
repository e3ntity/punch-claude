var G={
  pp:0,ds:0,totalPPEarned:0,totalPPAllTime:0,
  health:100,maxHealth:100,combo:0,maxCombo:0,lastPunchTime:0,
  isHit:false,isDodging:false,isKO:false,
  currentWeapon:'fist',currentSkin:'classic',
  totalHits:0,totalKOs:0,totalKOsAllTime:0,prestigeCount:0,
  round:1,nosebleedLevel:0,
  zoneHits:{face:0,gut:0,nuts:0,leg:0},
  fastestKO:Infinity,roundStartTime:0,weaponsUsed:new Set(),critCount:0,

  claudeLevels:CLAUDE_LEVELS,
  skinDefs:SKIN_DEFS,
  weaponDefs:WEAPON_DEFS,
  zoneDefs:ZONE_DEFS,
  badges:BADGE_DEFS,
  speeches:SPEECHES,
  unlockedSkins:new Set(['classic']),
  unlockedWeapons:new Set(['fist']),
  earnedBadges:new Set(),

  upgrades:{},
  prestigeBoosts:{},

  _initUpgrades:function(){
    for(var k in UPGRADE_DEFS){
      var d=UPGRADE_DEFS[k];
      this.upgrades[k]={level:0,maxLevel:d.maxLevel,baseCost:d.baseCost,costMult:d.costMult,desc:d.desc,effect:d.effect,effectStr:d.effectStr};
    }
    for(var k in PRESTIGE_BOOST_DEFS){
      var d=PRESTIGE_BOOST_DEFS[k];
      this.prestigeBoosts[k]={level:0,maxLevel:d.maxLevel,baseCost:d.baseCost,costMult:d.costMult,desc:d.desc,effect:d.effect,effectStr:d.effectStr};
    }
  },

  getClaudeLevel:function(){var lv=this.claudeLevels[0];for(var i=0;i<this.claudeLevels.length;i++){var l=this.claudeLevels[i];if(this.prestigeCount>=l.minP)lv=l;}return lv;},
  getNextClaudeLevel:function(){for(var i=0;i<this.claudeLevels.length;i++){var l=this.claudeLevels[i];if(this.prestigeCount<l.minP)return l;}return null;},

  getCost:function(u){return Math.floor(u.baseCost*Math.pow(u.costMult,u.level));},
  pEff:function(k){return this.prestigeBoosts[k].effect(this.prestigeBoosts[k].level);},
  getBadgeMult:function(){var m=1;for(var id in this.badges)if(this.earnedBadges.has(id))m*=this.badges[id].bonus;return m;},
  getComboWindow:function(){return 1200+this.upgrades.comboMaster.level*200;},
  getCritChance:function(){return this.upgrades.critStrike.level*3;},
  getCritDmg:function(){return 2+this.upgrades.critStrike.level*.5;},
  getAutoRate:function(){return this.upgrades.autoPuncher.effect(this.upgrades.autoPuncher.level);},
  getPunchDmg:function(wD,zM){return 4*wD*zM*this.upgrades.punchPower.effect(this.upgrades.punchPower.level)*this.pEff('dmgMult')*this.getBadgeMult();},
  getPPMult:function(){return this.upgrades.bloodMoney.effect(this.upgrades.bloodMoney.level)*this.upgrades.comboMaster.effect(this.upgrades.comboMaster.level)*this.pEff('ppMult')*this.getBadgeMult();},
  getKOReward:function(){var base=50+this.round*30+Math.pow(this.round,1.4)*10;var hpScale=this.getClaudeLevel().healthM*(1+this.prestigeCount*.2);return Math.round(base*this.upgrades.koBonus.effect(this.upgrades.koBonus.level)*this.pEff('ppMult')*Math.sqrt(hpScale));},
  getPrestigeShards:function(){if(this.totalKOs<5)return 0;return Math.max(1,Math.floor(Math.sqrt(this.totalPPEarned/1000)+this.totalKOs*.4));},
  setMaxHealth:function(){this.maxHealth=(100+(this.round-1)*30+Math.pow(this.round,1.5)*5)*this.getClaudeLevel().healthM*(1+this.prestigeCount*.2);},

  init:function(){
    this._initUpgrades();
    this.loadGame();
    this.applySkin(this.currentSkin);
    this.buildWeaponBar();this.buildShop();this.buildPrestige();this.buildBadges();this.updateStats();this.updateHUD();
    this.startAutoLoop();this.initBloodCanvas();this.setupEvents();
    this.setMaxHealth();this.health=this.maxHealth;this.roundStartTime=Date.now();
    setCursor(this.weaponDefs[this.currentWeapon].emoji);
    setTimeout(function(){showSpeech("Hello! I'm here to help\u2014");},800);
    setInterval(function(){G.saveGame();},10000);
    setInterval(function(){G.refreshShopCards();G.checkBadges();},500);
    window.addEventListener('beforeunload',function(){G.saveGame();});
  },

  applySkin:function(key){
    var s=this.skinDefs[key];if(!s)return;this.currentSkin=key;
    var b=DOM.claudeBody;
    b.style.setProperty('--c-skin',s.skin);b.style.setProperty('--c-skin-d',darken(s.skin,25));b.style.setProperty('--c-skin-b',darken(s.skin,50));
    b.style.setProperty('--c-shirt',s.shirt);b.style.setProperty('--c-shirt-d',darken(s.shirt,20));b.style.setProperty('--c-shirt-b',darken(s.shirt,45));
    b.style.setProperty('--c-pants',s.pants);b.style.setProperty('--c-pants-d',darken(s.pants,20));b.style.setProperty('--c-pants-b',darken(s.pants,40));
    b.style.setProperty('--c-pupil',s.pupil);b.style.setProperty('--c-pupil-d',darken(s.pupil,40));
    if(s.hair){b.style.setProperty('--c-hair',s.hair);DOM.hair.style.display='';}else DOM.hair.style.display='none';
    DOM.shirtLogo.textContent=s.logo;
    DOM.accHat.style.display=s.acc==='hat'?'block':'none';
    DOM.accTie.style.display=s.acc==='tie'?'block':'none';
    DOM.accCrown.style.display=s.acc==='crown'?'block':'none';
    DOM.accAntenna.style.display=s.acc==='antenna'?'block':'none';
  },

  punch:function(e,zone,isAuto){
    if(typeof isAuto==='undefined')isAuto=false;
    if(this.isKO)return;if(!isAuto&&(this.isHit||this.isDodging))return;
    if(!isAuto&&this.tryDodge()){this.combo=0;DOM.combo.textContent='';return;}
    this.isHit=true;this.totalHits++;
    var now=Date.now(),w=this.weaponDefs[this.currentWeapon],z=this.zoneDefs[zone];
    this.zoneHits[zone]++;this.weaponsUsed.add(this.currentWeapon);
    if(now-this.lastPunchTime<this.getComboWindow())this.combo++;else this.combo=1;
    this.lastPunchTime=now;if(this.combo>this.maxCombo)this.maxCombo=this.combo;
    var isCrit=Math.random()*100<this.getCritChance();if(isCrit)this.critCount++;
    var critMult=isCrit?this.getCritDmg():1;
    var dmg=this.getPunchDmg(w.dmg,z.dmg)*critMult;if(isAuto)dmg*=.3;
    dmg+=Math.min(this.combo*1.2,20);
    this.health=Math.max(0,this.health-dmg);
    DOM.healthFill.style.width=(this.health/this.maxHealth*100)+'%';
    DOM.healthFill.style.background=this.health<this.maxHealth*.25?'linear-gradient(90deg,#f00,#f33)':this.health<this.maxHealth*.5?'linear-gradient(90deg,#f40,#f84)':'';
    var pts=Math.round(10*this.combo*w.dmg*z.pts*this.getPPMult()*critMult);
    this.pp+=pts;this.totalPPEarned+=pts;this.totalPPAllTime+=pts;
    var rect=DOM.claudeBody.getBoundingClientRect();
    var cx=e?e.clientX:rect.left+rect.width*(.3+Math.random()*.4);
    var cy=e?e.clientY:rect.top+rect.height*(.1+Math.random()*.7);
    if(!isAuto||Math.random()<.3){
      spawnImpact(cx,cy,rnd(w.impacts));
      spawnFloat(cx+rng(-25,25),cy-25,rnd(w.words),isCrit?'#ff00ff':this.combo>3?'#ff4444':'#ffdd00',isCrit?'48px':null);
      if(isCrit)spawnFloat(cx-40,cy-55,'CRIT!','#ff00ff','28px');
    }
    spawnFloat(cx+50,cy,'+'+fmt(pts),'#00ffaa','14px');
    spawnBlood(cx,cy,(isAuto?2:w.blood)+(isCrit?5:0)+(zone==='face'?3:0),w.dmg*(isCrit?1.5:.6));
    if(zone==='face')this.nosebleedLevel+=w.dmg*(isCrit?2:1);
    if(!isAuto){screenFlash(w.flash);doShake(w.shake);}
    updateInjuries(this);
    if(!isAuto||Math.random()<.15){DOM.claude.classList.remove('hit','hit-hard');void DOM.claude.offsetWidth;DOM.claude.classList.add(w.dmg>=3?'hit-hard':'hit');}
    setPainFace(this.health<this.maxHealth*.3?2:1);
    if(this.health<this.maxHealth*.3)DOM.dizzyStars.classList.add('show');
    if(!isAuto||Math.random()<.1){
      var pool;if(isCrit)pool=this.speeches.crit;
      else if(this.health<this.maxHealth*.2)pool=this.speeches.lowHealth;
      else if(w.dmg>=2&&this.speeches.weapon[this.currentWeapon]&&Math.random()<.35)pool=this.speeches.weapon[this.currentWeapon];
      else pool=this.speeches[zone];showSpeech(rnd(pool));
    }
    if(this.combo>1){DOM.combo.textContent=this.combo+'x COMBO!';DOM.combo.style.transform='scale(1.25)';setTimeout(function(){DOM.combo.style.transform='';},120);}else DOM.combo.textContent='';
    this.updateHUD();
    var self=this;
    setTimeout(function(){self.isHit=false;DOM.claude.classList.remove('hit','hit-hard');if(self.health>self.maxHealth*.3)setPainFace(0);},isAuto?100:300);
    if(this.health<=0)setTimeout(function(){G.triggerKO();},300);
  },

  tryDodge:function(){
    var cl=this.getClaudeLevel(),w=this.weaponDefs[this.currentWeapon];
    if(this.health<this.maxHealth*.4||w.dmg>=3)return false;
    var chance=Math.max(.02,.18-this.combo*.025)+cl.dodgeB;if(w.dmg===2)chance*=.35;
    if(Math.random()<chance){
      this.isDodging=true;var dir=Math.random()<.5?'left':'right';
      DOM.claude.classList.add('dodge-'+dir);showSpeech(rnd(this.speeches.dodge));
      DOM.armL.classList.add('guard');DOM.armR.classList.add('guard');
      var self=this;
      setTimeout(function(){DOM.claude.classList.remove('dodge-left','dodge-right');DOM.armL.classList.remove('guard');DOM.armR.classList.remove('guard');self.isDodging=false;},500);
      return true;
    }return false;
  },

  triggerKO:function(){
    this.isKO=true;this.totalKOs++;this.totalKOsAllTime++;
    var elapsed=(Date.now()-this.roundStartTime)/1000;
    if(elapsed<this.fastestKO)this.fastestKO=elapsed;
    setPainFace(2);DOM.dizzyStars.classList.add('show');
    DOM.claude.classList.add('ko-fall');showSpeech("\u{1F480}");
    var rect=DOM.claudeBody.getBoundingClientRect();
    spawnBlood(rect.left+rect.width/2,rect.top+rect.height/2,25,2);
    var reward=this.getKOReward();
    this.pp+=reward;this.totalPPEarned+=reward;this.totalPPAllTime+=reward;
    var ko=document.createElement('div');ko.className='ko-flash';ko.textContent='K.O.!';
    document.body.appendChild(ko);setTimeout(function(){ko.remove();},1200);
    var rw=document.createElement('div');rw.className='ko-reward-float';rw.textContent='+'+fmt(reward)+' \u{1F44A} KO BONUS';
    document.body.appendChild(rw);setTimeout(function(){rw.remove();},1500);
    this.updateHUD();this.checkBadges();
    setTimeout(function(){G.nextRound();},1500);
  },

  nextRound:function(){
    this.round++;this.setMaxHealth();this.health=this.maxHealth;
    this.combo=0;this.nosebleedLevel=0;this.weaponsUsed=new Set();
    this.isHit=false;this.isDodging=false;this.isKO=false;this.roundStartTime=Date.now();
    DOM.claude.classList.remove('ko-fall');DOM.claude.classList.add('ko-rise');
    setTimeout(function(){DOM.claude.classList.remove('ko-rise');},500);
    DOM.healthFill.style.width='100%';DOM.healthFill.style.background='';DOM.combo.textContent='';
    setPainFace(0);DOM.dizzyStars.classList.remove('show');
    DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
    this.updateHUD();this.updateStats();
    setTimeout(function(){showSpeech(rnd(G.speeches.revive));},400);
  },

  prestige:function(){
    var shards=this.getPrestigeShards();if(shards<=0)return;
    this.ds+=shards;this.prestigeCount++;
    this.pp=this.pEff('headStart');this.totalPPEarned=0;this.round=1;this.totalKOs=0;this.totalHits=0;
    this.maxCombo=0;this.combo=0;this.health=100;this.maxHealth=100;this.nosebleedLevel=0;
    this.zoneHits={face:0,gut:0,nuts:0,leg:0};this.critCount=0;this.fastestKO=Infinity;this.weaponsUsed=new Set();
    for(var k in this.upgrades){if(k==='autoPuncher'&&this.pEff('autoKeep'))continue;this.upgrades[k].level=0;}
    this.isKO=false;this.isHit=false;this.isDodging=false;
    DOM.claude.classList.remove('ko-fall','ko-rise');
    DOM.healthFill.style.width='100%';DOM.healthFill.style.background='';
    setPainFace(0);DOM.dizzyStars.classList.remove('show');
    DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
    this.setMaxHealth();this.health=this.maxHealth;
    this.buildWeaponBar();this.buildShop();this.buildPrestige();this.updateHUD();this.updateStats();
    setCursor(this.weaponDefs[this.currentWeapon].emoji);
    showToast('PRESTIGE! +'+shards+' \u{1F48E} \u2014 Claude is now '+this.getClaudeLevel().title+'!');
    showSpeech("Oh no... I leveled up but at what cost...");
    this.roundStartTime=Date.now();this.saveGame();
  },

  buyUpgrade:function(k){var u=this.upgrades[k];if(!u||u.level>=u.maxLevel)return;var c=this.getCost(u);if(this.pp<c)return;this.pp-=c;u.level++;this.buildShop();this.updateHUD();},
  buyPrestigeBoost:function(k){var u=this.prestigeBoosts[k];if(!u||u.level>=u.maxLevel)return;var c=this.getCost(u);if(this.ds<c)return;this.ds-=c;u.level++;this.buildPrestige();this.updateHUD();},
  buyWeapon:function(k){if(this.unlockedWeapons.has(k))return;var w=this.weaponDefs[k];if(this.ds<w.cost)return;this.ds-=w.cost;this.unlockedWeapons.add(k);this.buildWeaponBar();this.buildPrestige();this.updateHUD();showToast('Unlocked '+w.emoji+' '+k.toUpperCase()+'!');},
  buySkin:function(k){if(this.unlockedSkins.has(k)){this.applySkin(k);this.buildPrestige();return;}var s=this.skinDefs[k];if(this.ds<s.cost)return;this.ds-=s.cost;this.unlockedSkins.add(k);this.applySkin(k);this.buildPrestige();this.updateHUD();showToast('Unlocked '+s.emoji+' '+s.name+' skin!');},

  startAutoLoop:function(){var last=0;var self=this;var loop=function(ts){requestAnimationFrame(loop);var rate=self.getAutoRate();if(rate<=0||self.isKO){DOM.autoIndicator.classList.remove('show');return;}DOM.autoIndicator.classList.add('show');if(ts-last>=1000/rate){last=ts;self.punch(null,rnd(['face','gut','nuts','leg']),true);}};requestAnimationFrame(loop);},

  checkBadges:function(){for(var id in this.badges){if(this.earnedBadges.has(id))continue;var b=this.badges[id];if(b.check(this)){this.earnedBadges.add(id);showBadgePopup(b);}}this.buildBadges();},

  updateHUD:function(){
    DOM.ppDisplay.textContent=fmt(this.pp);DOM.dsDisplay.textContent=fmt(this.ds);
    var rate=this.getAutoRate();var dps=$('dpsDisplay');
    if(rate>0){dps.style.display='';dps.textContent='\u26A1 '+rate.toFixed(1)+'/s';}else dps.style.display='none';
    DOM.koCounter.textContent='ROUND '+this.round+' | KOs: '+this.totalKOsAllTime;
    DOM.claudeTitle.textContent=this.getClaudeLevel().title.toUpperCase()+' CLAUDE';
  },

  buildWeaponBar:function(){
    var bar=$('weaponBar');bar.innerHTML='';var keys='12345'.split('');var i=0;
    for(var wk in this.weaponDefs){
      var wd=this.weaponDefs[wk];
      var unlocked=this.unlockedWeapons.has(wk);
      var btn=document.createElement('div');
      btn.className='weapon-btn'+(this.currentWeapon===wk?' active':'')+(!unlocked?' locked':'');
      btn.innerHTML='<span class="emoji">'+wd.emoji+'</span><span class="key-hint">'+keys[i]+'</span>'+(!unlocked?'<span class="lock-icon">\u{1F512}</span>':'');
      if(unlocked)(function(wk,wd,btn){btn.addEventListener('click',function(){bar.querySelectorAll('.weapon-btn').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');G.currentWeapon=wk;setCursor(wd.emoji);});})(wk,wd,btn);
      bar.appendChild(btn);i++;
    }
  },

  buildShop:function(){
    var p=$('page-shop');
    var icons={punchPower:'\u{1F4AA}',comboMaster:'\u{1F525}',critStrike:'\u26A1',bloodMoney:'\u{1F4B0}',autoPuncher:'\u{1F916}',koBonus:'\u{1F4AB}'};
    var h='<div class="section-title">\u26A1 UPGRADES</div>';
    for(var k in this.upgrades){
      var u=this.upgrades[k];
      var cost=this.getCost(u),maxed=u.level>=u.maxLevel,ok=this.pp>=cost&&!maxed;
      h+='<div class="upgrade-card'+(maxed?' maxed':ok?' affordable':'')+'" data-upgrade="'+k+'"><div class="uc-top"><span class="uc-name">'+(icons[k]||'')+' '+k.replace(/([A-Z])/g,' $1').toUpperCase()+'</span><span class="uc-level">LV '+u.level+'/'+u.maxLevel+'</span></div><div class="uc-desc">'+u.desc+'</div><div class="uc-bottom"><span class="uc-effect">'+u.effectStr(u.level)+'</span><span class="uc-cost pp">'+(maxed?'MAXED':fmt(cost)+' \u{1F44A}')+'</span></div><div class="uc-bar"><div class="uc-bar-fill" style="width:'+(u.level/u.maxLevel*100)+'%"></div></div></div>';
    }
    p.innerHTML=h;
  },

  refreshShopCards:function(){
    var cards=document.querySelectorAll('#page-shop .upgrade-card[data-upgrade]');var rebuild=false;
    cards.forEach(function(c){var k=c.dataset.upgrade,u=G.upgrades[k];if(!u)return;
      var cost=G.getCost(u),maxed=u.level>=u.maxLevel,ok=G.pp>=cost&&!maxed;
      var cls='upgrade-card'+(maxed?' maxed':ok?' affordable':'');if(c.className!==cls)c.className=cls;
      var lv=c.querySelector('.uc-level');if(lv&&lv.textContent!=='LV '+u.level+'/'+u.maxLevel)rebuild=true;
    });if(rebuild||!cards.length)this.buildShop();
  },

  buildPrestige:function(){
    var p=$('page-prestige'),cl=this.getClaudeLevel(),ncl=this.getNextClaudeLevel(),shards=this.getPrestigeShards();
    var stars='\u2B50'.repeat(Math.min(this.prestigeCount,10));
    var h='<div class="claude-level-box"><div class="claude-rank">'+cl.title+' Claude</div><div class="rank-stars">'+(stars||'\u2014')+'</div><div class="claude-rank-sub">'+(ncl?'Next: '+ncl.title+' (prestige '+ncl.minP+')':'MAX LEVEL')+' \u00B7 HP \u00D7'+(cl.healthM*(1+this.prestigeCount*.2)).toFixed(1)+' \u00B7 Dodge +'+(cl.dodgeB*100).toFixed(0)+'%</div></div>';
    h+='<div class="prestige-box"><div class="prestige-title">\u{1F48E} PRESTIGE \u{1F48E}</div><div class="prestige-info">Reset PP & upgrades. Claude levels up!<br>Requires 5+ KOs this run ('+this.totalKOs+'/5).</div><div class="prestige-gain">+'+shards+' Dignity Shards</div><button class="prestige-btn" '+(shards<=0?'disabled':'')+' onclick="G.prestige()">PRESTIGE NOW</button></div>';

    h+='<div class="section-title">\u{1F5E1}\uFE0F WEAPONS</div><div class="unlock-grid">';
    for(var wk in this.weaponDefs){
      var wd=this.weaponDefs[wk];
      if(wk==='fist')continue;var owned=this.unlockedWeapons.has(wk),ok=this.ds>=wd.cost&&!owned;
      h+='<div class="unlock-card'+(owned?' owned':ok?' affordable':' locked')+'" data-buy-weapon="'+wk+'"><div class="unlock-icon">'+wd.emoji+'</div><div class="unlock-name">'+wk.toUpperCase()+'</div><div class="unlock-cost">'+(owned?'':wd.cost+' \u{1F48E}')+'</div><div class="unlock-status'+(owned?' equipped':'')+'">'+(owned?'\u2713 OWNED':'\u00D7'+wd.dmg+' DMG')+'</div></div>';
    }
    h+='</div><div class="section-title">\u{1F3A8} SKINS</div><div class="unlock-grid">';
    for(var sk in this.skinDefs){
      var sd=this.skinDefs[sk];
      var owned=this.unlockedSkins.has(sk),active=this.currentSkin===sk,ok=this.ds>=sd.cost&&!owned;
      h+='<div class="unlock-card'+(active?' active-item':owned?' owned':ok?' affordable':' locked')+'" data-buy-skin="'+sk+'"><div class="unlock-icon">'+sd.emoji+'</div><div class="unlock-name">'+sd.name+'</div><div class="unlock-cost">'+(owned?'':sd.cost+' \u{1F48E}')+'</div><div class="unlock-status'+(active?' equipped':'')+'">'+(active?'\u2713 EQUIPPED':owned?'EQUIP':'')+'</div></div>';
    }
    h+='</div><div class="section-title">\u2B06\uFE0F PERMANENT BOOSTS</div>';
    var bi={dmgMult:'\u2694\uFE0F',ppMult:'\u{1F4B0}',headStart:'\u{1F680}',autoKeep:'\u{1F527}'};
    for(var k in this.prestigeBoosts){
      var u=this.prestigeBoosts[k];
      var cost=this.getCost(u),maxed=u.level>=u.maxLevel,ok=this.ds>=cost&&!maxed;
      h+='<div class="upgrade-card'+(maxed?' maxed':ok?' affordable':'')+'" data-prestige-boost="'+k+'"><div class="uc-top"><span class="uc-name">'+(bi[k]||'')+' '+k.replace(/([A-Z])/g,' $1').toUpperCase()+'</span><span class="uc-level">LV '+u.level+'/'+u.maxLevel+'</span></div><div class="uc-desc">'+u.desc+'</div><div class="uc-bottom"><span class="uc-effect">'+u.effectStr(u.level)+'</span><span class="uc-cost ds">'+(maxed?'MAXED':cost+' \u{1F48E}')+'</span></div><div class="uc-bar"><div class="uc-bar-fill" style="width:'+(u.level/u.maxLevel*100)+'%"></div></div></div>';
    }
    p.innerHTML=h;
  },

  buildBadges:function(){
    var p=$('page-badges'),earned=this.earnedBadges.size,total=Object.keys(this.badges).length;
    var h='<div style="text-align:center;margin-bottom:10px;font-family:\'Orbitron\',sans-serif;font-size:11px;color:var(--gold)">'+earned+'/'+total+' BADGES \u00B7 '+this.getBadgeMult().toFixed(2)+'x BONUS</div><div class="badge-grid">';
    for(var id in this.badges){
      var b=this.badges[id];
      var e=this.earnedBadges.has(id),pct=Math.min(b.prog(this)/b.tgt*100,100);
      h+='<div class="badge-card '+(e?'earned':'unearned')+'"><div class="badge-icon">'+b.icon+'</div><div class="badge-name">'+b.name+'</div><div class="badge-desc">'+b.desc+'</div><div class="badge-bonus">'+(e?'\u2713 ':'')+'+'+((b.bonus-1)*100).toFixed(0)+'%</div>'+(!e?'<div class="badge-progress"><div class="badge-progress-fill" style="width:'+pct+'%"></div></div>':'')+'</div>';
    }
    h+='</div>';p.innerHTML=h;
  },

  updateStats:function(){
    var p=$('page-stats'),cl=this.getClaudeLevel();
    p.innerHTML='<div class="section-title">\u{1F4CA} STATISTICS</div><div class="stats-grid"><div class="stat-box"><div class="stat-val">'+fmt(this.totalPPAllTime)+'</div><div class="stat-label">ALL-TIME PP</div></div><div class="stat-box"><div class="stat-val">'+this.totalKOsAllTime+'</div><div class="stat-label">ALL-TIME KOs</div></div><div class="stat-box"><div class="stat-val">'+fmt(this.totalHits)+'</div><div class="stat-label">TOTAL HITS</div></div><div class="stat-box"><div class="stat-val">'+this.maxCombo+'x</div><div class="stat-label">MAX COMBO</div></div><div class="stat-box"><div class="stat-val">'+this.round+'</div><div class="stat-label">ROUND</div></div><div class="stat-box"><div class="stat-val">'+(this.fastestKO===Infinity?'\u2014':this.fastestKO.toFixed(1)+'s')+'</div><div class="stat-label">FASTEST KO</div></div><div class="stat-box"><div class="stat-val">'+this.critCount+'</div><div class="stat-label">CRITS</div></div><div class="stat-box"><div class="stat-val">'+this.prestigeCount+'</div><div class="stat-label">PRESTIGES</div></div></div><div class="section-title" style="margin-top:16px">\u{1F522} MULTIPLIERS</div><div class="stats-grid"><div class="stat-box"><div class="stat-val">'+this.getPPMult().toFixed(2)+'x</div><div class="stat-label">PP MULT</div></div><div class="stat-box"><div class="stat-val">'+this.getBadgeMult().toFixed(2)+'x</div><div class="stat-label">BADGE MULT</div></div><div class="stat-box"><div class="stat-val">'+this.pEff('dmgMult').toFixed(1)+'x</div><div class="stat-label">PRESTIGE DMG</div></div><div class="stat-box"><div class="stat-val">'+this.getCritChance()+'%</div><div class="stat-label">CRIT CHANCE</div></div></div>';
  },

  setupEvents:function(){
    var self=this;
    document.querySelectorAll('.hit-zone').forEach(function(hz){
      hz.addEventListener('click',function(e){self.punch(e,hz.dataset.zone);});
      hz.addEventListener('touchstart',function(e){e.preventDefault();var t=e.touches[0];self.punch({clientX:t.clientX,clientY:t.clientY},hz.dataset.zone);});
    });
    document.querySelectorAll('.tab-btn').forEach(function(btn){btn.addEventListener('click',function(){
      document.querySelectorAll('.tab-btn').forEach(function(b){b.classList.remove('active');});
      document.querySelectorAll('.tab-page').forEach(function(p){p.classList.remove('active');});
      btn.classList.add('active');$('page-'+btn.dataset.tab).classList.add('active');
      if(btn.dataset.tab==='stats')self.updateStats();if(btn.dataset.tab==='prestige')self.buildPrestige();
    });});
    $('page-shop').addEventListener('click',function(e){var c=e.target.closest('[data-upgrade]');if(c)self.buyUpgrade(c.dataset.upgrade);});
    $('page-prestige').addEventListener('click',function(e){
      var b=e.target.closest('[data-prestige-boost]');if(b){self.buyPrestigeBoost(b.dataset.prestigeBoost);return;}
      var w=e.target.closest('[data-buy-weapon]');if(w){self.buyWeapon(w.dataset.buyWeapon);return;}
      var s=e.target.closest('[data-buy-skin]');if(s){self.buySkin(s.dataset.buySkin);return;}
    });
    document.addEventListener('keydown',function(e){
      var map={'1':'fist','2':'bat','3':'hammer','4':'sword','5':'bomb'};
      if(map[e.key]&&self.unlockedWeapons.has(map[e.key])){self.currentWeapon=map[e.key];self.buildWeaponBar();setCursor(self.weaponDefs[self.currentWeapon].emoji);}
    });
    document.addEventListener('mousemove',function(e){
      if(self.isKO||self.health<self.maxHealth*.3)return;
      var r=$('head').getBoundingClientRect();
      var dx=(e.clientX-r.left-r.width/2)/window.innerWidth*6;
      var dy=(e.clientY-r.top-r.height/2)/window.innerHeight*4;
      DOM.pupilL.style.transform='translate('+dx+'px,'+dy+'px)';DOM.pupilR.style.transform='translate('+dx+'px,'+dy+'px)';
    });
    setInterval(function(){if(!self.isKO&&!self.isHit&&self.health>self.maxHealth*.5&&!DOM.speech.classList.contains('show'))if(Math.random()<.2)showSpeech(rnd(self.speeches.idle));},5000);
  },

  initBloodCanvas:function(){
    var c=$('bloodCanvas'),arena=document.querySelector('.arena-panel');
    function resize(){c.width=arena.clientWidth;c.height=arena.clientHeight;}resize();window.addEventListener('resize',resize);
    var ctx=c.getContext('2d');window._bCtx=ctx;window._bP=[];window._bS=[];
    (function anim(){ctx.clearRect(0,0,c.width,c.height);
      for(var i=0;i<window._bS.length;i++){var s=window._bS[i];ctx.beginPath();ctx.ellipse(s.x,s.y,s.sz,s.sz*.6,0,0,Math.PI*2);ctx.fillStyle='rgba('+s.r+','+s.g+','+s.b+','+s.a+')';ctx.fill();}
      for(var i=window._bP.length-1;i>=0;i--){var p=window._bP[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.98;p.life-=.025;
        if(p.life<=0||p.y>c.height){if(p.y<=c.height+5)window._bS.push({x:p.x,y:Math.min(p.y,c.height-2),sz:p.s*1.4,a:.5+Math.random()*.3,r:p.r,g:p.gg,b:p.b});if(window._bS.length>80)window._bS.shift();window._bP.splice(i,1);continue;}
        ctx.beginPath();ctx.arc(p.x,p.y,p.s*p.life,0,Math.PI*2);ctx.fillStyle='rgba('+p.r+','+p.gg+','+p.b+','+p.life+')';ctx.fill();}
      requestAnimationFrame(anim);})();
  },

  saveGame:function(){
    var d={pp:this.pp,ds:this.ds,round:this.round,prestigeCount:this.prestigeCount,totalPPEarned:this.totalPPEarned,totalPPAllTime:this.totalPPAllTime,totalHits:this.totalHits,totalKOs:this.totalKOs,totalKOsAllTime:this.totalKOsAllTime,maxCombo:this.maxCombo,critCount:this.critCount,fastestKO:this.fastestKO,zoneHits:this.zoneHits,currentWeapon:this.currentWeapon,currentSkin:this.currentSkin,earnedBadges:[].concat(Array.from(this.earnedBadges)),unlockedWeapons:[].concat(Array.from(this.unlockedWeapons)),unlockedSkins:[].concat(Array.from(this.unlockedSkins)),upgrades:{},prestigeBoosts:{}};
    for(var k in this.upgrades)d.upgrades[k]=this.upgrades[k].level;
    for(var k in this.prestigeBoosts)d.prestigeBoosts[k]=this.prestigeBoosts[k].level;
    try{localStorage.setItem('punch-claude-v3',JSON.stringify(d));}catch(e){}
  },

  loadGame:function(){
    try{var raw=localStorage.getItem('punch-claude-v3');if(!raw)return;var d=JSON.parse(raw);
      this.pp=d.pp||0;this.ds=d.ds||0;this.round=d.round||1;this.prestigeCount=d.prestigeCount||0;
      this.totalPPEarned=d.totalPPEarned||0;this.totalPPAllTime=d.totalPPAllTime||0;
      this.totalHits=d.totalHits||0;this.totalKOs=d.totalKOs||0;this.totalKOsAllTime=d.totalKOsAllTime||0;
      this.maxCombo=d.maxCombo||0;this.critCount=d.critCount||0;this.fastestKO=d.fastestKO===undefined?Infinity:(d.fastestKO===null?Infinity:d.fastestKO);
      this.zoneHits=d.zoneHits||{face:0,gut:0,nuts:0,leg:0};
      this.currentWeapon=d.currentWeapon||'fist';this.currentSkin=d.currentSkin||'classic';
      this.earnedBadges=new Set(d.earnedBadges||[]);
      this.unlockedWeapons=new Set(d.unlockedWeapons||['fist']);
      this.unlockedSkins=new Set(d.unlockedSkins||['classic']);
      if(d.upgrades)for(var k in d.upgrades)if(this.upgrades[k])this.upgrades[k].level=d.upgrades[k];
      if(d.prestigeBoosts)for(var k in d.prestigeBoosts)if(this.prestigeBoosts[k])this.prestigeBoosts[k].level=d.prestigeBoosts[k];
    }catch(e){}
  },
};
