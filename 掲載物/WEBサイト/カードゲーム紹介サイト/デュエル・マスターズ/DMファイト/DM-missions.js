const DMMissions=(()=>{
 const key='duelmasters.missions.v1';let bundled=[];
 function validate(data){if(!Array.isArray(data?.missions))throw Error('DMミッションJSONの形式が不正です');const ids=new Set();for(const m of data.missions){if(!m||typeof m.id!=='string'||ids.has(m.id)||typeof m.title!=='string'||!m.title.trim()||!Array.isArray(m.deckIds)||m.deckIds.length!==2||m.deckIds.some(id=>typeof id!=='string')||![0,1].includes(m.turn)||!['charge','main','battle'].includes(m.phase)||!Array.isArray(m.layout)||m.layout.length!==2)throw Error('ミッションの設定を確認してください');ids.add(m.id);}return data.missions;}
 function read(){const local=validate(JSON.parse(localStorage.getItem(key)||'{"missions":[]}'));const map=new Map(bundled.map(m=>[m.id,m]));for(const m of local)if(!map.has(m.id)||!map.get(m.id).updatedAt||m.updatedAt>=map.get(m.id).updatedAt)map.set(m.id,m);return [...map.values()];}
 async function load(){const res=await fetch('DM-missions.json',{cache:'no-store'});if(!res.ok)throw Error('DM-missions.jsonを読み込めません');bundled=validate(await res.json());return read();}
 function save(mission){const all=read();if(!mission.id){let n=1;while(all.some(m=>m.id===String(n).padStart(2,'0')))n++;mission.id=String(n).padStart(2,'0');}const saved={...mission,updatedAt:new Date().toISOString()};validate({missions:[saved]});const next=all.filter(m=>m.id!==saved.id);next.push(saved);localStorage.setItem(key,JSON.stringify({missions:next}));bundled=next;return saved;}
 function exportData(){return {missions:read()};}
 function configure(state,decks,layout){const next=structuredClone(state.players);let uid=0;for(let p=0;p<2;p++){const allowed=new Map();for(const zone of ['main','hyper','gr'])for(const [id,n] of Object.entries(decks[p][zone]||{}))allowed.set(id,(allowed.get(id)||0)+n);const used=new Map();for(const z of DMFight.zones)next[p][z]=[];
  if(!Array.isArray(layout[p]))throw Error('配置が不正です');for(const row of layout[p]){if(!DMFight.zones.includes(row.zone)||!allowed.has(row.id)||!Number.isInteger(row.count)||row.count<1||row.count>allowed.get(row.id)||!['A','B'].includes(row.face)||typeof row.tapped!=='boolean'||typeof row.faceDown!=='boolean')throw Error('配置の枚数・ゾーン・状態を確認してください');used.set(row.id,(used.get(row.id)||0)+row.count);for(let i=0;i<row.count;i++)next[p][row.zone].push({uid:++uid,id:row.id,face:row.face,tapped:row.tapped,faceDown:row.faceDown,born:0,origin:decks[p].hyper?.[row.id]?'hyper':decks[p].gr?.[row.id]?'gr':null});}
  for(const [id,n] of allowed)if(used.get(id)!==n)throw Error('すべてのカードを登録枚数どおりに配置してください：'+id);
 }state.players=next;}
 return {load,read,save,exportData,configure,validate};
})();
if(typeof module!=='undefined')module.exports=DMMissions;
