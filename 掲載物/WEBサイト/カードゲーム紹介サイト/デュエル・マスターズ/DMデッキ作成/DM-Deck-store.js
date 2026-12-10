// 保存先を記憶し、2回目以降は同じJSONを直接更新する（保存権限はブラウザが管理）。
const dmdecksSaveTarget = (() => {
  const targetKey = "dm-decks";
  let remembered = null;
  function database() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("card-site-save-targets", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("handles");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  const ready = (async () => {
    let db;
    try {
      db = await database();
      remembered = await new Promise((resolve, reject) => {
        const request = db.transaction("handles").objectStore("handles").get(targetKey);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch { /* 記憶機能が使えない場合も通常の保存は可能。 */ }
    finally { db?.close(); }
  })();
  return {
    async pick(options) {
      await ready;
      if (remembered) {
        const access = { mode: "readwrite" };
        if (await remembered.queryPermission(access) !== "granted" &&
            await remembered.requestPermission(access) !== "granted") {
          throw new Error("保存先への書き込みが許可されませんでした。ブラウザの権限を確認してください。");
        }
        try { await remembered.getFile(); return remembered; }
        catch (error) { if (error.name !== "NotFoundError") throw error; remembered = null; }
      }
      return window.showSaveFilePicker(options);
    },
    async remember(handle) {
      remembered = handle;
      let db;
      try {
        db = await database();
        await new Promise((resolve, reject) => {
          const tx = db.transaction("handles", "readwrite");
          tx.objectStore("handles").put(handle, targetKey);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } catch { /* 保存済みJSONは維持。このタブでは保存先を引き続き記憶する。 */ }
      finally { db?.close(); }
    },
  };
})();

const DMDeckStore = (() => {
  const key = "duelmasters.savedDecks.v1", fileName = "DM-decks_data.json";
  const sourceURL = new URL(fileName, document.currentScript.src).href;
  let bundled = [], fallback = [];
  function validate(data) {
    const map = value => value && typeof value === "object" && !Array.isArray(value);
    if (!Array.isArray(data) || data.some(d => !map(d) || typeof d.id !== "string" || !d.id || typeof d.name !== "string" || d.game !== "DM" || (d.format !== undefined && !["original","advance"].includes(d.format)) || !Array.isArray(d.civilizations) || typeof d.updatedAt !== "string" || !Number.isFinite(Date.parse(d.updatedAt)) || !map(d.main) || !map(d.hyper) || !map(d.gr) || [d.main,d.hyper,d.gr].some(m => Object.values(m).some(q => !Number.isInteger(q) || q < 1)))) throw new Error("デュエル・マスターズのデッキJSONではありません。");
    if (new Set(data.map(d=>d.id)).size !== data.length) throw new Error("デッキIDが重複しています。");
    return data;
  }
  function merge(a,b) {
    const result = new Map(a.map(d=>[d.id,d]));
    for (const d of b) if (!result.has(d.id) || Date.parse(d.updatedAt) > Date.parse(result.get(d.id).updatedAt)) result.set(d.id,d);
    return [...result.values()];
  }
  function read() { return structuredClone(merge(merge(bundled, fallback), validate(JSON.parse(localStorage.getItem(key) || "[]")))); }
  async function load() {
    const response = await fetch(sourceURL, { cache: "no-store" });
    if (!response.ok) throw new Error(fileName + "を読み込めませんでした。");
    bundled = validate(await response.json());
    fallback = validate((await BrowserData.fallback(key)) || []);
    return read();
  }
  async function writeJson(data) {
    const json = JSON.stringify(validate(data), null, 2);
    const url = URL.createObjectURL(new Blob([json], {type:"application/json"}));
    const link = document.createElement("a"); link.href=url; link.download=fileName; document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    return "JSONのダウンロードを開始しました。保存したファイルをデッキ作成フォルダに配置してください。";
  }
  async function save(deck) {
    const all = read(), saved = {...deck,id:deck.id || crypto.randomUUID(),updatedAt:new Date().toISOString()};
    const index = all.findIndex(d=>d.id===saved.id);
    const previous=index<0?null:all[index];
    saved.createdAt=previous?.createdAt||previous?.updatedAt||saved.updatedAt;
    saved.editHistory=[...new Set([...(previous?.editHistory||[]),previous?.updatedAt,saved.updatedAt].filter(Boolean))];
    if(index<0) all.push(saved); else all[index]=saved;
    const message = await writeJson(all);
    // JSONへの書き出し完了後、同じブラウザでの画面移動用に控えを残す。
    bundled=all;
    try { await BrowserData.save(key,all); }
    catch { return {deck:structuredClone(saved),message:message+" ブラウザの控えは更新できませんでした。トップでJSONを読み込んでください。"}; }
    return {deck:structuredClone(saved),message};
  }
  async function importFile(file) {
    const incoming=validate(JSON.parse(await file.text()));
    const all=merge(read(),incoming);
    await BrowserData.save(key,all); bundled=all;
    return all;
  }
  return {read,load,save,importFile,exportJson:()=>writeJson(read())};
})();

