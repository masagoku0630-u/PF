(() => {
  const currentId = Symbol('入力中のカード');
  let selected = [];
  const area = document.createElement('fieldset');
  const legend = document.createElement('legend');
  const status = document.createElement('p');
  const open = document.createElement('button');
  legend.textContent = 'おすすめカード';
  open.type = 'button';
  open.textContent = 'カード画像から選ぶ';
  area.append(legend, status, open);
  (document.querySelector('main') || document.body).append(area);

  const update = () => status.textContent = selected.length + '枚を設定';
  window.DMRelationsEditor = {
    read: cardId => ({recommendedCards: selected.map(id => id === currentId ? cardId : id)}),
    load(card) {
      selected = (card?.recommendedCards || []).map(id => id === card.cardId ? currentId : id);
      update();
    },
  };

  open.onclick = async () => {
    const dialog = document.createElement('dialog');
    const query = document.createElement('input');
    const cost = document.createElement('input');
    const civ = document.createElement('select');
    const grid = document.createElement('div');
    const done = document.createElement('button');
    const cancel = document.createElement('button');
    query.placeholder = 'カード名・番号';
    query.setAttribute('aria-label', 'カード名・番号');
    cost.type = 'number';
    cost.placeholder = 'コスト';
    cost.setAttribute('aria-label', 'コスト');
    civ.add(new Option('文明すべて', ''));
    for (const value of ['火', '水', '自然', '光', '闇', 'ゼロ']) civ.add(new Option(value, value));
    grid.className = 'dm-related-grid';
    done.textContent = '設定する';
    cancel.textContent = 'キャンセル';

    open.disabled = true;
    let cards;
    try {
      cards = await getAllCards();
    } catch (error) {
      alert(error.message);
      return;
    } finally {
      open.disabled = false;
    }

    const current = window.registrationCopyOptions.draft();
    cards = cards.filter(card => card.cardId !== current?.editingId).sort(DMCardSort.compare);
    const previewUrl = current?.imageFile ? URL.createObjectURL(current.imageFile) : undefined;
    if (current) cards.unshift({...current, image: previewUrl || current.image, current: true});

    let picks = [...selected];
    function render() {
      grid.replaceChildren();
      for (const card of cards) {
        const side = card.sideA || card;
        if (!((side.name || '') + card.cardId).includes(query.value)) continue;
        if (cost.value && String(side.cost) !== cost.value) continue;
        if (civ.value && ![...(side.civilization || []), ...(card.sideB?.civilization || [])].includes(civ.value)) continue;

        const id = card.current ? currentId : card.cardId;
        const button = document.createElement('button');
        const image = new Image();
        button.type = 'button';
        button.setAttribute('aria-pressed', String(picks.includes(id)));
        if (side.image) image.src = side.image;
        image.alt = side.name || card.cardId;
        image.loading = 'lazy';
        button.append(image);
        if (card.current) button.append(document.createTextNode('入力中のカード ' + (side.name || card.cardId)));
        button.onclick = () => {
          picks = picks.includes(id) ? picks.filter(value => value !== id) : [...picks, id];
          button.setAttribute('aria-pressed', String(picks.includes(id)));
        };
        grid.append(button);
      }
    }
    query.oninput = cost.oninput = civ.onchange = render;
    done.onclick = () => {
      selected = picks;
      update();
      dialog.close();
    };
    cancel.onclick = () => dialog.close();
    dialog.append(query, cost, civ, done, cancel, grid);
    dialog.style.cssText = 'width:min(900px,90vw);max-height:85vh;overflow:auto';
    document.body.append(dialog);
    dialog.onclose = () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      dialog.remove();
    };
    render();
    dialog.showModal();
  };

  update();
  const id = new URLSearchParams(location.search).get('cardId');
  if (id) getAllCards().then(list => {
    const card = list.find(candidate => candidate.cardId === id);
    if (card) loadCardToForm(card);
  }).catch(error => status.textContent = error.message);
})();
