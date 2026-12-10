/* DM専用の基本対戦処理。個別能力は明示的な効果操作で解決する。 */
const DMFight=(()=>{
 const zones=['deck','hand','shield','mana','battle','grave','hyper','gr','removed'];
 function start(decks,cards,first=0,random=Math.random){
  let serial=0;const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const create=deck=>{const who=Object.fromEntries(zones.map(z=>[z,[]]));for(const [key,zone] of [['main','deck'],['hyper','hyper'],['gr','gr']])for(const [id,n] of Object.entries(deck[key]||{})){if(!cards.has(id)||!Number.isInteger(n)||n<1||n>100)throw Error('デッキのカード・枚数を確認してください');for(let i=0;i<n;i++)who[zone].push({uid:++serial,id,tapped:false,born:0,face:'A'});}if(who.deck.length<10)throw Error('開始にはメインデッキが10枚以上必要です');shuffle(who.deck);shuffle(who.gr);who.shield=who.deck.splice(0,5);who.hand=who.deck.splice(0,5);return who;};
  const state={version:1,game:'DM-fight',players:decks.map(create),turn:first,turnNumber:1,phase:'charge',charged:false,winner:null,log:['ファイト開始'],learning:[],id:globalThis.crypto?.randomUUID?.()||String(Date.now())};
  const record=(actor,kind,key)=>{if(typeof DMLearning!=='undefined')DMLearning.record(state,actor,kind,key);};
  const who=()=>state.players[state.turn],opp=()=>state.players[1-state.turn];
  const side=c=>{const raw=cards.get(c.id);return c.face==='B'&&raw.sideB?raw.sideB:raw.sideA||raw;};
  const civs=c=>[...new Set([...(cards.get(c.id)?.sideA?.civilization||cards.get(c.id)?.civilization||[]),...(cards.get(c.id)?.sideB?.civilization||[])])].filter(x=>x!=='ゼロ');
  const power=c=>Math.max(0,(parseInt(side(c).power)||0)+(c.bonus||0));
  const keyword=(c,k)=>String(side(c).effect||'').split('\n').some(line=>line.trim().startsWith(k));
  const active=()=>state.winner===null;
  const locate=(player,uid)=>{for(const zone of zones){const index=state.players[player][zone].findIndex(c=>c.uid===uid);if(index>=0)return {zone,index,card:state.players[player][zone][index]};}return null;};
  function move(player,uid,destination){const at=locate(player,uid);if(!at||!zones.includes(destination))return false;const c=at.card;state.players[player][at.zone].splice(at.index,1);
   if(at.zone==='battle' && destination!=='battle' && destination!=='removed'){
    if(c.origin==='hyper')destination='hyper';if(c.origin==='gr')destination='gr';
   }
   if(destination==='battle'){c.origin=c.origin||(['hyper','gr'].includes(at.zone)?at.zone:null);c.born=state.turnNumber;}
   else {c.tapped=false;c.bonus=0;c.face='A';}
   state.players[player][destination].push(c);return true;
  }
  function draw(player,n=1){for(let i=0;i<n;i++){const c=state.players[player].deck.shift();if(!c){state.winner=1-player;return;}state.players[player].hand.push(c);if(!state.players[player].deck.length){state.winner=1-player;return;}}}
  function charge(uid){const c=who().hand.find(c=>c.uid===uid);if(!active()||state.phase!=='charge'||state.charged||!c)return false;record(state.turn,'charge',c.id);move(state.turn,uid,'mana');c.tapped=civs(c).length>1;state.charged=true;state.phase='main';return true;}
  function payment(c,selected){const cost=Number(side(c).cost);if(!Number.isInteger(cost)||cost<0)return false;const need=(side(c).civilization||[]).filter(x=>x!=='ゼロ');if(selected.some(x=>x.tapped)||new Set(selected.map(x=>x.uid)).size!==selected.length)return false;if(selected.reduce((n,x)=>n+(civs(x).length===5?0:1),0)<cost)return false;
   function match(i,used){if(i===need.length)return true;return selected.some((m,j)=>!used.has(j)&&civs(m).includes(need[i])&&match(i+1,new Set([...used,j])));}return match(0,new Set());}
  function autoMana(c,offset=0){const available=who().mana.filter(c=>!c.tapped);const pool=[...available.slice(offset),...available.slice(0,offset)];if(!payment(c,pool))return null;for(let size=0;size<=pool.length;size++){let found;function find(i,a){if(found)return;if(a.length===size){if(payment(c,a))found=a;return;}if(pool.length-i<size-a.length)return;for(let j=i;j<pool.length;j++)find(j+1,[...a,pool[j]]);}find(0,[]);if(found)return found.map(x=>x.uid);}return null;}
  function play(uid,manaIds,face='A',free=false,player=state.turn){const owner=state.players[player],c=owner.hand.find(c=>c.uid===uid);if(!active()||!c||(!free&&(player!==state.turn||state.phase!=='main')))return false;const candidate={...c,face},data=side(candidate),types=data.cardTypes||[data.cardType];if(!types.some(t=>t==='クリーチャー'||t==='呪文')||types.some(t=>String(t).includes('進化')))return false;
   const paid=manaIds.map(id=>owner.mana.find(m=>m.uid===id));if(!free&&(paid.some(x=>!x)||!payment(candidate,paid)))return false;
   record(player,'play',c.id+'|'+face);if(!free)record(player,'cost',paid.map(m=>m.id).sort().join('|')||'free');
   if(!free)paid.forEach(m=>m.tapped=true);c.face=face;const spell=types.includes('呪文')&&!types.includes('クリーチャー');move(player,uid,spell?'grave':'battle');if(!spell)c.face=face;state.log.push((data.name||c.id)+(spell?'を唱えた（効果を確認）':'を召喚'));return true;}
  const canAttack=c=>active()&&state.phase==='battle'&&!c.tapped&&(c.born<state.turnNumber||keyword(c,'スピードアタッカー'))&&!keyword(c,'このクリーチャーは攻撃できない');
  function attacks(){return who().battle.filter(canAttack);}
  function declare(uid,target){const c=who().battle.find(c=>c.uid===uid),victim=opp().battle.find(c=>c.uid===target);if(!c||!canAttack(c)||(target!=='player'&&(!victim||!victim.tapped)))return null;record(state.turn,'attack',c.id+'|'+(target==='player'?'player':victim.id));c.tapped=true;return {player:state.turn,uid,target};}
  function blockers(attack){return state.players[1-attack.player].battle.filter(c=>!c.tapped&&keyword(c,'ブロッカー'));}
  function resolve(attack,blocker=null){if(!active())return [];const attacker=state.players[attack.player].battle.find(c=>c.uid===attack.uid);if(!attacker)return [];const enemy=state.players[1-attack.player];let target=attack.target;
   if(blocker!==null&&!blockers(attack).some(c=>c.uid===blocker))throw Error('ブロッカーを選び直してください');
   record(1-attack.player,'block',blocker===null?'skip':enemy.battle.find(c=>c.uid===blocker).id);if(blocker!==null){const b=blockers(attack).find(c=>c.uid===blocker);if(!b)throw Error('ブロッカーを選び直してください');b.tapped=true;target=blocker;}
   if(target!=='player'){const c=enemy.battle.find(c=>c.uid===target);if(!c)return [];const a=power(attacker),b=power(c);if(a<=b)move(attack.player,attacker.uid,'grave');if(a>=b)move(1-attack.player,c.uid,'grave');return [];}
   if(!enemy.shield.length){state.winner=attack.player;return [];}
   const count=keyword(attacker,'ワールド・ブレイカー')?enemy.shield.length:keyword(attacker,'Q・ブレイカー')?4:keyword(attacker,'T・ブレイカー')?3:keyword(attacker,'W・ブレイカー')?2:keyword(attacker,'パワード・ブレイカー')?Math.max(1,Math.floor(power(attacker)/6000)):1;
   const broken=enemy.shield.slice(0,count);for(const c of broken)move(1-attack.player,c.uid,'hand');return broken;
  }
  function next(){if(!active())return;record(state.turn,'phase','end');if(state.phase==='charge')state.phase='main';else if(state.phase==='main')state.phase='battle';else {state.turn=1-state.turn;state.turnNumber++;state.phase='charge';state.charged=false;for(const p of state.players)for(const c of p.battle)c.bonus=0;for(const c of [...who().mana,...who().battle])c.tapped=false;draw(state.turn);}}
  return {state,side,civs,power,keyword,locate,move,draw,charge,payment,autoMana,play,attacks,declare,blockers,resolve,next};
 }
 return {start,zones};
})();
if(typeof module!=='undefined')module.exports=DMFight;
