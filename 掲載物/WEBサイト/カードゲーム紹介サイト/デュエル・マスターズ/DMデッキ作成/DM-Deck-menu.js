(() => {
  function showSaveComplete() {
    document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
    document.querySelectorAll(":popover-open").forEach(popover => popover.hidePopover());
    const screen = document.createElement("div");
    screen.className = "deck-save-complete";
    screen.setAttribute("role", "region");
    screen.setAttribute("aria-label", "デッキ登録完了");
    const back = document.createElement("button");
    back.type = "button";
    back.textContent = "デッキ作成ホームに戻る";
    back.addEventListener("click", () => location.assign("DM-Deck-top.html"));
    screen.append(back);
    Array.from(document.body.children).forEach(element => { element.inert = true; });
    document.body.append(screen);
    document.body.style.overflow = "hidden";
    back.focus();
  }

  const $=id=>document.getElementById(id), R=DMDeckRules, params=new URLSearchParams(location.search);
  let deck={game:"DM",format:params.get("format")||"advance",name:"",civilizations:[],main:{},hyper:{},gr:{}}, byId=new Map(), zone="main", saving=false;
  let seen={main:new Set(),hyper:new Set(),gr:new Set()}, toastTimer, errorTimer;
  const recipeMode=params.get('recipeRegister')==='1';let sourceRecipe=null,recipePhotos=[],recipeVideos=[],mediaPending=0;
  const recipePanel=document.createElement('fieldset');
  if(recipeMode){const adminLink=document.createElement('a');adminLink.href='../登録・開発/index.html';adminLink.textContent='登録・開発トップへ';const nav=document.createElement('nav');nav.style.padding='12px 20px';nav.append(adminLink);document.body.prepend(nav);recipePanel.innerHTML='<legend>再現デッキ登録</legend><label>レシピ選択 <select id="recipeSelect"><option value="">新規登録</option></select></label><label>キャラクター <input id="recipeCharacter" required></label><label>形式 <select id="recipeFormat"><option value="original">オリジナル</option><option value="advance">アドバンス</option></select></label><label>写真を追加 <input id="recipePhotos" type="file" accept="image/*" multiple></label><label>動画を追加 <input id="recipeVideos" type="file" accept="video/*" multiple></label><label>動画のサムネイル <input id="recipePoster" type="file" accept="image/*"></label><p id="recipeMediaStatus"></p><button id="clearRecipeMedia" type="button">写真・動画をすべて外す</button>';
   $('deckName').closest('label')?.after(recipePanel);
   const readFile=file=>new Promise((resolve,reject)=>{mediaPending++;const reader=new FileReader();reader.onload=()=>{mediaPending--;resolve(reader.result);};reader.onerror=()=>{mediaPending--;reject(reader.error);};reader.readAsDataURL(file);});
   const status=()=>$('recipeMediaStatus').textContent=`写真 ${recipePhotos.length}枚／動画 ${recipeVideos.length}本`;
   $('recipePhotos').onchange=async()=>{try{recipePhotos.push(...await Promise.all([...$('recipePhotos').files].map(readFile)));status();}catch(e){message(e.message);}};
   $('recipeVideos').onchange=async()=>{try{for(const file of $('recipeVideos').files)recipeVideos.push({src:await readFile(file),title:file.name,thumbnail:''});status();}catch(e){message(e.message);}};
   $('recipePoster').onchange=async()=>{try{const file=$('recipePoster').files[0];if(file){const thumbnail=await readFile(file);recipeVideos.forEach(v=>v.thumbnail=thumbnail);status();}}catch(e){message(e.message);}};
   $('clearRecipeMedia').onclick=()=>{if(confirm('このレシピの写真・動画を外しますか？')){recipePhotos=[];recipeVideos=[];status();}};
   $('recipeSelect').onchange=()=>{const id=$('recipeSelect').value;if(savedContents!==null&&contents()!==savedContents&&!confirm('未保存の編集を破棄して切り替えますか？'))return;location.assign('DM-Deck-menu.html?recipeRegister=1'+(id?'&recipeId='+encodeURIComponent(id):'&format=advance'));};
   $('recipeFormat').onchange=()=>{deck.format=$('recipeFormat').value;refresh();};
  }
  let modalCard = null;
  function updateModalControls() {
    if (!modalCard) return;
    let area = $("modalDeckQuantity");
    if (!area) { area = document.createElement("div"); area.id = "modalDeckQuantity"; $("modalRarity").closest("p").after(area); }
    const cardZone = R.zone(modalCard);
    const control = controls(modalCard.cardId, cardZone);
    control.querySelector("output").setAttribute("aria-live", "polite");
    if (!R.allowed(modalCard, R.format(deck))) control.querySelectorAll("button")[1].disabled = true;
    area.replaceChildren(control);
  }
  function message(text){$("deckStatus").textContent=text;$("reviewStatus").textContent=text;}
  function errors(items){clearTimeout(errorTimer);if(items.length)errorTimer=setTimeout(()=>errors([]),5000);for(const id of ["deckErrors","reviewErrors"]) $(id).replaceChildren(...items.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));}
  function button(text,fn){const b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",fn);return b;}
  function notify(text){const n=$("deckLimitNotice");clearTimeout(toastTimer);n.textContent=text;if(!n.matches(":popover-open"))n.showPopover();toastTimer=setTimeout(()=>n.hidePopover(),1000);}
  let savedContents = null;
  const deckZonesForCount = ["main","hyper","gr"];
  function contents() {
    return JSON.stringify([recipeMode?[$('recipeCharacter').value,deck.format,recipePhotos,recipeVideos]:null,$("deckName").value, ...deckZonesForCount.map(key =>
      Object.entries(deck[key] || {}).sort(([a],[b]) => a.localeCompare(b)))]);
  }
  window.addEventListener("beforeunload", event => {
    if (savedContents !== null && contents() !== savedContents) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  function updateHeaderCount() {
    const maximum=zone==='main'?R.mainSize(deck,byId):zone==='hyper'?8:12;
    $("headerDeckCount").textContent = R.zones[zone]+" "+R.total(deck[zone])+"/"+maximum+"枚";
  }
  function change(id,delta,z=zone){
    if(saving)return;
    const next=structuredClone(deck),q=Math.max(0,(next[z][id]||0)+delta);
    if(q)next[z][id]=q;else delete next[z][id];
    const problems=delta>0?R.validate(next,byId,false):[];
    if(problems.length){
      const card=byId.get(id);
      if(card){const same=Object.entries(next[z]).reduce((n,[i,q])=>n+(byId.has(i)&&R.name(byId.get(i))===R.name(card)?q:0),0);if(same>R.limit(card,z))notify(`${R.name(card)}は${R.limit(card,z)}枚までしか入れられません`);}
      errors(problems);return;
    }
    deck=next;updateModalControls();errors([]);message("編集中です。登録するボタンでJSONに保存できます。");refresh();
  }
  function controls(id,z){
    const div=document.createElement("div"),out=document.createElement("output"),card=byId.get(id);div.className="card-quantity";
    const minus=button("−",()=>change(id,-1,z)),plus=button("＋",()=>change(id,1,z));
    minus.disabled=!(deck[z][id]||0);minus.setAttribute("aria-label",`${card?R.name(card):id}を1枚外す`);plus.setAttribute("aria-label",`${card?R.name(card):id}を1枚追加`);
    minus.dataset.control=`${z}:${id}:minus`;plus.dataset.control=`${z}:${id}:plus`;
    out.textContent=`${deck[z][id]||0}枚`;div.append(minus,out,plus);div.addEventListener("click",e=>e.stopPropagation());return div;
  }
  const selectedTypes=new Set(),typeGroup=document.createElement("fieldset"),typeTitle=document.createElement("legend"),typeButtons=document.createElement("div");
  typeGroup.id="deckCardType";typeTitle.textContent="カードの種類";typeButtons.className="dm-tabs";
  for(const type of ["クリーチャー","呪文"]){
    const b=button(type,()=>{if(selectedTypes.has(type))selectedTypes.delete(type);else selectedTypes.add(type);b.setAttribute("aria-pressed",String(selectedTypes.has(type)));refresh();});
    b.dataset.type=type;b.setAttribute("aria-pressed","false");typeButtons.append(b);
  }
  typeGroup.append(typeTitle,typeButtons);document.querySelector(".search-area").prepend(typeGroup);
  function matchesType(card){
    if(zone!=="main"||selectedTypes.size===0)return true;
    const types=[card,card.sideA,card.sideB].filter(Boolean).flatMap(s=>[s.cardTypes,s.cardType].flatMap(v=>Array.isArray(v)?v:v?[v]:[]));
    return [...selectedTypes].some(type=>types.some(value=>String(value).includes(type)));
  }
  // カードリストの検索・詳細表示にデッキ操作を追加する。
  window.DMDeckEditor={
    showModalControls:card=>{modalCard=card;updateModalControls();},
    filter:list=>list.filter(c=>R.allowed(c,R.format(deck))&&R.zone(c)===zone&&(!$("includedOnly").checked||deck[zone][c.cardId])&&matchesType(c)),
    decorate:(div,card)=>{div.dataset.cardId=card.cardId;div.querySelector("img").loading="lazy";div.append(controls(card.cardId,zone));}
  };
  function breakdown(){
    const costs=new Map(),civilizations=new Map(R.civilizationOrder.map(c=>[c,0]));
    for(const [id,q] of Object.entries(deck.main)){
      const c=byId.get(id);if(!c)continue;
      const cost=String((c.sideA||c).cost??"")||"不明";costs.set(cost,(costs.get(cost)||0)+q);
      const sides=[c.sideA||c,c.sideB].filter(Boolean),civs=new Set(sides.flatMap(s=>Array.isArray(s.civilization)?s.civilization:[]));
      civs.forEach(civ=>civilizations.set(civ,(civilizations.get(civ)||0)+q));
    }
    return "コスト別（両面カードはA面）："+[...costs].sort(([a],[b])=>Number(a)-Number(b)).map(([c,q])=>`${c}：${q}枚`).join(" ／ ")+"\n文明別（多色は各文明に加算）："+[...civilizations].map(([c,q])=>`${c}：${q}枚`).join(" ／ ");
  }
  function summary(){
    const focused=document.activeElement?.dataset.control;
    $("deckCounts").textContent=`${R.formats[R.format(deck)]} ｜ メイン ${R.total(deck.main)}/${R.mainSize(deck,byId)}枚`+(R.format(deck)==="original"?"":` ／ 超次元 ${R.total(deck.hyper)}/8枚 ／ 超GR ${R.total(deck.gr)}/12枚`);
    $("deckSummary").replaceChildren();
    for(const [z,label] of Object.entries(R.zones)){
      if(R.format(deck)==="original"&&z!=="main"&&!R.total(deck[z]))continue;
      const section=document.createElement("section"),heading=document.createElement("h3"),list=document.createElement("ul");heading.textContent=`${label} ${R.total(deck[z])}枚`;section.append(heading);
      if(z==="main"){const p=document.createElement("p");p.className="deck-breakdown";p.style.whiteSpace="pre-line";p.textContent=breakdown();section.append(p);}
      Object.keys(deck[z]).forEach(id=>seen[z].add(id));
      for(const id of [...seen[z]].sort((a,b)=>Number((byId.get(b)?.sideA||byId.get(b))?.cost||0)-Number((byId.get(a)?.sideA||byId.get(a))?.cost||0)||compareCards(byId.get(a)||{cardId:a},byId.get(b)||{cardId:b}))){const c=byId.get(id),li=document.createElement("li"),img=document.createElement("img"),name=document.createElement("span");li.dataset.cardId=id;img.src=c?.image||"";img.alt=c?R.name(c):id;img.loading="lazy";name.textContent=img.alt;li.append(img,name,controls(id,z));list.append(li);}
      section.dataset.zone=z;section.append(list);$("deckSummary").append(section);
    }
    if(focused)Array.from($("deckSummary").querySelectorAll("button")).find(b=>b.dataset.control===focused)?.focus({preventScroll:true});
  }
  function refresh(){if(deck.format==='original'&&zone!=='main')zone='main';$('deckZones').querySelectorAll('button').forEach(b=>{b.hidden=deck.format==='original'&&b.dataset.zone!=='main';b.setAttribute('aria-pressed',String(b.dataset.zone===zone));});updateHeaderCount();typeGroup.hidden=zone!=="main";filterCards();summary();}
  $("deckZones").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{zone=b.dataset.zone;$("deckZones").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));refresh();}));
  $("deckZones").firstElementChild.setAttribute("aria-pressed","true");
  $("includedOnly").addEventListener("change",refresh);
  $("resetButton").addEventListener("click",()=>{selectedTypes.clear();typeButtons.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"));$("includedOnly").checked=false;refresh();});
  $("searchButton").addEventListener("click",summary);
  $("openDeckReview").addEventListener("click",()=>{seen={main:new Set(),hyper:new Set(),gr:new Set()};summary();$("reviewDeckName").value=$("deckName").value;$("deckReview").showModal();});
  $("reviewDeckName").addEventListener("input",()=>{$("deckName").value=$("reviewDeckName").value;});
  $("closeDeckReview").addEventListener("click",()=>$("deckReview").close());
  const dialog=$("deckReview");let outsideDown=false;
  const outside=e=>{const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};
  dialog.addEventListener("pointerdown",e=>{outsideDown=e.target===dialog&&outside(e);});dialog.addEventListener("pointercancel",()=>outsideDown=false);dialog.addEventListener("click",e=>{if(outsideDown&&e.target===dialog&&outside(e))dialog.close();outsideDown=false;});
  $("reviewSaveDeck").addEventListener("click",()=>$("saveDeck").click());
  $("saveDeck").addEventListener("click",async()=>{
    if(mediaPending){message("写真・動画の読み込みが終わってから保存してください。");return;}
    if(saving)return;deck.name=$("deckName").value.trim();const problems=R.validate(deck,byId,false);if(!deck.name)problems.unshift("デッキ名を入力してください。");errors(problems);if(problems.length){message("登録できません。内容を確認してください。");return;}
    deck.incomplete=R.validate(deck,byId).length>0;

    saving=true;$("saveDeck").disabled=true;$("reviewSaveDeck").disabled=true;
    try{deck.civilizations=R.civilizations(deck,byId);
    if(recipeMode){if(!$('recipeCharacter').value.trim())throw Error('キャラクターを入力してください');const convert=key=>Object.entries(deck[key]).map(([cardNumber,quantity])=>({cardNumber,quantity}));const result=await DMRecipeStore.save({...sourceRecipe,recipeId:sourceRecipe?.recipeId,title:deck.name,character:$('recipeCharacter').value.trim(),format:deck.format,main:convert('main'),hyper:convert('hyper'),gr:convert('gr'),photos:recipePhotos,videos:recipeVideos,incomplete:deck.incomplete});if(recipeMode)$('recipeFormat').value=deck.format;savedContents=contents();message(result.message);showSaveComplete();return;}
    const saved=await DMDeckStore.save(deck);deck=saved.deck;if(recipeMode)$('recipeFormat').value=deck.format;savedContents=contents();history.replaceState(null,"",`?deck=${encodeURIComponent(deck.id)}`);message(saved.message+(deck.incomplete?" 未完成デッキとして保存しました。":""));showSaveComplete();}
    catch(e){message(e.name==="AbortError"?"保存をキャンセルしました。編集内容は残っています。":`保存できませんでした：${e.message}`);}
    finally{saving=false;$("saveDeck").disabled=false;$("reviewSaveDeck").disabled=false;}
  });
  async function start(){
    try{
      let localWarning="";
      const [,recipes,json,localCards]=await Promise.all([
        DMDeckStore.load(),
        recipeMode || (!params.has("deck") && params.has("recipeId")) ? DMDeckRecipes.load() : [],
        CardCatalog.fetch("../DMカードリスト/DM-cards_data.json").then(response=>{
          if(!response.ok)throw new Error("カードJSONを読み込めませんでした。");
          return response.json();
        }),
        getAllCards().catch(()=>{
          localWarning=" ブラウザ内の登録カードは取得できなかったためJSONのみ表示しています。";
          return [];
        })
      ]);
      if(recipeMode){for(const recipe of recipes)$('recipeSelect').add(new Option(recipe.title,recipe.recipeId));sourceRecipe=recipes.find(r=>r.recipeId===params.get('recipeId'))||null;$('recipeSelect').value=sourceRecipe?.recipeId||'';$('recipeCharacter').value=sourceRecipe?.character||'';recipePhotos=structuredClone(sourceRecipe?.photos||[]);recipeVideos=structuredClone(sourceRecipe?.videos||[]);$('recipeMediaStatus').textContent=`写真 ${recipePhotos.length}枚／動画 ${recipeVideos.length}本`;}
      if(!Array.isArray(json))throw new Error("カードJSONの形式が不正です。");
      byId=new Map(json.map(c=>[c.cardId,normalizeCard(c)]));
      // 登録画面で追加・編集したカードは、そのブラウザの最新データを優先。
      for(const card of localCards)byId.set(card.cardId,card);
      cards=[...byId.values()];
      populatePackFilter();
      if(params.has("deck")){const found=DMDeckStore.read().find(d=>d.id===params.get("deck"));if(!found)throw new Error("保存済みデッキが見つかりません。");deck=structuredClone(found);}
      else if(params.has("recipeId")){
        const recipe=recipes.find(r=>r.recipeId===params.get("recipeId"));if(!recipe)throw new Error("再現デッキが見つかりません。");deck.name=recipe.title||"";deck.format=recipe.format||"advance";
        for(const z of Object.keys(R.zones))for(const e of recipe[z]||[]){deck[z][e.cardNumber]=(deck[z][e.cardNumber]||0)+(e.quantity??1);}
      }
      deck.format=R.format(deck);
      if(!R.formats[deck.format])throw new Error("topからオリジナルかアドバンスを選択してください。");
      $("deckZones").querySelectorAll("button").forEach(b=>{b.hidden=deck.format==="original"&&b.dataset.zone!=="main";});
      $("deckName").value=deck.name;if(recipeMode)$('recipeFormat').value=deck.format;savedContents=contents();refresh();errors(R.validate(deck,byId,false));$("saveDeck").disabled=false;$("openDeckReview").disabled=false;message("＋／−で枚数を変更できます。画像を押すとカード詳細を表示します。"+localWarning);
      if(params.has("recipeId"))$("openDeckReview").click();
    }catch(e){message(e.message);}
  }
  start();
})();
