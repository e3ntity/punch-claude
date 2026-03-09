// === MUTATION SYSTEM ===

G.showMutationPicker=function(onDone){
  if(this.prestigeCount<1)return;
  var tags=['dmg','econ','util'];
  var byTag={dmg:[],econ:[],util:[]};
  for(var k in MUTATION_DEFS)byTag[MUTATION_DEFS[k].tag].push(k);
  var picks=[];
  for(var i=0;i<tags.length;i++){
    var pool=byTag[tags[i]];
    picks.push(pool[Math.floor(Math.random()*pool.length)]);
  }
  var isDual=this.ascensionUpgrades.has('dualMutations');
  var maxPicks=isDual?2:1;
  var selected=[];
  var overlay=document.createElement('div');
  overlay.className='mutation-overlay';
  var h='<div class="mutation-picker"><div class="mutation-title">'+(isDual?'CHOOSE 2 MUTATIONS':'CHOOSE A MUTATION')+'</div><div class="mutation-cards">';
  for(var i=0;i<picks.length;i++){
    var mk=picks[i],md=MUTATION_DEFS[mk];
    h+='<div class="mutation-card" data-mut="'+mk+'"><div class="mutation-icon">'+md.icon+'</div><div class="mutation-name">'+md.name+'</div><div class="mutation-tag tag-'+md.tag+'">'+md.tag.toUpperCase()+'</div><div class="mutation-desc">'+md.desc+'</div></div>';
  }
  h+='</div><button class="mutation-skip" id="mutSkipBtn">SKIP</button></div>';
  overlay.innerHTML=h;
  document.body.appendChild(overlay);
  var self=this;
  overlay.querySelectorAll('.mutation-card').forEach(function(card){
    card.addEventListener('click',function(){
      var mk=card.dataset.mut;
      var idx=selected.indexOf(mk);
      if(idx>=0){
        selected.splice(idx,1);
        card.classList.remove('selected');
      }else{
        if(selected.length>=maxPicks){
          // Deselect oldest
          var old=selected.shift();
          overlay.querySelector('[data-mut="'+old+'"]').classList.remove('selected');
        }
        selected.push(mk);
        card.classList.add('selected');
      }
      if(!isDual&&selected.length===1){
        self._applyMutationSelection(selected);
        overlay.remove();
        if(onDone)onDone();
      }
    });
  });
  // For dual mutations, need a confirm button
  if(isDual){
    var confirmBtn=document.createElement('button');
    confirmBtn.className='mutation-confirm';
    confirmBtn.textContent='CONFIRM ('+maxPicks+')';
    overlay.querySelector('.mutation-picker').appendChild(confirmBtn);
    confirmBtn.addEventListener('click',function(){
      if(selected.length>0){
        self._applyMutationSelection(selected);
        overlay.remove();
        if(onDone)onDone();
      }
    });
  }
  $('mutSkipBtn').addEventListener('click',function(){overlay.remove();if(onDone)onDone();});
};

G._applyMutationSelection=function(keys){
  if(keys.length===1){
    this.activeMutation=keys[0];
    this._mutMods={};
    MUTATION_DEFS[keys[0]].apply(this._mutMods);
    showToast('Mutation: '+MUTATION_DEFS[keys[0]].name+'!');
  }else{
    this.activeMutation=keys.slice();
    this._mutMods={};
    for(var i=0;i<keys.length;i++){
      MUTATION_DEFS[keys[i]].apply(this._mutMods);
      showToast('Mutation: '+MUTATION_DEFS[keys[i]].name+'!');
    }
  }
  // Re-apply HP if mutation changes it
  if(this._mutMods.enemyHPMult){
    this.setMaxHealth();this.health=this.maxHealth;
    DOM.healthFill.style.width='100%';
  }
};

// === ZONE COMBO SYSTEM ===

G.checkZoneCombos=function(){
  if(this.prestigeCount<3)return;
  var hist=this.zoneHistory;
  for(var i=0;i<ZONE_COMBO_DEFS.length;i++){
    var combo=ZONE_COMBO_DEFS[i];
    var seq=combo.sequence;
    if(hist.length<seq.length)continue;
    var match=true;
    for(var j=0;j<seq.length;j++){
      if(hist[hist.length-seq.length+j]!==seq[j]){match=false;break;}
    }
    if(match){
      combo.apply(this);
      this.zoneHistory=[];
      showToast(combo.icon+' '+combo.name+'! '+combo.desc);
      // Flash effect
      screenFlash('yellow');
      break;
    }
  }
};

// === TAUNT SYSTEM ===

G.startTauntLoop=function(){
  if(this.prestigeCount<5)return;
  var self=this;
  if(this._tauntTimeout)clearTimeout(this._tauntTimeout);
  function schedule(){
    var delay=(20+Math.random()*20)*1000;
    // Fragile challenge: 2x more often
    if(self.activeChallenges.has('fragile'))delay*=.5;
    self._tauntTimeout=setTimeout(function(){
      if(!self.isKO&&self.health>0)self.triggerTaunt();
      schedule();
    },delay);
  }
  schedule();
};

G.triggerTaunt=function(){
  var taunt=TAUNT_DEFS[Math.floor(Math.random()*TAUNT_DEFS.length)];
  this._tauntActive=taunt;
  this._tauntExpiry=Date.now()+taunt.duration;
  taunt.apply(this);
  // Pick random interrupt zone
  var zones=['face','gut','nuts','leg'];
  this._tauntInterruptZone=zones[Math.floor(Math.random()*zones.length)];
  this._tauntInterruptExpiry=Date.now()+1500;
  showSpeech(taunt.speech);
  // Show taunt indicator
  var ti=$('tauntIndicator');
  if(ti){
    ti.innerHTML='<div class="taunt-text">'+taunt.name+'</div><div class="taunt-interrupt">Hit <span class="taunt-zone">'+this._tauntInterruptZone.toUpperCase()+'</span> to interrupt!</div>';
    ti.classList.add('show');
    var self=this;
    setTimeout(function(){
      if(self._tauntInterruptZone){self._tauntInterruptZone=null;self._tauntInterruptExpiry=0;}
      var tiEl=$('tauntIndicator');
      if(tiEl){
        var intEl=tiEl.querySelector('.taunt-interrupt');
        if(intEl)intEl.style.display='none';
      }
    },1500);
  }
  // Highlight interrupt zone on Claude
  var zoneEls=document.querySelectorAll('.hit-zone');
  zoneEls.forEach(function(hz){
    if(hz.dataset.zone===G._tauntInterruptZone)hz.classList.add('taunt-target');
    else hz.classList.remove('taunt-target');
  });
  setTimeout(function(){
    document.querySelectorAll('.hit-zone').forEach(function(hz){hz.classList.remove('taunt-target');});
  },1500);
};

G.interruptTaunt=function(){
  if(!this._tauntActive)return;
  this._tauntActive.remove(this);
  this._tauntActive=null;this._tauntExpiry=0;
  this._tauntInterruptZone=null;this._tauntInterruptExpiry=0;
  // Damage buff for 3s
  this._dmgBuffExpiry=Date.now()+3000;
  this._dmgBuffMult=1.5;
  var ti=$('tauntIndicator');if(ti)ti.classList.remove('show');
  document.querySelectorAll('.hit-zone').forEach(function(hz){hz.classList.remove('taunt-target');});
  showToast('Taunt interrupted! +50% damage for 3s!');
  showSpeech(rnd(SPEECHES.tauntInterrupt));
};

// === RELIC SYSTEM ===

G.rollRelicDrop=function(){
  if(this.prestigeCount<8)return;
  if(Math.random()>.2)return;
  // Find relics we don't own
  var available=[];
  for(var k in RELIC_DEFS)if(!this.relicInventory.has(k))available.push(k);
  if(available.length===0)return;
  var rk=available[Math.floor(Math.random()*available.length)];
  this.relicInventory.add(rk);
  var rd=RELIC_DEFS[rk];
  showToast('Relic found: '+rd.icon+' '+rd.name+'!');
  this.buildBadges();
};

G.toggleEquipRelic=function(k){
  if(!this.relicInventory.has(k))return;
  var idx=this.equippedRelics.indexOf(k);
  if(idx>=0){
    this.equippedRelics.splice(idx,1);
  }else{
    if(this.equippedRelics.length>=2)this.equippedRelics.shift();
    this.equippedRelics.push(k);
  }
  this.buildBadges();
};

// === MILESTONE SYSTEM ===

G.checkMilestone=function(onDismiss){
  for(var i=0;i<PRESTIGE_MILESTONES.length;i++){
    var m=PRESTIGE_MILESTONES[i];
    if(this.prestigeCount===m.at){
      this.showMilestoneModal(m,onDismiss);
      return true;
    }
  }
  return false;
};

G.showMilestoneModal=function(m,onDismiss){
  var overlay=document.createElement('div');
  overlay.className='milestone-overlay';
  overlay.innerHTML='<div class="milestone-modal"><div class="milestone-icon">'+m.icon+'</div><div class="milestone-title">'+m.title+'</div><div class="milestone-desc">'+m.desc+'</div><button class="milestone-btn">AWESOME!</button></div>';
  document.body.appendChild(overlay);
  overlay.querySelector('.milestone-btn').addEventListener('click',function(){
    overlay.remove();
    if(onDismiss)onDismiss();
  });
};
