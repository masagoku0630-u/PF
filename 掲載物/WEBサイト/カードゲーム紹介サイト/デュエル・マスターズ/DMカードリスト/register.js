// 効果テキスト専用。日本語・能力アイコンの括弧・長音符は変更しません。
function normalizeEffectText(value) {
  return String(value ?? "").replace(/[！-～]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/　/g, " ").replace(/[−﹣]/g, "-").replace(/﹢/g, "+");
}
function normalizeEffectCard(card) {
  if (!card || typeof card !== "object") return card;
  const result = { ...card };
  if (typeof result.effect === "string") result.effect = normalizeEffectText(result.effect);
  for (const side of ["sideA", "sideB"]) if (result[side]) result[side] = normalizeEffectCard(result[side]);
  return result;
}
function normalizeEffectInputs() {
  document.querySelectorAll('#effect, #effectA, #effectB').forEach(field => {
    const start = field.selectionStart, end = field.selectionEnd;
    const value = normalizeEffectText(field.value);
    if (field.value !== value) { field.value = value; field.setSelectionRange(start, end); }
  });
}
document.addEventListener("input", event => {
  if (!event.isComposing && ["effect", "effectA", "effectB"].includes(event.target.id)) normalizeEffectInputs();
});
document.addEventListener("compositionend", normalizeEffectInputs);
// 保存ボタンの処理が値を読む前に、貼り付け・読み込み済みの値も揃える。
document.addEventListener("click", normalizeEffectInputs, true);
document.addEventListener("submit", normalizeEffectInputs, true);

// この登録ページ専用のJSONバックアップ処理。
(function (global) {
  "use strict";

  function readAll(db, storeName) {
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(storeName, "readonly");
      const request = transaction.objectStore(storeName).getAll();
      transaction.oncomplete = function () { resolve(request.result); };
      transaction.onabort = function () { reject(transaction.error); };
    });
  }

  function importCards(db, storeName, cards, isCard) {
    if (!Array.isArray(cards)) {
      return Promise.reject(new Error("無効なJSONファイル形式です（配列データではありません）。"));
    }
    // 別ゲームのファイルを選んだ場合は、一部だけ取り込まず全体を中止する。
    if (cards.some(function (card) { return card && card.cardId && !isCard(card); })) {
      return Promise.reject(new Error("このゲームのカードデータではありません。JSONファイルを確認してください。"));
    }
    return new Promise(function (resolve, reject) {
      const counts = { added: 0, duplicate: 0, invalid: 0 };
      const transaction = db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      // 同じファイル内の重複も、最初の1件だけを追加する。
      const seen = new Set();
      cards.forEach(function (card) {
        if (!card || typeof card.cardId !== "string" || !card.cardId.trim()) {
          counts.invalid++;
          return;
        }
        if (seen.has(card.cardId)) { counts.duplicate++; return; }
        seen.add(card.cardId);
        const request = store.get(card.cardId);
        request.onsuccess = function () {
          if (request.result) { counts.duplicate++; return; }
          store.add(normalizeEffectCard(card));
          counts.added++;
        };
      });
      transaction.oncomplete = function () { resolve(counts); };
      transaction.onabort = function () { reject(transaction.error || new Error("インポートに失敗しました。")); };
    });
  }

  function bindBackup(options) {
    const exportButton = document.getElementById("exportJsonButton");
    const importInput = document.getElementById("importJsonInput");
    if (exportButton) exportButton.textContent = "JSONバックアップをダウンロード";
    async function exportJson() {
      if (exportButton.disabled) return;
      exportButton.disabled = true;
      let db;
      try {
        const response = await CardCatalog.fetch(options.sourceUrl || "DM-cards_data.json", { cache: "no-store" });
        if (!response.ok) throw new Error("現在のJSONを取得できないため、書き出しを中止しました。");
        const publishedCards = await response.json();
        if (!Array.isArray(publishedCards) || publishedCards.some(card => !card || typeof card.cardId !== "string" || !card.cardId.trim() || !options.isCard(card))) {
          throw new Error("現在のJSONのカード形式が不正です。");
        }
        if (new Set(publishedCards.map(card => card.cardId)).size !== publishedCards.length) {
          throw new Error("現在のJSONに重複するカード番号があります。");
        }
        db = await options.openDatabase();
        const localCards = (await readAll(db, options.storeName)).map(normalizeEffectCard);
        if (localCards.some(card => !card || typeof card.cardId !== "string" || !card.cardId.trim() || !options.isCard(card))) {
          throw new Error("ブラウザ内のカード形式が不正です。");
        }
        const merged = new Map(publishedCards.map(card => [card.cardId, normalizeEffectCard(card)]));
        for (const card of localCards) merged.set(card.cardId, card);
        const cards = [...merged.values()];
        if (!cards.length) { alert("保存するカードデータがありません。"); return; }
        await CardCatalog.convertExportImages(cards);
        const json = JSON.stringify(cards, null, 2);
        const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url; link.download = options.fileName;
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        alert("JSONバックアップのダウンロードを開始しました（" + cards.length + "件）。\nダウンロードしたJSONで、元フォルダの同名ファイルを置き換えてください。");
      } catch (error) {
        console.error(error);
        alert("JSONの書き出しに失敗しました。\n" + (error.message || error));
      } finally {
        if (db && options.closeDatabase) db.close();
        exportButton.disabled = false;
      }
    }
    if (exportButton) exportButton.addEventListener("click", exportJson);
    if (importInput) importInput.addEventListener("change", async function () {
      const file = importInput.files[0];
      if (!file) return;
      importInput.disabled = true;
      let db;
      try {
        const cards = JSON.parse(await file.text());
        db = await options.openDatabase();
        const counts = await importCards(db, options.storeName, cards, options.isCard);
        alert(`インポートが完了しました。\n追加: ${counts.added}件\nスキップ(重複): ${counts.duplicate}件\n無効: ${counts.invalid}件`);
      } catch (error) {
        console.error(error);
        alert("JSONの読み込みに失敗しました。" + (error.message || ""));
      } finally {
        if (db && options.closeDatabase) db.close();
        importInput.value = "";
        importInput.disabled = false;
      }
    });
  }

  global.CardRegistration = { bindBackup: bindBackup, importCards: importCards };
})(window);

// ========================================
// デュエル・マスターズ
// カード登録処理 (IndexedDB対応版)
// ========================================

const DB_NAME = "dmCardsDB";
const STORE_NAME = "cards";
const DB_VERSION = 1;

// 編集中のカード。null のときは新規登録として扱う。
let editingCard = null;

// ========================================
// IndexedDBを開く関数
// ========================================

function openDatabase() {

  return new Promise((resolve, reject) => {

    const request =
      indexedDB.open(
        DB_NAME,
        DB_VERSION
      );

    request.onerror = () =>
      reject(request.error);

    request.onsuccess = () =>
      resolve(request.result);

    request.onupgradeneeded =
      (event) => {

        const db =
          event.target.result;

        if (
          !db.objectStoreNames.contains(
            STORE_NAME
          )
        ) {

          db.createObjectStore(
            STORE_NAME,
            {
              keyPath: "cardId"
            }
          );

        }

      };

  });

}


// ========================================
// すべてのカードを取得する関数
// ========================================

async function getAllCards() {

  const db =
    await openDatabase();

  return new Promise(
    (resolve, reject) => {

      const transaction =
        db.transaction(
          STORE_NAME,
          "readonly"
        );

      const store =
        transaction.objectStore(
          STORE_NAME
        );

      transaction.oncomplete = () => db.close();
      transaction.onabort = () => { db.close(); reject(transaction.error); };
      const request =
        store.getAll();

      request.onsuccess =
        () => resolve(
          request.result.map(card => CardCatalog.resolveImages(card))
        );

      request.onerror =
        () => reject(
          request.error
        );

    }
  );

}


// ========================================
// カードを保存する関数
// ========================================

async function saveCard(card, overwriteOnly) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    let result = null;
    const request = store.get(card.cardId);
    request.onsuccess = function () {
      const existing = request.result;
      if (overwriteOnly && !existing) {
        alert("上書き対象のカードが見つかりません。もう一度読み込んでください。");
        return;
      }
      if (existing && !confirm("カード番号「" + card.cardId + "」の登録内容を上書きしますか？")) return;
      // 未編集の追加データを消さずに、フォームの項目だけ更新する。
      const saved = { ...existing, ...card,
        sideA: { ...(existing && existing.sideA), ...card.sideA },
        sideB: card.sideB ? { ...(existing && existing.sideB), ...card.sideB } : null
      };
      if (existing && !existing.sideA) Object.assign(saved, card.sideA);
      store.put(saved);
      result = existing ? "updated" : "created";
    };
    transaction.oncomplete = () => { db.close(); resolve(result); };
    transaction.onabort = () => { db.close(); reject(transaction.error || new Error("保存に失敗しました。")); };
  });
}

// ========================================
// 登録ボタン
// ========================================

const registerButton =
  document.getElementById(
    "registerButton"
  );


// ========================================
// 画像プレビュー用
// ========================================

const imageInput =
  document.getElementById(
    "image"
  );

const imagePreview =
  document.getElementById(
    "imagePreview"
  );

const imagePreviewContainer =
  document.getElementById(
    "imagePreviewContainer"
  );


// ========================================
// 画像プレビューの初期状態
// ========================================

if (imagePreviewContainer) {

  imagePreviewContainer.style.display =
    "none";

}


// ========================================
// 画像が選択されたとき
// ========================================

if (imageInput) {

  imageInput.addEventListener(
    "change",
    function () {

      const imageFile =
        imageInput.files[0];

      if (!imageFile) {

        if (imagePreviewContainer) {

          imagePreviewContainer.style.display =
            "none";

        }

        if (imagePreview) {

          imagePreview.src =
            "";

        }

        return;

      }

      const reader =
        new FileReader();

      reader.onload =
        function (event) {

          if (imagePreview) {

            imagePreview.src =
              event.target.result;

          }

          if (imagePreviewContainer) {

            imagePreviewContainer.style.display =
              "block";

          }

        };

      reader.readAsDataURL(
        imageFile
      );

    }
  );

}


// ========================================
// カードの種類選択
// ========================================
//
// カードの種類は複数選択可能
// ========================================

let selectedCardTypes = [];


// ========================================
// カードの種類ボタンを取得
// ========================================

const cardTypeButtons =
  document.querySelectorAll(
    "#cardTypeButtons .card-type-button"
  );


// ========================================
// カードの種類ボタンの処理
// ========================================

const selectedCardTypesB = [];
const cardTypeButtonsB = document.querySelectorAll("#cardTypeButtonsB .card-type-button");
const defaultOffTypes = new Set(["呪文", "城", "ドラグハート", "タマシード", "フィールド", "クロスギア", "オーラ", "デュエリスト", "デュエルメイト", "その他"]);

function setOptionalField(side, key, enabled) {
  const input = document.getElementById(key + side);
  input.readOnly = !enabled;
  input.classList.toggle("optional-off", !enabled);
  input.title = enabled ? "" : "クリックまたはEnterキーで入力を有効にします";
}

function updateOptionalFields(side, types, preserveValues = false) {
  const off = types.length > 0 && types.every(type => defaultOffTypes.has(type));
  for (const key of ["race", "power"]) {
    const input = document.getElementById(key + side);
    setOptionalField(side, key, !off || (preserveValues && input.value !== ""));
  }
}

for (const [side, buttons, selected] of [["A", cardTypeButtons, selectedCardTypes], ["B", cardTypeButtonsB, selectedCardTypesB]]) {
  buttons.forEach(button => button.addEventListener("click", () => {
    const index = selected.indexOf(button.dataset.value);
    if (index < 0) selected.push(button.dataset.value);
    else selected.splice(index, 1);
    button.classList.toggle("selected", index < 0);
    updateOptionalFields(side, selected);
  }));
  for (const key of ["race", "power"]) {
    const input = document.getElementById(key + side);
    const enable = () => { if (input.readOnly) setOptionalField(side, key, true); };
    input.addEventListener("click", enable);
    input.addEventListener("keydown", event => {
      if (input.readOnly && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault(); enable();
      }
    });
  }
}

// ========================================
// カード形態選択
// ========================================

let selectedCardForm =
  "通常";


// ========================================
// カード形態ボタン
// ========================================

const cardFormButtons =
  document.querySelectorAll(
    ".card-form-button"
  );


// ========================================
// A面・B面
// ========================================

const sideA =
  document.getElementById(
    "sideA"
  );

const sideB =
  document.getElementById(
    "sideB"
  );

// ツインインパクトはA面の画像1枚を使い、裏表だけB面画像を入力する。
function updateSideBImageInput() {
  const needsSeparateImage = selectedCardForm === "裏表";
  document.getElementById("nameB").placeholder = selectedCardForm === "ツインインパクト"
    ? "例：下面のカード名"
    : "例：裏面のカード名";
  document.getElementById("sideBImageArea").style.display = needsSeparateImage ? "block" : "none";
  document.getElementById("imageB").disabled = !needsSeparateImage;
}

updateSideBImageInput();


// ========================================
// カード形態ボタンの処理
// ========================================

cardFormButtons.forEach(
  function (button) {

    button.addEventListener(
      "click",
      function () {

        cardFormButtons.forEach(
          function (otherButton) {

            otherButton.classList.remove(
              "selected"
            );

          }
        );

        button.classList.add(
          "selected"
        );

        selectedCardForm =
          button.dataset.value;

        updateSideBImageInput();

        if (
          selectedCardForm ===
          "通常"
        ) {

          if (sideA) {

            sideA.style.display =
              "block";

          }

          if (sideB) {

            sideB.style.display =
              "none";

          }

        }

        else {

          if (sideA) {

            sideA.style.display =
              "block";

          }

          if (sideB) {

            sideB.style.display =
              "block";

          }

        }

      }
    );

  }
);


// ========================================
// 文明選択
// ========================================

// A面
let selectedCivilizationsA = [];

// B面
let selectedCivilizationsB = [];


// ========================================
// 文明ボタン設定関数
// ========================================

function setupCivilizationButtons(
  buttons,
  selectedArray
) {

  buttons.forEach(
    function (button) {

      button.addEventListener(
        "click",
        function () {

          const value =
            button.dataset.value;

          const index =
            selectedArray.indexOf(
              value
            );

          if (index !== -1) {

            selectedArray.splice(
              index,
              1
            );

            button.classList.remove(
              "selected"
            );

          }

          else {

            selectedArray.push(
              value
            );

            button.classList.add(
              "selected"
            );

          }

        }
      );

    }
  );

}


// ========================================
// A面文明ボタン
// ========================================

const civilizationButtonsA =
  document.querySelectorAll(
    ".civilization-button-a"
  );


// ========================================
// B面文明ボタン
// ========================================

const civilizationButtonsB =
  document.querySelectorAll(
    ".civilization-button-b"
  );


// ========================================
// A面文明ボタンを設定
// ========================================

setupCivilizationButtons(
  civilizationButtonsA,
  selectedCivilizationsA
);


// ========================================
// B面文明ボタンを設定
// ========================================

setupCivilizationButtons(
  civilizationButtonsB,
  selectedCivilizationsB
);


// ========================================
// B面画像プレビュー
// ========================================

const imageB =
  document.getElementById(
    "imageB"
  );

const imageBPreview =
  document.getElementById(
    "imageBPreview"
  );

const imageBPreviewContainer =
  document.getElementById(
    "imageBPreviewContainer"
  );


// ========================================
// B面画像プレビュー初期状態
// ========================================

if (imageBPreviewContainer) {

  imageBPreviewContainer.style.display =
    "none";

}


// ========================================
// B面画像選択
// ========================================

if (imageB) {

  imageB.addEventListener(
    "change",
    function () {

      const imageFile =
        imageB.files[0];

      if (!imageFile) {

        if (imageBPreviewContainer) {

          imageBPreviewContainer.style.display =
            "none";

        }

        if (imageBPreview) {

          imageBPreview.src =
            "";

        }

        return;

      }

      const reader =
        new FileReader();

      reader.onload =
        function (event) {

          if (imageBPreview) {

            imageBPreview.src =
              event.target.result;

          }

          if (imageBPreviewContainer) {

            imageBPreviewContainer.style.display =
              "block";

          }

        };

      reader.readAsDataURL(
        imageFile
      );

    }
  );

}


// ========================================
// カード登録処理
// ========================================


// 新規登録と編集は同じ入力・保存処理を使う。
let saving = false;
async function submitCard(overwriteOnly) {
  if (saving) return;
  if (overwriteOnly && !editingCard) {
    alert("先に上書きするカードを読み込んでください。");
    return;
  }
  saving = true;
  registerButton.disabled = true;
  overwriteButton.disabled = true;
  loadOverwriteButton.disabled = true;
  try {
    const cardId = document.getElementById("cardId").value.trim();
    if (!cardId) { alert("カード番号を入力してください。"); return; }
    if (overwriteOnly && cardId !== editingCard.cardId) {
      alert("上書き時はカード番号を変更できません。別の番号で保存する場合は「カードを登録」を使ってください。");
      return;
    }
    if (!selectedCardTypes.length) { alert("カードの種類を1つ以上選択してください。"); return; }
    const previous = editingCard && editingCard.cardId === cardId ? editingCard : null;
    const form = selectedCardForm;
    const types = selectedCardTypes.slice();
    function readSide(side, civilizations) {
      const data = {};
      for (const key of ["name", "furigana", "cost", "power", "race", "rarity", "effect"]) {
        const input = document.getElementById(registrationFieldId(key + (key === "rarity" ? "A" : side)));
        data[key] = input.readOnly ? "" : input.value.trim();
      }
      data.civilization = civilizations.slice();
      data.cardTypes = (side === "A" ? selectedCardTypes : selectedCardTypesB).slice();
      if (!data.cardTypes.length) throw new Error((side === "A" ? "" : "B面の") + "カードの種類を選択してください。");
      const labels = { name: "カード名", cost: "コスト", race: "種族", rarity: "レアリティ", effect: "効果" };
      for (const key of Object.keys(labels)) {
        if (key === "race" && document.getElementById("race" + side).readOnly) continue;
        if (!data[key]) throw new Error((side === "A" ? "" : "B面の") + labels[key] + "を入力してください。");
      }
      if (!data.civilization.length) throw new Error(side + "面の文明を1つ以上選択してください。");
      return data;
    }
    const a = readSide("A", selectedCivilizationsA);
    const b = form !== "通常" ? readSide("B", selectedCivilizationsB) : null;
    const fileA = imageInput.files[0];
    const fileB = form === "裏表" ? imageB.files[0] : null;
    a.image = fileA ? await CardCatalog.readCardImage(fileA) : previous && previous.sideA.image;
    if (!a.image) { alert("カード画像を選択してください。"); return; }
    if (b) {
      b.image = form === "裏表"
        ? (fileB ? await CardCatalog.readCardImage(fileB) : (previous && previous.sideB && previous.sideB.image) || null)
        : null;
      if (form === "裏表" && !b.image) { alert("B面の画像を選択してください。"); return; }
    }
    // 保存処理内で存在確認と書き込みを行い、連打や別タブの登録でも無断上書きしない。
    const result = await saveCard({ ...window.DMRelationsEditor?.read(cardId), cardId, cardForm: form, cardTypes: [...new Set([...types, ...(b ? b.cardTypes : [])])], sideA: a, sideB: b }, overwriteOnly);
    if (!result) return;
    alert(result === "updated" ? "カード情報を上書きしました！" : "カードを登録しました！");
    resetRegistrationForm();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error(error);
    alert(error.message || "カードの保存に失敗しました。");
  } finally {
    saving = false;
    registerButton.disabled = false;
    overwriteButton.disabled = !editingCard;
    loadOverwriteButton.disabled = false;
  }
}

function resetRegistrationForm() {
  editingCard = null;
  window.DMRelationsEditor?.load(null);
  for (const id of ["cardId", "overwriteCardId", "name", "furigana", "cost", "image", "imageB"]) setValue(id, "");
  for (const side of ["A", "B"]) {
    for (const key of ["name", "furigana", "cost", "power", "race", "rarity", "effect"]) setValue(key + side, "");
  }
  // 文明ボタンのイベントが参照している配列を置き換えない。
  setSelectedButtons(cardTypeButtons, [], selectedCardTypes);
  setSelectedButtons(cardTypeButtonsB, [], selectedCardTypesB);
  updateOptionalFields("A", []);
  updateOptionalFields("B", []);
  setSelectedButtons(civilizationButtonsA, [], selectedCivilizationsA);
  setSelectedButtons(civilizationButtonsB, [], selectedCivilizationsB);
  Array.from(cardFormButtons).find(button => button.dataset.value === "通常").click();
  showStoredImage(imagePreview, imagePreviewContainer, "");
  
  showStoredImage(imageBPreview, imageBPreviewContainer, "");
  overwriteButton.disabled = true;
}

CardRegistration.bindBackup({
  openDatabase, storeName: STORE_NAME, closeDatabase: true,
  fileName: "DM-cards_data.json", otherFileName: "cards_data.json",
  isCard: card => !!(card.sideA || "civilization" in card || "cardTypes" in card) && !("nation" in card || "grade" in card)
});

function setSelectedButtons(buttons, values, selectedArray) {
  selectedArray.splice(0, selectedArray.length, ...values);
  buttons.forEach(function (button) {
    button.classList.toggle("selected", values.includes(button.dataset.value));
  });
}

// 上側の入力欄を通常カード・A面で共用し、保存形式は従来のsideAを維持する。
function registrationFieldId(id) {
  return { nameA: "name", furiganaA: "furigana", costA: "cost" }[id] || id;
}
function setValue(id, value) {
  const element = document.getElementById(registrationFieldId(id));
  if (element) element.value = value ?? "";
}

function showStoredImage(preview, container, image) {
  if (!preview || !container) return;
  preview.src = image || "";
  container.style.display = image ? "block" : "none";
}

function loadCardToForm(card, forCopy = false) {
  if (!forCopy) window.DMRelationsEditor?.load(card);
  else if (editingCard) window.DMRelationsEditor?.load(null);
  // 従来の平面形式も編集できるようにし、元の追加項目も保持する。
  editingCard = { ...card, sideA: card.sideA || { ...card } };
  for (const input of [imageInput, imageB]) if (input) input.value = "";
  setValue("name", editingCard.sideA.name);
  setValue("furigana", editingCard.sideA.furigana);
  setValue("cost", editingCard.sideA.cost);
  showStoredImage(imagePreview, imagePreviewContainer, "");
  setValue("cardId", card.cardId);
  const oldTypes = asArray(card.cardTypes || card.cardType);
  const isTwoSided = card.cardForm === "ツインインパクト" || card.cardForm === "裏表";
  const aTypes = card.sideA?.cardTypes || card.sideA?.cardType || (isTwoSided && oldTypes.length > 1 ? oldTypes.slice(0, 1) : oldTypes);
  const bTypes = card.sideB?.cardTypes || card.sideB?.cardType || (isTwoSided ? oldTypes.slice(1) : []);
  setSelectedButtons(cardTypeButtons, asArray(aTypes), selectedCardTypes);
  setSelectedButtons(cardTypeButtonsB, asArray(bTypes), selectedCardTypesB);

  const formButton = Array.from(cardFormButtons).find(function (button) {
    return button.dataset.value === (card.cardForm || "通常");
  });
  if (formButton) formButton.click();

  const sideAData = editingCard.sideA;
  setValue("nameA", sideAData.name);
  setValue("furiganaA", sideAData.furigana);
  setValue("costA", sideAData.cost);
  setValue("powerA", sideAData.power);
  setValue("raceA", sideAData.race);
  setValue("rarityA", sideAData.rarity);
  setValue("effectA", sideAData.effect);
  setSelectedButtons(civilizationButtonsA, asArray(sideAData.civilization), selectedCivilizationsA);
  showStoredImage(imagePreview, imagePreviewContainer, sideAData.image);

  const sideBData = card.sideB || {};
  setValue("nameB", sideBData.name);
  setValue("furiganaB", sideBData.furigana);
  setValue("costB", sideBData.cost);
  setValue("powerB", sideBData.power);
  setValue("raceB", sideBData.race);
  
  setValue("effectB", sideBData.effect);
  setSelectedButtons(civilizationButtonsB, asArray(sideBData.civilization), selectedCivilizationsB);
  showStoredImage(imageBPreview, imageBPreviewContainer, sideBData.image);

  updateOptionalFields("A", selectedCardTypes, true);
  updateOptionalFields("B", selectedCardTypesB, true);
  document.getElementById("overwriteButton").disabled = false;
}

const loadOverwriteButton = document.getElementById("loadOverwriteButton");
const overwriteButton = document.getElementById("overwriteButton");


function asArray(value) { return Array.isArray(value) ? value : value ? [value] : []; }
overwriteButton.disabled = true;
registerButton.addEventListener("click", () => submitCard(false));
overwriteButton.addEventListener("click", () => submitCard(true));
loadOverwriteButton.addEventListener("click", async function () {
  if (saving) return;
  const cardId = document.getElementById("overwriteCardId").value.trim();
  if (!cardId) { alert("読み込むカード番号を入力してください。"); return; }
  try {
    const card = (await getAllCards()).find(item => item.cardId === cardId);
    if (!card) {
      editingCard = null;
  window.DMRelationsEditor?.load(null);
      overwriteButton.disabled = true;
      alert("指定されたカードは登録されていません。");
      return;
    }
    loadCardToForm(card);
    window.scrollTo({ top: 0, behavior: "smooth" });
    alert("カードを読み込みました。内容を編集して上書き保存してください。");
  } catch (error) {
    console.error(error);
    alert("カード情報の読み込みに失敗しました。");
  }
});


window.registrationCopyOptions = {
 editingId: () => editingCard?.cardId,
 source: 'DM-cards_data.json', rarity: 'rarityA', local: getAllCards,
 draft() {
   const value = id => document.getElementById(id).value.trim();
   const name = value('name'), cardId = value('cardId');
   if (!name && !cardId) return null;
   return {name, cardId, cost: value('cost'), civilization: [...selectedCivilizationsA],
     sideB: {civilization: [...selectedCivilizationsB]}, editingId: editingCard?.cardId,
     image: imagePreview.getAttribute('src'), imageFile: imageInput.files[0]};
 },
 apply(card) { loadCardToForm(card, true); editingCard = null; overwriteButton.disabled = true; document.getElementById('overwriteCardId').value = ''; }
};
