const DMLearning=(()=>{
 const storageKey='duelmasters.fightLearning.v1';let records=[],error='';
 function validate(data){if(data?.game!=='DM'||data.version!==1||!Array.isArray(data.records)||data.records.length>20000)throw Error('DM学習JSONを選択してください');for(const r of data.records){if(typeof r.id!=='string'||![0,1].includes(r.winner)||!Array.isArray(r.steps)||r.steps.length>5000)throw Error('対戦記録が不正です');for(const s of r.steps)if(![0,1].includes(s.actor)||typeof s.context!=='string'||s.context.length>500||typeof s.key!=='string'||s.key.length>1000)throw Error('判断記録が不正です');}return data.records;}
 try{const data=localStorage.getItem(storageKey);if(data)records=validate(JSON.parse(data));}catch(e){error=e.message;}
 function context(state,actor,kind){const p=state.players[actor],q=state.players[1-actor];return [kind,state.phase,p.shield.length,q.shield.length,p.mana.filter(c=>!c.tapped).length,p.battle.length,q.battle.length,Math.min(5,p.hand.length)].join('|');}
 function record(state,actor,kind,key){state.learning.push({actor,context:context(state,actor,kind),key});}
 function pick(state,actor,kind,options,random=Math.random){if(!options.length)return null;const c=context(state,actor,kind),scores=new Map();for(const r of records)for(const s of r.steps)if(s.context===c){const v=scores.get(s.key)||[0,0];v[0]++;v[1]+=s.actor===r.winner?1:-1;scores.set(s.key,v);}
 const sorted=[...options].sort((a,b)=>score(b)-score(a));function score(o){const [n,sum]=scores.get(o.key)||[0,0];return ((o.prior||0)*8+sum)/(8+n);}return (state.players[actor].shield.length>1&&random()<0.05?sorted[Math.floor(random()*sorted.length)]:sorted[0]).value;}
 async function persist(){const write=()=>{try{const old=localStorage.getItem(storageKey);if(old){const map=new Map(records.map(r=>[r.id,r]));for(const r of validate(JSON.parse(old)))if(!map.has(r.id))map.set(r.id,r);records=[...map.values()];}localStorage.setItem(storageKey,JSON.stringify(exportData()));error='';}catch(e){error='ブラウザ保存に失敗しました。JSONを書き出してください。';}};if(globalThis.navigator?.locks)await navigator.locks.request(storageKey,write);else write();}
 async function complete(state){if(state.winner===null||!state.learning.length||records.some(r=>r.id===state.id))return;records.push({id:state.id,winner:state.winner,steps:structuredClone(state.learning)});await persist();}
 async function importData(data){const map=new Map(records.map(r=>[r.id,r]));for(const r of validate(data))if(!map.has(r.id))map.set(r.id,structuredClone(r));records=[...map.values()];await persist();}
 function exportData(){return {game:'DM',version:1,records};}function stats(){return {matches:records.length,decisions:records.reduce((n,r)=>n+r.steps.length,0),error};}
 return {record,pick,complete,importData,exportData,stats};
})();
if(typeof module!=='undefined')module.exports=DMLearning;
