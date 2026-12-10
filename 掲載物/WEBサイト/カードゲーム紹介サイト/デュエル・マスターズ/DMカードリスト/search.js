// ========================================
// ========================================
// デュエル・マスターズ
// カード検索画面 (IndexedDB・ポップアップ対応版)
// ========================================
// ========================================


// ========================================
// データベース設定
// ========================================

const DB_NAME = "dmCardsDB";
const STORE_NAME = "cards";
const DB_VERSION = 1;

// IndexedDBを開く関数
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {

      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {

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

function getAllCards() {

  return new Promise(async (resolve, reject) => {

    try {

      const db =
        await openDatabase();

      const transaction =
        db.transaction(
          STORE_NAME,
          "readonly"
        );

      const store =
        transaction.objectStore(
          STORE_NAME
        );

      const request =
        store.getAll();

      request.onsuccess = () => {
        db.close();
        resolve(request.result.map(card => normalizeCard(CardCatalog.resolveImages(card))));
      };

      request.onerror = () => {
        db.close();

        reject(
          request.error
        );

      };

    } catch (error) {

      reject(error);

    }

  });

}


// 登録画面が保存する両面カード形式と、従来の平面形式を同じ検索・表示処理で扱う。
function normalizeCard(card) {
  if (!card.sideA) return card;
  return Object.assign({}, card, card.sideA, {
    sideA: card.sideA,
    sideB: card.sideB || null,
    cardTypes: card.cardTypes || []
  });
}

// ========================================
// カードを削除する関数
// ========================================

function deleteCardFromDB(cardId) {

  return new Promise(async (resolve, reject) => {

    try {

      const db =
        await openDatabase();

      const transaction =
        db.transaction(
          STORE_NAME,
          "readwrite"
        );

      const store =
        transaction.objectStore(
          STORE_NAME
        );

      const request =
        store.delete(
          cardId
        );

      request.onsuccess = () => {

        resolve();

      };

      request.onerror = () => {

        reject(
          request.error
        );

      };

    } catch (error) {

      reject(error);

    }

  });

}


// ========================================
// 削除ボタンの表示設定
// ========================================
//
// true  = 表示
// false = 非表示
//
// 提出するときは false にする
// ========================================

const SHOW_DELETE_BUTTON = false;


// ========================================
// ========================================
// 収録パック情報
// ========================================
// ========================================

const CARD_PACKS = {

  // ========================================
  // DM26シリーズ
  // ========================================

  "DM26-BD1":
    "【DM26-BD1】 ドリーム英雄譚デッキ ボルメテウスの書",

  "DM26-EX5":
    "【DM26-EX5】 デュエマプレイス・コラボパック 「電脳対戦 -WAR OF PLAY'S-」",

  "DM26-EX4":
    "【DM26-EX4】 切札不滅!! デュエキング FOREVER 2026",

  "DM26-RP3":
    "【DM26-RP3】 逆札篇 第3弾 勝敵！逆転おこせ鬼の∞ディスペクター!!",

  "DM26-EX3":
    "【DM26-EX3】 キャラプレミアムパック ドラゴン娘になりたくないっ！ 文化祭だョ！全員集合!!ドラ娘100％パック",

  "DM26-EX2":
    "【DM26-EX2】 悪感謝祭 カリスマBEST",

  "DM26-RP2":
    "【DM26-RP2】 逆札篇 第2弾 燃えろ禁断！逆転のドギラゴン革命!!",

  "DM26-EX1":
    "【DM26-EX1】 ますますつよいパック 25の援軍",

  "DM26-RP1":
    "【DM26-RP1】 逆転神VS切札竜",

  "DM26-SD1":
    "【DM26-SD1】 ドキドキつよいデッキ 25の王道",


  // ========================================
  // DM25シリーズ
  // ========================================

  "DM25-EX4":
    "【DM25-EX4】 エピソード4 パンドラ・ウォーズ",

  "DM25-EX3":
    "【DM25-EX3】 邪神爆発デュエナマイトパック「王道W」",

  "DM25-RP4":
    "【DM25-RP4】 王道W 第4弾 終淵 ～LOVE＆ABYSS～",

  "DM25-BD3":
    "【DM25-BD3】 ドリーム英雄譚デッキ グレンモルトの書",

  "DM25-EX2":
    "【DM25-EX2】 王道vs邪道 デュエキングWDreaM 2025",

  "DM25-RP3":
    "【DM25-RP3】 王道W 第3弾 邪神vs時皇 ～ビヨンド・ザ・タイム～",

  "DM25-SP2":
    "【DM25-SP2】 ドラゴン娘になりたくないっ！ はじけろスポーツ！青春☆ワールドカップ!!",

  "DM25-BD2":
    "【DM25-BD2】 ドリーム英雄譚デッキ アルカディアスの書",

  "DM25-BD1":
    "【DM25-BD1】 ドリーム英雄譚デッキ ボルシャックの書",

  "DM25-EX1":
    "【DM25-EX1】 愛感謝祭 ヒロインBEST",

  "DM25-RP2":
    "【DM25-RP2】 王道W 第2弾 邪神vs邪神Ⅱ ～ジャシン・イン・ザ・シェル～",

  "DM25-RP1":
    "【DM25-RP1】 王道W 第1弾 邪神vs邪神 ～ソウル・オブ・ジ・アビス～",

  "DM25-SD2":
    "【DM25-SD2】 いきなりつよいデッキ 力の王道",

  "DM25-SD1":
    "【DM25-SD1】 いきなりつよいデッキ 技の王道",

  "DM25-SP1":
    "【DM25-SP1】 キャラプレミアムデッキ 「ドラゴン娘になりたくないっ!」Jack-Pot-Live!! in 桜龍高校",


  // ========================================
  // DM24シリーズ
  // ========================================

  "DM24-EX4":
    "【DM24-EX4】 にじさんじコラボ・マスターズ「異次元の超獣使い」",

  "DM24-BD6":
    "【DM24-BD6】 エキサイティング・デュエパ・デッキ ツラトゥストラは水晶と語らう",

  "DM24-BD5":
    "【DM24-BD5】 エキサイティング・デュエパ・デッキ アセビと異世界フェアリーたち",

  "DM24-EX3":
    "【DM24-EX3】 刺激爆発デュエナマイトパック",

  "DM24-RP4":
    "【DM24-RP4】 王道篇第4弾 「悪魔神、復活」",

  "DM24-BD4":
    "【DM24-BD4】 ナイトメア黙示録デッキ バロムの章",

  "DM24-BD3":
    "【DM24-BD3】 ドリーム英雄譚デッキ モモキングの書",

  "DM24-EX2":
    "【DM24-EX2】 天下夢双!!デュエキングDreaM 2024",

  "DM24-SP2":
    "【DM24-SP2】 「デュエル・マスターズLOST」誓いの水晶",

  "DM24-RP3":
    "【DM24-RP3】 王道篇第3弾 「ゴールド・オブ・ハイパーエンジェル」",

  "DM24-BD2":
    "【DM24-BD2】 ドリーム英雄譚デッキ ジョニーの書",

  "DM24-BD1":
    "【DM24-BD1】 ドリーム英雄譚デッキ ドギラゴンの書",

  "DM24-EX1":
    "【DM24-EX1】 超感謝祭 ファンタジーBEST",

  "DM24-RP2":
    "【DM24-RP2】 王道篇第2弾 「カイザー・オブ・ハイパードラゴン」",

  "DM24-RP1":
    "【DM24-RP1】 王道篇第1弾 「デーモン・オブ・ハイパームーン」",

  "DM24-SP1":
    "【DM24-SP1】 「ドラゴン娘になりたくないっ！」 イェーイめっちゃドラゴン!!",

  "DM24-SD2":
    "【DM24-SD2】 いきなりつよいデッキ 守りの王道",

  "DM24-SD1":
    "【DM24-SD1】 いきなりつよいデッキ 攻めの王道",


  // ========================================
  // DM23シリーズ
  // ========================================

  "DM23-EX3":
    "【DM23-EX3】 アビス・レボリューション外伝 「邪神と水晶の華」",

  "DM23-BD7":
    "【DM23-BD7】 エキサイティング・デュエパ・デッキ 「ネゴシエートの偽衒学者」",

  "DM23-BD6":
    "【DM23-BD6】 エキサイティング・デュエパ・デッキ 「双極のアカシックZ計画」",

  "DM23-BD5":
    "【DM23-BD5】 エキサイティング・デュエパ・デッキ 「不敬なり！真邪眼騎士団」",

  "DM23-BD4":
    "【DM23-BD4】 エキサイティング・デュエパ・デッキ 「ドラドラドラゴン龍幻郷」",

  "DM23-RP4X":
    "【DM23-RP4X】 アビス・レボリューション 第4弾「竜皇神爆輝」超刺激パック",

  "DM23-RP4":
    "【DM23-RP4】 アビス・レボリューション 第4弾「竜皇神爆輝」",

  "DM23-BD3":
    "【DM23-BD3】 開発部セレクションデッキ 「水闇自然ハンデス」",

  "DM23-BD2":
    "【DM23-BD2】 開発部セレクションデッキ 「火闇邪王門」",

  "DM23-EX2":
    "【DM23-EX2】 頂上決戦!!デュエキングMAX 2023",

  "DM23-RP3":
    "【DM23-RP3】 アビス・レボリューション 第3弾 「魔覇革命」",

  "DM23-SD3":
    "【DM23-SD3】 スタートWINデッキ 革命・アメイジン・マジック",

  "DM23-BD1":
    "【DM23-BD1】 レジェンドスーパーデッキ 禁王創来",

  "DM23-EX1":
    "【DM23-EX1】 大感謝祭 ビクトリーBEST",

  "DM23-RP2":
    "【DM23-RP2】 アビス・レボリューション 第2弾 「忍邪乱武」",

  "DM23-RP2X":
    "【DM23-RP2X】 アビス・レボリューション 第2弾 「忍邪乱武」 超刺激パック",

  "DM23-SD2":
    "【DM23-SD2】 スタートWINデッキ 聖沌・クノイチ・チェンジ",

  "DM23-SP1":
    "【DM23-SP1】 スタートWIN・スーパーデッキ 深淵の邪襲",

  "DM23-RP1":
    "【DM23-RP1】 アビス・レボリューション 第1弾 「双竜戦記」",

  "DM23-SD1":
    "【DM23-SD1】 スタートWINデッキ 竜軍・オブ・ボルシャック",


  // ========================================
  // DM22シリーズ
  // ========================================

  "DM22-BD3":
    "【DM22-BD3】 開発部セレクションデッキ 「7軸ガチロボ」",

  "DM22-BD2":
    "【DM22-BD2】 開発部セレクションデッキ 「光水火鬼羅.Star」",

  "DM22-EX2":
    "【DM22-EX2】 ヒーローズ・ダークサイド・パック ～闇のキリフダたち～",

  "DM22-RP2":
    "【DM22-RP2】 ゴッド・オブ・アビス 第2弾「轟炎の竜皇」",

  "DM22-RP2X":
    "【DM22-RP2X】 ゴッド・オブ・アビス 第2弾「轟炎の竜皇」超刺激パック",

  "DM22-BD1":
    "【DM22-BD1】 レジェンドスーパーデッキ 龍覇爆炎"

};


// ========================================
// ========================================
// カードセットの並び順設定
// ========================================
// ========================================

const CARD_SET_ORDER = [
  "DM26-BD1",
  "DM26-EX5",
  "DM26-EX4",
  "DM26-RP3",
  "DM26-EX3",
  "DM26-EX2",
  "DM26-RP2",
  "DM26-EX1",
  "DM26-RP1",
  "DM26-SD1",

  "DM25-EX4",
  "DM25-EX3",
  "DM25-RP4",
  "DM25-BD3",
  "DM25-EX2",
  "DM25-RP3",
  "DM25-SP2",
  "DM25-BD2",
  "DM25-BD1",
  "DM25-EX1",
  "DM25-RP2",
  "DM25-RP1",
  "DM25-SD2",
  "DM25-SD1",
  "DM25-SP1",

  "DM24-EX4",
  "DM24-BD6",
  "DM24-BD5",
  "DM24-EX3",
  "DM24-RP4",
  "DM24-BD4",
  "DM24-BD3",
  "DM24-EX2",
  "DM24-SP2",
  "DM24-RP3",
  "DM24-BD2",
  "DM24-BD1",
  "DM24-EX1",
  "DM24-RP2",
  "DM24-RP1",
  "DM24-SP1",
  "DM24-SD2",
  "DM24-SD1",

  "DM23-EX3",
  "DM23-BD7",
  "DM23-BD6",
  "DM23-BD5",
  "DM23-BD4",
  "DM23-RP4X",
  "DM23-RP4",
  "DM23-BD3",
  "DM23-BD2",
  "DM23-EX2",
  "DM23-RP3",
  "DM23-SD3",
  "DM23-BD1",
  "DM23-EX1",
  "DM23-RP2",
  "DM23-RP2X",
  "DM23-SD2",
  "DM23-SP1",
  "DM23-RP1",
  "DM23-SD1",

  "DM22-BD3",
  "DM22-BD2",
  "DM22-EX2",
  "DM22-RP2",
  "DM22-RP2X",
  "DM22-BD1"

];


// ========================================
// カードセットコードを正規化する関数
// ========================================
//
// 例:
//
// DM26EX3
// ↓
// DM26-EX3
//
// DM26-EX3
// ↓
// DM26-EX3
//
// ハイフンの有無が違っていても
// 同じセットとして扱えるようにする。
// ========================================

function normalizeCardSetCode(setCode) {

  if (!setCode) {

    return "";

  }


  const value =
    String(setCode)
      .trim()
      .toUpperCase();


  // ----------------------------------------
  // CARD_PACKS / CARD_SET_ORDERに
  // 実際に存在するセットを探す
  // ----------------------------------------

  const allSetCodes =
    [
      ...Object.keys(CARD_PACKS),
      ...CARD_SET_ORDER
    ];


  for (
    const code of allSetCodes
  ) {

    const normalizedCode =
      code
        .replace(
          /-/g,
          ""
        )
        .toUpperCase();


    const normalizedValue =
      value
        .replace(
          /-/g,
          ""
        )
        .toUpperCase();


    if (
      normalizedCode ===
      normalizedValue
    ) {

      return code;

    }

  }


  return value;

}


// ========================================
// カードセットを取得する関数
// ========================================
//
// 対応形式:
//
// DM26EX3 24/100
// DM26-EX3 24/100
// DM26EX3/024
// DM26-EX3/024
//
// すべて
//
// DM26-EX3
//
// として扱う。
// ========================================

function getCardSet(cardId) {

  if (!cardId) {

    return "";

  }


  const value =
    String(cardId)
      .trim();


  // ========================================
  // 最初の空白までをセットコードとして取得
  // ========================================
  //
  // DM26EX3 24/100
  // ↓
  // DM26EX3
  //
  // ========================================

  const spaceMatch =
    value.match(
      /^([^\s\/]+)/
    );


  if (!spaceMatch) {

    return "";

  }


  const setCode =
    spaceMatch[1]
      .trim();


  return normalizeCardSetCode(
    setCode
  );

}


// ========================================
// カード番号の後ろの数字を取得する関数
// ========================================
//
// 対応形式:
//
// DM26EX3 24/100
// ↓
// 24
//
// DM26-EX3 24/100
// ↓
// 24
//
// DM26EX3/024
// ↓
// 24
//
// DM26-EX3/024
// ↓
// 24
//
// ========================================

function getCardNumber(cardId) {

  if (!cardId) {

    return Number.MAX_SAFE_INTEGER;

  }


  const value =
    String(cardId)
      .trim();


  // ========================================
  // 「セットコードの後ろ」にある部分を取得
  // ========================================

  const match =
    value.match(
      /^[^\s\/]+(?:\s+)?(\d+)(?:\/\d+)?/
    );


  if (!match) {

    return Number.MAX_SAFE_INTEGER;

  }


  const number =
    parseInt(
      match[1],
      10
    );


  if (
    Number.isNaN(number)
  ) {

    return Number.MAX_SAFE_INTEGER;

  }


  return number;

}


// ========================================
// カードの並び順を比較する関数
// ========================================

function compareCards(
  cardA,
  cardB
) {

  const idA =
    cardA.cardId || "";

  const idB =
    cardB.cardId || "";


  const setA =
    getCardSet(
      idA
    );

  const setB =
    getCardSet(
      idB
    );


  const orderA =
    CARD_SET_ORDER.indexOf(
      setA
    );

  const orderB =
    CARD_SET_ORDER.indexOf(
      setB
    );


  // ========================================
  // 両方とも登録されているセット
  // ========================================

  if (
    orderA !== -1 &&
    orderB !== -1
  ) {

    if (
      orderA !== orderB
    ) {

      return (
        orderA - orderB
      );

    }

  }


  // ========================================
  // Aだけ登録されている
  // ========================================

  if (
    orderA !== -1 &&
    orderB === -1
  ) {

    return -1;

  }


  // ========================================
  // Bだけ登録されている
  // ========================================

  if (
    orderA === -1 &&
    orderB !== -1
  ) {

    return 1;

  }


  // ========================================
  // 両方とも登録されていない
  // ========================================

  if (
    orderA === -1 &&
    orderB === -1
  ) {

    const setCompare =
      setA.localeCompare(
        setB,
        "ja"
      );


    if (
      setCompare !== 0
    ) {

      return setCompare;

    }

  }


  // ========================================
  // 同じセットならカード番号順
  // ========================================

  const numberA =
    getCardNumber(
      idA
    );

  const numberB =
    getCardNumber(
      idB
    );


  if (
    numberA !== numberB
  ) {

    return (
      numberA - numberB
    );

  }


  // ========================================
  // 最後はカード番号そのものを比較
  // ========================================

  return idA.localeCompare(
    idB,
    "ja"
  );

}


// ========================================
// 収録パック名を取得する関数
// ========================================
//
// 例:
//
// DM26EX3 24/100
//
// ↓
//
// DM26-EX3
//
// ↓
//
// CARD_PACKS
//
// ↓
//
// 【DM26-EX3】 キャラプレミアムパック...
//
// ========================================

function getPackName(card) {

  if (!card) {

    return "";

  }


  const cardSet =
    getCardSet(
      card.cardId
    );


  const packName =
    CARD_PACKS[
    cardSet
    ] || "";


  return packName;

}


// ========================================
// カードデータ
// ========================================

let cards = [];


const cardList =
  document.getElementById(
    "cardList"
  );


let selectedCosts = [];

let selectedPowers = [];

let selectedCivilizations = [];

let selectedRarities = [];


// ========================================
// フィルターボタン設定
// ========================================

function setupFilterButtons(
  containerId,
  selectedArray
) {

  const container =
    document.getElementById(
      containerId
    );


  if (!container) {

    return;

  }


  const buttons =
    container.querySelectorAll(
      ".filter-button"
    );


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


          if (
            index !== -1
          ) {

            selectedArray.splice(
              index,
              1
            );


            button.classList.remove(
              "selected"
            );

          } else {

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


setupFilterButtons(
  "costButtons",
  selectedCosts
);


setupFilterButtons(
  "powerButtons",
  selectedPowers
);


setupFilterButtons(
  "civilizationButtons",
  selectedCivilizations
);


setupFilterButtons(
  "rarityButtons",
  selectedRarities
);


// ========================================
// 検索関連
// ========================================

const keyword =
  document.getElementById(
    "keyword"
  );


const searchButton =
  document.getElementById(
    "searchButton"
  );


const resetButton =
  document.getElementById(
    "resetButton"
  );

const costInput = document.getElementById("cost");
const powerInput = document.getElementById("power");


// ========================================
// ポップアップ関連
// ========================================

const cardModal =
  document.getElementById(
    "cardModal"
  );


const closeModal =
  document.getElementById(
    "closeModal"
  );


const modalImage =
  document.getElementById(
    "modalImage"
  );


const modalName =
  document.getElementById(
    "modalName"
  );


const modalCardId =
  document.getElementById(
    "modalCardId"
  );


const modalPack =
  document.getElementById(
    "modalPack"
  );


const modalCost =
  document.getElementById(
    "modalCost"
  );


const modalPower =
  document.getElementById(
    "modalPower"
  );


const modalCivilization =
  document.getElementById(
    "modalCivilization"
  );


const modalRace =
  document.getElementById(
    "modalRace"
  );


const modalRarity =
  document.getElementById(
    "modalRarity"
  );


const modalEffect =
  document.getElementById(
    "modalEffect"
  );

const modalSideBSection = document.getElementById("modalSideBSection");
const modalSideB = document.getElementById("modalSideB");


// ========================================
// モーダルを閉じる
// ========================================

if (closeModal) {

  closeModal.addEventListener(
    "click",
    function () {

      cardModal.style.display =
        "none";

    }
  );

}


window.addEventListener(
  "click",
  function (event) {

    if (
      event.target ===
      cardModal
    ) {

      cardModal.style.display =
        "none";

    }

  }
);


// ========================================
// カードを表示する関数
// ========================================

// ヴァンガード版と同じく、名前の下に括弧付きのフリガナを小さく表示する。
function formatCardField(card, key) {
  const value = side => {
    const field = side?.[key];
    if (key === "civilization" && Array.isArray(field)) {
      const order = ["火", "水", "自然", "光", "闇", "ゼロ"];
      const rank = civilization => {
        const index = order.indexOf(civilization);
        return index < 0 ? order.length : index;
      };
      return [...field].sort((a, b) => rank(a) - rank(b)).join("/");
    }
    return Array.isArray(field) ? field.join("・") : String(field ?? "");
  };
  const a = value(card.sideA || card);
  const hasSecondSide = card.cardForm === "ツインインパクト" || card.cardForm === "裏表";
  if (!hasSecondSide || !card.sideB) return a;
  if (key === "civilization" && card.cardForm === "ツインインパクト") {
    return value({
      civilization: [...new Set([
        ...((card.sideA || card).civilization || []),
        ...(card.sideB.civilization || [])
      ])]
    });
  }
  const b = value(card.sideB);
  if (key === "power" || key === "race") return [a, b].filter(Boolean).join("/");
  if (!a && !b) return "";
  const separator = key === "effect" ? "\n=====\n"
    : key === "name" || key === "furigana" ? "/\n" : "/";
  return (a || "—") + separator + (b || "—");
}

function renderCardEffect(element, card) {
  element.replaceChildren();
  element.append(document.createTextNode((card.sideA || card).effect || ""));
  if ((card.cardForm === "ツインインパクト" || card.cardForm === "裏表") && card.sideB) {
    const divider = document.createElement("span");
    divider.className = "effect-divider";
    divider.setAttribute("aria-hidden", "true");
    divider.textContent = "=".repeat(256);
    element.append(divider, document.createTextNode(card.sideB.effect || ""));
  }
}

function formatCardTypes(card) {
  const types = value => (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const shared = types(card.cardTypes?.length ? card.cardTypes : card.cardType);
  const hasSecondSide = card.cardForm === "ツインインパクト" || card.cardForm === "裏表";
  if (!hasSecondSide) return shared.join("・") || "未登録";
  const a = types(card.sideA?.cardTypes || card.sideA?.cardType);
  const b = types(card.sideB?.cardTypes || card.sideB?.cardType);
  if (a.length || b.length) return (a.join("・") || "未登録") + "/" + (b.join("・") || "未登録");
  // 従来の登録データは面別ではなく選択順の配列で種類を保存している。
  return shared.join("/") || "未登録";
}

function appendFurigana(element, furigana) {
  if (!furigana) return;
  const reading = document.createElement("span");
  reading.className = "card-furigana";
  reading.textContent = `(${furigana})`;
  element.appendChild(reading);
}

function openDMCardDetails(card) {
          modalImage.src =
            card.image || "";


          modalName.textContent =
            formatCardField(card, "name");
          appendFurigana(modalName, formatCardField(card, "furigana"));


          modalCardId.textContent =
            card.cardId || "";
          document.getElementById("modalCardType").textContent = formatCardTypes(card);


          // ========================================
          // 収録パック
          // ========================================

          const packName =
            getPackName(
              card
            );


          if (modalPack) {

            modalPack.textContent =
              packName;

          }


          // ========================================
          // コスト
          // ========================================

          modalCost.textContent =
            card.cost || "";


          // ========================================
          // パワー
          // ========================================

          modalPower.textContent =
            card.power || "";


          // ========================================
          // 文明
          // ========================================

          let civText = "";


          if (
            Array.isArray(
              card.civilization
            )
          ) {

            civText =
              card.civilization.join(
                "・"
              );

          } else {

            civText =
              card.civilization || "";

          }


          modalCivilization.textContent =
            civText;


          // ========================================
          // 種族
          // ========================================

          modalRace.textContent =
            card.race || "";


          // ========================================
          // レアリティ
          // ========================================

          modalRarity.textContent =
            card.rarity || "";


          // ========================================
          // 効果テキスト
          // ========================================

          modalEffect.textContent =
            card.effect || "";

          // カード番号・レアリティは共通、それ以外はA面/B面の順で表示する。
          modalCost.textContent = formatCardField(card, "cost");
          modalPower.textContent = formatCardField(card, "power");
          modalCivilization.textContent = formatCardField(card, "civilization");
          modalRace.textContent = formatCardField(card, "race");
          renderCardEffect(modalEffect, card);
          DMRelations.render(card,cards,modalEffect,openDMCardDetails);
          modalRarity.textContent = (card.sideA || card).rarity || "";
          window.DMDeckEditor?.showModalControls(card);

          if (modalSideBSection && modalSideB) {
            modalSideBSection.hidden = true;
            modalSideB.textContent = "";
          }


          // ========================================
          // モーダル表示
          // ========================================

          cardModal.style.display =
            "flex";

}

function displayCards(
  cardData
) {

  if (window.DMDeckEditor) cardData = window.DMDeckEditor.filter(cardData);
  if (
    cardData.length === 0
  ) {

    cardList.innerHTML =
      "<p>該当するカードがありません。</p>";

    return;

  }


  const sortedCards =
    [...cardData].sort(
      compareCards
    );


  const fragment = document.createDocumentFragment();
  sortedCards.forEach(
    function (card) {

      const div =
        document.createElement(
          "div"
        );


      div.className =
        "card";


      // ========================================
      // カード画像
      // ========================================

      const image =
        document.createElement(
          "img"
        );


      image.loading = "lazy";
      image.decoding = "async";
      image.src =
        card.image || "";


      image.alt =
        card.name ||
        "カード画像";


      div.appendChild(
        image
      );


      // ========================================
      // カードクリック
      // ========================================

      div.addEventListener("click",event=>{if(!event.target.classList.contains("delete-button"))openDMCardDetails(card);});


      // ========================================
      // 削除ボタン
      // ========================================

      if (
        SHOW_DELETE_BUTTON
      ) {

        const deleteButton =
          document.createElement(
            "button"
          );


        deleteButton.textContent =
          "このカードを削除";


        deleteButton.className =
          "delete-button";


        deleteButton.addEventListener(
          "click",
          async function (event) {

            event.stopPropagation();


            const answer =
              confirm(
                `「${card.name}」を削除しますか？`
              );


            if (!answer) {

              return;

            }


            try {

              await deleteCardFromDB(
                card.cardId
              );


              alert(
                "カードを削除しました。"
              );


              location.reload();


            } catch (error) {

              console.error(
                error
              );


              alert(
                "削除中にエラーが発生しました。"
              );

            }

          }
        );


        div.appendChild(
          deleteButton
        );

      }


      window.DMDeckEditor?.decorate(div, card);
      fragment.appendChild(
        div
      );

    }
  );
  cardList.replaceChildren(fragment);

}


// ========================================
// 検索処理
// ========================================

function filterCards() {

  const civilizationMatchMode = document.querySelector('input[name="civilizationMatchMode"]:checked')?.value || "all";

  const keywordText =
    keyword.value
      .toLowerCase()
      .trim();
  const pack = document.getElementById('packFilter')?.value;
  const nameOnly = document.getElementById('nameOnlySearch')?.checked;


  const result =
    cards.filter(
      function (card) {
        if (pack && getCardSet(card.cardId) !== pack) return false;

        // ========================================
        // 文明を配列化
        // ========================================

        let cardCivilizations = [];


        if (
          Array.isArray(
            card.civilization
          )
        ) {

          cardCivilizations =
            card.civilization;

        } else if (
          card.civilization
        ) {

          cardCivilizations = [
            card.civilization
          ];

        }


        // ========================================
        // キーワード検索対象
        // ========================================

        const text = !keywordText || nameOnly ? "" : `

          ${card.cardId}
          ${card.name || ""}
          ${card.furigana || ""}
          ${card.cost}
          ${card.power}
          ${cardCivilizations.join(" ")}
          ${card.race || ""}
          ${card.rarity}
          ${card.effect}
          ${Array.isArray(card.cardTypes) ? card.cardTypes.join(" ") : ""}
          ${card.sideB ? [card.sideB.name, card.sideB.furigana, card.sideB.race, card.sideB.effect].join(" ") : ""}

`.toLowerCase();


        const keywordOK =
          !keywordText || (nameOnly
            ? [card.name,card.furigana,card.sideA?.name,card.sideA?.furigana,card.sideB?.name,card.sideB?.furigana].filter(Boolean).join(' ').toLowerCase()
            : text).includes(
            keywordText
          );


        // ========================================
        // コスト
        // ========================================

        const costOK =

          ((!costInput || !costInput.value.trim()) && selectedCosts.length === 0) ||

          (costInput && costInput.value.trim() === String(card.cost)) ||

          selectedCosts.includes(
            String(
              card.cost
            )
          );


        // ========================================
        // パワー
        // ========================================

        const powerOK =

          ((!powerInput || !powerInput.value.trim()) && selectedPowers.length === 0) ||

          (powerInput && powerInput.value.trim() === String(card.power)) ||

          selectedPowers.includes(
            String(
              card.power
            )
          );


        // ========================================
        // 文明
        // ========================================

        const civilizationSet = new Set(cardCivilizations);
        // 「すべて」は完全一致。選択していない文明を持つカードも除外する。
        const civilizationOK = selectedCivilizations.length === 0 ||
          (civilizationMatchMode === "any"
            ? selectedCivilizations.some(value => civilizationSet.has(value))
            : civilizationSet.size === selectedCivilizations.length &&
            selectedCivilizations.every(value => civilizationSet.has(value)));


        // ========================================
        // レアリティ
        // ========================================

        const rarityOK =

          selectedRarities.length === 0 ||

          selectedRarities.includes(
            card.rarity
          );


        // ========================================
        // すべての条件
        // ========================================

        return (

          keywordOK &&
          costOK &&
          powerOK &&
          civilizationOK &&
          rarityOK

        );

      }
    );


  displayCards(
    result
  );

}


// ========================================
// 検索ボタン
// ========================================

searchButton.addEventListener(
  "click",
  function () {

    filterCards();

  }
);


// ========================================
// リセットボタン
// ========================================

resetButton.addEventListener(
  "click",
  function () {
    if (document.getElementById('packFilter')) document.getElementById('packFilter').value = '';

    keyword.value =
      "";

    if (costInput) costInput.value = "";
    if (powerInput) powerInput.value = "";
    const defaultCivilizationMode = document.querySelector('input[name="civilizationMatchMode"][value="all"]');
    if (defaultCivilizationMode) defaultCivilizationMode.checked = true;


    selectedCosts.length =
      0;


    selectedPowers.length =
      0;


    selectedCivilizations.length =
      0;


    selectedRarities.length =
      0;


    const selectedButtons =
      document.querySelectorAll(
        ".filter-button.selected"
      );


    selectedButtons.forEach(
      function (button) {

        button.classList.remove(
          "selected"
        );

      }
    );


    displayCards(
      cards
    );

  }
);


// ========================================
// ========================================
// 最初は全カードを表示
// 公開JSONとブラウザ内の登録カードから読み込み
// ========================================
// ========================================

async function init() {

  try {

    const response = await CardCatalog.fetch("DM-cards_data.json");
    if (!response.ok) throw new Error("DM-cards_data.jsonを読み込めませんでした。");
    const published = await response.json();
    if (!Array.isArray(published)) throw new Error("カードJSONの形式が不正です。");
    const byId = new Map(published.map(card => [card.cardId, normalizeCard(card)]));
    // 登録画面で追加・編集したカードは、このブラウザのデータを優先します。
    try {
      for (const card of await getAllCards()) byId.set(card.cardId, card);
    } catch (error) {
      console.warn("ブラウザ内のカードを取得できないため、JSONのみ表示します。", error);
    }
    cards = [...byId.values()];
    populatePackFilter();


    displayCards(
      cards
    );


  } catch (error) {

    console.error(
      error
    );


    cardList.innerHTML =
      "<p>データの読み込みに失敗しました。</p>";

  }

}


if (!document.body.hasAttribute("data-deck-builder")) init();

const backToTopButton = document.getElementById("backToTopButton");
if (backToTopButton) {
  backToTopButton.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// 検索入力欄ではEnterでも検索する。日本語の変換確定では実行しない。
document.querySelectorAll('.search-area input[type="text"], .search-area input[type="search"], .search-area input[type="number"]').forEach(input => {
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229 || event.repeat) return;
    event.preventDefault();
    searchButton?.click();
  });
});

// 名前だけで探す／キーワードだけをリセット（他の絞り込みは維持）。
(()=>{const input=document.getElementById('keyword');if(!input||document.getElementById('nameOnlySearch'))return;
const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.id='nameOnlySearch';label.append(check,document.createTextNode('カード名のみ参照'));input.after(label);
const reset=document.createElement('button');reset.type='button';reset.textContent='キーワードをリセット';reset.onclick=()=>{input.value='';filterCards();input.focus();};label.after(reset);check.onchange=()=>filterCards();document.getElementById('resetButton')?.addEventListener('click',()=>{check.checked=false;filterCards();});})();

// 登録カードに存在する収録弾を候補にする。新しい弾も番号から自動追加。
function populatePackFilter() {
  const select = document.getElementById('packFilter');
  if (!select) return;
  const previous = select.value;
  const sets = [...new Set(cards.map(card => getCardSet(card.cardId)).filter(Boolean))];
  const rank = code => { const i = CARD_SET_ORDER.indexOf(code); return i < 0 ? Infinity : i; };
  sets.sort((a,b) => rank(a)-rank(b) || b.localeCompare(a, 'ja', {numeric:true}));
  select.replaceChildren(new Option('すべての弾・商品', ''));
  for (const code of sets) select.add(new Option(CARD_PACKS[code] || code, code));
  if (sets.includes(previous)) select.value = previous;
}
document.getElementById('packFilter')?.addEventListener('change', () => filterCards());
