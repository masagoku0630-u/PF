const assert=require('node:assert/strict');
const rules=require('../ヴァンガード/VGデッキ作成/VG-Deck-rules.js');
const rideNames=['未来の魔法師 ゼーリス','見習い魔法師 ゼーリス','稀代の魔法師 ゼーリス','赫月の大魔法師 ゼーリス “幻創”'];
const cards=rideNames.map((name,i)=>({cardId:'ride'+i,name,grade:String(i),cardType:'ノーマルユニット',nation:['ケテルサンクチュアリ']}));
const byId=new Map(cards.map(c=>[c.cardId,c]));
const deck={nation:'ケテルサンクチュアリ',ride:Object.fromEntries(cards.map((c,i)=>[String(i),c.cardId])),main:{},g:{}};
for(const name of ['ユニット “幻影”','ユニット “○○・幻影”','幻影のユニット']) {
 const card={name,cardType:'ノーマルユニット',nation:['ダークステイツ']};
 assert.equal(rules.allowedInDeck(card,deck,byId),true);
 assert.equal(rules.allowedInDeck(card,{...deck,ride:{}},byId),false);
}
assert.equal(rules.allowedInDeck({name:'普通のユニット',effect:'幻影',cardType:'ノーマルユニット',nation:['ダークステイツ']},deck,byId),false);
assert.equal(rules.allowedInDeck({name:'幻影のオーダー',cardType:'セットオーダー',nation:['ダークステイツ']},deck,byId),false);
for(const cardType of ['トークン','トークンセットオーダー','マーカー','エネルギー']) {
 for(const zone of ['main','ride','g']) assert.equal(rules.availableInZone({cardType},zone,{crest:true}),false);
}
const crest={name:'エネルギージェネレーター',cardType:'ライドデッキクレスト',effect:'デッキには入れられない'};
assert.equal(rules.availableInZone(crest,'ride',{crest:true}),true);
assert.equal(rules.availableInZone(crest,'ride',{grade:'0'}),false);
assert.equal(rules.availableInZone(crest,'main'),false);
assert.equal(rules.availableInZone(crest,'g'),false);
for(const effect of ['これはデッキには入れられない','デッキに入れられない','デッキには入れることができない']) {
 const card={cardId:'outside',name:'デッキ外カード',cardType:'セットオーダー',effect,nation:['ケテルサンクチュアリ']};
 assert.equal(rules.availableInZone(card,'main'),false);
 const map=new Map([...byId,[card.cardId,card]]);
 assert.ok(rules.validate({...deck,main:{outside:1}},map,false).some(e=>e.includes('デッキに入れられません')));
}
assert.equal(rules.availableInZone({cardType:'セットオーダー',effect:'デッキに1枚だけ入れられる'},'main'),true);
console.log('PASS: 幻影の名前判定・ライドライン条件・デッキ外カード・クレスト専用枠');
for (const [name,cardType] of [['星域','その他'],['フォースⅠ','その他'],['アクセルⅡ','マーカー'],['プロテクトⅠ','イマジナリーギフト'],['今後追加するギフト','その他']]) {
 const card={cardId:'aid',name,cardType,nation:['ケテルサンクチュアリ']};
 assert.equal(rules.availableInZone(card,'main'),false,name);
 assert.ok(rules.validate({...deck,main:{aid:1}},new Map([...byId,['aid',card]]),false).some(e=>e.includes('メインデッキに入れられません')),name);
}
assert.equal(rules.availableInZone({cardType:'ノーマルユニット',name:'フォースを含むユニット',effect:'イマジナリーギフトを得る'},'main'),true);
for(const cardType of rules.config.mainCardTypes) assert.equal(rules.availableInZone({cardType},'main'),true);
console.log('PASS: astral plane, current/future gifts and other aids excluded; normal units/orders retained');
