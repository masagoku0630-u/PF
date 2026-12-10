/* DM専用の構築設定。個別の殿堂・特殊カードは確認して追加してください。
 * zoneOverrides: { "カード番号": "hyper" }（main / hyper / gr）
 * nameOverrides: { "カード番号": "同名扱いの名前" }
 * mainSizeBonuses: { "カード名": 5 }（採用1枚ごとにメイン上限+5）
 */
const DMDeckRules = (() => {
  const config = {
    copyLimits: {
    //プレミアム殿堂(あ~)
      "アクア・パトロール": 0, 
      "アクア・メルゲ": 0, 
      "蒼狼の始祖アマテラス": 0, 
      "【今すぐ】うわっ…相手の攻撃止めすぎ…？【クリック】": 0, 
      "インフェルノ・ゲート": 0, 
      "裏切りの魔狼月下城": 0, 
      "ヴォルグ・サンダー/雷獣ヴォルグ・ティーガー": 0, 
      "呪紋の化身": 0, 
      "希望のジョー星": 0, 
      "緊急プレミアム殿堂": 0, 
      "聖鎧亜キング・アルカディアス": 0, 
      "神の試練": 0, 
      "天雷王機ジョバンニX世": 0, 
      "蝕王の晩餐": 0, 
      "スケルトン・バイス": 0, 
      "ソウル・アドバンテージ": 0, 
      "der'Zen Mondo / ♪必殺で つわものどもが 夢の跡": 0, 
      "ダンディ・ナスオ": 0, 
      "ツタンメカーネン": 0, 
      "鎧亜戦隊ディス・マジシャン": 0, 
      "機術士ディール / 「本日のラッキーナンバー！」": 0, 
      "母なる大地": 0, 
      "母なる紋章": 0, 
      "生命と大地と轟破の決断": 0, 
      "雷炎翔鎧バルピアレスク": 0, 
      "ビックリ・イリュージョン": 0, 
      "ヒラメキ・プログラム": 0, 
      "フェアリー・ギフト": 0, 
      "フォース・アゲイン": 0, 
      "フューチャー・スラッシュ": 0, 
      "転生プログラム": 0, 
      "ベイB ジャック": 0, 
      "ヘブンズ・フォース": 0, 
      "ヘル・スラッシュ": 0, 
      "無双竜機ボルバルザーク": 0, 
      "マリゴルドⅢ": 0, 
      "目的不明の作戦": 0, 
      "ヨミジ 丁-二式": 0, 
      "音精 ラフルル": 0, 
      "レアリティ・レジスタンス": 0, 
      "ロスト・チャージャー": 0, 
    //殿堂(あ~)
    },
    forbiddenPairs: [
      ["カード名A", "カード名B"], // 同時に入れられないカード名に置き換える
    ],
    zoneOverrides: {}, nameOverrides: {}, mainSizeBonuses: {}, originalExcludedIds: [], originalExcludedNames: [],
  };
  const formats = { original: "オリジナル", advance: "アドバンス" };
  // 形式を保存していなかった従来のデッキは、外部ゾーンを使えるアドバンスを維持。
  const format = deck => deck.format || "advance";
  const compact = text => String(text || "").normalize("NFKC").replace(/[\s～〜~]/g, "");
  const startingNames = ["禁断 ～封印されしX～", "伝説の禁断 ドキンダムX", "FORBIDDEN STAR ～世界最後の日～", "終焉の禁断 ドルマゲドンX", "滅亡の起源 零無", "零龍", "Forbidden New Year"].map(compact);
  function allowed(card, selectedFormat) {
    if (selectedFormat === "advance") return true;
    if (selectedFormat !== "original" || zone(card) !== "main") return false;
    const sides = [card.sideA || card, card.sideB].filter(Boolean);
    const types = [...array(card.cardTypes || card.cardType), ...sides.flatMap(s => array(s.cardTypes || s.cardType))];
    return !config.originalExcludedIds.includes(card.cardId)
      && !sides.some(s => startingNames.includes(compact(s.name)) || config.originalExcludedNames.includes(s.name))
      && !types.some(t => /禁断の鼓動|最終禁断|禁断コア|零龍の儀|零龍星雲|零龍クリーチャー/.test(t));
  }
  const zones = { main: "メインデッキ", hyper: "超次元", gr: "超GR" };
  const civilizationOrder = ["火", "水", "自然", "光", "闇", "ゼロ"];
  const array = v => Array.isArray(v) ? v : v ? [v] : [];
  function name(card) {
    if (config.nameOverrides[card.cardId]) return config.nameOverrides[card.cardId];
    const a = (card.sideA || card).name || card.cardId;
    return card.sideB?.name ? a + "/" + card.sideB.name : a;
  }
  function zone(card) {
    if (config.zoneOverrides[card.cardId]) return config.zoneOverrides[card.cardId];
    const types = [card, card.sideA, card.sideB].filter(Boolean)
      .flatMap(side => [...array(side.cardTypes), ...array(side.cardType)])
      .map(type => String(type).normalize("NFKC").replace(/[\s・･]/g, ""));
    if (types.some(type => /サイキック|ドラグハート/.test(type))) return "hyper";
    if (types.some(type => type === "GR" || type.startsWith("GRクリーチャー"))) return "gr";
    return "main";
  }
  const total = values => Object.values(values).reduce((n, q) => n + q, 0);
  const entries = deck => Object.keys(zones).flatMap(z => Object.entries(deck[z]));
  function civilizations(deck, byId) {
    const used = new Set(Object.keys(deck.main).flatMap(id => {
      const card = byId.get(id); return card ? [...array((card.sideA || card).civilization), ...array(card.sideB?.civilization)] : [];
    }));
    return civilizationOrder.filter(c => used.has(c));
  }
  function mainSize(deck, byId) {
    return 40 + entries(deck).reduce((sum, [id, q]) => sum + (config.mainSizeBonuses[byId.has(id) ? name(byId.get(id)) : id] || 0) * q, 0);
  }
  function limit(card, z) { return config.copyLimits[name(card)] ?? (z === "gr" ? 2 : 4); }
  function validate(deck, byId, complete = true) {
    const errors = [], allNames = new Set();
    if (!formats[format(deck)]) errors.push("レギュレーションを選択してください。");
    if (format(deck) === "original" && (total(deck.hyper) || total(deck.gr))) errors.push("オリジナルでは超次元・超GRを使用できません。");
    for (const z of Object.keys(zones)) {
      const counts = new Map();
      for (const [id, q] of Object.entries(deck[z])) {
        if (!Number.isInteger(q) || q < 1) { errors.push("枚数は1以上の整数にしてください。"); continue; }
        const card = byId.get(id);
        if (!card) { errors.push(`カード情報が見つかりません：${id}`); continue; }
        if (!allowed(card, format(deck))) errors.push(`${name(card)}は${formats[format(deck)] || "選択した形式"}では使用できません。`);
        if (zone(card) !== z) errors.push(`${name(card)}は${zones[zone(card)]}用のカードです。`);
        counts.set(name(card), (counts.get(name(card)) || 0) + q); allNames.add(name(card));
      }
      for (const [n, q] of counts) if (q > (config.copyLimits[n] ?? (z === "gr" ? 2 : 4))) errors.push(`${n}は${config.copyLimits[n] ?? (z === "gr" ? 2 : 4)}枚までです。`);
    }
    const main = total(deck.main), size = mainSize(deck, byId), gr = total(deck.gr);
    if (main > size || (complete && main !== size)) errors.push(`メインデッキは${size}枚必要です（現在${main}枚）。`);
    if (total(deck.hyper) > 8) errors.push("超次元は8枚までです。");
    if (gr > 12 || (complete && gr !== 0 && gr !== 12)) errors.push(`超GRは使わない場合0枚、使う場合12枚です（現在${gr}枚）。`);
    for (const [a, b] of config.forbiddenPairs) if (allNames.has(a) && allNames.has(b)) errors.push(`${a}と${b}は同時に入れられません。`);
    return [...new Set(errors)];
  }
  return { config, formats, format, allowed, zones, zone, name, total, limit, validate, mainSize, civilizations, civilizationOrder };
})();
if (typeof module !== "undefined") module.exports = DMDeckRules;
