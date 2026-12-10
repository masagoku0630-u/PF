const DMCardSort=(()=>{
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
      ...Object.keys(typeof CARD_PACKS === 'undefined' ? {} : CARD_PACKS),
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


return {compare:compareCards};
})();
