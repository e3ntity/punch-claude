// === UI BUILDERS (attached to G) ===

G.buildWeaponBar=function(){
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
};

G.buildShop=function(){
  var p=$('page-shop');
  var h='<div class="section-title">\u26A1 UPGRADES</div>';
  if(this.activeChallenges.has('ironman'))h+='<div style="text-align:center;color:var(--accent);font-size:11px;margin-bottom:8px">\u{1F6E1}\uFE0F IRONMAN: Upgrades disabled this run</div>';
  var playerCombat=this.playerCombatUnlocked();
  for(var k in this.upgrades){
    var d=UPGRADE_DEFS[k];
    // Hide player combat upgrades until prestige 1
    if(d.prestige1&&!playerCombat)continue;
    var u=this.upgrades[k];
    var cost=this.getCost(u),maxed=u.level>=u.maxLevel,ok=this.pp>=cost&&!maxed&&!this.activeChallenges.has('ironman');
    h+='<div class="upgrade-card'+(maxed?' maxed':ok?' affordable':'')+'" data-upgrade="'+k+'"><div class="uc-top"><span class="uc-name">'+(d.icon||'')+' '+k.replace(/([A-Z])/g,' $1').toUpperCase()+'</span><span class="uc-level">LV '+u.level+'/'+u.maxLevel+'</span></div><div class="uc-desc">'+u.desc+'</div><div class="uc-bottom"><span class="uc-effect">'+u.effectStr(u.level)+'</span><span class="uc-cost pp">'+(maxed?'MAXED':fmt(cost)+' \u{1F44A}')+'</span></div><div class="uc-bar"><div class="uc-bar-fill" style="width:'+(u.level/u.maxLevel*100)+'%"></div></div></div>';
  }
  // Consumables section
  var hasConsumables=false;
  var ch='<div class="section-title">\u{1F392} ITEMS</div>';
  for(var ck in CONSUMABLE_DEFS){
    var cd=CONSUMABLE_DEFS[ck];
    if(ck==='bandage'&&!this.playerCombatUnlocked())continue;
    hasConsumables=true;
    var cok=this.pp>=cd.cost&&!this.activeChallenges.has('ironman');
    ch+='<div class="upgrade-card consumable-card'+(cok?' affordable':'')+'" data-consumable="'+ck+'"><div class="uc-top"><span class="uc-name">'+cd.icon+' '+cd.name.toUpperCase()+'</span><span class="uc-level">USE</span></div><div class="uc-desc">'+cd.desc+'</div><div class="uc-bottom"><span class="uc-effect">One-time use</span><span class="uc-cost pp">'+fmt(cd.cost)+' \u{1F4AA}</span></div></div>';
  }
  if(hasConsumables)h+=ch;
  // Active mutation display
  if(this.activeMutation){
    var muts=Array.isArray(this.activeMutation)?this.activeMutation:[this.activeMutation];
    h+='<div class="section-title">\u{1F9EC} ACTIVE MUTATION'+(muts.length>1?'S':'')+'</div>';
    for(var i=0;i<muts.length;i++){
      var md=MUTATION_DEFS[muts[i]];
      if(md)h+='<div class="mutation-active-card"><span class="mutation-active-icon">'+md.icon+'</span> <strong>'+md.name+'</strong> \u2014 '+md.desc+'</div>';
    }
  }
  p.innerHTML=h;
};

G.refreshShopCards=function(){
  var cards=document.querySelectorAll('#page-shop .upgrade-card[data-upgrade]');var rebuild=false;
  cards.forEach(function(c){var k=c.dataset.upgrade,u=G.upgrades[k];if(!u)return;
    var cost=G.getCost(u),maxed=u.level>=u.maxLevel,ok=G.pp>=cost&&!maxed;
    var cls='upgrade-card'+(maxed?' maxed':ok?' affordable':'');if(c.className!==cls)c.className=cls;
    var lv=c.querySelector('.uc-level');if(lv&&lv.textContent!=='LV '+u.level+'/'+u.maxLevel)rebuild=true;
  });
  var cCards=document.querySelectorAll('#page-shop .consumable-card[data-consumable]');
  cCards.forEach(function(c){var k=c.dataset.consumable,cd=CONSUMABLE_DEFS[k];if(!cd)return;
    var cok=G.pp>=cd.cost&&!G.activeChallenges.has('ironman');
    var cls='upgrade-card consumable-card'+(cok?' affordable':'');if(c.className!==cls)c.className=cls;
  });
  if(rebuild||!cards.length)this.buildShop();
};

G.buildPrestige=function(){
  var p=$('page-prestige'),cl=this.getClaudeLevel(),ncl=this.getNextClaudeLevel(),shards=this.getPrestigeShards();
  var koReq=this.getPrestigeKOReq();
  var stars='\u2B50'.repeat(Math.min(this.prestigeCount,10));
  var h='<div class="claude-level-box"><div class="claude-rank">'+cl.title+' Claude</div><div class="rank-stars">'+(stars||'\u2014')+'</div><div class="claude-rank-sub">HP \u00D7'+(cl.healthM*(1+this.prestigeCount*.35)).toFixed(1)+' \u00B7 Dodge +'+(cl.dodgeB*100).toFixed(0)+'% \u00B7 '+(ncl?'Next: '+ncl.title+' (prestige '+ncl.minP+')':'MAX LEVEL')+'</div></div>';

  // Prestige box
  h+='<div class="prestige-box"><div class="prestige-title">\u{1F48E} PRESTIGE \u{1F48E}</div><div class="prestige-info">Reset PP & upgrades. Claude levels up!<br>Requires '+koReq+' KOs this run ('+this.totalKOs+'/'+koReq+').</div><div class="prestige-gain">+'+shards+' Dignity Shards</div><button class="prestige-btn" '+(shards<=0?'disabled':'')+' onclick="G.prestige()">PRESTIGE NOW</button></div>';

  // Ascension (prestige >= 20)
  if(this.prestigeCount>=20||this.ascensionCount>0){
    h+='<div class="section-title">\u2B50 ASCENSION ('+this.ascensionCount+' AP)</div>';
    if(this.prestigeCount>=20){
      h+='<div class="prestige-box ascension-box"><div class="prestige-title">\u2B50 ASCEND \u2B50</div><div class="prestige-info">Reset prestige count & talents. Gain 1 Ascension Point.</div><button class="prestige-btn ascension-btn" onclick="G.ascend()">ASCEND</button></div>';
    }
    for(var ak in ASCENSION_DEFS){
      var ad=ASCENSION_DEFS[ak],owned=this.ascensionUpgrades.has(ak),canBuy=this.ascensionCount>=ad.cost&&!owned;
      h+='<div class="upgrade-card'+(owned?' maxed':canBuy?' affordable':'')+'" data-buy-ascension="'+ak+'"><div class="uc-top"><span class="uc-name">'+ad.icon+' '+ad.name+'</span><span class="uc-level">'+(owned?'OWNED':'')+'</span></div><div class="uc-desc">'+ad.desc+'</div><div class="uc-bottom"><span class="uc-effect"></span><span class="uc-cost ds">'+(owned?'OWNED':ad.cost+' AP')+'</span></div></div>';
    }
  }

  // Challenges (prestige >= 12)
  if(this.prestigeCount>=12){
    h+='<div class="section-title">\u{1F3C6} CHALLENGES</div><div class="challenge-grid">';
    for(var ck in CHALLENGE_DEFS){
      var cd=CHALLENGE_DEFS[ck],active=this.activeChallenges.has(ck);
      h+='<div class="challenge-card'+(active?' active':'')+'" data-challenge="'+ck+'"><div class="challenge-icon">'+cd.icon+'</div><div class="challenge-name">'+cd.name+'</div><div class="challenge-desc">'+cd.desc+'</div><div class="challenge-bonus">+'+(cd.shardBonus*100)+'% shards</div></div>';
    }
    h+='</div>';
  }

  // Talent Tree
  h+='<div class="section-title">\u{1F333} TALENT TREE</div><div class="talent-tree">';
  var branches={brutality:{name:'BRUTALITY',color:'#ff4444',nodes:['heavyHands','frenzy','berserker']},cunning:{name:'CUNNING',color:'#00ff88',nodes:['deepPockets','headStart','investor']},mastery:{name:'MASTERY',color:'#00ccff',nodes:['precision','zoneMastery','autoRetain']}};
  for(var bk in branches){
    var br=branches[bk];
    h+='<div class="talent-branch" style="--branch-color:'+br.color+'"><div class="branch-title" style="color:'+br.color+'">'+br.name+'</div>';
    for(var ni=0;ni<br.nodes.length;ni++){
      var tk=br.nodes[ni],td=TALENT_TREE_DEFS[tk];
      var lv=this.getTalentLevel(tk),maxed=lv>=td.maxLevel;
      var unlocked=this.isTalentUnlocked(tk);
      var cost=this.getTalentCost(tk);
      var canBuy=unlocked&&!maxed&&this.ds>=cost;
      h+='<div class="talent-node'+(maxed?' maxed':canBuy?' affordable':!unlocked?' locked':'')+'" data-talent="'+tk+'">';
      h+='<div class="talent-icon">'+td.icon+'</div>';
      h+='<div class="talent-info"><div class="talent-name">'+tk.replace(/([A-Z])/g,' $1')+'</div>';
      h+='<div class="talent-pips">';
      for(var pi=0;pi<td.maxLevel;pi++)h+='<span class="pip'+(pi<lv?' filled':'')+'"></span>';
      h+='</div>';
      h+='<div class="talent-desc">'+td.desc+'</div>';
      h+='<span class="talent-effect">'+td.effectStr(lv)+'</span>';
      if(!maxed&&unlocked)h+='<span class="talent-cost">'+cost+' \u{1F48E}</span>';
      else if(!unlocked)h+='<span class="talent-cost">\u{1F512} Req: '+td.requires+'</span>';
      h+='</div></div>';
    }
    h+='</div>';
  }
  h+='</div>';

  // Weapons
  h+='<div class="section-title">\u{1F5E1}\uFE0F WEAPONS</div><div class="unlock-grid">';
  for(var wk in this.weaponDefs){
    var wd=this.weaponDefs[wk];
    if(wk==='fist')continue;var owned=this.unlockedWeapons.has(wk),ok=this.ds>=wd.cost&&!owned;
    h+='<div class="unlock-card'+(owned?' owned':ok?' affordable':' locked')+'" data-buy-weapon="'+wk+'"><div class="unlock-icon">'+wd.emoji+'</div><div class="unlock-name">'+wk.toUpperCase()+'</div><div class="unlock-cost">'+(owned?'':wd.cost+' \u{1F48E}')+'</div><div class="unlock-status'+(owned?' equipped':'')+'">'+(owned?'\u2713 OWNED':'\u00D7'+wd.dmg+' DMG')+'</div></div>';
  }

  // Skins
  h+='</div><div class="section-title">\u{1F3A8} SKINS</div><div class="unlock-grid">';
  for(var sk in this.skinDefs){
    var sd=this.skinDefs[sk];
    var owned=this.unlockedSkins.has(sk),active=this.currentSkin===sk,ok=this.ds>=sd.cost&&!owned;
    h+='<div class="unlock-card'+(active?' active-item':owned?' owned':ok?' affordable':' locked')+'" data-buy-skin="'+sk+'"><div class="unlock-icon">'+sd.emoji+'</div><div class="unlock-name">'+sd.name+'</div><div class="unlock-cost">'+(owned?'':sd.cost+' \u{1F48E}')+'</div><div class="unlock-status'+(active?' equipped':'')+'">'+(active?'\u2713 EQUIPPED':owned?'EQUIP':'')+'</div></div>';
  }
  h+='</div>';
  p.innerHTML=h;
};

G.buildBadges=function(){
  var p=$('page-collection');
  var h='';

  // Relics section (if unlocked)
  if(this.prestigeCount>=8||this.relicInventory.size>0){
    h+='<div class="section-title">\u{1F48E} RELICS (Equip '+this.equippedRelics.length+'/2)</div>';
    h+='<div class="relic-slots">';
    for(var i=0;i<2;i++){
      var rk=this.equippedRelics[i];
      if(rk&&RELIC_DEFS[rk]){
        var rd=RELIC_DEFS[rk];
        h+='<div class="relic-slot filled" data-equip-relic="'+rk+'">'+rd.icon+'<div class="relic-slot-name">'+rd.name+'</div></div>';
      }else{
        h+='<div class="relic-slot empty">EMPTY</div>';
      }
    }
    h+='</div><div class="relic-grid">';
    for(var rk in RELIC_DEFS){
      var rd=RELIC_DEFS[rk],owned=this.relicInventory.has(rk),equipped=this.equippedRelics.indexOf(rk)>=0;
      h+='<div class="relic-card'+(equipped?' equipped':owned?' owned':' locked')+'" data-equip-relic="'+rk+'">';
      h+='<div class="relic-icon">'+rd.icon+'</div>';
      h+='<div class="relic-name">'+rd.name+'</div>';
      h+='<div class="relic-desc">'+rd.desc+'</div>';
      if(equipped)h+='<div class="relic-status">EQUIPPED</div>';
      else if(owned)h+='<div class="relic-status">CLICK TO EQUIP</div>';
      else h+='<div class="relic-status">\u{1F512} Not found</div>';
      h+='</div>';
    }
    h+='</div>';
  }

  // Badges section
  var earned=this.earnedBadges.size,total=Object.keys(this.badges).length;
  h+='<div class="section-title">\u{1F3C5} BADGES</div>';
  h+='<div style="text-align:center;margin-bottom:10px;font-family:\'Orbitron\',sans-serif;font-size:11px;color:var(--gold)">'+earned+'/'+total+' BADGES \u00B7 '+this.getBadgeMult().toFixed(2)+'x BONUS</div><div class="badge-grid">';
  for(var id in this.badges){
    var b=this.badges[id];
    var e=this.earnedBadges.has(id),pct=Math.min(b.prog(this)/b.tgt*100,100);
    h+='<div class="badge-card '+(e?'earned':'unearned')+'"><div class="badge-icon">'+b.icon+'</div><div class="badge-name">'+b.name+'</div><div class="badge-desc">'+b.desc+'</div><div class="badge-bonus">'+(e?'\u2713 ':'')+'+'+((b.bonus-1)*100).toFixed(0)+'%</div>'+(!e?'<div class="badge-progress"><div class="badge-progress-fill" style="width:'+pct+'%"></div></div>':'')+'</div>';
  }
  h+='</div>';
  p.innerHTML=h;
};

G.refreshPrestige=function(){
  var page=$('page-prestige');
  if(!page||!page.classList.contains('active'))return;
  // Update shard gain text
  var shards=this.getPrestigeShards();
  var koReq=this.getPrestigeKOReq();
  var gainEl=page.querySelector('.prestige-gain');
  if(gainEl)gainEl.textContent='+'+shards+' Dignity Shards';
  var infoEl=page.querySelector('.prestige-info');
  if(infoEl)infoEl.innerHTML='Reset PP & upgrades. Claude levels up!<br>Requires '+koReq+' KOs this run ('+this.totalKOs+'/'+koReq+').';
  var btn=page.querySelector('.prestige-btn:not(.ascension-btn)');
  if(btn)btn.disabled=(shards<=0);
};

G.updateStats=function(){
  var p=$('page-stats'),cl=this.getClaudeLevel();
  var h='<div class="section-title">\u{1F4CA} STATISTICS</div><div class="stats-grid">';
  h+='<div class="stat-box"><div class="stat-val">'+fmt(this.totalPPAllTime)+'</div><div class="stat-label">ALL-TIME PP</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.totalKOsAllTime+'</div><div class="stat-label">ALL-TIME KOs</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+fmt(this.totalHits)+'</div><div class="stat-label">TOTAL HITS</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.maxCombo+'x</div><div class="stat-label">MAX COMBO</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.round+'</div><div class="stat-label">ROUND</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+(this.fastestKO===Infinity?'\u2014':this.fastestKO.toFixed(1)+'s')+'</div><div class="stat-label">FASTEST KO</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.critCount+'</div><div class="stat-label">CRITS</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.prestigeCount+'</div><div class="stat-label">PRESTIGES</div></div>';
  if(this.ascensionCount>0)h+='<div class="stat-box"><div class="stat-val">'+this.ascensionCount+'</div><div class="stat-label">ASCENSIONS</div></div>';
  if(this.relicInventory.size>0)h+='<div class="stat-box"><div class="stat-val">'+this.relicInventory.size+'/6</div><div class="stat-label">RELICS</div></div>';
  h+='</div>';

  h+='<div class="section-title" style="margin-top:16px">\u{1F522} MULTIPLIERS</div><div class="stats-grid">';
  h+='<div class="stat-box"><div class="stat-val">'+this.getPPMult().toFixed(2)+'x</div><div class="stat-label">PP MULT</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.getBadgeMult().toFixed(2)+'x</div><div class="stat-label">BADGE MULT</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.getTalentEffect('heavyHands').toFixed(1)+'x</div><div class="stat-label">TALENT DMG</div></div>';
  h+='<div class="stat-box"><div class="stat-val">'+this.getCritChance()+'%</div><div class="stat-label">CRIT CHANCE</div></div>';
  h+='</div>';
  h+='<div style="margin-top:20px;text-align:center"><button class="prestige-btn" style="background:linear-gradient(180deg,#cc2222,#881111);border-color:#ff4444;font-size:14px;padding:8px 20px" id="resetGameBtn">\u{1F5D1}\uFE0F RESET GAME</button></div>';
  p.innerHTML=h;
  var resetBtn=$('resetGameBtn');
  if(resetBtn){
    resetBtn.addEventListener('click',function(){
      if(confirm('Are you sure? This will DELETE all progress and start over!')){
        G._resetting=true;
        try{localStorage.removeItem('punch-claude-v41');localStorage.removeItem('punch-claude-v4');localStorage.removeItem('punch-claude-v3');}catch(e){}
        location.reload();
      }
    });
  }
};
