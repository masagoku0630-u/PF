// ========================================
// 基本設定
// ========================================

// 全カード共通の回転時間（秒）。小さくすると速くなります。
const CARD_SPIN_SECONDS = 36;

// カードの基準サイズ（px）：WIDTHを変更してください。
// 例：幅320pxにする場合は WIDTH: 320。
// 270px幅で作ったカードを、縦横比を保ったまま拡大・縮小します。
// 指定サイズを優先し、作品が増えると一覧が下に伸びます。
// 画面そのものより大きい場合だけ、縦横比を保って縮小します。
const CARD_SIZE_PX = {
  WIDTH: 200
};

// 泡の画像サイズ（px）：この2つの数値を変更してください。
// 例：100px〜180pxにする場合は MIN: 100、MAX: 180。
// 設定範囲からランダムに選び、狭い画面では収まる大きさに調整します。
const BUBBLE_SIZE_PX = {
  MIN: 300,
  MAX: 500
};


// 泡の数（個）：この2つの数値を変更してください。
// 例：8個〜15個にする場合は MIN: 8、MAX: 15。
// 設定サイズで入らない泡だけ段階的に縮小し、それでも入らない分は省略します。
// MIN: 0、MAX: 0 で泡を非表示にできます。
const BUBBLE_COUNT = {
  MIN: 20,
  MAX: 30
};
let transitionRunning = false;
let currentCategory = "all";
let currentProduction = "all";
// 選択中の条件と、一覧に適用済みの条件を分ける。
let selectedCategory = "all";
let selectedProduction = "all";


// ========================================
// HTML要素取得
// ========================================

const categoryTabs =
  document.querySelectorAll(".category-tab");

const productionTabs = document.querySelectorAll(".production-tab");

const filterForm = document.querySelector(".work-filters");

const productGrid =
  document.querySelector(".product-grid");

const productCards =
  document.querySelectorAll(".product-card");

const productCount =
  document.querySelector(".section-title span");


// ========================================
// 作品データ
// ========================================

const products = Array.from(productCards).map(card => {

  let category = "all";

  if (card.classList.contains("web")) {
    category = "web";
  }

  if (card.classList.contains("design")) {
    category = "design";
  }

  if (card.classList.contains("video")) {
    category = "video";
  }

  return {
    element: card,
    category: category,
    production: card.getAttribute("data-production") || ""
  };

});


// ========================================
// URLに現在の状態を保存
// ========================================

function saveHistory() {

  const params = new URLSearchParams();

  params.set("category", currentCategory);
  params.set("production", currentProduction);

  const newURL =
    `${location.pathname}?${params.toString()}`;

  history.pushState(
    {
      category: currentCategory,
      production: currentProduction
    },
    "",
    newURL
  );
}


// ========================================
// URLから状態を取得
// ========================================

function loadStateFromURL() {

  currentCategory = "all";
  currentProduction = "all";

  const params =
    new URLSearchParams(location.search);

  const production = params.get("production");
  if (["all", "classwork", "personal"].includes(production)) {
    currentProduction = production;
  }

const category =
    params.get("category");

if (
    category === "all" ||
    category === "web" ||
    category === "design" ||
    category === "video"
  ) {
    currentCategory = category;
  }

  selectedCategory = currentCategory;
  selectedProduction = currentProduction;
}


// ========================================
// 作品表示
// ========================================

function getCardLayoutMetrics() {
  const width = Math.max(120, productGrid.clientWidth);
  const baseWidth = 270;
  const baseHeight = Math.max(1, ...products.map(product =>
    Number(product.element.dataset.baseCardHeight) || 370));
  const requestedScale = Math.max(1, Number(CARD_SIZE_PX.WIDTH) || 270) / baseWidth;
  // 縦方向は伸ばせるため、画面幅だけに合わせてサイズを調整する。
  const scale = Math.min(requestedScale,
    (width - 44) / ((baseWidth + baseHeight * 0.15) * 1.12));
  return { width, scale };
}
function displayProducts() {

  let filteredProducts =
    products;

  // カテゴリーで絞り込み
  if (currentCategory !== "all") {

    filteredProducts =
      products.filter(product =>
        product.category === currentCategory
      );

  }

  // 制作区分とカテゴリーの両方を満たす作品を表示
  if (currentProduction !== "all") {
    filteredProducts = filteredProducts.filter(product => product.production === currentProduction);
  }

  // 件数表示
  if (productCount) {

    productCount.textContent =
      `全${filteredProducts.length}件`;

  }


  // 全カードを一旦非表示
  products.forEach(product => {

    product.element.style.display =
      "none";
    product.element.parentElement.style.display = "none";

  });


  const pageProducts = filteredProducts;

  // カード表示
  pageProducts.forEach(product => {

    product.element.style.display =
      "";

  });


  arrangeFloatingCards(pageProducts);

updateCategoryButtons();
  updateProductionButtons();

}


// ========================================
// ページネーション作成
// ========================================

function updateCategoryButtons() {
  const categories = {
    "すべて": "all",
    "WEBサイト作品": "web",
    "デザイン作品": "design",
    "動画作品": "video"
  };
  categoryTabs.forEach(button => {
    const active = categories[button.textContent.trim()] === selectedCategory;
    if (active) button.classList.add("active");
    else button.classList.remove("active");
    button.setAttribute("aria-pressed", String(active));
  });
}

function updateProductionButtons() {
  const categoryLabel = document.getElementById("work-category-label");
  const categoryLabels = {
    all: "作品の種類",
    classwork: "授業課題作品の種類",
    personal: "自主制作課題の種類"
  };
  if (categoryLabel) {
    categoryLabel.textContent = categoryLabels[selectedProduction] || categoryLabels.all;
  }
  productionTabs.forEach(button => {
    const active = button.getAttribute("data-production") === selectedProduction;
    if (active) button.classList.add("active");
    else button.classList.remove("active");
    button.setAttribute("aria-pressed", String(active));
  });
}

categoryTabs.forEach(button => {
  button.addEventListener("click", () => {
    const categories = {
      "すべて": "all",
      "WEBサイト作品": "web",
      "デザイン作品": "design",
      "動画作品": "video"
    };
    selectedCategory = categories[button.textContent.trim()];
    updateCategoryButtons();
  });
});

productionTabs.forEach(button => {
  button.addEventListener("click", () => {
    selectedProduction = button.getAttribute("data-production");
    updateProductionButtons();
  });
});

function applyFilters() {
  currentCategory = selectedCategory;
  currentProduction = selectedProduction;
  saveHistory();
  displayProducts();
  scrollToProductTop();
}

filterForm.addEventListener("submit", event => {
  event.preventDefault();
  applyFilters();
});

filterForm.addEventListener("reset", () => {
  selectedCategory = "all";
  selectedProduction = "all";
  applyFilters();
});

// 条件ボタン上のEnterもフォーム送信として扱う。
// リセットボタンのEnterは、通常のリセット動作を維持する。
filterForm.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.isComposing || event.repeat) return;
  if (event.target.closest('button[type="reset"]')) return;
  event.preventDefault();
  applyFilters();
});
window.addEventListener(
  "popstate",
  () => {

    loadStateFromURL();

    displayProducts();

  }
);


// ========================================
// 作品一覧までスクロール
// ========================================

function scrollToProductTop() {

  const productSection =
    document.querySelector(".product-section");

  if (!productSection) {
    return;
  }

  productSection.scrollIntoView({
    behavior: "smooth"
  });

}


// ========================================
// 初期化
// ========================================

// リンク未設定の作品はキーボード操作でも遷移させない。
// 空白だけのhrefやhref属性なしも、参照ページの空リンクと同じ表示にする。
productCards.forEach(card => {
  const link = card.querySelector(".product-link");
  if (!link || (link.getAttribute("href") || "").trim()) return;
  link.setAttribute("href", "");
  link.setAttribute("aria-disabled", "true");
  link.setAttribute("tabindex", "-1");
  link.removeAttribute("target");
  link.addEventListener("click", event => event.preventDefault());
});
// ========================================
// 浮遊カード：位置・傾き・回転速度をランダムにする
// ========================================
function initializeFloatingCards() {
  productGrid.classList.add("floating-gallery");
  productCards.forEach(card => {
    const slot = document.createElement("div");
    slot.className = "floating-card-slot";
    card.before(slot);
    slot.appendChild(card);
    const back = document.createElement("div");
    back.className = "product-card-back";
    back.setAttribute("aria-hidden", "true");
    card.appendChild(back);
    const link = card.querySelector(".product-link");
    if (link && !(link.getAttribute("href") || "").trim()) {
      const overlay = document.createElement("div");
      overlay.className = "coming-soon-overlay";
      overlay.setAttribute("aria-hidden", "true");
      const stamp = document.createElement("span");
      stamp.className = "coming-soon-stamp";
      stamp.textContent = "COMING SOON";
      overlay.appendChild(stamp);
      card.appendChild(overlay);
    }
    card.style.setProperty("--card-tilt", (Math.random() * 16 - 8).toFixed(1) + "deg");
    card.style.setProperty("--spin-duration", CARD_SPIN_SECONDS + "s");
    card.style.setProperty("--spin-delay", (-Math.random() * 40).toFixed(1) + "s");
    // 正面で止めた後は、以前のランダムな開始角度へ戻さない。
    const restartFromFront = () => card.style.setProperty("--spin-delay", "0s");
    card.addEventListener("pointerenter", restartFromFront);
    card.addEventListener("focusin", restartFromFront);
    slot.style.setProperty("--float-duration", (6 + Math.random() * 4).toFixed(1) + "s");
    slot.style.setProperty("--float-delay", (-Math.random() * 8).toFixed(1) + "s");
    // 未公開作品にもキーボードでフォーカスできるようにする。
    card.dataset.baseCardHeight = card.offsetHeight || 370;
    card.setAttribute("tabindex", "0");
  });
}

// 高さを固定したステージ内で、列を作らずランダムに詰める。
function createScatterPlan(items, width, height, random = Math.random) {
  const padding = 10;
  const gap = 8;
  const intersects = (a, b) =>
    a.x < b.x + b.width + gap && a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
  for (let pass = 0; pass < 12; pass++) {
    const placed = [];
    // 泡の領域を全体に分散させてから、その間へカードをランダム配置する。
    const bubbles = items.filter(item => item.kind === "bubble");
    const bubbleRows = Math.max(1, Math.min(bubbles.length, Math.round(Math.sqrt(bubbles.length * height / width))));
    const ordered = [
      ...items.filter(item => item.kind !== "bubble").sort((a, b) => b.width * b.height - a.width * a.height),
      ...bubbles.map((item, index) => ({ ...item, spreadIndex: index }))
    ];
    let failed = false;
    for (const item of ordered) {
      if (item.width > width - padding * 2 || item.height > height - padding * 2) return null;
      let position;
      for (let attempt = 0; attempt < 450; attempt++) {
        const candidate = {
          ...item,
          x: padding + random() * (width - padding * 2 - item.width),
          y: padding + random() * (height - padding * 2 - item.height)
        };
        if (item.kind === "bubble" && attempt < 100) {
          const row = Math.floor(item.spreadIndex * bubbleRows / bubbles.length);
          const rowStart = Math.ceil(row * bubbles.length / bubbleRows);
          const rowEnd = Math.ceil((row + 1) * bubbles.length / bubbleRows);
          const column = item.spreadIndex - rowStart;
          const columns = rowEnd - rowStart;
          const centerX = ((column + 0.5 + (random() - 0.5) * 0.55) / columns) * width;
          const centerY = ((row + 0.5 + (random() - 0.5) * 0.55) / bubbleRows) * height;
          candidate.x = Math.max(padding, Math.min(width - padding - item.width, centerX - item.width / 2));
          candidate.y = Math.max(padding, Math.min(height - padding - item.height, centerY - item.height / 2));
        }
        if (!placed.some(other => intersects(candidate, other))) {
          position = candidate;
          break;
        }
      }
      if (!position) { failed = true; break; }
      placed.push(position);
    }
    if (!failed) return { positions: placed, height };
  }
  return null;
}

let floatingProducts = [];
function arrangeFloatingCards(pageProducts) {
  if (transitionRunning) return;
  floatingProducts = pageProducts;
  productGrid.querySelectorAll(".gallery-bubble").forEach(bubble => bubble.remove());
  productGrid.classList.toggle("is-empty", pageProducts.length === 0);
  if (!pageProducts.length) { productGrid.style.height = "0px"; return; }

  const { width, scale: preferredScale } = getCardLayoutMetrics();
  let height = width < 600 ? 760 : 740;
  productGrid.style.height = height + "px";
  const baseWidth = 270;
  const requestedScale = Math.max(1, Number(CARD_SIZE_PX.WIDTH) || 270) / baseWidth;
  productGrid.style.setProperty("--card-base-width", baseWidth + "px");
  pageProducts.forEach(product => {
    const slot = product.element.parentElement;
    slot.style.display = "";
    slot.style.width = baseWidth + "px";
  });
  const cards = pageProducts.map(product => ({
    kind: "card",
    slot: product.element.parentElement,
    cardWidth: baseWidth,
    cardHeight: product.element.offsetHeight
  }));

  const minCount = Math.max(0, Math.floor(Number(BUBBLE_COUNT.MIN) || 0));
  const maxCount = Math.max(minCount, Math.floor(Number(BUBBLE_COUNT.MAX) || 0));
  const desiredCount = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
  const configuredMin = Math.max(1, Number(BUBBLE_SIZE_PX.MIN) || 80);
  const configuredMax = Math.max(configuredMin, Number(BUBBLE_SIZE_PX.MAX) || 150);
  const bubbles = Array.from({ length: desiredCount }, () => ({
    kind: "bubble", baseSize: configuredMin + Math.random() * (configuredMax - configuredMin)
  }));
  const scale = preferredScale;
  height = Math.max(height, cards.reduce((sum, card) =>
    sum + ((card.cardWidth + card.cardHeight * 0.15) * scale * 1.12 + 24) *
      ((card.cardHeight + card.cardWidth * 0.15) * scale * 1.12 + 40), 0) / (width * 0.55));
  let plan;
  // カードの指定サイズを維持して先に配置する。
  for (let attempt = 0; attempt < 60 && !plan; attempt++) {
    const items = cards.map(card => ({
      ...card, scale,
      width: (card.cardWidth + card.cardHeight * 0.15) * scale * 1.12 + 24,
      height: (card.cardHeight + card.cardWidth * 0.15) * scale * 1.12 + 40
    }));
    plan = createScatterPlan(items, width, height);
    if (!plan) height += Math.max(120, height * 0.15);
  }
  if (!plan) return;
  productGrid.style.height = Math.ceil(height) + "px";
  // 設定サイズを先に試し、置けない泡だけ空き領域へ収まるまで縮小する。
  bubbles.sort((a, b) => a.baseSize - b.baseSize);
  const rows = Math.max(1, Math.round(Math.sqrt(desiredCount * height / width)));
  bubbles.forEach((bubble, index) => {
    let size = Math.min(bubble.baseSize, width - 36, height - 52);
    const minimumSize = Math.min(size, 48);
    const row = Math.floor(index * rows / Math.max(1, desiredCount));
    const rowStart = Math.ceil(row * desiredCount / rows);
    const rowEnd = Math.ceil((row + 1) * desiredCount / rows);
    const columns = Math.max(1, rowEnd - rowStart);
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    const targetX = (index - rowStart + 0.5) * cellWidth;
    const targetY = (row + 0.5) * cellHeight;
    let position;
    for (let sizeAttempt = 0; sizeAttempt < 20 && !position; sizeAttempt++) {
      const itemWidth = size + 16;
      const itemHeight = size + 32;
      for (let attempt = 0; attempt < 400; attempt++) {
        // 各泡に担当領域を持たせ、空き場所が一方向へ偏るのを防ぐ。
        const jitterX = (Math.random() - 0.5) * cellWidth * 0.85;
        const jitterY = (Math.random() - 0.5) * cellHeight * 0.85;
        const x = Math.max(10, Math.min(width - 10 - itemWidth, targetX + jitterX - itemWidth / 2));
        const y = Math.max(10, Math.min(height - 10 - itemHeight, targetY + jitterY - itemHeight / 2));
        const candidate = { kind: "bubble", size, width: itemWidth, height: itemHeight, x, y };
        const collides = plan.positions.some(other =>
          x < other.x + other.width + 8 && x + itemWidth + 8 > other.x &&
          y < other.y + other.height + 8 && y + itemHeight + 8 > other.y);
        if (!collides) { position = candidate; break; }
      }
      if (size <= minimumSize) break;
      if (!position) size = Math.max(minimumSize, size * 0.85);
    }
    if (position) plan.positions.push(position);
  });
  plan.positions.forEach(item => {
    if (item.kind === "card") {
      const renderedWidth = Math.round(item.cardWidth * item.scale);
      const renderedHeight = Math.round(item.cardHeight * item.scale);
      item.slot.style.width = renderedWidth + "px";
      item.slot.style.height = renderedHeight + "px";
      item.slot.style.left = Math.round(item.x + item.width / 2 - renderedWidth / 2) + "px";
      item.slot.style.top = Math.round(item.y + item.height / 2 - renderedHeight / 2) + "px";
      item.slot.style.setProperty("--layout-scale", item.scale);
    } else {
      const bubble = document.createElement("img");
      bubble.className = "gallery-bubble";
      bubble.src = "./img/泡.png";
      bubble.alt = "";
      bubble.setAttribute("aria-hidden", "true");
      bubble.style.width = item.size + "px";
      bubble.style.height = item.size + "px";
      bubble.style.left = (item.x + 8) + "px";
      bubble.style.top = (item.y + 16) + "px";
      bubble.style.setProperty("--bubble-duration", (6 + Math.random() * 5) + "s");
      bubble.style.setProperty("--bubble-delay", (-Math.random() * 10) + "s");
      productGrid.appendChild(bubble);
    }
  });
}
let scatterFrame;
function scheduleScatterLayout() {
  if (transitionRunning) return;
  cancelAnimationFrame(scatterFrame);
  scatterFrame = requestAnimationFrame(() => displayProducts());
}

// 画面幅・画像・フォントによるカード寸法の変化に追従する。
window.addEventListener("resize", scheduleScatterLayout);
let scatterWidth = productGrid.getBoundingClientRect().width;
if (typeof ResizeObserver !== "undefined") {
  const scatterObserver = new ResizeObserver(entries => {
    const width = entries[0].contentRect.width;
    if (Math.abs(width - scatterWidth) > 1) {
      scatterWidth = width;
      scheduleScatterLayout();
    }
  });
  scatterObserver.observe(productGrid);
}
productGrid.addEventListener("load", event => {
  if (event.target.matches(".product-image img")) scheduleScatterLayout();
}, true);
if (document.fonts) document.fonts.ready.then(scheduleScatterLayout);
initializeFloatingCards();
loadStateFromURL();

displayProducts();
if (typeof IntersectionObserver !== "undefined") {
  const galleryObserver = new IntersectionObserver(([entry]) => {
    productGrid.classList.toggle("is-offscreen", !entry.isIntersecting);
  });
  galleryObserver.observe(productGrid);
}
// ========================================
// WEBは泡のトランジション、デザイン・動画はプレビュー
// ========================================
const bubbleTransition = document.querySelector(".bubble-transition");
const workPreview = document.querySelector(".work-preview");
const previewTitle = document.getElementById("work-preview-title");
const previewContent = document.querySelector(".work-preview-content");

let previousBodyOverflow = "";

function closeWorkPreview() {
  workPreview.close();
}

document.querySelector(".work-preview-close").addEventListener("click", closeWorkPreview);
workPreview.addEventListener("click", event => {
  const bounds = workPreview.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) closeWorkPreview();
});
workPreview.addEventListener("close", () => {
  previewContent.replaceChildren();
  document.body.style.overflow = previousBodyOverflow;
  resetCardEffects();
});

function getVideoEmbedURL(url) {
  if (url.hostname === "youtu.be") {
    const id = url.pathname.slice(1);
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? "https://www.youtube-nocookie.com/embed/" + id : null;
  }
  if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
    const parts = url.pathname.split("/");
    const id = url.searchParams.get("v") || (["embed", "shorts"].includes(parts[1]) ? parts[2] : null);
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? "https://www.youtube-nocookie.com/embed/" + id : null;
  }
  return null;
}

function openWorkPreview(card, source) {
  previewContent.replaceChildren();
  previewTitle.textContent = card.querySelector("h3")?.textContent.trim() || "作品プレビュー";
  let media;
  if (card.classList.contains("design")) {
    media = document.createElement("img");
    media.alt = previewTitle.textContent;
  } else {
    const embed = getVideoEmbedURL(new URL(source, location.href));
    if (embed) {
      media = document.createElement("iframe");
      media.title = previewTitle.textContent;
      media.allow = "fullscreen; picture-in-picture";
      media.referrerPolicy = "strict-origin-when-cross-origin";
      source = embed;
    } else {
      media = document.createElement("video");
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
    }
  }
  media.src = source;
  media.addEventListener("error", () => {
    const message = document.createElement("p");
    message.className = "preview-error";
    message.textContent = "作品を読み込めませんでした。画像・動画ファイルのパスを確認してください。";
    previewContent.replaceChildren(message);
  });
  previewContent.appendChild(media);
  previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  workPreview.showModal();
}

function freezeGallery() {
  transitionRunning = true;
  cancelAnimationFrame(scatterFrame);
  productGrid.querySelectorAll(".product-card, .floating-card-slot, .gallery-bubble").forEach(element => {
    const transform = getComputedStyle(element).transform;
    element.dataset.transitionAnimation = element.style.animation;
    element.dataset.transitionTransform = element.style.transform;
    element.style.animation = "none";
    element.style.transform = transform;
  });
}

// 未公開カードだけ、紫に発光して絵柄を持った破片へ砕く。
function shatterComingSoonCard(card) {
  card.classList.add("is-coming-shattering");
  const layer = document.createElement("div");
  layer.className = "coming-shatter-layer";
  layer.setAttribute("aria-hidden", "true");
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  // カード全体を破片ごとに複製せず、1枚の軽い画像を共有する。
  const snapshot = document.createElement("canvas");
  snapshot.width = width;
  snapshot.height = height;
  const paint = snapshot.getContext("2d");
  const bounds = card.getBoundingClientRect();
  const scaleX = width / bounds.width, scaleY = height / bounds.height;
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, width, height);
  card.querySelectorAll(".product-link img").forEach(img => {
    if (!img.complete || !img.naturalWidth) return;
    const rect = img.getBoundingClientRect();
    const x = (rect.left - bounds.left) * scaleX;
    const y = (rect.top - bounds.top) * scaleY;
    const w = rect.width * scaleX, h = rect.height * scaleY;
    paint.save();
    paint.beginPath(); paint.rect(x, y, w, h); paint.clip();
    const fit = getComputedStyle(img).objectFit;
    const ratio = fit === "contain" ? Math.min(w / img.naturalWidth, h / img.naturalHeight) : Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * ratio, dh = img.naturalHeight * ratio;
    paint.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    paint.restore();
  });
  const walker = document.createTreeWalker(card.querySelector(".product-link"), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent.trim();
    if (!text) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    const style = getComputedStyle(node.parentElement);
    paint.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    paint.fillStyle = style.color;
    paint.textBaseline = "top";
    paint.fillText(text, (rect.left - bounds.left) * scaleX, (rect.top - bounds.top) * scaleY, Math.max(1, rect.width * scaleX));
  }
  paint.fillStyle = "rgba(0,0,0,.2)";
  paint.fillRect(0, 0, width, height);
  paint.save(); paint.translate(width / 2, height / 2); paint.rotate(-Math.PI / 12);
  paint.strokeStyle = paint.fillStyle = "#ff4646";
  paint.lineWidth = 5; paint.strokeRect(-width / 2, -27, width, 54);
  paint.font = "900 24px sans-serif"; paint.textAlign = "center"; paint.textBaseline = "middle";
  paint.fillText("COMING SOON", 0, 0, width - 14); paint.restore();
  const points = [];
  const cols = 3, rows = 4;
  for (let y = 0; y <= rows; y++) {
    points[y] = [];
    for (let x = 0; x <= cols; x++) {
      points[y][x] = [
        (x + (x && x < cols ? (Math.random() - .5) * .65 : 0)) / cols * 100,
        (y + (y && y < rows ? (Math.random() - .5) * .65 : 0)) / rows * 100
      ];
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const a = points[y][x], b = points[y][x + 1];
    const c = points[y + 1][x + 1], d = points[y + 1][x];
    for (const triangle of [[a, b, c], [a, c, d]]) {
      const shard = document.createElement("canvas");
      shard.className = "coming-shatter-piece";
      const left = Math.floor(Math.min(...triangle.map(p => p[0])) * width / 100);
      const top = Math.floor(Math.min(...triangle.map(p => p[1])) * height / 100);
      shard.width = Math.ceil(Math.max(...triangle.map(p => p[0])) * width / 100) - left;
      shard.height = Math.ceil(Math.max(...triangle.map(p => p[1])) * height / 100) - top;
      shard.style.left = left + "px"; shard.style.top = top + "px";
      const ink = shard.getContext("2d");
      ink.beginPath();
      triangle.forEach((p, index) => ink[index ? "lineTo" : "moveTo"](p[0] * width / 100 - left, p[1] * height / 100 - top));
      ink.closePath(); ink.clip(); ink.drawImage(snapshot, -left, -top);
      const cx = triangle.reduce((sum, p) => sum + p[0], 0) / 3;
      const cy = triangle.reduce((sum, p) => sum + p[1], 0) / 3;
      const angle = Math.atan2(cy - 50, cx - 50) + .5;
      const distance = 65 + Math.random() * 170;
      shard.style.transformOrigin = (cx * width / 100 - left) + "px " + (cy * height / 100 - top) + "px";
      shard.style.setProperty("--shard-x", Math.cos(angle) * distance + "px");
      shard.style.setProperty("--shard-y", Math.sin(angle) * distance - 75 + "px");
      shard.style.setProperty("--shard-turn", (Math.random() - .5) * 230 + "deg");
      shard.style.setProperty("--shard-delay", (.40 + cy / 100 * .14 + Math.random() * .07) + "s");
      layer.appendChild(shard);
    }
  }
  layer.style.width = width + "px";
  layer.style.height = height + "px";
  card.appendChild(layer);
}

// 公開作品の演出は維持し、未公開作品の破砕だけを切り替える。
function dissolveAllCards(selectedCard, dissolveSelected = false) {
  productGrid.classList.add("is-dissolving");
  productGrid.classList.toggle("is-preview-dissolving", dissolveSelected);
  // 参考動画のように、背景の泡も膨らんで小さな赤い泡へ分裂する。
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    productGrid.querySelectorAll(".gallery-bubble").forEach(bubble => {
      const layer = document.createElement("div");
      layer.className = "ambient-bubble-particles";
      layer.setAttribute("aria-hidden", "true");
      Object.assign(layer.style, {
        left: bubble.style.left, top: bubble.style.top,
        width: bubble.style.width, height: bubble.style.height,
        transform: bubble.style.transform
      });
      for (let i = 0; i < 7; i++) {
        const particle = document.createElement("span");
        const angle = Math.PI * 2 * i / 7 + Math.random() * .5;
        const distance = 35 + Math.random() * 65;
        const size = 12 + Math.random() * 24;
        particle.style.width = size + "px";
        particle.style.height = size + "px";
        particle.style.left = (25 + Math.random() * 50) + "%";
        particle.style.top = (25 + Math.random() * 50) + "%";
        particle.style.setProperty("--burst-x", (Math.cos(angle) * distance) + "px");
        particle.style.setProperty("--burst-y", (Math.sin(angle) * distance - 60) + "px");
        particle.style.setProperty("--burst-delay", (.48 + Math.random() * .15) + "s");
        layer.appendChild(particle);
      }
      productGrid.appendChild(layer);
    });
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  floatingProducts.forEach(product => {
    const card = product.element;
    if (card === selectedCard && !dissolveSelected) return;
    card.style.setProperty("--spin-delay", "0s");
    if (reducedMotion) return;
    if (card.querySelector(".coming-soon-overlay")) {
      shatterComingSoonCard(card);
      return;
    }
    const particles = document.createElement("div");
    particles.className = "card-dissolve-particles" + (card === selectedCard ? " is-purple" : "");
    particles.setAttribute("aria-hidden", "true");
    // 画像や大きなぼかしを使わず、軽いCSSの粒をカードごとに12個だけ描画。
    for (let i = 0; i < 12; i++) {
      const particle = document.createElement("span");
      const size = 10 + Math.random() * 22;
      particle.style.width = size + "px";
      particle.style.height = size + "px";
      particle.style.left = (8 + Math.random() * 84) + "%";
      particle.style.top = (10 + Math.random() * 80) + "%";
      particle.style.setProperty("--particle-x", (-45 + Math.random() * 90) + "px");
      particle.style.setProperty("--particle-y", (-90 - Math.random() * 90) + "px");
      particle.style.setProperty("--particle-delay", (0.6 + Math.random() * 0.25) + "s");
      particles.appendChild(particle);
    }
    card.parentElement.appendChild(particles);
  });
}
function resetCardEffects() {
  productGrid.querySelectorAll(".coming-shatter-layer").forEach(layer => layer.remove());
  productGrid.querySelectorAll(".is-coming-shattering").forEach(card => card.classList.remove("is-coming-shattering"));
  productGrid.classList.remove("is-dissolving");
  productGrid.classList.remove("is-preview-dissolving");
  productGrid.querySelectorAll(".product-link").forEach(link => {
    link.style.removeProperty("mask-image");
    link.style.removeProperty("mask-composite");
    link.style.removeProperty("--card-foam-end");
    if ("morphVisibility" in link.dataset) {
      link.style.visibility = link.dataset.morphVisibility;
      delete link.dataset.morphVisibility;
    }
  });
  productGrid.querySelectorAll(".card-dissolve-particles, .ambient-bubble-particles").forEach(layer => layer.remove());
  transitionRunning = false;
  productGrid.querySelectorAll("[data-transition-animation]").forEach(element => {
    element.style.animation = element.dataset.transitionAnimation;
    element.style.transform = element.dataset.transitionTransform;
    delete element.dataset.transitionAnimation;
    delete element.dataset.transitionTransform;
  });
  // クリックで残ったfocus-withinを解除し、ホバーを離したら回転できるようにする。
  const focusedElement = document.activeElement;
  if (focusedElement && focusedElement.closest(".product-card.is-card-selected")) {
    focusedElement.blur();
  }
  productGrid.querySelectorAll(".is-card-selected").forEach(card => {
    card.style.setProperty("--spin-delay", "0s");
    card.classList.remove("is-card-selected");
  });
  bubbleTransition.classList.remove("is-active");
  bubbleTransition.replaceChildren();
  document.body.classList.remove("is-navigating");
}

function openWorkTab(destination) {
  const openedTab = window.open(destination, "_blank");
  if (openedTab) {
    openedTab.opener = null;
    resetCardEffects();
  } else {
    // ポップアップ制限時にも、別タブを開く操作をユーザーが続けられる。
    bubbleTransition.replaceChildren();
    const link = document.createElement("a");
    link.className = "transition-open-link";
    link.href = destination;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "作品を別タブで開く";
    link.addEventListener("click", () => window.setTimeout(resetCardEffects, 0));
    bubbleTransition.appendChild(link);
    link.focus();
  }
}

function playBubbleWave(onComplete, reservedLane = null) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) { onComplete(); return; }
  // カードから生まれた泡を残し、下からの波だけを入れ替える。
  Array.from(bubbleTransition.children).forEach(child => {
    if (!child.classList.contains("joins-bubble-wave")) child.remove();
  });
  for (let i = 0; i < 85; i++) {
    const bubble = document.createElement("img");
    bubble.src = "./img/泡.png";
    bubble.alt = "";
    const size = 70 + Math.random() * 170;
    bubble.style.width = size + "px";
    bubble.style.height = size + "px";
    bubble.style.left = (-10 + Math.random() * 110) + "%";
    bubble.style.setProperty("--rise-delay", (Math.random() * 0.6) + "s");
    bubble.style.setProperty("--rise-duration", (0.9 + Math.random() * 0.5) + "s");
    bubble.style.setProperty("--rise-drift", (-100 + Math.random() * 200) + "px");
    if (reservedLane) {
      // 固定の通り道は空けず、動く紫の泡と同時刻に重なる軌道だけ避ける。
      const waveSize = Math.min(size, innerWidth - 8);
      const duration = .9 + Math.random() * .5;
      let placement = null;
      for (let attempt = 0; attempt < 45 && !placement; attempt++) {
        const x = 4 + Math.random() * Math.max(0, innerWidth - waveSize - 8);
        const delay = Math.random() * .4;
        const drift = Math.max(-x, Math.min(innerWidth - waveSize - x, -80 + Math.random() * 160));
        let overlaps = false;
        for (let t = delay; t <= delay + duration; t += .025) {
          const progress = (t - delay) / duration;
          const waveX = x + drift * progress;
          const waveY = innerHeight * 1.2 - (innerHeight * 1.4 + 260) * progress;
          const elapsed = t + .55;
          // 全粒の開始時間差も含めた包絡領域で判定する。
          const riseAt = time => {
            const p = Math.max(0, Math.min(1, (time - .31) / 1.8));
            if (p <= .3) return -8 * p / .3;
            if (p <= .55) return -8 + (reservedLane.rise * .23 + 8) * (p - .3) / .25;
            return reservedLane.rise * (.23 + .77 * (p - .55) / .45);
          };
          const purpleTop = reservedLane.top + riseAt(elapsed + .08) - 16;
          const purpleBottom = reservedLane.bottom + riseAt(elapsed - .08) + 16;
          if (waveX + waveSize > reservedLane.left && waveX < reservedLane.right &&
              waveY + waveSize > purpleTop && waveY < purpleBottom) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) placement = { x, delay, drift };
      }
      if (!placement) continue;
      bubble.style.width = waveSize + "px";
      bubble.style.height = waveSize + "px";
      bubble.style.left = placement.x + "px";
      bubble.style.animationTimingFunction = "linear";
      bubble.style.setProperty("--rise-delay", placement.delay + "s");
      bubble.style.setProperty("--rise-duration", duration + "s");
      bubble.style.setProperty("--rise-drift", placement.drift + "px");
    }    bubbleTransition.appendChild(bubble);
  }
  bubbleTransition.classList.add("is-active");
  document.body.classList.add("is-navigating");
  window.setTimeout(onComplete, 1800);
}

function navigateWithBubbles(destination) {
  playBubbleWave(() => openWorkTab(destination));
}

async function previewWithBubbles(card, source) {
  const link = card.querySelector(".product-link");
  // 変形前のカードを一度だけ複製し、各面へ同じ絵柄を引き継ぐ。
  const snapshot = link.cloneNode(true);
  const originals = [link, ...link.querySelectorAll("*")];
  const copies = [snapshot, ...snapshot.querySelectorAll("*")];
  originals.forEach((element, index) => {
    const computed = getComputedStyle(element);
    const copy = copies[index];
    for (const property of computed) copy.style.setProperty(property, computed.getPropertyValue(property));
    copy.removeAttribute("id");
    copy.removeAttribute("href");
    copy.style.animation = "none";
  });
  Object.assign(snapshot.style, {
    position: "absolute", left: "0", top: "0", margin: "0",
    width: link.offsetWidth + "px", height: link.offsetHeight + "px",
    opacity: "1", visibility: "visible", transform: "none",
    zoom: "1", boxShadow: "none", maskImage: "none"
  });
  productGrid.classList.add("is-preview-dissolving");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    openWorkPreview(card, source);
    return;
  }
  bubbleTransition.replaceChildren();
  bubbleTransition.classList.add("is-active");
  document.body.classList.add("is-navigating");
  const stage = document.createElement("div");
  stage.className = "preview-bubble-stage";
  stage.setAttribute("aria-hidden", "true");
  bubbleTransition.appendChild(stage);
  const bounds = card.getBoundingClientRect();
  // 四辺の外側へ出す。戻るときも同じ四辺から少し多い泡を呼び戻す。
  const outsidePoint = (index, size) => {
    const side = index % 4;
    if (side === 0) return { x: -size - 40, y: Math.random() * innerHeight };
    if (side === 1) return { x: innerWidth + 40, y: Math.random() * innerHeight };
    if (side === 2) return { x: Math.random() * innerWidth, y: -size - 40 };
    return { x: Math.random() * innerWidth, y: innerHeight + 40 };
  };
  const makeBubble = (size, x, y) => {
    const bubble = document.createElement("span");
    bubble.className = "preview-morph-bubble";
    Object.assign(bubble.style, {
      width: size + "px", height: size + "px",
      left: x + "px", top: y + "px"
    });
    stage.appendChild(bubble);
    return bubble;
  };
  const outgoing = [];
  const cellWidth = bounds.width / 4;
  const cellHeight = bounds.height / 5;
  const snapshotScale = bounds.width / link.offsetWidth;
  for (let i = 0; i < 20; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = bounds.left + col * cellWidth;
    const y = bounds.top + row * cellHeight;
    const size = Math.sqrt(cellWidth * cellHeight) * 1.12;
    const end = outsidePoint(i, size);
    const bubble = makeBubble(size, x, y);
    bubble.style.overflow = "hidden";
    // 最初はカードの該当部分そのもの。面が丸まりながら泡の色へ変わる。
    const face = snapshot.cloneNode(true);
    Object.assign(face.style, {
      left: -col * cellWidth + "px", top: -row * cellHeight + "px",
      transformOrigin: "top left", transform: "scale(" + snapshotScale + ")"
    });
    bubble.appendChild(face);
    face.animate([
      { opacity: 1, filter: "none", offset: 0 },
      { opacity: 1, filter: "none", offset: .15 },
      { opacity: .6, filter: "saturate(1.3)", offset: .3 },
      { opacity: 0, filter: "saturate(1.5)", offset: .47 },
      { opacity: 0, offset: 1 }
    ], { duration: 1650, fill: "forwards" });
    outgoing.push(bubble.animate([
      { opacity: 1, width: cellWidth + "px", height: cellHeight + "px",
        borderRadius: "0%", transform: "translate(0,0)", offset: 0 },
      { opacity: 1, width: cellWidth + "px", height: cellHeight + "px",
        borderRadius: "18%", transform: "translate(0,0)", offset: .17 },
      { opacity: 1, width: size + "px", height: size + "px",
        borderRadius: "48%", transform: "translate(" + ((cellWidth - size) / 2) + "px," + ((cellHeight - size) / 2) + "px)", offset: .43 },
      { opacity: 1, width: size + "px", height: size + "px",
        borderRadius: "50%", transform: "translate(" + ((cellWidth - size) / 2) + "px," + ((cellHeight - size) / 2) + "px)", offset: .52 },
      { opacity: 1, width: size + "px", height: size + "px",
        borderRadius: "50%", transform: "translate(" + (end.x - x) + "px," + (end.y - y) + "px) scale(.8)", offset: 1 }
    ], { duration: 1650, easing: "linear", fill: "forwards" }).finished);
  }
  link.dataset.morphVisibility = link.style.visibility;
  link.style.visibility = "hidden";
  await Promise.all(outgoing);
  // 散り切った余韻を残してから、画面外の泡を呼び戻す。
  await new Promise(resolve => window.setTimeout(resolve, 650));
  if (!stage.isConnected || !transitionRunning) return;
  stage.replaceChildren();
  const incoming = [];
  for (let i = 0; i < 28; i++) {
    const size = 34 + Math.random() * 52;
    const start = outsidePoint(i, size);
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * Math.min(90, innerWidth * .16);
    const x = innerWidth / 2 + Math.cos(angle) * radius - size / 2;
    const y = innerHeight / 2 + Math.sin(angle) * radius * .65 - size / 2;
    const bubble = makeBubble(size, start.x, start.y);
    incoming.push(bubble.animate([
      { opacity: 1, transform: "translate(0,0) scale(.85)", offset: 0 },
      { opacity: 1, transform: "translate(" + (x - start.x) + "px," + (y - start.y) + "px) scale(1)", offset: .86 },
      { opacity: 0, transform: "translate(" + (innerWidth / 2 - size / 2 - start.x) + "px," + (innerHeight / 2 - size / 2 - start.y) + "px) scale(.5)", offset: 1 }
    ], { duration: 1500, delay: Math.random() * 200, easing: "cubic-bezier(.22,.65,.35,1)", fill: "forwards" }).finished);
  }
  await Promise.all(incoming);
  if (!stage.isConnected || !transitionRunning) return;
  bubbleTransition.classList.remove("is-active");
  bubbleTransition.replaceChildren();
  document.body.classList.remove("is-navigating");
  openWorkPreview(card, source);
  workPreview.animate([
    { opacity: 0, transform: "scale(.82)" },
    { opacity: 1, transform: "scale(1)" }
  ], { duration: 280, easing: "cubic-bezier(.2,.75,.3,1)" });
}
productCards.forEach(card => {
  const link = card.querySelector(".product-link");
  if (!link) return;
  if (card.classList.contains("web") && (link.getAttribute("href") || "").trim()) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else link.removeAttribute("target");
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const source = (link.getAttribute("href") || "").trim();
    if (!source) return;
    const url = new URL(source, location.href);
    if (!["http:", "https:", "file:"].includes(url.protocol)) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (transitionRunning) return;
    const isWeb = card.classList.contains("web");
    // 演出完了まで別タブは開かない。

    freezeGallery();
    card.classList.add("is-card-selected");
    dissolveAllCards(card);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      if (isWeb) navigateWithBubbles(url.href);
      else {
        previewWithBubbles(card, url.href);
      }
    }, reducedMotion ? 120 : 1750);
  });
});

window.addEventListener("pageshow", () => {
  if (!workPreview.open) resetCardEffects();
});
// ========================================
// 表示中のセクションに合わせてヘッダーの黄色い線を移動
// ========================================
const sectionNavLinks = Array.from(document.querySelectorAll(".global-nav a"))
  .filter(link => ["#HOME", "#ABOUT", "#WORK", "#CONTACT"].includes(link.getAttribute("href")));
const navigationSections = ["ABOUT", "WORK", "CONTACT"]
  .map(id => document.getElementById(id))
  .filter(Boolean);
const workNextSection = document.querySelector(".work-next-section");
const navigationHeader = document.querySelector(".site-header");
let navigationFrame = null;
let activeNavigationSection = null;

let nextSectionFragments = null;
let nextSectionFragmentTimer = null;

function updateNextSectionButton(visible) {
  if (!workNextSection) return;
  if (visible) {
    clearTimeout(nextSectionFragmentTimer);
    nextSectionFragments?.remove();
    nextSectionFragments = null;
    workNextSection.hidden = false;
    return;
  }
  // スクロール中に何度も同じ消滅演出を開始しない。
  if (workNextSection.hidden) return;
  const bounds = workNextSection.getBoundingClientRect();
  const appearance = getComputedStyle(workNextSection);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) {
    const pad = 36;
    const layer = document.createElement("canvas");
    layer.className = "next-section-fragments";
    layer.setAttribute("aria-hidden", "true");
    layer.width = Math.ceil(bounds.width + pad * 2);
    layer.height = Math.ceil(bounds.height + pad * 2);
    Object.assign(layer.style, {
      left: (bounds.left - pad) + "px", top: (bounds.top - pad) + "px",
      width: layer.width + "px", height: layer.height + "px"
    });
    const context = layer.getContext("2d");
    context.fillStyle = appearance.backgroundColor;
    context.beginPath();
    context.roundRect(pad, pad, bounds.width, bounds.height, parseFloat(appearance.borderRadius));
    context.fill();
    context.strokeStyle = appearance.borderColor;
    context.lineWidth = parseFloat(appearance.borderWidth) || 1;
    context.stroke();
    // 元の文字位置を拾い、消え始めに見た目が切り替わらないようにする。
    const walker = document.createTreeWalker(workNextSection, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent.trim();
      if (!text) continue;
      const range = document.createRange();
      const offset = node.textContent.indexOf(text);
      range.setStart(node, offset);
      range.setEnd(node, offset + text.length);
      const rect = range.getBoundingClientRect();
      const style = getComputedStyle(node.parentElement);
      context.font = style.font;
      context.fillStyle = style.color;
      context.textBaseline = "middle";
      context.fillText(text, rect.left - bounds.left + pad, rect.top - bounds.top + pad + rect.height / 2);
    }
    const source = context.getImageData(0, 0, layer.width, layer.height);
    const frame = context.createImageData(layer.width, layer.height);
    // 面を削らず、元の形全体を流体のように歪ませて紫の光から煙へ変える。
    const filaments = Array.from({ length: 100 }, () => ({
      x: pad + Math.random() * bounds.width,
      y: pad + Math.random() * bounds.height,
      phase: Math.random() * Math.PI * 2,
      length: 8 + Math.random() * 20
    }));
    document.body.appendChild(layer);
    nextSectionFragments = layer;
    const started = performance.now();
    const smooth = (a, b, value) => {
      const p = Math.max(0, Math.min(1, (value - a) / (b - a)));
      return p * p * (3 - 2 * p);
    };
    let lastPaint = -Infinity;
    const draw = now => {
      if (nextSectionFragments !== layer) return;
      const t = Math.min(1, (now - started) / 1500);
      if (t < 1 && now - lastPaint < 30) {
        requestAnimationFrame(draw);
        return;
      }
      lastPaint = now;
      const molten = smooth(.05, .55, t);
      const smoke = smooth(.56, .9, t);
      const fade = 1 - smooth(.68, 1, t);
      const distortion = molten * (3 + smoke * 3);
      frame.data.fill(0);
      for (let y = 0; y < layer.height; y++) {
        for (let x = 0; x < layer.width; x++) {
          const flow = Math.sin(x * .16 + Math.sin(y * .21 + t * 7) * 2.5 + t * 8);
          const cross = Math.sin(y * .27 + Math.sin(x * .12 - t * 5) * 2);
          const sx = Math.round(x + flow * distortion);
          const sy = Math.round(y + cross * distortion + smoke * 12);
          if (sx < 0 || sx >= layer.width || sy < 0 || sy >= layer.height) continue;
          const from = (sy * layer.width + sx) * 4;
          if (!source.data[from + 3]) continue;
          const to = (y * layer.width + x) * 4;
          const vein = Math.pow(Math.max(0, 1 - Math.abs(flow + cross * .55) * 1.8), 3);
          const light = .42 + vein * .58;
          const purple = (1 - smoke) * molten;
          const white = smoke * molten;
          frame.data[to] = source.data[from] * (1 - molten) + (190 * light + 40 * vein) * purple + 220 * white;
          frame.data[to + 1] = source.data[from + 1] * (1 - molten) + (100 * light + 65 * vein) * purple + 199 * white;
          frame.data[to + 2] = source.data[from + 2] * (1 - molten) + 255 * light * purple + 240 * white;
          // 終盤だけ全体が透け、渦状の筋が煙として残る。
          const density = 1 - smoke * (.55 + .3 * (1 - vein));
          frame.data[to + 3] = source.data[from + 3] * fade * density;
        }
      }
      context.putImageData(frame, 0, 0);
      // 細い炎の筋が面の内側で巻き、後半は白い煙になって上へほどける。
      context.lineWidth = .8;
      filaments.forEach(filament => {
        const alpha = molten * fade * (.35 + smoke * .15);
        context.strokeStyle = smoke > .6
          ? "rgba(232,211,255," + alpha + ")"
          : "rgba(215,155,255," + alpha + ")";
        context.beginPath();
        for (let step = 0; step <= 12; step++) {
          const distance = step / 12 * filament.length;
          const angle = filament.phase + distance * .18 + t * 5;
          const x = filament.x + Math.sin(angle) * (3 + distance * .12);
          const y = filament.y - distance * .45 - smoke * 20 + Math.cos(angle) * 3;
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      });
      if (t < 1) requestAnimationFrame(draw);
      else {
        layer.remove();
        if (nextSectionFragments === layer) nextSectionFragments = null;
      }
    };    requestAnimationFrame(draw);
  }  workNextSection.hidden = true;
}
function setActiveSection(id) {
  const contactBounds = document.getElementById("CONTACT")?.getBoundingClientRect();
  const contactVisible = contactBounds &&
    contactBounds.top < window.innerHeight &&
    contactBounds.bottom > (navigationHeader?.offsetHeight || 0);
  const workTitleBounds = document.querySelector(".page-title#WORK")?.getBoundingClientRect();
  const workTitleVisible = workTitleBounds &&
    workTitleBounds.top < window.innerHeight &&
    workTitleBounds.bottom > (navigationHeader?.offsetHeight || 0);
  updateNextSectionButton(id === "WORK" && !contactVisible && !workTitleVisible);
  if (id === activeNavigationSection) return;
  activeNavigationSection = id;
  sectionNavLinks.forEach(link => {
    const active = link.getAttribute("href") === "#" + id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function updateActiveSection() {
  navigationFrame = null;
  // 最上部はホーム。各見出しが固定ヘッダーの下に来たら切り替える。
  let activeSection = "HOME";
  if (window.scrollY > 4) {
    const marker = (navigationHeader?.offsetHeight || 0) + 40;
    navigationSections.forEach(section => {
      if (section.getBoundingClientRect().top <= marker) activeSection = section.id;
    });
  }
  if (window.scrollY > 4 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
    activeSection = "CONTACT";
  }
  setActiveSection(activeSection);
}

function scheduleSectionNavigation() {
  if (navigationFrame !== null) return;
  navigationFrame = requestAnimationFrame(updateActiveSection);
}

window.addEventListener("scroll", scheduleSectionNavigation, { passive: true });
window.addEventListener("resize", scheduleSectionNavigation);
window.addEventListener("hashchange", scheduleSectionNavigation);
window.addEventListener("pageshow", scheduleSectionNavigation);
if (typeof ResizeObserver !== "undefined") {
  const navigationObserver = new ResizeObserver(scheduleSectionNavigation);
  navigationObserver.observe(document.querySelector(".main-content"));
}
updateActiveSection();
const contactForm = document.querySelector(".contact-form");
const contactSubmit = contactForm.querySelector(".contact-submit");
const contactStatus = document.getElementById("contact-send-note");
const contactEndpoint = contactForm.dataset.endpoint.trim();
const contactConfigured = /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/.test(contactEndpoint);

contactForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (contactSubmit.disabled) return;

  const fields = new FormData(contactForm);
  const name = fields.get("name").trim();
  const message = fields.get("message").trim();
  if (!name || !message) {
    contactStatus.textContent = "お名前とお問い合わせ内容を入力してください。";
    contactForm.elements.namedItem(name ? "message" : "name").focus();
    return;
  }
  fields.set("name", name);
  fields.set("message", message);
  fields.set("subject", fields.get("subject").trim() || "ポートフォリオへのお問い合わせ");

  contactSubmit.disabled = true;
  contactStatus.textContent = "送信中です…";
  try {
    const response = await fetch(contactEndpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: fields,
      signal: AbortSignal.timeout(20000)
    });
    if (response.ok) {
      contactForm.reset();
      contactStatus.textContent = "お問い合わせを送信しました。";
    } else if (response.status === 429) {
      contactStatus.textContent = "時間をおいてから、もう一度送信してください。";
    } else {
      contactStatus.textContent = "送信できませんでした。入力内容をご確認のうえ、もう一度お試しください。";
    }
  } catch {
    contactStatus.textContent = "送信結果を確認できませんでした。通信状況をご確認ください。";
  } finally {
    contactSubmit.disabled = false;
  }
});

if (contactConfigured) {
  contactStatus.textContent = "";
  contactSubmit.disabled = false;
}
