/* DM独立の表示設定。別バージョンのレアリティ順はこの配列で変更できます。 */
const DMRelations=(()=>{
 const rarityOrder=['OR','KGM','MAS','LEG','VIC','SR','VR','R','UC','C'];
 const name=c=>[(c.sideA||c).name,c.sideB?.name].filter(Boolean).map(s=>s.normalize('NFKC').replace(/\s/g,'')).join('/');
 const types=face=>{const value=face?.cardTypes??face?.cardType;return [...new Set((Array.isArray(value)?value:[value]).filter(Boolean).map(t=>String(t).normalize('NFKC').trim()))].sort().join('|');};
 const sameType=(a,b)=>!!types(a.sideA||a)&&types(a.sideA||a)===types(b.sideA||b)&&!!a.sideB===!!b.sideB&&(!a.sideB||(!!types(a.sideB)&&types(a.sideB)===types(b.sideB)));
 function render(card,catalog,anchor,open){let area=document.getElementById('dm-related-cards');if(!area){area=document.createElement('section');area.id='dm-related-cards';anchor.parentElement.append(area);}area.replaceChildren();const rank=c=>{const r=rarityOrder.indexOf((c.sideA||c).rarity);return r<0?999:r;};
 const versions=catalog.filter(c=>c.cardId!==card.cardId&&name(card)&&name(c)===name(card)&&sameType(c,card)).sort((a,b)=>rank(a)-rank(b)||compareCards(a,b));const recommended=(card.recommendedCards||[]).map(id=>catalog.find(c=>c.cardId===id)).filter(Boolean);
 for(const [title,list] of [['別バージョン',versions],['おすすめカード',recommended]]){if(!list.length)continue;const h=document.createElement('h3');h.textContent=title;const grid=document.createElement('div');grid.className='dm-related-grid';for(const c of list){const b=document.createElement('button'),img=new Image();b.type='button';img.src=(c.sideA||c).image||'';img.alt=(c.sideA||c).name||c.cardId;img.loading='lazy';b.append(img);b.onclick=()=>open(c);grid.append(b);}area.append(h,grid);}}
 return {render,rarityOrder};
})();
