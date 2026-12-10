// ヴァンガード版と同じく、HTMLの商品カードから情報を読み取る。
// 商品の追加・修正は DM-goods-top.html だけで行う。
const productCards = Array.from(document.querySelectorAll(".product-card"));
const products = productCards.map((card, index) => {
  const typeElement = card.querySelector(".product-type");
  const kind = typeElement?.classList.contains("booster") ? "pack"
    : typeElement?.classList.contains("deck") ? "deck" : "pr";
  const heading = card.querySelector("h3")?.textContent.trim() || "";
  const code = heading.match(/【(.*?)】/)?.[1] || "";
  const dateText = card.querySelector(".release-date")?.textContent || "";
  const match = dateText.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  const releaseDate = match
    ? match[1] + "-" + match[2].padStart(2, "0") + "-" + match[3].padStart(2, "0")
    : null;
  return { element: card, index, kind, code, releaseDate };
});

const PRODUCTS_PER_PAGE = 20;
let currentCategory = "all";
let currentReleaseYear = "all";
let currentSort = "new";
let currentPage = 1;
const categoryTabs = document.querySelectorAll(".category-tab");
const releaseYearTabs = document.querySelector(".release-year-tabs");
const sortSelect = document.getElementById("sort");
const productGrid = document.getElementById("goodsList");
const pagination = document.querySelector(".pagination");

function releaseYear(product) {
  return product.releaseDate ? product.releaseDate.slice(0, 4) : "";
}

function createReleaseYearButtons() {
  const years = [...new Set(products.map(releaseYear).filter(Boolean))].sort((a, b) => b - a);
  releaseYearTabs.replaceChildren();
  for (const value of ["all", ...years]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "release-year-tab";
    button.dataset.year = value;
    button.textContent = value === "all" ? "すべて" : value + "年";
    button.addEventListener("click", () => {
      currentReleaseYear = value;
      changeConditions();
    });
    releaseYearTabs.append(button);
  }
}

function updateControls() {
  categoryTabs.forEach(button => {
    const category = button.dataset.kind === "pack" ? "booster" : button.dataset.kind;
    const active = category === currentCategory;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  releaseYearTabs.querySelectorAll("button").forEach(button => {
    const active = button.dataset.year === currentReleaseYear;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  sortSelect.value = currentSort;
}

function renderProducts() {
  const list = products.filter(product =>
    (currentCategory === "all" || (product.kind === "pack" ? "booster" : product.kind) === currentCategory)
    && (currentReleaseYear === "all" || releaseYear(product) === currentReleaseYear)
  );
  list.sort((a, b) => {
    // PRなど発売日を持たない項目は、どちらの並び順でも最後に表示する。
    if (!a.releaseDate || !b.releaseDate) return Number(!!b.releaseDate) - Number(!!a.releaseDate);
    const difference = a.releaseDate.localeCompare(b.releaseDate);
    if (difference) return currentSort === "new" ? -difference : difference;
    const codeDifference = a.code.localeCompare(b.code, "ja", { numeric: true });
    return currentSort === "new" ? -codeDifference : codeDifference;
  });
  const totalPages = Math.max(1, Math.ceil(list.length / PRODUCTS_PER_PAGE));
  currentPage = Math.max(1, Math.min(currentPage, totalPages));
  document.getElementById("goodsCount").textContent = "全" + list.length + "件";
  const emptyMessage = document.getElementById("goodsEmpty");
  if (emptyMessage) emptyMessage.hidden = list.length !== 0;
  productCards.forEach(card => { card.style.display = "none"; });
  const start = (currentPage - 1) * PRODUCTS_PER_PAGE;
  list.slice(start, start + PRODUCTS_PER_PAGE).forEach(product => {
    product.element.style.display = "";
    productGrid.append(product.element);
  });
  createPagination(totalPages);
  updateControls();
}

function pageNumbers(total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", total];
  if (currentPage >= total - 3) return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", total];
}

function createPagination(total) {
  pagination.replaceChildren();
  if (total <= 1) return;
  function addButton(label, page, className, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "page-button " + className;
    button.textContent = label;
    button.disabled = disabled;
    if (className === "active") button.setAttribute("aria-current", "page");
    if (className === "prev" || className === "next") button.setAttribute("aria-label", className === "prev" ? "前のページ" : "次のページ");
    button.addEventListener("click", () => {
      currentPage = page;
      renderProducts();
      saveHistory();
      scrollToProductTop();
    });
    pagination.append(button);
  }
  addButton("‹", currentPage - 1, "prev", currentPage === 1);
  for (const page of pageNumbers(total)) {
    if (page === "...") {
      const dots = document.createElement("span");
      dots.className = "page-ellipsis";
      dots.textContent = "...";
      pagination.append(dots);
    } else addButton(String(page), page, page === currentPage ? "active" : "");
  }
  addButton("›", currentPage + 1, "next", currentPage === total);
}

function loadStateFromURL() {
  const params = new URLSearchParams(location.search);
  currentCategory = ["all", "deck", "booster", "pr"].includes(params.get("category")) ? params.get("category") : "all";
  currentSort = params.get("sort") === "old" ? "old" : "new";
  const year = params.get("year");
  currentReleaseYear = products.some(product => releaseYear(product) === year) ? year : "all";
  const page = Number(params.get("page"));
  currentPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function saveHistory(replace = false) {
  const url = new URL(location.href);
  url.searchParams.set("page", currentPage);
  url.searchParams.set("category", currentCategory);
  url.searchParams.set("sort", currentSort);
  url.searchParams.set("year", currentReleaseYear);
  url.searchParams.delete("regulation");
  url.searchParams.delete("q");
  const state = { page: currentPage, category: currentCategory, sort: currentSort, releaseYear: currentReleaseYear };
  history[replace ? "replaceState" : "pushState"](state, "", url.href);
}

function changeConditions(scroll = true, replace = false) {
  currentPage = 1;
  renderProducts();
  saveHistory(replace);
  if (scroll) scrollToProductTop();
}

function scrollToProductTop() {
  const heading = document.getElementById("productHeading");
  const header = document.querySelector(".site-header");
  window.scrollTo({ top: heading.getBoundingClientRect().top + scrollY - (header ? header.offsetHeight : 0) - 20, behavior: "smooth" });
}

categoryTabs.forEach(button => button.addEventListener("click", () => {
  currentCategory = button.dataset.kind === "pack" ? "booster" : button.dataset.kind;
  changeConditions();
}));
sortSelect.addEventListener("change", () => { currentSort = sortSelect.value; changeConditions(); });
window.addEventListener("popstate", () => {
  loadStateFromURL();
  renderProducts();
  saveHistory(true);
  scrollToProductTop();
});

createReleaseYearButtons();
loadStateFromURL();
renderProducts();
saveHistory(true);
