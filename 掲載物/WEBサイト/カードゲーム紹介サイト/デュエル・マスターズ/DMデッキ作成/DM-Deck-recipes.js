const DMDeckRecipes = (() => {
const sourceURL=typeof document!=="undefined"?new URL("DM-deck_recipes.jsonc",document.currentScript.src).href:"DM-deck_recipes.jsonc";
function parseRecipeJsonc(text) {
  let result = "";
  let inString = false;
  let escaped = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
      result += char;
    } else if (char === "/" && text[i + 1] === "/") {
      result += "  ";
      i += 2;
      while (i < text.length && text[i] !== "\n" && text[i] !== "\r") {
        result += " ";
        i++;
      }
      i--;
    } else if (char === "/" && text[i + 1] === "*") {
      result += "  ";
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        result += text[i] === "\n" || text[i] === "\r" ? text[i] : " ";
        i++;
      }
      if (i >= text.length) throw new SyntaxError("閉じられていないコメントがあります。*/ を確認してください。");
      result += "  ";
      i++;
    } else {
      result += char;
    }
  }
  return JSON.parse(result);
}


async function load() { const response = await fetch(sourceURL, {cache:"no-store"}); if (!response.ok) throw new Error("再現デッキを読み込めませんでした。"); const data = parseRecipeJsonc(await response.text()); if (!Array.isArray(data.recipes)) throw new Error("再現デッキの形式が不正です。"); return typeof DMRecipeStore!=="undefined" ? DMRecipeStore.load(data.recipes) : data.recipes; }
return {parse:parseRecipeJsonc,load};
})();
if(typeof module!=="undefined") module.exports=DMDeckRecipes;
