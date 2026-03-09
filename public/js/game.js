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
  talents:{},

  // New systems state
  activeMutation:null,
  _mutMods:{},
  relicInventory:new Set(),
  equippedRelics:[],
  activeChallenges:new Set(),
  ascensionCount:0,
  ascensionUpgrades:new Set(),
  zoneHistory:[],
  zoneMasteryHits:{},
  mutBonusShards:0,

  // Player combat
  playerHealth:100,playerMaxHealth:100,
  _counterAttackTimer:0,_lastCounterAttack:0,

  // Multi-Claude
  miniClaudes:[],

  // Buff/debuff timers
  _bleedStacks:0,_bleedExpiry:0,
  _stunExpiry:0,
  _comboBuff:null,
  _ppBuffExpiry:0,_ppBuffMult:1,
  _dmgBuffExpiry:0,_dmgBuffMult:1,
  _brokenDodgeExpiry:0,
  _tauntActive:null,_tauntExpiry:0,
  _tauntInterruptZone:null,_tauntInterruptExpiry:0,
  _tauntDodgeMult:1,_tauntPPMult:1,_tauntAutoPause:false,
  _tauntTimeout:null,
  _speedsterTimeout:null,
  _overkillCarry:0,
  _roundAdvancing:false,
  _prestigePaused:false,

  _initUpgrades:function(){
    for(var k in UPGRADE_DEFS){
      var d=UPGRADE_DEFS[k];
      this.upgrades[k]={level:0,maxLevel:d.maxLevel,baseCost:d.baseCost,costMult:d.costMult,desc:d.desc,effect:d.effect,effectStr:d.effectStr};
    }
    for(var k in TALENT_TREE_DEFS){
      this.talents[k]={level:0};
    }
  },

  getClaudeLevel:function(){var lv=this.claudeLevels[0];for(var i=0;i<this.claudeLevels.length;i++){var l=this.claudeLevels[i];if(this.prestigeCount>=l.minP)lv=l;}return lv;},
  getNextClaudeLevel:function(){for(var i=0;i<this.claudeLevels.length;i++){var l=this.claudeLevels[i];if(this.prestigeCount<l.minP)return l;}return null;},

  getCost:function(u){return Math.floor(u.baseCost*Math.pow(u.costMult,u.level));},
  getTalentLevel:function(k){return this.talents[k]?this.talents[k].level:0;},
  getTalentEffect:function(k){var d=TALENT_TREE_DEFS[k];if(!d)return 0;return d.effect(this.getTalentLevel(k));},
  getTalentCost:function(k){var d=TALENT_TREE_DEFS[k];if(!d)return Infinity;var lv=this.getTalentLevel(k);if(lv>=d.maxLevel)return Infinity;return d.costs[lv];},
  isTalentUnlocked:function(k){var d=TALENT_TREE_DEFS[k];if(!d)return false;if(!d.requires)return true;var req=TALENT_TREE_DEFS[d.requires];return this.getTalentLevel(d.requires)>=req.maxLevel;},

  getBadgeMult:function(){var m=1;for(var id in this.badges)if(this.earnedBadges.has(id))m*=this.badges[id].bonus;return m;},
  getComboWindow:function(){
    var base=1200+this.upgrades.comboMaster.level*200;
    var mm=this._mutMods.comboWindowMult;
    return base*(mm!==undefined?mm:1);
  },
  getCritChance:function(){
    var base=this.upgrades.critStrike.level*4;
    var talent=this.getTalentEffect('precision')||0;
    var relic=this.hasEquippedRelic('luckyCoin')?8:0;
    return Math.min(30,base+talent+relic);
  },
  getCritDmg:function(){return 2+this.upgrades.critStrike.level*.4;},
  getAutoRate:function(){
    var base=this.upgrades.autoPuncher.effect(this.upgrades.autoPuncher.level);
    if(this.hasEquippedRelic('overclockedCPU'))base*=1.4;
    return base;
  },
  hasEquippedRelic:function(k){return this.equippedRelics.indexOf(k)>=0;},

  getPunchDmg:function(wD,zM){
    var base=4*wD*zM;
    var pp=this.upgrades.punchPower.effect(this.upgrades.punchPower.level);
    var hh=this.getTalentEffect('heavyHands');
    var badge=this.getBadgeMult();
    return base*pp*hh*badge;
  },

  getPPMult:function(){
    var bm=this.upgrades.bloodMoney.effect(this.upgrades.bloodMoney.level);
    var cm=this.upgrades.comboMaster.effect(this.upgrades.comboMaster.level);
    var dp=this.getTalentEffect('deepPockets');
    var badge=this.getBadgeMult();
    var mm=this._mutMods.comboMultMult;
    return bm*cm*dp*badge*(mm!==undefined?mm:1)*this._tauntPPMult;
  },

  getKOReward:function(){
    var base=25+this.round*15+Math.pow(this.round,1.4)*5;
    var hpScale=this.getClaudeLevel().healthM*(1+this.prestigeCount*.35);
    var kb=this.upgrades.koBonus.effect(this.upgrades.koBonus.level);
    var dp=this.getTalentEffect('deepPockets');
    var reward=Math.round(base*kb*dp*Math.sqrt(hpScale));
    // Mutation mods
    if(this._mutMods.koRewardMult)reward=Math.round(reward*this._mutMods.koRewardMult);
    // Speed demon mutation
    if(this._mutMods.speedKOTime){
      var elapsed=(Date.now()-this.roundStartTime)/1000;
      if(elapsed<this._mutMods.speedKOTime)reward=Math.round(reward*this._mutMods.speedKOMult);
    }
    // Relic: Claude's Tears
    if(this.hasEquippedRelic('claudesTears'))reward=Math.round(reward*1.4);
    // Relic: Hourglass
    if(this.hasEquippedRelic('hourglass')){
      var elapsed2=(Date.now()-this.roundStartTime)/1000;
      if(elapsed2<10)reward=Math.round(reward*(1+(10-elapsed2)*.03));
    }
    return reward;
  },

  getPrestigeKOReq:function(){
    return Math.floor(5+this.prestigeCount*3+Math.pow(this.prestigeCount,1.3));
  },

  getPrestigeShards:function(){
    if(this.totalKOs<this.getPrestigeKOReq())return 0;
    var base=Math.max(1,Math.floor(Math.sqrt(this.totalKOs*.15+this.round*.2)*Math.sqrt(this.totalPPEarned/8000)*(1+this.prestigeCount*.03)));
    // Challenge bonuses (additive)
    var challengeBonus=0;
    var self=this;
    this.activeChallenges.forEach(function(ck){if(CHALLENGE_DEFS[ck])challengeBonus+=CHALLENGE_DEFS[ck].shardBonus;});
    base=Math.floor(base*(1+challengeBonus));
    return Math.max(1,base);
  },

  setMaxHealth:function(){
    var hp=(100+(this.round-1)*35+Math.pow(this.round,1.8)*5)*this.getClaudeLevel().healthM*(1+this.prestigeCount*.35);
    // Mutation: glass cannon / speed demon HP mult
    if(this._mutMods.enemyHPMult)hp*=this._mutMods.enemyHPMult;
    // Challenge: fragile
    if(this.activeChallenges.has('fragile'))hp*=.5;
    this.maxHealth=Math.round(hp);
  },

  // === Player Combat ===
  playerCombatUnlocked:function(){return this.prestigeCount>=2;},
  getPlayerMaxHealth:function(){return Math.round(100*this.upgrades.playerHP.effect(this.upgrades.playerHP.level));},
  getPlayerDefense:function(){return this.upgrades.playerDefense.effect(this.upgrades.playerDefense.level);},
  getPlayerRegen:function(){return this.upgrades.playerRegen.effect(this.upgrades.playerRegen.level);},
  resetPlayerHP:function(){
    this.playerMaxHealth=this.getPlayerMaxHealth();
    this.playerHealth=this.playerMaxHealth;
    this.updatePlayerHPBar();
  },
  updatePlayerHPBar:function(){
    var wrap=$('playerHPWrap'),fill=$('playerHPFill');
    if(!this.playerCombatUnlocked()){if(wrap)wrap.style.display='none';return;}
    if(wrap)wrap.style.display='';
    if(fill)fill.style.width=(this.playerHealth/this.playerMaxHealth*100)+'%';
  },
  counterAttackPlayer:function(){
    if(!this.playerCombatUnlocked()||this.isKO)return;
    var cl=this.getClaudeLevel();
    var baseDmg=5+this.round*2+cl.healthM*3;
    var def=this.getPlayerDefense();
    var dmg=Math.round(baseDmg*(1-def));
    if(dmg<1)dmg=1;
    this.playerHealth=Math.max(0,this.playerHealth-dmg);
    this.updatePlayerHPBar();
    // Visual feedback
    var f=document.createElement('div');f.className='counter-attack-flash';document.body.appendChild(f);setTimeout(function(){f.remove();},300);
    var t=document.createElement('div');t.className='counter-attack-text';t.textContent='CLAUDE STRIKES! -'+dmg+' HP';document.body.appendChild(t);setTimeout(function(){t.remove();},900);
    if(this.playerHealth<=0)this.playerDeath();
  },
  playerDeath:function(){
    // Round fails - no KO reward, reset round. PP penalty.
    var ppLoss=Math.max(10,Math.floor(this.pp*0.25));
    if(this.pp>0){
      ppLoss=Math.min(ppLoss,this.pp);
      this.pp-=ppLoss;
      var pf=document.createElement('div');pf.className='pp-loss-float';pf.textContent='-'+fmt(ppLoss)+' PP';
      pf.style.left=window.innerWidth/2+'px';pf.style.top=(window.innerHeight/2-50)+'px';
      document.body.appendChild(pf);setTimeout(function(){pf.remove();},2500);
      DOM.ppDisplay.classList.add('pp-loss-flash');
      setTimeout(function(){DOM.ppDisplay.classList.remove('pp-loss-flash');},1000);
    }else{ppLoss=0;}
    showToast('KNOCKED OUT! '+(ppLoss>0?'-'+fmt(ppLoss)+' PP! ':'')+'Round reset...');
    var self=this;
    this.isKO=true;
    setTimeout(function(){
      self.health=self.maxHealth;self.isKO=false;self.isHit=false;self.isDodging=false;
      self.combo=0;self.nosebleedLevel=0;
      DOM.claude.classList.remove('ko-fall');
      DOM.healthFill.style.width='100%';DOM.healthFill.style.background='';DOM.combo.textContent='';
      setPainFace(0);DOM.dizzyStars.classList.remove('show');
      DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
      self.resetPlayerHP();self.roundStartTime=Date.now();
      // Reset mini-Claudes too
      for(var i=0;i<self.miniClaudes.length;i++){
        self.miniClaudes[i].health=self.miniClaudes[i].maxHealth;
        self.miniClaudes[i].isKO=false;
      }
      self.renderMiniClaudes();
      self.updateHUD();
    },1000);
  },

  // === Multi-Claude ===
  getExtraClaudeCount:function(){
    var extra=0;
    for(var i=0;i<MULTI_CLAUDE_THRESHOLDS.length;i++){
      if(this.prestigeCount>=MULTI_CLAUDE_THRESHOLDS[i].prestige)extra=MULTI_CLAUDE_THRESHOLDS[i].extra;
    }
    return extra;
  },
  spawnMiniClaudes:function(){
    var count=this.getExtraClaudeCount();
    this.miniClaudes=[];
    for(var i=0;i<count;i++){
      this.miniClaudes.push({
        health:Math.round(this.maxHealth*.5),
        maxHealth:Math.round(this.maxHealth*.5),
        isKO:false,
        _lastCounterAttack:Date.now()+Math.random()*2000
      });
    }
    this.renderMiniClaudes();
  },
  renderMiniClaudes:function(){
    var container=$('miniClaudeContainer');
    if(!container)return;
    container.innerHTML='';
    for(var i=0;i<this.miniClaudes.length;i++){
      var mc=this.miniClaudes[i];
      var div=document.createElement('div');
      div.className='mini-claude mini-pos-'+i+(mc.isKO?' ko':'');
      div.dataset.miniIdx=i;
      div.innerHTML='<div class="claude-body">'+
        '<div class="head"><div class="eye left"><div class="pupil"></div></div><div class="eye right"><div class="pupil"></div></div><div class="mouth"></div></div>'+
        '<div class="torso"><div class="shirt-logo">CLAUDE</div></div>'+
        '<div class="arm left"></div><div class="arm right"></div>'+
        '<div class="pants"></div>'+
        '<div class="leg left"><div class="shoe"></div></div><div class="leg right"><div class="shoe"></div></div>'+
        '</div>'+
        '<div class="mini-claude-hp"><div class="mini-claude-hp-fill" style="width:'+(mc.health/mc.maxHealth*100)+'%"></div></div>';
      container.appendChild(div);
      // Click handler
      (function(idx){
        div.addEventListener('click',function(e){G.punchMini(e,idx);});
      })(i);
    }
  },
  punchMini:function(e,idx){
    if(this._prestigePaused)return;
    var mc=this.miniClaudes[idx];
    if(!mc||mc.isKO)return;
    if(mc._isHit||this.isDodging)return;
    mc._isHit=true;this.totalHits++;
    var now=Date.now(),w=this.weaponDefs[this.currentWeapon];
    var zone=rnd(['face','gut','nuts','leg']);
    var z=this.zoneDefs[zone];
    if(now-this.lastPunchTime<this.getComboWindow())this.combo++;else this.combo=1;
    this.lastPunchTime=now;if(this.combo>this.maxCombo)this.maxCombo=this.combo;
    var isCrit=Math.random()*100<this.getCritChance();if(isCrit)this.critCount++;
    var critMult=isCrit?this.getCritDmg():1;
    var dmg=this.getPunchDmg(w.dmg,z.dmg)*critMult;
    mc.health=Math.max(0,mc.health-dmg);
    // PP
    var ppMult=this.getPPMult();
    if(this._mutMods.hitPPMult!==undefined)ppMult*=this._mutMods.hitPPMult;
    if(this._mutMods.ppEarnMult)ppMult*=this._mutMods.ppEarnMult;
    if(now<this._ppBuffExpiry)ppMult*=this._ppBuffMult;
    var pts=Math.round(3*Math.sqrt(this.combo)*w.dmg*z.pts*ppMult*critMult);
    this.pp+=pts;this.totalPPEarned+=pts;this.totalPPAllTime+=pts;
    // Visual
    var el=document.querySelector('.mini-claude[data-mini-idx="'+idx+'"]');
    if(el){
      var rect=el.getBoundingClientRect();
      var cx=e?e.clientX:rect.left+rect.width/2;
      var cy=e?e.clientY:rect.top+rect.height/2;
      spawnImpact(cx,cy,rnd(w.impacts));
      spawnFloat(cx+rng(-20,20),cy-20,rnd(w.words),isCrit?'#ff00ff':'#ffdd00',isCrit?'36px':null);
      spawnFloat(cx+40,cy,'+'+fmt(pts),'#00ffaa','12px');
      spawnBlood(cx,cy,(w.blood||3)+(isCrit?3:0),w.dmg*.5);
      el.classList.remove('hit-flash');void el.offsetWidth;el.classList.add('hit-flash');
    }
    if(this.combo>1){DOM.combo.textContent=this.combo+'x COMBO!';DOM.combo.style.transform='scale(1.25)';setTimeout(function(){DOM.combo.style.transform='';},120);}else DOM.combo.textContent='';
    this.updateHUD();
    // Update mini HP bar
    if(el){var hpf=el.querySelector('.mini-claude-hp-fill');if(hpf)hpf.style.width=(mc.health/mc.maxHealth*100)+'%';}
    var self=this;
    setTimeout(function(){mc._isHit=false;},200);
    // KO check
    if(mc.health<=0&&!mc.isKO){
      mc.isKO=true;
      this.triggerMiniKO(idx);
    }
  },
  triggerMiniKO:function(idx){
    var el=document.querySelector('.mini-claude[data-mini-idx="'+idx+'"]');
    if(el)el.classList.add('ko');
    // 60% of normal KO reward
    var reward=Math.round(this.getKOReward()*.6);
    this.pp+=reward;this.totalPPEarned+=reward;this.totalPPAllTime+=reward;
    showToast('Mini-Claude KO! +'+fmt(reward)+' PP');
    // Check if main + all minis are KO'd → advance round
    if(this.isKO&&!this._roundAdvancing){
      var allKO=true;
      for(var i=0;i<this.miniClaudes.length;i++){if(!this.miniClaudes[i].isKO){allKO=false;break;}}
      if(allKO){this._roundAdvancing=true;setTimeout(function(){G.nextRound();},1500);}
    }
  },
  checkAllKO:function(){
    if(this.health>0||!this.isKO)return false;
    for(var i=0;i<this.miniClaudes.length;i++){
      if(!this.miniClaudes[i].isKO)return false;
    }
    return true;
  },

  init:function(){
    this._initUpgrades();
    this.loadGame();
    this.applySkin(this.currentSkin);
    this.buildWeaponBar();this.buildShop();this.buildPrestige();this.buildBadges();this.updateStats();this.updateHUD();
    this.startAutoLoop();this.initBloodCanvas();this.setupEvents();
    this.setMaxHealth();this.health=this.maxHealth;
    // Apply overkill carry (Soul Link)
    if(this._overkillCarry>0){this.health=Math.max(1,this.health-this._overkillCarry);this._overkillCarry=0;}
    this.roundStartTime=Date.now();
    // Player combat init
    if(this.playerCombatUnlocked()){this.resetPlayerHP();}
    // Multi-Claude init
    this.spawnMiniClaudes();
    setCursor(this.weaponDefs[this.currentWeapon].emoji);
    setTimeout(function(){showSpeech("Hello! I'm here to help\u2014");},800);
    setInterval(function(){G.saveGame();},10000);
    setInterval(function(){G.refreshShopCards();G.checkBadges();G.refreshPrestige();},500);
    this._startGameTick();
    if(this.prestigeCount>=5)this.startTauntLoop();
    window.addEventListener('beforeunload',function(){G.saveGame();});
  },

  _startGameTick:function(){
    var self=this;
    setInterval(function(){
      if(self._prestigePaused)return;
      var now=Date.now();
      // Bleed damage (Rusty Nail)
      if(self._bleedStacks>0&&now<self._bleedExpiry&&!self.isKO){
        var bleedDmg=self.maxHealth*.0025*self._bleedStacks;
        self.health=Math.max(0,self.health-bleedDmg);
        DOM.healthFill.style.width=(self.health/self.maxHealth*100)+'%';
        if(self.health<=0&&!self.isKO){self.isKO=true;setTimeout(function(){G.triggerKO();},300);}
      }
      if(now>=self._bleedExpiry)self._bleedStacks=0;
      // Taunt expiry
      if(self._tauntActive&&now>=self._tauntExpiry){
        self._tauntActive.remove(self);
        self._tauntActive=null;
        var ti=document.getElementById('tauntIndicator');if(ti)ti.classList.remove('show');
      }
      // Speedster check
      if(self.activeChallenges.has('speedster')&&!self.isKO){
        var elapsed=(now-self.roundStartTime)/1000;
        if(elapsed>=20&&self.totalKOs>0){self.prestige();}
      }
      // Player combat: counter-attacks
      if(self.playerCombatUnlocked()&&!self.isKO&&self.playerHealth>0){
        var cl=self.getClaudeLevel();
        var interval=Math.max(1.5,4-0.15*cl.healthM)*1000;
        // Main Claude counter-attack
        if(now-self._lastCounterAttack>=interval){
          self._lastCounterAttack=now;
          self.counterAttackPlayer();
        }
        // Mini-Claude counter-attacks
        for(var mi=0;mi<self.miniClaudes.length;mi++){
          var mc=self.miniClaudes[mi];
          if(!mc.isKO&&now-mc._lastCounterAttack>=interval){
            mc._lastCounterAttack=now;
            self.counterAttackPlayer();
          }
        }
        // Player regen
        var regen=self.getPlayerRegen();
        if(regen>0&&self.playerHealth<self.playerMaxHealth){
          self.playerHealth=Math.min(self.playerMaxHealth,self.playerHealth+regen*.5);
          self.updatePlayerHPBar();
        }
      }
      self._updateBuffTray();
    },500);
  },

  _updateBuffTray:function(){
    var tray=document.getElementById('buffTray');if(!tray)return;
    var now=Date.now();var pills=[];
    if(now<this._dmgBuffExpiry){
      var s=Math.ceil((this._dmgBuffExpiry-now)/1000);
      pills.push('<div class="buff-pill dmg">\u2694\uFE0F '+this._dmgBuffMult+'x DMG '+s+'s</div>');
    }
    if(now<this._ppBuffExpiry){
      var s=Math.ceil((this._ppBuffExpiry-now)/1000);
      pills.push('<div class="buff-pill pp">\uD83D\uDCB0 '+this._ppBuffMult+'x PP '+s+'s</div>');
    }
    if(now<this._brokenDodgeExpiry){
      var s=Math.ceil((this._brokenDodgeExpiry-now)/1000);
      pills.push('<div class="buff-pill dodge">\uD83E\uDE9E +30% DMG '+s+'s</div>');
    }
    tray.innerHTML=pills.join('');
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
    if(this._prestigePaused)return;
    if(typeof isAuto==='undefined')isAuto=false;
    if(this.isKO)return;if(!isAuto&&(this.isHit||this.isDodging))return;
    // Taunt interrupt check
    if(!isAuto&&this._tauntInterruptZone&&Date.now()<this._tauntInterruptExpiry&&zone===this._tauntInterruptZone){
      this.interruptTaunt();
    }
    if(!isAuto&&this.tryDodge()){this.combo=0;DOM.combo.textContent='';return;}
    this.isHit=true;this.totalHits++;
    var now=Date.now(),w=this.weaponDefs[this.currentWeapon],z=this.zoneDefs[zone];
    this.zoneHits[zone]++;this.weaponsUsed.add(this.currentWeapon);
    // Zone mastery tracking
    if(!this.zoneMasteryHits[zone])this.zoneMasteryHits[zone]=0;
    this.zoneMasteryHits[zone]++;
    // Zone combo tracking (Phase 4)
    if(this.prestigeCount>=1&&!isAuto){
      this.zoneHistory.push(zone);
      if(this.zoneHistory.length>4)this.zoneHistory.shift();
      this.checkZoneCombos();
    }
    if(now-this.lastPunchTime<this.getComboWindow())this.combo++;else this.combo=1;
    this.lastPunchTime=now;if(this.combo>this.maxCombo)this.maxCombo=this.combo;
    var isCrit=Math.random()*100<this.getCritChance();if(isCrit)this.critCount++;
    var critMult=isCrit?this.getCritDmg():1;
    // Mutation: crit or nothing
    if(this._mutMods.critBonusMult){
      critMult=isCrit?(this.getCritDmg()*this._mutMods.critBonusMult):(this._mutMods.nonCritMult||.5);
    }
    var dmg=this.getPunchDmg(w.dmg,z.dmg)*critMult;
    // Auto-punch penalty
    if(isAuto)dmg*=this.getTalentEffect('berserker');
    // Mutation: glass cannon
    if(this._mutMods.dmgMult)dmg*=this._mutMods.dmgMult;
    // Mutation: execution protocol
    if(this._mutMods.execThreshold){
      if(this.health/this.maxHealth>this._mutMods.execThreshold)dmg*=this._mutMods.execAbove;
      else dmg*=this._mutMods.execBelow;
    }
    // Relic: Bloody Knuckles
    if(this.hasEquippedRelic('bloodyKnuckles'))dmg*=RELIC_DEFS.bloodyKnuckles.dmgMod(this);
    // Zone mastery talent
    if(this.getTalentLevel('zoneMastery')>0&&this.zoneMasteryHits[zone]>=25)dmg*=1.4;
    // Combo flat bonus
    var comboFlat=Math.min(this.combo*1.2,20)*this.getTalentEffect('frenzy');
    dmg+=comboFlat;
    // Damage buffs (broken dodge, taunt interrupt, zone combo)
    if(now<this._dmgBuffExpiry)dmg*=this._dmgBuffMult;
    if(now<this._brokenDodgeExpiry)dmg*=1.3;
    // Zone combo: Low Blow
    if(this._comboBuff&&this._comboBuff.type==='lowBlow'&&this._comboBuff.hits>0){
      dmg+=this.maxHealth*.5;
      this._comboBuff.hits--;
      if(this._comboBuff.hits<=0)this._comboBuff=null;
    }
    this.health=Math.max(0,this.health-dmg);
    DOM.healthFill.style.width=(this.health/this.maxHealth*100)+'%';
    DOM.healthFill.style.background=this.health<this.maxHealth*.25?'linear-gradient(90deg,#f00,#f33)':this.health<this.maxHealth*.5?'linear-gradient(90deg,#f40,#f84)':'';
    // PP calculation
    var ppMult=this.getPPMult();
    // Mutation: pacifist paradox
    if(this._mutMods.hitPPMult!==undefined)ppMult*=this._mutMods.hitPPMult;
    // Mutation: blood tax
    if(this._mutMods.ppEarnMult)ppMult*=this._mutMods.ppEarnMult;
    // PP buff (zone combo: Full Combo)
    if(now<this._ppBuffExpiry)ppMult*=this._ppBuffMult;
    var pts=Math.round(3*Math.sqrt(this.combo)*w.dmg*z.pts*ppMult*critMult);
    // Challenge: ironman doesn't affect PP
    this.pp+=pts;this.totalPPEarned+=pts;this.totalPPAllTime+=pts;
    // Relic: Rusty Nail bleed
    if(this.hasEquippedRelic('rustyNail')){
      this._bleedStacks=Math.min(5,this._bleedStacks+1);
      this._bleedExpiry=now+2000;
    }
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
    // Multi-KO bug fix: set isKO immediately
    if(this.health<=0&&!this.isKO){this.isKO=true;setTimeout(function(){G.triggerKO();},300);}
  },

  tryDodge:function(){
    var cl=this.getClaudeLevel(),w=this.weaponDefs[this.currentWeapon];
    // Stunned = no dodge
    if(Date.now()<this._stunExpiry)return false;
    if(this.health<this.maxHealth*.4||w.dmg>=3)return false;
    var chance=Math.max(.02,.18-this.combo*.025)+cl.dodgeB;if(w.dmg===2)chance*=.35;
    // Mutation: mirror match
    if(this._mutMods.dodgeChanceMult)chance*=this._mutMods.dodgeChanceMult;
    // Taunt: firewall
    chance*=this._tauntDodgeMult;
    if(Math.random()<chance){
      this.isDodging=true;var dir=Math.random()<.5?'left':'right';
      DOM.claude.classList.add('dodge-'+dir);showSpeech(rnd(this.speeches.dodge));
      DOM.armL.classList.add('guard');DOM.armR.classList.add('guard');
      var self=this;
      // Mirror match: broken dodge buff
      if(this._mutMods.brokenDodgeBuff){
        this._brokenDodgeExpiry=Date.now()+this._mutMods.brokenDodgeDur;
      }
      setTimeout(function(){DOM.claude.classList.remove('dodge-left','dodge-right');DOM.armL.classList.remove('guard');DOM.armR.classList.remove('guard');self.isDodging=false;},500);
      return true;
    }return false;
  },

  triggerKO:function(){
    this.totalKOs++;this.totalKOsAllTime++;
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
    // Blood Tax mutation: bonus shard drop
    if(this._mutMods.koShardDrop&&Math.random()<0.05){
      this.mutBonusShards++;this.ds++;
      showToast('+1 \u{1F48E} Blood Tax shard!');
    }
    // Relic drop check (Phase 5)
    if(this.prestigeCount>=8)this.rollRelicDrop();
    // Calculate overkill for Soul Link
    if(this.ascensionUpgrades.has('soulLink')){
      this._overkillCarry=Math.round(Math.abs(this.health)*.3);
    }
    this.updateHUD();this.checkBadges();
    // Check if all mini-Claudes are also KO'd before advancing
    if(!this._roundAdvancing){
      var allKO=true;
      for(var i=0;i<this.miniClaudes.length;i++){if(!this.miniClaudes[i].isKO){allKO=false;break;}}
      if(allKO){
        this._roundAdvancing=true;
        setTimeout(function(){G.nextRound();},1500);
      }
    }
    // If minis still alive, don't advance — player must KO them too
  },

  nextRound:function(){
    this._roundAdvancing=false;
    this.round++;this.setMaxHealth();this.health=this.maxHealth;
    // Soul Link: carry overkill
    if(this._overkillCarry>0){
      this.health=Math.max(1,this.health-this._overkillCarry);
      this._overkillCarry=0;
      DOM.healthFill.style.width=(this.health/this.maxHealth*100)+'%';
    }
    this.combo=0;this.nosebleedLevel=0;this.weaponsUsed=new Set();
    this.isHit=false;this.isDodging=false;this.isKO=false;this.roundStartTime=Date.now();
    this._bleedStacks=0;this._bleedExpiry=0;
    DOM.claude.classList.remove('ko-fall');DOM.claude.classList.add('ko-rise');
    setTimeout(function(){DOM.claude.classList.remove('ko-rise');},500);
    DOM.healthFill.style.width=(this.health/this.maxHealth*100)+'%';DOM.healthFill.style.background='';DOM.combo.textContent='';
    setPainFace(0);DOM.dizzyStars.classList.remove('show');
    DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
    // Player HP persists across rounds - no reset here
    // Respawn mini-Claudes
    this.spawnMiniClaudes();
    this.updateHUD();this.updateStats();
    setTimeout(function(){showSpeech(rnd(G.speeches.revive));},400);
  },

  prestige:function(){
    var shards=this.getPrestigeShards();if(shards<=0)return;
    // Investor talent: bonus shards from unspent PP
    if(this.getTalentLevel('investor')>0){
      var bonusShards=Math.floor(this.pp/20000);
      shards+=bonusShards;
    }
    this.ds+=shards;this.prestigeCount++;
    // Auto-Retain: keep % of auto-puncher
    var retainPct=this.getTalentEffect('autoRetain')/100;
    var retainedAuto=Math.ceil(this.upgrades.autoPuncher.level*retainPct);
    // Head Start PP
    var startPP=this.getTalentEffect('headStart');
    this.pp=startPP;this.totalPPEarned=0;this.round=1;this.totalKOs=0;this.totalHits=0;
    this.maxCombo=0;this.combo=0;this.health=100;this.maxHealth=100;this.nosebleedLevel=0;
    this.zoneHits={face:0,gut:0,nuts:0,leg:0};this.critCount=0;this.fastestKO=Infinity;this.weaponsUsed=new Set();
    this.zoneHistory=[];this.zoneMasteryHits={};this.mutBonusShards=0;
    this._bleedStacks=0;this._bleedExpiry=0;this._stunExpiry=0;
    this._comboBuff=null;this._ppBuffExpiry=0;this._ppBuffMult=1;
    this._dmgBuffExpiry=0;this._dmgBuffMult=1;this._brokenDodgeExpiry=0;
    this._overkillCarry=0;
    // Clear mutation
    this.activeMutation=null;this._mutMods={};
    // Clear taunts
    if(this._tauntTimeout)clearTimeout(this._tauntTimeout);
    this._tauntActive=null;this._tauntExpiry=0;this._tauntDodgeMult=1;this._tauntPPMult=1;this._tauntAutoPause=false;
    this._tauntInterruptZone=null;this._tauntInterruptExpiry=0;
    var ti=document.getElementById('tauntIndicator');if(ti)ti.classList.remove('show');
    // Reset upgrades
    for(var k in this.upgrades)this.upgrades[k].level=0;
    // Apply Auto-Retain
    this.upgrades.autoPuncher.level=Math.min(retainedAuto,this.upgrades.autoPuncher.maxLevel);
    // Prestige Momentum: first 3 levels free
    if(this.ascensionUpgrades.has('prestigeMomentum')){
      for(var k in this.upgrades){
        if(this.upgrades[k].prestige1&&this.prestigeCount<2)continue;
        this.upgrades[k].level=Math.min(3,this.upgrades[k].maxLevel);
      }
    }
    this.isKO=false;this.isHit=false;this.isDodging=false;
    DOM.claude.classList.remove('ko-fall','ko-rise');
    DOM.healthFill.style.width='100%';DOM.healthFill.style.background='';
    setPainFace(0);DOM.dizzyStars.classList.remove('show');
    DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
    this.setMaxHealth();this.health=this.maxHealth;
    // Reset player HP & mini-Claudes
    if(this.playerCombatUnlocked())this.resetPlayerHP();
    this.spawnMiniClaudes();
    this.buildWeaponBar();this.buildShop();this.buildPrestige();this.buildBadges();this.updateHUD();this.updateStats();
    setCursor(this.weaponDefs[this.currentWeapon].emoji);
    showToast('PRESTIGE! +'+shards+' \u{1F48E} \u2014 Claude is now '+this.getClaudeLevel().title+'!');
    showSpeech("Oh no... I leveled up but at what cost...");
    this.roundStartTime=Date.now();
    // Pause game during prestige screens
    this._prestigePaused=true;
    var self=this;
    var unpause=function(){self._prestigePaused=false;if(self.prestigeCount>=5)self.startTauntLoop();};
    var showMutationOrUnpause=function(){
      if(self.prestigeCount>=2){
        setTimeout(function(){self.showMutationPicker(unpause);},300);
      }else{
        unpause();
      }
    };
    if(!this.checkMilestone(showMutationOrUnpause)){
      showMutationOrUnpause();
    }
    this.saveGame();
  },

  buyUpgrade:function(k){
    // Ironman challenge: no upgrades
    if(this.activeChallenges.has('ironman'))return;
    var u=this.upgrades[k];if(!u||u.level>=u.maxLevel)return;var c=this.getCost(u);if(this.pp<c)return;this.pp-=c;u.level++;
    if(k==='playerHP'){
      this.playerMaxHealth=this.getPlayerMaxHealth();
      this.updatePlayerHPBar();
    }
    this.buildShop();this.updateHUD();
  },
  buyConsumable:function(k){
    if(this.activeChallenges.has('ironman'))return;
    var d=CONSUMABLE_DEFS[k];if(!d)return;
    if(this.pp<d.cost)return;
    if(d.use(this)===false)return;
    this.pp-=d.cost;
    this.buildShop();this.updateHUD();
  },
  buyTalent:function(k){
    var d=TALENT_TREE_DEFS[k];if(!d)return;
    var lv=this.getTalentLevel(k);if(lv>=d.maxLevel)return;
    if(!this.isTalentUnlocked(k))return;
    var cost=this.getTalentCost(k);if(this.ds<cost)return;
    this.ds-=cost;this.talents[k].level++;
    this.buildPrestige();this.updateHUD();
  },
  buyWeapon:function(k){if(this.unlockedWeapons.has(k))return;var w=this.weaponDefs[k];if(this.ds<w.cost)return;this.ds-=w.cost;this.unlockedWeapons.add(k);this.buildWeaponBar();this.buildPrestige();this.updateHUD();showToast('Unlocked '+w.emoji+' '+k.toUpperCase()+'!');},
  buySkin:function(k){if(this.unlockedSkins.has(k)){this.applySkin(k);this.buildPrestige();return;}var s=this.skinDefs[k];if(this.ds<s.cost)return;this.ds-=s.cost;this.unlockedSkins.add(k);this.applySkin(k);this.buildPrestige();this.updateHUD();showToast('Unlocked '+s.emoji+' '+s.name+' skin!');},

  buyAscension:function(k){
    var d=ASCENSION_DEFS[k];if(!d)return;
    if(this.ascensionUpgrades.has(k))return;
    if(this.ascensionCount<d.cost)return;
    this.ascensionCount-=d.cost;
    this.ascensionUpgrades.add(k);
    this.buildPrestige();this.updateHUD();
    showToast('Ascension: '+d.name+'!');
  },

  ascend:function(){
    if(this.prestigeCount<20)return;
    this.ascensionCount++;
    // Reset prestige count and talents
    this.prestigeCount=0;
    for(var k in this.talents)this.talents[k].level=0;
    // Full prestige reset
    this.pp=0;this.totalPPEarned=0;this.round=1;this.totalKOs=0;this.totalHits=0;
    this.maxCombo=0;this.combo=0;this.nosebleedLevel=0;
    this.zoneHits={face:0,gut:0,nuts:0,leg:0};this.critCount=0;this.fastestKO=Infinity;
    this.weaponsUsed=new Set();this.zoneHistory=[];this.zoneMasteryHits={};this.mutBonusShards=0;
    this.activeMutation=null;this._mutMods={};
    this.activeChallenges=new Set();
    this._bleedStacks=0;this._bleedExpiry=0;this._stunExpiry=0;
    this._comboBuff=null;this._ppBuffExpiry=0;this._ppBuffMult=1;
    this._dmgBuffExpiry=0;this._dmgBuffMult=1;this._brokenDodgeExpiry=0;
    this._overkillCarry=0;
    if(this._tauntTimeout)clearTimeout(this._tauntTimeout);
    this._tauntActive=null;this._tauntExpiry=0;this._tauntDodgeMult=1;this._tauntPPMult=1;this._tauntAutoPause=false;
    for(var k in this.upgrades)this.upgrades[k].level=0;
    this.isKO=false;this.isHit=false;this.isDodging=false;
    DOM.claude.classList.remove('ko-fall','ko-rise');
    DOM.healthFill.style.width='100%';DOM.healthFill.style.background='';
    setPainFace(0);DOM.dizzyStars.classList.remove('show');
    DOM.nosebleed.style.height='0';DOM.blackEyeL.style.opacity=0;DOM.blackEyeR.style.opacity=0;
    this.health=100;this.maxHealth=100;this.setMaxHealth();this.health=this.maxHealth;
    // Reset player combat & mini-Claudes (prestige back to 0)
    this.playerHealth=100;this.playerMaxHealth=100;
    this.miniClaudes=[];this.renderMiniClaudes();
    this.updatePlayerHPBar();
    this.buildWeaponBar();this.buildShop();this.buildPrestige();this.buildBadges();this.updateHUD();this.updateStats();
    setCursor(this.weaponDefs[this.currentWeapon].emoji);
    this.roundStartTime=Date.now();
    showToast('ASCENSION! +1 Ascension Point \u2014 A new beginning...');
    showSpeech("Wait... everything reset?!");
    this.saveGame();
  },

  startAutoLoop:function(){var last=0;var self=this;var loop=function(ts){requestAnimationFrame(loop);if(self._prestigePaused)return;var rate=self.getAutoRate();if(rate<=0||self._tauntAutoPause){DOM.autoIndicator.classList.remove('show');return;}if(self.isKO&&self.miniClaudes.length===0){DOM.autoIndicator.classList.remove('show');return;}DOM.autoIndicator.classList.add('show');if(ts-last>=1000/rate){last=ts;
    // Pick random target: main or mini
    var targets=[];
    if(!self.isKO)targets.push('main');
    for(var i=0;i<self.miniClaudes.length;i++){if(!self.miniClaudes[i].isKO)targets.push(i);}
    if(targets.length===0)return;
    var pick=rnd(targets);
    if(pick==='main'){self.punch(null,rnd(['face','gut','nuts','leg']),true);}
    else{self.punchMini(null,pick);}
  }};requestAnimationFrame(loop);},

  checkBadges:function(){for(var id in this.badges){if(this.earnedBadges.has(id))continue;var b=this.badges[id];if(b.check(this)){this.earnedBadges.add(id);showBadgePopup(b);}}this.buildBadges();},

  updateHUD:function(){
    DOM.ppDisplay.textContent=fmt(this.pp);DOM.dsDisplay.textContent=fmt(this.ds);
    var rate=this.getAutoRate();var dps=$('dpsDisplay');
    if(rate>0){dps.style.display='';dps.textContent='\u26A1 '+rate.toFixed(1)+'/s';}else dps.style.display='none';
    DOM.koCounter.textContent='ROUND '+this.round+' | KOs: '+this.totalKOsAllTime;
    DOM.claudeTitle.textContent=this.getClaudeLevel().title.toUpperCase()+' CLAUDE';
    // Zone combo hint
    var hintEl=$('zoneComboHint');
    if(hintEl&&this.prestigeCount>=1&&this.zoneHistory.length>0){
      hintEl.textContent=this.zoneHistory.map(function(z){return z.charAt(0).toUpperCase();}).join(' \u2192 ');
      hintEl.style.display='';
    }else if(hintEl){hintEl.style.display='none';}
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
      if(btn.dataset.tab==='stats')self.updateStats();if(btn.dataset.tab==='prestige')self.buildPrestige();if(btn.dataset.tab==='collection')self.buildBadges();
    });});
    $('page-shop').addEventListener('click',function(e){var c=e.target.closest('[data-upgrade]');if(c){self.buyUpgrade(c.dataset.upgrade);return;}var cc=e.target.closest('[data-consumable]');if(cc)self.buyConsumable(cc.dataset.consumable);});
    $('page-prestige').addEventListener('click',function(e){
      var t=e.target.closest('[data-talent]');if(t){self.buyTalent(t.dataset.talent);return;}
      var w=e.target.closest('[data-buy-weapon]');if(w){self.buyWeapon(w.dataset.buyWeapon);return;}
      var s=e.target.closest('[data-buy-skin]');if(s){self.buySkin(s.dataset.buySkin);return;}
      var a=e.target.closest('[data-buy-ascension]');if(a){self.buyAscension(a.dataset.buyAscension);return;}
      var ch=e.target.closest('[data-challenge]');if(ch){
        var ck=ch.dataset.challenge;
        if(self.activeChallenges.has(ck))self.activeChallenges.delete(ck);
        else self.activeChallenges.add(ck);
        self.buildPrestige();return;
      }
    });
    $('page-collection').addEventListener('click',function(e){
      var r=e.target.closest('[data-equip-relic]');if(r){self.toggleEquipRelic(r.dataset.equipRelic);return;}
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
    if(this._resetting)return;
    var d={version:4.1,pp:this.pp,ds:this.ds,round:this.round,prestigeCount:this.prestigeCount,totalPPEarned:this.totalPPEarned,totalPPAllTime:this.totalPPAllTime,totalHits:this.totalHits,totalKOs:this.totalKOs,totalKOsAllTime:this.totalKOsAllTime,maxCombo:this.maxCombo,critCount:this.critCount,fastestKO:this.fastestKO,zoneHits:this.zoneHits,currentWeapon:this.currentWeapon,currentSkin:this.currentSkin,
      earnedBadges:Array.from(this.earnedBadges),unlockedWeapons:Array.from(this.unlockedWeapons),unlockedSkins:Array.from(this.unlockedSkins),
      upgrades:{},talents:{},
      activeMutation:this.activeMutation,
      relicInventory:Array.from(this.relicInventory),equippedRelics:this.equippedRelics.slice(),
      activeChallenges:Array.from(this.activeChallenges),
      ascensionCount:this.ascensionCount,ascensionUpgrades:Array.from(this.ascensionUpgrades),
      mutBonusShards:this.mutBonusShards};
    for(var k in this.upgrades)d.upgrades[k]=this.upgrades[k].level;
    for(var k in this.talents)d.talents[k]=this.talents[k].level;
    try{localStorage.setItem('punch-claude-v41',JSON.stringify(d));}catch(e){}
  },

  loadGame:function(){
    try{
      // Try v4.1 first
      var raw=localStorage.getItem('punch-claude-v41');
      if(raw){
        var d=JSON.parse(raw);
        this._applyLoadData(d);
        return;
      }
      // Fall back to v4 with economy reset migration
      raw=localStorage.getItem('punch-claude-v4');
      if(raw){
        var d=JSON.parse(raw);
        this._applyLoadData(d);
        this._migrateV4(d);
        return;
      }
      // Fall back to v3 with migration
      raw=localStorage.getItem('punch-claude-v3');
      if(raw){
        var d=JSON.parse(raw);
        this._applyLoadData(d);
        this._migrateV3(d);
        return;
      }
    }catch(e){}
  },

  _applyLoadData:function(d){
    this.pp=d.pp||0;this.ds=d.ds||0;this.round=d.round||1;this.prestigeCount=d.prestigeCount||0;
    this.totalPPEarned=d.totalPPEarned||0;this.totalPPAllTime=d.totalPPAllTime||0;
    this.totalHits=d.totalHits||0;this.totalKOs=d.totalKOs||0;this.totalKOsAllTime=d.totalKOsAllTime||0;
    this.maxCombo=d.maxCombo||0;this.critCount=d.critCount||0;
    this.fastestKO=d.fastestKO===undefined||d.fastestKO===null?Infinity:d.fastestKO;
    this.zoneHits=d.zoneHits||{face:0,gut:0,nuts:0,leg:0};
    this.currentWeapon=d.currentWeapon||'fist';this.currentSkin=d.currentSkin||'classic';
    this.earnedBadges=new Set(d.earnedBadges||[]);
    this.unlockedWeapons=new Set(d.unlockedWeapons||['fist']);
    this.unlockedSkins=new Set(d.unlockedSkins||['classic']);
    if(d.upgrades)for(var k in d.upgrades)if(this.upgrades[k])this.upgrades[k].level=Math.min(d.upgrades[k],this.upgrades[k].maxLevel);
    if(d.talents)for(var k in d.talents)if(this.talents[k])this.talents[k].level=d.talents[k];
    this.activeMutation=d.activeMutation||null;
    this._mutMods={};
    if(Array.isArray(this.activeMutation)){
      for(var i=0;i<this.activeMutation.length;i++){
        if(MUTATION_DEFS[this.activeMutation[i]])MUTATION_DEFS[this.activeMutation[i]].apply(this._mutMods);
      }
    }else if(this.activeMutation&&MUTATION_DEFS[this.activeMutation]){
      MUTATION_DEFS[this.activeMutation].apply(this._mutMods);
    }
    this.relicInventory=new Set(d.relicInventory||[]);
    this.equippedRelics=d.equippedRelics||[];
    this.activeChallenges=new Set(d.activeChallenges||[]);
    this.ascensionCount=d.ascensionCount||0;
    this.ascensionUpgrades=new Set(d.ascensionUpgrades||[]);
    this.mutBonusShards=d.mutBonusShards||0;
  },

  _migrateV3:function(d){
    // Map old prestige boosts to talent tree equivalents
    if(d.prestigeBoosts){
      var pb=d.prestigeBoosts;
      // dmgMult: +20% per level → heavyHands: +20% per level (max 3)
      if(pb.dmgMult)this.talents.heavyHands.level=Math.min(pb.dmgMult,3);
      // ppMult: +20% per level → deepPockets: +25% per level (max 3)
      if(pb.ppMult)this.talents.deepPockets.level=Math.min(pb.ppMult,3);
      // headStart: lvl*150 PP → headStart talent: L1=1000, L2=4000
      if(pb.headStart){
        var oldPP=pb.headStart*150;
        if(oldPP>=2000)this.talents.headStart.level=2;
        else if(oldPP>=500)this.talents.headStart.level=1;
      }
      // autoKeep → autoRetain L1
      if(pb.autoKeep)this.talents.autoRetain.level=1;
    }
    // Clamp upgrade levels to new max levels
    for(var k in this.upgrades){
      this.upgrades[k].level=Math.min(this.upgrades[k].level,this.upgrades[k].maxLevel);
    }
    // Save as v4
    this.saveGame();
  },

  _migrateV4:function(d){
    // Economy was broken in v4 — reset run progress but preserve permanent progression
    this.pp=0;this.totalPPEarned=0;this.round=1;this.totalKOs=0;
    for(var k in this.upgrades)this.upgrades[k].level=0;
    // Preserve: ds, talents, weapons, skins, badges, relics, ascension, prestigeCount, totalPPAllTime, totalKOsAllTime
    // Initialize player combat state
    this.playerHealth=100;this.playerMaxHealth=100;
    this.miniClaudes=[];
    this.saveGame();
  },
};
