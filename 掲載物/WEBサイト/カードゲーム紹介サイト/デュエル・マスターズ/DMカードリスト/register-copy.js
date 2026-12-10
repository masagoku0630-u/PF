// 同名カードでもカード番号・画像を見てコピー元を選べます。
(() => {
  const config = window.registrationCopyOptions;
  const name = document.getElementById('name');
  const normalize = value => String(value || '').normalize('NFKC').replace(/\s/g, '').toLowerCase();
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = 'この名前のカードからコピー';
  name.insertAdjacentElement('afterend', button);
  const status = document.createElement('p'); status.setAttribute('role', 'status'); button.after(status);
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'width:min(900px,90vw);max-height:85vh;padding:24px;border:0;border-radius:12px;';
  const title = document.createElement('h2'); title.textContent = 'コピー元のカードを選択';
  const hint = document.createElement('p'); hint.textContent = '画像を選ぶと情報をコピーします。カード画像・カード番号・レアリティは現在の入力を残します。';
  const close = document.createElement('button'); close.type = 'button'; close.textContent = '閉じる'; close.onclick = () => dialog.close();
  const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px;margin-top:16px;';
  dialog.append(title, hint, close, grid); document.body.append(dialog);
  dialog.addEventListener('click', event => { if(event.target === dialog) { const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close(); } });
  let published, timer, version = 0, copying = false;
  const number = document.getElementById('cardId');
  const numberStatus = document.createElement('p');
  numberStatus.setAttribute('role', 'status');
  numberStatus.style.color = '#b00020';
  number.insertAdjacentElement('afterend', numberStatus);
  let numberTimer, numberVersion = 0;
  async function checkNumber() {
    const value = number.value.trim(), token = ++numberVersion;
    if (!value || value === config.editingId?.()) { numberStatus.textContent = ''; return; }
    numberStatus.textContent = 'カード番号を確認しています…';
    try {
      const existing = (await catalog()).some(card => card.cardId === value);
      if (token !== numberVersion || number.value.trim() !== value || value === config.editingId?.()) return;
      if (existing) {
        number.value = '';
        numberStatus.textContent = value + ' は既に登録されています。別のカード番号を入力してください。';
        alert(value + ' は既に登録されています。カード番号をリセットしました。');
      } else numberStatus.textContent = '';
    } catch (error) {
      if (token === numberVersion) numberStatus.textContent = '重複確認に失敗しました：' + error.message;
    }
  }
  number.addEventListener('input', event => {
    numberVersion++; clearTimeout(numberTimer); numberStatus.textContent = '';
    if (!event.isComposing) numberTimer = setTimeout(checkNumber, 500);
  });
  number.addEventListener('compositionend', () => { clearTimeout(numberTimer); numberTimer=setTimeout(checkNumber,500); });
  number.addEventListener('change', () => { clearTimeout(numberTimer); checkNumber(); });
  number.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); clearTimeout(numberTimer); checkNumber(); }
  });

  async function catalog() {
    if (!published) published = CardCatalog.fetch(config.source, {cache:'no-store'}).then(r => { if(!r.ok)throw Error('カードJSONを読み込めませんでした。');return r.json(); }).catch(e=>{published=null;throw e;});
    const base = await published;
    if (!Array.isArray(base)) throw Error('カードJSONの形式が不正です。');
    const merged = new Map(base.map(card=>[card.cardId,card]));
    for(const card of await config.local())merged.set(card.cardId,card);
    return [...merged.values()];
  }
  async function copy(card) {
    if (copying) return;
    copying = true; button.disabled = true;
    try {
      // フォーム読み込みが画像欄を変更するため、現在の選択とプレビューを退避します。
      const images = [['image', 'imagePreview', 'imagePreviewContainer'], ['imageB', 'imageBPreview', 'imageBPreviewContainer']];
      const preserved = images.map(([inputId, previewId, containerId]) => {
        const input = document.getElementById(inputId);
        if (!input) return null;
        const transfer = new DataTransfer();
        for (const file of input.files) transfer.items.add(file);
        const preview = document.getElementById(previewId);
        const container = document.getElementById(containerId);
        return { input, files: transfer.files, preview, src: preview?.getAttribute('src'), container, display: container?.style.display };
      }).filter(Boolean);
      const id = document.getElementById('cardId').value;
      const rarity = document.getElementById(config.rarity).value;
      config.apply(structuredClone(card));
      document.getElementById('cardId').value = id;
      document.getElementById(config.rarity).value = rarity;
      for (const saved of preserved) {
        saved.input.files = saved.files;
        if (saved.preview) {
          if (saved.src === null) saved.preview.removeAttribute('src');
          else saved.preview.setAttribute('src', saved.src);
        }
        if (saved.container) saved.container.style.display = saved.display;
      }
      dialog.close(); version++;
      status.textContent = 'コピーしました。カード番号・レアリティを確認して「カードを登録」を押してください。コピー元は変更されません。';
    } catch(error) { status.textContent=error.message; }
    finally { copying=false; button.disabled=false; }
  }
  async function search(explicit = false) {
    const query=normalize(name.value), token=++version;
    if(!query)return;
    status.textContent='コピー候補を検索しています…';
    try {
      const matches=(await catalog()).filter(c=>normalize(c.sideA?.name || c.name).includes(query));
      if(token!==version)return;
      grid.replaceChildren();
      status.textContent=matches.length ? `${matches.length}件のコピー候補があります。` : '該当するカードはありません。そのまま新規入力できます。';
      for(const card of matches) {
        const item=document.createElement('button');item.type='button';item.style.cssText='padding:8px;white-space:normal;background:white;color:#222;border:1px solid #ccc;border-radius:8px;cursor:pointer;';
        const img=document.createElement('img');img.src=card.sideA?.image || card.image || '';img.alt=card.sideA?.name || card.name || '';img.loading='lazy';img.style.cssText='width:100%;height:230px;object-fit:contain;';
        const label=document.createElement('div');label.textContent=[img.alt,card.cardId,card.sideA?.rarity || card.rarity,card.vStandard?'Vスタンダード':'',card.clan, ...(Array.isArray(card.nation)?card.nation:[])].filter(Boolean).join(' / ');
        item.append(img,label);item.onclick=()=>copy(card);grid.append(item);
      }
      if(matches.length && !dialog.open)dialog.showModal();
    }catch(error){if(token===version)status.textContent=error.message;}
  }
  name.addEventListener('input', event=>{version++;clearTimeout(timer);if(!event.isComposing && normalize(name.value).length>=2)timer=setTimeout(()=>search(),800);});
  name.addEventListener('compositionend',()=>{clearTimeout(timer);timer=setTimeout(()=>search(),800);});
  name.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();clearTimeout(timer);search(true);}});
  button.onclick=()=>{clearTimeout(timer);search(true);};
})();
